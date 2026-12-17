"""End-to-end smoke test verifying RecallOps SQLite persistence, Hindsight gating, and real YAML diff/patching.

Usage:
    python tests/smoke_demo.py                  # Uses http://localhost:8000 if up, else ASGI in-process
    python tests/smoke_demo.py --in-process     # Embedded FastAPI ASGI test run
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from pathlib import Path

import httpx

_TESTS_DIR = Path(__file__).resolve().parent
_BACKEND_DIR = _TESTS_DIR.parent
_REPO_ROOT = _BACKEND_DIR.parent

if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from db import get_conn  # noqa: E402
from main import app  # noqa: E402

DEMO_YAML = _REPO_ROOT / "demo-infra" / "k8s" / "redis-pool.yaml"
DEMO_RUNBOOK = _REPO_ROOT / "demo-infra" / "runbooks" / "checkout-api.md"

ALERT_PAYLOAD = {
    "service": "checkout-api",
    "error_log": "Envoy 504 Gateway Timeout · RedisPoolExhausted (max_connections=50)",
}


async def _backend_is_up(base_url: str) -> bool:
    try:
        async with httpx.AsyncClient(base_url=base_url, timeout=1.5) as probe:
            resp = await probe.get("/health")
            return resp.status_code == 200
    except httpx.HTTPError:
        return False


def _cleanup_smoke_rows(incident_ids: list[str]) -> None:
    if not incident_ids:
        return
    placeholders = ",".join("?" for _ in incident_ids)
    with get_conn() as conn:
        conn.execute(f"DELETE FROM incidents WHERE id IN ({placeholders})", incident_ids)
        conn.execute(f"DELETE FROM patches WHERE incident_id IN ({placeholders})", incident_ids)
        conn.execute(f"DELETE FROM memory_facts WHERE incident_id IN ({placeholders})", incident_ids)
        conn.execute(f"DELETE FROM band_messages WHERE incident_id IN ({placeholders})", incident_ids)


async def run_smoke_demo(
    *,
    base_url: str = "http://localhost:8000",
    force_in_process: bool = False,
    keep_changes: bool = False,
) -> None:
    initial_yaml = DEMO_YAML.read_text(encoding="utf-8") if DEMO_YAML.exists() else None
    initial_runbook = DEMO_RUNBOOK.read_text(encoding="utf-8") if DEMO_RUNBOOK.exists() else None
    created_ids: list[str] = []

    use_live_server = False if force_in_process else await _backend_is_up(base_url)
    client_kwargs = (
        {"base_url": base_url, "timeout": 30.0}
        if use_live_server
        else {"transport": httpx.ASGITransport(app=app), "base_url": "http://test", "timeout": 30.0}
    )
    print(f"[smoke_demo] Target: {'live server ' + base_url if use_live_server else 'embedded ASGI app'}")

    # Inject realistic ConfigMap drift so generate_real_patch computes a genuine disk diff
    if DEMO_YAML.exists() and initial_yaml is not None:
        drifted = initial_yaml.replace("max_connections: 200", "max_connections: 50").replace(
            "stabilization_window_seconds: 300", "stabilization_window_seconds: 30"
        )
        DEMO_YAML.write_text(drifted, encoding="utf-8")

    try:
        async with httpx.AsyncClient(**client_kwargs) as client:
            # 1. Stage OFF -> Stateless output, 0 Hindsight citations, no patch
            resp_off = await client.post(
                "/api/incidents/trigger",
                json={**ALERT_PAYLOAD, "incident_id": "INC-SMOKE-OFF", "stage": "OFF"},
            )
            assert resp_off.status_code == 200, resp_off.text
            off_data = resp_off.json()
            created_ids.append(off_data["incident"]["id"])
            assert off_data["usedHindsight"] is False
            assert off_data["basedOn"] == []
            assert off_data["triage"]["recalledFacts"] == []
            assert off_data["triage"]["patch"] is None
            print("[smoke_demo] PASS 1/3: stage=OFF bypassed Hindsight with 0 citations.")

            # 2. Stage INC_20 -> Real SQLite + Hindsight triage, enforces safety directive, real YAML diff
            resp_20 = await client.post(
                "/api/incidents/trigger",
                json={**ALERT_PAYLOAD, "incident_id": "INC-SMOKE-20", "stage": "INC_20"},
            )
            assert resp_20.status_code == 200, resp_20.text
            inc20_data = resp_20.json()
            inc_id = inc20_data["incident"]["id"]
            created_ids.append(inc_id)
            assert inc20_data["usedHindsight"] is True
            assert inc20_data["blockedActions"], "Expected pod restart safety directive enforcement"
            patch_obj = inc20_data["triage"]["patch"]
            assert patch_obj is not None, "Expected real diff computed from drifted YAML on disk"
            assert "max_connections: 200" in patch_obj["rawDiff"]
            print(f"[smoke_demo] PASS 2/3: stage=INC_20 generated real diff on {patch_obj['filePath']}.")

            # 3. Approve patch -> writes real disk patch, mitigates incident, retains Experience
            resp_approve = await client.post(
                f"/api/incidents/{inc_id}/approve-patch",
                json={"approved_by": "@sre/oncall-lead", "patch_id": patch_obj["id"]},
            )
            assert resp_approve.status_code == 200, resp_approve.text
            approve_data = resp_approve.json()
            assert approve_data["patch"]["approvalStatus"] == "approved"
            assert approve_data["retainedPostmortem"]["incidentId"] == inc_id

            await asyncio.sleep(0.05)

            resp_inspector = await client.get("/api/memory/inspector?stage=INC_20")
            assert resp_inspector.status_code == 200, resp_inspector.text
            inspector = resp_inspector.json()
            assert any(f["incidentId"] == inc_id for f in inspector["facts"])
            print(f"[smoke_demo] PASS 3/3: approve-patch applied fix & retained {inc_id} to SQLite + Hindsight.")
    finally:
        if not keep_changes:
            _cleanup_smoke_rows(created_ids)
            if initial_yaml is not None:
                DEMO_YAML.write_text(initial_yaml, encoding="utf-8")
            if initial_runbook is not None:
                DEMO_RUNBOOK.write_text(initial_runbook, encoding="utf-8")

    print("[smoke_demo] ALL REAL END-TO-END ASSERTIONS PASSED")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run RecallOps real end-to-end smoke test")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--in-process", action="store_true")
    parser.add_argument("--keep-changes", action="store_true")
    args = parser.parse_args()
    asyncio.run(
        run_smoke_demo(
            base_url=args.base_url,
            force_in_process=args.in_process,
            keep_changes=args.keep_changes,
        )
    )


if __name__ == "__main__":
    main()
