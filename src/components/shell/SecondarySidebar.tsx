import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Blocks,
  BookOpen,
  Brain,
  Hash,
  PanelLeftClose,
  Plus,
  ShieldAlert,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { NAV_SECTIONS, STAGE_CONFIGS } from '../../config/navigation';
import { useDemoState } from '../../context/DemoStateContext';
import {
  fetchMemoryInspector,
  getApiConnectionStatus,
  probeBackendHealth,
  subscribeApiConnectionStatus,
  type ApiConnectionStatus,
} from '../../services/api';
import type { SubNavItem } from '../../types/shell';

const DOT_COLOR: Record<NonNullable<SubNavItem['statusDot']>, string> = {
  danger: '#EF4444',
  warning: '#F59E0B',
  success: '#10B981',
  memory: '#818CF8',
};

function getSubIcon(id: string) {
  if (id.includes('sev1')) return Hash;
  if (id.includes('patch') || id.includes('reflect')) return Terminal;
  if (id.includes('mcp') || id.includes('band') || id.includes('claude') || id.includes('opencode') || id.includes('hindsight')) {
    return Blocks;
  }
  if (id.includes('guard') || id.includes('directive')) return ShieldAlert;
  if (id.includes('incident') || id.includes('post-mortem')) return Activity;
  if (id.includes('curve') || id.includes('immunity')) return TrendingUp;
  if (id.includes('runbook')) return BookOpen;
  return Brain;
}

export function SecondarySidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    sidebarCollapsed,
    toggleSidebar,
    stage,
    extraRetainedCount,
    simulatedIncident,
    simulateSev1,
  } = useDemoState();

  const activeSection =
    NAV_SECTIONS.find(
      (s) =>
        location.pathname === s.path ||
        location.pathname.startsWith(`${s.path}/`),
    ) ?? NAV_SECTIONS[0];

  const stageMeta = STAGE_CONFIGS[stage];
  const isMitigated = simulatedIncident.resolution === 'mitigated';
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
          confidence: stage === 'OFF' ? 0 : Math.min(99, 25 + res.totalRetained * 10),
          bankId: res.bankId,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [stage, extraRetainedCount]);

  return (
    <AnimatePresence initial={false}>
      {!sidebarCollapsed && (
        <motion.aside
          key="secondary-sidebar"
          aria-label="Module sub-navigation"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="flex h-full w-[196px] shrink-0 flex-col justify-between border-r border-white/[0.065] bg-[#1D1F2B] select-none"
        >
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Module Header matching Better Stack AI SRE secondary sidebar */}
            <div className="flex h-[50px] shrink-0 items-center justify-between px-3.5">
              <span className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-[#F3F5F8]">
                {activeSection.label}
              </span>
              <button
                type="button"
                onClick={toggleSidebar}
                title="Collapse contextual sidebar"
                aria-label="Collapse contextual sidebar"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-[#7C849B] transition-colors hover:bg-[#282B3B] hover:text-[#F3F5F8]"
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Contextual Items */}
            <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-1.5">
              {/* + Simulate SEV-1 matching "+ New chat [Billable]" in Better Stack screenshot */}
              {activeSection.id === 'war-room' && (
                <button
                  type="button"
                  onClick={() => {
                    simulateSev1();
                    navigate('/war-room');
                  }}
                  className="mb-1 flex w-full cursor-pointer items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[12.5px] text-[#9CA3B8] transition-colors hover:bg-[#282B3B] hover:text-[#F3F5F8]"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="h-3.5 w-3.5 text-[#7C849B]" />
                    <span>Simulate SEV-1</span>
                  </span>
                  <span className="rounded border border-white/[0.08] bg-[#242736] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9CA3B8]">
                    SEV-1
                  </span>
                </button>
              )}

              {activeSection.groups.map((group) => (
                <div key={group.heading} className="space-y-0.5 pt-1">
                  {group.items.map((item) => {
                    const Icon = getSubIcon(item.id);
                    let badge = item.monoTag;
                    if (item.id === 'patch-queue' && stage === 'INC_20') {
                      badge = isMitigated ? 'Applied' : '1 diff';
                    }

                    return (
                      <NavLink
                        key={item.id}
                        to={item.path}
                        end={item.path === activeSection.path}
                        className={({ isActive }) =>
                          `flex items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[12.5px] transition-colors duration-150 ${
                            isActive
                              ? 'bg-[#282B3B] font-medium text-[#F3F5F8]'
                              : 'text-[#9CA3B8] hover:bg-[#242736] hover:text-[#F3F5F8]'
                          }`
                        }
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon
                            className="h-3.5 w-3.5 shrink-0 text-[#7C849B]"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="ml-1.5 flex shrink-0 items-center gap-1">
                          {item.statusDot && (
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor: DOT_COLOR[item.statusDot],
                              }}
                            />
                          )}
                          {badge && (
                            <span className="rounded border border-white/[0.08] bg-[#181A24] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9CA3B8]">
                              {badge}
                            </span>
                          )}
                        </span>
                      </NavLink>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          {/* Bottom Hindsight Memory Mini-Status */}
          <div className="border-t border-white/[0.06] p-2.5">
            <div className="rounded-[8px] border border-white/[0.07] bg-[#181A24] p-2.5">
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
                <span className="text-[#818CF8]">
                  {liveStats.confidence}% conf
                </span>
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

              <div
                title="FastAPI backend status"
                className="mt-2 flex items-center justify-between border-t border-white/[0.05] pt-1.5 font-mono text-[9.5px] text-[#7C849B]"
              >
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
                      apiStatus === 'online'
                        ? 'text-[#10B981]'
                        : 'text-[#9CA3B8]'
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
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
