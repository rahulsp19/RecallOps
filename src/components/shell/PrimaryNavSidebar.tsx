import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Blocks,
  Brain,
  Command,
  FileText,
  Globe,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { STAGE_CONFIGS } from '../../config/navigation';
import { useDemoState } from '../../context/DemoStateContext';
import {
  fetchMemoryInspector,
  getApiConnectionStatus,
  probeBackendHealth,
  subscribeApiConnectionStatus,
  type ApiConnectionStatus,
} from '../../services/api';

const MONITOR_ITEMS = [
  { to: '/war-room', label: 'War Room', icon: Sparkles },
  { to: '/targets', label: 'Live Sites', icon: Globe },
  { to: '/live-tail', label: 'Live Logs', icon: FileText },
] as const;

const SYSTEM_ITEMS = [
  { to: '/memory-bank', label: 'Memory Bank', icon: Brain },
  { to: '/integrations', label: 'Integrations', icon: Blocks },
] as const;

export function PrimaryNavSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { stage, extraRetainedCount, setCommandPaletteOpen } = useDemoState();

  const [collapsed, setCollapsed] = useState(false);
  const [apiStatus, setApiStatus] = useState<ApiConnectionStatus>(
    getApiConnectionStatus,
  );
  const [liveStats, setLiveStats] = useState<{
    retained: number;
    confidence: number;
    bankId: string;
  }>({
    retained: 0,
    confidence: stage === 'OFF' ? 0 : 95,
    bankId: 'infra-prod',
  });

  useEffect(() => {
    const unsubscribe = subscribeApiConnectionStatus(setApiStatus);
    void probeBackendHealth();
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    fetchMemoryInspector(stage)
      .then((res) => {
        if (!active) return;
        setLiveStats({
          retained: res.totalRetained,
          confidence:
            stage === 'OFF' ? 0 : Math.min(99, 25 + res.totalRetained * 10),
          bankId: res.bankId,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [stage, extraRetainedCount]);

  const stageMeta = STAGE_CONFIGS[stage];

  const isPath = (prefix: string) =>
    location.pathname === prefix || location.pathname.startsWith(`${prefix}/`);

  const renderGroup = (
    heading: string,
    items: ReadonlyArray<{ to: string; label: string; icon: typeof Sparkles }>,
  ) => (
    <div className="pt-4">
      {!collapsed && (
        <div className="mb-1.5 px-4 font-mono text-[10px] font-medium tracking-[0.09em] text-[#71717A] uppercase">
          {heading}
        </div>
      )}
      <div>
        {items.map(({ to, label, icon: Icon }) => {
          const active = isPath(to);
          return (
            <NavLink
              key={to}
              to={to}
              title={label}
              className={`relative flex items-center gap-2.5 px-4 py-2 text-[13px] transition-colors duration-100 ${
                active
                  ? 'font-medium text-[#FAFAFA]'
                  : 'text-[#A1A1AA] hover:bg-[#1C1C1C] hover:text-[#FAFAFA]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="render-sidebar-pill"
                  transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
                  className="pointer-events-none absolute inset-0 border-l-2 border-[#8A05FF] bg-[#2A0052]"
                />
              )}
              <Icon
                className={`relative z-10 h-4 w-4 shrink-0 ${
                  active ? 'text-[#E9D5FF]' : 'text-[#71717A]'
                }`}
                strokeWidth={1.75}
              />
              {!collapsed && (
                <span className="relative z-10 truncate">{label}</span>
              )}
            </NavLink>
          );
        })}
      </div>
    </div>
  );

  return (
    <aside
      aria-label="Primary RecallOps navigation"
      className={`relative z-30 flex h-full shrink-0 flex-col justify-between border-r border-[#4D4D4D] bg-[#141414] transition-[width] duration-150 ease-out select-none ${
        collapsed ? 'w-[54px]' : 'w-[232px]'
      }`}
    >
      {/* Top: Logo + Context + Render-style Edge-to-Edge Groups */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-[50px] shrink-0 items-center justify-between border-b border-[#242424] px-4">
          <NavLink
            to="/war-room"
            className="flex min-w-0 items-center gap-2 transition-opacity hover:opacity-90"
          >
            {collapsed ? (
              <img
                src="/logos/recallops.svg"
                alt="RecallOps"
                className="h-5 w-5 shrink-0"
              />
            ) : (
              <img
                src="/logos/recallops-wordmark.svg"
                alt="RecallOps"
                className="h-[22px] w-auto shrink-0"
              />
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => setCollapsed((p) => !p)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-[2px] text-[#71717A] transition-colors duration-100 hover:bg-[#1E1E1E] hover:text-[#FAFAFA]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="border-b border-[#242424] px-4 py-3">
            <div className="font-mono text-[10.5px] text-[#71717A]">
              HINDSIGHT BANK
            </div>
            <button
              type="button"
              onClick={() => navigate('/memory-bank')}
              className="mt-1 flex w-full cursor-pointer items-center justify-between text-left"
            >
              <span className="inline-flex items-center gap-1.5 font-mono text-[12.5px] font-medium text-[#FAFAFA]">
                <img
                  src="/logos/hindsight.ico"
                  alt="Hindsight"
                  className="h-3.5 w-3.5 shrink-0 object-contain"
                />
                {liveStats.bankId}
              </span>
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: stageMeta.dotColor }}
              />
            </button>
            <div className="mt-1 flex items-center justify-between font-mono text-[10.5px] text-[#71717A]">
              <span>{liveStats.retained} retained</span>
              <span className="text-[#BD9EDD]">{liveStats.confidence}% conf</span>
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto pb-4">
          {renderGroup('MONITOR', MONITOR_ITEMS)}
          {renderGroup('MEMORY & MESH', SYSTEM_ITEMS)}
        </nav>
      </div>

      {/* Bottom: Minimal Render-style Utility Rows */}
      <div className="border-t border-[#242424] bg-[#141414]">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Command palette (⌘K)"
          className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-[12px] text-[#A1A1AA] transition-colors duration-100 hover:bg-[#1C1C1C] hover:text-[#FAFAFA]"
        >
          <span className="flex items-center gap-2">
            <Command className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
            {!collapsed && <span>Command palette</span>}
          </span>
          {!collapsed && (
            <kbd className="rounded-[2px] border border-[#323232] bg-[#0D0D0D] px-1.5 py-0.5 font-mono text-[9.5px] text-[#A1A1AA]">
              ^ K
            </kbd>
          )}
        </button>

        {!collapsed && (
          <div className="flex items-center justify-between border-t border-[#242424] px-4 py-2 font-mono text-[10px] text-[#71717A]">
            <span>FastAPI</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiStatus === 'online'
                    ? 'bg-[#006D4C]'
                    : apiStatus === 'checking'
                      ? 'bg-[#BD9EDD]'
                      : 'bg-[#EF4444]'
                }`}
              />
              <span
                className={
                  apiStatus === 'online' ? 'text-[#34D399]' : 'text-[#A1A1AA]'
                }
              >
                {apiStatus === 'online'
                  ? 'Live'
                  : apiStatus === 'checking'
                    ? 'Connecting'
                    : 'Offline'}
              </span>
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
