import type { DemoStage } from './recallops';

export type { DemoStage };

export type NavSectionId =
  | 'war-room'
  | 'targets'
  | 'incidents'
  | 'live-tail'
  | 'memory-bank'
  | 'runbooks'
  | 'learning-curve'
  | 'integrations';

export interface StageConfig {
  id: DemoStage;
  label: string;
  compactLabel: string;
  shortTag: string;
  mttr: string;
  confidence: number;
  retainedCount: number;
  memoryMode: string;
  baselineLabel: string;
  footerStatus: string;
  summary: string;
  dotColor: string;
}

export interface SubNavItem {
  id: string;
  label: string;
  path: string;
  monoTag?: string;
  badgeVariant?: 'live' | 'neutral' | 'active';
  statusDot?: 'danger' | 'warning' | 'success' | 'memory';
}

export interface SubNavGroup {
  heading: string;
  items: SubNavItem[];
}

export interface NavSection {
  id: NavSectionId;
  label: string;
  path: string;
  subtitle: string;
  groups: SubNavGroup[];
}
