"""Band AI Desktop Post-Mortem Scribe agent (`@sre/postmortem-scribe`).

Listens for human patch approval events from either Band Desktop (`#sev1-war-room`)
or the RecallOps UI, retains the verified outcome in Hindsight, appends a versioned
post-mortem section to `demo-infra/runbooks/checkout-api.md`, and mirrors the
confirmation back to `#sev1-war-room` (with graceful `BAND_SIMULATION_FALLBACK`).
"""

from __future__ import annotations

import json
import logging
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import httpx
from band.platform import BandLink, PlatformEvent
from band.runtime import AgentRuntime, AgentTools, ExecutionContext
from band_rest.types.chat_message_request import ChatMessageRequest

try:
    from config import settings
    from schemas.recallops import BandMessage
    from services.hindsight_service import retain_incident_experience
    from state.store import store
except ImportError:  # pragma: no cover
    from backend.config import settings
    from backend.schemas.recallops import BandMessage
    from backend.services.hindsight_service import retain_incident_experience
    from backend.state.store import store

logger = logging.getLogger("recallops.band.postmortem_scribe")

_REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DEMO_RUNBOOK_PATH = _REPO_ROOT / "demo-infra" / "runbooks" / "checkout-api.md"
_VERSION_RE = re.compile(r"\*\*Current Version:\*\*\s*`v(\d+)\.(\d+)`")


def _next_runbook_version(markdown: str) -> str:
    match = _VERSION_RE.search(markdown)
    if not match:
        return "v4.4"
    major, minor = int(match.group(1)), int(match.group(2))
    return f"v{major}.{minor + 1}"


def append_versioned_postmortem(
    *,
    incident_id: str,
    service: str,
    commit_sha: str,
    approved_by: str,
    root_cause: str,
    fix_summary: str,
    runbook_path: Path = DEMO_RUNBOOK_PATH,
) -> tuple[str, str]:
    """Append a versioned postmortem entry to `demo-infra/runbooks/checkout-api.md`."""
    runbook_path.parent.mkdir(parents=True, exist_ok=True)
    if runbook_path.exists():
        existing = runbook_path.read_text(encoding="utf-8")
    else:
        existing = (
            "# Runbook #12: checkout-api Redis Pool & HPA Immunity SOP\n\n"
            f"- **Service:** `{service}` (Production · `k8s-us-east`)\n"
            "- **Current Version:** `v4.3`\n"
            "- **Hindsight Bank:** `infra-prod`\n\n"
            "## Versioned Post-Mortem History\n"
        )

    next_ver = _next_runbook_version(existing)
    if _VERSION_RE.search(existing):
        updated = _VERSION_RE.sub(f"**Current Version:** `{next_ver}`", existing, count=1)
    else:
        updated = existing

    date_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    entry = (
        f"\n### {next_ver} ({date_str}) — Automated Post-Mortem ({incident_id})\n"
        f"- **Outcome:** `MITIGATED` (`commit {commit_sha}`, approved by `{approved_by}`)\n"
        f"- **Root Cause:** {root_cause}\n"
        f"- **Blocked Action:** Blind pod restart prohibited per `INC-004` & `INC-011` (`3.2x`–`3.8x` storm guard)\n"
        f"- **Verified Fix:** {fix_summary}\n"
        "- **Retained By:** `@sre/postmortem-scribe` -> Hindsight bank `infra-prod`\n"
    )
    final_md = updated.rstrip() + "\n" + entry
    runbook_path.write_text(final_md, encoding="utf-8")
    return next_ver, str(runbook_path)


