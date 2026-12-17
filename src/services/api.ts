import type {
  ApprovePatchResponse,
  DemoStage,
  Directive,
  Incident,
  LearningCurveStats,
  LogEntry,
  LogExplainResponse,
  MemoryBankSnapshot,
  MemoryInspectorResponse,
  ReflectMemoryResponse,
  StageTriageBundle,
  TargetMetricsSnapshot,
  TriggerIncidentResponse,
} from '../types/recallops';

const RENDER_PROD_API = 'https://recallops-api-5j3k.onrender.com';

function resolveApiBaseUrl(): string {
  const envRaw = (import.meta.env.VITE_API_BASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '');

  const isRenderHost =
    typeof window !== 'undefined' &&
    window.location.hostname.endsWith('.onrender.com');

  if (isRenderHost) {
    if (
      !envRaw ||
      envRaw.includes('localhost') ||
      envRaw.includes('127.0.0.1') ||
      envRaw.includes('recallops-ir8z')
    ) {
      return RENDER_PROD_API;
    }
    return envRaw.startsWith('http://') || envRaw.startsWith('https://')
      ? envRaw
      : `https://${envRaw}`;
  }

  const localOrEnv = envRaw || 'http://localhost:8000';
  return localOrEnv.startsWith('http://') || localOrEnv.startsWith('https://')
    ? localOrEnv
    : `https://${localOrEnv}`;
}

export const API_BASE_URL = resolveApiBaseUrl();

export type ApiConnectionStatus = 'checking' | 'online' | 'offline';

let connectionStatus: ApiConnectionStatus = 'checking';
const statusListeners = new Set<(status: ApiConnectionStatus) => void>();

function setConnectionStatus(next: ApiConnectionStatus): void {
  if (connectionStatus === next) return;
  connectionStatus = next;
  statusListeners.forEach((cb) => cb(next));
}

export function getApiConnectionStatus(): ApiConnectionStatus {
  return connectionStatus;
}

