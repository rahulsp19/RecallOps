import { useState } from 'react';
import {
  Activity,
  Bell,
  Blocks,
  BookOpen,
  Brain,
  Command,
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { STAGE_CONFIGS, STAGE_ORDER } from '../../config/navigation';
import { useDemoState } from '../../context/DemoStateContext';

export function PrimaryNavSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    stage,
    setStage,
    serviceHealth,
    simulatedIncident,
    setCommandPaletteOpen,
  } = useDemoState();

  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const stageMeta = STAGE_CONFIGS[stage];
  const isHealthy = serviceHealth === 'Healthy' || simulatedIncident.resolution === 'mitigated';

  const isPath = (prefix: string) =>
    location.pathname === prefix || location.pathname.startsWith(`${prefix}/`);

  const nextStage = () => {
    const idx = STAGE_ORDER.indexOf(stage);
    setStage(STAGE_ORDER[(idx + 1) % STAGE_ORDER.length]);
  };

  return (
    <aside
      aria-label="Primary Better Stack navigation"
      className={`relative z-30 flex h-full shrink-0 flex-col justify-between border-r border-white/[0.065] bg-[#1D1F2B] transition-[width] duration-200 select-none ${
        collapsed ? 'w-[54px]' : 'w-[192px]'
      }`}
    >
      {/* Top: Brand + Product Nav */}
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Brand Header */}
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

        {/* Navigation Links matching Better Stack AI SRE screenshot */}
        <div className="flex-1 space-y-4 overflow-y-auto px-2 py-1.5">
          {/* Top Featured Item: AI SRE */}
          <NavLink
            to="/war-room"
            title="AI SRE War Room"
            className={`flex items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors ${
              isPath('/war-room')
                ? 'bg-[#282B3B] font-medium text-[#F3F5F8]'
                : 'text-[#9CA3B8] hover:bg-[#242736] hover:text-[#F3F5F8]'
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] ${
                isPath('/war-room')
                  ? 'bg-[#F3F5F8] text-[#181A24]'
                  : 'text-[#7C849B]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
            </span>
            {!collapsed && <span className="truncate">AI SRE</span>}
          </NavLink>

          {/* Group: Core Mesh */}
          <div>
            {!collapsed && (
              <div className="mb-1 px-2 text-[11px] font-medium text-[#7C849B]">
                Core Mesh
              </div>
            )}
            <div className="space-y-0.5">
              <NavLink
                to="/memory-bank"
                title="Hindsight Memory"
                className={`flex items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors ${
                  isPath('/memory-bank')
                    ? 'bg-[#282B3B] font-medium text-[#F3F5F8]'
                    : 'text-[#9CA3B8] hover:bg-[#242736] hover:text-[#F3F5F8]'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] ${
                    isPath('/memory-bank')
                      ? 'bg-[#F3F5F8] text-[#181A24]'
                      : 'text-[#7C849B]'
                  }`}
                >
                  <Brain className="h-3.5 w-3.5" strokeWidth={1.85} />
                </span>
                {!collapsed && <span className="truncate">Hindsight Memory</span>}
              </NavLink>

              <NavLink
                to="/runbooks"
                title="Living Runbooks"
                className={`flex items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors ${
                  isPath('/runbooks')
                    ? 'bg-[#282B3B] font-medium text-[#F3F5F8]'
                    : 'text-[#9CA3B8] hover:bg-[#242736] hover:text-[#F3F5F8]'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] ${
                    isPath('/runbooks')
                      ? 'bg-[#F3F5F8] text-[#181A24]'
                      : 'text-[#7C849B]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" strokeWidth={1.85} />
                </span>
                {!collapsed && <span className="truncate">Living Runbooks</span>}
              </NavLink>
            </div>
          </div>

          {/* Group: Observability */}
          <div>
            {!collapsed && (
              <div className="mb-1 px-2 text-[11px] font-medium text-[#7C849B]">
                Observability
              </div>
            )}
            <div className="space-y-0.5">
              <NavLink
                to="/incidents"
                title="Incidents"
                className={`flex items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors ${
                  isPath('/incidents')
                    ? 'bg-[#282B3B] font-medium text-[#F3F5F8]'
                    : 'text-[#9CA3B8] hover:bg-[#242736] hover:text-[#F3F5F8]'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] ${
                    isPath('/incidents')
                      ? 'bg-[#F3F5F8] text-[#181A24]'
                      : 'text-[#7C849B]'
                  }`}
                >
                  <Activity className="h-3.5 w-3.5" strokeWidth={1.85} />
                </span>
                {!collapsed && <span className="truncate">Incidents</span>}
              </NavLink>

              <NavLink
                to="/live-tail"
                title="Telemetry"
                className={`flex items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors ${
                  isPath('/live-tail')
                    ? 'bg-[#282B3B] font-medium text-[#F3F5F8]'
                    : 'text-[#9CA3B8] hover:bg-[#242736] hover:text-[#F3F5F8]'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] ${
                    isPath('/live-tail')
                      ? 'bg-[#F3F5F8] text-[#181A24]'
                      : 'text-[#7C849B]'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" strokeWidth={1.85} />
                </span>
                {!collapsed && <span className="truncate">Telemetry</span>}
              </NavLink>

              <NavLink
                to="/learning-curve"
                title="Learning Curve"
                className={`flex items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors ${
                  isPath('/learning-curve')
                    ? 'bg-[#282B3B] font-medium text-[#F3F5F8]'
                    : 'text-[#9CA3B8] hover:bg-[#242736] hover:text-[#F3F5F8]'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] ${
                    isPath('/learning-curve')
                      ? 'bg-[#F3F5F8] text-[#181A24]'
                      : 'text-[#7C849B]'
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.85} />
                </span>
                {!collapsed && <span className="truncate">Learning Curve</span>}
              </NavLink>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Utility Stack matching Better Stack screenshot */}
      <div className="space-y-1 px-2 pb-2.5">
        <NavLink
          to="/integrations"
          title="Integrations & MCP"
          className={`flex items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-[12.5px] transition-colors ${
            isPath('/integrations')
              ? 'bg-[#282B3B] font-medium text-[#F3F5F8]'
              : 'text-[#9CA3B8] hover:bg-[#242736] hover:text-[#F3F5F8]'
          }`}
        >
          <Blocks className="h-4 w-4 shrink-0 text-[#7C849B]" />
          {!collapsed && <span className="truncate">Integrations</span>}
        </NavLink>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((p) => !p)}
            title="Notifications"
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-left text-[12.5px] text-[#9CA3B8] transition-colors hover:bg-[#242736] hover:text-[#F3F5F8]"
          >
            <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
              <Bell className="h-4 w-4 text-[#7C849B]" />
              {!isHealthy && (
                <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
              )}
            </span>
            {!collapsed && <span className="truncate">Notifications</span>}
          </button>

          {notifOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setNotifOpen(false)}
              />
              <div className="absolute bottom-0 left-full z-50 ml-2 w-72 rounded-[10px] border border-white/[0.1] bg-[#202230] p-3 shadow-2xl">
                <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#9CA3B8]">
                  <span>Alert Stream</span>
                  <span className="font-mono text-[#818CF8]">checkout-api</span>
                </div>
                <div className="space-y-2 text-[12px]">
                  <div className="rounded-[6px] border border-white/[0.065] bg-[#181A24] p-2">
                    <div className="font-mono text-[11px] text-[#F3F5F8]">
                      INC-016 · {stageMeta.shortTag}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#9CA3B8]">
                      504 Gateway Timeout post deploy-441 ({stageMeta.mttr})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/war-room');
                    }}
                    className="w-full cursor-pointer rounded-[6px] bg-[#5E6CE0] py-1.5 text-center text-[11.5px] font-medium text-[#F3F5F8] hover:bg-[#6D7BEE]"
                  >
                    Open #sev1-war-room
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Command palette (⌘K)"
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-left text-[12.5px] text-[#9CA3B8] transition-colors hover:bg-[#242736] hover:text-[#F3F5F8]"
        >
          <Command className="h-4 w-4 shrink-0 text-[#7C849B]" />
          {!collapsed && <span className="truncate">Command palette</span>}
        </button>

        <button
          type="button"
          onClick={nextStage}
          title="Cycle Demo Stage (OFF → Learning → Immunity)"
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-left text-[12.5px] text-[#9CA3B8] transition-colors hover:bg-[#242736] hover:text-[#F3F5F8]"
        >
          <Settings className="h-4 w-4 shrink-0 text-[#7C849B]" />
          {!collapsed && (
            <span className="truncate">Stage: {stageMeta.shortTag}</span>
          )}
        </button>

        {/* Bottom Service/Team Footer */}
        <div className="mt-2 border-t border-white/[0.06] pt-2.5">
          <div className="flex items-center gap-2.5 px-1.5">
            <span className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border border-white/[0.1] bg-[#282B3B] text-[10px] font-semibold text-[#F3F5F8]">
              RO
              <span
                className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full ring-2 ring-[#1D1F2B]"
                style={{ backgroundColor: isHealthy ? '#10B981' : '#EF4444' }}
              />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-[12px] font-medium text-[#F3F5F8]">
                  checkout-api
                </div>
                <div className="truncate font-mono text-[10px] text-[#7C849B]">
                  k8s-prod-us-east
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
