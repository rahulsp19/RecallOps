import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, Check, GitCommitHorizontal, Info } from 'lucide-react';
import type { DemoStage, StageTriageBundle } from '../../types/recallops';

interface HindsightInspectorColumnProps {
  stage: DemoStage;
  bundle: StageTriageBundle | null;
}

export function HindsightInspectorColumn({
  stage,
  bundle,
}: HindsightInspectorColumnProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const isStateless = stage === 'OFF';
  const connectorColor = isStateless
    ? 'rgba(138, 148, 166, 0.35)'
    : 'rgba(138, 148, 166, 0.55)';

  const chain = bundle?.incident.causalChain ?? [];
  const node0 = chain[0] ?? 'deploy';
  const node1 = chain[1] ?? 'hpa-config';
  const node2 = chain[2] ?? 'redis-pool';
  const node3 = chain[3] ?? `${bundle?.incident.service ?? 'service'}-504`;

  const citations = isStateless ? [] : (bundle?.recalledFacts ?? []);
  const directives = isStateless ? [] : (bundle?.directives ?? []);

  return (
    <aside
      aria-label="Causal Root Cause & Hindsight Citations"
      className="flex flex-col rounded-[12px] border border-white/[0.08] bg-[#202230] p-5"
    >
      {/* 1. CAUSAL ROOT CAUSE Stepped Flowchart */}
      <div>
        <div className="mb-3.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7C849B]">
          CAUSAL ROOT CAUSE
        </div>

        {!bundle || chain.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-white/[0.1] bg-[#181A24] p-4 text-[12px] text-[#7C849B]">
            {isStateless
              ? 'Causal graph unavailable when Hindsight Memory is OFF.'
              : 'Select or trigger an incident to compute the causal failure chain.'}
          </div>
        ) : (
          <div className="relative w-full">
            <div className="w-[158px] rounded-[8px] border border-white/[0.09] bg-[#282B3B] px-2.5 py-2">
              <div className="flex items-center gap-2">
                <GitCommitHorizontal className="h-4 w-4 shrink-0 text-[#818CF8]" />
                <div className="min-w-0">
                  <div className="truncate font-mono text-[12px] font-medium text-[#F3F5F8]">
                    {node0}
                  </div>
                  <div className="text-[10.5px] text-[#9CA3B8]">origin trigger</div>
                </div>
              </div>
            </div>

            <svg viewBox="0 0 260 24" className="h-[24px] w-full overflow-visible" fill="none">
              <path d="M 52 0 L 52 12 Q 52 17 57 17 L 70 17" stroke={connectorColor} strokeWidth="1.25" />
              <path d="M 66 13.5 L 71 17 L 66 20.5" stroke={connectorColor} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            <div className="ml-[28px] w-[162px] rounded-[8px] border border-white/[0.09] bg-[#282B3B] px-2.5 py-2">
              <div className="flex items-center gap-2">
                <img src="/logos/kubernetes.svg" alt="Kubernetes" className="h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate font-mono text-[12px] font-medium text-[#F3F5F8]">
                    {node1}
                  </div>
                  <div className="text-[10.5px] text-[#9CA3B8]">scaling / config</div>
                </div>
              </div>
            </div>

            <svg viewBox="0 0 260 24" className="h-[24px] w-full overflow-visible" fill="none">
              <path d="M 82 0 L 82 12 Q 82 17 87 17 L 100 17" stroke={connectorColor} strokeWidth="1.25" />
              <path d="M 96 13.5 L 101 17 L 96 20.5" stroke={connectorColor} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            <div className="ml-[58px] w-[170px] rounded-[8px] border border-white/[0.09] bg-[#282B3B] px-2.5 py-2">
              <div className="flex items-center gap-2">
                <img src="/logos/redis.svg" alt="Redis" className="h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate font-mono text-[12px] font-medium text-[#F3F5F8]">
                    {node2}
                  </div>
                  <div className="text-[10.5px] text-[#9CA3B8]">bottleneck</div>
                </div>
              </div>
            </div>

            <svg viewBox="0 0 260 24" className="h-[24px] w-full overflow-visible" fill="none">
              <path d="M 112 0 L 112 12 Q 112 17 117 17 L 130 17" stroke="rgba(239, 68, 68, 0.65)" strokeWidth="1.25" />
              <path d="M 126 13.5 L 131 17 L 126 20.5" stroke="rgba(239, 68, 68, 0.65)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            <div className="ml-[88px] w-[172px] rounded-[8px] border border-[rgba(239,68,68,0.45)] bg-[rgba(239,68,68,0.12)] px-2.5 py-2">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 shrink-0 text-[#EF4444]" />
                <div className="min-w-0">
                  <div className="truncate font-mono text-[12px] font-medium text-[#F3F5F8]">
                    {node3}
                  </div>
                  <div className="text-[10.5px] text-[#FCA5A5]">customer impact</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="my-5 border-t border-white/[0.07]" />

      {/* 2. HINDSIGHT CITATIONS */}
      <div className="space-y-2.5">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7C849B]">
          HINDSIGHT CITATIONS
        </div>

        {isStateless ? (
          <div className="flex items-start gap-2 rounded-[10px] border border-dashed border-white/[0.12] bg-[#181A24] p-3 text-[12px] text-[#9CA3B8]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7C849B]" />
            <span>Memory OFF — zero prior experiences retrieved.</span>
          </div>
        ) : citations.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-white/[0.1] bg-[#181A24] p-3 text-[12px] text-[#7C849B]">
            No retained post-mortems yet. Approving a patch retains your first Experience automatically.
          </div>
        ) : (
          citations.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-[10px] border border-white/[0.08] bg-[#282B3B] transition-colors hover:border-white/[0.14]"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full cursor-pointer px-3.5 py-2.5 text-left"
                >
                  <div className="font-mono text-[12px] font-semibold text-[#F3F5F8]">
                    {item.incidentId} ({item.factType.replace('_', ' ')})
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-[11.5px] text-[#9CA3B8]">
                    {item.content}
                  </div>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.16 }}
                      className="overflow-hidden border-t border-white/[0.06] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#CBD5E1]"
                    >
                      Retained at <span className="font-mono">{item.retainedAt}</span> · confidence{' '}
                      <span className="font-mono">{Math.round(item.confidence * 100)}%</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      <div className="my-5 border-t border-white/[0.07]" />

      {/* 3. ENFORCED DIRECTIVE */}
      <div className="space-y-2">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7C849B]">
          ENFORCED DIRECTIVE
        </div>
        {isStateless || directives.length === 0 ? (
          <p className="text-[12px] text-[#7C849B]">
            {isStateless
              ? 'Unconstrained — no safety directives enforced while Memory is OFF.'
              : 'No active directives configured.'}
          </p>
        ) : (
          <div className="flex items-start gap-2 text-[12px] leading-relaxed text-[#9CA3B8]">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
            <span>
              <strong className="font-medium text-[#F3F5F8]">Active Directive:</strong>{' '}
              {directives[0].rule}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
