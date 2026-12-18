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
      className="flex flex-col rounded-[2px] border border-white/[0.08] bg-[#111113]"
    >
      {/* Header matching Render Event Timeline */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1E1E22] px-4 py-3">
        <h2 className="text-[14px] font-medium text-[#FAFAFA]">
          Event timeline
        </h2>
        <span className="rounded-[2px] border border-[#262629] bg-[#141417] px-2 py-0.5 font-mono text-[10.5px] text-[#A1A1AA]">
          {loading ? '...' : `${openCount} active · ${items.length}`}
        </span>
      </div>

      {/* Divided Hairline Event Rows */}
      <div>
        {loading ? (
          <div className="space-y-2 p-3">
            <div className="h-12 animate-pulse rounded-[2px] bg-[#161619]" />
            <div className="h-12 animate-pulse rounded-[2px] bg-[#161619]/70" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-3">
            <div className="grid-bg card-grid space-y-3 rounded-[3px] border border-dashed border-white/[0.12] bg-[#111113] p-4 text-center">
              <div className="text-[12.5px] font-medium text-[#FAFAFA]">
                {q ? `No incidents match "${searchQuery.trim()}".` : 'All monitored systems healthy'}
              </div>
              <p className="text-[11.5px] text-[#71717A]">
                Link a live website or send a real alert webhook to populate the event timeline.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/targets')}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-[#8B5CF6]/40 bg-[#7C3AED] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#8B5CF6]"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Connect Live Site</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#1E1E22]">
            {items.map((item) => {
              const isSelected = selectedId === item.id;
              const isOpen = item.status === 'open' || item.status === 'investigating';

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  layout
                  onClick={() => onSelect(item.id)}
                  className={`flex w-full cursor-pointer items-start justify-between gap-2.5 px-4 py-3 text-left transition-colors duration-100 ${
                    isSelected
                      ? 'border-l-2 border-l-[#A855F7] bg-[#16161B]'
                      : 'hover:bg-[#141418]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-[#8E8E93]">
                      <span>{item.timestamp.slice(11, 19)} UTC</span>
                      <span className="text-[#52525B]">·</span>
                      <span className="text-[#A78BFA]">{item.id}</span>
                    </div>
                    <div className="mt-1 line-clamp-2 text-[12.5px] font-medium leading-snug text-[#FAFAFA]">
                      {item.title}
                    </div>
                    <div className="mt-1 font-mono text-[10.5px] text-[#71717A]">
                      {item.service} · {isOpen ? 'Investigating' : `${item.mttrMinutes || 1}m MTTR`}
                    </div>
                  </div>

                  <span
                    className={`mt-0.5 shrink-0 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] ${
                      isOpen
                        ? 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5]'
                        : 'border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]'
                    }`}
                  >
                    {isOpen ? 'SEV-1' : item.status === 'mitigated' ? 'IMMUNE' : 'OK'}
                  </span>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
