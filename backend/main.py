from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager
from typing import Any

import httpx
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

try:
    from backend.config import settings
    from backend.routers import band, incidents, logs, memory, targets
except ImportError:  # Running with CWD inside backend/
    from config import settings
    from routers import band, incidents, logs, memory, targets

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize SQLite state, HTTP client, and background live target probe monitor."""
    app.state.http_client = httpx.AsyncClient(
        timeout=httpx.Timeout(10.0, connect=3.5),
    )
    monitor_task = asyncio.create_task(targets.run_target_monitor_loop(app.state, interval_seconds=5.0))
    logger.info(
        "RecallOps backend started (bank=%s, hindsight_url=%s, cors=%s)",
        settings.HINDSIGHT_BANK_ID,
        settings.HINDSIGHT_API_URL,
        settings.cors_origins,
    )
    try:
        yield
    finally:
        monitor_task.cancel()
        try:
            await monitor_task
        except asyncio.CancelledError:
            pass
        await app.state.http_client.aclose()
        logger.info("RecallOps backend shut down cleanly.")


app = FastAPI(
    title="RecallOps Backend",
    description="Self-Learning SRE & Runbook Immunity Mesh API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r"https://.*\.onrender\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(incidents.router)
app.include_router(memory.router)
app.include_router(logs.router)
app.include_router(band.router)
app.include_router(targets.router)


async def _check_hindsight_reachability(
    client: httpx.AsyncClient,
) -> dict[str, Any]:
    """Probe configured Hindsight API URL for reachability."""
    base_url = settings.HINDSIGHT_API_URL.rstrip("/")
    headers: dict[str, str] = {}
    if settings.HINDSIGHT_API_KEY:
        headers["Authorization"] = f"Bearer {settings.HINDSIGHT_API_KEY}"

    probe_urls = [
        f"{base_url}/health",
    ]

    last_error: str | None = None
    for url in probe_urls:
        try:
            resp = await client.get(url, headers=headers, timeout=0.8)
            # Any HTTP response below 500 proves the Hindsight endpoint is reachable
            if resp.status_code < 500:
                return {
                    "reachable": True,
                    "url": base_url,
                    "bank_id": settings.HINDSIGHT_BANK_ID,
                    "probe_endpoint": url,
                    "status_code": resp.status_code,
                    "error": None,
                }
            last_error = f"HTTP {resp.status_code} from {url}"
        except httpx.HTTPError as exc:
            last_error = f"{type(exc).__name__}: {exc}"

    return {
        "reachable": False,
        "url": base_url,
        "bank_id": settings.HINDSIGHT_BANK_ID,
        "probe_endpoint": probe_urls[0],
        "status_code": None,
        "error": last_error,
    }


@app.get("/")
async def root() -> dict[str, Any]:
    """Root status endpoint with links to health and OpenAPI docs."""
    return {
        "service": "recallops-backend",
        "status": "running",
        "health": "/health",
        "docs": "/docs",
    }


@app.get("/health")
async def health(request: Request) -> dict[str, Any]:
    """Health check reporting FastAPI status and Hindsight reachability."""
    client: httpx.AsyncClient = request.app.state.http_client
    hindsight_status = await _check_hindsight_reachability(client)

    return {
        "status": "ok" if hindsight_status["reachable"] else "degraded",
        "service": "recallops-backend",
        "hindsight": hindsight_status,
        "integrations": {
            "groq_configured": bool(settings.GROQ_API_KEY),
            "hindsight_key_configured": bool(settings.HINDSIGHT_API_KEY),
            "band_configured": bool(settings.BAND_API_KEY),
        },
    }
