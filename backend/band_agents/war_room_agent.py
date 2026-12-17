"""Band AI Desktop `#sev1-war-room` Triage Commander agent (`@sre/triage-commander`).

Connects via `band-sdk` (`BandLink`, `AgentRuntime`, `ExecutionContext`, `AgentTools`)
when Band Desktop (`jamd`) / Band API credentials are live, and gracefully logs +
mirrors the exact room payload when `BAND_SIMULATION_FALLBACK=true` during local dev.
"""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any, Optional

import httpx
from band.platform import BandLink, PlatformEvent
from band.runtime import AgentRuntime, AgentTools, ExecutionContext
from band_rest.types.chat_message_request import ChatMessageRequest

try:
    from config import settings
    from schemas.recallops import BandMessage, BandMessageWarning, DemoStage
    from services.hindsight_service import recall_context, reflect_triage
    from state.store import store
except ImportError:  # pragma: no cover
    from backend.config import settings
    from backend.schemas.recallops import BandMessage, BandMessageWarning, DemoStage
    from backend.services.hindsight_service import recall_context, reflect_triage
    from backend.state.store import store

logger = logging.getLogger("recallops.band.war_room")

TARGET_CONFIG_PATH = "demo-infra/k8s/redis-pool.yaml"


def _ist_timestamp() -> str:
    return datetime.now(timezone.utc).strftime("%H:%M:%S UTC")


