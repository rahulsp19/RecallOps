"""Bidirectional Band AI Desktop (`#sev1-war-room`) sync & dispatch routes."""

from __future__ import annotations

from typing import Any, Literal, Optional

import httpx
from fastapi import APIRouter, Request
from pydantic import BaseModel, ConfigDict, Field

try:
    from band_agents.postmortem_scribe import postmortem_scribe
    from band_agents.war_room_agent import war_room_commander
    from config import settings
    from schemas.recallops import BandMessage, DemoStage
    from state.store import store
except ImportError:  # pragma: no cover
    from backend.band_agents.postmortem_scribe import postmortem_scribe
    from backend.band_agents.war_room_agent import war_room_commander
    from backend.config import settings
    from backend.schemas.recallops import BandMessage, DemoStage
    from backend.state.store import store

router = APIRouter(prefix="/api/band", tags=["band"])


class BandDispatchRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    event_type: Literal["alert_triggered", "band_message", "human_approval"] = Field(
        default="alert_triggered",
        alias="eventType",
    )
    source: Literal["ui", "band"] = "ui"
    room: str = "#sev1-war-room"
    incident_id: str = Field(default="INC-016", alias="incidentId")
    service: str = "checkout-api"
    stage: DemoStage = "INC_20"
    author: str = "@k8s-alerts"
    content: str = (
        "Envoy 504 Gateway Timeout · RedisPoolExhausted (max_connections=50) "
        "during HPA scale-out after deploy-441 (sha: a8f31c9)"
    )
    approved_by: str = Field(default="@sre/oncall-lead", alias="approvedBy")


class BandDispatchResponse(BaseModel):
    ok: bool = True
    eventType: str
    room: str
    deliveredToBand: bool
    simulatedFallback: bool
    jamdReachable: bool = False
    deliveryNote: Optional[str] = None
    bandPayload: dict[str, Any] = Field(default_factory=dict)
    runbookVersion: Optional[str] = None
    runbookPath: Optional[str] = None
    retainedToHindsight: bool = False
    feed: list[BandMessage] = Field(default_factory=list)


@router.get("/messages", response_model=list[BandMessage])
async def get_band_messages() -> list[BandMessage]:
    """Return mirrored `#sev1-war-room` messages so UI and Band Desktop stay synchronized."""
    return store.get_band_messages()


@router.post("/dispatch", response_model=BandDispatchResponse)
async def dispatch_band_event(
    payload: BandDispatchRequest,
    request: Request,
) -> BandDispatchResponse:
    """Sync alerts, direct Band room messages, and human patch approvals between UI and Band Desktop."""
    http_client: Optional[httpx.AsyncClient] = getattr(request.app.state, "http_client", None)

    if payload.event_type == "human_approval":
        approval_res = await postmortem_scribe.handle_human_approval(
            incident_id=payload.incident_id,
            service=payload.service,
            approved_by=payload.approved_by,
            source=payload.source,
            apply_store_patch=True,
            client=http_client,
        )
        return BandDispatchResponse(
            ok=True,
            eventType=payload.event_type,
            room=approval_res["room"],
            deliveredToBand=approval_res["deliveredToBand"],
            simulatedFallback=approval_res["simulatedFallback"],
            bandPayload=approval_res["bandPayload"],
            runbookVersion=approval_res["runbookVersion"],
            runbookPath=approval_res["runbookPath"],
            retainedToHindsight=approval_res["retainedToHindsight"],
            feed=store.get_band_messages(),
        )

    # Ensure incident exists in store when alert is pasted directly into #sev1-war-room
    store.ensure_incident(
        incident_id=payload.incident_id,
        service=payload.service,
        error_log=payload.content,
        stage=payload.stage,
    )
    triage_res = await war_room_commander.dispatch_alert(
        incident_id=payload.incident_id,
        service=payload.service,
        error_log=payload.content,
        stage=payload.stage,
        source=payload.source,
        sender_handle=payload.author,
        client=http_client,
    )
    return BandDispatchResponse(
        ok=True,
        eventType=payload.event_type,
        room=triage_res["room"],
        deliveredToBand=triage_res["deliveredToBand"],
        simulatedFallback=triage_res["simulatedFallback"],
        jamdReachable=triage_res["jamdReachable"],
        deliveryNote=triage_res.get("deliveryNote"),
        bandPayload=triage_res["bandPayload"],
        feed=store.get_band_messages(),
    )
