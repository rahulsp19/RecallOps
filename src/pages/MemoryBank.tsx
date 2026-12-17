import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  History,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { IsometricLayerGraphic } from '../components/common/IsometricLayerGraphic';
import {
  LivingRunbookDrawer,
  type RunbookDoc,
} from '../components/memory-bank/LivingRunbookDrawer';
import { useDemoState } from '../context/DemoStateContext';
import {
  createDirective,
  deleteDirective,
  fetchMemoryInspector,
  reflectMemory,
} from '../services/api';
import type {
  MemoryInspectorResponse,
  MemoryObservation,
  MentalModel,
} from '../types/recallops';

export type MemoryBankTab =
  | 'observations'
  | 'facts'
  | 'authority'
  | 'directives';

interface MemoryBankProps {
  defaultTab?: MemoryBankTab;
}

const TABS: Array<{ id: MemoryBankTab; label: string }> = [
  { id: 'observations', label: 'Observations & Mental Models' },
  { id: 'facts', label: 'World Facts vs. Experiences' },
  { id: 'authority', label: 'Authoritative Knowledge Bank' },
  { id: 'directives', label: 'Hard Directives' },
];

export function MemoryBank({ defaultTab = 'observations' }: MemoryBankProps) {
  const { stage, searchQuery } = useDemoState();

  const [tabOverride, setTabOverride] = useState<{
    defaultTab: MemoryBankTab;
    tab: MemoryBankTab;
  } | null>(null);
  const activeTab =
    tabOverride?.defaultTab === defaultTab ? tabOverride.tab : defaultTab;
  const setActiveTab = (tab: MemoryBankTab) => {
    setTabOverride({ defaultTab, tab });
  };

  const [inspector, setInspector] = useState<MemoryInspectorResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reflectedModel, setReflectedModel] = useState<MentalModel | null>(
    null,
  );
  const [factFilter, setFactFilter] = useState<'all' | 'world_fact' | 'experience'>('all');
  const [selectedRunbook, setSelectedRunbook] = useState<RunbookDoc | null>(null);
  const [newDirectiveText, setNewDirectiveText] = useState('');

  const loadInspector = useCallback(async () => {
    try {
      const data = await fetchMemoryInspector(stage);
      setInspector(data);
      if (data.mentalModels[0]) {
        setReflectedModel(data.mentalModels[0]);
      }
    } catch {
      // Offline status handled cleanly
    } finally {
      setLoading(false);
    }
  }, [stage]);

  useEffect(() => {
    let active = true;
    fetchMemoryInspector(stage)
      .then((data) => {
        if (!active) return;
        setInspector(data);
        if (data.mentalModels[0]) {
          setReflectedModel(data.mentalModels[0]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [stage]);

  const handleRefreshModel = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await reflectMemory('LIVE', stage);
      setReflectedModel(res.mentalModel);
      await loadInspector();
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddDirective = async () => {
    const trimmed = newDirectiveText.trim();
    if (!trimmed) return;
    await createDirective({
      rule: trimmed,
      rationale: 'Added manually via RecallOps Hard Directives editor',
      severity: 'high',
    });
    setNewDirectiveText('');
    await loadInspector();
  };

  const handleDeleteDirective = async (id: string) => {
    await deleteDirective(id);
    await loadInspector();
  };

  const q = searchQuery.trim().toLowerCase();

  const observations: MemoryObservation[] = useMemo(() => {
    const base = inspector?.observations ?? [];
    if (!q) return base;
    return base.filter(
      (o) =>
        o.title.toLowerCase().includes(q) || o.summary.toLowerCase().includes(q),
    );
  }, [inspector, q]);

  const factsList = useMemo(() => {
    const base = inspector?.facts ?? [];
    return base.filter((f) => {
      const isExp =
        f.factType === 'verified_fix' || f.factType === 'failed_remediation';
      if (factFilter === 'experience' && !isExp) return false;
      if (factFilter === 'world_fact' && isExp) return false;
      if (!q) return true;
      return (
        f.content.toLowerCase().includes(q) ||
        f.incidentId.toLowerCase().includes(q) ||
        f.factType.toLowerCase().includes(q)
      );
    });
  }, [inspector, factFilter, q]);

  const openLivingRunbook = (title: string, version: string) => {
    const mdLines = (inspector?.livingRunbookMarkdown ?? '').split('\n');
    setSelectedRunbook({
      id: 'living-runbook',
      filename: inspector?.livingRunbookPath ?? 'docs/runbook-checkout-api.md',
      title,
      format: 'Markdown',
      service: reflectedModel?.service ?? 'checkout-api',
      version,
      updatedAt: new Date().toISOString().slice(0, 10),
      updatedBy: '@sre/postmortem-scribe',
      authorityOverride: true,
      summary:
        'Live Knowledge Bank runbook synchronized from disk and @sre/postmortem-scribe entries.',
      markdownSections: [
        {
          heading: 'Runbook Content',
          items: mdLines.filter((l) => l.trim().length > 0).slice(0, 24),
        },
      ],
      versionDiff: mdLines
        .filter((l) => l.trim().length > 0)
        .slice(0, 24)
        .map((line) => ({
          type: line.startsWith('### v') || line.startsWith('- **Outcome') ? 'add' : 'context',
          line,
        })),
    });
  };

  const kpis = inspector?.kpis;
  const currentModel = reflectedModel ?? inspector?.mentalModels[0] ?? null;
  const directives = inspector?.directives ?? [];
  const knowledgeDocs = inspector?.knowledgeBankDocs ?? [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#FAFAFA]">
            Hindsight Memory Bank &amp; Living Runbooks
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[#A1A1AA]">
            Real persistent bank{' '}
            <span className="font-mono text-[#FAFAFA]">
              {inspector?.bankId ?? 'infra-prod'}
            </span>{' '}
            · Hindsight server{' '}
            <span
              className={`font-mono ${
                inspector?.hindsightReachable
                  ? 'text-[#10B981]'
                  : 'text-[#A1A1AA]'
              }`}
            >
              {inspector?.hindsightReachable ? 'Connected' : 'SQLite Local Store'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            openLivingRunbook(
              inspector?.livingRunbookPath ?? 'checkout-api.md',
              currentModel?.version ?? 'live',
            )
          }
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border border-white/[0.1] bg-[#121318] px-3 text-[12px] font-medium text-[#FAFAFA] transition-colors hover:border-white/[0.2] hover:bg-[#1B1C24]"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[#A78BFA]" />
          <span>Open Living Runbook</span>
        </button>
      </div>

      {/* Top 4-Cell Render Metrics Grid */}
      <div className="grid grid-cols-1 divide-y divide-white/[0.08] rounded-[6px] border border-white/[0.08] bg-[#121318] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-4">
          <div className="font-mono text-[10.5px] font-medium tracking-[0.06em] text-[#71717A] uppercase">
            Retained Experiences
          </div>
          <div className="mt-2 font-mono text-[24px] font-semibold tracking-tight text-[#FAFAFA]">
            {loading ? '...' : (kpis?.retainedExperiences ?? 0)}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#71717A]">
            Persisted outcomes
          </div>
        </div>

        <div className="p-4">
          <div className="font-mono text-[10.5px] font-medium tracking-[0.06em] text-[#71717A] uppercase">
            Consolidated Observations
          </div>
          <div className="mt-2 font-mono text-[24px] font-semibold tracking-tight text-[#FAFAFA]">
            {loading ? '...' : (kpis?.consolidatedObservations ?? 0)}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#71717A]">
            avg {kpis?.avgProofCount ?? 0} proofs
          </div>
        </div>

        <div className="p-4">
          <div className="font-mono text-[10.5px] font-medium tracking-[0.06em] text-[#71717A] uppercase">
            Mitigated Incidents
          </div>
          <div className="mt-2 font-mono text-[24px] font-semibold tracking-tight text-[#FAFAFA]">
            {loading ? '...' : (kpis?.preventedBadFixes ?? 0)}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#10B981]">
            Directives enforced
          </div>
        </div>

        <div className="p-4">
          <div className="font-mono text-[10.5px] font-medium tracking-[0.06em] text-[#71717A] uppercase">
            Observed Avg MTTR
          </div>
          <div className="mt-2 font-mono text-[24px] font-semibold tracking-tight text-[#10B981]">
            {kpis?.mttdAfter ?? '—'}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#71717A]">
            Measured across resolved incidents
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-white/[0.08]">
        <div className="flex flex-wrap items-center gap-6">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative cursor-pointer pb-2.5 text-[12.5px] font-medium transition-colors ${
                  active ? 'text-[#FAFAFA]' : 'text-[#71717A] hover:text-[#FAFAFA]'
                }`}
              >
                {t.label}
                {active && (
                  <motion.span
                    layoutId="memory-bank-tab-indicator"
                    className="absolute right-0 bottom-0 left-0 h-[2px] rounded-t bg-[#7C3AED]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Observations & Mental Models */}
      {activeTab === 'observations' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#A1A1AA]">
                Consolidated Observations ({observations.length})
              </span>
            </div>

            {observations.length === 0 ? (
              <div className="rounded-[6px] border border-dashed border-white/[0.1] bg-[#121318] p-6 text-center text-[12.5px] text-[#71717A]">
                {stage === 'OFF'
                  ? 'Memory is OFF. Switch to Learning or Immunity Active.'
                  : 'No consolidated observations yet. Approve a patch to retain verified experiences and synthesize observations.'}
              </div>
            ) : (
              observations.map((obs) => (
                <div
                  key={obs.id}
                  className="rounded-[6px] border border-white/[0.08] bg-[#121318] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[13.5px] font-semibold text-[#FAFAFA]">
                      {obs.title}
                    </div>
                    <span className="shrink-0 rounded border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10.5px] text-[#10B981]">
                      {obs.patternCount} proofs
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#A1A1AA]">
                    {obs.summary}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Synthesized Mental Model Card */}
          <div className="rounded-[6px] border border-white/[0.08] bg-[#121318] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#A78BFA]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Synthesized Mental Model</span>
                </div>
                <h3 className="mt-1 text-[14px] font-semibold text-[#FAFAFA]">
                  {currentModel?.title ?? 'No mental model synthesized yet'}
                </h3>
              </div>

              <button
                type="button"
                disabled={refreshing || stage === 'OFF'}
                onClick={handleRefreshModel}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] border border-white/[0.1] bg-[#0A0A0D] px-2.5 text-[11.5px] font-medium text-[#FAFAFA] hover:bg-[#1B1C24] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Reflect Now</span>
              </button>
            </div>

            {currentModel ? (
              <div className="mt-3 space-y-3">
                <p className="text-[12.5px] leading-relaxed text-[#A1A1AA]">
                  {currentModel.summary}
                </p>
                {currentModel.sections.map((sec) => (
                  <div
                    key={sec.heading}
                    className="rounded-[4px] border border-white/[0.08] bg-[#0A0A0D] p-3"
                  >
                    <div className="font-mono text-[11px] font-semibold text-[#FAFAFA]">
                      {sec.heading}
                    </div>
                    <ul className="mt-1.5 space-y-1 text-[12px] text-[#A1A1AA]">
                      {sec.bullets.map((b, i) => (
                        <li key={i}>• {b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 flex justify-center py-6">
                <IsometricLayerGraphic />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: World Facts vs. Experiences */}
      {activeTab === 'facts' && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Retained Entries' },
                { id: 'world_fact', label: 'World Facts' },
                { id: 'experience', label: 'Experiences (Outcomes)' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFactFilter(btn.id)}
                className={`cursor-pointer rounded-[6px] border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  factFilter === btn.id
                    ? 'border-[#7C3AED]/50 bg-[#7C3AED]/15 text-[#FAFAFA]'
                    : 'border-white/[0.08] bg-[#121318] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {factsList.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-white/[0.1] bg-[#121318] p-8 text-center text-[12.5px] text-[#71717A]">
              No retained facts or experiences yet. Resolve an incident in War Room or heal a connected site to write real outcomes here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {factsList.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[6px] border border-white/[0.08] bg-[#121318] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11.5px] font-semibold text-[#A78BFA]">
                        {item.incidentId}
                      </span>
                      <span className="rounded border border-white/[0.08] bg-[#0A0A0D] px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
                        {item.factType}
                      </span>
                    </div>
                    {item.outcome && (
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-medium ${
                          item.outcome === 'FAILED'
                            ? 'bg-[#EF4444]/15 text-[#FCA5A5]'
                            : 'bg-[#10B981]/15 text-[#10B981]'
                        }`}
                      >
                        {item.outcome}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-[12.5px] text-[#E2E6EE]">{item.content}</p>
                  <div className="mt-1.5 font-mono text-[11px] text-[#71717A]">
                    Retained at {item.retainedAt} · Confidence {Math.round(item.confidence * 100)}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Authoritative Knowledge Bank */}
      {activeTab === 'authority' && (
        <div className="space-y-3">
          {knowledgeDocs.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-white/[0.1] bg-[#121318] p-8 text-center text-[12.5px] text-[#71717A]">
              No markdown runbook files detected under <span className="font-mono">/docs</span> or <span className="font-mono">/demo-infra/runbooks</span>.
            </div>
          ) : (
            knowledgeDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-white/[0.08] bg-[#121318] p-4"
              >
                <div className="flex items-start gap-3">
                  <FileText className="mt-0.5 h-5 w-5 text-[#A78BFA]" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[13px] font-semibold text-[#FAFAFA]">
                        {doc.title}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 text-[10.5px] font-medium text-[#10B981]">
                        <ShieldCheck className="h-3 w-3" />
                        Authority Override
                      </span>
                    </div>
                    <div className="mt-1 text-[12px] text-[#A1A1AA]">
                      {doc.summary} (<span className="font-mono">{doc.filePath}</span>)
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openLivingRunbook(doc.title, doc.version)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] border border-white/[0.1] bg-[#0A0A0D] px-3 py-1.5 text-[12px] font-medium text-[#FAFAFA] hover:bg-[#1B1C24]"
                >
                  <History className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>Inspect Runbook</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Hard Directives (Persisted in SQLite) */}
      {activeTab === 'directives' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newDirectiveText}
              onChange={(e) => setNewDirectiveText(e.target.value)}
              placeholder="Add an enforceable hard directive (saved to SQLite)..."
              className="min-w-[260px] flex-1 rounded-[4px] border border-white/[0.1] bg-[#08090C] px-3 py-2 text-[12.5px] text-[#FAFAFA] outline-none focus:border-[#7C3AED]"
            />
            <button
              type="button"
              onClick={handleAddDirective}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[#7C3AED] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#8B5CF6]"
            >
              <Plus className="h-4 w-4" />
              <span>Save Directive</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {directives.map((d) => (
              <div
                key={d.id}
                className="flex items-start justify-between gap-3 rounded-[6px] border border-white/[0.08] bg-[#121318] p-4"
              >
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-[#FAFAFA]">
                        {d.rule}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded border border-[#10B981]/30 bg-[#10B981]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#10B981]">
                        <CheckCircle2 className="h-3 w-3" />
                        {d.enforcement}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[#A1A1AA]">{d.rationale}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteDirective(d.id)}
                  title="Remove directive"
                  className="cursor-pointer rounded p-1.5 text-[#71717A] hover:bg-[#1B1C24] hover:text-[#FCA5A5]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <LivingRunbookDrawer
        runbook={selectedRunbook}
        onClose={() => setSelectedRunbook(null)}
      />
    </div>
  );
}
