import { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const DISMISS_KEY = 'recallops_toast_dismissed';
export const ALWAYS_DASHBOARD_KEY = 'recallops_always_dashboard';

export function Toast() {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === 'true';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // Ignore storage failures in private windows
    }
  };

  const handleAlwaysDashboard = () => {
    try {
      window.localStorage.setItem(ALWAYS_DASHBOARD_KEY, 'true');
    } catch {
      // Ignore storage failures
    }
    navigate('/war-room');
  };

  return (
    <div
      role="status"
      className="fixed top-[84px] right-4 z-40 hidden w-[300px] rounded-[6px] border border-white/[0.08] bg-[#0f0f11]/95 p-4 shadow-2xl backdrop-blur-md lg:right-6 lg:block"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[13.5px] font-medium text-white">
            Skip this page next time?
          </div>
          <button
            type="button"
            onClick={handleAlwaysDashboard}
            className="group mt-1.5 inline-flex cursor-pointer items-center gap-1 text-[13px] text-[#a99bff] transition-colors hover:text-[#c7bdff]"
          >
            <span>Always open Dashboard</span>
            <ChevronRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-[3px]" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss prompt"
          className="cursor-pointer text-[#6b6b73] transition-colors hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
