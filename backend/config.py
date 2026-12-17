from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    """Runtime configuration for the RecallOps FastAPI backend."""

    model_config = SettingsConfigDict(
        env_file=(
            str(_BACKEND_DIR / ".env"),
            str(_BACKEND_DIR / ".venv" / ".env"),
        ),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    GROQ_API_KEY: str = ""
    HINDSIGHT_API_URL: str = "http://localhost:8888"
    HINDSIGHT_API_KEY: str = ""
    HINDSIGHT_BANK_ID: str = "infra-prod"
    BAND_API_KEY: str = ""
    FRONTEND_ORIGIN: str = "http://localhost:5173"

    # Optional model & transport defaults
    GROQ_PRIMARY_MODEL: str = "openai/gpt-oss-120b"
    GROQ_FALLBACK_MODEL: str = "qwen/qwen3-32b"
    BAND_ROOM: str = "#sev1-war-room"
    BAND_AGENT_ID: str = "triage-commander"
    BAND_SCRIBE_AGENT_ID: str = "postmortem-scribe"
    BAND_WS_URL: str = "wss://app.band.ai/api/v1/socket/websocket"
    BAND_REST_URL: str = "https://app.band.ai"
    BAND_DAEMON_URL: str = "http://127.0.0.1:4123"
    BAND_SIMULATION_FALLBACK: bool = True

    @property
    def cors_origins(self) -> list[str]:
        origins = [o.strip().rstrip("/") for o in self.FRONTEND_ORIGIN.split(",") if o.strip()]
        return origins or ["http://localhost:5173"]


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()


settings = get_settings()
