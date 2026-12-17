import { useEffect, useState } from 'react';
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

const PRIMARY_ITEMS = [
  {
    to: '/war-room',
    label: 'War Room',
    icon: Sparkles,
  },
  {
    to: '/targets',
    label: 'Live Sites',
    icon: Globe,
  },
  {
    to: '/live-tail',
    label: 'Live Logs',
    icon: FileText,
  },
  {
    to: '/memory-bank',
    label: 'Memory Bank',
    icon: Brain,
  },
  {
    to: '/integrations',
    label: 'Integrations',
    icon: Blocks,
  },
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

  return (
    <aside
      aria-label="Primary RecallOps navigation"
      className={`relative z-30 flex h-full shrink-0 flex-col justify-between border-r border-white/[0.065] bg-[#1D1F2B] transition-[width] duration-200 select-none ${
        collapsed ? 'w-[56px]' : 'w-[216px]'
      }`}
    >
      {/* Top: Brand + 5 Core Links */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-[50px] shrink-0 items-center justify-between px-3">
          <NavLink
            to="/war-room"
            className="flex min-w-0 items-center gap-2 transition-opacity hover:opacity-90"
          >
            <img
              src="/logos/recallops.svg"
              alt="RecallOps"
              className="h-5 w-5 shrink-0 rounded-[4px]"
            />
            {!collapsed && (
              <span className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-[#F3F5F8]">
                RecallOps
              </span>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => setCollapsed((p) => !p)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-[#7C849B] transition-colors hover:bg-[#282B3B] hover:text-[#F3F5F8]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-2">
          {PRIMARY_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = isPath(to);
            return (
              <NavLink
                key={to}
                to={to}
                title={label}
                className={`flex items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-[13px] transition-colors ${
                  active
                    ? 'bg-[#282B3B] font-medium text-[#F3F5F8]'
                    : 'text-[#9CA3B8] hover:bg-[#242736] hover:text-[#F3F5F8]'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] ${
                    active ? 'bg-[#F3F5F8] text-[#181A24]' : 'text-[#7C849B]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
                </span>
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom: Command Palette + Live Hindsight & API Status */}
      <div className="space-y-2 border-t border-white/[0.06] p-2.5">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Command palette (⌘K)"
          className="flex w-full cursor-pointer items-center justify-between rounded-[6px] px-2 py-1.5 text-[12px] text-[#9CA3B8] transition-colors hover:bg-[#242736] hover:text-[#F3F5F8]"
        >
          <span className="flex items-center gap-2">
            <Command className="h-3.5 w-3.5 shrink-0 text-[#7C849B]" />
            {!collapsed && <span>Command palette</span>}
          </span>
          {!collapsed && (
            <span className="rounded border border-white/[0.08] bg-[#181A24] px-1 py-0.5 font-mono text-[9.5px] text-[#9CA3B8]">
              ⌘K
            </span>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={() => navigate('/memory-bank')}
            className="w-full cursor-pointer rounded-[8px] border border-white/[0.07] bg-[#181A24] p-2.5 text-left transition-colors hover:border-white/[0.15]"
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <img
                  src="/logos/hindsight.ico"
                  alt="Hindsight"
                  className="h-3.5 w-3.5 shrink-0 rounded-xs object-contain"
                />
                <span className="truncate font-mono text-[10.5px] font-medium text-[#F3F5F8]">
                  {liveStats.bankId}
                </span>
              </span>
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: stageMeta.dotColor }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#9CA3B8]">
              <span>{liveStats.retained} retained</span>
              <span className="text-[#818CF8]">{liveStats.confidence}% conf</span>
            </div>

            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#242736]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${liveStats.confidence}%`,
                  backgroundColor: stageMeta.dotColor,
                }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-white/[0.05] pt-1.5 font-mono text-[9.5px] text-[#7C849B]">
              <span>API</span>
              <span className="inline-flex items-center gap-1">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    apiStatus === 'online'
                      ? 'bg-[#10B981]'
                      : apiStatus === 'checking'
                        ? 'bg-[#818CF8]'
                        : 'bg-[#EF4444]'
                  }`}
                />
                <span
                  className={
                    apiStatus === 'online' ? 'text-[#10B981]' : 'text-[#9CA3B8]'
                  }
                >
                  {apiStatus === 'online'
                    ? 'FastAPI Live'
                    : apiStatus === 'checking'
                      ? 'Connecting'
                      : 'Backend Offline'}
                </span>
              </span>
            </div>
          </button>
        )}
      </div>
    </aside>
  );
}
