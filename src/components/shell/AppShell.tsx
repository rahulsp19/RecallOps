import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { CommandPalette } from './CommandPalette';
import { PrimaryNavSidebar } from './PrimaryNavSidebar';
import { TopControlBar } from './TopControlBar';

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const isLiveTail = location.pathname.startsWith('/live-tail');

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0b0b0c] text-[#FAFAFA]">
      {/* Clean Single Left Sidebar */}
      <PrimaryNavSidebar />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#0b0b0c]">
        <TopControlBar />

        <div className="grid-bg grid-bg--major relative flex flex-1 flex-col overflow-hidden">
          <div aria-hidden="true" className="grid-glow pointer-events-none absolute inset-0" />
          <div aria-hidden="true" className="grid-grain" />

          <main
            className={`relative z-10 flex-1 overflow-y-auto overflow-x-hidden ${
              isLiveTail ? 'p-0' : 'px-6 py-5'
            }`}
          >
            <div className={isLiveTail ? 'w-full' : 'mx-auto w-full max-w-[1440px]'}>
              {children}
            </div>
          </main>
        </div>
      </div>

      <CommandPalette />
    </div>
  );
}
