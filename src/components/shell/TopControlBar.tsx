import { useEffect, useRef } from 'react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { NAV_SECTIONS } from '../../config/navigation';
import { useDemoState } from '../../context/DemoStateContext';

export function TopControlBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const {
    searchQuery,
    setSearchQuery,
    setCommandPaletteOpen,
    serviceHealth,
  } = useDemoState();

  const activeSection =
    NAV_SECTIONS.find(
      (s) =>
        location.pathname === s.path ||
        location.pathname.startsWith(`${s.path}/`),
    ) ?? NAV_SECTIONS[0];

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
    <header className="flex h-[50px] shrink-0 items-center justify-between border-b border-[#4D4D4D] bg-[#0D0D0D]">
      {/* Left: Render Workspace / Section Breadcrumb */}
      <div className="flex h-full min-w-0 flex-1 items-center">
        <div className="hidden h-full items-center gap-2 border-r border-[#242424] px-4 sm:flex">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#38BDF8] font-mono text-[10px] font-semibold text-[#0D0D0D]">
            R
          </span>
          <span className="text-[12.5px] font-medium text-[#FAFAFA]">
            RecallOps
          </span>
        </div>

        <div className="flex min-w-0 items-center gap-1.5 px-4 text-[12.5px]">
          <span className="truncate font-medium text-[#FAFAFA]">
            {activeSection.label}
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
          <span className="truncate text-[#A1A1AA]">
            {activeSection.subtitle}
          </span>
        </div>
      </div>

      {/* Right: Render Segmented Hairline Toolbar Cells */}
      <div className="flex h-full shrink-0 items-center divide-x divide-[#242424]">
        <div className="flex h-full items-center px-3">
          <div className="relative flex w-[180px] items-center sm:w-[220px]">
            <Search
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#71717A]"
              strokeWidth={1.75}
            />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search logs, incidents, or memories"
              className="h-7 w-full rounded-[2px] border border-[#2C2C2C] bg-[#141414] pr-9 pl-8 text-[12px] text-[#FAFAFA] placeholder-[#71717A] transition-colors duration-100 hover:border-[#4D4D4D] focus:border-[#8A05FF] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              title="Command Palette (⌘K)"
              className="absolute right-1 cursor-pointer rounded-[2px] border border-[#323232] bg-[#202020] px-1.5 py-0.5 font-mono text-[9.5px] leading-none text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              ^ K
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/targets')}
          className="flex h-full cursor-pointer items-center gap-1.5 px-3.5 text-[12px] text-[#E4E4E7] transition-colors duration-100 hover:bg-[#161616] hover:text-[#FAFAFA]"
        >
          <Plus className="h-3.5 w-3.5 text-[#A1A1AA]" />
          <span className="hidden sm:inline">Live Site</span>
        </button>

        <div className="flex h-full items-center gap-2 px-3.5 font-mono text-[11px]">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: isHealthy ? '#10B981' : '#EF4444' }}
          />
          <span className={isHealthy ? 'text-[#34D399]' : 'text-[#FCA5A5]'}>
            {serviceHealth}
          </span>
        </div>
      </div>
    </header>
  );
}
