/**
 * backendBridge.ts
 * Typed frontend wrappers for existing Rust backend routes that were previously unwired.
 */

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

async function jsonFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} on ${path}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export const backendBridge = {
  /** POST /api/campaigns/analyze-premise */
  analyzePremise: (payload: Record<string, unknown>, token?: string | null) =>
    jsonFetch('/api/campaigns/analyze-premise', { method: 'POST', body: JSON.stringify(payload) }, token),

  /** POST /api/campaigns/{id}/evaluate-party */
  evaluateParty: (campaignId: string, payload: Record<string, unknown>, token?: string | null) =>
    jsonFetch(`/api/campaigns/${campaignId}/evaluate-party`, { method: 'POST', body: JSON.stringify(payload) }, token),

  /** POST /api/homebrew/parse-batch */
  parseHomebrewBatch: (payload: Record<string, unknown>, token?: string | null) =>
    jsonFetch('/api/homebrew/parse-batch', { method: 'POST', body: JSON.stringify(payload) }, token),

  /** POST /api/campaigns/{id}/reaction */
  triggerReaction: (campaignId: string, payload: Record<string, unknown>, token?: string | null) =>
    jsonFetch(`/api/campaigns/${campaignId}/reaction`, { method: 'POST', body: JSON.stringify(payload) }, token),

  /** POST /api/campaigns/{id}/villages/generate */
  generateVillage: (campaignId: string, payload: Record<string, unknown>, token?: string | null) =>
    jsonFetch(`/api/campaigns/${campaignId}/villages/generate`, { method: 'POST', body: JSON.stringify(payload) }, token),

  /** POST /api/campaigns/{id}/generate-story */
  generateStory: (campaignId: string, payload: Record<string, unknown>, token?: string | null) =>
    jsonFetch(`/api/campaigns/${campaignId}/generate-story`, { method: 'POST', body: JSON.stringify(payload) }, token),

  /** POST /api/campaigns/{id}/chapters/{act}/advance */
  advanceChapter: (campaignId: string, act: number, payload: Record<string, unknown> = {}, token?: string | null) =>
    jsonFetch(`/api/campaigns/${campaignId}/chapters/${act}/advance`, { method: 'POST', body: JSON.stringify(payload) }, token),

  /** GET /api/campaigns/{id}/export */
  exportCampaign: (campaignId: string, token?: string | null) =>
    jsonFetch(`/api/campaigns/${campaignId}/export`, { method: 'GET' }, token),

  /** POST /api/campaigns/import */
  importCampaign: (payload: Record<string, unknown>, token?: string | null) =>
    jsonFetch('/api/campaigns/import', { method: 'POST', body: JSON.stringify(payload) }, token),

  /** GET /api/campaigns/saved */
  listSavedCampaigns: (token?: string | null) =>
    jsonFetch('/api/campaigns/saved', { method: 'GET' }, token),

  /** GET /api/premises/saved */
  listSavedPremises: (token?: string | null) =>
    jsonFetch('/api/premises/saved', { method: 'GET' }, token),

  /** GET /api/campaigns/{id}/meta */
  getCampaignMeta: (campaignId: string, token?: string | null) =>
    jsonFetch(`/api/campaigns/${campaignId}/meta`, { method: 'GET' }, token),

  /** GET /api/campaigns/{id}/slots */
  getCampaignSlots: (campaignId: string, token?: string | null) =>
    jsonFetch(`/api/campaigns/${campaignId}/slots`, { method: 'GET' }, token),

  /** POST /api/campaigns/{id}/sync-party */
  syncParty: (campaignId: string, payload: Record<string, unknown>, token?: string | null) =>
    jsonFetch(`/api/campaigns/${campaignId}/sync-party`, { method: 'POST', body: JSON.stringify(payload) }, token),

  /** POST /api/campaigns/add-local-player */
  addLocalPlayer: (payload: Record<string, unknown>, token?: string | null) =>
    jsonFetch('/api/campaigns/add-local-player', { method: 'POST', body: JSON.stringify(payload) }, token),
};
