import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { CommandPalette } from './CommandPalette';
import { PrimaryNavSidebar } from './PrimaryNavSidebar';
import { SecondarySidebar } from './SecondarySidebar';
import { TopControlBar } from './TopControlBar';

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const isLiveTail = location.pathname.startsWith('/live-tail');

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#181A24] text-[#F3F5F8]">
      {/* Better Stack Dual-Expanded Left Sidebars */}
      <PrimaryNavSidebar />
      <SecondarySidebar />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopControlBar />

        <main
          className={`flex-1 overflow-y-auto overflow-x-hidden ${
            isLiveTail ? 'p-0' : 'px-6 py-5'
          }`}
        >
          <div className={isLiveTail ? 'w-full' : 'mx-auto w-full max-w-[1440px]'}>
            {children}

            {!isLiveTail && (
              <footer className="mt-8 flex justify-center pb-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.065] bg-[#1D1F2B] px-3.5 py-1.5 text-[11.5px] text-[#9CA3B8]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  <span>
                    RecallOps Immunity Mesh · Bank{' '}
                    <span className="font-mono text-[#818CF8]">
                      sre_checkout_api
                    </span>{' '}
                    · Band AI + Hindsight
                  </span>
                </div>
              </footer>
            )}
          </div>
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
