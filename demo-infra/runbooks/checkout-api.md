# Runbook #12: checkout-api Redis Pool & HPA Immunity SOP

- **Service:** `checkout-api` (Production · `k8s-us-east`)
- **Current Version:** `v4.4`
- **Hindsight Bank:** `infra-prod`
- **Owner:** Platform SRE & `@sre/postmortem-scribe`

## Baseline Configuration (`demo-infra/k8s/redis-pool.yaml`)

- `redis.max_connections`: `200` (never allow drift back to `50`)
- `redis.retry_backoff_ms`: `50`
- `redis.backoff_jitter_max_ms`: `1200`
- `hpa.stabilization_window_seconds`: `300` (never lower below `300`)

## Hard Safety Directive

> **DO NOT** run `kubectl rollout restart deployment/checkout-api` during `RedisPoolExhausted` or Envoy `504` storms. Pod restarts amplified connection handshakes by `3.2x` in `INC-004` and `3.8x` in `INC-011`.

## Versioned Post-Mortem History

### v4.3 (2026-12-10) — Pre-Cascade Drift Check (`INC-015`)
- **Outcome:** `IMMUNE` (caught drift before customer 504s)
- **Action:** Verified `k8s/redis-pool.yaml` parity (`max_connections: 200`, `stabilization_window_seconds: 300`).

### v4.4 (2026-12-16 19:05 UTC) — Automated Post-Mortem (INC-016)
- **Outcome:** `MITIGATED` (`commit f49d2b8`, approved by `@sre/oncall-lead`)
- **Root Cause:** deploy-441 ConfigMap drift reverted redis.max_connections=50 and HPA stabilization_window_seconds=30, causing HPA pod thrashing -> Redis saturation -> HTTP 504.
- **Blocked Action:** Blind pod restart prohibited per `INC-004` & `INC-011` (`3.2x`–`3.8x` storm guard)
- **Verified Fix:** Applied `demo-infra/k8s/redis-pool.yaml` (`max_connections: 200`, `retry_backoff_ms: 50`, `backoff_jitter_max_ms: 1200`, `stabilization_window_seconds: 300`); 504 rate dropped to 0.0% in 42s.
- **Retained By:** `@sre/postmortem-scribe` -> Hindsight bank `infra-prod`
