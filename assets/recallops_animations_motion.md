# Animations & Micro-Interactions: RecallOps

Better Stack's UI feels fast, crisp, and alive without ever feeling gimmicky. All animations in **RecallOps** should use hardware-accelerated properties (`transform`, `opacity`, `border-color`) and stay under `300ms` unless they represent a continuous live-telemetry state.

---

## 1. Timing & Easing Curves
* **Snappy UI (Hover, Click, Tabs):** `150ms cubic-bezier(0.2, 0, 0, 1)`
* **Panel Reveals (Drawers, Log Expand, Diff Appear):** `220ms cubic-bezier(0.16, 1, 0.3, 1)`
* **Ambient / Live States (Pulse, Scanline):** `2000ms ease-in-out infinite`

---

## 2. Signature Animations (What Makes Judges Notice)

### A. Live Tail Log Streaming
* **Behavior:** When a simulated `SEV-1` alert fires, new log lines slide in smoothly from the top (`translateY(-6px)` to `0`, `opacity: 0` to `1` over `180ms`).
* **Error Highlight:** Any line containing `503`, `FATAL`, or `ConnectionPoolExhausted` flashes a subtle crimson background tint (`rgba(239, 68, 68, 0.12)`) that fades to `rgba(239, 68, 68, 0.04)` over `800ms`.

### B. Hindsight Memory Recall Pulse ("Brain Retrieval")
* **Behavior:** While the Triage Agent queries Hindsight, the **Memory Inspector** card displays a subtle indigo border shimmer (`--border-accent`) and a pulsing status dot (`Recalling past incidents...`).
* **Reveal:** Matched past incidents (`INC-0412`, `INC-0409`) stagger in (`40ms` delay between cards) with a crisp fade-up.
* **Anti-Pattern Shake/Glow:** When a `FAILED` past fix is recalled (e.g., *"DO NOT ROLLBACK"*), the red warning banner enters with a subtle red outer ring glow (`0 0 0 1px rgba(239, 68, 68, 0.4)`).

### C. Isometric Glowing Layer Card (Directly from Better Stack Screenshots)
* **Where:** Empty states, Onboarding/Demo Stepper (`Incident 1 → 5 → 15`), and the Living Runbook header.
* **Effect:** Three stacked isometric translucent plates where the center plate (representing the **Hindsight Memory Layer**) softly breathes with an indigo drop-shadow (`filter: drop-shadow(0 0 12px rgba(99, 102, 241, 0.45))`) and floats `3px` up and down over `4s`.

### D. Band AI Coding Agent Patch Diff Reveal
* **Behavior:** When the Triage Agent `@mentions` the local Coding Agent, a typing/working indicator (`Band Coding Agent is inspecting mock-checkout-api...`) transitions smoothly into a syntax-highlighted `git diff` block.
* **1-Click Approval:** Clicking **Approve & Apply Patch** morphs the indigo button into an emerald green `Patch Applied ✓` state with a quick scale-bounce (`scale(0.98) -> scale(1.0)`), then triggers a toast notification: *"Post-mortem retained in Hindsight Bank `sre_checkout_api`"*.

### E. Learning Curve Mode Switch (Incident 1 → 5 → 15)
* **Behavior:** Switching the demo toggle from `Incident 1 (Cold Start)` to `Incident 15 (Immunity)` animates the MTTR metric counter rolling down (e.g., `42m → 1m 12s`) and smoothly transitions the Confidence Progress Bar from `18%` (amber) to `96%` (indigo/emerald).

---

## 3. Micro-Interactions Checklist
* **Log Row Hover:** Reveals a floating right-side action pill (`Explain / Recall with AI`) with `opacity: 0 -> 1` in `120ms`.
* **Copy Command Button:** Switches label from `Copy command` to `Copied ✓` for `1.5s`.
* **Sidebar Active Indicator:** Smooth background pill fade (`#202538`) + subtle left indigo accent bar (`2px`).
* **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` by disabling floating/stagger effects and keeping instant opacity fades.