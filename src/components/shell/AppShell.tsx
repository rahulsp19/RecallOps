import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { CommandPalette } from './CommandPalette';
import { PrimaryNavSidebar } from './PrimaryNavSidebar';
import { TopControlBar } from './TopControlBar';

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const isLiveTail = location.pathname.startsWith('/live-tail');

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#09090B] text-[#FAFAFA]">
      {/* Clean Single Left Sidebar */}
      <PrimaryNavSidebar />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopControlBar />

        <main
          className={`flex-1 overflow-y-auto overflow-x-hidden ${
            isLiveTail ? 'p-0' : 'px-7 py-6'
          }`}
        >
          <div className={isLiveTail ? 'w-full' : 'mx-auto w-full max-w-[1440px]'}>
            {children}
          </div>
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
