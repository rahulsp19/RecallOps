# RecallOps — Self-Learning SRE & Runbook Immunity

RecallOps is an AI-native incident response, telemetry monitoring, and self-healing operations platform built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **FastAPI**, **SQLite**, **Hindsight Memory**, **Groq**, and **Band AI SDK**.

Instead of stateless alert triage that repeats failed fixes (such as blindly restarting pods during a Redis connection storm), RecallOps recalls prior incident outcomes from Hindsight Memory, enforces hard operational safety directives, computes real YAML configuration diffs against linked repositories, and retains verified post-mortems automatically after remediation.

---

## Live Links & Repositories

| Resource | Repository / Live URL | Description |
| --- | --- | --- |
| **RecallOps Repository** | [`github.com/rahulsp19/RecallOps`](https://github.com/rahulsp19/RecallOps) | Full-stack React + FastAPI control plane & Hindsight integration |
| **RecallOps Dashboard (Live)** | [`https://recallops-web.onrender.com`](https://recallops-web.onrender.com) | Hosted static frontend on Render |
| **RecallOps Backend API (Live)** | [`https://recallops-api-5j3k.onrender.com`](https://recallops-api-5j3k.onrender.com) | Hosted FastAPI backend (`/health`, `/docs`) |
| **Test Website Repository (`testsite`)** | [`github.com/rahulsp19/testsite`](https://github.com/rahulsp19/testsite) | Standalone NovaCart e-commerce app with live Redis pool exhaustion & fault simulator |
| **Test Website Storefront (Live)** | [`https://testsite-novacart.onrender.com`](https://testsite-novacart.onrender.com) | Live NovaCart target site for HTTP probing, 504 simulation, and 1-click auto-healing |

---

## Screenshots

### Marketing Landing Page (`/landing`)
![RecallOps Landing Page](docs/screenshots/landing-page.png)

### War Room — Active Incident Triage (`/war-room`)
Real-time `SEV-1` triage timeline, Resolution & Hindsight Confidence charts, Band AI War Room actions, causal failure chain (`deploy -> hpa-config -> redis-pool -> customer impact`), and YAML diff approval gate.
![RecallOps War Room](docs/screenshots/war-room.png)

### Live Sites — Repo & Health Monitor (`/targets`)
Live HTTP availability & latency polling (`2.5s` interval) against the connected NovaCart storefront and linked GitHub repository config (`config/redis-pool.yaml`), with 1-click Hindsight auto-healing.
![RecallOps Live Sites](docs/screenshots/live-sites.png)

### Live Logs — Telemetry Stream (`/live-tail`)
Structured log filtering (`All Logs`, `504 Errors`, `Redis Pool`, `K8s Events`, custom `service:x level:error` queries), throughput & 5xx spike charts, expandable JSON payloads, and inline **Recall with AI** inspection.
![RecallOps Live Logs](docs/screenshots/live-logs.png)

### Hindsight Memory Bank & Living Runbooks (`/memory-bank`)
Persistent Experiences, Consolidated Observations, Synthesized Mental Models, Authoritative Runbooks, and Hard Directives backed by SQLite + Hindsight.
![RecallOps Memory Bank](docs/screenshots/memory-bank.png)

### Integrations & MCP Setup (`/integrations`)
One-command MCP and webhook setup for **Band AI Desktop**, **Claude Code**, **OpenCode**, and **Hindsight MCP Server**.
![RecallOps Integrations](docs/screenshots/integrations.png)

---

## How to Use RecallOps (End-to-End Walkthrough)

### 1. Open the App & Sign In (Optional Demo GitHub Login)
- Open [`https://recallops-web.onrender.com`](https://recallops-web.onrender.com) (or `http://localhost:5173` locally).
- Click **Dashboard** on the landing page, or **Sign in** in the top-right to enter any GitHub handle (demo session stored in `localStorage`) and jump straight to `/war-room`.
- Use **`⌘K` / `Ctrl+K`** at any time to open the Command Palette and switch pages or Hindsight memory stages (`OFF`, `INC_5`, `INC_20`).

### 2. Connect the NovaCart Test Website (`/targets`)
1. Navigate to **Live Sites** (`/targets`).
2. Fill in the connection form (or click **Fill Test Website Defaults**):
   - **Service Name:** `novacart-checkout`
   - **Repo Path or Git URL:** `https://github.com/rahulsp19/testsite`
   - **Live Website URL:** `https://testsite-novacart.onrender.com` (or `http://localhost:9001` for local dev)
3. Click **Connect & Monitor Live**.
4. RecallOps immediately begins polling `/health` and `/metrics` every `2.5s` and inspects `config/redis-pool.yaml` in the linked repository.

### 3. Trigger a Real HTTP 504 Outage on the Test Website
Open [`https://testsite-novacart.onrender.com`](https://testsite-novacart.onrender.com) (or `http://localhost:9001`) and trigger a failure in either of two ways:
- **Via the Storefront UI:** When `redis.max_connections` is drifted to `50` with `retry_backoff_ms: 0`, adding gear to your bag and checking out under load (or pressing the fault button in the simulator) exhausts the Redis connection pool and returns real `HTTP 504 Gateway Timeout` errors.
- **Via API:**
  ```bash
  curl -X POST https://testsite-novacart.onrender.com/api/fault/deploy-441
  ```

### 4. Triage & Patch in War Room (`/war-room`) or Live Sites (`/targets`)
1. Within seconds, RecallOps detects `504 · DEGRADED` on `/targets`, logs the errors into **Live Logs**, and creates an active `SEV-1` incident in **War Room** (`/war-room`).
2. Select the incident in the **Event timeline** to inspect:
   - **4-Step Triage Progress:** `Alert Ingested` -> `Hindsight Recall` -> `Root Cause Diagnosed` -> `Patch Proposed`.
   - **Enforced Directive Guardrail:** Blocks blind pod restarts (`Blocked Action`) to avoid amplifying the Redis TLS handshake storm.
   - **Causal Root Cause Chain:** Visual stepped graph (`deploy` -> `hpa-config` -> `redis-pool` -> `customer impact`).
   - **Real Config Diff:** Click **View Real Diff** to review the proposed patch on `config/redis-pool.yaml` (`max_connections: 50 -> 200`, `retry_backoff_ms: 0 -> 50`, `backoff_jitter_max_ms: 0 -> 1200`, `stabilization_window_seconds: 30 -> 300`).
3. Click **Approve & Apply Patch** (or **Apply Hindsight Fix to Linked Repo** on `/targets`):
   - RecallOps resets/heals the live NovaCart endpoint back to `HTTP 200 Healthy` (checkout orders succeed again).
   - `@sre/postmortem-scribe` retains the verified outcome in SQLite + Hindsight Memory so subsequent incidents raise bank confidence and resolve faster.

### 5. Inspect Logs & Retained Memory (`/live-tail` & `/memory-bank`)
- **Live Logs (`/live-tail`):** Filter by `504 Errors`, `Redis Pool`, `K8s Events`, or write queries like `service:novacart-checkout level:error`. Click any row to expand structured JSON, or click **Recall with AI** to check whether Hindsight has seen that signature before.
- **Memory Bank (`/memory-bank`):** Explore **Observations & Mental Models** (click **Reflect Now** to synthesize live operational state), **World Facts vs. Experiences**, **Authoritative Knowledge Bank** (markdown runbooks with living post-mortem diffs), and **Hard Directives** (create/delete enforceable safety rules).

---

## Architecture & Key Endpoints

### Frontend Routes (`src/App.tsx`)
- `/` & `/landing` — Render-style product landing page
- `/login` — Demo GitHub handle sign-in
- `/war-room` — Active incident queue, charts, triage timeline, diff gate, causal graph & citations
- `/targets` — Live site connector, HTTP latency/status monitoring & repo auto-heal
- `/live-tail` — Structured live log stream, histograms & AI log recall drawer
- `/memory-bank` & `/runbooks` — Experiences, consolidated observations, mental models, runbooks & hard directives
- `/learning-curve` — Stage-by-stage maturity & MTTR metrics
- `/integrations` — MCP CLI commands & Band AI / webhook setup

### Backend API (`backend/main.py`)
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Backend health, Hindsight reachability & integration key status |
| `GET` | `/api/incidents` | List recorded incidents |
| `POST` | `/api/incidents/trigger` | Run stateless (`OFF`) or Hindsight-backed (`INC_5` / `INC_20`) triage |
| `GET` | `/api/incidents/{id}/triage` | Fetch full triage bundle (steps, messages, diff, citations, directives) |
| `POST` | `/api/incidents/{id}/approve-patch` | Apply config patch, heal target endpoint & retain verified post-mortem |
| `POST` | `/api/targets/connect` | Register a service repo & live URL for continuous probing |
| `GET` | `/api/targets/{id}/metrics` | Poll `/health`, `/metrics`, `/logs` and detect repo drift |
| `POST` | `/api/targets/{id}/heal` | Apply Hindsight fix to target & restore healthy pool settings |
| `GET` | `/api/logs/tail` | Fetch recent structured logs |
| `POST` | `/api/logs/explain` | Run fast Hindsight recall for a specific log line |
| `GET` | `/api/memory/inspector` | Fetch KPIs, observations, facts, mental models, directives & runbooks |
| `POST` | `/api/memory/reflect` | Re-synthesize live operational mental model |

---

## Local Development Setup

### Prerequisites
- **Node.js 20+** and **npm**
- **Python 3.11+**
- *(Optional)* Local Hindsight server (`pip install hindsight-api && hindsight-api` on `http://localhost:8888`) or a [Hindsight Cloud](https://ui.hindsight.vectorize.io) API key + [Groq](https://console.groq.com/) API key.

### 1. Run RecallOps Backend (`http://localhost:8000`)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
copy .env.example .env
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Configure `backend/.env`:
```env
GROQ_API_KEY=your_groq_api_key_here
HINDSIGHT_API_URL=https://api.hindsight.vectorize.io
HINDSIGHT_API_KEY=your_hindsight_api_key_here
HINDSIGHT_BANK_ID=infra-prod
BAND_SIMULATION_FALLBACK=true
FRONTEND_ORIGIN=http://localhost:5173
```

### 2. Run RecallOps Frontend (`http://localhost:5173`)
```powershell
copy .env.example .env
npm install
npm run dev
```

Frontend `.env`:
```env
VITE_API_BASE_URL=http://localhost:8000
```

### 3. Run the NovaCart Test Website Locally (`http://localhost:9001`)
Clone [`rahulsp19/testsite`](https://github.com/rahulsp19/testsite) and run:
```powershell
pip install -r requirements.txt
python server.py
```
Then connect `http://localhost:9001` inside RecallOps **Live Sites** (`/targets`).

---

## Deploy on Render

### RecallOps (`render.yaml`)
1. In the Render Dashboard, click **New + -> Blueprint** and select `rahulsp19/RecallOps`.
2. Render provisions:
   - **`recallops-api`** — Free Python Web Service (`uvicorn backend.main:app --host 0.0.0.0 --port $PORT`, health check `/health`).
   - **`recallops-web`** — Always-Free Static Site (`npm ci && npm run build`, publishes `./dist` with SPA rewrite `/* -> /index.html`).
3. Set `HINDSIGHT_API_KEY` and `GROQ_API_KEY` in Render environment variables and click **Apply**.

### Test Website (`rahulsp19/testsite`)
Deploy `rahulsp19/testsite` via its `render.yaml` (`testsite-novacart`, `uvicorn server:app --host 0.0.0.0 --port $PORT`), then connect its live `.onrender.com` URL inside RecallOps `/targets`.
