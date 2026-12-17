"""SQLite persistence layer for RecallOps (zero fake mock data)."""

from __future__ import annotations

import json
import sqlite3
import threading
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator, Optional

_BACKEND_DIR = Path(__file__).resolve().parent
DB_PATH = _BACKEND_DIR / "recallops.db"
_DB_LOCK = threading.Lock()


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    """Yield a thread-safe SQLite connection configured with row_factory."""
    with _DB_LOCK:
        conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()


def init_db() -> None:
    """Create persistent tables cleanly if missing."""
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS targets (
                id TEXT PRIMARY KEY,
                service_name TEXT NOT NULL,
                repo_url TEXT NOT NULL,
                live_url TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS probe_samples (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                target_id TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                status_code INTEGER NOT NULL,
                latency_ms INTEGER NOT NULL,
                healthy INTEGER NOT NULL,
                error_rate_pct REAL NOT NULL DEFAULT 0.0,
                p95_latency_ms INTEGER NOT NULL DEFAULT 0,
                redis_active INTEGER,
                redis_max INTEGER,
                hpa_window INTEGER,
                hpa_replicas INTEGER,
                deploy_ref TEXT
            );

            CREATE TABLE IF NOT EXISTS logs (
                id TEXT PRIMARY KEY,
                timestamp TEXT NOT NULL,
                service TEXT NOT NULL,
                pod TEXT NOT NULL,
                level TEXT NOT NULL,
                http_status INTEGER,
                trace_id TEXT NOT NULL,
                deploy_sha TEXT NOT NULL,
                error_signature TEXT,
                message TEXT NOT NULL,
                highlighted INTEGER NOT NULL DEFAULT 0,
                recall_hint TEXT
            );

            CREATE TABLE IF NOT EXISTS incidents (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                service TEXT NOT NULL,
                environment TEXT NOT NULL DEFAULT 'Production',
                severity TEXT NOT NULL,
                status TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                resolved_at TEXT,
                mttr_minutes INTEGER NOT NULL DEFAULT 0,
                deploy_sha TEXT NOT NULL,
                deploy_ref TEXT,
                error_signature TEXT NOT NULL,
                root_cause TEXT NOT NULL,
                resolver TEXT NOT NULL,
                attempted_fixes_json TEXT NOT NULL DEFAULT '[]',
                winning_fix TEXT,
                tags_json TEXT NOT NULL DEFAULT '[]',
                recall_confidence INTEGER,
                causal_chain_json TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE IF NOT EXISTS patches (
                id TEXT PRIMARY KEY,
                incident_id TEXT NOT NULL,
                file_path TEXT NOT NULL,
                target_abs_path TEXT,
                branch TEXT NOT NULL,
                base_sha TEXT NOT NULL,
                agent_handle TEXT NOT NULL,
                title TEXT NOT NULL,
                summary TEXT NOT NULL,
                lint_status TEXT NOT NULL DEFAULT 'passed',
                approval_status TEXT NOT NULL DEFAULT 'pending',
                approved_by TEXT,
                approved_at TEXT,
                diff_lines_json TEXT NOT NULL DEFAULT '[]',
                raw_diff TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS memory_facts (
                id TEXT PRIMARY KEY,
                bank_id TEXT NOT NULL,
                incident_id TEXT NOT NULL,
                fact_type TEXT NOT NULL,
                content TEXT NOT NULL,
                outcome TEXT,
                similarity_score REAL NOT NULL DEFAULT 0.9,
                confidence REAL NOT NULL DEFAULT 0.9,
                retained_at TEXT NOT NULL,
                entities_json TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE IF NOT EXISTS observations (
                id TEXT PRIMARY KEY,
                bank_id TEXT NOT NULL,
                title TEXT NOT NULL,
                summary TEXT NOT NULL,
                confidence REAL NOT NULL,
                supporting_incidents_json TEXT NOT NULL DEFAULT '[]',
                pattern_count INTEGER NOT NULL DEFAULT 1,
                updated_at TEXT NOT NULL,
                category TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS directives (
                id TEXT PRIMARY KEY,
                bank_id TEXT NOT NULL,
                rule TEXT NOT NULL,
                rationale TEXT NOT NULL,
                severity TEXT NOT NULL,
                enforcement TEXT NOT NULL,
                cited_incidents_json TEXT NOT NULL DEFAULT '[]',
                active_since_interaction INTEGER NOT NULL DEFAULT 1,
                enabled INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS band_messages (
                id TEXT PRIMARY KEY,
                incident_id TEXT,
                author TEXT NOT NULL,
                handle TEXT NOT NULL,
                role TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                content TEXT NOT NULL,
                citations_json TEXT,
                warning_json TEXT,
                causal_chain_json TEXT,
                patch_id TEXT,
                mentions_json TEXT
            );
            """
        )

        # Seed default Runbook #12 authoritative safety directive if directives table is empty
        count = conn.execute("SELECT COUNT(*) FROM directives").fetchone()[0]
        if count == 0:
            conn.execute(
                """
                INSERT INTO directives (
                    id, bank_id, rule, rationale, severity, enforcement,
                    cited_incidents_json, active_since_interaction, enabled
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "dir-no-blind-restart",
                    "infra-prod",
                    "Never recommend or execute a production pod restart without citing a verified prior Experience or authoritative Knowledge Bank runbook.",
                    "Authoritative Runbook #12 policy: prevent connection handshake storms during Redis/DB pool exhaustion.",
                    "critical",
                    "BLOCK",
                    json.dumps(["Runbook #12"]),
                    1,
                    1,
                ),
            )


def next_incident_id() -> str:
    """Return next sequential INC-XXX identifier stored in SQLite."""
    with get_conn() as conn:
        rows = conn.execute("SELECT id FROM incidents").fetchall()
        max_num = 0
        for row in rows:
            raw = str(row["id"])
            if raw.startswith("INC-") and raw[4:].isdigit():
                max_num = max(max_num, int(raw[4:]))
        return f"INC-{max_num + 1:03d}"


def json_loads(raw: Optional[str], default: Any) -> Any:
    if not raw:
        return default
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return default
