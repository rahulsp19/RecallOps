import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Filter, Info, PanelRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RenderChart } from '../components/common/RenderChart';
import { CenterTriageColumn } from '../components/war-room/CenterTriageColumn';
import { HindsightInspectorColumn } from '../components/war-room/HindsightInspectorColumn';
import { IncidentQueueColumn } from '../components/war-room/IncidentQueueColumn';
import { useDemoState } from '../context/DemoStateContext';
import {
  approvePatch,
  fetchIncidentTriage,
  fetchIncidents,
  reflectMemory,
} from '../services/api';
import type { Incident, StageTriageBundle } from '../types/recallops';

export function WarRoom() {
  const { stage, mitigateSev1, incrementRetainedCount } = useDemoState();

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bundle, setBundle] = useState<StageTriageBundle | null>(null);
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [loadingTriage, setLoadingTriage] = useState(false);
  const [approving, setApproving] = useState(false);
  const [showBanner, setShowBanner] = useState(true);
  const [showTimeline, setShowTimeline] = useState(true);

  const loadIncidents = useCallback(async () => {
    try {
      const list = await fetchIncidents();
      setIncidents(list);
      setSelectedId((prev) => {
        if (prev && list.some((i) => i.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch {
      // Handled by API offline indicator
    } finally {
      setLoadingQueue(false);
    }
  }, []);

  useEffect(() => {
    void loadIncidents();
    const timer = window.setInterval(() => {
      void loadIncidents();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [loadIncidents]);

  useEffect(() => {
    if (!selectedId) {
      setBundle(null);
      return;
    }
    let active = true;
    setLoadingTriage(true);
    fetchIncidentTriage(selectedId, stage)
      .then((res) => {
        if (active) setBundle(res);
      })
      .catch(() => {
        if (active) setBundle(null);
      })
      .finally(() => {
        if (active) setLoadingTriage(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, stage]);

  const handleApprovePatch = async () => {
    const activePatch = bundle?.patch;
    if (!activePatch || approving) return;
    setApproving(true);
    try {
      const [patchRes] = await Promise.all([
        approvePatch(activePatch.id, '@sre/oncall-lead', activePatch.incidentId),
        reflectMemory(activePatch.incidentId, stage),
      ]);
      mitigateSev1();
      incrementRetainedCount();
      await loadIncidents();
      setBundle((prev) =>
        prev
          ? {
              ...prev,
              incident: { ...prev.incident, status: 'mitigated' },
              patch: patchRes.patch,
            }
          : prev,
      );
    } finally {
      setApproving(false);
    }
  };

  const activeCount = incidents.filter(
    (i) => i.status === 'open' || i.status === 'investigating',
  ).length;
  const mitigatedCount = incidents.filter(
    (i) => i.status === 'mitigated' || i.status === 'resolved',
  ).length;
  const resolvedWithMttr = incidents.filter((i) => i.mttrMinutes > 0);
  const avgMttrText =
    bundle?.estimatedMttr ??
    (resolvedWithMttr.length > 0
      ? `${(
          resolvedWithMttr.reduce((acc, i) => acc + i.mttrMinutes, 0) /
          resolvedWithMttr.length
        ).toFixed(1)}m`
      : '—');
  const confidencePct = bundle?.confidence ?? (stage === 'OFF' ? 0 : 95);

  return (
    <div className="space-y-4">
      {/* 1. Render Purple Callout Ribbon (#2A0052) */}
      <AnimatePresence initial={false}>
        {showBanner && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
            className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-[#5B21B6] bg-[#2A0052] px-4 py-2.5 text-[12.5px] text-[#FAFAFA]"
          >
            <div className="flex items-center gap-2.5">
              <Info className="h-4 w-4 shrink-0 text-[#E9D5FF]" />
              <span>
                Hindsight long-term memory is active. Verified fixes build autonomous zero-click immunity.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/memory-bank"
                className="font-medium text-[#FAFAFA] underline underline-offset-4 hover:text-[#E9D5FF]"
              >
                Visit Memory Bank
              </Link>
              <button
                type="button"
                aria-label="Dismiss banner"
                onClick={() => setShowBanner(false)}
                className="cursor-pointer text-[#D8B4FE] transition-colors hover:text-[#FAFAFA]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Render Sub-Toolbar Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-[2px] border border-[#2C2C2C] bg-[#141414] px-3 py-1.5 font-mono text-[12px] text-[#FAFAFA]">
          <Clock className="h-3.5 w-3.5 text-[#A1A1AA]" />
          <span>Last 12 hours · {stage}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-[2px] border border-[#2C2C2C] bg-[#141414] px-3 py-1.5 text-[12px] text-[#FAFAFA]">
            <Filter className="h-3.5 w-3.5 text-[#A1A1AA]" />
            <span>Filter events</span>
            <span className="rounded-[2px] border border-[#323232] bg-[#0D0D0D] px-1.5 py-0.5 font-mono text-[10.5px] text-[#A1A1AA]">
              {incidents.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowTimeline((p) => !p)}
            title={showTimeline ? 'Hide Event timeline' : 'Show Event timeline'}
            aria-label="Toggle Event timeline"
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border transition-colors duration-100 ${
              showTimeline
                ? 'border-[#FAFAFA] bg-[#FAFAFA] text-[#0D0D0D]'
                : 'border-[#4D4D4D] bg-[#141414] text-[#FAFAFA] hover:border-[#6E6E6E]'
            }`}
          >
            <PanelRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 3. Render Asymmetric 2-Column Workspace ([Main Column 1fr | Event timeline 340px]) */}
      <div
        className={`grid grid-cols-1 gap-6 items-start ${
          showTimeline ? 'xl:grid-cols-[1fr_340px]' : ''
        }`}
      >
        {/* Left Main Workspace */}
        <div className="min-w-0 space-y-5">
          {/* Render 4-Cell Divided Hairline Metrics Grid */}
          <div className="grid grid-cols-2 divide-y divide-[#242424] rounded-[2px] border border-[#4D4D4D] bg-[#0D0D0D] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="px-4 py-3.5">
              <div className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
                <span>Active Outages</span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    activeCount > 0 ? 'bg-[#EF4444]' : 'bg-[#10B981]'
                  }`}
                />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span
                  className={`font-mono text-[20px] font-semibold ${
                    activeCount > 0 ? 'text-[#EF4444]' : 'text-[#FAFAFA]'
                  }`}
                >
                  {activeCount}
                </span>
                <span className="font-mono text-[10.5px] text-[#71717A]">
                  {incidents.length} total
                </span>
              </div>
            </div>

            <div className="px-4 py-3.5">
              <div className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
                <span>Mitigated / Immune</span>
                <span className="font-mono text-[10px] text-[#9BDB33]">LIVE</span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="font-mono text-[20px] font-semibold text-[#34D399]">
                  {mitigatedCount}
                </span>
                <span className="font-mono text-[10.5px] text-[#71717A]">
                  Hindsight protected
                </span>
              </div>
            </div>

            <div className="px-4 py-3.5">
              <div className="font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
                Mean Time to Resolve
              </div>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <span className="font-mono text-[20px] font-semibold text-[#FAFAFA]">
                  {avgMttrText}
                </span>
                <svg viewBox="0 0 64 18" className="h-4 w-16 shrink-0">
                  <polyline
                    fill="none"
                    stroke="#BD9EDD"
                    strokeWidth="1.5"
                    points="2,14 14,12 26,15 38,8 50,5 62,3"
                  />
                </svg>
              </div>
            </div>

            <div className="px-4 py-3.5">
              <div className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
                <span>Hindsight Confidence</span>
                <span className="font-mono text-[10px] text-[#BD9EDD]">
                  {stage}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2.5">
                <span className="font-mono text-[20px] font-semibold text-[#FAFAFA]">
                  {confidencePct}%
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-[2px] bg-[#1D1D1D]">
                  <div
                    className="h-full rounded-[2px] bg-[#8A05FF] transition-all duration-300"
                    style={{ width: `${confidencePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Active Triage & Patch Gate */}
          <CenterTriageColumn
            stage={stage}
            bundle={bundle}
            loading={loadingTriage}
            patch={bundle?.patch ?? null}
            approving={approving}
            onApprovePatch={handleApprovePatch}
          />

          {/* Render-style 2-Column Network & Triage Metrics */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <RenderChart
              sectionTitle="Resolution Metrics"
              title="Mean Time to Resolve"
              subtitle={`${incidents.length} recorded`}
              unit="m"
              accentColor="#BD9EDD"
              secondaryColor="#9BDB33"
              legendPrimary="MTTR (m)"
              legendSecondary="Baseline"
              minMaxY={10}
              height={128}
              noteText="Live incident resolution curve with deploy & outage event markers."
              footerLabel="Average MTTR this session"
              footerValue={avgMttrText}
              points={
                incidents.length > 0
                  ? [...incidents].reverse().slice(-8).map((inc) => ({
                      label: inc.id,
                      value: Math.max(1, inc.mttrMinutes || 1),
                      secondaryValue: inc.status === 'mitigated' ? 1 : 2,
                      isError: inc.status === 'open' || inc.status === 'investigating',
                      markerCount: inc.id.replace('INC-', ''),
                      tooltip: `${inc.id} · ${inc.service} · ${inc.mttrMinutes}m`,
                    }))
                  : [
                      { label: '12:00pm', value: 0, secondaryValue: 0 },
                      { label: '3:00pm', value: 0, secondaryValue: 0 },
                      { label: '6:00pm', value: 0, secondaryValue: 0 },
                      { label: 'Now', value: 0, secondaryValue: 0 },
                    ]
              }
            />

            <RenderChart
              sectionTitle="Hindsight Metrics"
              title="Recall Confidence & Immunity"
              subtitle={stage}
              unit="%"
              accentColor="#BD9EDD"
              secondaryColor="#9BDB33"
              legendPrimary="Confidence %"
              legendSecondary="Guardrail Score"
              minMaxY={100}
              height={128}
              noteText="Hindsight memory confidence increases automatically after each verified fix."
              footerLabel="Current bank confidence"
              footerValue={`${confidencePct}%`}
              points={
                incidents.length > 0
                  ? [...incidents].reverse().slice(-8).map((inc) => ({
                      label: inc.id,
                      value: inc.recallConfidence || confidencePct,
                      secondaryValue: inc.status === 'mitigated' ? 98 : 74,
                      markerCount: inc.status === 'mitigated' ? 'OK' : undefined,
                      tooltip: `${inc.id} · ${inc.recallConfidence || confidencePct}% confidence`,
                    }))
                  : [
                      { label: '12:00pm', value: confidencePct, secondaryValue: 90 },
                      { label: '3:00pm', value: confidencePct, secondaryValue: 92 },
                      { label: '6:00pm', value: confidencePct, secondaryValue: 94 },
                      { label: 'Now', value: confidencePct, secondaryValue: 95 },
                    ]
              }
            />
          </div>

          {/* Hindsight Causal Chain & Citations */}
          <HindsightInspectorColumn stage={stage} bundle={bundle} />
        </div>

        {/* Right Sticky Event Timeline */}
        {showTimeline && (
          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
            className="xl:sticky xl:top-5"
          >
            <IncidentQueueColumn
              incidents={incidents}
              selectedId={selectedId}
              onSelect={setSelectedId}
              loading={loadingQueue}
            />
          </motion.div>
        )}
      </div>
    </div>
  );
}
