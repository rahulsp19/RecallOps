"""SQLite-persisted target repository & real-time HTTP probe monitor with auto-incident creation."""

from __future__ import annotations

import asyncio
import logging
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import httpx
import yaml
from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

try:
    from config import settings
    from db import get_conn
    from schemas.recallops import LogEntry
    from services.hindsight_service import retain_incident_experience
    from state.store import store
except ImportError:  # pragma: no cover
    from backend.config import settings
    from backend.db import get_conn
    from backend.schemas.recallops import LogEntry
    from backend.services.hindsight_service import retain_incident_experience
    from backend.state.store import store

logger = logging.getLogger("recallops.routers.targets")

router = APIRouter(prefix="/api/targets", tags=["targets"])


class ConnectTargetRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    service_name: str = Field(..., min_length=1, alias="serviceName")
    repo_url: str = Field(..., min_length=1, alias="repoUrl")
    live_url: str = Field(..., min_length=1, alias="liveUrl")


class LiveAlertRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    service_name: str = Field(..., min_length=1, alias="serviceName")
    live_url: str = Field(..., min_length=1, alias="liveUrl")
    repo_url: str = Field(default="https://github.com/rahulsp19/testsite", alias="repoUrl")
    status_code: int = Field(default=504, alias="statusCode")
    error_signature: str = Field(..., min_length=1, alias="errorSignature")
    message: str = Field(default="", alias="message")
    redis_active_connections: Optional[int] = Field(default=None, alias="redisActiveConnections")
    redis_max_connections: Optional[int] = Field(default=None, alias="redisMaxConnections")
    deploy_ref: str = Field(default="deploy-441", alias="deployRef")


class ProbeSample(BaseModel):
    timestamp: str
    statusCode: int
    latencyMs: int
    healthy: bool


class TargetMetricsSnapshot(BaseModel):
    id: str
    serviceName: str
    repoUrl: str
    repoMode: str
    detectedConfigPath: Optional[str] = None
    liveUrl: str
    reachable: bool
    status: str
    httpStatus: int
    latencyMs: int
    p95LatencyMs: int
    errorRatePct: float
    uptimePct: float
    redisActiveConnections: Optional[int] = None
    redisMaxConnections: Optional[int] = None
    stabilizationWindowSeconds: Optional[int] = None
    hpaReplicas: Optional[int] = None
    deployRef: Optional[str] = None
    sev1Detected: bool = False
    openIncidentId: Optional[str] = None
    canAutoHealRepo: bool = False
    history: list[ProbeSample] = Field(default_factory=list)
    recentLogs: list[dict[str, Any]] = Field(default_factory=list)
    lastCheckedAt: str


def _find_repo_config(repo_url: str) -> tuple[str, Optional[Path]]:
    candidate = Path(repo_url.strip())
    if candidate.exists() and candidate.is_dir():
        for rel in ("config/redis-pool.yaml", "k8s/redis-pool.yaml", "demo-infra/k8s/redis-pool.yaml"):
            cfg = candidate / rel
            if cfg.exists():
                return "local", cfg
        return "local", None
    return "remote", None


def _parse_yaml_summary_text(raw_text: str) -> dict[str, Any]:
    try:
        parsed = yaml.safe_load(raw_text) or {}
        data = parsed.get("data", {})
        meta = parsed.get("metadata", {})
        redis_cfg = data.get("redis", {})
        hpa_cfg = data.get("hpa", {})
        return {
            "deployRef": meta.get("deploy-ref"),
            "redisMaxConnections": redis_cfg.get("max_connections"),
            "stabilizationWindowSeconds": hpa_cfg.get("stabilization_window_seconds"),
        }
    except Exception:
        return {}


def _read_yaml_summary(cfg_path: Optional[Path]) -> dict[str, Any]:
    if not cfg_path or not cfg_path.exists():
        return {}
    return _parse_yaml_summary_text(cfg_path.read_text(encoding="utf-8"))


