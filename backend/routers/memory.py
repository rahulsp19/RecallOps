"""Hindsight Memory Bank, SQLite Directives CRUD, and real Learning Curve metrics routes."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel

try:
    from config import settings
    from db import get_conn
    from schemas.recallops import (
        DemoStage,
        Directive,
        MemoryBankSnapshot,
        MemoryInspectorResponse,
        ReflectMemoryRequest,
        ReflectMemoryResponse,
    )
    from services.hindsight_service import get_memory_inspector_state, reflect_triage
    from state.store import store
except ImportError:  # pragma: no cover
    from backend.config import settings
    from backend.db import get_conn
    from backend.schemas.recallops import (
        DemoStage,
        Directive,
        MemoryBankSnapshot,
        MemoryInspectorResponse,
        ReflectMemoryRequest,
        ReflectMemoryResponse,
    )
    from backend.services.hindsight_service import get_memory_inspector_state, reflect_triage
    from backend.state.store import store

logger = logging.getLogger("recallops.routers.memory")

router = APIRouter(prefix="/api/memory", tags=["memory"])


class CreateDirectiveRequest(BaseModel):
    rule: str
    rationale: str = "Enforced SRE operational safety directive"
    severity: str = "high"


async def _fetch_live_inspector_state() -> Optional[dict[str, Any]]:
    if not settings.HINDSIGHT_API_URL:
        return None
    try:
        return await get_memory_inspector_state()
    except Exception as exc:
        logger.info("Hindsight inspector live fetch skipped/offline (%s); using SQLite memory state.", exc)
        return None


@router.get("/inspector", response_model=MemoryInspectorResponse)
async def get_inspector(
    stage: DemoStage = Query(default="INC_20"),
) -> MemoryInspectorResponse:
    """Return Hindsight Brain Inspector & Memory Bank KPIs computed from real SQLite + Hindsight state."""
    live_state = None if stage == "OFF" else await _fetch_live_inspector_state()
    return store.build_memory_inspector_response(stage=stage, hindsight_state=live_state)


@router.get("/bank", response_model=MemoryBankSnapshot)
async def get_bank_snapshot(
    stage: DemoStage = Query(default="INC_20"),
) -> MemoryBankSnapshot:
    return store.build_bank_snapshot(stage=stage)


@router.post("/reflect", response_model=ReflectMemoryResponse)
async def reflect_memory(
    payload: ReflectMemoryRequest,
) -> ReflectMemoryResponse:
    """Trigger real Hindsight synthesis / reflection across retained outcomes."""
    if payload.stage != "OFF" and settings.HINDSIGHT_API_URL:
        try:
            await reflect_triage(
                query=f"Consolidate operational mental model post {payload.incidentId}",
                stage=payload.stage,
            )
        except Exception as exc:
            logger.info("Hindsight reflect skipped/offline (%s); synthesizing from SQLite.", exc)

    observations = [] if payload.stage == "OFF" else store.get_observations()
    return ReflectMemoryResponse(
        bankId=store.bank_id,
        reflectedAt=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        mentalModel=store.build_mental_model(),
        newObservations=observations,
        retainedIncidentId=payload.incidentId,
    )


@router.get("/directives", response_model=list[Directive])
async def list_directives() -> list[Directive]:
    return store.get_directives()


@router.post("/directives", response_model=Directive)
async def create_directive(payload: CreateDirectiveRequest) -> Directive:
    return store.add_directive(
        rule=payload.rule,
        rationale=payload.rationale,
        severity=payload.severity,
    )


@router.delete("/directives/{directive_id}")
async def delete_directive(directive_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute("DELETE FROM directives WHERE id = ?", (directive_id,))
    return {"ok": True, "deleted": directive_id}


@router.get("/learning-curve")
async def get_learning_curve() -> dict[str, Any]:
    """Compute real live learning curve telemetry from SQLite incidents, probes, and retained facts."""
    incidents = store.get_all_incidents()
    facts = store.get_facts()
    resolved = [i for i in incidents if i.status in ("mitigated", "resolved")]
    open_incs = [i for i in incidents if i.status in ("open", "investigating")]

    with get_conn() as conn:
        probe_count = conn.execute("SELECT COUNT(*) FROM probe_samples").fetchone()[0]
        target_count = conn.execute("SELECT COUNT(*) FROM targets").fetchone()[0]

    avg_mttr = (
        round(sum(max(1, i.mttrMinutes) for i in resolved) / len(resolved), 1)
        if resolved
        else None
    )

    return {
        "bankId": store.bank_id,
        "totalIncidents": len(incidents),
        "resolvedIncidents": len(resolved),
        "openIncidents": len(open_incs),
        "retainedExperiences": len(facts),
        "connectedTargets": int(target_count),
        "totalProbes": int(probe_count),
        "averageMttrMinutes": avg_mttr,
        "recentResolved": [
            {
                "id": i.id,
                "service": i.service,
                "mttrMinutes": max(1, i.mttrMinutes),
                "confidence": i.recallConfidence or 90,
                "timestamp": i.resolvedAt or i.timestamp,
                "winningFix": i.winningFix,
            }
            for i in resolved[:10]
        ],
    }
