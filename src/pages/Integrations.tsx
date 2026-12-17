import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Check,
  Copy,
  ExternalLink,
  Play,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDemoState } from '../context/DemoStateContext';

interface IntegrationCard {
  id: string;
  subRoute: string;
  name: string;
  subtitle: string;
  command: string;
  logoSrc: string;
  logoAlt: string;
}

const INTEGRATIONS: IntegrationCard[] = [
  {
    id: 'band-ai-desktop',
    subRoute: 'band',
    name: 'Band AI Desktop',
    subtitle: 'Run the command, then open #sev1-war-room',
    command:
      'band mcp add recallops --transport http --url http://localhost:8888/mcp/infra-prod/',
    logoSrc: '/logos/band.png',
    logoAlt: 'Band AI Desktop logo',
  },
  {
    id: 'claude-code',
    subRoute: 'claude',
    name: 'Claude Code',
    subtitle: 'Run the command, then sign in with /mcp',
    command:
      'claude mcp add --transport http recallops http://localhost:8888/mcp/infra-prod/',
    logoSrc: '/logos/claude.svg',
    logoAlt: 'Claude Code logo',
  },
  {
    id: 'opencode',
    subRoute: 'opencode',
    name: 'OpenCode',
    subtitle: 'Connect OpenCode sessions to Hindsight bank',
    command:
      'opencode mcp add recallops --url http://localhost:8888/mcp/infra-prod/',
    logoSrc: '/logos/opencode.svg',
    logoAlt: 'OpenCode logo',
  },
  {
    id: 'hindsight-mcp',
    subRoute: 'hindsight',
    name: 'Hindsight MCP Server',
    subtitle: 'Run standalone retain, recall & reflect MCP server',
    command:
      'npx -y @vectorize-io/hindsight-mcp --endpoint http://localhost:8888/mcp/infra-prod/',
    logoSrc: '/logos/hindsight.ico',
    logoAlt: 'Hindsight MCP logo',
  },
];

