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
    label: 'War Room',
    path: '/war-room',
    subtitle: 'AI Triage & Patching',
    groups: [
      {
        heading: 'WORKSPACE',
        items: [
          {
            id: 'sev1-war-room',
            label: 'AI Triage & Patching',
            path: '/war-room',
          },
        ],
      },
    ],
  },
  {
    id: 'targets',
    label: 'Live Sites',
    path: '/targets',
    subtitle: 'Repo & Health Monitor',
    groups: [
      {
        heading: 'MONITORED SERVICES',
        items: [
          {
            id: 'connect-target',
            label: 'Repo & Health Monitor',
            path: '/targets',
          },
        ],
      },
    ],
  },
  {
    id: 'live-tail',
    label: 'Live Logs',
    path: '/live-tail',
    subtitle: 'Telemetry Stream',
    groups: [
      {
        heading: 'TELEMETRY',
        items: [
          {
            id: 'live-tail-main',
            label: 'Live Tail & AI Recall',
            path: '/live-tail',
          },
        ],
      },
    ],
  },
  {
    id: 'memory-bank',
    label: 'Memory Bank',
    path: '/memory-bank',
    subtitle: 'Hindsight & Runbooks',
    groups: [
      {
        heading: 'HINDSIGHT',
        items: [
          {
            id: 'obs-models',
            label: 'Observations, Experiences & Runbooks',
            path: '/memory-bank',
          },
        ],
      },
    ],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    path: '/integrations',
    subtitle: 'MCP & Webhook Setup',
    groups: [
      {
        heading: 'CONNECTORS',
        items: [
          {
            id: 'mcp-and-api',
            label: 'MCP & Webhook Setup',
            path: '/integrations',
          },
        ],
      },
    ],
  },
];
