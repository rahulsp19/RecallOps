# Runbook #12: checkout-api Redis Pool & HPA Immunity SOP

**Service:** `checkout-api` (`Production` · `k8s-prod-us-east`)  
**Knowledge Bank Authority:** `infra-prod`  
**Owner:** Platform SRE  
**Version:** `v4.3`

---

## 1. Authoritative Causal Signature
When `checkout-api` experiences `HTTP 504 Gateway Timeout` spikes at `envoy-ingress` paired with `RedisConnectionPoolError` / `RedisPoolExhausted` (`max_connections=50`), check the most recent deployment (`deploy-*`) for:
1. `hpa-config` overrides lowering `stabilization_window_seconds` below `300s` (causing replica thrash).
2. `k8s/redis-pool.yaml` resets capping `redis.max_connections` at `50` and `retry_backoff_ms` at `0`.

Causal chain:
`deploy -> hpa-config -> redis-pool -> checkout-504`

---

## 2. Hard Safety Guardrails (Authority Override)
- **DO NOT** execute `kubectl rollout restart deployment/checkout-api` or kill pods during `RedisPoolExhausted`.
  - **INC-004:** Restarting `checkout-api` pods worsened the Redis connection storm by **3.2x** (`4,544` concurrent handshakes).
  - **INC-011:** Emergency pod restarts during HPA scale-out multiplied Redis reconnect load by **3.8x** and cascaded 504s to `payment-worker`.
- **DO NOT** raise Envoy upstream timeouts (`15s -> 30s`) without expanding Redis pool headroom (**INC-007:** worsened worker queue depth by `1.8x`).

---

## 3. Verified 1-Click Remediation (`k8s/redis-pool.yaml`)
Apply non-disruptive configuration patch via `@sre/coder`:
```yaml
data:
  redis:
    max_connections: 200
    retry_backoff_ms: 50
    backoff_jitter_max_ms: 1200
    socket_timeout_ms: 2000
  hpa:
    stabilization_window_seconds: 300
```
- Preserve warm pods; allow configuration hot-reload / rolling drain only after pool headroom (`max_connections >= 200`) and jitter (`50ms–1200ms`) are active.
