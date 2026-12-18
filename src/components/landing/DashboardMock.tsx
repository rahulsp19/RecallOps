import { useEffect, useState } from 'react';
import {
  Bot,
  Box,
  Check,
  ChevronRight,
  Clock,
  Database,
  Globe,
  Layers,
  Loader2,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Server,
  SkipForward,
  Workflow,
} from 'lucide-react';
import {
  HERO_DASHBOARD_SERVICES,
  HERO_TERMINAL_LOGS,
  type DashboardServiceNode,
} from '../../data/landingContent';

function ServiceIcon({ kind }: { kind: DashboardServiceNode['icon'] }) {
  const cls = 'h-4 w-4 shrink-0 text-[#b4b4bb]';
  switch (kind) {
    case 'globe':
      return <Globe className={cls} />;
    case 'server':
      return <Server className={cls} />;
    case 'bot':
      return <Bot className={cls} />;
    case 'workflow':
      return <Workflow className={cls} />;
    case 'db':
      return <Database className={cls} />;
    case 'box':
      return <Box className={cls} />;
    case 'clock':
      return <Clock className={cls} />;
    case 'lock':
      return <Lock className={cls} />;
    default:
      return <Layers className={cls} />;
  }
}

export function DashboardMock() {
  const [visibleLines, setVisibleLines] = useState(2);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setVisibleLines((prev) =>
        prev >= HERO_TERMINAL_LOGS.length ? 2 : prev + 1,
      );
    }, 1800);
    return () => window.clearInterval(id);
  }, [paused]);

  const progressSteps = 4;
  const activeStep = Math.min(
    progressSteps - 1,
    Math.floor((visibleLines - 1) / 1.5),
  );

  return (
    <div className="relative mt-12 overflow-hidden rounded-t-[8px] border border-b-0 border-white/[0.1] bg-[#111113]">
      {/* Deep Violet Grainy Gradient Mesh */}
      <div className="landing-violet-mesh pointer-events-none absolute inset-0" />
      <div className="landing-grain absolute inset-0" />

      {/* Content */}
      <div className="relative z-10 px-6 pt-5 pb-8 sm:px-8">
        {/* Breadcrumb */}
        <div className="mb-5 flex items-center gap-2 text-[13px] text-[#e4e4e7]">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/25 text-[9px] text-[#b4b4bb]">
            A
          </span>
          <span className="font-medium text-white">Acme</span>
          <ChevronRight className="h-3.5 w-3.5 text-[#6b6b73]" />
          <span className="inline-flex items-center gap-1.5 text-[#e4e4e7]">
            <RefreshCw className="h-3.5 w-3.5 text-[#b4b4bb]" />
            <span>Production</span>
          </span>
        </div>

        {/* Main Split: 3x3 Service Mesh + Terminal Panel */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.45fr_1fr] xl:items-start">
          {/* 3x3 Connected Service Cards */}
          <div className="relative grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
            {HERO_DASHBOARD_SERVICES.map((svc, idx) => {
              const showHorizontalConnector = idx % 3 !== 2;
              return (
                <div key={svc.id} className="relative">
                  {svc.isNew && (
                    <span className="absolute -top-2.5 left-2 z-20 rounded-[3px] border border-[#5b3cf0]/60 bg-[#32218c] px-1.5 py-[1px] text-[10px] font-medium text-[#e9d5ff]">
                      New
                    </span>
                  )}

                  {showHorizontalConnector && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 -right-8 hidden h-px w-8 bg-white/[0.16] sm:block"
                    />
                  )}

                  <div
                    className={`relative flex items-start justify-between gap-2 rounded-[6px] border p-3.5 backdrop-blur-sm transition-colors ${
                      svc.highlight
                        ? 'border-[#7a5cff] bg-[#161522]/90'
                        : 'border-white/[0.1] bg-[#111113]/85 hover:border-white/[0.18]'
                    } ${svc.dimmed ? 'opacity-45' : ''}`}
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="mt-0.5">
                        <ServiceIcon kind={svc.icon} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[13.5px] font-medium text-white">
                          {svc.title}
                        </div>
                        <div className="truncate text-[12px] text-[#9e9ea7]">
                          {svc.subtitle}
                        </div>
                      </div>
                    </div>

                    {svc.status === 'live' && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-[3px] bg-[rgba(46,204,143,0.15)] px-1.5 py-0.5 text-[11px] font-medium text-[#2ecc8f]">
                        <Check className="h-3 w-3" />
                        Live
                      </span>
                    )}

                    {svc.status === 'deploying' && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-[3px] bg-[#5b3cf0]/30 px-1.5 py-0.5 text-[11px] font-medium text-[#c4b5fd]">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Deploying
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Live Terminal Panel */}
          <div className="overflow-hidden rounded-[6px] border border-white/[0.12] bg-[#0d0d0f]">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5 font-mono text-[12.5px]">
              <span className="text-[#b4b4bb]">
                Agents <span className="text-[#6b6b73]">·</span> deploy 9c04e7b
              </span>
              <span className="inline-flex items-center gap-1.5 text-[12px] text-[#b4b4bb]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#a99bff]" />
                <span>Deploying</span>
              </span>
            </div>

            <div className="min-h-[175px] py-3 font-mono text-[12.5px] leading-6">
              {HERO_TERMINAL_LOGS.slice(0, visibleLines).map((line, i) => {
                const isActive = i === visibleLines - 1;
                return (
                  <div
                    key={line}
                    className={`px-4 py-0.5 transition-colors ${
                      isActive
                        ? 'border-l-2 border-[#5b3cf0] bg-[#191826] text-white'
                        : 'border-l-2 border-transparent text-[#b4b4bb]'
                    }`}
                  >
                    {line}
                  </div>
                );
              })}
            </div>

            {/* Bottom Segmented Stepper */}
            <div className="flex items-center gap-2.5 border-t border-white/[0.08] px-3.5 py-2.5">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play log stream' : 'Pause log stream'}
                className="cursor-pointer text-[#6b6b73] transition-colors hover:text-white"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>

              <div className="grid flex-1 grid-cols-4 gap-1.5">
                {Array.from({ length: progressSteps }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-[3px] rounded-full transition-colors ${
                      idx <= activeStep ? 'bg-[#a99bff]' : 'bg-white/[0.12]'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setVisibleLines((p) =>
                    p >= HERO_TERMINAL_LOGS.length ? 2 : p + 1,
                  )
                }
                aria-label="Next log step"
                className="cursor-pointer text-[#6b6b73] transition-colors hover:text-white"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Seamless Crop Fade matching Screenshot 1 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-20 bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/75 to-transparent"
      />
    </div>
  );
}
