import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Brain,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { STAGE_CONFIGS } from '../../config/navigation';
import { useDemoState } from '../../context/DemoStateContext';
import { explainLog } from '../../services/api';
import type { LogEntry, LogExplainResponse } from '../../types/recallops';

interface RecallDrawerProps {
  log: LogEntry | null;
  onClose: () => void;
}

export function RecallDrawer({ log, onClose }: RecallDrawerProps) {
  const navigate = useNavigate();
  const { stage } = useDemoState();
  const stageMeta = STAGE_CONFIGS[stage];
  const [liveExplain, setLiveExplain] = useState<{
    key: string;
    data: LogExplainResponse;
  } | null>(null);

  const explainKey = log ? `${log.id}:${stage}` : '';

  useEffect(() => {
    if (!log) return;
    let active = true;
    explainLog(log, stage).then((data) => {
      if (active) setLiveExplain({ key: `${log.id}:${stage}`, data });
    });
    return () => {
      active = false;
    };
  }, [log, stage]);

  const explainData =
    liveExplain && liveExplain.key === explainKey ? liveExplain.data : null;
  const loading = Boolean(log && !explainData);

  return (
    <AnimatePresence>
      {log && (
        <>
          <motion.div
            key="recall-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px]"
          />

          <motion.aside
            key="recall-drawer"
            aria-label="Hindsight AI Log Recall"
            initial={{ x: '100%', opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 right-0 z-50 flex h-full w-full max-w-[430px] flex-col border-l border-[rgba(255,255,255,0.09)] bg-[#0D0D0D] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.065)] px-4 py-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#BD9EDD]" />
                <span className="text-[13.5px] font-semibold text-[#FAFAFA]">
                  Hindsight Recall · Signature Lookup
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] text-[#A1A1AA] transition-colors hover:bg-[#1A1A1A] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {/* Inspected Log Signature */}
              <div className="rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#0D0D0D] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#A1A1AA]">
                    Inspected Log Line
                  </span>
                  <span className="font-mono text-[10.5px] text-[#A1A1AA]">
                    {log.traceId}
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-[11.5px] font-medium text-[#FAFAFA]">
                  {log.errorSignature ?? log.level} · {log.service}
                </div>
                <p className="mt-1 rounded-[2px] border border-[rgba(255,255,255,0.06)] bg-[#080808] p-2 font-mono text-[11px] leading-relaxed text-[#A1A1AA]">
                  {log.message}
                </p>
              </div>

              {/* Hindsight Status */}
              <div
                className={`rounded-xl border p-3.5 ${
                  stage === 'OFF'
                    ? 'border-[rgba(255,255,255,0.08)] bg-[#0D0D0D]'
                    : 'border-[rgba(94,106,210,0.45)] bg-[#2A0052]/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Brain
                      className={`h-4 w-4 ${
                        stage === 'OFF' ? 'text-[#A1A1AA]' : 'text-[#BD9EDD]'
                      }`}
                    />
                    <span className="text-[12.5px] font-semibold text-[#FAFAFA]">
                      {stage === 'OFF'
                        ? 'Memory OFF (Stateless Mode)'
                        : 'Hindsight Recall Result'}
                    </span>
                  </div>
                  <span className="rounded border border-[rgba(255,255,255,0.09)] bg-[#0D0D0D] px-1.5 py-0.5 font-mono text-[10px] text-[#BD9EDD]">
                    {explainData ? `${explainData.latencyMs}ms` : stageMeta.shortTag}
                  </span>
                </div>

                <p className="mt-1.5 text-[12px] leading-relaxed text-[#A1A1AA]">
                  {loading && !explainData
                    ? 'Querying Hindsight memory and retained experiences...'
                    : explainData?.summary ??
                      'Select a stage above to inspect recalled history for this log.'}
                </p>
              </div>

              {/* Anti-pattern warning if present */}
              {explainData?.antiPatternWarning && (
                <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/[0.08] p-3">
                  <div className="flex items-start gap-2">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                    <div>
                      <div className="text-[12px] font-semibold text-[#FCA5A5]">
                        Active Safety Directive
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#E2E6EE]">
                        {explainData.antiPatternWarning}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Recommended Action */}
              {explainData?.recommendedAction && (
                <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/[0.08] p-3">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                    <div>
                      <div className="text-[12px] font-semibold text-[#6EE7B7]">
                        Recommended Next Step
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#E2E6EE]">
                        {explainData.recommendedAction}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Retained Hindsight Facts */}
              {explainData && explainData.citations.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#A1A1AA]">
                    Retained Hindsight Citations
                  </div>
                  {explainData.citations.map((fact) => (
                    <div
                      key={fact.id}
                      className="rounded-[2px] border border-[rgba(255,255,255,0.06)] bg-[#0D0D0D] p-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] text-[#BD9EDD]">
                          {fact.incidentId}
                        </span>
                        {fact.outcome && (
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-medium ${
                              fact.outcome === 'FAILED'
                                ? 'bg-[#EF4444]/15 text-[#EF4444]'
                                : 'bg-[#10B981]/15 text-[#10B981]'
                            }`}
                          >
                            {fact.outcome}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-[#A1A1AA]">
                        {fact.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {stage === 'OFF' && (
                <div className="flex items-start gap-2 rounded-[2px] border border-dashed border-[rgba(255,255,255,0.1)] bg-[#0D0D0D] p-3 text-[11.5px] text-[#A1A1AA]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                  <span>
                    Memory is OFF. Switch to{' '}
                    <span className="font-mono text-[#FAFAFA]">Learning</span> or{' '}
                    <span className="font-mono text-[#FAFAFA]">Immunity Active</span> to search Hindsight.
                  </span>
                </div>
              )}
            </div>

            {/* Footer CTA */}
            <div className="border-t border-[rgba(255,255,255,0.065)] p-4">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/war-room');
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-[#2A0052] px-4 py-2 text-[12.5px] font-medium text-[#FAFAFA] transition-colors hover:bg-[#8A05FF]"
              >
                <span>Open War Room</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
