export interface NavDropdownItem {
  title: string;
  description: string;
  href: string;
}

export interface NavMenuGroup {
  label: 'Product' | 'Solutions' | 'Resources';
  items: NavDropdownItem[];
}

export interface DashboardServiceNode {
  id: string;
  title: string;
  subtitle: string;
  icon: 'globe' | 'server' | 'bot' | 'workflow' | 'db' | 'box' | 'clock' | 'lock' | 'layers';
  status?: 'live' | 'deploying';
  isNew?: boolean;
  highlight?: boolean;
  dimmed?: boolean;
}

export interface TestimonialItem {
  id: string;
  company: string;
  quote: string;
  author: string;
  role: string;
  avatar: string;
  gradient: string;
}

export const LANDING_NAV_DROPDOWNS: NavMenuGroup[] = [
  {
    label: 'Product',
    items: [
      {
        title: 'AI SRE War Room',
        description: 'Automated 504 triage, causal graphs, and 1-click patch approval.',
        href: '/war-room',
      },
      {
        title: 'Hindsight Memory Bank',
        description: 'Consolidated incident experiences and enforced safety directives.',
        href: '/memory-bank',
      },
      {
        title: 'Live Sites & HTTP Probing',
        description: 'Link any Git repo and HTTP endpoint with 2.5s real-time health probes.',
        href: '/targets',
      },
      {
        title: 'Live Logs & AI Recall',
        description: 'Stream live telemetry rows and inspect past signatures inline.',
        href: '/live-tail',
      },
    ],
  },
  {
    label: 'Solutions',
    items: [
      {
        title: 'Kubernetes & Redis Immunity',
        description: 'Prevent HPA thrashing and connection pool exhaustion automatically.',
        href: '/war-room',
      },
      {
        title: 'Self-Healing Storefronts',
        description: 'Detect checkout 504 cascades and patch YAML pools with zero downtime.',
        href: '/targets',
      },
      {
        title: 'Agent & MCP Guardrails',
        description: 'Enforce pod-restart blocks and citation rules across AI coding agents.',
        href: '/integrations',
      },
    ],
  },
  {
    label: 'Resources',
    items: [
      {
        title: 'MCP Server Setup',
        description: 'Connect Claude Code, OpenCode, or Band Desktop in one command.',
        href: '/integrations',
      },
      {
        title: 'Living Runbooks',
        description: 'Auto-versioned operational SOPs updated after every verified mitigation.',
        href: '/memory-bank',
      },
      {
        title: 'Observability & Metrics',
        description: 'Real-time MTTR trends, recall confidence, and 5xx burst histograms.',
        href: '/live-tail',
      },
    ],
  },
];

export const HERO_COPY = {
  headlineLine1: 'Your fastest path to recovery',
  headlinePrefix: 'for teams ',
  headlineAccent: '& agents',
  subhead:
    'Intuitive infrastructure to detect, trace and resolve any recall or incident from your first alert to your billionth.',
  primaryCta: 'Start for free',
  secondaryCta: 'Talk to sales',
  ghostCta: 'Connect your agent',
  mcpCommand: 'npx @recallops/mcp init --bank infra-prod',
};

export const HERO_DASHBOARD_SERVICES: DashboardServiceNode[] = [
  {
    id: 'alerts',
    title: 'Storefront',
    subtitle: 'Static edge monitor',
    icon: 'globe',
    status: 'live',
  },
  {
    id: 'api',
    title: 'Recall API',
    subtitle: 'Triage service',
    icon: 'server',
    status: 'live',
  },
  {
    id: 'agents',
    title: 'Triage Agent',
    subtitle: 'Hindsight worker',
    icon: 'bot',
    status: 'deploying',
    highlight: true,
  },
  {
    id: 'workflows',
    title: 'Resolutions',
    subtitle: 'Auto-heal flows',
    icon: 'workflow',
    isNew: true,
  },
  {
    id: 'database',
    title: 'Memory Bank',
    subtitle: 'Hindsight Postgres',
    icon: 'db',
    status: 'live',
  },
  {
    id: 'sandboxes',
    title: 'Patch Runner',
    subtitle: 'Sandboxes',
    icon: 'box',
    isNew: true,
    status: 'live',
  },
  {
    id: 'cron',
    title: 'Drift Watch',
    subtitle: 'Probe cron',
    icon: 'clock',
    dimmed: true,
  },
  {
    id: 'private',
    title: 'Runbooks',
    subtitle: 'Private bank',
    icon: 'lock',
    dimmed: true,
  },
  {
    id: 'cache',
    title: 'Pool Guard',
    subtitle: 'Key Value',
    icon: 'layers',
    status: 'live',
    dimmed: true,
  },
];