export function subscribeApiConnectionStatus(
  listener: (status: ApiConnectionStatus) => void,
): () => void {
  statusListeners.add(listener);
  listener(connectionStatus);
  return () => {
    statusListeners.delete(listener);
  };
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
  timeoutMs = 60000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
      ...init,
    });

    if (!response.ok) {
      throw new Error(`RecallOps API error (${response.status}): ${path}`);
    }

    const data = (await response.json()) as T;
    setConnectionStatus('online');
    return data;
  } catch (err) {
    if (err instanceof TypeError || (err instanceof DOMException && err.name === 'AbortError')) {
      setConnectionStatus('offline');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function probeBackendHealth(): Promise<ApiConnectionStatus> {
  try {
    await requestJson<{ status: string }>('/health', { method: 'GET' }, 55000);
    return 'online';
  } catch {
    setConnectionStatus('offline');
    return 'offline';
  }
}

export async function fetchIncidents(): Promise<Incident[]> {
  return requestJson<Incident[]>('/api/incidents');
}

export async function fetchIncidentTriage(
  incidentId: string,
  stage: DemoStage,
): Promise<StageTriageBundle> {
  return requestJson<StageTriageBundle>(
    `/api/incidents/${encodeURIComponent(incidentId)}/triage?stage=${encodeURIComponent(stage)}`,
  );
}

export async function triggerIncident(
  stage: DemoStage,
  incidentId?: string,
  service = 'checkout-api',
  errorLog = 'HTTP 504 Gateway Timeout · Upstream connection pool exhausted',
): Promise<TriggerIncidentResponse> {
  return requestJson<TriggerIncidentResponse>('/api/incidents/trigger', {
    method: 'POST',
    body: JSON.stringify({
      incident_id: incidentId || null,
      service,
      error_log: errorLog,
      stage,
    }),
  });
}

export async function reflectMemory(
  incidentId = 'LIVE',
  stage: DemoStage = 'INC_20',
): Promise<ReflectMemoryResponse> {
  return requestJson<ReflectMemoryResponse>('/api/memory/reflect', {
    method: 'POST',
    body: JSON.stringify({ incidentId, stage }),
  });
}

export async function approvePatch(
  patchId: string,
  approver = '@sre/oncall-lead',
  incidentId?: string,
): Promise<ApprovePatchResponse> {
  const target = incidentId || patchId;
  return requestJson<ApprovePatchResponse>(
    `/api/incidents/${encodeURIComponent(target)}/approve-patch`,
    {
      method: 'POST',
      body: JSON.stringify({
        patch_id: patchId,
        approved_by: approver,
      }),
    },
  );
}

export interface FetchLiveTailOptions {
  filterLevel?: LogEntry['level'] | 'ALL';
  limit?: number;
}

export async function fetchLiveTailLogs(
  options: FetchLiveTailOptions = {},
): Promise<LogEntry[]> {
  const params = new URLSearchParams();
  if (options.filterLevel && options.filterLevel !== 'ALL') {
    params.set('level', options.filterLevel);
  }
  if (options.limit) {
    params.set('limit', String(options.limit));
  }
  const qs = params.toString();
  return requestJson<LogEntry[]>(`/api/logs/tail${qs ? `?${qs}` : ''}`);
}

export async function ingestLog(payload: {
  service: string;
  level: LogEntry['level'];
  message: string;
  httpStatus?: number;
  errorSignature?: string;
}): Promise<LogEntry> {
  return requestJson<LogEntry>('/api/logs/ingest', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function explainLog(
  log: Pick<LogEntry, 'id' | 'service' | 'message' | 'errorSignature'>,
  stage: DemoStage,
): Promise<LogExplainResponse> {
  return requestJson<LogExplainResponse>('/api/logs/explain', {
    method: 'POST',
    body: JSON.stringify({
      log_id: log.id,
      service: log.service,
      message: log.message,
      error_signature: log.errorSignature,
      stage,
    }),
  });
}

export async function fetchMemoryInspector(
  stage: DemoStage,
): Promise<MemoryInspectorResponse> {
  return requestJson<MemoryInspectorResponse>(
    `/api/memory/inspector?stage=${encodeURIComponent(stage)}`,
  );
}

export async function fetchMemoryBank(
  stage: DemoStage,
): Promise<MemoryBankSnapshot> {
  return fetchMemoryInspector(stage);
}

export async function createDirective(payload: {
  rule: string;
  rationale?: string;
  severity?: string;
}): Promise<Directive> {
  return requestJson<Directive>('/api/memory/directives', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteDirective(directiveId: string): Promise<void> {
  await requestJson<{ ok: boolean }>(
    `/api/memory/directives/${encodeURIComponent(directiveId)}`,
    { method: 'DELETE' },
  );
}

export async function fetchLearningCurve(): Promise<LearningCurveStats> {
  return requestJson<LearningCurveStats>('/api/memory/learning-curve');
}

export async function connectTarget(payload: {
  serviceName: string;
  repoUrl: string;
  liveUrl: string;
}): Promise<TargetMetricsSnapshot> {
  return requestJson<TargetMetricsSnapshot>('/api/targets/connect', {
    method: 'POST',
    body: JSON.stringify({
      service_name: payload.serviceName,
      repo_url: payload.repoUrl,
      live_url: payload.liveUrl,
    }),
  });
}

export async function fetchTargets(): Promise<TargetMetricsSnapshot[]> {
  return requestJson<TargetMetricsSnapshot[]>('/api/targets');
}

export async function pollTargetMetrics(
  targetId: string,
): Promise<TargetMetricsSnapshot> {
  return requestJson<TargetMetricsSnapshot>(
    `/api/targets/${encodeURIComponent(targetId)}/metrics`,
  );
}

export async function healTarget(
  targetId: string,
): Promise<TargetMetricsSnapshot> {
  return requestJson<TargetMetricsSnapshot>(
    `/api/targets/${encodeURIComponent(targetId)}/heal`,
    { method: 'POST' },
  );
}
