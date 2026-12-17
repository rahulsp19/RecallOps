import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  FileText,
  GitCommitHorizontal,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

export interface RunbookDoc {
  id: string;
  filename: string;
  title: string;
  format: 'Markdown' | 'PDF';
  service: string;
  version: string;
  updatedAt: string;
  updatedBy: string;
  authorityOverride: boolean;
  summary: string;
  markdownSections: Array<{
    heading: string;
    items: string[];
  }>;
  versionDiff: Array<{
    type: 'context' | 'remove' | 'add';
    line: string;
  }>;
}

interface LivingRunbookDrawerProps {
  runbook: RunbookDoc | null;
  onClose: () => void;
}

export function LivingRunbookDrawer({
  runbook,
  onClose,
}: LivingRunbookDrawerProps) {
  const [viewMode, setViewMode] = useState<'markdown' | 'diff'>('diff');

  return (
    <AnimatePresence>
      {runbook && (
        <>
          <motion.div
            key="runbook-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
          />

          <motion.aside
            key="runbook-drawer"
            aria-label="Auto-Updated Living Runbook"
            initial={{ x: '100%', opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.7 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 right-0 z-50 flex h-full w-full max-w-[540px] flex-col border-l border-[rgba(255,255,255,0.09)] bg-[#09090B] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[rgba(255,255,255,0.065)] px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#A78BFA]" />
                  <span className="font-mono text-[12.5px] font-semibold text-[#FAFAFA]">
                    {runbook.filename}
                  </span>
                  <span className="rounded border border-[rgba(94,106,210,0.45)] bg-[#7C3AED]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#A78BFA]">
                    Authority Override
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[#A1A1AA]">
                  {runbook.title}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close runbook drawer"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-[#A1A1AA] transition-colors hover:bg-[#19191F] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Version & Auto-Update Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(255,255,255,0.065)] bg-[#111114] px-5 py-2.5">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#A1A1AA]">
                <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
                <span>
                  Auto-written by{' '}
                  <span className="text-[#10B981]">{runbook.updatedBy}</span>
                </span>
                <span>·</span>
                <span className="text-[#FAFAFA]">{runbook.version}</span>
              </div>

              <div className="flex items-center rounded-[3px] border border-[rgba(255,255,255,0.08)] bg-[#09090B] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('diff')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 font-mono text-[10.5px] transition-colors ${
                    viewMode === 'diff'
                      ? 'bg-[#19191F] text-[#FAFAFA]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <GitCommitHorizontal className="h-3 w-3" />
                  Version Diff
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('markdown')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 font-mono text-[10.5px] transition-colors ${
                    viewMode === 'markdown'
                      ? 'bg-[#19191F] text-[#FAFAFA]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <FileText className="h-3 w-3" />
                  Markdown
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {viewMode === 'diff' ? (
                <div className="overflow-hidden rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#08080A]">
                  <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.065)] bg-[#111114] px-3.5 py-2 font-mono text-[11px] text-[#A1A1AA]">
                    <span>diff --git a/{runbook.filename} b/{runbook.filename}</span>
                    <span className="text-[#10B981]">{runbook.updatedAt}</span>
                  </div>
                  <div className="overflow-x-auto py-2.5 font-mono text-[11.5px] leading-6">
                    {runbook.versionDiff.map((d, idx) => (
                      <div
                        key={idx}
                        className={`px-3.5 whitespace-pre ${
                          d.type === 'remove'
                            ? 'bg-[#EF4444]/[0.12] text-[#FCA5A5]'
                            : d.type === 'add'
                              ? 'bg-[#10B981]/[0.12] text-[#6EE7B7]'
                              : 'text-[#A1A1AA]'
                        }`}
                      >
                        {d.type === 'remove'
                          ? `- ${d.line}`
                          : d.type === 'add'
                            ? `+ ${d.line}`
                            : `  ${d.line}`}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 rounded-xl border border-[rgba(255,255,255,0.065)] bg-[#111114] p-4">
                  <p className="text-[12.5px] leading-relaxed text-[#A1A1AA]">
                    {runbook.summary}
                  </p>
                  {runbook.markdownSections.map((sec) => (
                    <div key={sec.heading} className="space-y-1.5">
                      <h3 className="text-[13px] font-semibold text-[#FAFAFA]">
                        {sec.heading}
                      </h3>
                      <ul className="space-y-1 pl-4 text-[12px] leading-relaxed text-[#E2E6EE]">
                        {sec.items.map((item) => (
                          <li key={item} className="list-disc">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-start gap-2.5 rounded-xl border border-[rgba(94,106,210,0.35)] bg-[#7C3AED]/[0.08] p-3.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]" />
                <div className="text-[12px] leading-relaxed text-[#E2E6EE]">
                  <span className="font-semibold text-[#FAFAFA]">
                    Authority Override Policy:
                  </span>{' '}
                  During <span className="font-mono text-[#A78BFA]">reflect()</span> and
                  incident triage, instructions in this Knowledge Bank document strictly
                  supersede unverified Slack/chat advice or stale heuristics.
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
