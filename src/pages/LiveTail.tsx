import { Fragment, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Command,
  Copy,
  Pause,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import { RecallDrawer } from '../components/live-tail/RecallDrawer';
import { useDemoState } from '../context/DemoStateContext';
import { fetchLiveTailLogs } from '../services/api';
import type { LogEntry, LogLevel } from '../types/recallops';

type TimeRange = '15m' | '24h' | '30d';

const TIME_RANGES: Array<{ id: TimeRange; label: string }> = [
  { id: '15m', label: 'Last 15m' },
  { id: '24h', label: 'Last 24h' },
  { id: '30d', label: 'Last 30 days' },
];

const QUERY_PRESETS = [
  { id: 'all', label: 'All Logs', query: '' },
  { id: '504', label: '504 Errors', query: 'service:checkout-api level:error' },
  { id: 'redis', label: 'Redis Pool', query: 'redis' },
  { id: 'k8s', label: 'K8s Events', query: 'hpa' },
];

const LEVEL_DOT: Record<LogLevel, string> = {
  INFO: '#10B981',
  WARN: '#F59E0B',
  ERROR: '#EF4444',
  FATAL: '#EF4444',
};

function normalizeDisplayTime(ts: string): string {
  if (ts.includes('T') && ts.endsWith('Z')) {
    return ts.replace('T', ' ').replace('Z', ' UTC');
  }
  return ts;
}

function matchesLogQuery(entry: LogEntry, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((tok) => {
    if (tok.startsWith('service:')) {
      return entry.service.toLowerCase().includes(tok.slice('service:'.length));
    }
    if (tok.startsWith('level:')) {
      const val = tok.slice('level:'.length);
      if (val === 'error') {
        return entry.level === 'ERROR' || entry.level === 'FATAL';
      }
      return entry.level.toLowerCase() === val;
    }
    if (tok.startsWith('status:')) {
      return String(entry.httpStatus ?? '').includes(tok.slice('status:'.length));
    }
    if (tok.startsWith('trace:')) {
      return entry.traceId.toLowerCase().includes(tok.slice('trace:'.length));
    }
    if (tok.startsWith('pod:')) {
      return entry.pod.toLowerCase().includes(tok.slice('pod:'.length));
    }
    return (
      entry.message.toLowerCase().includes(tok) ||
      entry.service.toLowerCase().includes(tok) ||
      entry.pod.toLowerCase().includes(tok) ||
      entry.traceId.toLowerCase().includes(tok) ||
      entry.level.toLowerCase().includes(tok) ||
      (entry.errorSignature?.toLowerCase().includes(tok) ?? false) ||
      String(entry.httpStatus ?? '').includes(tok)
    );
  });
}

function renderHighlightedMessage(message: string) {
  const highlightTokens = [
    '504 Gateway Timeout',
    'RedisConnectionPoolError',
    'max_connections=50',
    'POST /v2/checkout/confirm',
    'redis-cart:6379',
    'Alertmanager SEV-1',
    'deploy-441',
  ];
  for (const token of highlightTokens) {
    const idx = message.indexOf(token);
    if (idx !== -1) {
      const before = message.slice(0, idx);
      const after = message.slice(idx + token.length);
      const colorClass =
        token.includes('504') || token.includes('Error') || token.includes('SEV-1')
          ? 'text-[#FCA5A5]'
          : 'text-[#6EE7B7]';
      return (
        <>
          <span>{before}</span>
          <span className={colorClass}>{token}</span>
          <span>{after}</span>
        </>
      );
    }
  }
  return <span>{message}</span>;
}

interface HistogramBucket {
  id: number;
  label: string;
  normal: number;
  errors: number;
}

function buildHistogramFromLogs(entries: LogEntry[], range: TimeRange): HistogramBucket[] {
  const bucketCount = 24;
  const buckets: HistogramBucket[] = Array.from({ length: bucketCount }, (_, idx) => {
    const offset = bucketCount - 1 - idx;
    const label =
      range === '15m'
        ? `-${Math.round(offset * 0.5)}m`
        : range === '24h'
          ? `-${offset}h`
          : `-${offset}d`;
    return { id: idx, label, normal: 0, errors: 0 };
  });

  if (entries.length === 0) return buckets;

  entries.slice(0, 96).forEach((entry, idx) => {
    const bIdx = bucketCount - 1 - (idx % bucketCount);
    const isErr = entry.level === 'ERROR' || entry.level === 'FATAL';
    if (isErr) buckets[bIdx].errors += 14;
    else buckets[bIdx].normal += 14;
  });

  return buckets.map((b) => ({
    ...b,
    normal: Math.min(95, b.normal),
    errors: Math.min(95, b.errors),
  }));
}

export function LiveTail() {
  const { sub } = useParams();
  const { simulatedIncident, searchQuery, setCommandPaletteOpen } = useDemoState();

  const initialQuery =
    sub === 'errors'
      ? 'service:checkout-api level:error'
      : sub === 'webhooks'
        ? 'Alertmanager'
        : '';

  const [queryOverride, setQueryOverride] = useState<{
    subKey: string;
    value: string;
  } | null>(null);
  const subKey = sub ?? 'root';
  const query =
    queryOverride?.subKey === subKey ? queryOverride.value : initialQuery;

  const setQuery = (value: string) => {
    setQueryOverride({ subKey, value });
  };

  const [timeRange, setTimeRange] = useState<TimeRange>('15m');
  const [rangeMenuOpen, setRangeMenuOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(true);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [drawerLog, setDrawerLog] = useState<LogEntry | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hoveredBar, setHoveredBar] = useState<HistogramBucket | null>(null);

  useEffect(() => {
    let active = true;
    const loadLogs = () => {
      fetchLiveTailLogs({ limit: 120 })
        .then((list) => {
          if (active) setLogs(list);
        })
        .catch(() => {
          // Backend unreachable handled by API indicator
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadLogs();
    if (!isStreaming) return () => { active = false; };
    const timer = window.setInterval(loadLogs, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isStreaming, simulatedIncident.triggeredAt]);

  const combinedQuery = `${query} ${searchQuery}`.trim();

  const filteredLogs = useMemo(
    () => logs.filter((entry) => matchesLogQuery(entry, combinedQuery)),
    [logs, combinedQuery],
  );

  const histogram = useMemo(
    () => buildHistogramFromLogs(filteredLogs, timeRange),
    [filteredLogs, timeRange],
  );

  const handleCopyJson = (entry: LogEntry) => {
    const payload = JSON.stringify(
      {
        timestamp: normalizeDisplayTime(entry.timestamp),
        service: entry.service,
        pod: entry.pod,
        level: entry.level,
        http_status: entry.httpStatus ?? null,
        trace_id: entry.traceId,
        deploy_sha: entry.deploySha,
        error_signature: entry.errorSignature ?? null,
        message: entry.message,
      },
      null,
      2,
    );
    void navigator.clipboard?.writeText(payload);
    setCopiedId(entry.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="flex min-h-[calc(100vh-50px)] flex-col bg-[#0A0A0D]">
      {/* Page 6 Better Stack Top Query Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0A0A0D] px-3 py-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {/* Quick Presets Pills */}
          <div className="flex items-center gap-1">
            {QUERY_PRESETS.map((preset) => {
              const active = query.trim() === preset.query;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setQuery(preset.query)}
                  className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-[5px] border px-2 text-[11.5px] font-medium transition-colors ${
                    active
                      ? 'border-[rgba(139,92,246,0.45)] bg-[#1B1C24] text-[#FAFAFA]'
                      : 'border-white/[0.08] bg-[#1B1C24] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* Source Chip matching Better Stack Page 6 */}
          <div className="hidden items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-[#1B1C24] px-2.5 py-1 text-[12px] text-[#FAFAFA] sm:inline-flex">
            <img
              src="/logos/kubernetes.svg"
              alt="Kubernetes"
              className="h-3.5 w-3.5 shrink-0"
            />
            <span className="font-mono text-[11.5px]">
              checkout-api · Production
            </span>
          </div>

          {/* Inline Monospace Search Input */}
          <div className="relative flex min-w-[190px] flex-1 items-center">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="service:checkout-api level:error"
              aria-label="Filter live tail logs"
              className="h-7 w-full rounded-[5px] border border-white/[0.08] bg-[#0A0A0D] px-2.5 font-mono text-[12px] text-[#FAFAFA] placeholder-[#A1A1AA] focus:border-[rgba(139,92,246,0.5)] focus:outline-none"
            />
          </div>
        </div>

        {/* Right Controls: Time Range + Streaming Toggle + ⌘K */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setRangeMenuOpen((p) => !p)}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[5px] border border-white/[0.08] bg-[#1B1C24] px-2.5 text-[11.5px] font-medium text-[#E5E7EB] hover:border-white/[0.14]"
            >
              <span>
                {TIME_RANGES.find((r) => r.id === timeRange)?.label}
              </span>
              <ChevronDown className="h-3 w-3 text-[#A1A1AA]" />
            </button>
            {rangeMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setRangeMenuOpen(false)}
                />
                <div className="absolute right-0 z-40 mt-1 w-36 rounded-[4px] border border-white/[0.09] bg-[#121318] p-1 shadow-xl">
                  {TIME_RANGES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setTimeRange(r.id);
                        setRangeMenuOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-left text-[12px] ${
                        timeRange === r.id
                          ? 'bg-[#1B1C24] text-[#FAFAFA]'
                          : 'text-[#A1A1AA] hover:bg-[#1B1C24] hover:text-[#FAFAFA]'
                      }`}
                    >
                      <span>{r.label}</span>
                      {timeRange === r.id && (
                        <Check className="h-3 w-3 text-[#A78BFA]" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsStreaming((prev) => !prev)}
            title={isStreaming ? 'Pause live stream' : 'Resume live stream'}
            className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[5px] border px-2.5 text-[11.5px] font-medium transition-colors ${
              isStreaming
                ? 'border-[#10B981]/35 bg-[#10B981]/12 text-[#6EE7B7]'
                : 'border-white/[0.08] bg-[#1B1C24] text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            {isStreaming ? (
              <>
                <Clock className="h-3 w-3" />
                <Pause className="h-3 w-3" />
                <span>Live</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                <span>Paused</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            title="Command Palette (⌘K)"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[5px] border border-white/[0.08] bg-[#1B1C24] text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <Command className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Page 6 Faint-Gridline Histogram */}
      <div className="relative border-b border-white/[0.08] bg-[#0A0A0D] px-4 pt-3 pb-2">
        <div className="mb-1 flex items-center justify-between font-mono text-[10.5px] text-[#A1A1AA]">
          <span>
            {hoveredBar
              ? `${hoveredBar.label} · ${hoveredBar.normal + hoveredBar.errors} events (${hoveredBar.errors} errors)`
              : `${filteredLogs.length} matching rows · ${isStreaming ? 'Streaming 2.5s' : 'Paused'}`}
          </span>
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
              Traffic
            </span>
            <span className="inline-flex items-center gap-1 text-[#FCA5A5]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
              504 Errors
            </span>
          </span>
        </div>

        <div className="relative flex h-[76px] items-end gap-[4px] pl-6">
          {/* Y-axis ticks & faint horizontal lines matching Page 6 */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pl-0 font-mono text-[9.5px] text-[#A1A1AA]">
            {[20, 15, 10, 5, 0].map((tick) => (
              <div key={tick} className="flex items-center gap-2">
                <span className="w-4 text-right leading-none">{tick}</span>
                <div className="flex-1 border-b border-dashed border-white/[0.07]" />
              </div>
            ))}
          </div>

          {histogram.map((bucket) => (
            <div
              key={bucket.id}
              onMouseEnter={() => setHoveredBar(bucket)}
              onMouseLeave={() => setHoveredBar(null)}
              className="relative z-10 flex h-full flex-1 flex-col justify-end gap-[1px]"
            >
              {bucket.errors > 0 && (
                <div
                  className="w-full rounded-t-[2px] bg-[#EF4444]/85 transition-opacity hover:opacity-100"
                  style={{ height: `${Math.max(4, bucket.errors)}%` }}
                />
              )}
              <div
                className={`w-full bg-[#8B5CF6]/70 transition-opacity hover:bg-[#A78BFA] ${
                  bucket.errors === 0 ? 'rounded-t-[2px]' : ''
                }`}
                style={{ height: `${Math.max(5, bucket.normal)}%` }}
              />
            </div>
          ))}
        </div>

        <div className="mt-1 flex justify-between pl-6 font-mono text-[9.5px] text-[#A1A1AA]">
          <span>-15m</span>
          <span>-12m</span>
          <span>-9m</span>
          <span>-6m</span>
          <span>-3m</span>
          <span>Now</span>
        </div>
      </div>

      {/* Page 6 Edge-to-Edge Monospace Log Table */}
      <div className="flex-1 overflow-x-auto bg-[#0A0A0D]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11.5px] font-medium text-[#A1A1AA]">
              <th className="w-6 py-2 pl-3 pr-1" aria-label="Expand" />
              <th className="w-[195px] px-2.5 py-2">Time</th>
              <th className="w-[140px] px-2.5 py-2">Source</th>
              <th className="w-[88px] px-2.5 py-2">Level</th>
              <th className="px-2.5 py-2">Message</th>
              <th className="w-[125px] py-2 pl-2.5 pr-4 text-right">
                Trace ID
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.045] font-mono text-[12px]">
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center font-sans text-[12.5px] text-[#A1A1AA]"
                >
                  Connecting to checkout-api log stream...
                </td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center font-sans text-[12.5px] text-[#A1A1AA]"
                >
                  <Search className="mx-auto mb-2 h-4 w-4 text-[#A1A1AA]" />
                  No logs match{' '}
                  <span className="font-mono text-[#FAFAFA]">
                    {combinedQuery}
                  </span>
                  .
                </td>
              </tr>
            ) : (
              <AnimatePresence initial={false}>
                {filteredLogs.map((entry) => {
                  const isExpanded = expandedRowId === entry.id;
                  const isErrorRow =
                    entry.level === 'ERROR' || entry.level === 'FATAL';

                  return (
                    <Fragment key={entry.id}>
                      <motion.tr
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        onClick={() =>
                          setExpandedRowId((prev) =>
                            prev === entry.id ? null : entry.id,
                          )
                        }
                        className={`group cursor-pointer transition-colors duration-100 ${
                          isErrorRow
                            ? 'bg-[#EF4444]/[0.035] hover:bg-[#222535]'
                            : 'hover:bg-[#121318]'
                        }`}
                      >
                        <td className="py-2 pl-3 pr-1 text-[#A1A1AA]">
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5 text-[#A78BFA]" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                          )}
                        </td>

                        <td className="px-2.5 py-2 whitespace-nowrap text-[#A1A1AA]">
                          {normalizeDisplayTime(entry.timestamp)}
                        </td>

                        <td className="px-2.5 py-2 whitespace-nowrap text-[#A1A1AA]">
                          <span className="mr-1.5 text-[#7C3AED]">\</span>
                          <span className="text-[#A1A1AA]">{entry.service}</span>
                        </td>

                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#C8CFDF]">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: LEVEL_DOT[entry.level] }}
                            />
                            {entry.level}
                          </span>
                        </td>

                        <td className="max-w-0 px-2.5 py-2">
                          <div className="flex items-center justify-between gap-3">
                            <span className="truncate text-[#C8CFDF]">
                              {renderHighlightedMessage(entry.message)}
                            </span>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDrawerLog(entry);
                              }}
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[5px] border border-[rgba(139,92,246,0.45)] bg-[#1B1C24] px-2 py-0.5 font-sans text-[11px] font-medium text-[#FAFAFA] opacity-0 transition-opacity duration-120 group-hover:opacity-100 focus:opacity-100 hover:bg-[#32364A]"
                            >
                              <Sparkles className="h-3 w-3 text-[#A78BFA]" />
                              <span>Recall with AI</span>
                            </button>
                          </div>
                        </td>

                        <td className="py-2 pl-2.5 pr-4 text-right whitespace-nowrap text-[#A1A1AA]">
                          {entry.traceId}
                        </td>
                      </motion.tr>

                      {isExpanded && (
                        <tr className="bg-[#08090C]">
                          <td colSpan={6} className="px-4 py-3">
                            <div className="rounded-[4px] border border-white/[0.08] bg-[#0A0A0D] p-3">
                              <div className="mb-2 flex items-center justify-between">
                                <span className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#A1A1AA]">
                                  Structured JSON Payload
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDrawerLog(entry);
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-[5px] border border-[rgba(139,92,246,0.45)] bg-[#7C3AED]/15 px-2 py-0.5 font-sans text-[11px] font-medium text-[#FAFAFA] hover:bg-[#7C3AED]/25"
                                  >
                                    <Sparkles className="h-3 w-3 text-[#A78BFA]" />
                                    <span>Recall with AI</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopyJson(entry);
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-[5px] border border-white/[0.08] bg-[#1B1C24] px-2 py-0.5 font-sans text-[11px] text-[#E5E7EB] hover:bg-[#32364A]"
                                  >
                                    {copiedId === entry.id ? (
                                      <>
                                        <Check className="h-3 w-3 text-[#10B981]" />
                                        <span className="text-[#10B981]">
                                          Copied
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3" />
                                        <span>Copy JSON</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                              <pre className="overflow-x-auto font-mono text-[11.5px] leading-5 text-[#E2E6EE]">
                                {JSON.stringify(
                                  {
                                    timestamp: normalizeDisplayTime(entry.timestamp),
                                    service: entry.service,
                                    environment: 'Production',
                                    cluster: 'k8s-prod-us-east',
                                    pod: entry.pod,
                                    level: entry.level,
                                    http_status: entry.httpStatus ?? null,
                                    trace_id: entry.traceId,
                                    deploy_sha: entry.deploySha,
                                    error_signature: entry.errorSignature ?? null,
                                    message: entry.message,
                                  },
                                  null,
                                  2,
                                )}
                              </pre>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </AnimatePresence>
            )}
          </tbody>
        </table>

        {/* Better Stack Page 6 Footer */}
        <div className="border-t border-white/[0.05] py-3 text-center font-sans text-[11.5px] text-[#A1A1AA]">
          {isStreaming ? 'Waiting for new rows...' : 'Stream paused'}
        </div>
      </div>

      <RecallDrawer log={drawerLog} onClose={() => setDrawerLog(null)} />
    </div>
  );
}

export default LiveTail;
