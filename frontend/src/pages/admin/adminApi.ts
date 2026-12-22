const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

export class AdminApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

export interface AdminMetrics {
  total_users: number;
  total_hosts: number;
  total_players: number;
  active_rooms: number;
  saved_campaigns: number;
  saved_premises: number;
  saas_tier: string;
}

export interface ProviderLlmCost {
  cost_usd: number;
  input_tokens: number;
  output_tokens: number;
  cached_tokens: number;
  calls: number;
}

export interface AdminFinance {
  revenue: {
    packs_real_usd: number;
    packs_estimated_usd: number;
    subscriptions_real_usd: number;
    subscriptions_estimated_usd: number;
    total_real_usd: number;
    total_estimated_usd: number;
    active_subscriptions: number;
    paid_plan_users: number;
  };
  llm_costs: {
    gemini: ProviderLlmCost;
    deepseek: ProviderLlmCost;
    other: ProviderLlmCost;
    total_cost_usd: number;
  };
  gross_profit_usd: number;
  margin_pct: number;
}

export interface AdminUserTokens {
  starter_balance: number;
  sub_balance: number;
  pack_balance: number;
  total_balance: number;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  plan: string;
  email_verified: boolean;
  preferred_locale: string;
  suspended: boolean;
  created_at: string;
  tokens: AdminUserTokens;
}

export interface AdminCampaignSummary {
  campaign_id: string;
  room_code: string;
  title: string;
  owner: string;
  style: string;
  status: 'active' | 'saved' | string;
  chapter: string;
  players_count: number;
  premise: string;
  updated_at: string;
}

export interface AdminCampaignDetail {
  campaign_id: string;
  premise: string;
  literary_style: string;
  skeleton: unknown;
  characters: unknown[];
  world: {
    active_scene: unknown;
    entities: unknown[];
  };
  chronicle: unknown[];
  manifest: Record<string, unknown>;
}

export interface AdminPremise {
  id: string;
  campaign_id?: string;
  title: string;
  premise: string;
  style?: string;
  literary_style?: string;
  skeleton?: unknown;
  published: boolean;
  locale?: string;
  source: 'official' | 'user' | 'user_campaign' | string;
  owner?: string;
  cover_hint?: string;
  tags?: string[];
  auto_refine_ai?: boolean;
  ai_refined?: boolean;
  created_at?: string;
}

export interface AdminPremisePreviewResponse {
  status: string;
  title: string;
  raw_premise: string;
  refined_premise: string;
  literary_style: string;
  dramatic_focus_slider: number;
  ai_refined: boolean;
  analysis: Record<string, unknown>;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  admin_id: string;
  admin_email: string;
  action: string;
  target_id: string;
  details: unknown;
}

export interface AdminInvite {
  code: string;
  created_by: string;
  note?: string | null;
  max_uses: number;
  uses: number;
  used_by_emails: string[];
  active: boolean;
  created_at: string;
}

export async function adminFetch<T>(
  path: string,
  token: string | null,
  options: RequestInit = {},
): Promise<T> {
  if (!token) {
    throw new AdminApiError(401, 'Sessão administrativa ausente. Faça login novamente.');
  }

  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new AdminApiError(0, 'Erro de conexão com o servidor.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (data as { message?: string })?.message ||
      (res.status === 401
        ? 'Sessão expirada ou inválida.'
        : res.status === 403
          ? 'Acesso restrito ao Painel Administrativo SaaS.'
          : `Erro na requisição (HTTP ${res.status}).`);
    throw new AdminApiError(res.status, message);
  }

  return data as T;
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat('pt-BR').format(Number.isFinite(value) ? value : 0);
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}
