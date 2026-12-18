import { useCallback, useEffect, useState } from 'react';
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
  const {
    stage,
    mitigateSev1,
    incrementRetainedCount,
  } = useDemoState();

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bundle, setBundle] = useState<StageTriageBundle | null>(null);
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [loadingTriage, setLoadingTriage] = useState(false);
  const [approving, setApproving] = useState(false);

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

  // Load real triage bundle whenever selected incident or demo stage changes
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
      {/* Render-style Unified Metrics Strip */}
      <div className="grid grid-cols-2 divide-y divide-white/[0.08] rounded-[3px] border border-white/[0.08] bg-[#111113] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="px-4 py-3">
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

        <div className="px-4 py-3">
          <div className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
            <span>Mitigated / Immune</span>
            <span className="font-mono text-[10px] text-[#10B981]">LIVE</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-[20px] font-semibold text-[#10B981]">
              {mitigatedCount}
            </span>
            <span className="font-mono text-[10.5px] text-[#71717A]">
              Hindsight protected
            </span>
          </div>
        </div>

        <div className="px-4 py-3">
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
                stroke="#8B5CF6"
                strokeWidth="1.6"
                points="2,14 14,12 26,15 38,8 50,5 62,3"
              />
            </svg>
          </div>
        </div>

        <div className="px-4 py-3">
          <div className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.06em] text-[#71717A] uppercase">
            <span>Hindsight Confidence</span>
            <span className="font-mono text-[10px] text-[#A78BFA]">
              {stage}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span className="font-mono text-[20px] font-semibold text-[#FAFAFA]">
              {confidencePct}%
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-[2px] bg-[#19191F]">
              <div
                className="h-full rounded-[2px] bg-[#8B5CF6] transition-all duration-300"
                style={{ width: `${confidencePct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Render-style 2-Column Network & Triage Metrics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RenderChart
          sectionTitle="Resolution Metrics"
          title="Mean Time to Resolve"
          subtitle={`${incidents.length} recorded`}
          unit="m"
          accentColor="#D8B4FE"
          secondaryColor="#84CC16"
          legendPrimary="MTTR (m)"
          legendSecondary="Baseline"
          minMaxY={10}
          height={120}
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
          accentColor="#D8B4FE"
          secondaryColor="#84CC16"
          legendPrimary="Confidence %"
          legendSecondary="Guardrail Score"
          minMaxY={100}
          height={120}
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

      <div className="grid grid-cols-1 gap-4 min-[1180px]:grid-cols-[225px_1fr_300px] min-[1380px]:grid-cols-[255px_1fr_330px] min-[1180px]:items-start">
        <IncidentQueueColumn
          incidents={incidents}
          selectedId={selectedId}
          onSelect={setSelectedId}
          loading={loadingQueue}
        />

        <CenterTriageColumn
          stage={stage}
          bundle={bundle}
          loading={loadingTriage}
          patch={bundle?.patch ?? null}
          approving={approving}
          onApprovePatch={handleApprovePatch}
        />

        <HindsightInspectorColumn
          stage={stage}
          bundle={bundle}
        />
      </div>
    </div>
  );
}