class PostmortemScribeAgent:
    """Listens for approval events from Band Desktop or UI and closes the Hindsight Outcome Loop."""

    handle: str = "@sre/postmortem-scribe"

    def __init__(self, room_name: Optional[str] = None) -> None:
        self.room_name = room_name or settings.BAND_ROOM or "#sev1-war-room"
        self.agent_id = settings.BAND_SCRIBE_AGENT_ID or "postmortem-scribe"
        self._link: Optional[BandLink] = None
        self._runtime: Optional[AgentRuntime] = None

    def _create_band_link(self) -> BandLink:
        return BandLink(
            agent_id=self.agent_id,
            api_key=settings.BAND_API_KEY or "band-sim-key",
            ws_url=settings.BAND_WS_URL,
            rest_url=settings.BAND_REST_URL,
        )

    def build_runtime(self) -> AgentRuntime:
        """Listen on `#sev1-war-room` for human approval commands (e.g. `approve patch` / `/approve`)."""
        link = self._create_band_link()

        async def _on_execute(ctx: ExecutionContext, event: PlatformEvent) -> None:
            content = str(getattr(event, "content", "") or "").strip()
            lowered = content.lower()
            if not content:
                return
            sender = str(getattr(event, "sender_name", "") or "@sre/oncall-lead")
            if sender in (self.handle, self.agent_id):
                return

            if not any(tok in lowered for tok in ("approve", "lgtm", "merge patch", "apply patch")):
                return

            result = await self.handle_human_approval(
                incident_id="INC-016",
                approved_by=sender,
                source="band",
                apply_store_patch=True,
            )
            try:
                tools = AgentTools.from_context(ctx)
                await tools.send_message(content=result["bandPayload"]["content"], mentions=[])
            except Exception as exc:  # pragma: no cover
                logger.warning("Postmortem scribe AgentTools send fallback: %s", exc)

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

    async def _post_confirmation_to_band(self, payload: dict[str, Any]) -> tuple[bool, Optional[str]]:
        if not settings.BAND_API_KEY:
            return False, "BAND_API_KEY not set"
        link = self._link or self._create_band_link()
        try:
            chats_resp = await link.rest.agent_api_chats.list_agent_chats()
            chats = getattr(chats_resp, "data", None) or getattr(chats_resp, "chats", None) or []
            target_slug = self.room_name.lstrip("#").lower()
            chat_id: Optional[str] = None
            for chat in chats:
                if str(getattr(chat, "name", "") or "").lstrip("#").lower() == target_slug:
                    chat_id = str(chat.id)
                    break
            if not chat_id:
                return False, f"Band room '{self.room_name}' not found"

            await link.rest.agent_api_messages.create_agent_chat_message(
                chat_id,
                message=ChatMessageRequest(content=payload["content"], mentions=[]),
            )
            return True, None
        except Exception as exc:
            return False, f"{type(exc).__name__}: {exc}"

    async def handle_human_approval(
        self,
        *,
        incident_id: str = "INC-016",
        service: str = "checkout-api",
        approved_by: str = "@sre/oncall-lead",
        commit_sha: str = "f49d2b8",
        source: str = "ui",
        apply_store_patch: bool = False,
        retain_fn: Optional[Any] = None,
        client: Optional[httpx.AsyncClient] = None,
    ) -> dict[str, Any]:
        """Retain verified outcome in Hindsight, version `demo-infra/runbooks/checkout-api.md`, and mirror to Band."""
        ts = datetime.now(timezone.utc).strftime("%H:%M:%S UTC")

        if apply_store_patch:
            patch, commit_sha, _ = store.apply_patch(incident_id, approved_by=approved_by)
        else:
            patch = store.get_patch_for_incident(incident_id)

        patch_path = patch.filePath if patch else "config/redis-pool.yaml"
        root_cause = (
            "ConfigMap / pool drift detected on target service causing HTTP 504 saturation."
        )
        fix_summary = (
            f"Applied verified patch to `{patch_path}` (commit `{commit_sha}`) without pod restarts."
        )

        # 1. Retain verified Experience into Hindsight using deterministic doc ID
        retention_text = (
            f"Experience {incident_id} (@sre/postmortem-scribe): {root_cause} "
            f"Blocked blind pod restart per INC-004 directive. {fix_summary} "
            f"Approved by {approved_by} (commit {commit_sha})."
        )
        retained_to_hindsight = False
        retain_cb = retain_fn or retain_incident_experience
        try:
            try:
                await retain_cb(
                    incident_id=incident_id,
                    content=retention_text,
                    tags=[service, "redis-pool", "immunity", "postmortem-scribe"],
                    context="Human-approved patch retained by @sre/postmortem-scribe",
                    metadata={
                        "agent": self.handle,
                        "approved_by": approved_by,
                        "commit_sha": commit_sha,
                        "source": source,
                    },
                )
                retained_to_hindsight = True
            except Exception as exc:
                logger.info("Hindsight retention offline for %s (%s); kept in local store.", incident_id, exc)
        except Exception as exc:  # pragma: no cover
            logger.info("Hindsight retention wrapper error for %s: %s", incident_id, exc)

        # 2. Append versioned post-mortem entry to demo-infra/runbooks/checkout-api.md
        runbook_version, runbook_file = append_versioned_postmortem(
            incident_id=incident_id,
            service=service,
            commit_sha=commit_sha,
            approved_by=approved_by,
            root_cause=root_cause,
            fix_summary=fix_summary,
        )

        # 3. Compose Band room update and mirror to War Room feed
        scribe_content = (
            f"Post-mortem retained for **{incident_id}** (`commit {commit_sha}`, approved by `{approved_by}`). "
            f"Updated `demo-infra/runbooks/checkout-api.md` to **{runbook_version}** and closed Hindsight "
            "Outcome Loop in bank `infra-prod`."
        )
        scribe_msg = BandMessage(
            id=f"band-{incident_id.lower()}-postmortem-{runbook_version.replace('.', '')}",
            author=self.handle,
            handle=self.handle,
            role="system",
            timestamp=ts,
            content=scribe_content,
            citations=[incident_id, "INC-004", f"Runbook {runbook_version}"],
        )
        feed = store.record_band_messages([scribe_msg], replace=False)

        band_payload: dict[str, Any] = {
            "room": self.room_name,
            "agent": self.handle,
            "incidentId": incident_id,
            "commitSha": commit_sha,
            "runbookVersion": runbook_version,
            "runbookPath": "demo-infra/runbooks/checkout-api.md",
            "retainedToHindsight": retained_to_hindsight,
            "content": scribe_content,
            "timestamp": ts,
        }

        delivered, delivery_reason = await self._post_confirmation_to_band(band_payload)
        simulated_fallback = not delivered
        if simulated_fallback:
            if not settings.BAND_SIMULATION_FALLBACK:
                raise RuntimeError(f"Band scribe post failed and simulation fallback disabled: {delivery_reason}")
            logger.info(
                "[BAND SIMULATION FALLBACK] room=%s reason=%s payload=%s",
                self.room_name,
                delivery_reason,
                json.dumps(band_payload, ensure_ascii=False),
            )

        return {
            "ok": True,
            "room": self.room_name,
            "runbookVersion": runbook_version,
            "runbookPath": runbook_file,
            "retainedToHindsight": retained_to_hindsight,
            "deliveredToBand": delivered,
            "simulatedFallback": simulated_fallback,
            "bandPayload": band_payload,
            "message": scribe_msg.model_dump(),
            "feed": [m.model_dump() for m in feed],
        }


postmortem_scribe = PostmortemScribeAgent()
