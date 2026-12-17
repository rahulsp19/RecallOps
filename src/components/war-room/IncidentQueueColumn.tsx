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
      className="flex flex-col rounded-[6px] border border-white/[0.08] bg-[#121318] p-4"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold text-[#FAFAFA]">
          Incident Queue
        </h2>
        <span className="rounded-full border border-white/[0.08] bg-[#1B1C24] px-2.5 py-0.5 font-mono text-[11px] text-[#A1A1AA]">
          {loading ? '...' : `${openCount} active · ${items.length}`}
        </span>
      </div>

      {/* Live Incident List or Clean Empty State */}
      <div className="space-y-3">
        {loading ? (
          <div className="space-y-2.5">
            <div className="h-20 animate-pulse rounded-[6px] bg-[#1B1C24]" />
            <div className="h-20 animate-pulse rounded-[6px] bg-[#1B1C24]/70" />
          </div>
        ) : items.length === 0 ? (
          <div className="space-y-3 rounded-[6px] border border-dashed border-white/[0.1] bg-[#0A0A0D] p-4 text-center">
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
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[7px] bg-[#7C3AED] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#8B5CF6]"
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
                className={`w-full cursor-pointer rounded-[6px] border p-3.5 text-left transition-colors duration-150 ${
                  isOpen
                    ? 'border-white/[0.08] border-l-[2.5px] border-l-[#EF4444] bg-[#1B1C24]'
                    : 'border-white/[0.08] border-l-[2.5px] border-l-[#10B981] bg-[#1B1C24]'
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
                        : 'border border-white/[0.08] bg-[#121318] text-[#FAFAFA]'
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
