export type DemoStage = 'OFF' | 'INC_5' | 'INC_20';

export type Severity = 'SEV-1' | 'SEV-2' | 'SEV-3';

export type IncidentStatus = 'open' | 'investigating' | 'mitigated' | 'resolved';

export type RemediationOutcome = 'WORKED' | 'FAILED';

export interface RemediationAttempt {
  id: string;
  action: string;
  outcome: RemediationOutcome;
  impactSummary: string;
  executedBy: string;
  executedAt: string;
  blastRadiusMultiplier?: number;
}

export interface Incident {
  id: string;
  title: string;
  service: string;
  environment: 'Production';
  severity: Severity;
  status: IncidentStatus;
  timestamp: string;
  resolvedAt?: string;
  mttrMinutes: number;
  deploySha: string;
  deployRef?: string;
  errorSignature: string;
  rootCause: string;
  resolver: string;
  attemptedFixes: RemediationAttempt[];
  winningFix?: string;
  tags: string[];
  recallConfidence?: number;
  causalChain?: string[];
}

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'FATAL';

export interface LogEntry {
  id: string;
  timestamp: string;
  service: string;
  pod: string;
  level: LogLevel;
  httpStatus?: number;
  traceId: string;
  deploySha: string;
  errorSignature?: string;
  message: string;
  highlighted?: boolean;
  recallHint?: string;
}

export type TriageStepStatus = 'pending' | 'active' | 'completed' | 'blocked';

export interface TriageStep {
  id: string;
  stepNumber: 1 | 2 | 3 | 4;
  label: string;
  description: string;
  status: TriageStepStatus;
  latencyMs?: number;
  timestamp?: string;
  metadata?: string;
}

export type BandMessageRole =
  | 'webhook'
  | 'triage-agent'
  | 'coding-agent'
  | 'sre-human'
  | 'system';

export interface BandMessageWarning {
  title: string;
  body: string;
  citedIncidents: string[];
}

export interface BandMessage {
  id: string;
  author: string;
  handle: string;
  role: BandMessageRole;
  timestamp: string;
  content: string;
  citations?: string[];
  warningBanner?: BandMessageWarning;
  causalChain?: string[];
  observations?: MemoryObservation[];
  patchId?: string;
  mentions?: string[];
}

export interface DiffLine {
  type: 'context' | 'remove' | 'add';
  lineNumberOld?: number;
  lineNumberNew?: number;
  content: string;
}

export interface CodePatch {
  id: string;
  incidentId: string;
  filePath: string;
  branch: string;
  baseSha: string;
  agentHandle: string;
  title: string;
  summary: string;
  lintStatus: 'passed' | 'pending' | 'failed';
  approvalStatus: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: string;
  diffLines: DiffLine[];
  rawDiff: string;
}

export interface MemoryFact {
  id: string;
  bankId: string;
  incidentId: string;
  factType:
    | 'symptom'
    | 'root_cause'
    | 'failed_remediation'
    | 'verified_fix'
    | 'deploy_correlation';
  content: string;
  outcome?: RemediationOutcome;
  similarityScore: number;
  confidence: number;
  retainedAt: string;
  entities: string[];
}

export interface MemoryObservation {
  id: string;
  bankId: string;
  title: string;
  summary: string;
  confidence: number;
  supportingIncidents: string[];
  patternCount: number;
  updatedAt: string;
  category: 'anti_pattern' | 'causal_pattern' | 'remediation_rule';
}

export interface MentalModelSection {
  heading: string;
  bullets: string[];
}

export interface MentalModel {
  id: string;
  bankId: string;
  service: string;
  version: string;
  title: string;
  lastReflectedAt: string;
  interactionCount: number;
  confidence: number;
  summary: string;
  sections: MentalModelSection[];
  markdown: string;
  citedIncidents: string[];
}

