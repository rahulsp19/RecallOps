import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDemoState } from '../context/DemoStateContext';
import { fetchIncidents } from '../services/api';
import type { Incident } from '../types/recallops';

type IncidentFilter = 'all' | 'ongoing' | 'immune' | 'guards';

export function Incidents() {
  const { sub } = useParams();
  const navigate = useNavigate();
  const { searchQuery, simulateSev1 } = useDemoState();

  const defaultFilter: IncidentFilter =
    sub === 'guards' ? 'guards' : 'all';

  const [filterOverride, setFilterOverride] = useState<{
    subKey: string;
    filter: IncidentFilter;
  } | null>(null);

  const subKey = sub ?? 'root';
  const filter =
    filterOverride?.subKey === subKey ? filterOverride.filter : defaultFilter;
  const setFilter = (f: IncidentFilter) =>
    setFilterOverride({ subKey, filter: f });

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchIncidents()
      .then((list) => {
        if (!active) return;
        setIncidents(list);
        if (list.length > 0) setExpandedId((prev) => prev ?? list[0].id);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allIncidents = incidents;

  const q = searchQuery.trim().toLowerCase();

  const filtered = useMemo(() => {
    return allIncidents.filter((inc) => {
      if (filter === 'ongoing' && inc.status === 'resolved') return false;
      if (filter === 'immune' && !inc.tags.includes('immunity')) return false;
      if (
        filter === 'guards' &&
        !inc.attemptedFixes.some((a) => a.outcome === 'FAILED')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        inc.id.toLowerCase().includes(q) ||
        inc.title.toLowerCase().includes(q) ||
        inc.errorSignature.toLowerCase().includes(q) ||
        inc.rootCause.toLowerCase().includes(q)
      );
    });
  }, [allIncidents, filter, q]);

  return (
    <div className="space-y-5">
      {/* Better Stack Incidents Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#F3F5F8]">
            Incidents
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[#9CA3B8]">
            Full incident &amp; post-mortem ledger for{' '}
            <span className="font-mono text-[#F3F5F8]">checkout-api</span>{' '}
            (LogHub + Kubernetes Failure Stories dataset).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            simulateSev1();
            navigate('/war-room');
          }}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#5E6CE0] px-3 text-[12px] font-medium text-[#F3F5F8] transition-colors hover:bg-[#6D7BEE]"
        >
          <Zap className="h-3.5 w-3.5" />
          <span>Trigger SEV-1 Alert</span>
        </button>
      </div>

      {/* Better Stack Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.065]">
        <div className="flex items-center gap-6">
          {(
            [
              { id: 'all', label: `All (${allIncidents.length})` },
              { id: 'ongoing', label: 'Ongoing' },
              { id: 'immune', label: 'Auto-Immune' },
              { id: 'guards', label: 'Failed Rollbacks (Blocked)' },
            ] as const
          ).map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`relative cursor-pointer pb-2.5 text-[12.5px] font-medium transition-colors ${
                  active
                    ? 'text-[#F3F5F8]'
                    : 'text-[#7C849B] hover:text-[#F3F5F8]'
                }`}
              >
                {t.label}
                {active && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-t bg-[#5E6CE0]" />
                )}
              </button>
            );
          })}
        </div>

        <span className="pb-2 font-mono text-[11px] text-[#7C849B]">
          {filtered.length} incidents shown
        </span>
      </div>

      {/* Better Stack Incidents Table Card */}
      <div className="overflow-hidden rounded-[10px] border border-white/[0.065] bg-[#202230]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.065] bg-[#1B1D29] text-[11px] font-medium text-[#7C849B]">
                <th className="w-8 py-2.5 pl-3" aria-label="Expand" />
                <th className="w-[100px] px-3 py-2.5">Incident</th>
                <th className="px-3 py-2.5">Summary &amp; Signature</th>
                <th className="w-[140px] px-3 py-2.5">Service</th>
                <th className="w-[150px] px-3 py-2.5">Outcome</th>
                <th className="w-[90px] px-3 py-2.5 text-right">MTTR</th>
                <th className="w-[130px] py-2.5 pr-4 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-[12.5px]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#7C849B]">
                    Loading checkout-api incidents...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#7C849B]">
                    No incidents match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((inc) => {
                  const isOpen = expandedId === inc.id;
                  const isOngoing = inc.status === 'investigating';
                  const isImmune = inc.tags.includes('immunity');
                  const hasFailed = inc.attemptedFixes.some(
                    (f) => f.outcome === 'FAILED',
                  );

                  return (
                    <Fragment key={inc.id}>
                      <tr
                        onClick={() =>
                          setExpandedId((prev) => (prev === inc.id ? null : inc.id))
                        }
                        className="cursor-pointer transition-colors hover:bg-[#252838]"
                      >
                        <td className="py-3 pl-3 text-[#7C849B]">
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 text-[#818CF8]" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{
                                backgroundColor: isOngoing
                                  ? '#EF4444'
                                  : isImmune
                                    ? '#10B981'
                                    : '#8A94A6',
                              }}
                            />
                            <span className="font-mono text-[12px] font-semibold text-[#F3F5F8]">
                              {inc.id}
                            </span>
                          </div>
                        </td>

                        <td className="max-w-0 px-3 py-3">
                          <div className="truncate font-medium text-[#F3F5F8]">
                            {inc.title}
                          </div>
                          <div className="mt-0.5 truncate font-mono text-[11px] text-[#7C849B]">
                            {inc.errorSignature}
                          </div>
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#9CA3B8]">
                            <img
                              src="/logos/kubernetes.svg"
                              alt="Kubernetes"
                              className="h-3.5 w-3.5"
                            />
                            {inc.service}
                          </span>
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {isOngoing ? (
                              <span className="rounded border border-[#EF4444]/35 bg-[#EF4444]/15 px-2 py-0.5 font-mono text-[10px] font-medium text-[#EF4444]">
                                SEV-1 LIVE
                              </span>
                            ) : isImmune ? (
                              <span className="inline-flex items-center gap-1 rounded border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#10B981]">
                                <ShieldCheck className="h-3 w-3" />
                                Immune
                              </span>
                            ) : (
                              <span className="rounded border border-white/[0.08] bg-[#181A24] px-2 py-0.5 font-mono text-[10px] text-[#9CA3B8]">
                                Resolved
                              </span>
                            )}
                            {hasFailed && (
                              <span className="rounded border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-1.5 py-0.5 font-mono text-[9.5px] text-[#F59E0B]">
                                Guard
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-3 text-right font-mono text-[12px] text-[#F3F5F8]">
                          {inc.mttrMinutes === 0 ? '42s' : `${inc.mttrMinutes}m`}
                        </td>

                        <td className="py-3 pr-4 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate('/war-room');
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[5px] border border-white/[0.08] bg-[#282B3B] px-2.5 py-1 text-[11px] font-medium text-[#E5E7EB] hover:bg-[#32364A]"
                          >
                            <span>War Room</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-[#151722]">
                          <td colSpan={7} className="px-6 py-4">
                            <div className="grid gap-4 md:grid-cols-2">
                              <div className="space-y-1.5">
                                <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#7C849B]">
                                  Root Cause &amp; Resolver
                                </div>
                                <p className="text-[12.5px] leading-relaxed text-[#E2E6EE]">
                                  {inc.rootCause}
                                </p>
                                <div className="font-mono text-[11px] text-[#9CA3B8]">
                                  Resolver: {inc.resolver} · Deploy:{' '}
                                  {inc.deployRef ?? inc.deploySha}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#7C849B]">
                                  Attempted Fixes &amp; Hindsight Outcomes
                                </div>
                                {inc.attemptedFixes.length === 0 ? (
                                  <div className="text-[12px] text-[#9CA3B8]">
                                    Active incident — triage in #sev1-war-room.
                                  </div>
                                ) : (
                                  inc.attemptedFixes.map((fix) => (
                                    <div
                                      key={fix.id}
                                      className={`rounded-[8px] border p-2.5 text-[12px] ${
                                        fix.outcome === 'FAILED'
                                          ? 'border-[#EF4444]/30 bg-[#EF4444]/[0.07]'
                                          : 'border-[#10B981]/30 bg-[#10B981]/[0.07]'
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 font-medium text-[#F3F5F8]">
                                        {fix.outcome === 'FAILED' ? (
                                          <Ban className="h-3.5 w-3.5 text-[#EF4444]" />
                                        ) : (
                                          <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                                        )}
                                        <span>{fix.action}</span>
                                      </div>
                                      <p className="mt-1 text-[11.5px] text-[#9CA3B8]">
                                        {fix.impactSummary}
                                      </p>
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Incidents;
