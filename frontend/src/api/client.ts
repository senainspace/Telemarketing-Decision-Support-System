// Single entry point for every API call made by the app.
// All data comes from the ASP.NET Core API (VITE_API_URL, default http://localhost:5080/api):
// the warehouse (fact_campaign_contact and its dimensions) and the ops schema (queue, call log, ETL runs).
// Pages only import `api` from here.

import type {
  ActivityItem,
  AgentRef,
  BiAskResponse,
  CallRequest,
  CallResponse,
  EtlRun,
  Kpis,
  LeadDetail,
  LeadListQuery,
  LeadListResponse,
  LoginRequest,
  LoginResponse,
  MySummary,
  NotificationItem,
  Overview,
  OverviewFilters,
  Planner,
  QualityCheck,
  QueueStats,
  Settings,
  TeamPerformance,
} from './types';

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5080/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Generated SQL, when the error came from running it */
    public sql?: string,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------------------
// Auth token (set by AuthContext)
// ---------------------------------------------------------------------------

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

/** Called when the API answers 401 (expired or invalid token). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

// ---------------------------------------------------------------------------
// Transport
// ---------------------------------------------------------------------------

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError(0, `Cannot reach the API at ${API_URL}. Check that the backend is running.`);
  }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.();
    const text = await res.text().catch(() => '');
    // The API answers errors as { error, sql? }
    let body: { error?: string; sql?: string } | null = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }
    throw new ApiError(res.status, body?.error ?? (text || res.statusText || `Request failed (${res.status})`), body?.sql);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

const get = <T,>(path: string) => http<T>(path);
const post = <T,>(path: string, body?: unknown) =>
  http<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

function query(params: Record<string, string | number | boolean | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '' && v !== false) qs.set(k, String(v));
  const s = qs.toString();
  return s ? `?${s}` : '';
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

export const api = {
  // Auth
  login: (req: LoginRequest): Promise<LoginResponse> => post('/auth/login', req),

  // Signed-in agent and team (ops.call_log)
  /** Calls, sales and conversion of the signed-in user for today or this week, with team average, channels and the last 100 calls. */
  getMySummary: (period: 'today' | 'week' = 'today'): Promise<MySummary> => get(`/me/summary${query({ period })}`),
  getTeam: (from: string, to: string): Promise<TeamPerformance> => get(`/team${query({ from, to })}`),

  // Call queue and next-lead workflow
  listLeads: (q: LeadListQuery): Promise<LeadListResponse> => get(`/leads${query({ ...q })}`),
  getLead: (leadId: number): Promise<LeadDetail> => get(`/leads/${leadId}`),
  postCall: (req: CallRequest): Promise<CallResponse> => post('/calls', req),
  /** Locks the next lead for the signed-in agent; null when the queue is empty (204). */
  nextLead: async (): Promise<LeadDetail | null> => (await post<LeadDetail | undefined>('/leads/next')) ?? null,
  /** The lead the signed-in agent has locked right now, or null. */
  currentLead: async (): Promise<LeadDetail | null> => (await get<LeadDetail | undefined>('/leads/current')) ?? null,
  claimLead: (leadId: number): Promise<LeadDetail> => post(`/leads/${leadId}/claim`),
  releaseLead: (leadId: number): Promise<void> => post(`/leads/${leadId}/release`),
  assignLead: (leadId: number, agentId: number | null): Promise<void> => post(`/leads/${leadId}/assign`, { agentId }),
  getQueueStats: (): Promise<QueueStats> => get('/queue/stats'),
  getAgents: (): Promise<AgentRef[]> => get('/agents'),
  getSettings: (): Promise<Settings> => get('/settings'),

  // Right-panel feed (agents get only their own items)
  getActivity: (limit = 10): Promise<ActivityItem[]> => get(`/activity${query({ limit })}`),
  getNotifications: (): Promise<NotificationItem[]> => get('/notifications'),
  markNotificationsRead: (keys: string[]): Promise<void> => post('/notifications/read', { keys }),

  // Warehouse overview
  getOverview: (filters: OverviewFilters = {}): Promise<Overview> => get(`/overview${query({ ...filters })}`),

  // Campaign planner
  getPlanner: (): Promise<Planner> => get('/planner'),

  // Data pipeline
  runEtl: (): Promise<EtlRun> => post('/etl/run'),
  getEtlRuns: (): Promise<EtlRun[]> => get('/etl/runs'),
  getQuality: (): Promise<QualityCheck[]> => get('/quality'),

  // BI assistant
  getKpis: (): Promise<Kpis> => get('/kpis'),
  getBiExamples: (): Promise<string[]> => get('/bi/examples'),
  askBi: (question: string): Promise<BiAskResponse> => post('/bi/ask', { question }),
};

// TanStack Query keys, kept next to the calls they cache.
// Everything that depends on the call log starts with 'calls' so one invalidation refreshes it.
export const queryKeys = {
  mySummary: (period: 'today' | 'week') => ['calls', 'summary', period] as const,
  team: (from: string, to: string) => ['calls', 'team', from, to] as const,
  leadList: (q: LeadListQuery) => ['calls', 'list', q] as const,
  currentLead: ['calls', 'current'] as const,
  queueStats: ['calls', 'stats'] as const,
  agents: ['agents'] as const,
  activity: ['calls', 'activity'] as const,
  notifications: ['calls', 'notifications'] as const,
  lead: (id: number) => ['calls', 'lead', id] as const,
  settings: ['settings'] as const,
  overview: (filters: OverviewFilters) => ['warehouse', 'overview', filters] as const,
  planner: ['planner'] as const,
  etlRuns: ['etl', 'runs'] as const,
  quality: ['quality'] as const,
  kpis: ['warehouse', 'kpis'] as const,
  biExamples: ['bi', 'examples'] as const,
};
