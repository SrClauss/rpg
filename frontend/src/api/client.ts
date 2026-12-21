/**
 * Axum HTTP Client for Tactical RPG Engine
 * Location: src/api/client.ts
 */

import type {
  StartSceneRequest,
  StartSceneResponse,
  NextSceneRequest,
  NextSceneResponse,
  SceneMoveRequest,
  SceneMoveResponse,
  EndTurnRequest,
  EndTurnResponse,
  ClaimItemRequest,
  ClaimItemResponse,
  ResolveSceneRequest,
  ResolveSceneResponse,
  TurnActionRequest,
  TurnActionResponse,
  HealthResponse,
  GetCampaignResponse,
  GetCampaignEntitiesResponse,
} from '../types';

export class ApiError extends Error {
  constructor(
    public status: number,
    public override message: string,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
}

export class TacticalApiClient {
  private baseUrl: string;

  constructor(config?: Partial<ApiClientConfig>) {
    this.baseUrl =
      config?.baseUrl ??
      (import.meta.env.VITE_API_URL ||
        import.meta.env.VITE_API_BASE_URL ||
        'http://localhost:3001');
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setBaseUrl(url: string): void {
    this.baseUrl = url;
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const storage =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : (globalThis as { localStorage?: Storage }).localStorage;
    const storedToken = storage ? storage.getItem('rpg_auth_token') : null;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(storedToken ? { Authorization: `Bearer ${storedToken}` } : {}),
      ...((options?.headers as Record<string, string> | undefined) ?? {}),
    };

    const res = await fetch(url, { ...options, headers });
    const text = await res.text();
    let data: unknown;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    if (!res.ok) {
      const msg = (data as { message?: string })?.message || `HTTP ${res.status}: ${res.statusText}`;
      throw new ApiError(res.status, msg, data);
    }

    return data as T;
  }

  // System & Health
  async checkHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/api/health');
  }

  // Campaign & Entities
  async getCampaign(campaignId: string): Promise<GetCampaignResponse> {
    return this.request<GetCampaignResponse>(`/api/campaigns/${encodeURIComponent(campaignId)}/state`);
  }

  async getCampaignEntities(campaignId: string): Promise<GetCampaignEntitiesResponse> {
    return this.request<GetCampaignEntitiesResponse>(`/api/campaigns/${encodeURIComponent(campaignId)}/entities`);
  }

  // Living Scene Operations
  async startScene(
    campaignId: string,
    req: StartSceneRequest
  ): Promise<StartSceneResponse> {
    return this.request<StartSceneResponse>(`/api/campaigns/${encodeURIComponent(campaignId)}/scene/start`, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async startNextScene(
    campaignId: string,
    req: NextSceneRequest = {}
  ): Promise<NextSceneResponse> {
    return this.request<NextSceneResponse>(`/api/campaigns/${encodeURIComponent(campaignId)}/scene/next`, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async moveParticipant(
    campaignId: string,
    req: SceneMoveRequest
  ): Promise<SceneMoveResponse> {
    return this.request<SceneMoveResponse>(`/api/campaigns/${encodeURIComponent(campaignId)}/scene/move`, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async endTurn(
    campaignId: string,
    req: EndTurnRequest
  ): Promise<EndTurnResponse> {
    return this.request<EndTurnResponse>(`/api/campaigns/${encodeURIComponent(campaignId)}/scene/end-turn`, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async claimItem(
    campaignId: string,
    req: ClaimItemRequest
  ): Promise<ClaimItemResponse> {
    return this.request<ClaimItemResponse>(`/api/campaigns/${encodeURIComponent(campaignId)}/scene/claim_item`, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async resolveScene(
    campaignId: string,
    req: ResolveSceneRequest
  ): Promise<ResolveSceneResponse> {
    return this.request<ResolveSceneResponse>(`/api/campaigns/${encodeURIComponent(campaignId)}/scene/resolve`, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  // Turn Actions
  async processTurnAction(
    campaignId: string,
    req: TurnActionRequest
  ): Promise<TurnActionResponse> {
    return this.request<TurnActionResponse>(`/api/campaigns/${encodeURIComponent(campaignId)}/turn`, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }
}

export const apiClient = new TacticalApiClient();