export interface Directive {
  id: string;
  bankId: string;
  rule: string;
  rationale: string;
  severity: 'critical' | 'high' | 'standard';
  enforcement: 'BLOCK' | 'REQUIRE_APPROVAL' | 'AUTO_SUGGEST';
  citedIncidents: string[];
  activeSinceInteraction: number;
}

export interface StageTriageBundle {
  stage: DemoStage;
  incident: Incident;
  triageSteps: TriageStep[];
  messages: BandMessage[];
  patch: CodePatch | null;
  recalledFacts: MemoryFact[];
  observations: MemoryObservation[];
  mentalModel: MentalModel | null;
  directives: Directive[];
  estimatedMttr: string;
  confidence: number;
}

export interface MemoryBankSnapshot {
  bankId: string;
  stage: DemoStage;
  totalRetained: number;
  facts: MemoryFact[];
  observations: MemoryObservation[];
  mentalModels: MentalModel[];
  directives: Directive[];
}

export interface TriggerIncidentResponse {
  incident: Incident;
  triage: StageTriageBundle;
  burstLogs: LogEntry[];
}

export interface ReflectMemoryResponse {
  bankId: string;
  reflectedAt: string;
  mentalModel: MentalModel;
  newObservations: MemoryObservation[];
  retainedIncidentId: string;
}

export interface ApprovePatchResponse {
  patch: CodePatch;
  commitSha: string;
  retainedPostmortem: MemoryFact;
  message: string;
}

export interface LogExplainResponse {
  logId?: string | null;
  service: string;
  stage: DemoStage;
  hindsightActive: boolean;
  summary: string;
  matchedIncidents: string[];
  antiPatternWarning?: string | null;
  recommendedAction: string;
  citations: MemoryFact[];
  latencyMs: number;
}

export interface ProbeSample {
  timestamp: string;
  statusCode: number;
  latencyMs: number;
  healthy: boolean;
}

export interface TargetMetricsSnapshot {
  id: string;
  serviceName: string;
  repoUrl: string;
  repoMode: string;
  detectedConfigPath?: string | null;
  liveUrl: string;
  reachable: boolean;
  status: string;
  httpStatus: number;
  latencyMs: number;
  p95LatencyMs: number;
  errorRatePct: number;
  uptimePct: number;
  redisActiveConnections?: number | null;
  redisMaxConnections?: number | null;
  stabilizationWindowSeconds?: number | null;
  hpaReplicas?: number | null;
  deployRef?: string | null;
  sev1Detected: boolean;
  canAutoHealRepo: boolean;
  history: ProbeSample[];
  recentLogs: Array<{
    id?: string;
    timestamp?: string;
    level?: string;
    httpStatus?: number;
    errorSignature?: string | null;
    message?: string;
  }>;
  lastCheckedAt: string;
}

export interface MemoryInspectorResponse extends MemoryBankSnapshot {
  hindsightReachable: boolean;
  kpis: {
    retainedExperiences: number;
    consolidatedObservations: number;
    avgProofCount: number;
    preventedBadFixes: number;
    mttdBefore: string;
    mttdAfter: string;
  };
  disposition: Record<string, number>;
  worldFacts: MemoryFact[];
  experiences: MemoryFact[];
  knowledgeBankDocs: Array<{
    id: string;
    title: string;
    filePath: string;
    authorityOverride: boolean;
    format: 'Markdown' | 'PDF';
    version: string;
    updatedAt: string;
    summary: string;
  }>;
  livingRunbookPath: string;
  livingRunbookMarkdown: string;
  hindsightCounts: Record<string, number>;
}

export interface LearningCurveStats {
  bankId: string;
  totalIncidents: number;
  resolvedIncidents: number;
  openIncidents: number;
  retainedExperiences: number;
  connectedTargets: number;
  totalProbes: number;
  averageMttrMinutes: number | null;
  recentResolved: Array<{
    id: string;
    service: string;
    mttrMinutes: number;
    confidence: number;
    timestamp: string;
    winningFix?: string | null;
  }>;
}
