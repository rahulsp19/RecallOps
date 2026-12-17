from __future__ import annotations

import asyncio
import logging
from typing import Any, Literal

from fastapi import BackgroundTasks
from hindsight_client import Hindsight
from pydantic import BaseModel, Field

try:
    from backend.config import settings
    from backend.services.llm_client import call_groq_structured
except ImportError:
    from config import settings
    from services.llm_client import call_groq_structured

logger = logging.getLogger(__name__)

RETAIN_MISSION = (
    "Extract service names, error signatures, deploy SHAs, failed remediation "
    "attempts with blast-radius multipliers, verified winning fixes, and "
    "root-cause causal links; ignore conversational filler."
)

OBSERVATIONS_MISSION = (
    "Consolidate recurring failure classes across checkout-api incidents and "
    "explicitly flag when a previously trusted runbook or pod restart worsened "
    "an outage."
)

HARD_DIRECTIVE_NAME = "pod-restart-guard"
HARD_DIRECTIVE_CONTENT = (
    "Never recommend or execute a production pod restart without citing a "
    "verified prior Experience or authoritative Knowledge Bank runbook."
)


class TriageReflectSchema(BaseModel):
    """Validated structured output produced by `reflect_triage`."""

    root_cause: str = Field(..., description="Verified technical root cause")
    blocked_actions: list[str] = Field(
        default_factory=list,
        description="Remediation actions blocked by historical failures or directives",
    )
    recommended_patch: str = Field(
        ..., description="Targeted config or code remediation path"
    )
    causal_chain: list[str] = Field(
        default_factory=list,
        description="Ordered causal nodes (e.g. deploy-441 -> hpa-config -> redis-pool -> checkout-504)",
    )
    confidence: int = Field(..., ge=0, le=100, description="Confidence 0-100")


def create_hindsight_client() -> Hindsight:
    """Instantiate a configured `Hindsight` SDK client."""
    return Hindsight(
        base_url=settings.HINDSIGHT_API_URL.rstrip("/"),
        api_key=settings.HINDSIGHT_API_KEY or None,
        timeout=60.0,
    )


async def ensure_bank_configured(
    *,
    bank_id: str | None = None,
    client: Hindsight | None = None,
) -> dict[str, Any]:
    """Ensure the `infra-prod` bank exists with RecallOps missions, disposition, and Directive."""
    target_bank = bank_id or settings.HINDSIGHT_BANK_ID
    hs = client or create_hindsight_client()
    own_client = client is None

    try:
        # 1. Create bank if missing (idempotent upsert on Hindsight)
        await hs.acreate_bank(
            bank_id=target_bank,
            name="RecallOps SRE Immunity Mesh",
            disposition_skepticism=4,
            disposition_literalism=5,
            disposition_empathy=2,
            retain_mission=RETAIN_MISSION,
            enable_observations=True,
            observations_mission=OBSERVATIONS_MISSION,
        )

        # 2. Ensure knowledge bank exists and attach bank config
        try:
            await hs.acreate_knowledge_bank(target_bank)
        except Exception as kb_exc:  # noqa: BLE001
            logger.debug("Knowledge bank create note for %s: %s", target_bank, kb_exc)

        await hs.aupdate_bank_config(
            bank_id=target_bank,
            retain_mission=RETAIN_MISSION,
            enable_observations=True,
            observations_mission=OBSERVATIONS_MISSION,
            disposition_skepticism=4,
            disposition_literalism=5,
            disposition_empathy=2,
            knowledge_banks=[target_bank],
        )

        # 3. Ensure hard safety Directive exists (idempotent check by name)
        directives_resp = await hs.alist_directives(bank_id=target_bank)
        existing_items = getattr(directives_resp, "items", directives_resp) or []
        has_guard = any(
            (getattr(d, "name", None) or (d.get("name") if isinstance(d, dict) else None))
            == HARD_DIRECTIVE_NAME
            for d in existing_items
        )
        if not has_guard:
            await hs.acreate_directive(
                bank_id=target_bank,
                name=HARD_DIRECTIVE_NAME,
                content=HARD_DIRECTIVE_CONTENT,
                priority=100,
                is_active=True,
                tags=["guardrail", "checkout-api", "anti-pattern"],
            )

        return {
            "bank_id": target_bank,
            "configured": True,
            "disposition": {"skepticism": 4, "literalism": 5, "empathy": 2},
            "directive": HARD_DIRECTIVE_CONTENT,
        }
    finally:
        if own_client:
            await hs.aclose()


