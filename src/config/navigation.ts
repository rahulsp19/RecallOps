import type { DemoStage, NavSection, StageConfig } from '../types/shell';

export const STAGE_CONFIGS: Record<DemoStage, StageConfig> = {
  OFF: {
    id: 'OFF',
    label: 'Baseline (Memory OFF)',
    compactLabel: 'Baseline (OFF)',
    shortTag: 'Stateless',
    mttr: '42m 10s',
    confidence: 18,
    retainedCount: 0,
    memoryMode: 'Stateless Baseline',
    baselineLabel: 'Stateless',
    footerStatus: 'Awaiting first post-mortem',
    summary:
      'Stateless LLM with zero Hindsight recall. Gives generic pod restart advice with no citations.',
    dotColor: '#F59E0B',
  },
  INC_5: {
    id: 'INC_5',
    label: 'Learning (INC 1–5)',
    compactLabel: 'Learning (5)',
    shortTag: 'Learning',
    mttr: '6m 15s',
    confidence: 74,
    retainedCount: 5,
    memoryMode: 'Pattern Recall',
    baselineLabel: 'Learning',
    footerStatus: 'Recalling INC-004 & INC-014',
    summary:
      'Recalls INC-004 failure, blocks pod restarts, and proposes manual Redis pool configuration.',
    dotColor: '#818CF8',
  },
  INC_20: {
    id: 'INC_20',
    label: 'Immunity Active (20+ Incidents)',
    compactLabel: 'Immunity (20+)',
    shortTag: 'Immune',
    mttr: '42s',
    confidence: 97,
    retainedCount: 25,
    memoryMode: 'Auto-Immune',
    baselineLabel: 'Immune',
    footerStatus: 'Immune',
    summary:
      'Instant causal diagnosis, blocks pod restart, and auto-patches k8s/redis-pool.yaml via Band AI.',
    dotColor: '#10B981',
  },
};

export const STAGE_ORDER: DemoStage[] = ['OFF', 'INC_5', 'INC_20'];

export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'war-room',
    label: 'AI SRE',
    path: '/war-room',
    subtitle: '#sev1-war-room',
    groups: [
      {
        heading: 'WORKSPACE',
        items: [
          {
            id: 'sev1-war-room',
            label: '#sev1-war-room',
            path: '/war-room',
            monoTag: 'LIVE',
            badgeVariant: 'live',
            statusDot: 'danger',
          },
          {
            id: 'patch-queue',
            label: 'Patch Queue',
            path: '/war-room/patches',
            monoTag: 'yaml',
            badgeVariant: 'neutral',
          },
          {
            id: 'connect-target',
            label: 'Link Repo & Live Site',
            path: '/targets',
            monoTag: 'live',
            badgeVariant: 'active',
            statusDot: 'success',
          },
          {
            id: 'mcp-and-api',
            label: 'MCP and API',
            path: '/integrations',
          },
          {
            id: 'integrations-link',
            label: 'Integrations',
            path: '/integrations/hindsight',
          },
        ],
      },
    ],
  },
  {
    id: 'incidents',
    label: 'Incidents',
    path: '/incidents',
    subtitle: 'Uptime & Response',
    groups: [
      {
        heading: 'INCIDENT LOG',
        items: [
          {
            id: 'all-incidents',
            label: 'Incidents',
            path: '/incidents',
            monoTag: '16',
            badgeVariant: 'neutral',
          },
          {
            id: 'rollback-guards',
            label: 'Rollback Guards',
            path: '/incidents/guards',
            monoTag: 'Active',
            badgeVariant: 'active',
            statusDot: 'warning',
          },
          {
            id: 'post-mortems',
            label: 'Post-Mortems',
            path: '/incidents/postmortems',
          },
        ],
      },
    ],
  },
  {
    id: 'live-tail',
    label: 'Telemetry',
    path: '/live-tail',
    subtitle: 'Logs & Streams',
    groups: [
      {
        heading: 'STREAMS',
        items: [
          {
            id: 'sources-checkout',
            label: 'Sources (checkout-api)',
            path: '/live-tail/sources',
            statusDot: 'success',
          },
          {
            id: 'live-tail-main',
            label: 'Live tail',
            path: '/live-tail',
          },
          {
            id: 'errors-504',
            label: '504 & Pool Errors',
            path: '/live-tail/errors',
            monoTag: '504',
            badgeVariant: 'live',
            statusDot: 'danger',
          },
          {
            id: 'alert-webhooks',
            label: 'Alert Webhooks',
            path: '/live-tail/webhooks',
          },
        ],
      },
    ],
  },
  {
    id: 'memory-bank',
    label: 'Hindsight Memory',
    path: '/memory-bank',
    subtitle: 'sre_checkout_api',
    groups: [
      {
        heading: 'MEMORY GRAPH',
        items: [
          {
            id: 'obs-models',
            label: 'Observations & Models',
            path: '/memory-bank',
            statusDot: 'memory',
          },
          {
            id: 'facts-exp',
            label: 'World Facts vs. Exp.',
            path: '/memory-bank/incidents',
          },
          {
            id: 'hard-directives',
            label: 'Hard Directives',
            path: '/memory-bank/anti-patterns',
            statusDot: 'danger',
          },
        ],
      },
    ],
  },
  {
    id: 'runbooks',
    label: 'Runbooks',
    path: '/runbooks',
    subtitle: 'Knowledge Bank',
    groups: [
      {
        heading: 'AUTHORITY DOCS',
        items: [
          {
            id: 'checkout-runbook',
            label: 'checkout-api.md',
            path: '/runbooks',
            monoTag: 'v4.3',
            badgeVariant: 'active',
            statusDot: 'success',
          },
          {
            id: 'reflect-synthesis',
            label: 'Reflect Synthesis',
            path: '/runbooks/reflect',
            monoTag: 'auto',
          },
        ],
      },
    ],
  },
  {
    id: 'learning-curve',
    label: 'Learning Curve',
    path: '/learning-curve',
    subtitle: 'Incident 1 → 20',
    groups: [
      {
        heading: 'IMMUNITY METRICS',
        items: [
          {
            id: 'immunity-curve',
            label: 'Immunity Progression',
            path: '/learning-curve',
            monoTag: '97%',
            badgeVariant: 'active',
          },
        ],
      },
    ],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    path: '/integrations',
    subtitle: 'MCP & Band Desktop',
    groups: [
      {
        heading: 'MCP MESH',
        items: [
          {
            id: 'band-desktop',
            label: 'Band AI Desktop',
            path: '/integrations',
            statusDot: 'success',
          },
          {
            id: 'connect-target-int',
            label: 'Link Repo & Live Site',
            path: '/targets',
            monoTag: 'live',
            badgeVariant: 'active',
            statusDot: 'success',
          },
          {
            id: 'claude-code',
            label: 'Claude Code',
            path: '/integrations/claude',
            statusDot: 'memory',
          },
          {
            id: 'opencode',
            label: 'OpenCode',
            path: '/integrations/opencode',
            statusDot: 'memory',
          },
          {
            id: 'hindsight-mcp',
            label: 'Hindsight MCP Server',
            path: '/integrations/hindsight',
            statusDot: 'success',
          },
        ],
      },
    ],
  },
];