async def _fetch_github_config_yaml(
    repo_url: str,
    http_client: httpx.AsyncClient,
) -> tuple[Optional[str], dict[str, Any]]:
    cleaned = repo_url.strip().rstrip("/").removesuffix(".git")
    if not cleaned.startswith("https://github.com/"):
        return None, {}
    slug = cleaned[len("https://github.com/"):]
    parts = [p for p in slug.split("/") if p]
    if len(parts) < 2:
        return None, {}
    owner, repo = parts[0], parts[1]
    for rel in ("config/redis-pool.yaml", "k8s/redis-pool.yaml", "demo-infra/k8s/redis-pool.yaml"):
        raw_url = f"https://raw.githubusercontent.com/{owner}/{repo}/main/{rel}"
        try:
            resp = await http_client.get(raw_url, timeout=3.0, follow_redirects=True)
            if resp.status_code == 200:
                return f"github:{owner}/{repo}/{rel}", _parse_yaml_summary_text(resp.text)
        except httpx.HTTPError:
            continue
    return None, {}


def _list_target_rows() -> list[dict[str, str]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM targets ORDER BY created_at DESC").fetchall()
        return [dict(r) for r in rows]


def _get_target_row(target_id: str) -> Optional[dict[str, str]]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM targets WHERE id = ?", (target_id,)).fetchone()
        return dict(row) if row else None


async def probe_target_row(
    target: dict[str, str],
    http_client: httpx.AsyncClient,
    *,
    auto_create_incident: bool = True,
) -> TargetMetricsSnapshot:
    base = target["live_url"].rstrip("/")
    now_dt = datetime.now(timezone.utc)
    now_label = now_dt.strftime("%H:%M:%S")
    now_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")

    repo_mode, cfg_path = _find_repo_config(target["repo_url"])
    detected_cfg_display: Optional[str] = str(cfg_path) if cfg_path else None
    yaml_summary = _read_yaml_summary(cfg_path)
    if repo_mode == "remote":
        gh_path, gh_summary = await _fetch_github_config_yaml(target["repo_url"], http_client)
        if gh_path:
            repo_mode = "github"
            detected_cfg_display = gh_path
            yaml_summary = gh_summary

    reachable = False
    status_code = 0
    latency_ms = 0
    metrics_json: dict[str, Any] = {}

    started = time.perf_counter()
    try:
        health_resp = await http_client.get(
            f"{base}/health",
            timeout=12.0,
            follow_redirects=True,
        )
        latency_ms = max(1, int((time.perf_counter() - started) * 1000))
        reachable = True
        status_code = health_resp.status_code
        if status_code == 404:
            started_root = time.perf_counter()
            root_resp = await http_client.get(
                base,
                timeout=12.0,
                follow_redirects=True,
            )
            latency_ms = max(1, int((time.perf_counter() - started_root) * 1000))
            status_code = root_resp.status_code
    except httpx.HTTPError:
        latency_ms = max(1, int((time.perf_counter() - started) * 1000))
        reachable = False
        status_code = 0

    if reachable:
        try:
            m_resp = await http_client.get(
                f"{base}/metrics",
                timeout=6.0,
                follow_redirects=True,
            )
            if m_resp.status_code == 200 and "application/json" in m_resp.headers.get("content-type", ""):
                metrics_json = m_resp.json()
        except httpx.HTTPError:
            pass

    healthy = reachable and 200 <= status_code < 400 and metrics_json.get("status", "HEALTHY") == "HEALTHY"
    error_rate = float(metrics_json.get("errorRatePct", 0.0 if healthy else 100.0))
    p95 = int(metrics_json.get("p95LatencyMs", latency_ms))
    sev1_detected = (not reachable) or status_code >= 500 or error_rate >= 20.0

    # Persist real probe sample & probe log into SQLite
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO probe_samples (
                target_id, timestamp, status_code, latency_ms, healthy,
                error_rate_pct, p95_latency_ms, redis_active, redis_max,
                hpa_window, hpa_replicas, deploy_ref
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                target["id"],
                now_label,
                status_code,
                latency_ms,
                1 if healthy else 0,
                error_rate,
                p95,
                metrics_json.get("redisActiveConnections"),
                metrics_json.get("redisMaxConnections") or yaml_summary.get("redisMaxConnections"),
                metrics_json.get("stabilizationWindowSeconds") or yaml_summary.get("stabilizationWindowSeconds"),
                metrics_json.get("hpaReplicas"),
                metrics_json.get("deployRef") or yaml_summary.get("deployRef"),
            ),
        )
        sample_rows = conn.execute(
            """
            SELECT timestamp, status_code, latency_ms, healthy
            FROM probe_samples
            WHERE target_id = ?
            ORDER BY id DESC LIMIT 24
            """,
            (target["id"],),
        ).fetchall()

    history = [
        ProbeSample(
            timestamp=r["timestamp"],
            statusCode=int(r["status_code"]),
            latencyMs=int(r["latency_ms"]),
            healthy=bool(r["healthy"]),
        )
        for r in reversed(sample_rows)
    ]
    ok_count = sum(1 for s in history if s.healthy)
    uptime_pct = round((ok_count / len(history)) * 100.0, 1) if history else 100.0

    # Persist real logs exposed by target app + probe error events
    recent_logs = list(metrics_json.get("recentLogs") or [])
    for entry in recent_logs:
        eid = str(entry.get("id") or "")
        if not eid:
            continue
        lvl = str(entry.get("level") or "INFO").upper()
        if lvl not in ("INFO", "WARN", "ERROR", "FATAL"):
            lvl = "INFO"
        store.append_log(
            LogEntry(
                id=f"{target['id']}-{eid}",
                timestamp=str(entry.get("timestamp") or now_iso),
                service=target["service_name"],
                pod=f"{target['service_name']}-live",
                level=lvl,  # type: ignore[arg-type]
                httpStatus=entry.get("httpStatus"),
                traceId=f"tr-{eid[-6:]}",
                deploySha=str(metrics_json.get("deployRef") or "live"),
                errorSignature=entry.get("errorSignature"),
                message=str(entry.get("message") or ""),
                highlighted=(lvl in ("ERROR", "FATAL")),
            )
        )

    if sev1_detected:
        store.append_log(
            LogEntry(
                id=f"probe-{target['id']}-{int(now_dt.timestamp())}",
                timestamp=now_iso,
                service=target["service_name"],
                pod="recallops-http-prober",
                level="ERROR",
                httpStatus=status_code or 503,
                traceId=f"probe-{int(now_dt.timestamp()) % 100000}",
                deploySha=str(metrics_json.get("deployRef") or "live"),
                errorSignature=f"HTTP {status_code or 'UNREACHABLE'} ({error_rate}% error rate)",
                message=f"Live probe failed on {target['live_url']}: HTTP {status_code or 'connection refused'} in {latency_ms}ms",
                highlighted=True,
            )
        )

    open_inc = store.get_open_incident_for_service(target["service_name"])
    if not sev1_detected and open_inc is not None and "unreachable" in open_inc.errorSignature.lower():
        with get_conn() as conn:
            conn.execute(
                """
                UPDATE incidents
                SET status = 'resolved', resolved_at = ?, resolver = 'Auto-Recovered (Probe Healthy)'
                WHERE id = ?
                """,
                (now_iso, open_inc.id),
            )
        open_inc = None

    if sev1_detected and auto_create_incident:
        err_msg = (
            f"HTTP {status_code} · error rate {error_rate}% on {target['live_url']}"
            if reachable
            else f"Endpoint {target['live_url']} unreachable during live probe"
        )
        chain = [
            str(metrics_json.get("deployRef") or "config-change"),
            "hpa-config" if (yaml_summary.get("stabilizationWindowSeconds") or 300) < 120 else "traffic-spike",
            "redis-pool" if (yaml_summary.get("redisMaxConnections") or 200) <= 50 else "upstream",
            f"{target['service_name']}-{status_code or 503}",
        ]
        if open_inc is None:
            open_inc = store.ensure_incident(
                incident_id=None,
                service=target["service_name"],
                error_log=err_msg,
                stage="INC_20",
                deploy_sha=str(metrics_json.get("deployRef") or "live"),
                deploy_ref=str(metrics_json.get("deployRef") or "live"),
                causal_chain=chain,
            )
        elif reachable and "unreachable" in open_inc.errorSignature.lower():
            # Upgrade stale unreachable incident into the real HTTP 5xx incident
            open_inc = store.ensure_incident(
                incident_id=open_inc.id,
                service=target["service_name"],
                error_log=err_msg,
                stage="INC_20",
                deploy_sha=str(metrics_json.get("deployRef") or "live"),
                deploy_ref=str(metrics_json.get("deployRef") or "live"),
                causal_chain=chain,
            )

        if open_inc and (reachable or store.get_patch_for_incident(open_inc.id) is None):
            store.generate_real_patch(
                incident_id=open_inc.id,
                service=target["service_name"],
                repo_url=target["repo_url"],
            )

        if open_inc and reachable and _has_prior_verified_immunity(target["service_name"]):
            healed = await _auto_heal_target_incident(
                inc_id=open_inc.id,
                service_name=target["service_name"],
                target_row=target,
                http_client=http_client,
            )
            if healed:
                open_inc = store.get_incident(open_inc.id)
                sev1_detected = False
                status_code = 200
                error_rate = 0.0

    return TargetMetricsSnapshot(
        id=target["id"],
        serviceName=target["service_name"],
        repoUrl=target["repo_url"],
        repoMode=repo_mode,
        detectedConfigPath=detected_cfg_display,
        liveUrl=target["live_url"],
        reachable=reachable,
        status=(
            "UNREACHABLE"
            if not reachable
            else ("DEGRADED" if sev1_detected else "HEALTHY")
        ),
        httpStatus=status_code,
        latencyMs=latency_ms,
        p95LatencyMs=p95,
        errorRatePct=error_rate,
        uptimePct=uptime_pct,
        redisActiveConnections=metrics_json.get("redisActiveConnections"),
        redisMaxConnections=metrics_json.get("redisMaxConnections") or yaml_summary.get("redisMaxConnections"),
        stabilizationWindowSeconds=(
            metrics_json.get("stabilizationWindowSeconds") or yaml_summary.get("stabilizationWindowSeconds")
        ),
        hpaReplicas=metrics_json.get("hpaReplicas"),
        deployRef=metrics_json.get("deployRef") or yaml_summary.get("deployRef"),
        sev1Detected=sev1_detected,
        openIncidentId=open_inc.id if open_inc else None,
        canAutoHealRepo=bool(cfg_path) or bool(metrics_json.get("configFile")),
        history=history,
        recentLogs=recent_logs,
        lastCheckedAt=now_iso,
    )


