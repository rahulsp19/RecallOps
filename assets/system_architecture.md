# Architecture: Postmortem-to-Prevention SRE Incident & Runbook Immunity Mesh

## 1. High-Level Architecture

```
+-----------------------------------------------------------------------+
|                        BAND AI DESKTOP (#sev1-war-room)               |
|  +-----------------------+            +----------------------------+  |
|  |   On-Call SRE (Human) | <--------> |  Local Coding Agent        |  |
|  |   1-Click Approval    |            |  (Reads/Patches local repo)|  |
|  +-----------+-----------+            +-------------+--------------+  |
+--------------|--------------------------------------|-----------------+
               |                                      |
               v                                      v
+-----------------------------------------------------------------------+
|                  ORCHESTRATION BACKEND (FastAPI / Python)             |
|                                                                       |
|  +----------------------+   +------------------+   +---------------+  |
|  | Alert Webhook /      |-->| Triage Agent     |-->| Post-Mortem   |  |
|  | Incident Simulator   |   | (Groq LLM +      |   | Generator &   |  |
|  +----------------------+   |  Tool Calling)   |   | Outcome Loop  |  |
|                             +--------+---------+   +-------+-------+  |
+--------------------------------------|---------------------|----------+
                                       |                     |
                                       v                     v
                     +-------------------------------------------+
                     |          HINDSIGHT MEMORY LAYER           |
                     |  - Bank: `sre_checkout_api`               |
                     |  - Operations: Retain / Recall / Reflect  |
                     |  - Stores: Incidents, Outcomes, Runbooks  |
                     +-------------------------------------------+

```

## 2. Technology Stack

* **Memory Layer:** **Hindsight Cloud** (`https://ui.hindsight.vectorize.io`, using promo code `MEMHACK1218`) or Hindsight Open-Source via Python SDK / REST API.

* **Agent Workspace:** **Band AI Desktop** (`https://www.band.ai`) hosting the `#sev1-war-room` multi-agent workflow and local repository access.

* **LLM Inference:** **Groq API** using `openai/gpt-oss-120b` (primary reasoning/triage) and `qwen/qwen3-32b` (fast log parsing and post-mortem drafting).

* **Backend:** Python 3.11+ with **FastAPI** (async webhook handler, agent loop, Hindsight client).

* **Target Demo Repo:** A lightweight local mock `checkout-api` Git repository (containing realistic `k8s/deployment.yaml`, `config/db_pool.json`, and `app.py`) so the Coding Agent produces real `git diff` patches.

* **Frontend (Optional Visualizer):** Minimal React/Next.js or HTML dashboard showing the **Hindsight Memory Timeline** (Incident 1 → 5 → 15 accuracy & MTTR drop).

## 3. Hindsight Memory Design

Memory is structured around a dedicated bank (`sre_checkout_api`) to keep recall sharp and context-rich.

### 3.1 Memory Schema (What Gets Retained)

Every resolved incident is retained as a structured memory entry with rich metadata:

* **Incident ID & Timestamp:** e.g., `INC-0412`

* **Symptom / Log Signature:** Key error strings and stack trace patterns.

* **Root Cause:** Verified underlying technical cause.

* **Attempted Fixes & Outcomes:**

  * `FAILED`: *"Rolled back v2.4 -> caused DB connection lock storm (blast radius increased)."*

  * `WORKED`: *"Increased `max_pool_size` from 20 to 50 in `config/db_pool.json` and applied graceful pod drain."*

* **Resolver:** On-call engineer who verified the fix.

### 3.2 Core Hindsight Operations

1. **Recall (During Triage):** When a new alert arrives, the Triage Agent queries Hindsight using the error signature and service name to retrieve past incidents, specifically filtering for **failed remediations** and **verified fixes**.

2. **Reflect (Living Runbook Mental Model):** Periodically (or after every 5th incident), the system synthesizes retained incidents into an updated *Living Runbook* for `checkout-api` (e.g., *"Known Failure Mode #1: Connection Pool Exhaustion — Never roll back; always adjust pool config first"*).

3. **Retain (Closing the Loop):** Once the engineer approves the fix and confirms resolution, the Post-Mortem Generator writes the new incident + outcome back into Hindsight.

## 4. Multi-Agent Flow in Band AI Desktop

1. **Alert Ingestion:** `POST /webhook/alert` receives a simulated alert payload (from `logpai/loghub` templates).

2. **Memory Retrieval:** Triage Agent calls Hindsight `recall()` and builds a grounded context prompt.

3. **War Room Brief:** Triage Agent posts a concise brief in Band AI Desktop `#sev1-war-room`:

   * **Matched History:** Cites past Incident IDs.

   * **Anti-Pattern Warning:** Highlights what *not* to do.

   * **Action Plan:** `@mentions` the local Coding Agent with exact file paths and config changes.

4. **Local Patching:** The Coding Agent modifies the target file in the local `checkout-api` repo, runs a quick syntax/lint check, and outputs the `git diff`.

5. **Human Approval & Retention:** Engineer clicks Approve → Backend commits the patch (or simulates merge) → Post-Mortem Agent retains the outcome in Hindsight.

## 5. Reliability & Error Handling

* **Groq Function-Calling Resilience:** As noted in the hackathon brief, LLM tool calls can occasionally return malformed JSON. Implement a strict **Pydantic validation + 2-retry wrapper** around all Groq tool calls, with a deterministic fallback to structured text parsing if JSON tool calling fails.

* **Demo Safety Switch:** Include a `reset_memory` and `seed_incidents(count=1|5|15)` endpoint so you can reliably demonstrate the Incident 1 → 5 → 15 progression live on stage without risking a broken state.

## 6. Repository Structure

```
sre-immunity-mesh/
├── backend/
│   ├── main.py                 # FastAPI app & webhook endpoints
│   ├── hindsight_client.py     # Retain, Recall, Reflect wrappers
│   ├── triage_agent.py         # Groq LLM + retry-safe tool calling
│   ├── postmortem_agent.py     # Generates post-mortems & updates runbooks
│   └── seed_data.py            # Loads 15 curated incidents into Hindsight
├── data/
│   └── incidents_15.json       # Curated loghub + k8s-failure-stories dataset
├── mock-checkout-api/          # Local Git repo patched by Band Coding Agent
│   ├── k8s/deployment.yaml
│   └── config/db_pool.json
├── dashboard/                  # Simple 1-page memory & learning-curve viewer
│   └── index.html
├── prd.md
├── architecture.md
└── README.md

```

## 7. 48-Hour Execution Plan

* **Hours 0–6:** Set up Hindsight Cloud (`MEMHACK1218`), Groq API, and Band AI Desktop. Curate the 15 realistic incidents in `incidents_15.json`.

* **Hours 6–18:** Build `hindsight_client.py`, `triage_agent.py`, and `postmortem_agent.py` with retry-safe Groq tool calling.

* **Hours 18–30:** Wire up the `#sev1-war-room` workflow in Band AI Desktop and test local `git diff` patching on `mock-checkout-api`.

* **Hours 30–40:** Build the lightweight `dashboard/index.html` to visually prove the Incident 1 → 5 → 15 learning curve.

* **Hours 40–48:** Rehearse the 60-second demo, record the demo video, and publish the required content deliverables (article, social post, video).