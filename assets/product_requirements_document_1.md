# PRD: Postmortem-to-Prevention SRE Incident & Runbook Immunity Mesh

## 1. Executive Summary
The **Postmortem-to-Prevention SRE Incident & Runbook Immunity Mesh** is an AI-powered Site Reliability Engineering (SRE) agent system built on **Hindsight** memory and **Band AI Desktop**. Instead of acting like a stateless chatbot that gives generic advice during a 3:00 AM outage, this system remembers past incidents, recalls which fixes worked (and which rollbacks made things worse), dispatches a local coding agent inside a `#sev1-war-room` to draft a ready-to-merge config/code patch, and automatically updates living runbooks after every post-mortem.

---

## 2. Problem Statement
When production goes down, every minute costs thousands of dollars. On-call engineers waste critical time digging through old Slack threads, outdated Confluence runbooks, and buried post-mortems to figure out if an alert has happened before. Worse, stateless AI assistants often suggest dangerous generic fixes (like "restart the pod" or "roll back the deployment") that previously caused cascading failures.

---

## 3. Target Persona & Scope (48-Hour MVP Discipline)
To guarantee a polished, winning demo within hackathon time limits, the scope is strictly focused:
* **Target Persona:** On-Call SRE / DevOps Engineer.
* **Target Service:** Single production microservice (`checkout-api` running on Kubernetes).
* **Dataset Scope:** 15 curated historical incidents seeded from real-world failure patterns (`logpai/loghub` + `hjacobs/kubernetes-failure-stories`).
* **Primary Interface:** **Band AI Desktop** (`#sev1-war-room` channel) + lightweight web dashboard to visualize Hindsight memory growth.

---

## 4. Core Features & Functional Requirements

### F1: Incident Triage with Outcome-Aware Memory (Hindsight)
* **Trigger:** An alert webhook (or simulated alert button) fires into `#sev1-war-room` with realistic error logs and stack traces.
* **Behavior:** The Triage Agent queries Hindsight memory to find similar past incidents, root causes, and **historical outcomes**.
* **Key Differentiator:** Explicitly warns the engineer against *failed* past remediations (e.g., *"WARNING: Rolling back v2.4 during INC-0412 caused a database lock storm. Do NOT roll back."*).

### F2: Band AI Desktop Multi-Agent War Room
* **Trigger:** Triage Agent identifies a high-confidence root cause and remediation path.
* **Behavior:** Inside Band AI Desktop, the Triage Agent `@mentions` a local **Coding Agent** with full incident context and memory citations.
* **Action:** The Coding Agent inspects the local `checkout-api` repository, generates a targeted patch (e.g., updating a Kubernetes `Deployment` YAML or connection pool config), and posts the diff in `#sev1-war-room`.

### F3: 1-Click Human-in-the-Loop Approval
* **Behavior:** The on-call engineer reviews the patch diff and evidence citations in Band AI Desktop and approves or rejects it.
* **Safety:** No production config or code is merged without explicit human sign-off.

### F4: Closed-Loop Post-Mortem & Living Runbooks
* **Trigger:** Engineer marks the incident as resolved (with outcome: *Worked* or *Failed*).
* **Behavior:** The agent generates a structured post-mortem, retains the incident + outcome into Hindsight, and updates the service's **Living Runbook Mental Model** so future alerts are resolved even faster.

### F5: Visible Learning Curve (Incident 1 → 5 → 15)
* **Incident 1 (Cold Start):** Agent gives generic Kubernetes troubleshooting advice.
* **Incident 5 (Pattern Recall):** Agent recognizes a recurring connection pool exhaustion pattern, cites INC-002, and warns against a bad rollback.
* **Incident 15 (Predictive Immunity):** Agent immediately predicts the exact root cause from the first log line, dispatches the Coding Agent for a 1-click patch, and updates the runbook.

---

## 5. Data Strategy
* **Log Telemetry:** Real system log formats adapted from `logpai/loghub` (HDFS, OpenStack, BGL).
* **Failure Scenarios:** Real-world outage post-mortems adapted from `hjacobs/kubernetes-failure-stories`.
* **Seeded History:** 15 realistic incidents for `checkout-api` with authentic timestamps, engineer names, root causes, failed attempts, and winning fixes.

---

## 6. Alignment with Hackathon Judging Criteria
| Criteria | Weight | How This Project Wins |
| :--- | :---: | :--- |
| **Innovation** | 30% | Goes far beyond a chatbot: connects persistent failure memory directly to local code patching inside Band AI Desktop. |
| **Use of Hindsight Memory** | 25% | Memory is the core product—tracks both *what worked* and *what failed* across a clear Incident 1 → 5 → 15 learning curve. |
| **Technical Implementation** | 20% | Clean FastAPI/Python backend, Groq function-calling with error handling, real Git diff generation, and Hindsight Cloud integration. |
| **User Experience** | 15% | Intuitive `#sev1-war-room` workflow in Band AI Desktop + a visual memory timeline showing the agent getting smarter. |
| **Real-World Impact** | 10% | Solves a high-cost enterprise pain point (MTTR reduction) that any engineering team would easily pay $50+/month for. |

---

## 7. 60-Second Live Demo Script
1. **0:00–0:15 (The Problem):** *"It's 3:00 AM and `checkout-api` is throwing 503s. Here is Incident 1—with empty memory, our agent gives generic advice."*
2. **0:15–0:35 (Memory in Action):** *"Now fast-forward to Incident 15. A similar alert fires in our Band AI Desktop `#sev1-war-room`. Hindsight recalls INC-0412, warns us NOT to roll back because it caused a DB lock storm last month, and identifies connection pool exhaustion."*
3. **0:35–0:50 (Action, Not Just Advice):** *"Our Triage Agent `@mentions` the local Coding Agent in Band Desktop, which patches the K8s config and posts a 1-click diff."*
4. **0:50–1:00 (Closing the Loop):** *"We approve the fix, the agent writes the post-mortem back to Hindsight, and our Living Runbook is automatically updated."*