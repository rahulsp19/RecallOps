"""Live Tail real log ingestion, SQLite querying, and Hindsight 'Recall with AI' routes."""

from __future__ import annotations

import hashlib
import logging
import time
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel, ConfigDict, Field

try:
    from config import settings
    from schemas.recallops import (
        LogEntry,
        LogExplainRequest,
        LogExplainResponse,
        LogLevel,
        MemoryFact,
    )
    from services.hindsight_service import recall_context
    from state.store import store
except ImportError:  # pragma: no cover
    from backend.config import settings
    from backend.schemas.recallops import (
        LogEntry,
        LogExplainRequest,
        LogExplainResponse,
        LogLevel,
        MemoryFact,
    )
    from backend.services.hindsight_service import recall_context
    from backend.state.store import store

logger = logging.getLogger("recallops.routers.logs")

router = APIRouter(prefix="/api/logs", tags=["logs"])


class IngestLogRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    service: str = "checkout-api"
    pod: str = "service-live"
    level: LogLevel = "ERROR"
    http_status: Optional[int] = Field(default=None, alias="httpStatus")
    deploy_sha: str = Field(default="live", alias="deploySha")
    error_signature: Optional[str] = Field(default=None, alias="errorSignature")
    message: str


@router.get("/tail", response_model=list[LogEntry])
async def tail_logs(
    level: Optional[LogLevel] = Query(default=None),
    limit: int = Query(default=120, ge=1, le=500),
) -> list[LogEntry]:
    """Return real persisted logs collected from HTTP probes, linked targets, and webhooks."""
    return store.get_logs(level=level, limit=limit)


@router.post("/ingest", response_model=LogEntry)
async def ingest_log(payload: IngestLogRequest) -> LogEntry:
    """Ingest a real application log line into RecallOps SQLite telemetry."""
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    sig_hash = hashlib.sha1(f"{now_iso}:{payload.service}:{payload.message}".encode("utf-8")).hexdigest()[:8]
    entry = LogEntry(
        id=f"ingest-{sig_hash}",
        timestamp=now_iso,
        service=payload.service,
        pod=payload.pod,
        level=payload.level,
        httpStatus=payload.http_status,
        traceId=f"tr-{sig_hash}",
        deploySha=payload.deploy_sha,
        errorSignature=payload.error_signature,
        message=payload.message,
        highlighted=(payload.level in ("ERROR", "FATAL")),
    )
    store.append_log(entry)
    return entry


@router.post("/explain", response_model=LogExplainResponse)
async def explain_log_with_ai(payload: LogExplainRequest) -> LogExplainResponse:
    """Run fast Hindsight recall() + local SQLite memory lookup for 'Recall with AI'."""
    started = time.perf_counter()

    if payload.stage == "OFF":
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        return LogExplainResponse(
            logId=payload.log_id,
            service=payload.service,
            stage="OFF",
            hindsightActive=False,
            summary=(
                "Memory is OFF (Stateless baseline). Switch to Learning (INC 5) or Immune Mesh (20+) "
                "to query Hindsight for matching prior outcomes."
            ),
            matchedIncidents=[],
            antiPatternWarning=None,
            recommendedAction="Enable Hindsight memory to ground troubleshooting in historical outcomes.",
            citations=[],
            latencyMs=elapsed_ms,
        )

    query_text = f"{payload.service} {payload.error_signature or ''} {payload.message}".strip()
    citations: list[MemoryFact] = []
    matched_incidents: list[str] = []

    if settings.HINDSIGHT_API_URL:
        try:
            recall_res = await recall_context(
                query=query_text,
                tags=[payload.service, "redis-pool"],
                max_tokens=1024,
            )
            for idx, item in enumerate(recall_res.get("results") or []):
                doc_id = str(item.get("document_id") or "")
                inc_id = doc_id.replace("incident-", "") if doc_id else f"HS-{idx+1}"
                text = str(item.get("text") or "").strip()
                if not text:
                    continue
                if inc_id.startswith("INC-") and inc_id not in matched_incidents:
                    matched_incidents.append(inc_id)
                citations.append(
                    MemoryFact(
                        id=str(item.get("id") or f"hs-log-{idx}"),
                        bankId=store.bank_id,
                        incidentId=inc_id,
                        factType="failed_remediation" if "FAILED" in text else "verified_fix",
                        content=text,
                        outcome="FAILED" if "FAILED" in text else "WORKED",
                        similarityScore=0.94 - idx * 0.03,
                        confidence=0.95,
                        retainedAt=str(item.get("mentioned_at") or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")),
                        entities=[str(e) for e in (item.get("entities") or [])][:4],
                    )
                )
        except Exception as exc:
            logger.info("Hindsight live recall unavailable during log explain (%s); checking SQLite.", exc)

    if not citations:
        needle = query_text.lower()
        for fact in store.get_facts():
            tokens = [t.lower() for t in [*fact.entities, fact.incidentId]]
            if any(tok in needle for tok in tokens) or payload.service.lower() in fact.content.lower():
                citations.append(fact)
                if fact.incidentId not in matched_incidents:
                    matched_incidents.append(fact.incidentId)

    directives = store.get_directives()
    anti_pattern = directives[0].rule if (directives and payload.level_hint if hasattr(payload, "level_hint") else directives) else None
    if citations:
        summary = (
            f"Matched {len(matched_incidents)} retained experience(s) ({', '.join(matched_incidents[:3])}) "
            f"for `{payload.error_signature or payload.message[:64]}`."
        )
        recommended = (
            "Inspect linked repo config diff in War Room or Link Repo & Live Site instead of restarting pods."
        )
    else:
        summary = (
            f"No identical failure retained yet in `{store.bank_id}` for `{payload.error_signature or payload.message[:64]}`."
        )
        recommended = "Link the service repo under Link Repo & Live Site or triage the alert in War Room to retain its outcome."

    elapsed_ms = int((time.perf_counter() - started) * 1000)
    return LogExplainResponse(
        logId=payload.log_id,
        service=payload.service,
        stage=payload.stage,
        hindsightActive=True,
        summary=summary,
        matchedIncidents=matched_incidents,
        antiPatternWarning=anti_pattern,
        recommendedAction=recommended,
        citations=citations[:4],
        latencyMs=elapsed_ms,
    )
