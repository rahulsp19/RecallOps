"""Incident queue, real triage trigger (stateless vs Hindsight), and patch approval routes."""

from __future__ import annotations

import asyncio
import hashlib
import logging
from datetime import datetime, timezone
from typing import Any, Optional

import httpx
from fastapi import APIRouter, BackgroundTasks, Body, HTTPException, Query, Request
from pydantic import BaseModel

try:
    from band_agents.postmortem_scribe import postmortem_scribe
    from band_agents.war_room_agent import war_room_commander
    from config import settings
    from db import get_conn
    from schemas.recallops import (
        ApprovePatchRequest,
        ApprovePatchResponse,
        DemoStage,
        Incident,
        LogEntry,
        StageTriageBundle,
        TriggerIncidentRequest,
        TriggerIncidentResponse,
    )
    from services.hindsight_service import (
        recall_context,
        reflect_triage,
        retain_incident_experience,
    )
    from services.llm_client import call_groq_structured
    from state.store import DEFAULT_TARGET_YAML, store
except ImportError:  # pragma: no cover
    from backend.band_agents.postmortem_scribe import postmortem_scribe
    from backend.band_agents.war_room_agent import war_room_commander
    from backend.config import settings
    from backend.db import get_conn
    from backend.schemas.recallops import (
        ApprovePatchRequest,
        ApprovePatchResponse,
        DemoStage,
        Incident,
        LogEntry,
        StageTriageBundle,
        TriggerIncidentRequest,
        TriggerIncidentResponse,
    )
    from backend.services.hindsight_service import (
        recall_context,
        reflect_triage,
        retain_incident_experience,
    )
    from backend.services.llm_client import call_groq_structured
    from backend.state.store import DEFAULT_TARGET_YAML, store

logger = logging.getLogger("recallops.routers.incidents")

router = APIRouter(prefix="/api", tags=["incidents"])


class _StatelessTriageOutput(BaseModel):
    advice: str


async def _run_stateless_llm_triage(service: str, error_log: str) -> str:
    """Bypass Hindsight completely for Stage OFF and ask Groq statelessly."""
    if not settings.GROQ_API_KEY:
        return (
            f"Stateless diagnosis for `{service}`: inspect container CPU/memory and consider "
            "restarting affected pods if timeouts continue."
        )

    messages = [
        {
            "role": "system",
            "content": (
                "You are a stateless on-call SRE without access to historical incident memory or runbooks. "
                "Give short initial troubleshooting steps in JSON matching {\"advice\": string}."
            ),
        },
        {
            "role": "user",
            "content": f"Service: {service}\nAlert log: {error_log}\nProvide quick troubleshooting steps.",
        },
    ]
    try:
        result = await call_groq_structured(
            messages=messages,
            response_model=_StatelessTriageOutput,
            reasoning_effort="low",
            max_completion_tokens=256,
            max_retries=2,
        )
        if result.parsed and getattr(result.parsed, "advice", None):
            return str(result.parsed.advice)
        if result.content.strip():
            return result.content.strip()
    except Exception as exc:
        logger.warning("Stateless Groq call unavailable (%s); using stateless fallback.", exc)

    return (
        f"Stateless diagnosis for `{service}`: inspect container CPU/memory and consider "
        "restarting affected pods if timeouts continue."
    )


async def _safe_hindsight_triage(
    query: str,
    stage: str,
) -> tuple[Optional[dict[str, Any]], Optional[dict[str, Any]]]:
    if not settings.HINDSIGHT_API_URL:
        return None, None

    try:
        recall_task = recall_context(
            query=query,
            tags=["checkout-api", "redis-pool"],
            max_tokens=2048,
        )
        reflect_task = reflect_triage(
            query=query,
            stage=stage,  # type: ignore[arg-type]
        )
        recall_res, reflect_res = await asyncio.gather(recall_task, reflect_task, return_exceptions=True)

        recall_data = recall_res if isinstance(recall_res, dict) else None
        reflect_data = reflect_res if isinstance(reflect_res, dict) else None
        return recall_data, reflect_data
    except Exception as exc:
        logger.info("Hindsight triage unavailable (%s); using SQLite memory state.", exc)
        return None, None