def _has_prior_verified_immunity(service_name: str) -> bool:
    """True once at least one verified fix has already been retained for this service."""
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT COUNT(*) AS cnt
            FROM memory_facts mf
            LEFT JOIN incidents i ON i.id = mf.incident_id
            WHERE mf.fact_type = 'verified_fix'
              AND (LOWER(COALESCE(i.service, '')) = LOWER(?) OR LOWER(mf.content) LIKE ?)
            """,
            (service_name, f"%{service_name.lower()}%"),
        ).fetchone()
        if row and int(row["cnt"]) > 0:
            return True
        mitigated = conn.execute(
            """
            SELECT COUNT(*) AS cnt FROM incidents
            WHERE LOWER(service) = LOWER(?) AND status = 'mitigated'
            """,
            (service_name,),
        ).fetchone()
        return bool(mitigated and int(mitigated["cnt"]) > 0)


async def _auto_heal_target_incident(
    *,
    inc_id: str,
    service_name: str,
    target_row: dict[str, Any],
    http_client: httpx.AsyncClient,
    background_tasks: Optional[BackgroundTasks] = None,
) -> bool:
    """Autonomously heal a repeat incident using prior Hindsight verified immunity."""
    base = str(target_row.get("live_url") or "").rstrip("/")
    remote_ok = False
    if base.startswith(("http://", "https://")):
        try:
            reset_resp = await http_client.post(f"{base}/api/fault/reset", timeout=8.0)
            remote_ok = reset_resp.status_code < 400
        except httpx.HTTPError:
            remote_ok = False

    _, cfg_path = _find_repo_config(str(target_row.get("repo_url") or ""))
    if not remote_ok and not cfg_path:
        return False

    store.generate_real_patch(
        incident_id=inc_id,
        service=service_name,
        repo_url=str(target_row.get("repo_url") or ""),
    )
    store.apply_patch(inc_id, approved_by="@sre/hindsight-immunity")

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    store.append_log(
        LogEntry(
            id=f"auto-heal-{inc_id.lower()}-{int(time.time())}",
            timestamp=now_iso,
            service=service_name,
            pod="recallops-immunity-mesh",
            level="INFO",
            httpStatus=200,
            traceId=f"immune-{inc_id.lower()}",
            deploySha="auto-immunity",
            errorSignature=None,
            message=(
                f"Autonomous Hindsight Immunity auto-healed {inc_id} ({service_name}) without human delay "
                f"by applying verified Redis pool baseline (50 -> 200) to {base or cfg_path}."
            ),
            highlighted=False,
        )
    )
    if settings.HINDSIGHT_API_URL and background_tasks is not None:
        background_tasks.add_task(
            _retain_target_fix_bg,
            service_name,
            str(cfg_path or f"{base}/config/redis-pool.yaml"),
        )
    return True


async def run_target_monitor_loop(app_state: Any, interval_seconds: float = 5.0) -> None:
    """Background task polling all persisted targets and auto-detecting real incidents."""
    while True:
        try:
            targets = _list_target_rows()
            http_client: Optional[httpx.AsyncClient] = getattr(app_state, "http_client", None)
            if targets and http_client is not None:
                for target in targets:
                    await probe_target_row(target, http_client, auto_create_incident=True)
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.debug("Background target monitor tick note: %s", exc)
        await asyncio.sleep(interval_seconds)


@router.get("", response_model=list[TargetMetricsSnapshot])
async def list_targets(request: Request) -> list[TargetMetricsSnapshot]:
    """List connected target services from SQLite with fresh live probe measurements."""
    targets = _list_target_rows()
    http_client: httpx.AsyncClient = request.app.state.http_client
    return [await probe_target_row(t, http_client, auto_create_incident=True) for t in targets]


@router.post("/connect", response_model=TargetMetricsSnapshot)
async def connect_target(
    payload: ConnectTargetRequest,
    request: Request,
) -> TargetMetricsSnapshot:
    """Persist and probe a target repository + live website URL."""
    target_id = payload.service_name.strip().lower().replace(" ", "-")
    normalized_url = payload.live_url.strip()
    if not normalized_url.startswith(("http://", "https://")):
        normalized_url = f"http://{normalized_url}"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    with get_conn() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO targets (id, service_name, repo_url, live_url, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (target_id, payload.service_name.strip(), payload.repo_url.strip(), normalized_url, now_iso),
        )

    target = _get_target_row(target_id)
    assert target is not None
    return await probe_target_row(target, request.app.state.http_client, auto_create_incident=True)


@router.delete("/{target_id}")
async def disconnect_target(target_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute("DELETE FROM targets WHERE id = ?", (target_id,))
        conn.execute("DELETE FROM probe_samples WHERE target_id = ?", (target_id,))
    return {"ok": True, "deleted": target_id}


@router.get("/{target_id}/metrics", response_model=TargetMetricsSnapshot)
async def poll_target_metrics(
    target_id: str,
    request: Request,
) -> TargetMetricsSnapshot:
    """Actively probe the linked website URL and return live latency, status, and metrics."""
    target = _get_target_row(target_id)
    if not target:
        raise HTTPException(status_code=404, detail=f"Target '{target_id}' is not connected.")
    return await probe_target_row(target, request.app.state.http_client, auto_create_incident=True)


async def _retain_target_fix_bg(service_name: str, cfg_path: str) -> None:
    try:
        await retain_incident_experience(
            incident_id=f"LIVE-{service_name.upper()}",
            content=(
                f"Verified fix for connected target `{service_name}`: patched `{cfg_path}` "
                "(max_connections=200, backoff_jitter_max_ms=1200, stabilization_window_seconds=300) "
                "after detecting live HTTP 504 cascade."
            ),
            tags=[service_name, "redis-pool", "live-target", "immunity"],
        )
    except Exception as exc:
        logger.info("Background Hindsight retention skipped for target %s: %s", service_name, exc)


@router.post("/{target_id}/heal", response_model=TargetMetricsSnapshot)
async def heal_connected_target(
    target_id: str,
    background_tasks: BackgroundTasks,
    request: Request,
) -> TargetMetricsSnapshot:
    """Apply real YAML patch to the linked local repo, mitigate open incident, and re-probe live URL."""
    target = _get_target_row(target_id)
    if not target:
        raise HTTPException(status_code=404, detail=f"Target '{target_id}' is not connected.")

    _, cfg_path = _find_repo_config(target["repo_url"])
    base = target["live_url"].rstrip("/")
    remote_healed = False
    if not cfg_path:
        try:
            reset_resp = await request.app.state.http_client.post(f"{base}/api/fault/reset", timeout=8.0)
            remote_healed = reset_resp.status_code < 400
        except httpx.HTTPError:
            remote_healed = False
        if not remote_healed:
            raise HTTPException(
                status_code=400,
                detail="Auto-patch requires a local repository path or a connected target exposing /api/fault/reset.",
            )

    open_inc = store.get_open_incident_for_service(target["service_name"])
    inc_id = open_inc.id if open_inc else f"LIVE-{target_id.upper()}"
    if cfg_path:
        store.generate_real_patch(incident_id=inc_id, service=target["service_name"], repo_url=target["repo_url"])
    store.apply_patch(inc_id, approved_by="@sre/oncall-lead")

    if settings.HINDSIGHT_API_URL:
        background_tasks.add_task(
            _retain_target_fix_bg,
            target["service_name"],
            str(cfg_path or f"{base}/config/redis-pool.yaml"),
        )

    return await probe_target_row(target, request.app.state.http_client, auto_create_incident=False)


@router.post("/live-alert")
async def ingest_live_service_alert(
    payload: LiveAlertRequest,
    background_tasks: BackgroundTasks,
    request: Request,
) -> dict[str, Any]:
    """Receive an immediate real-time failure webhook (e.g., NovaCart 504) and triage or auto-heal."""
    service_name = payload.service_name.strip()
    target_id = service_name.lower().replace(" ", "-")
    normalized_url = payload.live_url.strip().rstrip("/")
    if not normalized_url.startswith(("http://", "https://")):
        normalized_url = f"http://{normalized_url}"
    now_dt = datetime.now(timezone.utc)
    now_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")

    with get_conn() as conn:
        existing_target = conn.execute(
            "SELECT * FROM targets WHERE id = ? OR LOWER(service_name) = LOWER(?) LIMIT 1",
            (target_id, service_name),
        ).fetchone()
        if existing_target:
            target_id = str(existing_target["id"])
            conn.execute(
                "UPDATE targets SET live_url = ? WHERE id = ?",
                (normalized_url, target_id),
            )
        else:
            conn.execute(
                """
                INSERT INTO targets (id, service_name, repo_url, live_url, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (target_id, service_name, payload.repo_url.strip(), normalized_url, now_iso),
            )

        conn.execute(
            """
            INSERT INTO probe_samples (
                target_id, timestamp, status_code, latency_ms, healthy,
                error_rate_pct, p95_latency_ms, redis_active, redis_max,
                hpa_window, hpa_replicas, deploy_ref
            ) VALUES (?, ?, ?, ?, 0, 100.0, 2140, ?, ?, 30, 12, ?)
            """,
            (
                target_id,
                now_dt.strftime("%H:%M:%S"),
                payload.status_code,
                2140,
                payload.redis_active_connections,
                payload.redis_max_connections or 50,
                payload.deploy_ref,
            ),
        )

    store.append_log(
        LogEntry(
            id=f"live-{target_id}-{int(now_dt.timestamp() * 1000) % 10000000}",
            timestamp=now_iso,
            service=service_name,
            pod=f"{target_id}-live",
            level="ERROR",
            httpStatus=payload.status_code,
            traceId=f"live-{int(now_dt.timestamp()) % 100000}",
            deploySha=payload.deploy_ref,
            errorSignature=payload.error_signature[:120],
            message=payload.message or payload.error_signature,
            highlighted=True,
        )
    )

    open_inc = store.get_open_incident_for_service(service_name)
    chain = [payload.deploy_ref, "hpa-config", "redis-pool", f"{target_id}-{payload.status_code}"]
    inc = store.ensure_incident(
        incident_id=open_inc.id if open_inc else None,
        service=service_name,
        error_log=f"HTTP {payload.status_code} · {payload.error_signature}",
        stage="INC_20",
        deploy_sha=payload.deploy_ref,
        deploy_ref=payload.deploy_ref,
        causal_chain=chain,
    )
    patch = store.generate_real_patch(
        incident_id=inc.id,
        service=service_name,
        repo_url=payload.repo_url.strip(),
    )

    auto_healed = False
    target_row = _get_target_row(target_id)
    if target_row and _has_prior_verified_immunity(service_name):
        auto_healed = await _auto_heal_target_incident(
            inc_id=inc.id,
            service_name=service_name,
            target_row=target_row,
            http_client=request.app.state.http_client,
            background_tasks=background_tasks,
        )
        if auto_healed:
            inc = store.get_incident(inc.id) or inc
            patch = store.get_patch_for_incident(inc.id) or patch

    return {
        "ok": True,
        "incident": inc.model_dump(),
        "patch": patch.model_dump() if patch else None,
        "autoHealed": auto_healed,
    }
