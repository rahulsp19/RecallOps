import { useEffect, useRef } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { NAV_SECTIONS } from '../../config/navigation';
import { useDemoState } from '../../context/DemoStateContext';

export function TopControlBar() {
  const location = useLocation();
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
    <header className="flex h-[50px] shrink-0 items-center justify-between gap-2.5 border-b border-white/[0.065] bg-[#181A24] px-4">
      {/* Left: Simple Page Title + Status */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px]">
        <span className="truncate font-semibold text-[#F3F5F8]">
          {activeSection.label}
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#7C849B]" />
        <span className="truncate text-[12.5px] text-[#9CA3B8]">
          {activeSection.subtitle}
        </span>
        <span
          className={`ml-1.5 hidden items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium sm:inline-flex ${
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

      {/* Right: Search + ⌘K */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="relative flex w-[200px] items-center sm:w-[240px]">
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
      </div>
    </header>
  );
}
