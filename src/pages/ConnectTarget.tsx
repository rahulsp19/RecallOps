import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Globe,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDemoState } from '../context/DemoStateContext';
import {
  API_BASE_URL,
  connectTarget,
  fetchTargets,
  healTarget,
  pollTargetMetrics,
  triggerIncident,
} from '../services/api';
import type { TargetMetricsSnapshot } from '../types/recallops';

const DEFAULT_TEST_REPO = 'c:\\Users\\Rahul SP\\Kirmada\\test';
const DEFAULT_TEST_URL = 'http://localhost:9001';

export function ConnectTarget() {
  const navigate = useNavigate();
  const { stage, incrementRetainedCount, simulateSev1, mitigateSev1 } =
    useDemoState();

  const [serviceName, setServiceName] = useState('novacart-checkout');
  const [repoUrl, setRepoUrl] = useState(DEFAULT_TEST_REPO);
  const [liveUrl, setLiveUrl] = useState(DEFAULT_TEST_URL);
  const [submitting, setSubmitting] = useState(false);
  const [healing, setHealing] = useState(false);
  const [autoPoll, setAutoPoll] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<TargetMetricsSnapshot | null>(null);

  useEffect(() => {
    let active = true;
    fetchTargets().then((list) => {
      if (!active || list.length === 0) return;
      setSnapshot(list[0]);
      setServiceName(list[0].serviceName);
      setRepoUrl(list[0].repoUrl);
      setLiveUrl(list[0].liveUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeTargetId = snapshot?.id ?? null;

  useEffect(() => {
    if (!activeTargetId || !autoPoll) return;
    const timer = window.setInterval(() => {
      pollTargetMetrics(activeTargetId)
        .then((next) => {
          setSnapshot(next);
          setErrorMsg(null);
        })
        .catch(() => {
          // Ignore transient interval poll failure
        });
    }, 2500);
    return () => window.clearInterval(timer);
  }, [activeTargetId, autoPoll]);

  const handleConnect = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await connectTarget({ serviceName, repoUrl, liveUrl });
      setSnapshot(res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message} — Could not reach RecallOps API at ${API_BASE_URL} (if on Render Free tier, wait ~30s for wake-up or verify VITE_API_BASE_URL matches your recallops-api URL).`
          : `Failed to connect target via ${API_BASE_URL}.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    if (!snapshot) return;
    try {
      const next = await pollTargetMetrics(snapshot.id);
      setSnapshot(next);
      setErrorMsg(null);
    } catch {
      setErrorMsg('Unable to poll target metrics from FastAPI backend.');
    }
  };

  const handleHeal = async () => {
    if (!snapshot || healing) return;
    setHealing(true);
    setErrorMsg(null);
    try {
      const healed = await healTarget(snapshot.id);
      setSnapshot(healed);
      incrementRetainedCount();
      mitigateSev1();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Auto-heal failed.');
    } finally {
      setHealing(false);
    }
  };

  const handleEscalateToWarRoom = async () => {
    if (!snapshot) return;
    simulateSev1();
    await triggerIncident(
      stage,
      'INC-016',
      snapshot.serviceName,
      `Live probe detected ${snapshot.httpStatus || 'unreachable'} on ${snapshot.liveUrl} (error rate ${snapshot.errorRatePct}%)`,
    );
    navigate('/war-room');
  };

  const maxLatency = Math.max(
    120,
    ...(snapshot?.history.map((h) => h.latencyMs) ?? [100]),
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="mx-auto max-w-[1260px] space-y-5"
    >
      {/* Hero Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-white/[0.08] bg-[#121318] p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-[#A78BFA]" />
            <h1 className="text-[16px] font-semibold tracking-[-0.015em] text-[#FAFAFA]">
              Connect Target Repository &amp; Live Website
            </h1>
          </div>
          <p className="text-[12.5px] text-[#A1A1AA]">
            Link any repository and live HTTP URL to stream real-time latency, error rates,
            logs, and 1-click Hindsight repo healing into RecallOps.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setServiceName('novacart-checkout');
              setRepoUrl(DEFAULT_TEST_REPO);
              setLiveUrl(DEFAULT_TEST_URL);
            }}
            className="cursor-pointer rounded-[4px] border border-white/[0.09] bg-[#0A0A0D] px-3 py-1.5 text-[12px] font-medium text-[#CBD5E1] transition-colors hover:bg-[#1B1C24]"
          >
            Fill Test Website Defaults
          </button>
          <a
            href={liveUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#7C3AED]/40 bg-[#7C3AED]/15 px-3 py-1.5 text-[12px] font-medium text-[#A5B4FC] transition-colors hover:bg-[#7C3AED]/25"
          >
            <span>Open Live Site</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Link Repo + Live Website Form */}
      <form
        onSubmit={handleConnect}
        className="rounded-[6px] border border-white/[0.08] bg-[#121318] p-5"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label
              htmlFor="target-service"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.05em] text-[#A1A1AA]"
            >
              Service Name
            </label>
            <input
              id="target-service"
              type="text"
              required
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="novacart-checkout"
              className="w-full rounded-[4px] border border-white/[0.09] bg-[#08090C] px-3 py-2 font-mono text-[12.5px] text-[#FAFAFA] outline-none focus:border-[#7C3AED]"
            />
          </div>

          <div>
            <label
              htmlFor="target-repo"
              className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[#A1A1AA]"
            >
              <FolderGit2 className="h-3.5 w-3.5 text-[#A78BFA]" />
              <span>Repo Path or Git URL</span>
            </label>
            <input
              id="target-repo"
              type="text"
              required
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/org/repo or local folder path"
              className="w-full rounded-[4px] border border-white/[0.09] bg-[#08090C] px-3 py-2 font-mono text-[12.5px] text-[#FAFAFA] outline-none focus:border-[#7C3AED]"
            />
          </div>

          <div>
            <label
              htmlFor="target-url"
              className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[#A1A1AA]"
            >
              <Globe className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Live Website URL</span>
            </label>
            <input
              id="target-url"
              type="text"
              required
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder="http://localhost:9001"
              className="w-full rounded-[4px] border border-white/[0.09] bg-[#08090C] px-3 py-2 font-mono text-[12.5px] text-[#FAFAFA] outline-none focus:border-[#7C3AED]"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[12px] text-[#A1A1AA]">
            RecallOps polls <span className="font-mono text-[#CBD5E1]">/health</span> &amp;{' '}
            <span className="font-mono text-[#CBD5E1]">/metrics</span> (or HTTP status for external sites) and tracks repo config drift.
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] bg-[#7C3AED] px-4 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-[#6E7AE2] disabled:opacity-50"
          >
            <Activity className="h-3.5 w-3.5" />
            <span>
              {submitting ? 'Connecting (waking server if asleep)...' : 'Connect & Monitor Live'}
            </span>
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-[4px] border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 font-mono text-[11.5px] text-[#FCA5A5]">
            {errorMsg}
          </div>
        )}
      </form>

      {/* Live Metrics Dashboard */}
      {snapshot && (
        <div className="space-y-4">
          {/* Degraded Alert Action Banner */}
          {snapshot.sev1Detected && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#EF4444]/45 bg-[#EF4444]/10 px-4 py-3.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                <div>
                  <div className="text-[13px] font-semibold text-[#FCA5A5]">
                    Live Anomaly Detected on {snapshot.serviceName} ({snapshot.status})
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#E2E6EE]">
                    {snapshot.reachable
                      ? `Live URL returned HTTP ${snapshot.httpStatus} (error rate ${snapshot.errorRatePct}%). Hindsight recommends patching Redis pool & HPA stabilization instead of pod restarts.`
                      : `Target URL ${snapshot.liveUrl} is unreachable. Start the test website or verify the endpoint URL.`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {snapshot.canAutoHealRepo && snapshot.reachable && (
                  <button
                    type="button"
                    onClick={handleHeal}
                    disabled={healing}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[#10B981] px-3 py-1.5 text-[12px] font-medium text-[#062217] transition-colors hover:bg-[#34D399]"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    <span>
                      {healing
                        ? 'Patching Repo...'
                        : 'Apply Hindsight Fix to Linked Repo'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleEscalateToWarRoom}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-white/15 bg-[#0A0A0D] px-3 py-1.5 text-[12px] font-medium text-[#FAFAFA] transition-colors hover:bg-[#1B1C24]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>Open in War Room</span>
                </button>
              </div>
            </div>
          )}

          {/* 4-Cell Render Metrics Grid */}
          <div className="grid grid-cols-1 divide-y divide-white/[0.08] rounded-[6px] border border-white/[0.08] bg-[#121318] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="p-4">
              <div className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
                <span>Live HTTP Status</span>
                {snapshot.status === 'HEALTHY' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 text-[#EF4444]" />
                )}
              </div>
              <div
                className={`mt-2 font-mono text-[22px] font-semibold ${
                  snapshot.status === 'HEALTHY'
                    ? 'text-[#10B981]'
                    : 'text-[#EF4444]'
                }`}
              >
                {snapshot.reachable ? `${snapshot.httpStatus} · ${snapshot.status}` : 'OFFLINE'}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#71717A]">
                Uptime {snapshot.uptimePct}% across {snapshot.history.length} probes
              </div>
            </div>

            <div className="p-4">
              <div className="font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
                Probe / p95 Latency
              </div>
              <div className="mt-2 font-mono text-[22px] font-semibold text-[#FAFAFA]">
                {snapshot.p95LatencyMs}ms
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#71717A]">
                Latest probe: {snapshot.latencyMs}ms
              </div>
            </div>

            <div className="p-4">
              <div className="font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
                5xx Error Rate
              </div>
              <div
                className={`mt-2 font-mono text-[22px] font-semibold ${
                  snapshot.errorRatePct > 5 ? 'text-[#EF4444]' : 'text-[#FAFAFA]'
                }`}
              >
                {snapshot.errorRatePct}%
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#71717A]">
                Deploy ref: {snapshot.deployRef ?? 'live'}
              </div>
            </div>

            <div className="p-4">
              <div className="font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
                Redis Pool / Replicas
              </div>
              <div className="mt-2 font-mono text-[22px] font-semibold text-[#FAFAFA]">
                {snapshot.redisActiveConnections ?? '—'} / {snapshot.redisMaxConnections ?? '—'}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#71717A]">
                HPA window: {snapshot.stabilizationWindowSeconds ?? '—'}s · Replicas: {snapshot.hpaReplicas ?? '—'}
              </div>
            </div>
          </div>

          {/* Middle Row: Live Latency Histogram + Linked Repo Config */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-[6px] border border-white/[0.08] bg-[#121318] p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[13.5px] font-semibold text-[#FAFAFA]">
                    Live HTTP Probe Telemetry ({snapshot.liveUrl})
                  </div>
                  <div className="font-mono text-[11px] text-[#71717A]">
                    Polling every 2.5s · Last check {snapshot.lastCheckedAt}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAutoPoll((p) => !p)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-white/[0.08] bg-[#0A0A0D] px-2.5 py-1 text-[11.5px] text-[#CBD5E1] hover:bg-[#1B1C24]"
                  >
                    {autoPoll ? (
                      <>
                        <Pause className="h-3 w-3" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" />
                        <span>Resume</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-white/[0.08] bg-[#0A0A0D] px-2.5 py-1 text-[11.5px] text-[#CBD5E1] hover:bg-[#1B1C24]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Probe Now</span>
                  </button>
                </div>
              </div>

              <div className="relative rounded-[4px] border border-white/[0.08] bg-[#08090C] p-3">
                {/* Dashed Y-axis Gridlines matching Render Metrics */}
                <div className="pointer-events-none absolute inset-x-3 top-3 bottom-7 flex flex-col justify-between font-mono text-[9.5px] text-[#71717A]">
                  {[maxLatency, Math.round(maxLatency / 2), 0].map((tick) => (
                    <div key={tick} className="flex items-center gap-2">
                      <span className="w-10 text-right leading-none">{tick}ms</span>
                      <div className="flex-1 border-b border-dashed border-white/[0.08]" />
                    </div>
                  ))}
                </div>

                {/* Bar + Stepped Overlay Bars */}
                <div className="relative z-10 ml-12 flex h-32 items-end gap-1.5 pt-1">
                  {snapshot.history.map((sample, i) => {
                    const pct = Math.max(
                      8,
                      Math.min(100, Math.round((sample.latencyMs / maxLatency) * 100)),
                    );
                    return (
                      <div
                        key={`${sample.timestamp}-${i}`}
                        title={`${sample.timestamp} · HTTP ${sample.statusCode} · ${sample.latencyMs}ms`}
                        className="flex h-full flex-1 flex-col items-center justify-end"
                      >
                        <div
                          className={`w-full rounded-t-[2px] transition-all duration-200 ${
                            sample.healthy
                              ? 'border-t-2 border-[#8B5CF6] bg-[#8B5CF6]/30'
                              : 'border-t-2 border-[#EF4444] bg-[#EF4444]/40'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="mt-1.5 ml-12 flex justify-between font-mono text-[9.5px] text-[#71717A]">
                  <span>{snapshot.history[0]?.timestamp ?? '-'}</span>
                  <span>{snapshot.history[Math.floor(snapshot.history.length / 2)]?.timestamp ?? ''}</span>
                  <span>{snapshot.history[snapshot.history.length - 1]?.timestamp ?? 'Now'}</span>
                </div>
              </div>
            </div>

            <div className="rounded-[6px] border border-white/[0.08] bg-[#121318] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[13.5px] font-semibold text-[#FAFAFA]">
                  Linked Repository Inspection
                </span>
                <span className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[#0A0A0D] px-2 py-0.5 font-mono text-[10.5px] text-[#A78BFA]">
                  <ShieldCheck className="h-3 w-3" />
                  {snapshot.repoMode}
                </span>
              </div>
              <div className="mt-3 space-y-2 rounded-[6px] border border-white/[0.08] bg-[#08090C] p-3 font-mono text-[11.5px] text-[#CBD5E1]">
                <div className="truncate text-[#A1A1AA]">
                  repo: <span className="text-[#FAFAFA]">{snapshot.repoUrl}</span>
                </div>
                <div className="truncate text-[#A1A1AA]">
                  config:{' '}
                  <span className="text-[#FAFAFA]">
                    {snapshot.detectedConfigPath ?? 'None detected (HTTP probe only)'}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-white/[0.05]">
                  <span>redis.max_connections</span>
                  <span
                    className={
                      (snapshot.redisMaxConnections ?? 200) <= 50
                        ? 'font-semibold text-[#EF4444]'
                        : 'font-semibold text-[#10B981]'
                    }
                  >
                    {snapshot.redisMaxConnections ?? 'n/a'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>hpa.stabilization_window_seconds</span>
                  <span className="text-[#FAFAFA]">
                    {snapshot.stabilizationWindowSeconds ?? 'n/a'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Logs from Connected Site */}
          <div className="rounded-[6px] border border-white/[0.08] bg-[#121318] p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[13.5px] font-semibold text-[#FAFAFA]">
                Incoming Logs from {snapshot.serviceName}
              </span>
              <button
                type="button"
                onClick={() => navigate('/live-tail')}
                className="cursor-pointer font-mono text-[11px] text-[#A78BFA] hover:underline"
              >
                Inspect in Live Tail →
              </button>
            </div>
            <div className="space-y-1.5 rounded-[6px] border border-white/[0.08] bg-[#08090C] p-3 font-mono text-[11.5px]">
              {snapshot.recentLogs.length === 0 ? (
                <div className="text-[#71717A]">
                  No JSON /logs payload exposed by this URL — HTTP availability probes remain active.
                </div>
              ) : (
                snapshot.recentLogs.slice(0, 8).map((entry, idx) => (
                  <div
                    key={entry.id ?? idx}
                    className="flex items-start gap-2 border-b border-white/[0.04] pb-1.5 last:border-0 last:pb-0"
                  >
                    <span className="shrink-0 text-[#71717A]">
                      {entry.timestamp?.slice(11, 23) ?? '--:--:--'}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.2 text-[10px] ${
                        entry.level === 'ERROR' || entry.level === 'FATAL'
                          ? 'bg-[#EF4444]/15 text-[#FCA5A5]'
                          : 'bg-[#10B981]/15 text-[#6EE7B7]'
                      }`}
                    >
                      {entry.level ?? 'INFO'} {entry.httpStatus ?? ''}
                    </span>
                    <span className="text-[#E2E6EE]">{entry.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