export const HERO_TERMINAL_LOGS = [
  '==> Cloning from https://github.com/acme/agents',
  '==> Checking out commit 9c04e7b in branch main',
  '==> Recalling Hindsight memory bank infra-prod (4 proofs)',
  '==> Guardrail active: pod restarts blocked per INC-004',
  '==> Validated patch: config/redis-pool.yaml (50 -> 200)',
  '==> Applying immunity diff & verifying HTTP 200 recovery',
];

export const STEPS_DATA = [
  {
    number: 1,
    title: 'Link a service',
    body: 'Choose what you need to guard your apps, APIs, agent logic, databases, cron jobs, and runbooks.',
  },
  {
    number: 2,
    title: 'Connect your repo',
    body: 'Just connect your repo. RecallOps detects your config files and maps real telemetry automatically.',
  },
  {
    number: 3,
    title: 'RecallOps does the rest',
    body: 'Get instant recall, causal tracing, safe YAML diffs, human gates, and autonomous repeat immunity.',
  },
];

export const SERVICE_MENU_LIST = [
  { id: 'static', label: 'Static site monitor', checked: true, dimmed: false },
  { id: 'web', label: 'Web service & checkout API', checked: true, selected: true, dimmed: false },
  { id: 'sandboxes', label: 'Patch sandboxes', checked: true, dimmed: false },
  { id: 'workflow', label: 'Auto-heal workflow', checked: true, dimmed: false },
  { id: 'worker', label: 'Hindsight triage worker', checked: false, dimmed: false },
  { id: 'cron', label: 'HTTP probe cron', checked: true, dimmed: false },
  { id: 'postgres', label: 'Memory bank Postgres', checked: false, dimmed: true },
];

export const FEATURE_PARAGRAPH =
  'Intuitive memory and causal tracing for web services, Postgres pools, cron probes, workflows, edge monitors, background workers, key value stores, private runbooks, WebSockets, edge caches, isolated environments…';

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'northwind',
    company: 'Northwind',
    quote:
      'RecallOps enabled us to resolve production 504s 15x faster with a lean engineering team. Its Hindsight memory remembers every past failure, blocks risky restarts, and keeps checkout immune.',
    author: 'Elena Vance',
    role: 'VP of Infrastructure at Northwind',
    avatar: 'https://i.pravatar.cc/120?img=47',
    gradient:
      'linear-gradient(165deg, rgba(84,48,214,0.92) 0%, rgba(122,92,255,0.78) 28%, rgba(194,123,208,0.75) 55%, rgba(126,112,245,0.85) 78%, rgba(69,41,196,0.96) 100%)',
  },
  {
    id: 'meridian',
    company: 'Meridian Pay',
    quote:
      'After our second Redis connection storm, RecallOps automatically recognized the deploy-441 signature and patched our ConfigMap in seconds before customers even noticed.',
    author: 'Marcus Chen',
    role: 'Staff SRE at Meridian Pay',
    avatar: 'https://i.pravatar.cc/120?img=12',
    gradient:
      'linear-gradient(165deg, rgba(55,28,158,0.94) 0%, rgba(102,72,240,0.82) 32%, rgba(210,120,214,0.72) 60%, rgba(92,126,250,0.86) 84%, rgba(42,20,112,0.96) 100%)',
  },
  {
    id: 'cobalt',
    company: 'Cobalt Cloud',
    quote:
      'Having an AI SRE backed by real causal citations and hard directives means our on-call engineers never guess at 3 AM. Verified fixes turn directly into zero-click immunity.',
    author: 'Priya Nair',
    role: 'Head of Platform at Cobalt Cloud',
    avatar: 'https://i.pravatar.cc/120?img=32',
    gradient:
      'linear-gradient(165deg, rgba(72,38,195,0.94) 0%, rgba(139,92,246,0.8) 36%, rgba(198,118,195,0.75) 64%, rgba(76,47,208,0.9) 100%)',
  },
];

