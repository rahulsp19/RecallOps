import { useEffect, useRef } from 'react';
import {
  ChevronRight,
  PanelLeftOpen,
  Search,
  Zap,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  NAV_SECTIONS,
  STAGE_CONFIGS,
  STAGE_ORDER,
} from '../../config/navigation';
import { useDemoState } from '../../context/DemoStateContext';

export function TopControlBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const {
    stage,
    setStage,
    sidebarCollapsed,
    toggleSidebar,
    searchQuery,
    setSearchQuery,
    setCommandPaletteOpen,
    simulateSev1,
    serviceHealth,
  } = useDemoState();

  const activeSection =
    NAV_SECTIONS.find(
      (s) =>
        location.pathname === s.path ||
        location.pathname.startsWith(`${s.path}/`),
    ) ?? NAV_SECTIONS[0];

  const activeSubItem = activeSection.groups
    .flatMap((g) => g.items)
    .find((item) => item.path === location.pathname);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === '/' && !isTyping && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isHealthy = serviceHealth === 'Healthy';

  return (
    <header className="flex h-[50px] shrink-0 items-center justify-between gap-2.5 border-b border-white/[0.065] bg-[#181A24] px-4">
      {/* Left: Reopen Secondary Sidebar + Better Stack Breadcrumb */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {sidebarCollapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            title="Expand module sidebar"
            aria-label="Expand module sidebar"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-white/[0.08] bg-[#202230] text-[#9CA3B8] transition-colors hover:border-white/[0.16] hover:text-[#F3F5F8]"
          >
            <PanelLeftOpen className="h-3.5 w-3.5" />
          </button>
        )}

        <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <span className="truncate font-medium text-[#9CA3B8]">
            {activeSection.label}
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#7C849B]" />
          <span className="truncate font-mono text-[12px] font-medium text-[#F3F5F8]">
            {activeSubItem?.label ?? activeSection.subtitle}
          </span>
          <span
            className={`ml-1 hidden items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium min-[1360px]:inline-flex ${
              isHealthy
                ? 'border-[rgba(16,185,129,0.3)] bg-[rgba(16,185,129,0.10)] text-[#10B981]'
                : 'border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.12)] text-[#EF4444]'
            }`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: isHealthy ? '#10B981' : '#EF4444' }}
            />
            {serviceHealth}
          </span>
        </div>
      </div>

      {/* Right: Search + 3-Stage Learning Curve Switcher + Better Stack Indigo CTA */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="relative flex w-[140px] items-center min-[1380px]:w-[205px]">
          <Search
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#7C849B]"
            strokeWidth={1.75}
          />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search logs, incidents..."
            aria-label="Search logs, incidents, or memories"
            className="h-7 w-full rounded-[6px] border border-white/[0.08] bg-[#202230] pr-8 pl-8 text-[12px] text-[#F3F5F8] placeholder-[#7C849B] transition-colors hover:border-white/[0.15] focus:border-[rgba(94,108,224,0.55)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            title="Command Palette (⌘K)"
            className="absolute right-1 cursor-pointer rounded border border-white/[0.08] bg-[#181A24] px-1 py-0.5 font-mono text-[9.5px] leading-none text-[#9CA3B8] hover:text-[#F3F5F8]"
          >
            ⌘K
          </button>
        </div>

        {/* 3-Stage Learning Switcher */}
        <div
          role="tablist"
          aria-label="Demo interaction stage"
          className="flex shrink-0 items-center gap-0.5 rounded-[6px] border border-white/[0.08] bg-[#202230] p-0.5"
        >
          {STAGE_ORDER.map((id) => {
            const cfg = STAGE_CONFIGS[id];
            const active = stage === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                title={cfg.label}
                aria-selected={active}
                onClick={() => setStage(id)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-[5px] px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'border border-white/[0.1] bg-[#282B3B] text-[#F3F5F8]'
                    : 'border border-transparent text-[#9CA3B8] hover:text-[#F3F5F8]'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: cfg.dotColor }}
                />
                <span className="hidden min-[1400px]:inline">{cfg.label}</span>
                <span className="min-[1400px]:hidden">{cfg.compactLabel}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            simulateSev1();
            navigate('/war-room');
          }}
          className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] border border-white/[0.1] bg-[#5E6CE0] px-2.5 text-[12px] font-medium whitespace-nowrap text-[#F3F5F8] transition-colors hover:bg-[#6D7BEE] active:scale-[0.98]"
        >
          <Zap className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          <span>Simulate SEV-1</span>
        </button>
      </div>
    </header>
  );
}
