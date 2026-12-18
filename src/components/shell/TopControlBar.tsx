import { useEffect, useRef } from 'react';
import { ChevronRight, LogOut, Search } from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { NAV_SECTIONS } from '../../config/navigation';
import { useDemoState } from '../../context/DemoStateContext';

export function TopControlBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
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
    <header className="flex h-[50px] shrink-0 items-center justify-between gap-2.5 border-b border-[#232329] bg-[#09090B] px-4">
      {/* Left: Simple Page Title + Status */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px]">
        <span className="truncate font-semibold text-[#FAFAFA]">
          {activeSection.label}
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
        <span className="truncate text-[12.5px] text-[#A1A1AA]">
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
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#71717A]"
            strokeWidth={1.75}
          />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search logs, incidents..."
            aria-label="Search logs, incidents, or memories"
            className="h-7 w-full rounded-[3px] border border-[#232329] bg-[#111114] pr-8 pl-8 text-[12px] text-[#FAFAFA] placeholder-[#71717A] transition-colors hover:border-white/[0.15] focus:border-[rgba(139,92,246,0.55)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            title="Command Palette (⌘K)"
            className="absolute right-1 cursor-pointer rounded border border-[#232329] bg-[#09090B] px-1 py-0.5 font-mono text-[9.5px] leading-none text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            ⌘K
          </button>
        </div>

        {user ? (
          <div className="flex items-center gap-1.5 rounded-[3px] border border-[#232329] bg-[#111114] px-2.5 py-1">
            <FaGithub className="h-3.5 w-3.5 text-[#FAFAFA]" />
            <span className="font-mono text-[11px] text-[#FAFAFA]">
              @{user.login}
            </span>
            <button
              type="button"
              onClick={() => {
                signOut();
                navigate('/login');
              }}
              title="Sign out"
              aria-label="Sign out"
              className="ml-1 cursor-pointer text-[#71717A] transition-colors hover:text-[#FAFAFA]"
            >
              <LogOut className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#232329] bg-[#111114] px-2.5 text-[11.5px] font-medium text-[#FAFAFA] transition-colors hover:border-white/[0.18]"
          >
            <FaGithub className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign in</span>
          </button>
        )}
      </div>
    </header>
  );
}