export const PRIMITIVES_ITEMS = [
  {
    title: 'Native telemetry adapters',
    body: 'First-class signal ingestion for nearly every popular framework, proxy, and queue.',
    icon: 'monitor',
  },
  {
    title: 'Runbooks as code',
    body: 'Define, patch, and version your remediation guardrails alongside Kubernetes YAML.',
    icon: 'code',
  },
  {
    title: 'Isolated recall scopes',
    body: 'Prevent staging incidents from polluting production Hindsight immunity banks.',
    icon: 'layers',
  },
  {
    title: 'Artifact archive',
    body: 'Store and retrieve signed post-mortem snapshots cleanly via MCP & REST APIs.',
    icon: 'folder',
    badge: 'COMING SOON',
  },
  {
    title: 'Redis pool watchdogs',
    body: 'Continuous connection saturation detection and jitter patching for shared caches.',
    icon: 'database',
  },
  {
    title: 'Live WebSockets & streams',
    body: 'Stream real-time HTTP 5xx alerts and agent War Room actions with low latency.',
    icon: 'workflow',
  },
  {
    title: 'Sub-second recall cache',
    body: 'Retrieve verified fixes and causal graphs from Hindsight across regions instantly.',
    icon: 'sparkles',
  },
  {
    title: 'Zero-trust patch signing',
    body: 'Every automated diff is verified against hard directives and YAML lint checks.',
    icon: 'shieldCheck',
  },
] as const;

export const SECURITY_ITEMS = [
  {
    title: 'Private networking',
    body: 'Keep agent probes and remediation webhooks off public endpoints cleanly.',
    icon: 'workflow',
  },
  {
    title: 'Blast-radius guardrails',
    body: 'Block blind pod restarts and cascading rollbacks using retained outage proofs.',
    icon: 'shield',
  },
  {
    title: 'Managed compliance',
    body: 'Full audit trail for SOC 2 Type 2, HIPAA, ISO 27001, and GDPR post-mortems.',
    icon: 'fileCheck',
  },
  {
    title: 'Audit controls',
    body: 'Built-in immutable logging for every recall query, patch diff, and human approval.',
    icon: 'monitorCheck',
  },
  {
    title: 'Encryption at rest',
    body: 'Minimum AES-256 encryption for Hindsight memory banks, logs, and config tokens.',
    icon: 'lockKey',
  },
  {
    title: 'Unique user identification',
    body: 'Control patch approvals and MCP tool scopes with role-based access enforcement.',
    icon: 'users',
  },
] as const;

export const FOOTER_COLUMNS = [
  {
    heading: 'Product',
    links: [
      { label: 'AI SRE War Room', href: '/war-room' },
      { label: 'Live Sites Monitor', href: '/targets' },
      { label: 'Live Logs', href: '/live-tail' },
      { label: 'Hindsight Memory', href: '/memory-bank' },
      { label: 'Patch Runner', href: '/war-room' },
      { label: 'MCP & Integrations', href: '/integrations' },
    ],
  },
  {
    heading: 'Solutions',
    links: [
      { label: 'K8s Incident Triage', href: '/war-room' },
      { label: 'Redis Pool Immunity', href: '/war-room' },
      { label: 'AI Coding Agent Guard', href: '/integrations' },
      { label: 'Checkout Reliability', href: '/targets' },
    ],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'Documentation', href: '/integrations' },
      { label: 'Living Runbooks', href: '/memory-bank' },
      { label: 'Status Telemetry', href: '/live-tail' },
      { label: 'Changelog', href: '#features' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About RecallOps', href: '#security' },
      { label: 'Pricing', href: '#final-cta' },
      { label: 'Security & Trust', href: '#security' },
      { label: 'Contact Sales', href: '#final-cta' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Terms of Service', href: '#security' },
      { label: 'Privacy Policy', href: '#security' },
      { label: 'Acceptable Use', href: '#security' },
      { label: 'Security Policy', href: '#security' },
    ],
  },
];
