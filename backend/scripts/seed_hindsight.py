from __future__ import annotations

import argparse
import asyncio
import logging
import sys
from pathlib import Path
from typing import Any

# Ensure backend/ is on sys.path whether executed as `python scripts/seed_hindsight.py`
# or `python -m backend.scripts.seed_hindsight`
_BACKEND_DIR = Path(__file__).resolve().parent.parent
_REPO_ROOT = _BACKEND_DIR.parent
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from config import settings  # noqa: E402
from services.hindsight_service import (  # noqa: E402
    create_hindsight_client,
    ensure_bank_configured,
    retain_incident_experience,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("seed_hindsight")

RUNBOOK_PATH = _REPO_ROOT / "docs" / "runbook-checkout-api.md"

HISTORICAL_INCIDENTS: list[dict[str, Any]] = [
    {
        "id": "INC-001",
        "timestamp": "2026-10-03T02:14:09Z",
        "severity": "SEV-1",
        "deploy_sha": "d18a402",
        "deploy_ref": "deploy-398",
        "title": "checkout-api HTTP 504 burst during flash-sale traffic spike",
        "signature": "RedisConnectionPoolError: max_connections=50 reached; upstream 504 timeout",
        "root_cause": "Default Redis client pool exhausted under sudden 4x checkout concurrency.",
        "failed_fix": "Manually scaled checkout-api replicas from 6 to 12 -> FAILED (1.6x more idle Redis sockets).",
        "winning_fix": "Raised redis.max_connections from 50 -> 200 and added backoff jitter (cleared in 90s).",
        "resolver": "Maya Lin",
        "mttr_minutes": 42,
        "tags": ["checkout-api", "redis-pool", "checkout-504", "experience"],
    },
    {
        "id": "INC-002",
        "timestamp": "2026-10-07T14:33:18Z",
        "severity": "SEV-2",
        "deploy_sha": "93c0f14",
        "deploy_ref": "deploy-404",
        "title": "HPA scale-out thrashing triggered 504 Gateway Timeouts",
        "signature": "KubeHPAOscillation: checkout-api replicas 4 -> 22 -> 6; redis_pool_wait_ms > 15000",
        "root_cause": "Aggressive HPA CPU target (45%) churned pods every 60s, resetting Redis pools.",
        "failed_fix": "Rolled back checkout-api image tag to v2.3.9 -> FAILED (1.9x blast radius; dropped Stripe intents).",
        "winning_fix": "Set HPA stabilizationWindowSeconds=300 and raised CPU threshold to 70%.",
        "resolver": "Arjun Mehta",
        "mttr_minutes": 35,
        "tags": ["checkout-api", "hpa-thrashing", "k8s", "experience"],
    },
    {
        "id": "INC-003",
        "timestamp": "2026-10-12T19:05:42Z",
        "severity": "SEV-2",
        "deploy_sha": "4f71b22",
        "deploy_ref": "deploy-409",
        "title": "Redis socket exhaustion after cart-pricing retry burst",
        "signature": "redis.exceptions.TimeoutError: Timeout reading from socket (pool=50/50 busy)",
        "root_cause": "Synchronized client retries without jitter exhausted checkout Redis connection pool.",
        "failed_fix": None,
        "winning_fix": "Enabled decorrelated exponential backoff jitter (50ms-1200ms) & redis.max_connections=200.",
        "resolver": "Elena Rostova",
        "mttr_minutes": 27,
        "tags": ["checkout-api", "redis-pool", "retry-storm", "jitter", "experience"],
    },
    {
        "id": "INC-004",
        "timestamp": "2026-10-18T03:11:27Z",
        "severity": "SEV-1",
        "deploy_sha": "b29e8c1",
        "deploy_ref": "deploy-415",
        "title": "SEV-1 checkout-api 504 cascade amplified by blind pod restart",
        "signature": "EnvoyUpstreamTimeout 504: RedisPoolExhausted (max_connections=50) + PodCrashLoop",
        "root_cause": "ConfigMap drift reverted redis.max_connections to 50; mass pod restart amplified reconnect storm.",
        "failed_fix": "Executed kubectl rollout restart deployment/checkout-api -> FAILED: Restarting pods worsened connection storm by 3.2x (Redis SYN queue saturated at 4,544 concurrent handshakes).",
        "winning_fix": "Raised redis.max_connections from 50 -> 200, added backoff jitter, and drained pods sequentially (NO mass pod restart).",
        "resolver": "Marcus Vance",
        "mttr_minutes": 48,
        "tags": ["checkout-api", "anti-pattern", "pod-restart-storm", "redis-pool", "experience"],
    },
    {
        "id": "INC-005",
        "timestamp": "2026-10-22T11:42:55Z",
        "severity": "SEV-1",
        "deploy_sha": "77a1d09",
        "deploy_ref": "deploy-419",
        "title": "Checkout 504 errors during regional Redis primary failover",
        "signature": "RedisReadOnlyError -> PoolExhausted: stale connections pinned across 14 pods",
        "root_cause": "Idle socket keepalive disabled; pods held stale sockets post-failover while HPA scaled up.",
        "failed_fix": None,
        "winning_fix": "Enabled socket_keepalive + health_check_interval=15 with backoff jitter & max_connections=200.",
        "resolver": "Maya Lin",
        "mttr_minutes": 10,
        "tags": ["checkout-api", "redis-failover", "redis-pool", "experience"],
    },
    {
        "id": "INC-006",
        "timestamp": "2026-10-26T16:18:03Z",
        "severity": "SEV-2",
        "deploy_sha": "c450e31",
        "deploy_ref": "deploy-422",
        "title": "HPA rapid scale-down dropped active Redis connection leases",
        "signature": "SIGTERM during active Redis pipeline -> 504 upstream reset before drain",
        "root_cause": "preStop hook lacked drain delay during HPA scale-in wave.",
        "failed_fix": None,
        "winning_fix": "Added preStop sleep 15s and HPA stabilizationWindowSeconds=300.",
        "resolver": "Arjun Mehta",
        "mttr_minutes": 12,
        "tags": ["checkout-api", "hpa-thrashing", "graceful-drain", "experience"],
    },
    {
        "id": "INC-007",
        "timestamp": "2026-11-01T08:49:11Z",
        "severity": "SEV-2",
        "deploy_sha": "e019c7b",
        "deploy_ref": "deploy-425",
        "title": "Envoy gateway timeout mismatch masked Redis pool starvation",
        "signature": "upstream request timeout (504) at envoy-ingress; redis_pool_wait_ms=14980",
        "root_cause": "Batch promo validation held Redis pool connections synchronously for 9s per request.",
        "failed_fix": "Increased Envoy route timeout from 15s to 30s -> FAILED (1.8x worker queue depth & memory pressure).",
        "winning_fix": "Set Redis socket_timeout=2s, max_connections=200, and added pipeline batching.",
        "resolver": "Elena Rostova",
        "mttr_minutes": 16,
        "tags": ["checkout-api", "envoy-504", "redis-pool", "experience"],
    },
    {
        "id": "INC-008",
        "timestamp": "2026-11-05T21:14:50Z",
        "severity": "SEV-2",
        "deploy_sha": "1a88f9d",
        "deploy_ref": "deploy-428",
        "title": "Canary deploy increased checkout-api memory and HPA replica churn",
        "signature": "KubeHPAOscillation: memory 84% triggered 18 replicas -> Redis maxclients warning",
        "root_cause": "Unbounded local cache in canary triggered HPA memory scaling and Redis socket surge.",
        "failed_fix": None,
        "winning_fix": "Capped HPA maxReplicas=14 and patched Redis pool max_connections=200 + jitter.",
        "resolver": "Marcus Vance",
        "mttr_minutes": 9,
        "tags": ["checkout-api", "hpa-thrashing", "redis-pool", "experience"],
    },
    {
        "id": "INC-009",
        "timestamp": "2026-11-09T01:07:32Z",
        "severity": "SEV-2",
        "deploy_sha": "55d2b0a",
        "deploy_ref": "deploy-430",
        "title": "Nightly catalog sync caused Redis pool contention on checkout-api",
        "signature": "RedisConnectionPoolExhausted: checkout-api blocked on shared redis-cart cluster",
        "root_cause": "Catalog batch job shared the same Redis pool budget with live checkout paths.",
        "failed_fix": "Bumped replica count manually without changing pool config -> FAILED (1.5x connection contention).",
        "winning_fix": "Dedicated checkout Redis pool (max_connections=200) and isolated sync client quota.",
        "resolver": "Maya Lin",
        "mttr_minutes": 11,
        "tags": ["checkout-api", "redis-pool", "noisy-neighbor", "experience"],
    },
    {
        "id": "INC-010",
        "timestamp": "2026-11-14T10:22:19Z",
        "severity": "SEV-2",
        "deploy_sha": "8c34a11",
        "deploy_ref": "deploy-433",
        "title": "TLS handshake spike during Redis cluster node rotation",
        "signature": "SSLEOFError / RedisPoolWaitTimeout -> HTTP 504 on /v2/checkout/confirm",
        "root_cause": "Simultaneous TLS session renegotiations across all pods overloaded Redis proxy CPU.",
        "failed_fix": None,
        "winning_fix": "Enabled TLS session ticket reuse and backoff jitter (50ms-1200ms).",
        "resolver": "Arjun Mehta",
        "mttr_minutes": 8,
        "tags": ["checkout-api", "redis-pool", "tls", "jitter", "experience"],
    },
    {
        "id": "INC-011",
        "timestamp": "2026-11-19T22:04:15Z",
        "severity": "SEV-1",
        "deploy_sha": "f901e4c",
        "deploy_ref": "deploy-436",
        "title": "SEV-1 pod restart storm during HPA thrash caused 3.8x Redis overload",
        "signature": "HPA Scale-Out (6->24 pods) + RedisPoolExhausted (50/50) -> 504 Cascade",
        "root_cause": "Helm override reset hpa-config stabilization window and redis.max_connections to 50.",
        "failed_fix": "Triggered emergency pod restart across checkout-api deployment -> FAILED: Pod restart storm multiplied Redis reconnect rate by 3.8x and cascaded 504s to payment-worker.",
        "winning_fix": "Patched k8s/redis-pool.yaml (max_connections: 200, backoff_jitter: true) + HPA window=300s without pod restarts.",
        "resolver": "Elena Rostova",
        "mttr_minutes": 22,
        "tags": ["checkout-api", "anti-pattern", "pod-restart-storm", "hpa-thrashing", "experience"],
    },
    {
        "id": "INC-012",
        "timestamp": "2026-11-24T13:15:48Z",
        "severity": "SEV-2",
        "deploy_sha": "3d91b77",
        "deploy_ref": "deploy-437",
        "title": "Black Friday warm-up exposed connection leak in checkout session middleware",
        "signature": "RedisPoolExhausted: leaked connections on aborted HTTP/2 client streams",
        "root_cause": "Client disconnect mid-request bypassed pool.release() in session lock handler.",
        "failed_fix": None,
        "winning_fix": "Added context-manager pool release + max_connection_lifetime=300s.",
        "resolver": "Marcus Vance",
        "mttr_minutes": 6,
        "tags": ["checkout-api", "redis-pool", "connection-leak", "experience"],
    },
    {
        "id": "INC-013",
        "timestamp": "2026-11-29T06:40:12Z",
        "severity": "SEV-3",
        "deploy_sha": "6a42c08",
        "deploy_ref": "deploy-438",
        "title": "K8s node preemption caused HPA surge and brief 504 latency spike",
        "signature": "SpotNodePreempted -> 4 pods rescheduled -> brief Redis pool wait > 2s",
        "root_cause": "Simultaneous rescheduling of 4 spot pods momentarily spiked Redis connection handshakes.",
        "failed_fix": None,
        "winning_fix": "Applied PodTopologySpreadConstraints + Redis backoff jitter warm-up.",
        "resolver": "Maya Lin",
        "mttr_minutes": 4,
        "tags": ["checkout-api", "k8s", "hpa-thrashing", "jitter", "experience"],
    },
    {
        "id": "INC-014",
        "timestamp": "2026-12-04T18:02:44Z",
        "severity": "SEV-2",
        "deploy_sha": "2f19d8e",
        "deploy_ref": "deploy-439",
        "title": "Checkout webhook burst saturated Redis pool after promo push",
        "signature": "RedisPoolSaturation: active=198/200; p99=1,420ms -> early warning",
        "root_cause": "Push notification cohort hit checkout simultaneously; pool reached 99% ceiling.",
        "failed_fix": None,
        "winning_fix": "Hot-reloaded redis.max_connections=250 + kept HPA stabilization window locked without restarting pods.",
        "resolver": "Arjun Mehta",
        "mttr_minutes": 3,
        "tags": ["checkout-api", "redis-pool", "immunity", "experience"],
    },
    {
        "id": "INC-015",
        "timestamp": "2026-12-10T09:51:08Z",
        "severity": "SEV-2",
        "deploy_sha": "9e74a51",
        "deploy_ref": "deploy-440",
        "title": "Automated drift check caught HPA & Redis pool regression pre-cascade",
        "signature": "HPA scale-out detected + Redis pool wait rising (>400ms) on checkout-api",
        "root_cause": "Staging HPA manifest override lowered stabilization window to 30s.",
        "failed_fix": None,
        "winning_fix": "Applied k8s/redis-pool.yaml patch (max_connections=200 + jitter) & HPA window=300s in 1m 54s.",
        "resolver": "Elena Rostova",
        "mttr_minutes": 2,
        "tags": ["checkout-api", "hpa-thrashing", "redis-pool", "immunity", "experience"],
    },
]


def format_incident_document(inc: dict[str, Any]) -> str:
    """Format an incident dictionary into a crisp, Hindsight-retainable experience document."""
    lines = [
        f"Incident ID: {inc['id']}",
        f"Service: checkout-api (Production, k8s-prod-us-east)",
        f"Severity: {inc['severity']} | Timestamp: {inc['timestamp']} | MTTR: {inc['mttr_minutes']}m",
        f"Deploy: {inc['deploy_ref']} (sha: {inc['deploy_sha']})",
        f"Title: {inc['title']}",
        f"Error Signature: {inc['signature']}",
        f"Root Cause: {inc['root_cause']}",
    ]
    if inc.get("failed_fix"):
        lines.append(f"FAILED REMEDIATION (DO NOT REPEAT): {inc['failed_fix']}")
    lines.append(f"VERIFIED WINNING FIX: {inc['winning_fix']}")
    lines.append(f"Verified By: {inc['resolver']}")
    return "\n".join(lines)


async def seed_all(*, reset: bool = False, bank_id: str | None = None) -> None:
    target_bank = bank_id or settings.HINDSIGHT_BANK_ID
    client = create_hindsight_client()

    try:
        if reset:
            logger.info("Resetting Hindsight bank and knowledge bank: %s", target_bank)
            for fn in (client.adelete_bank, client.adelete_knowledge_bank):
                try:
                    await fn(target_bank)
                except Exception as exc:  # noqa: BLE001
                    logger.info("Delete skipped/not-found for %s: %s", target_bank, exc)

        logger.info("Configuring Hindsight bank '%s'...", target_bank)
        await ensure_bank_configured(bank_id=target_bank, client=client)

        logger.info("Seeding %d historical checkout-api incidents...", len(HISTORICAL_INCIDENTS))
        for inc in HISTORICAL_INCIDENTS:
            doc_text = format_incident_document(inc)
            res = await retain_incident_experience(
                incident_id=inc["id"],
                content=doc_text,
                tags=inc["tags"],
                bank_id=target_bank,
                context=f"Historical post-mortem {inc['id']} for checkout-api",
                metadata={
                    "incident_id": inc["id"],
                    "service": "checkout-api",
                    "severity": inc["severity"],
                    "deploy_sha": inc["deploy_sha"],
                },
                client=client,
            )
            logger.info("Retained %s -> document_id=%s", inc["id"], res["document_id"])

        if RUNBOOK_PATH.exists():
            logger.info("Uploading Knowledge Bank runbook: %s", RUNBOOK_PATH)
            try:
                await client.aingest_knowledge_files(
                    bank_id=target_bank,
                    files=[RUNBOOK_PATH],
                )
            except Exception as file_exc:  # noqa: BLE001
                logger.warning("File ingest fallback to text ingest: %s", file_exc)
                await client.aingest_knowledge_texts(
                    bank_id=target_bank,
                    items=[
                        {
                            "id": "runbook-checkout-api",
                            "title": "Runbook #12: checkout-api Redis Pool & HPA Immunity SOP",
                            "content": RUNBOOK_PATH.read_text(encoding="utf-8"),
                            "tags": ["checkout-api", "runbook", "authority"],
                        }
                    ],
                )
        else:
            logger.warning("Runbook file not found at %s", RUNBOOK_PATH)

        # Ensure a primary Mental Model exists for checkout-api
        try:
            existing_models = await client.alist_mental_models(bank_id=target_bank)
            model_items = getattr(existing_models, "items", existing_models) or []
            if not any(
                (getattr(m, "id", None) or (m.get("id") if isinstance(m, dict) else None))
                == "checkout-api-immunity"
                for m in model_items
            ):
                await client.acreate_mental_model(
                    bank_id=target_bank,
                    id="checkout-api-immunity",
                    name="checkout-api Redis Pool & HPA Immunity",
                    source_query=(
                        "Synthesize causal chains, blocked pod-restart anti-patterns (INC-004, INC-011), "
                        "and verified k8s/redis-pool.yaml remediations for checkout-api 504 cascades."
                    ),
                    tags=["checkout-api", "immunity"],
                )
        except Exception as mm_exc:  # noqa: BLE001
            logger.warning("Mental model creation note: %s", mm_exc)

        logger.info("Hindsight seeding completed cleanly for bank '%s'.", target_bank)
    finally:
        await client.aclose()


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Seed RecallOps historical checkout-api incidents and Runbook into Hindsight."
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Delete and re-create the Hindsight bank & Knowledge Bank before seeding.",
    )
    parser.add_argument(
        "--bank-id",
        default=None,
        help="Override HINDSIGHT_BANK_ID (defaults to settings.HINDSIGHT_BANK_ID).",
    )
    args = parser.parse_args()
    asyncio.run(seed_all(reset=args.reset, bank_id=args.bank_id))


if __name__ == "__main__":
    main()