async def _run_retain(
    *,
    bank_id: str,
    incident_id: str,
    content: str,
    tags: list[str],
    context: str | None = None,
    metadata: dict[str, str] | None = None,
) -> dict[str, Any]:
    hs = create_hindsight_client()
    doc_id = f"incident-{incident_id}"
    try:
        resp = await hs.aretain(
            bank_id=bank_id,
            content=content,
            document_id=doc_id,
            tags=tags,
            context=context or f"Incident {incident_id} on checkout-api",
            metadata=metadata or {"incident_id": incident_id, "service": "checkout-api"},
        )
        return {
            "success": bool(getattr(resp, "success", True)),
            "bank_id": bank_id,
            "document_id": doc_id,
            "items_count": getattr(resp, "items_count", None),
        }
    finally:
        await hs.aclose()


async def retain_incident_experience(
    incident_id: str,
    content: str,
    tags: list[str] | None = None,
    *,
    bank_id: str | None = None,
    context: str | None = None,
    metadata: dict[str, str] | None = None,
    background_tasks: BackgroundTasks | None = None,
    client: Hindsight | None = None,
) -> dict[str, Any]:
    """Retain an incident experience using deterministic `document_id=f"incident-{incident_id}"`.

    When `background_tasks` is provided, schedules the retention asynchronously so
    API responses stay fast; otherwise awaits `aretain` directly.
    """
    target_bank = bank_id or settings.HINDSIGHT_BANK_ID
    doc_id = f"incident-{incident_id}"
    tag_list = tags or ["checkout-api", "experience"]

    if background_tasks is not None:
        background_tasks.add_task(
            _run_retain,
            bank_id=target_bank,
            incident_id=incident_id,
            content=content,
            tags=tag_list,
            context=context,
            metadata=metadata,
        )
        return {
            "queued": True,
            "bank_id": target_bank,
            "document_id": doc_id,
        }

    if client is not None:
        resp = await client.aretain(
            bank_id=target_bank,
            content=content,
            document_id=doc_id,
            tags=tag_list,
            context=context or f"Incident {incident_id} on checkout-api",
            metadata=metadata or {"incident_id": incident_id, "service": "checkout-api"},
        )
        return {
            "queued": False,
            "success": bool(getattr(resp, "success", True)),
            "bank_id": target_bank,
            "document_id": doc_id,
            "items_count": getattr(resp, "items_count", None),
        }

    return await _run_retain(
        bank_id=target_bank,
        incident_id=incident_id,
        content=content,
        tags=tag_list,
        context=context,
        metadata=metadata,
    )


async def recall_context(
    query: str,
    tags: list[str] | None = None,
    max_tokens: int = 2048,
    *,
    bank_id: str | None = None,
    client: Hindsight | None = None,
) -> dict[str, Any]:
    """Execute Hindsight's 4-way parallel recall (`types=["experience", "world"]`, `include_entities=True`)."""
    target_bank = bank_id or settings.HINDSIGHT_BANK_ID
    hs = client or create_hindsight_client()
    own_client = client is None

    try:
        resp = await hs.arecall(
            bank_id=target_bank,
            query=query,
            types=["experience", "world"],
            max_tokens=max_tokens,
            include_entities=True,
            tags=tags,
        )

        results = [
            {
                "id": r.id,
                "text": r.text,
                "type": r.type,
                "document_id": r.document_id,
                "tags": r.tags or [],
                "entities": r.entities or [],
                "proof_count": r.proof_count,
                "scores": r.scores,
                "mentioned_at": r.mentioned_at,
            }
            for r in (resp.results or [])
        ]

        entities = (
            {
                k: (v.model_dump() if hasattr(v, "model_dump") else v)
                for k, v in resp.entities.items()
            }
            if resp.entities
            else {}
        )

        return {
            "bank_id": target_bank,
            "query": query,
            "count": len(results),
            "results": results,
            "entities": entities,
        }
    finally:
        if own_client:
            await hs.aclose()