class WarRoomCommanderAgent:
    """Orchestrates `@sre/triage-commander` inside Band AI Desktop `#sev1-war-room`."""

    handle: str = "@sre/triage-commander"
    coder_handle: str = "@sre/coder"

    def __init__(self, room_name: Optional[str] = None) -> None:
        self.room_name = room_name or settings.BAND_ROOM or "#sev1-war-room"
        self.agent_id = settings.BAND_AGENT_ID or "triage-commander"
        self._link: Optional[BandLink] = None
        self._runtime: Optional[AgentRuntime] = None

    def _create_band_link(self) -> BandLink:
        """Instantiate the official `band.platform.BandLink` client."""
        return BandLink(
            agent_id=self.agent_id,
            api_key=settings.BAND_API_KEY or "band-sim-key",
            ws_url=settings.BAND_WS_URL,
            rest_url=settings.BAND_REST_URL,
        )

    def build_runtime(self) -> AgentRuntime:
        """Build an `AgentRuntime` listener for `#sev1-war-room` events in Band AI Desktop."""
        link = self._create_band_link()

        async def _on_execute(ctx: ExecutionContext, event: PlatformEvent) -> None:
            content = str(getattr(event, "content", "") or "").strip()
            if not content:
                return
            sender = str(getattr(event, "sender_name", "") or "@k8s-alerts")
            # Ignore self-echo messages authored by this agent
            if sender in (self.handle, self.agent_id):
                return

            result = await self.dispatch_alert(
                incident_id="INC-016",
                service="checkout-api",
                error_log=content,
                stage="INC_20",
                source="band",
                sender_handle=sender,
            )

            # Reply directly back into the live Band room via AgentTools
            try:
                tools = AgentTools.from_context(ctx)
                await tools.send_message(
                    content=result["bandPayload"]["content"],
                    mentions=[self.coder_handle],
                )
            except Exception as exc:  # pragma: no cover - requires live Band WS room session
                logger.warning("AgentTools send_message fallback (%s): %s", self.room_name, exc)

        self._link = link
        self._runtime = AgentRuntime(
            link=link,
            agent_id=self.agent_id,
            on_execute=_on_execute,
            room_filter=lambda room: (
                room.get("name") in (self.room_name, self.room_name.lstrip("#"))
            ),
        )
        return self._runtime

    async def _probe_jamd_reachable(self, client: httpx.AsyncClient) -> bool:
        """Check whether local Band Desktop daemon (`jamd`) is reachable."""
        daemon_url = (settings.BAND_DAEMON_URL or "").rstrip("/")
        if not daemon_url:
            return False
        for path in ("/health", "/v1/health", "/"):
            try:
                resp = await client.get(f"{daemon_url}{path}", timeout=0.8)
                if resp.status_code < 500:
                    return True
            except httpx.HTTPError:
                continue
        return False

    async def _post_via_band_sdk(self, room_payload: dict[str, Any]) -> tuple[bool, Optional[str]]:
        """Send `ChatMessageRequest` to `#sev1-war-room` via `BandLink.rest` when configured."""
        if not settings.BAND_API_KEY:
            return False, "BAND_API_KEY not set"

        link = self._link or self._create_band_link()
        try:
            chats_resp = await link.rest.agent_api_chats.list_agent_chats()
            chats = getattr(chats_resp, "data", None) or getattr(chats_resp, "chats", None) or []
            target_chat_id: Optional[str] = None
            target_slug = self.room_name.lstrip("#").lower()
            for chat in chats:
                name = str(getattr(chat, "name", "") or "").lstrip("#").lower()
                if name == target_slug or getattr(chat, "id", None) == self.room_name:
                    target_chat_id = str(chat.id)
                    break

            if not target_chat_id:
                return False, f"Band room '{self.room_name}' not found in list_agent_chats()"

            msg_req = ChatMessageRequest(
                content=room_payload["content"],
                mentions=room_payload.get("mentions", []),  # type: ignore[arg-type]
            )
            await link.rest.agent_api_messages.create_agent_chat_message(
                target_chat_id,
                message=msg_req,
            )
            return True, None
        except Exception as exc:
            return False, f"{type(exc).__name__}: {exc}"

    async def dispatch_alert(
        self,
        *,
        incident_id: str = "INC-016",
        service: str = "checkout-api",
        error_log: str = (
            "Envoy 504 Gateway Timeout · RedisPoolExhausted (max_connections=50) "
            "during HPA scale-out after deploy-441"
        ),
        stage: DemoStage = "INC_20",
        source: str = "ui",
        sender_handle: str = "@k8s-alerts",
        reflect_result: Optional[dict[str, Any]] = None,
        recall_result: Optional[dict[str, Any]] = None,
        client: Optional[httpx.AsyncClient] = None,
    ) -> dict[str, Any]:
        """Query Hindsight, compose the `#sev1-war-room` root-cause brief, and `@mention @sre/coder`."""
        ts = _ist_timestamp()
        own_client = client is None
        http_client = client or httpx.AsyncClient(timeout=5.0)

        try:
            # 1. Query Hindsight reflect_triage when stage uses memory (or caller passed precomputed reflect)
            triage_query = (
                f"SEV-1 on {service} ({incident_id}): {error_log}. "
                "Verify causal chain, check if pod restarts worsened prior outages, and propose exact file patch."
            )
            reflect_data = reflect_result
            recall_data = recall_result
            if stage != "OFF":
                if recall_data is None:
                    try:
                        recall_data = await recall_context(
                            query=triage_query,
                            tags=[service, "redis-pool"],
                            max_tokens=2048,
                        )
                    except Exception as exc:
                        logger.info("Band agent Hindsight recall offline (%s); using store memory.", exc)
                if reflect_data is None:
                    try:
                        reflect_data = await reflect_triage(
                            query=triage_query,
                            stage=stage,
                        )
                    except Exception as exc:
                        logger.info("Band agent Hindsight reflect offline (%s); using store synthesis.", exc)

            triage_info = (reflect_data or {}).get("triage") or {}
            causal_chain: list[str] = triage_info.get("causal_chain") or [
                "deploy-441",
                "hpa-config",
                "redis-pool",
                "checkout-504",
            ]
            root_cause = triage_info.get("root_cause") or (
                "deploy-441 ConfigMap drift reverted redis.max_connections=50 and HPA "
                "stabilization_window_seconds=30, causing HPA thrash and Redis pool exhaustion."
            )
            blocked_warning = BandMessageWarning(
                title="BLOCKED: Do NOT restart checkout-api pods (INC-004 & INC-011)",
                body=(
                    "Restarting pods during RedisPoolExhausted amplified the TCP SYN connection storm "
                    "by 3.2x in INC-004 and 3.8x in INC-011."
                ),
                citedIncidents=["INC-004", "INC-011"],
            )

            # 2. Compose War Room messages to mirror both into Band Desktop & RecallOps UI
            incoming_alert_msg = BandMessage(
                id=f"band-{incident_id.lower()}-alert",
                author=sender_handle,
                handle=sender_handle,
                role="webhook",
                timestamp=ts,
                content=f"[{source.upper()} -> {self.room_name}] {incident_id} on {service}: {error_log}",
            )

            if stage == "OFF":
                commander_content = (
                    f"[Stateless Mode · Memory OFF] Received {incident_id} on {service}. "
                    "No prior incident context retrieved; manual investigation required before applying cluster changes."
                )
                commander_msg = BandMessage(
                    id=f"band-{incident_id.lower()}-triage-off",
                    author=self.handle,
                    handle=self.handle,
                    role="triage-agent",
                    timestamp=ts,
                    content=commander_content,
                )
                room_messages = [incoming_alert_msg, commander_msg]
                handoff_mentions: list[str] = []
            else:
                handoff_mentions = [self.coder_handle]
                commander_content = (
                    f"**Root Cause ({incident_id}):** {root_cause}\n"
                    f"**Causal Chain:** `{' -> '.join(causal_chain)}`\n"
                    "**DO NOT REPEAT (INC-004 Warning):** Pod restart is BLOCKED — caused a 3.2x Redis connection storm in INC-004 (and 3.8x in INC-011).\n"
                    f"**Action Handoff ({self.coder_handle}):** Patch `{TARGET_CONFIG_PATH}` -> set "
                    "`redis.max_connections: 200` (from `50`), `redis.retry_backoff_ms: 50`, "
                    "`redis.backoff_jitter_max_ms: 1200`, and `hpa.stabilization_window_seconds: 300` (from `30`). "
                    "Run YAML validation and open diff for 1-click SRE approval."
                )
                commander_msg = BandMessage(
                    id=f"band-{incident_id.lower()}-triage-{stage.lower()}",
                    author=self.handle,
                    handle=self.handle,
                    role="triage-agent",
                    timestamp=ts,
                    content=commander_content,
                    citations=["Runbook #12"],
                    warningBanner=blocked_warning,
                    causalChain=causal_chain,
                    observations=store.get_observations(),
                    mentions=handoff_mentions,
                )
                room_messages = [incoming_alert_msg, commander_msg]

                if stage == "INC_20":
                    patch = store.generate_real_patch(incident_id=incident_id, service=service)
                    if patch:
                        coder_msg = BandMessage(
                            id=f"band-{incident_id.lower()}-coder",
                            author=self.coder_handle,
                            handle=self.coder_handle,
                            role="coding-agent",
                            timestamp=ts,
                            content=(
                                f"Picked up {self.handle} handoff in {self.room_name}. Generated real diff on "
                                f"`{patch.filePath}` ({patch.title}). Standing by for SRE approval; `@sre/postmortem-scribe` subscribed."
                            ),
                            patchId=patch.id,
                            mentions=["@sre/postmortem-scribe"],
                        )
                        room_messages.append(coder_msg)

            # 3. Attempt delivery to Band Desktop (`jamd`) / Band REST; fall back cleanly if unreachable
            jamd_reachable = await self._probe_jamd_reachable(http_client)
            delivered = False
            delivery_reason: Optional[str] = None

            band_payload: dict[str, Any] = {
                "room": self.room_name,
                "agent": self.handle,
                "incidentId": incident_id,
                "service": service,
                "stage": stage,
                "targetFile": TARGET_CONFIG_PATH,
                "content": commander_msg.content,
                "mentions": handoff_mentions,
                "causalChain": causal_chain if stage != "OFF" else [],
                "blockedAction": blocked_warning.title if stage != "OFF" else None,
                "timestamp": ts,
            }

            if jamd_reachable or settings.BAND_API_KEY:
                delivered, delivery_reason = await self._post_via_band_sdk(band_payload)
            else:
                delivery_reason = f"Band Desktop daemon (jamd) unreachable at {settings.BAND_DAEMON_URL}"

            simulated_fallback = not delivered
            if simulated_fallback:
                if not settings.BAND_SIMULATION_FALLBACK:
                    raise RuntimeError(f"Band dispatch failed and simulation fallback disabled: {delivery_reason}")
                logger.info(
                    "[BAND SIMULATION FALLBACK] room=%s reason=%s payload=%s",
                    self.room_name,
                    delivery_reason,
                    json.dumps(band_payload, ensure_ascii=False),
                )

            # Mirror directly into shared store feed so War Room UI stays in sync
            feed = store.record_band_messages(room_messages, replace=(source == "ui"))

            return {
                "ok": True,
                "room": self.room_name,
                "deliveredToBand": delivered,
                "simulatedFallback": simulated_fallback,
                "jamdReachable": jamd_reachable,
                "deliveryNote": "Delivered to Band AI Desktop" if delivered else delivery_reason,
                "bandPayload": band_payload,
                "messages": [m.model_dump() for m in room_messages],
                "feed": [m.model_dump() for m in feed],
            }
        finally:
            if own_client:
                await http_client.aclose()


war_room_commander = WarRoomCommanderAgent()
