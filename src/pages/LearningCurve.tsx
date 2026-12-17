import { useEffect, useState } from 'react';
import { CheckCircle2, CircleDashed, ChevronRight, TrendingDown } from 'lucide-react';
import { IsometricLayerGraphic } from '../components/common/IsometricLayerGraphic';
import { STAGE_CONFIGS } from '../config/navigation';
import { useDemoState } from '../context/DemoStateContext';
import { fetchLearningCurve } from '../services/api';
import type { DemoStage } from '../types/shell';
import type { LearningCurveStats } from '../types/recallops';

interface MaturityStep {
  id: string;
  stage: DemoStage;
  title: string;
  desc: string;
  metric: string;
}

export function LearningCurve() {
  const { stage, setStage } = useDemoState();
  const stageMeta = STAGE_CONFIGS[stage];
  const [stats, setStats] = useState<LearningCurveStats | null>(null);

  useEffect(() => {
    let active = true;
    fetchLearningCurve()
      .then((res) => {
        if (active) setStats(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const steps: MaturityStep[] = [
    {
      id: 'step-cold-start',
      stage: 'OFF',
      title: 'Stage 01 · Stateless Baseline (Memory OFF)',
      desc: 'Bypasses Hindsight completely. Queries Groq statelessly without retained history or directives.',
      metric: '0 memories',
    },
    {
      id: 'step-pattern-recall',
      stage: 'INC_5',
      title: 'Stage 02 · Outcome-Aware Recall',
      desc: 'Queries Hindsight experiences and enforces SQLite safety directives against failed remediations.',
      metric: `${stats?.retainedExperiences ?? 0} retained`,
    },
    {
      id: 'step-immunity',
      stage: 'INC_20',
      title: 'Stage 03 · Auto-Patching & Live Site Immunity',
      desc: 'Correlates live HTTP probe failures with linked repo YAML files to compute & apply verified patches.',
      metric: `${stats?.resolvedIncidents ?? 0} mitigated`,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#F3F5F8]">
            Learning Curve · Live Hindsight Telemetry
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[#9CA3B8]">
            Real metrics computed from SQLite incidents, HTTP probes, and retained experiences in{' '}
            <span className="font-mono text-[#F3F5F8]">{stats?.bankId ?? 'infra-prod'}</span>.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 font-mono text-[11.5px] font-medium text-[#10B981]">
          <TrendingDown className="h-3.5 w-3.5" />
          {stats?.averageMttrMinutes !== null && stats?.averageMttrMinutes !== undefined
            ? `Avg MTTR: ${stats.averageMttrMinutes}m`
            : 'No resolved incidents yet'}
        </span>
      </div>

      {/* Live Totals Grid */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <div className="rounded-[10px] border border-white/[0.065] bg-[#202230] p-4">
          <div className="text-[11px] uppercase tracking-[0.05em] text-[#8A94A6]">
            Total Incidents
          </div>
          <div className="mt-2 font-mono text-[22px] font-semibold text-[#F3F5F8]">
            {stats?.totalIncidents ?? 0}
          </div>
        </div>
        <div className="rounded-[10px] border border-white/[0.065] bg-[#202230] p-4">
          <div className="text-[11px] uppercase tracking-[0.05em] text-[#8A94A6]">
            Retained Experiences
          </div>
          <div className="mt-2 font-mono text-[22px] font-semibold text-[#818CF8]">
            {stats?.retainedExperiences ?? 0}
          </div>
        </div>
        <div className="rounded-[10px] border border-white/[0.065] bg-[#202230] p-4">
          <div className="text-[11px] uppercase tracking-[0.05em] text-[#8A94A6]">
            Connected Services
          </div>
          <div className="mt-2 font-mono text-[22px] font-semibold text-[#10B981]">
            {stats?.connectedTargets ?? 0}
          </div>
        </div>
        <div className="rounded-[10px] border border-white/[0.065] bg-[#202230] p-4">
          <div className="text-[11px] uppercase tracking-[0.05em] text-[#8A94A6]">
            Live HTTP Probes
          </div>
          <div className="mt-2 font-mono text-[22px] font-semibold text-[#F3F5F8]">
            {stats?.totalProbes ?? 0}
          </div>
        </div>
      </div>

      {/* Stage Switcher Card */}
      <div className="overflow-hidden rounded-[10px] border border-white/[0.065] bg-[#202230]">
        <div className="flex items-center justify-between border-b border-white/[0.065] px-5 py-3.5">
          <span className="text-[13.5px] font-semibold text-[#F3F5F8]">
            Memory Mode Selector (Switch live workspace triage behavior)
          </span>
          <span className="font-mono text-[11.5px] text-[#9CA3B8]">
            Active: <span className="text-[#F3F5F8]">{stageMeta.label}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-[1fr_220px] lg:items-center">
          <div className="divide-y divide-white/[0.06] rounded-[8px] border border-white/[0.065] bg-[#181A24]">
            {steps.map((item) => {
              const isSelected = stage === item.stage;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStage(item.stage)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors ${
                    isSelected ? 'bg-[#252838]' : 'hover:bg-[#202230]'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      {isSelected ? (
                        <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                      ) : (
                        <CircleDashed className="h-4 w-4 text-[#7C849B]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#F3F5F8]">
                        {item.title}
                      </div>
                      <p className="mt-0.5 text-[12px] leading-relaxed text-[#9CA3B8]">
                        {item.desc}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded border border-white/[0.08] bg-[#202230] px-2 py-0.5 font-mono text-[11px] text-[#818CF8]">
                      {item.metric}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#7C849B]" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col items-center justify-center rounded-[8px] border border-white/[0.065] bg-[#181A24] p-4">
            <IsometricLayerGraphic />
            <div className="mt-1 text-center font-mono text-[10.5px] text-[#9CA3B8]">
              Probes → Hindsight → Patch
            </div>
          </div>
        </div>
      </div>

      {/* Real Resolved Incidents Table */}
      <div className="rounded-[10px] border border-white/[0.065] bg-[#202230] p-5">
        <div className="mb-3 text-[13.5px] font-semibold text-[#F3F5F8]">
          Recorded Mitigations &amp; Observed MTTR
        </div>
        {!stats || stats.recentResolved.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-white/[0.1] bg-[#181A24] p-6 text-center text-[12.5px] text-[#7C849B]">
            No resolved incidents yet. Mitigate an active incident in War Room or heal a connected site to record real MTTR progression.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05] rounded-[8px] border border-white/[0.06] bg-[#181A24]">
            {stats.recentResolved.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[12px]">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-semibold text-[#F3F5F8]">{r.id}</span>
                  <span className="font-mono text-[#818CF8]">{r.service}</span>
                  <span className="text-[#9CA3B8]">{r.winningFix ?? 'Patched cleanly'}</span>
                </div>
                <span className="font-mono text-[#10B981]">
                  {r.mttrMinutes}m MTTR · {r.confidence}% conf
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
