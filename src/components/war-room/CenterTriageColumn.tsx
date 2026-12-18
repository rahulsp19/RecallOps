import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Ban, Check, CheckCircle2, Code2, Globe, Lock, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type {
  CodePatch,
  DemoStage,
  StageTriageBundle,
} from '../../types/recallops';

interface CenterTriageColumnProps {
  stage: DemoStage;
  bundle: StageTriageBundle | null;
  loading: boolean;
  patch: CodePatch | null;
  approving: boolean;
  onApprovePatch: () => void;
}

export function CenterTriageColumn({
  stage,
  bundle,
  loading,
  patch,
  approving,
  onApprovePatch,
}: CenterTriageColumnProps) {
  const navigate = useNavigate();
  const [diffOpen, setDiffOpen] = useState(false);

  if (loading && !bundle) {
    return (
      <section className="flex flex-col rounded-[3px] border border-[#232329] bg-[#111114] p-5">
        <div className="h-6 w-2/3 animate-pulse rounded bg-[#19191F]" />
        <div className="mt-3 h-4 w-1/3 animate-pulse rounded bg-[#19191F]/70" />
        <div className="mt-6 space-y-3">
          <div className="h-14 animate-pulse rounded bg-[#19191F]" />
          <div className="h-14 animate-pulse rounded bg-[#19191F]" />
          <div className="h-14 animate-pulse rounded bg-[#19191F]" />
        </div>
      </section>
    );
  }

  if (!bundle) {
    return (
      <section
        aria-label="Triage & Response"
        className="grid-bg card-grid flex flex-col items-center justify-center rounded-[3px] border border-dashed border-white/[0.12] bg-[#111113] px-6 py-12 text-center"
      >
        <Sparkles className="h-7 w-7 text-[#A78BFA]" />
        <h2 className="mt-3 text-[16px] font-semibold text-[#FAFAFA]">
          No Active Incident Selected
        </h2>
        <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-[#A1A1AA]">
          Connect a website in <span className="font-mono text-[#CBD5E1]">Live Sites</span> to
          monitor health in real time. Whenever an outage hits, RecallOps auto-creates an incident,
          recalls Hindsight memory, and proposes or auto-applies a verified config diff.
        </p>
        <button
          type="button"
          onClick={() => navigate('/targets')}
          className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] bg-[#7C3AED] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#8B5CF6]"
        >
          <Globe className="h-4 w-4" />
          <span>Go to Live Sites</span>
        </button>
      </section>
    );
  }

  const incident = bundle.incident;
  const activePatch = patch ?? bundle.patch;
  const isMitigated =
    incident.status === 'mitigated' ||
    incident.status === 'resolved' ||
    activePatch?.approvalStatus === 'approved';
  const warningMsg = bundle.messages.find((m) => m.warningBanner)?.warningBanner;
  const commanderMsg = bundle.messages.find((m) => m.role === 'triage-agent');

  return (
    <motion.section
      key={`${incident.id}-${stage}`}
      initial={{ opacity: 0.78, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Triage & Response"
      className="flex flex-col rounded-[3px] border border-white/[0.08] bg-[#111113] p-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-[17px] font-semibold tracking-[-0.015em] text-[#FAFAFA]">
            {incident.id}: {incident.title}
          </h1>
          <p className="mt-1 font-mono text-[12px] text-[#A1A1AA]">
            {incident.service} • {bundle.estimatedMttr} MTTR • {bundle.confidence}% confidence •{' '}
            <span className={isMitigated ? 'text-[#10B981]' : 'text-[#FCA5A5]'}>
              {incident.status.toUpperCase()}
            </span>
          </p>
        </div>
      </div>

      <div className="my-4 border-t border-[#232329]" />

      {/* Vertical Timeline: TRIAGE PROGRESS */}
      <div>
        <div className="mb-3.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
          TRIAGE PROGRESS
        </div>

        <ol className="space-y-4">
          {bundle.triageSteps.map((step, idx) => {
            const isLast = idx === bundle.triageSteps.length - 1;
            const completed = step.status === 'completed';
            return (
              <li key={step.id} className="relative flex items-start gap-3.5">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute top-6 left-[9px] h-[calc(100%-2px)] w-px bg-white/[0.1]"
                  />
                )}

                <div className="mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center">
                  {completed ? (
                    <CheckCircle2 className="h-[19px] w-[19px] text-[#10B981]" />
                  ) : (
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        step.status === 'active'
                          ? 'bg-[#A78BFA]'
                          : step.status === 'blocked'
                            ? 'bg-[#F59E0B]'
                            : 'bg-[#A1A1AA]'
                      }`}
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-[#FAFAFA]">
                      {step.label}
                    </span>
                    {step.metadata && (
                      <span className="rounded border border-[#232329] bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
                        {step.metadata}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[12px] text-[#A1A1AA]">
                    {step.description}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="my-5 border-t border-[#232329]" />

      {/* AUTOMATED RESPONSE */}
      <div className="space-y-3">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
          AUTOMATED RESPONSE &amp; BAND WAR ROOM
        </div>

        {stage === 'OFF' ? (
          <div className="rounded-[3px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.08)] p-3.5">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#F59E0B]">
              <Lock className="h-4 w-4 shrink-0" />
              <span>Stateless LLM Advice (Memory OFF)</span>
            </div>
            <p className="mt-1 pl-6 text-[12px] leading-relaxed text-[#D4DCEB]">
              {commanderMsg?.content ??
                'Memory is disabled; no prior incident outcomes or directives are enforced.'}
            </p>
          </div>
        ) : (
          <>
            {warningMsg && (
              <div className="rounded-[3px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.09)] p-3.5">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#F59E0B]">
                  <Ban className="h-4 w-4 shrink-0" />
                  <span>{warningMsg.title}</span>
                </div>
                <p className="mt-1 pl-6 text-[12px] text-[#D4DCEB]">
                  {warningMsg.body}
                </p>
              </div>
            )}

            {activePatch ? (
              <div
                className={`rounded-[3px] border p-3.5 ${
                  isMitigated
                    ? 'border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.1)]'
                    : 'border-[rgba(94,106,210,0.4)] bg-[rgba(94,106,210,0.08)]'
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-[13px] font-semibold ${
                    isMitigated ? 'text-[#10B981]' : 'text-[#FAFAFA]'
                  }`}
                >
                  {isMitigated ? (
                    <Check className="h-4 w-4 shrink-0" />
                  ) : (
                    <Code2 className="h-4 w-4 shrink-0 text-[#A78BFA]" />
                  )}
                  <span>
                    {isMitigated ? 'Verified Patch Applied' : activePatch.title}
                  </span>
                </div>
                <p className="mt-1 pl-6 text-[12px] leading-relaxed text-[#D4DCEB]">
                  Target file:{' '}
                  <span className="font-mono text-[#FAFAFA]">{activePatch.filePath}</span> —{' '}
                  {activePatch.summary}
                </p>
              </div>
            ) : (
              <div className="rounded-[3px] border border-[rgba(129,140,248,0.35)] bg-[rgba(94,106,210,0.09)] p-3.5">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#FAFAFA]">
                  <Code2 className="h-4 w-4 shrink-0 text-[#A78BFA]" />
                  <span>Agent Analysis</span>
                </div>
                <p className="mt-1 pl-6 text-[12px] text-[#CBD5E1]">
                  {commanderMsg?.content ??
                    'No drifted YAML config file detected in the linked repository for auto-patching.'}
                </p>
              </div>
            )}

            {activePatch && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDiffOpen((prev) => !prev)}
                  className="cursor-pointer rounded-[3px] border border-white/[0.14] bg-[#19191F] px-3.5 py-2 text-[12.5px] font-medium text-[#FAFAFA] transition-colors duration-150 hover:border-white/[0.25] hover:bg-[#192033]"
                >
                  {diffOpen
                    ? 'Hide Code Diff'
                    : `View Real Diff (${activePatch.diffLines.filter((l) => l.type !== 'context').length} changes)`}
                </button>

                {!isMitigated && (
                  <button
                    type="button"
                    disabled={approving}
                    onClick={onApprovePatch}
                    className="cursor-pointer rounded-[3px] border border-[rgba(94,106,210,0.45)] bg-[#7C3AED] px-3.5 py-2 text-[12.5px] font-medium text-[#FAFAFA] transition-colors hover:bg-[#8B5CF6] disabled:opacity-60"
                  >
                    {approving ? 'Applying to Repo...' : 'Approve & Apply Patch'}
                  </button>
                )}
              </div>
            )}

            <AnimatePresence initial={false}>
              {diffOpen && activePatch && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden rounded-[3px] border border-[#232329] bg-[#08080A]"
                >
                  <div className="flex items-center justify-between border-b border-[#232329] bg-[#111114] px-3.5 py-2 font-mono text-[11px] text-[#A1A1AA]">
                    <span className="inline-flex items-center gap-2 text-[#FAFAFA]">
                      <img
                        src="/logos/kubernetes.svg"
                        alt="Config"
                        className="h-3.5 w-3.5"
                      />
                      {activePatch.filePath}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <img
                        src="/logos/band.png"
                        alt="Band AI"
                        className="h-3.5 w-3.5 rounded-xs object-contain"
                      />
                      Band AI · {activePatch.agentHandle}
                    </span>
                  </div>
                  <div className="overflow-x-auto py-2 font-mono text-[11.5px] leading-6">
                    {activePatch.diffLines.length > 0 ? (
                      activePatch.diffLines.map((line, i) => (
                        <div
                          key={i}
                          className={`px-3.5 whitespace-pre ${
                            line.type === 'remove'
                              ? 'bg-[rgba(239,68,68,0.12)] text-[#FCA5A5]'
                              : line.type === 'add'
                                ? 'bg-[rgba(16,185,129,0.12)] text-[#6EE7B7]'
                                : 'text-[#71717A]'
                          }`}
                        >
                          {line.type === 'remove'
                            ? `- ${line.content}`
                            : line.type === 'add'
                              ? `+ ${line.content}`
                              : `  ${line.content}`}
                        </div>
                      ))
                    ) : (
                      <pre className="px-3.5 text-[#CBD5E1]">{activePatch.rawDiff}</pre>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
    </motion.section>
  );
}