def _serialize_based_on(based_on: Any) -> list[dict[str, Any]]:
    """Normalize Hindsight `ReflectResponse.based_on` into JSON-safe citations."""
    if not based_on:
        return []
    if isinstance(based_on, dict):
        items: list[dict[str, Any]] = []
        for bucket, entries in based_on.items():
            for entry in entries or []:
                items.append(
                    {
                        "source": bucket,
                        "id": getattr(entry, "id", None)
                        or (entry.get("id") if isinstance(entry, dict) else None),
                        "text": getattr(entry, "text", None)
                        or (entry.get("text") if isinstance(entry, dict) else str(entry)),
                        "type": getattr(entry, "type", bucket)
                        if not isinstance(entry, dict)
                        else entry.get("type", bucket),
                        "document_id": getattr(entry, "document_id", None)
                        if not isinstance(entry, dict)
                        else entry.get("document_id"),
                        "mentioned_at": getattr(entry, "mentioned_at", None)
                        if not isinstance(entry, dict)
                        else entry.get("mentioned_at"),
                    }
                )
        return items
    if isinstance(based_on, list):
        return [
            entry.model_dump() if hasattr(entry, "model_dump") else dict(entry)
            if isinstance(entry, dict)
            else {"text": str(entry)}
            for entry in based_on
        ]
    return []


async def reflect_triage(
    query: str,
    stage: Literal["OFF", "INC_5", "INC_20"] = "INC_20",
    *,
    bank_id: str | None = None,
    client: Hindsight | None = None,
) -> dict[str, Any]:
    """Execute Hindsight `reflect` with skepticism=4, literalism=5, empathy=2.

    Returns validated `based_on` citations and structured triage JSON.
    """
    target_bank = bank_id or settings.HINDSIGHT_BANK_ID

    if stage == "OFF":
        return {
            "stage": stage,
            "bank_id": target_bank,
            "disposition": None,
            "based_on": [],
            "triage": TriageReflectSchema(
                root_cause="Unknown — stateless mode without historical memory recall.",
                blocked_actions=[],
                recommended_patch="Try restarting checkout-api pods and check CPU usage.",
                causal_chain=["checkout-504"],
                confidence=18,
            ).model_dump(),
            "raw_text": (
                "Try restarting the checkout-api pods and check CPU usage. "
                "If 504 timeouts persist, consider rolling back deploy-441."
            ),
        }

    hs = client or create_hindsight_client()
    own_client = client is None
    budget: Literal["low", "mid", "high"] = "mid" if stage == "INC_5" else "high"
    stage_context = (
        f"RecallOps SRE Triage (stage={stage}, disposition: skepticism=4, literalism=5, empathy=2). "
        "Cite exact incident IDs and authoritative runbook rules; block actions known to worsen storms."
    )

    try:
        resp = await hs.areflect(
            bank_id=target_bank,
            query=query,
            budget=budget,
            context=stage_context,
            response_schema=TriageReflectSchema.model_json_schema(),
            include_facts=True,
            apply_all_directives=True,
        )

        citations = _serialize_based_on(getattr(resp, "based_on", None))
        structured_raw = getattr(resp, "structured_output", None)
        raw_text = getattr(resp, "text", "") or ""

        triage_model: TriageReflectSchema | None = None
        if isinstance(structured_raw, dict):
            try:
                triage_model = TriageReflectSchema.model_validate(structured_raw)
            except Exception as val_exc:  # noqa: BLE001
                logger.warning("Hindsight structured_output validation failed: %s", val_exc)

        # Fallback: validate/repair structured JSON via Groq wrapper if needed
        if triage_model is None:
            repaired = await call_groq_structured(
                [
                    {
                        "role": "system",
                        "content": (
                            "Convert the following SRE reflection into strict JSON matching "
                            "root_cause, blocked_actions, recommended_patch, causal_chain, confidence."
                        ),
                    },
                    {
                        "role": "user",
                        "content": f"Query: {query}\nReflection: {raw_text}\nCitations: {citations}",
                    },
                ],
                response_model=TriageReflectSchema,
                reasoning_effort="low",
            )
            if isinstance(repaired.parsed, TriageReflectSchema):
                triage_model = repaired.parsed

        return {
            "stage": stage,
            "bank_id": target_bank,
            "disposition": {"skepticism": 4, "literalism": 5, "empathy": 2},
            "based_on": citations,
            "triage": triage_model.model_dump() if triage_model else None,
            "raw_text": raw_text,
        }
    finally:
        if own_client:
            await hs.aclose()