export function Integrations() {
  const { sub } = useParams();
  const navigate = useNavigate();
  const { searchQuery } = useDemoState();
  const [activeTab, setActiveTab] = useState<'mcp' | 'sql'>('mcp');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const q = searchQuery.trim().toLowerCase();
  const visibleCards = INTEGRATIONS.filter((card) => {
    if (!q) return true;
    return (
      card.name.toLowerCase().includes(q) ||
      card.subtitle.toLowerCase().includes(q) ||
      card.command.toLowerCase().includes(q)
    );
  });

  const handleCopy = (id: string, command: string) => {
    void navigator.clipboard?.writeText(command);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  return (
    <div className="mx-auto max-w-[1060px] space-y-6 pt-2">
      {/* Page 9 Title + Clean Underline Tabs */}
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#F3F5F8]">
          Integrations
        </h1>

        <div className="mt-4 flex items-center gap-6 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => setActiveTab('mcp')}
            className={`relative cursor-pointer pb-2.5 text-[12.5px] font-medium transition-colors ${
              activeTab === 'mcp'
                ? 'text-[#F3F5F8]'
                : 'text-[#9CA3B8] hover:text-[#F3F5F8]'
            }`}
          >
            MCP
            {activeTab === 'mcp' && (
              <motion.span
                layoutId="integrations-tab-underline"
                transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
                className="absolute right-0 bottom-0 left-0 h-[2px] rounded-t bg-[#5E6CE0]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sql')}
            className={`relative cursor-pointer pb-2.5 text-[12.5px] font-medium transition-colors ${
              activeTab === 'sql'
                ? 'text-[#F3F5F8]'
                : 'text-[#9CA3B8] hover:text-[#F3F5F8]'
            }`}
          >
            Webhook &amp; Bank API
            {activeTab === 'sql' && (
              <motion.span
                layoutId="integrations-tab-underline"
                transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
                className="absolute right-0 bottom-0 left-0 h-[2px] rounded-t bg-[#5E6CE0]"
              />
            )}
          </button>
        </div>
      </div>

      {activeTab === 'mcp' ? (
        <>
          {/* Page 9 Hero Card: Dark Preview Thumbnail Left + Description Right */}
          <div className="flex flex-col items-center gap-7 rounded-[10px] border border-white/[0.08] bg-[#202230] p-6 md:flex-row">
            {/* Left Mini Mockup Preview matching Page 9 */}
            <div className="relative flex h-[176px] w-full shrink-0 flex-col justify-between overflow-hidden rounded-[8px] border border-white/[0.07] bg-[#151722] p-4 md:w-[320px]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F3F5F8]">
                  <img
                    src="/logos/recallops.svg"
                    alt="RecallOps"
                    className="h-4 w-4 rounded-xs"
                  />
                  RecallOps MCP
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] text-[#9CA3B8]">
                  <img
                    src="/logos/hindsight.ico"
                    alt="Hindsight"
                    className="h-3 w-3 rounded-xs object-contain"
                  />
                  sre_checkout_api
                </span>
              </div>

              <div className="my-2 space-y-1.5">
                <div className="text-[14px] font-semibold leading-snug text-[#F3F5F8]">
                  Runbook immunity,
                  <br />
                  <span className="text-[#9CA3B8]">one prompt away</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-[#818CF8]">
                  localhost:8888/mcp/infra-prod/
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/war-room')}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/[0.15] bg-[#282B3B] px-2.5 py-1 text-[10.5px] font-medium text-[#F3F5F8] transition-colors hover:bg-[#33374B]"
                >
                  <Play className="h-2.5 w-2.5 fill-current" />
                  <span>Open War Room</span>
                </button>
              </div>
            </div>

            {/* Right Description & CTA matching Page 9 */}
            <div className="min-w-0 flex-1 space-y-3">
              <h2 className="text-[15px] font-semibold text-[#F3F5F8]">
                RecallOps MCP + Band AI Desktop
              </h2>
              <p className="text-[13px] leading-relaxed text-[#9CA3B8]">
                Connect Claude Code, OpenCode, or Band Desktop to Hindsight memory in one command. Query incidents, identify root cause, and enforce runbook immunity using natural language.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy('hero-endpoint', 'http://localhost:8888/mcp/infra-prod/')
                  }
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border border-white/[0.09] bg-[#282B3B] px-3 text-[12px] font-medium text-[#F3F5F8] transition-colors hover:bg-[#32364A]"
                >
                  {copiedId === 'hero-endpoint' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#10B981]" />
                      <span className="text-[#10B981]">Endpoint copied ✓</span>
                    </>
                  ) : (
                    <>
                      <ExternalLink className="h-3.5 w-3.5 text-[#9CA3B8]" />
                      <span>Copy MCP endpoint</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Page 9 2x2 Grid of MCP Integration Cards */}
          {visibleCards.length === 0 ? (
            <div className="rounded-[10px] border border-dashed border-white/[0.1] bg-[#202230] p-8 text-center">
              <Bot className="mx-auto h-6 w-6 text-[#9CA3B8]" />
              <div className="mt-2 text-[13px] font-medium text-[#F3F5F8]">
                No integrations match &ldquo;{searchQuery.trim()}&rdquo;
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {visibleCards.map((card, idx) => {
                const isCopied = copiedId === card.id;
                const isHighlighted = sub && card.subRoute === sub;

                return (
                  <motion.div
                    key={card.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.18,
                      delay: idx * 0.03,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`flex flex-col justify-between overflow-hidden rounded-[10px] border bg-[#202230] transition-colors duration-150 ${
                      isHighlighted
                        ? 'border-[rgba(94,108,224,0.5)]'
                        : 'border-white/[0.08] hover:border-white/[0.13]'
                    }`}
                  >
                    {/* Card Upper Body matching Page 9 */}
                    <div className="flex items-start justify-between gap-3 p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-white/[0.08] bg-[#181A24] p-1.5">
                          <img
                            src={card.logoSrc}
                            alt={card.logoAlt}
                            className="h-full w-full rounded-[4px] object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-[13.5px] font-semibold text-[#F3F5F8]">
                            {card.name}
                          </h3>
                          <p className="truncate text-[12px] text-[#9CA3B8]">
                            {card.subtitle}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopy(card.id, card.command)}
                        className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 text-[12px] font-medium transition-colors duration-150 ${
                          isCopied
                            ? 'border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]'
                            : 'border-white/[0.08] bg-[#282B3B] text-[#E5E7EB] hover:bg-[#32364A]'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Copied ✓</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-[#9CA3B8]" />
                            <span>Copy command</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Full-bleed dark code footer matching Page 9 */}
                    <div className="overflow-x-auto border-t border-white/[0.055] bg-[#151722] px-4 py-3 font-mono text-[11.5px] leading-relaxed text-[#C8CFDF]">
                      <div className="whitespace-nowrap">{card.command}</div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#202230]">
          <div className="flex items-center justify-between p-4">
            <div>
              <h3 className="text-[13.5px] font-semibold text-[#F3F5F8]">
                Kubernetes Alertmanager Webhook &amp; Bank REST Endpoint
              </h3>
              <p className="text-[12px] text-[#9CA3B8]">
                Forward SEV-1 webhooks into RecallOps Triage Agent (`sre_checkout_api`).
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'webhook-curl',
                  'curl -X POST http://localhost:8000/api/webhook/alert -H "Content-Type: application/json" -d \'{"service":"checkout-api","severity":"SEV-1"}\'',
                )
              }
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border border-white/[0.08] bg-[#282B3B] px-3 text-[12px] font-medium text-[#E5E7EB] hover:bg-[#32364A]"
            >
              {copiedId === 'webhook-curl' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  <span className="text-[#10B981]">Copied ✓</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#9CA3B8]" />
                  <span>Copy command</span>
                </>
              )}
            </button>
          </div>
          <div className="overflow-x-auto border-t border-white/[0.055] bg-[#151722] px-4 py-3 font-mono text-[11.5px] text-[#C8CFDF]">
            curl -X POST http://localhost:8000/api/webhook/alert -H &quot;Content-Type: application/json&quot; -d &apos;&#123;&quot;service&quot;:&quot;checkout-api&quot;,&quot;severity&quot;:&quot;SEV-1&quot;&#125;&apos;
          </div>
        </div>
      )}
    </div>
  );
}

export default Integrations;
