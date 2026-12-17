import { motion } from 'framer-motion';
import { Globe, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDemoState } from '../../context/DemoStateContext';
import type { Incident } from '../../types/recallops';

interface IncidentQueueColumnProps {
  incidents: Incident[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading: boolean;
  onTriggerAlert: () => void;
}

export function IncidentQueueColumn({
  incidents,
  selectedId,
  onSelect,
  loading,
  onTriggerAlert,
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
      className="flex flex-col rounded-[12px] border border-white/[0.08] bg-[#202230] p-4"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold text-[#F3F5F8]">
          Incident Queue
        </h2>
        <span className="rounded-full border border-white/[0.08] bg-[#282B3B] px-2.5 py-0.5 font-mono text-[11px] text-[#9CA3B8]">
          {loading ? '...' : `${openCount} active · ${items.length}`}
        </span>
      </div>

      {/* Live Incident List or Clean Empty State */}
      <div className="space-y-3">
        {loading ? (
          <div className="space-y-2.5">
            <div className="h-20 animate-pulse rounded-[10px] bg-[#282B3B]" />
            <div className="h-20 animate-pulse rounded-[10px] bg-[#282B3B]/70" />
          </div>
        ) : items.length === 0 ? (
          <div className="space-y-3 rounded-[10px] border border-dashed border-white/[0.1] bg-[#181A24] p-4 text-center">
            <div className="text-[12.5px] font-medium text-[#F3F5F8]">
              {q ? `No incidents match "${searchQuery.trim()}".` : 'All monitored systems healthy'}
            </div>
            <p className="text-[11.5px] text-[#7C849B]">
              Link a live website or send a real alert webhook to populate the triage queue.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('/targets')}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[7px] border border-white/[0.1] bg-[#202230] px-3 py-1.5 text-[11.5px] font-medium text-[#CBD5E1] hover:bg-[#282B3B]"
              >
                <Globe className="h-3.5 w-3.5 text-[#818CF8]" />
                <span>Link Repo &amp; Live Site</span>
              </button>
              <button
                type="button"
                onClick={onTriggerAlert}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[7px] bg-[#5E6CE0] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#6D7BEE]"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Trigger Live Alert</span>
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
                className={`w-full cursor-pointer rounded-[10px] border p-3.5 text-left transition-colors duration-150 ${
                  isOpen
                    ? 'border-white/[0.08] border-l-[2.5px] border-l-[#EF4444] bg-[#282B3B]'
                    : 'border-white/[0.08] border-l-[2.5px] border-l-[#10B981] bg-[#282B3B]'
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
                        : 'border border-white/[0.08] bg-[#202230] text-[#F3F5F8]'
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

                <div className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-snug text-[#F3F5F8]">
                  {item.title}
                </div>

                <div className="mt-1.5 font-mono text-[11px] text-[#7C849B]">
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
