import { motion } from 'framer-motion';
import { AlertTriangle, Check, Globe } from 'lucide-react';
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
      aria-label="Event timeline"
      className="flex flex-col rounded-[2px] border border-[#4D4D4D] bg-[#0D0D0D]"
    >
      {/* Header matching Render Event timeline */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1D1D1D] px-4 py-3.5">
        <h2 className="font-display text-[15px] font-medium text-[#FAFAFA]">
          Event timeline
        </h2>
        <span className="rounded-[2px] border border-[#2C2C2C] bg-[#141414] px-2 py-0.5 font-mono text-[10.5px] text-[#A1A1AA]">
          {loading ? '...' : `${openCount} active · ${items.length}`}
        </span>
      </div>

      {/* Render Date Divider Header */}
      {items.length > 0 && (
        <div className="border-b border-[#1D1D1D] px-4 py-2 font-mono text-[11px] font-medium text-[#FAFAFA]">
          Recent Activity
        </div>
      )}

      {/* Divided Hairline Event Rows */}
      <div>
        {loading ? (
          <div className="space-y-2 p-3">
            <div className="h-11 animate-pulse rounded-[2px] bg-[#141414]" />
            <div className="h-11 animate-pulse rounded-[2px] bg-[#141414]/70" />
          </div>
        ) : items.length === 0 ? (
          <div className="space-y-3 p-5 text-center">
            <div className="text-[12.5px] font-medium text-[#FAFAFA]">
              {q ? `No events match "${searchQuery.trim()}".` : 'All monitored systems healthy'}
            </div>
            <p className="text-[11.5px] text-[#71717A]">
              Connect a website in Live Sites to stream live incidents into the timeline.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => navigate('/targets')}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-[#8A05FF]/60 bg-[#2A0052] px-3 py-1.5 text-[11.5px] font-medium text-[#FAFAFA] transition-colors duration-100 hover:bg-[#3B0764]"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Connect Live Site</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#1D1D1D]">
            {items.map((item) => {
              const isSelected = selectedId === item.id;
              const isOpen = item.status === 'open' || item.status === 'investigating';

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  layout
                  transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
                  onClick={() => onSelect(item.id)}
                  className={`flex w-full cursor-pointer items-start justify-between gap-2.5 px-4 py-3 text-left transition-colors duration-100 ${
                    isSelected
                      ? 'border-l-2 border-l-[#8A05FF] bg-[#141414]'
                      : 'hover:bg-[#141414]/80'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-[#8E8E93]">
                      <span>{item.timestamp.slice(11, 19)}</span>
                      <span className="text-[#52525B]">·</span>
                      <span className="text-[#BD9EDD]">{item.id}</span>
                    </div>
                    <div className="mt-1 line-clamp-2 text-[12px] font-normal leading-snug text-[#FAFAFA]">
                      {item.title}
                    </div>
                    <div className="mt-1 font-mono text-[10.5px] text-[#71717A]">
                      {item.service} · {isOpen ? 'Investigating' : `${item.mttrMinutes || 1}m MTTR`}
                    </div>
                  </div>

                  {/* Render-style small square status badge on right (#006D4C or crimson) */}
                  <span
                    title={isOpen ? item.severity : 'Mitigated'}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border ${
                      isOpen
                        ? 'border-[#7F1D1D] bg-[#2B1014] text-[#FCA5A5]'
                        : 'border-[#006D4C] bg-[#006D4C]/25 text-[#34D399]'
                    }`}
                  >
                    {isOpen ? (
                      <AlertTriangle className="h-3 w-3" />
                    ) : (
                      <Check className="h-3 w-3" />
                    )}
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
