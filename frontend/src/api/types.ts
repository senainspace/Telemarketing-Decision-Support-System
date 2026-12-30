// DTOs shared with the ASP.NET Core API (see docs/PROJE_PLANI.md, section 3.1).
// Property names are camelCase, which is the default JSON casing in ASP.NET Core.

export type Channel = 'cellular' | 'telephone';
export type LeadStatus = 'waiting' | 'in_progress' | 'called' | 'callback' | 'skipped';
export type CallOutcome = 'subscribed' | 'not_interested' | 'no_answer' | 'call_back';
export type PreviousOutcome = 'success' | 'failure' | 'nonexistent';
export type AgeGroup = '17-25' | '26-35' | '36-45' | '46-55' | '56-65' | '65+';
export type Role = 'agent' | 'manager' | 'admin';

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

// POST /api/auth/login
export interface LoginRequest {
  username: string;
  password: string;
}

export interface User {
  id: number; // agent_id for agents
  name: string;
  role: Role;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export interface PeriodStats {
  calls: number;
  sales: number;
  conversionRate: number; // 0–1
}

// GET /api/me/summary?period=today|week
export interface CallHistoryItem {
  callId: number;
  callTime: string;
  leadId: number;
  channel: Channel;
  outcome: CallOutcome;
}

export interface MySummary extends PeriodStats {
  agentId: number;
  name: string;
  period: 'today' | 'week';
  // relative change vs. the previous period up to the same time (0.1 = +10 %); null when it had no calls
  trend: { calls: number | null; sales: number | null; conversionRate: number | null } | null; // null: nothing to compare with
  teamAverage: PeriodStats; // per agent, same period
  byChannel: (PeriodStats & { channel: Channel })[]; // this period
  history: CallHistoryItem[]; // last 100 calls, newest first
}

// GET /api/team?from=&to=
export interface TeamMember extends PeriodStats {
  agentId: number;
  name: string;
  callbacks: number;
  noAnswers: number;
  noAnswerRate: number; // 0–1
  avgScore: number | null; // mean propensity of the leads called
}

export interface TeamPerformance {
  from: string;
  to: string;
  members: TeamMember[];
  total: PeriodStats & { callbacks: number; noAnswerRate: number };
}

// GET /api/settings
export interface Settings {
  threshold: number;
  stopRuleCalls: number;
}

// ---------------------------------------------------------------------------
// Call queue
// ---------------------------------------------------------------------------

export interface LeadListItem {
  leadId: number;
  age: number;
  ageGroup: AgeGroup;
  job: string;
  score: number; // propensity 0–1
  recommendedChannel: Channel;
  campaignContacts: number; // calls in this campaign before the lead entered the queue
  previousOutcome: PreviousOutcome;
  status: LeadStatus;
  callbackAt: string | null; // set when status = callback
  recommended: boolean; // score >= threshold and stop rule not triggered
  attemptCount?: number; // calls made from the app
  nextActionAt?: string | null; // callback time or earliest retry after "no answer"
  assignedAgentId?: number | null;
  assignedAgentName?: string | null;
  lastOutcome?: CallOutcome | null;
  lastCallAt?: string | null;
  lastAgentName?: string | null;
}

export type LeadTab = 'to_call' | 'called_today' | 'skipped' | 'callbacks' | 'all';

// GET /api/leads?tab=&status=&channel=&ageGroup=&minScore=&maxScore=&agentId=&search=
export interface LeadListQuery {
  tab: LeadTab;
  status?: LeadStatus;
  channel?: Channel;
  ageGroup?: AgeGroup;
  minScore?: number; // 0–1
  maxScore?: number;
  agentId?: number;
  search?: string;
  sort?: 'score_desc' | 'score_asc' | 'lead' | 'attempts' | 'last_call'; // the API sorts: it sends at most 500 rows
}

export interface AgentRef {
  id: number;
  name: string;
}

// GET /api/queue/stats
export interface QueueStats {
  waiting: number;
  inProgress: number;
  calledToday: number;
  callbacksDue: number;
  callbacksScheduled: number;
  skipped: number;
  agents: { agentId: number; name: string; calls: number; sales: number; inProgress: number; callbacksDue: number }[];
}

export interface LeadListResponse {
  threshold: number;
  stopRuleCalls?: number;
  total?: number;
  items: LeadListItem[];
}

// GET /api/leads/{id}
export interface ScoreFactor {
  feature: string; // model feature name, e.g. "poutcome_success"
  group: string; // source column, e.g. "poutcome" (same as feature for numeric columns)
  value: string | null; // category value for one-hot features, e.g. "success"
  label: string; // English fallback label
  contribution: number; // signed effect on the log-odds
}

export interface LeadDetail {
  leadId: number;
  profile: {
    age: number;
    ageGroup: AgeGroup;
    job: string;
    marital: string;
    education: string;
    hasDefault: boolean | null;
    hasHousingLoan: boolean | null;
    hasPersonalLoan: boolean | null;
  };
  campaign: {
    campaignContacts: number;
    previousContacts: number;
    previousOutcome: PreviousOutcome;
    pdays: number | null;
  };
  score: number;
  threshold: number;
  decision: 'call' | 'skip';
  recommendedChannel: Channel;
  channelScores: Record<Channel, number>;
  stopRule: {
    triggered: boolean;
    contacts: number;
    limit: number;
    message: string | null;
  };
  factors: ScoreFactor[]; // top 5 by absolute contribution
  status: LeadStatus;
  callbackAt: string | null;
  lastNote: string | null;
  history?: LeadCall[]; // calls logged for this lead, newest first
  attemptCount?: number;
  maxAttempts?: number;
  nextActionAt?: string | null;
  assignedAgentName?: string | null;
}

export interface LeadCall {
  callId: number;
  callTime: string;
  agentName: string;
  channel: Channel;
  outcome: CallOutcome;
  callbackAt: string | null;
  note: string | null;
}

// POST /api/calls
export interface CallRequest {
  leadId: number;
  agentId: number;
  channel: Channel;
  outcome: CallOutcome;
  callbackAt?: string | null; // required when outcome = call_back
  note?: string | null;
}

export interface CallResponse {
  callId: number;
  leadId: number;
  callTime: string;
  status: LeadStatus;
}

// ---------------------------------------------------------------------------
// Overview (historical campaign, dw schema)
// ---------------------------------------------------------------------------

// GET /api/overview?month=&channel=&ageGroup=
export type DataSource = 'historical' | 'app' | 'all';

export interface OverviewFilters {
  year?: number;
  quarter?: number; // 1–4
  month?: number; // 1–12
  channel?: Channel;
  ageGroup?: AgeGroup;
  source?: DataSource;
}

export interface Breakdown {
  key: string;
  contacts: number;
  sales: number;
}

// GET /api/overview
export interface Overview {
  kpis: { totalCalls: number; sales: number; conversionRate: number; callsPerSale: number };
  level: 'year' | 'quarter' | 'month'; // granularity of timeline
  timeline: { key: number; contacts: number; sales: number }[]; // year, quarter (1–4) or month (1–12)
  periods: { year: number; month: number; contacts: number; sales: number }[];
  byChannel: Breakdown[];
  byPreviousOutcome: Breakdown[];
  byAgeGroup: Breakdown[];
  byJob: Breakdown[];
  topSegments: { job: string; ageGroup: string; contacts: number; sales: number }[]; // job × age group, ≥ 100 calls
}

// ---------------------------------------------------------------------------
// Data pipeline
// ---------------------------------------------------------------------------

// POST /api/etl/run, GET /api/etl/runs
export interface EtlRun {
  runId: number;
  startedAt: string;
  finishedAt: string | null;
  status: 'success' | 'failed' | 'running';
  rowsLoaded: number;
  rowsExtracted?: number;
  rowsSkipped?: number; // unfinished calls (no answer / call back) kept for a later run
  message?: string | null;
  log: string[];
}

// GET /api/quality
export interface QualityCheck {
  checkName: string;
  actual: number;
  expected: number;
  status: 'PASS' | 'FAIL' | 'WAIT'; // WAIT: finished calls the next ETL run will load
}

// ---------------------------------------------------------------------------
// BI assistant
// ---------------------------------------------------------------------------

// GET /api/kpis
export interface Kpis {
  totalCalls: number;
  sales: number;
  conversionRate: number; // 0–1
  appCalls: number; // rows with source = 'app'
  // relative change since before the last ETL run that loaded rows (0.1 = +10 %); null when there is none
  trend: { totalCalls: number | null; sales: number | null; conversionRate: number | null; appCalls: number | null } | null;
}

// POST /api/bi/ask
export type ChartType = 'bar' | 'line' | 'table' | 'pie' | 'none';

export interface BiAskRequest {
  question: string;
}

export interface BiAskResponse {
  question: string;
  sql: string;
  columns: string[];
  rows: (string | number | null)[][];
  chart: {
    type: ChartType;
    x: string | null; // column used for the category axis
    y: string[]; // numeric columns
  };
  summary: string;
}

// GET /api/planner — the campaign's leads in model order; sales[N-1] = buyers among the first N
export interface Planner {
  leads: number;
  totalSales: number;
  sales: number[];
}

// GET /api/bi/examples
export type BiExamples = string[];

// ---------------------------------------------------------------------------
// Right-panel feed
// ---------------------------------------------------------------------------

// GET /api/activity
export interface ActivityItem {
  callId: number;
  time: string;
  agentId: number;
  agentName: string;
  leadId: number;
  outcome: CallOutcome;
  channel: Channel;
}

// GET /api/notifications
export interface NotificationItem {
  id: string;
  kind: 'callback_due' | 'subscription' | 'etl' | 'etl_failed';
  time: string;
  leadId: number | null;
  agentName: string | null;
  rows: number | null;
  read: boolean; // seen by the signed-in user
}