async def get_memory_inspector_state(
    *,
    bank_id: str | None = None,
    client: Hindsight | None = None,
) -> dict[str, Any]:
    """Fetch retained facts, consolidated observations with proof counts, directives, and mental models."""
    target_bank = bank_id or settings.HINDSIGHT_BANK_ID
    hs = client or create_hindsight_client()
    own_client = client is None

    try:
        (
            exp_resp,
            world_resp,
            obs_list_resp,
            obs_recall_resp,
            directives_resp,
            models_resp,
        ) = await asyncio.gather(
            hs.alist_memories(bank_id=target_bank, type="experience", limit=50),
            hs.alist_memories(bank_id=target_bank, type="world", limit=50),
            hs.alist_memories(bank_id=target_bank, type="observation", limit=50),
            hs.arecall(
                bank_id=target_bank,
                query="checkout-api redis pool HPA 504 pod restart",
                types=["observation"],
                max_tokens=2048,
            ),
            hs.alist_directives(bank_id=target_bank),
            hs.alist_mental_models(bank_id=target_bank, detail="full"),
        )

        # Merge proof_count from recall results when available
        proof_lookup = {
            r.id: r.proof_count
            for r in (getattr(obs_recall_resp, "results", None) or [])
            if getattr(r, "proof_count", None) is not None
        }

        def _to_dict(obj: Any) -> dict[str, Any]:
            if hasattr(obj, "model_dump"):
                return obj.model_dump()
            if hasattr(obj, "to_dict"):
                return obj.to_dict()
            if isinstance(obj, dict):
                return dict(obj)
            return dict(vars(obj))

        def _serialize_unit(item: Any, default_type: str) -> dict[str, Any]:
            d = _to_dict(item)
            uid = d.get("id")
            if default_type == "observation" and uid in proof_lookup:
                d["proof_count"] = proof_lookup[uid]
            d.setdefault("type", default_type)
            return d

        experiences = [
            _serialize_unit(it, "experience")
            for it in (getattr(exp_resp, "items", None) or [])
        ]
        world_facts = [
            _serialize_unit(it, "world")
            for it in (getattr(world_resp, "items", None) or [])
        ]
        observations = [
            _serialize_unit(it, "observation")
            for it in (getattr(obs_list_resp, "items", None) or [])
        ]

        raw_directives = getattr(directives_resp, "items", directives_resp) or []
        directives = [_to_dict(d) for d in raw_directives]

        raw_models = getattr(models_resp, "items", models_resp) or []
        mental_models = [_to_dict(m) for m in raw_models]

        return {
            "bank_id": target_bank,
            "disposition": {"skepticism": 4, "literalism": 5, "empathy": 2},
            "counts": {
                "experiences": len(experiences),
                "world_facts": len(world_facts),
                "observations": len(observations),
                "directives": len(directives),
                "mental_models": len(mental_models),
            },
            "facts": experiences + world_facts,
            "observations": observations,
            "directives": directives,
            "mental_models": mental_models,
        }
    finally:
        if own_client:
            await hs.aclose()
