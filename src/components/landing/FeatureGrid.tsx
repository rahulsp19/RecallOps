import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Info, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FEATURE_PARAGRAPH } from '../../data/landingContent';

function ScrollFadeParagraph() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const maskOpacity = useTransform(scrollYProgress, [0, 0.45, 1], [0.55, 1, 0.65]);

  return (
    <motion.div ref={ref} style={{ opacity: maskOpacity }} className="relative">
      <p
        style={{ fontSize: 'clamp(30px, 3.6vw, 54px)' }}
        className="font-sans font-normal leading-[1.09] tracking-[-0.04em] text-[#8b7bff] [mask-image:linear-gradient(180deg,rgba(0,0,0,1)_38%,rgba(0,0,0,0.08)_100%)]"
      >
        {FEATURE_PARAGRAPH}
      </p>
    </motion.div>
  );
}

export function FeatureGrid() {
  return (
    <section id="features" className="border-t border-white/[0.08] py-[110px] sm:py-[140px]">
      <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-[90px]">
        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{ fontSize: 'clamp(38px, 5vw, 72px)' }}
          className="max-w-[920px] font-sans font-normal leading-[1.02] tracking-[-0.045em] text-white"
        >
          Deploy app and agent
          <br />
          workloads with zero ops
        </motion.h2>

        {/* Outer Hairline 2-Column Divided Grid (no gaps) */}
        <div className="grid-bg grid-bg--major relative mt-14 grid grid-cols-1 divide-y divide-white/[0.08] border border-white/[0.08] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <div aria-hidden="true" className="grid-glow pointer-events-none absolute inset-0" />
          <div aria-hidden="true" className="grid-grain" />
          {/* ROW 1 LEFT: Scroll-Faded Lavender Statement */}
          <div className="flex min-h-[520px] items-center border-b border-white/[0.08] p-8 sm:p-14 lg:min-h-[680px]">
            <ScrollFadeParagraph />
          </div>

          {/* ROW 1 RIGHT: Full-Stack Previews */}
          <div className="relative flex min-h-[520px] flex-col justify-between overflow-hidden border-b border-white/[0.08] p-8 sm:p-14 lg:min-h-[680px]">
            <div
              aria-hidden="true"
              className="grid-bg card-grid pointer-events-none absolute inset-x-0 bottom-0 h-[360px]"
            />
            <div className="relative z-10 max-w-[540px]">
              <h3 className="text-[30px] font-normal leading-[1.12] tracking-[-0.03em] text-white sm:text-[36px]">
                Full-stack previews for every pull request
              </h3>
              <p className="mt-3.5 text-[17px] leading-[1.55] text-[#b4b4bb]">
                Iterate quickly with ephemeral previews of your entire application
                architecture and Hindsight guards for every change.
              </p>
              <Link
                to="/targets"
                className="group mt-4 inline-flex items-center gap-1.5 text-[15px] text-[#a99bff] hover:text-[#c7bdff]"
              >
                <span>Preview environment docs</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
              </Link>
            </div>

            <div className="relative z-10 mt-12 flex flex-wrap items-end gap-4">
              <div className="grid-bg card-grid w-[220px] rounded-[6px] border border-white/[0.1] bg-[#111113]/95 p-3.5">
                <div className="flex items-center justify-between text-[12px] text-[#b4b4bb]">
                  <span>PR #128</span>
                  <span className="text-[#9e9ea7]">Open preview →</span>
                </div>
                <div className="mt-3 font-mono text-[12px] text-[#e4e4e7]">
                  feature/database
                </div>
                <div className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-[#d4d4d8]">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2ecc8f] text-[#0b0b0c]">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                  Checks passed
                </div>
              </div>

              <ArrowRight className="mb-10 hidden h-5 w-5 text-[#9e9ea7] sm:block" />

              <div className="grid-bg card-grid min-w-[235px] flex-1 overflow-hidden rounded-[6px] border border-white/[0.1] bg-[#111113]/95">
                <div className="border-b border-white/[0.08] px-4 py-2.5 font-mono text-[12px] text-[#e4e4e7]">
                  preview-env
                </div>
                <div className="divide-y divide-white/[0.06] font-mono text-[12px]">
                  {[
                    { name: 'web', faded: false },
                    { name: 'api', faded: false },
                    { name: 'database', faded: false },
                    { name: 'workflow', faded: true },
                  ].map((row) => (
                    <div
                      key={row.name}
                      className={`flex items-center justify-between px-4 py-2.5 ${
                        row.faded ? 'opacity-40' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2 text-[#e4e4e7]">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2ecc8f] text-[#0b0b0c]">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                        {row.name}
                      </span>
                      <span className="text-[#9e9ea7]">Available</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ROW 2 LEFT: Load-Based Autoscaling Chart */}
          <div className="relative flex min-h-[520px] flex-col justify-between overflow-hidden border-b border-white/[0.08] p-8 sm:p-14 lg:min-h-[680px]">
            <div
              aria-hidden="true"
              className="grid-bg card-grid pointer-events-none absolute inset-x-0 bottom-0 h-[280px]"
            />
            <div className="relative z-10 max-w-[540px]">
              <h3 className="text-[30px] font-normal leading-[1.12] tracking-[-0.03em] text-white sm:text-[36px]">
                Load-based autoscaling that handles 100x traffic bursts and beyond
              </h3>
              <p className="mt-3.5 text-[17px] leading-[1.55] text-[#b4b4bb]">
                Keep your workloads running smoothly through viral moments,
                seasonal spikes, and launch days without thrashing pools.
              </p>
              <Link
                to="/war-room"
                className="group mt-4 inline-flex items-center gap-1.5 text-[15px] text-[#a99bff] hover:text-[#c7bdff]"
              >
                <span>Autoscaling docs</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
              </Link>

              <div className="mt-8 inline-block rounded-[4px] border border-white/[0.1] bg-[#141416] px-3.5 py-2.5 font-mono text-[11.5px] leading-5 text-[#d4d4d8]">
                <div className="text-[#6b6b73]">INSTANCE TYPE:</div>
                <div>64 CPU</div>
                <div>512GB RAM</div>
              </div>
            </div>

            <div className="landing-grain absolute inset-0 opacity-[0.06]" />
            <svg
              viewBox="0 0 600 180"
              preserveAspectRatio="none"
              className="mt-6 h-[170px] w-[calc(100%+4rem)] -mx-8 sm:w-[calc(100%+7rem)] sm:-mx-14"
            >
              <defs>
                <linearGradient id="autoscale-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7a5cff" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#7a5cff" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path
                d="M 0 140 L 60 140 L 85 108 L 125 140 L 145 140 L 160 120 L 185 145 L 220 145 L 245 110 L 280 95 L 310 112 L 350 96 L 385 65 L 430 100 L 470 98 L 515 48 L 555 96 L 578 96 L 600 18 L 600 180 L 0 180 Z"
                fill="url(#autoscale-fill)"
              />
              <polyline
                fill="none"
                stroke="#8b7bff"
                strokeWidth="1.8"
                points="0,140 60,140 85,108 125,140 145,140 160,120 185,145 220,145 245,110 280,95 310,112 350,96 385,65 430,100 470,98 515,48 555,96 578,96 600,18"
              />
            </svg>
          </div>

          {/* ROW 2 RIGHT: Integrated Logs + Overlapping Memory Chart */}
          <div className="relative flex min-h-[520px] flex-col justify-between overflow-hidden border-b border-white/[0.08] p-8 sm:p-14 lg:min-h-[680px]">
            <div className="relative z-10 max-w-[540px]">
              <h3 className="text-[30px] font-normal leading-[1.12] tracking-[-0.03em] text-white sm:text-[36px]">
                Integrated logs and monitoring for builds, deploys and live services
              </h3>
              <p className="mt-3.5 text-[17px] leading-[1.55] text-[#b4b4bb]">
                See critical metrics for all of your RecallOps infrastructure
                from day zero, and stream telemetry to external tools.
              </p>
              <Link
                to="/live-tail"
                className="group mt-4 inline-flex items-center gap-1.5 text-[15px] text-[#a99bff] hover:text-[#c7bdff]"
              >
                <span>Observability docs</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
              </Link>
            </div>

            <div className="relative mt-10 pb-6">
              <div className="grid-bg card-grid rounded-[6px] border border-white/[0.1] bg-[#111113] p-4">
                <div className="flex items-center gap-3 pb-3">
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-[#e4e4e7]">
                    All logs <ChevronDown className="h-3.5 w-3.5 text-[#9e9ea7]" />
                  </span>
                  <div className="flex flex-1 items-center gap-2 rounded-[4px] border border-white/[0.08] bg-[#161618] px-3 py-1.5 text-[13px] text-[#6b6b73]">
                    <Search className="h-3.5 w-3.5" />
                    <span>Search</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 font-mono text-[12px]">
                  {[
                    { ts: 'Sept 18 18:58:02 PM', op: 1 },
                    { ts: 'Sept 18 18:58:03 PM', op: 0.9 },
                    { ts: 'Sept 18 18:58:05 PM', op: 0.55 },
                  ].map((r) => (
                    <div
                      key={r.ts}
                      style={{ opacity: r.op }}
                      className="flex items-center gap-2.5 text-[#d4d4d8]"
                    >
                      <span className="truncate">{r.ts}</span>
                      <Info className="h-3.5 w-3.5 shrink-0 text-[#9e9ea7]" />
                      <span>GET</span>
                      <span className="rounded-[3px] bg-[#5b3cf0]/30 px-1.5 py-0.5 text-[11px] text-[#c4b5fd]">
                        200
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Overlapped Memory Multi-Line Card */}
              <div className="grid-bg card-grid mt-4 rounded-[6px] border border-white/[0.12] bg-[#161618]/95 p-4 shadow-2xl sm:absolute sm:right-2 sm:-bottom-4 sm:mt-0 sm:w-[235px]">
                <div className="text-[13px] font-medium text-white">Memory</div>
                <svg viewBox="0 0 200 100" className="mt-3 h-[92px] w-full">
                  <line
                    x1="55"
                    y1="8"
                    x2="55"
                    y2="98"
                    stroke="rgba(255,255,255,0.22)"
                    strokeDasharray="2 3"
                  />
                  <line
                    x1="145"
                    y1="8"
                    x2="145"
                    y2="98"
                    stroke="rgba(255,255,255,0.22)"
                    strokeDasharray="2 3"
                  />
                  <circle cx="55" cy="10" r="4" fill="#2ecc8f" />
                  <circle cx="145" cy="10" r="4" fill="#b4b4bb" />
                  <polyline
                    fill="none"
                    stroke="#2ecc8f"
                    strokeWidth="1.4"
                    points="0,42 25,38 55,26 82,58 112,50 145,42 175,68 200,56"
                  />
                  <polyline
                    fill="none"
                    stroke="#a99bff"
                    strokeWidth="1.4"
                    points="0,84 28,62 55,80 86,58 116,84 145,28 175,78 200,45"
                  />
                  <polyline
                    fill="none"
                    stroke="#eab308"
                    strokeWidth="1.4"
                    points="0,92 32,76 62,86 92,66 122,74 152,60 180,82 200,72"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* ROW 3 LEFT: Durable Workflows Code Card */}
          <div className="relative flex min-h-[520px] flex-col justify-between overflow-hidden p-8 sm:p-14 lg:min-h-[680px]">
            <div className="max-w-[540px]">
              <h3 className="text-[30px] font-normal leading-[1.12] tracking-[-0.03em] text-white sm:text-[36px]">
                Durable, highly-parallel workflows as code
              </h3>
              <p className="mt-3.5 text-[17px] leading-[1.55] text-[#b4b4bb]">
                Deploy stateful remediation logic and async recall loops for AI
                agents, data pipelines, and more. No managing workers.
              </p>
              <Link
                to="/memory-bank"
                className="group mt-4 inline-flex items-center gap-1.5 text-[15px] text-[#a99bff] hover:text-[#c7bdff]"
              >
                <span>Workflow docs</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
              </Link>
            </div>

            <div className="mt-10 overflow-hidden rounded-[6px] border border-white/[0.1] bg-[#0e0e10]">
              <div className="flex items-center gap-1.5 border-b border-white/[0.08] px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-white/[0.14]" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/[0.14]" />
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-6 text-[#e4e4e7]">
                <span className="text-[#f472b6]">@task</span>
                {'\n'}
                <span className="text-[#a99bff]">async def</span> analyze_documents(
                <span className="text-[#9e9ea7]">file_paths:</span>{' '}
                <span className="text-[#a99bff]">list</span>[
                <span className="text-[#2ecc8f]">str</span>]):
                {'\n  '}files = <span className="text-[#a99bff]">await</span>{' '}
                get_files(file_paths)
                {'\n  '}results = <span className="text-[#a99bff]">await</span>{' '}
                asyncio.gather(
                {'\n    '}*[summarize_with_llm(path){' '}
                <span className="text-[#a99bff]">for</span> path{' '}
                <span className="text-[#a99bff]">in</span> files]
                {'\n  '})
                {'\n  '}
                <span className="text-[#a99bff]">return</span> results
              </pre>
            </div>
          </div>

          {/* ROW 3 RIGHT: Isolated Sandboxes */}
          <div className="relative flex min-h-[520px] flex-col justify-between overflow-hidden p-8 sm:p-14 lg:min-h-[680px]">
            <div
              aria-hidden="true"
              className="grid-bg card-grid pointer-events-none absolute inset-x-0 bottom-0 h-[360px]"
            />
            <div className="relative z-10 max-w-[540px]">
              <h3 className="text-[30px] font-normal leading-[1.12] tracking-[-0.03em] text-white sm:text-[36px]">
                Isolated, fast-starting sandboxes for agents
              </h3>
              <p className="mt-3.5 text-[17px] leading-[1.55] text-[#b4b4bb]">
                Give each agent its own computer to verify patches, work with
                YAML diffs, and run tests, then retain what worked.
              </p>
              <Link
                to="/integrations"
                className="group mt-4 inline-flex items-center gap-1.5 text-[15px] text-[#a99bff] hover:text-[#c7bdff]"
              >
                <span>Sandbox docs</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
              </Link>
            </div>

            <div className="relative z-10 mt-10">
              {/* Stacked Background Sandboxes */}
              <div className="mx-8 flex items-center justify-between rounded-t-[6px] border border-b-0 border-white/[0.06] bg-[#111113]/60 px-4 py-2 font-mono text-[11.5px] text-[#6b6b73] opacity-55">
                <span className="inline-flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded-full bg-[#2ecc8f]/40" />
                  sbx-a04e
                </span>
                <span>ubuntu:24.04</span>
              </div>
              <div className="mx-4 flex items-center justify-between rounded-t-[6px] border border-b-0 border-white/[0.08] bg-[#111113]/85 px-4 py-2 font-mono text-[11.5px] text-[#9e9ea7] opacity-80">
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#2ecc8f]/80 text-[#0b0b0c]">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  sbx-91c2
                </span>
                <span>node:22</span>
              </div>

              {/* Active Sandbox Card */}
              <div className="overflow-hidden rounded-[6px] border border-white/[0.12] bg-[#0e0e10]">
                <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#141416] px-4 py-2.5 font-mono text-[12px]">
                  <span className="inline-flex items-center gap-2 text-white">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2ecc8f] text-[#0b0b0c]">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    sbx-7f3a
                  </span>
                  <span className="text-[#9e9ea7]">python:3.12</span>
                </div>
                <div className="p-4 font-mono text-[12.5px] leading-6 text-[#d4d4d8]">
                  <div>$ pip install -r requirements.txt</div>
                  <div>$ pytest tests/</div>
                  <div className="text-[#2ecc8f]">42 passed in 1.84s</div>
                  <div>$ python analyze.py --all</div>
                  <div className="flex items-center gap-1">
                    <span>$</span>
                    <span className="inline-block h-4 w-2 animate-pulse bg-white" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
