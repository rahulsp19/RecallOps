import { motion } from 'framer-motion';
import { Globe } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDemoState } from '../../context/DemoStateContext';
import type { Incident } from '../../types/recallops';

interface IncidentQueueColumnProps {
  incidents: Incident[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading: boolean;
}

export function IncidentQueueColumn({
  incidents,
  selectedId,
  onSelect,
  loading,
}: IncidentQueueColumnProps) {
  const navigate = useNavigate();
  const { searchQuery } = useDemoState();
  const q = searchQuery.trim().toLowerCase();

  const items = incidents.filter((item) => {
    if (!q) return true;
    return (
      item.id.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.service.toLowerCase().includes(q) ||
      item.errorSignature.toLowerCase().includes(q)
    );
  });

  const openCount = items.filter(
    (item) => item.status === 'open' || item.status === 'investigating',
  ).length;

  return (
    <section
      aria-label="Incident Queue"
      className="flex flex-col rounded-[3px] border border-[#232329] bg-[#111114] p-4"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold text-[#FAFAFA]">
          Incident Queue
        </h2>
        <span className="rounded-full border border-[#232329] bg-[#19191F] px-2.5 py-0.5 font-mono text-[11px] text-[#A1A1AA]">
          {loading ? '...' : `${openCount} active · ${items.length}`}
        </span>
      </div>

      {/* Live Incident List or Clean Empty State */}
      <div className="space-y-3">
        {loading ? (
          <div className="space-y-2.5">
            <div className="h-20 animate-pulse rounded-[3px] bg-[#19191F]" />
            <div className="h-20 animate-pulse rounded-[3px] bg-[#19191F]/70" />
          </div>
        ) : items.length === 0 ? (
          <div className="space-y-3 rounded-[3px] border border-dashed border-[#2E2E37] bg-[#09090B] p-4 text-center">
            <div className="text-[12.5px] font-medium text-[#FAFAFA]">
              {q ? `No incidents match "${searchQuery.trim()}".` : 'All monitored systems healthy'}
            </div>
            <p className="text-[11.5px] text-[#71717A]">
              Link a live website or send a real alert webhook to populate the triage queue.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => navigate('/targets')}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[3px] bg-[#7C3AED] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#8B5CF6]"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Connect Live Site</span>
              </button>
            </div>
          </div>
        ) : (
          items.map((item) => {
            const isSelected = selectedId === item.id;
            const isOpen = item.status === 'open' || item.status === 'investigating';

            return (
              <motion.button
                key={item.id}
                type="button"
                layout
                onClick={() => onSelect(item.id)}
                className={`w-full cursor-pointer rounded-[3px] border p-3.5 text-left transition-colors duration-150 ${
                  isOpen
                    ? 'border-[#232329] border-l-[2.5px] border-l-[#EF4444] bg-[#19191F]'
                    : 'border-[#232329] border-l-[2.5px] border-l-[#10B981] bg-[#19191F]'
                } ${
                  isSelected
                    ? 'ring-1 ring-white/[0.18]'
                    : 'hover:border-white/[0.15]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-medium ${
                      isOpen
                        ? 'border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.14)] text-[#FCA5A5]'
                        : 'border border-[#232329] bg-[#111114] text-[#FAFAFA]'
                    }`}
                  >
                    {item.id}
                  </span>

                  <span
                    className={`rounded px-2 py-0.5 text-[10.5px] font-medium ${
                      isOpen
                        ? 'border border-[#EF4444]/30 bg-[#EF4444]/10 text-[#FCA5A5]'
                        : 'border border-[rgba(16,185,129,0.3)] bg-[rgba(16,185,129,0.12)] text-[#10B981]'
                    }`}
                  >
                    {isOpen ? item.severity : item.status === 'mitigated' ? 'Mitigated' : 'Resolved'}
                  </span>
                </div>

                <div className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-snug text-[#FAFAFA]">
                  {item.title}
                </div>

                <div className="mt-1.5 font-mono text-[11px] text-[#71717A]">
                  {item.service} • {item.timestamp.slice(11, 19)} UTC •{' '}
                  {isOpen ? 'Investigating' : `${item.mttrMinutes || 1}m MTTR`}
                </div>
              </motion.button>
            );
          })
        )}
      </div>
    </section>
  );
}