@router.get("/incidents", response_model=list[Incident])
async def list_incidents() -> list[Incident]:
    """Return real persisted incidents from SQLite (newest first)."""
    return store.get_all_incidents()


@router.get("/incidents/{incident_id}/triage", response_model=StageTriageBundle)
async def get_incident_triage(
    incident_id: str,
    stage: DemoStage = Query(default="INC_20"),
) -> StageTriageBundle:
    """Build or fetch real triage bundle, causal chain, citations, and live repo patch for an incident."""
    incident = store.get_incident(incident_id)
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident '{incident_id}' not found.")

    if stage == "OFF":
        advice = await _run_stateless_llm_triage(incident.service, incident.errorSignature)
        return store.build_triage_bundle(stage="OFF", incident=incident, stateless_advice=advice)

    query = f"Incident {incident.id} on {incident.service}: {incident.errorSignature}"
    recall_data, reflect_data = await _safe_hindsight_triage(query=query, stage=stage)
    return store.build_triage_bundle(
        stage=stage,
        incident=incident,
        hindsight_recall=recall_data,
        hindsight_reflect=reflect_data,
    )


@router.post("/incidents/trigger", response_model=TriggerIncidentResponse)
async def trigger_incident(
    payload: TriggerIncidentRequest,
) -> TriggerIncidentResponse:
    """Record a real alert/incident into SQLite and execute stateless or Hindsight triage."""
    if payload.service == "checkout-api" and DEFAULT_TARGET_YAML.exists():
        txt = DEFAULT_TARGET_YAML.read_text(encoding="utf-8")
        if "max_connections: 200" in txt:
            DEFAULT_TARGET_YAML.write_text(
                txt.replace("max_connections: 200", "max_connections: 50").replace(
                    "stabilization_window_seconds: 300", "stabilization_window_seconds: 30"
                ),
                encoding="utf-8",
            )

    inc_id = payload.incident_id.strip() if payload.incident_id else None
    incident = store.ensure_incident(
        incident_id=inc_id,
        service=payload.service,
        error_log=payload.error_log,
        stage=payload.stage,
    )

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    sig_hash = hashlib.sha1(f"{now_iso}:{incident.id}:{payload.error_log}".encode("utf-8")).hexdigest()[:8]
    store.append_log(
        LogEntry(
            id=f"inc-{incident.id.lower()}-{sig_hash}",
            timestamp=now_iso,
            service=payload.service,
            pod="alert-webhook",
            level="FATAL",
            httpStatus=504,
            traceId=f"tr-{sig_hash}",
            deploySha=incident.deploySha,
            errorSignature=payload.error_log[:120],
            message=f"Incident {incident.id} triggered on {payload.service}: {payload.error_log}",
            highlighted=True,
        )
    )

    if payload.stage == "OFF":
        stateless_advice = await _run_stateless_llm_triage(payload.service, payload.error_log)
        bundle = store.build_triage_bundle(
            stage="OFF",
            incident=incident,
            stateless_advice=stateless_advice,
        )
        store.record_band_messages(bundle.messages, replace=True, incident_id=incident.id)
        return TriggerIncidentResponse(
            incident=incident,
            triage=bundle,
            burstLogs=store.get_logs(limit=8),
            blockedActions=[],
            causalChain=[],
            basedOn=[],
            usedHindsight=False,
        )

    triage_query = (
        f"Incident {incident.id} on {payload.service}: {payload.error_log}. "
        "Identify root cause chain, check prior incidents, and propose a validated patch."
    )
    recall_data, reflect_data = await _safe_hindsight_triage(
        query=triage_query,
        stage=payload.stage,
    )

    bundle = store.build_triage_bundle(
        stage=payload.stage,
        incident=incident,
        hindsight_recall=recall_data,
        hindsight_reflect=reflect_data,
    )
    await war_room_commander.dispatch_alert(
        incident_id=incident.id,
        service=payload.service,
        error_log=payload.error_log,
        stage=payload.stage,
        source="ui",
        reflect_result=reflect_data,
        recall_result=recall_data,
    )
    store.record_band_messages(bundle.messages, replace=True, incident_id=incident.id)

    blocked_actions = [
        msg.warningBanner.title
        for msg in bundle.messages
        if msg.warningBanner is not None
    ]
    based_on = (reflect_data or {}).get("based_on") or [
        {"id": fact.incidentId, "type": fact.factType, "text": fact.content}
        for fact in bundle.recalledFacts
    ]
    causal_chain = incident.causalChain or []

    return TriggerIncidentResponse(
        incident=incident,
        triage=bundle,
        burstLogs=store.get_logs(limit=8),
        blockedActions=blocked_actions,
        causalChain=causal_chain,
        basedOn=based_on,
        usedHindsight=True,
    )


@router.post("/webhook/alert", response_model=TriggerIncidentResponse)
async def webhook_alert_alias(
    payload: Optional[TriggerIncidentRequest] = Body(default=None),
) -> TriggerIncidentResponse:
    req = payload or TriggerIncidentRequest(incident_id="", service="checkout-api")
    return await trigger_incident(req)


async def _retain_postmortem_background(
    incident_id: str,
    service: str,
    approved_by: str,
    commit_sha: str,
) -> None:
    try:
        async with httpx.AsyncClient(timeout=15.0):
            await postmortem_scribe.handle_human_approval(
                incident_id=incident_id,
                service=service,
                approved_by=approved_by,
                commit_sha=commit_sha,
                source="ui",
                apply_store_patch=False,
                retain_fn=retain_incident_experience,
            )
    except Exception as exc:  # pragma: no cover
        logger.info("Background postmortem scribe note for %s: %s", incident_id, exc)


@router.post("/incidents/{incident_id}/approve-patch", response_model=ApprovePatchResponse)
async def approve_incident_patch(
    incident_id: str,
    background_tasks: BackgroundTasks,
    request: Request,
    payload: Optional[ApprovePatchRequest] = Body(default=None),
) -> ApprovePatchResponse:
    """Apply real config patch to local or connected remote target, mark mitigated, and retain to Hindsight."""
    approved_by = payload.approved_by if payload else "@sre/oncall-lead"
    patch, commit_sha, retained_fact = store.apply_patch(incident_id, approved_by=approved_by)
    inc = store.get_incident(patch.incidentId)
    svc = inc.service if inc else "checkout-api"

    # If this service is linked to a live remote URL (e.g. Render testsite), heal it immediately
    with get_conn() as conn:
        t_row = conn.execute(
            "SELECT live_url FROM targets WHERE service_name = ? OR id = ? LIMIT 1",
            (svc, svc.lower()),
        ).fetchone()
    if t_row and t_row["live_url"]:
        http_client: Optional[httpx.AsyncClient] = getattr(request.app.state, "http_client", None)
        if http_client is not None:
            try:
                await http_client.post(f"{str(t_row['live_url']).rstrip('/')}/api/fault/reset", timeout=8.0)
            except Exception as exc:
                logger.info("Remote reset note for %s: %s", svc, exc)

    background_tasks.add_task(
        _retain_postmortem_background,
        patch.incidentId,
        svc,
        approved_by,
        commit_sha,
    )

    return ApprovePatchResponse(
        patch=patch,
        commitSha=commit_sha,
        retainedPostmortem=retained_fact,
        message=(
            f"Patch applied to {patch.filePath} ({commit_sha}). "
            f"Incident {patch.incidentId} mitigated and retained."
        ),
    )


@router.post("/patches/{patch_id}/approve", response_model=ApprovePatchResponse)
async def approve_patch_alias(
    patch_id: str,
    background_tasks: BackgroundTasks,
    request: Request,
    payload: Optional[ApprovePatchRequest] = Body(default=None),
) -> ApprovePatchResponse:
    return await approve_incident_patch(patch_id, background_tasks, request, payload)
