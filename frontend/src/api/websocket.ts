/**
 * WebSocket Connection & Event Dispatcher Service
 * Location: src/api/websocket.ts
 */

import { onValue, ref, type Unsubscribe } from 'firebase/database';
import { firebaseRtdb } from '../lib/firebase';
import type {
  TacticalServerEvent,
  InitialSyncPayload,
  SceneStartedPayload,
  SceneUpdatedPayload,
  TurnProcessedPayload,
  ItemClaimedPayload,
  SceneResolvedPayload,
  PartySyncedPayload,
  SceneMovedPayload,
  WsSceneTurnEndedEvent,
  LobbyUpdatedPayload,
  LobbyChatPayload,
  PlayerJoinedPayload,
  ChapterAdvancedPayload,
  CampaignConcludedPayload,
  WsChatMessageEvent,
} from '../types';

export type ConnectionStatus = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'RECONNECTING' | 'ERROR';

export type EventCallback<T = any> = (payload: T) => void;

export interface WebSocketConfig {
  baseUrl: string;
  defaultRoomCode: string;
  initialReconnectDelayMs: number;
  maxReconnectDelayMs: number;
  backoffFactor: number;
  maxRetries: number;
}

function shouldUseFirebaseRtdb(customBaseUrl?: string): boolean {
  if (customBaseUrl || import.meta.env.VITE_WS_BASE_URL) {
    return false;
  }
  if (typeof window === 'undefined' || !window.location?.hostname) {
    return false;
  }
  const host = window.location.hostname;
  return host !== 'localhost' && host !== '127.0.0.1';
}

export class TacticalWebSocketService {
  private ws: WebSocket | null = null;
  private rtdbUnsubscribe: Unsubscribe | null = null;
  private rtdbRoomCode: string | null = null;
  private useRtdb: boolean;
  private config: WebSocketConfig;
  private roomCode: string;
  private status: ConnectionStatus = 'DISCONNECTED';
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private statusListeners: Set<(status: ConnectionStatus) => void> = new Set();
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isIntentionallyClosed = false;

  constructor(customConfig?: Partial<WebSocketConfig>) {
    this.useRtdb = shouldUseFirebaseRtdb(customConfig?.baseUrl);
    this.config = {
      baseUrl: import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:3001',
      defaultRoomCode: '0000',
      initialReconnectDelayMs: 1000,
      maxReconnectDelayMs: 10000,
      backoffFactor: 1.5,
      maxRetries: 10,
      ...customConfig,
    };
    this.roomCode = this.config.defaultRoomCode;
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  public setRoomCode(code: string): void {
    this.roomCode = code;
  }

  public onStatusChange(callback: (status: ConnectionStatus) => void): () => void {
    this.statusListeners.add(callback);
    callback(this.status);
    return () => this.statusListeners.delete(callback);
  }

  private setStatus(newStatus: ConnectionStatus) {
    if (this.status === newStatus) return;
    this.status = newStatus;
    this.statusListeners.forEach((cb) => {
      try {
        cb(newStatus);
      } catch (e) {
        console.error('[TacticalWS] Status listener error:', e);
      }
    });
  }

  private connectRtdb(roomCode: string): void {
    if (this.rtdbUnsubscribe && this.rtdbRoomCode === roomCode) {
      return;
    }
    if (this.rtdbUnsubscribe) {
      this.rtdbUnsubscribe();
      this.rtdbUnsubscribe = null;
    }
    this.rtdbRoomCode = roomCode;
    this.setStatus('CONNECTING');

    let isFirstSnapshot = true;
    const roomRef = ref(firebaseRtdb, `rooms/${encodeURIComponent(roomCode)}/latest_event`);
    this.rtdbUnsubscribe = onValue(
      roomRef,
      (snapshot) => {
        this.setStatus('CONNECTED');
        const data = snapshot.val();
        if (isFirstSnapshot) {
          isFirstSnapshot = false;
          // Ignora evento antigo persistido antes da conexão (estado inicial já vem via HTTP)
          return;
        }
        if (data && typeof data.type === 'string') {
          this.dispatchEvent(data.type, data);
          this.dispatchEvent('*', data);
        }
      },
      (err) => {
        console.warn('[TacticalRTDB] Listener error:', err);
        this.setStatus('ERROR');
      },
    );
  }

  public connect(roomCode?: string): void {
    if (roomCode) this.roomCode = roomCode;
    this.isIntentionallyClosed = false;

    // Em produção (Firebase Hosting / Cloud Run), usa Firebase RTDB em vez de ws://localhost:3001
    if (this.useRtdb) {
      this.connectRtdb(this.roomCode);
      return;
    }

    const isRoomChanging = Boolean(roomCode && roomCode !== this.roomCode);
    const targetUrl = `${this.config.baseUrl}/ws/${encodeURIComponent(roomCode || this.roomCode)}`;
    const isUrlMismatched = Boolean(
      this.ws && (this.ws as any).url && (this.ws as any).url !== targetUrl
    );

    if (isRoomChanging || isUrlMismatched) {
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.reconnectAttempt = 0;

      if (this.ws) {
        const oldWs = this.ws;
        oldWs.onclose = null;
        oldWs.onerror = null;
        oldWs.onmessage = null;
        oldWs.onopen = null;
        try {
          oldWs.close();
        } catch {
          // Ignore error on closing stale socket
        }
        this.ws = null;
      }
    }

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.setStatus(this.reconnectAttempt > 0 ? 'RECONNECTING' : 'CONNECTING');
    const wsUrl = `${this.config.baseUrl}/ws/${encodeURIComponent(this.roomCode)}`;

    try {
      const WebSocketClass = typeof WebSocket !== 'undefined' ? WebSocket : (globalThis as any).WebSocket;
      if (!WebSocketClass) {
        console.warn('[TacticalWS] WebSocket is not supported in this environment.');
        this.setStatus('ERROR');
        return;
      }

      const socket: WebSocket = new WebSocketClass(wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        this.reconnectAttempt = 0;
        this.setStatus('CONNECTED');
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
      };

      socket.onmessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          if (data && typeof data.type === 'string') {
            this.dispatchEvent(data.type, data);
            this.dispatchEvent('*', data);
          }
        } catch {
          console.warn('[TacticalWS] Non-JSON message received:', event.data);
        }
      };

      socket.onerror = (err: Event) => {
        if (this.isIntentionallyClosed) return;
        console.error('[TacticalWS] Socket error:', err);
        this.setStatus('ERROR');
      };

      socket.onclose = () => {
        this.ws = null;
        if (!this.isIntentionallyClosed) {
          this.setStatus('DISCONNECTED');
          this.scheduleReconnect();
        } else {
          this.setStatus('DISCONNECTED');
        }
      };
    } catch (err) {
      if (!this.isIntentionallyClosed) {
        console.error('[TacticalWS] Failed to create WebSocket connection:', err);
        this.setStatus('ERROR');
        this.scheduleReconnect();
      }
    }
  }

  public disconnect(): void {
    this.isIntentionallyClosed = true;
    if (this.rtdbUnsubscribe) {
      this.rtdbUnsubscribe();
      this.rtdbUnsubscribe = null;
      this.rtdbRoomCode = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onerror = null;
      this.ws.onclose = null;
      try {
        this.ws.close();
      } catch {
        // Ignore error on aborting socket
      }
      this.ws = null;
    }
    this.setStatus('DISCONNECTED');
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempt >= this.config.maxRetries) {
      console.warn('[TacticalWS] Max reconnection attempts reached.');
      return;
    }
    const delay = Math.min(
      this.config.maxReconnectDelayMs,
      this.config.initialReconnectDelayMs * Math.pow(this.config.backoffFactor, this.reconnectAttempt)
    );
    const jitter = Math.random() * 500;
    this.reconnectAttempt++;
    this.reconnectTimer = setTimeout(() => this.connect(), delay + jitter);
  }

  public send(message: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.warn('[TacticalWS] Cannot send message, socket not OPEN');
      return false;
    }
    this.ws.send(JSON.stringify(message));
    return true;
  }

  // Type-safe event subscription
  public on(event: 'INITIAL_SYNC', cb: EventCallback<InitialSyncPayload>): () => void;
  public on(event: 'SCENE_STARTED', cb: EventCallback<SceneStartedPayload>): () => void;
  public on(event: 'SCENE_UPDATED', cb: EventCallback<SceneUpdatedPayload>): () => void;
  public on(event: 'TURN_PROCESSED', cb: EventCallback<TurnProcessedPayload>): () => void;
  public on(event: 'ITEM_CLAIMED', cb: EventCallback<ItemClaimedPayload>): () => void;
  public on(event: 'SCENE_RESOLVED', cb: EventCallback<SceneResolvedPayload>): () => void;
  public on(event: 'PARTY_SYNCED', cb: EventCallback<PartySyncedPayload>): () => void;
  public on(event: 'SCENE_MOVED', cb: EventCallback<SceneMovedPayload>): () => void;
  public on(event: 'SCENE_TURN_ENDED', cb: EventCallback<WsSceneTurnEndedEvent>): () => void;
  public on(event: 'LOBBY_UPDATED', cb: EventCallback<LobbyUpdatedPayload>): () => void;
  public on(event: 'LOBBY_CHAT', cb: EventCallback<LobbyChatPayload>): () => void;
  public on(event: 'PLAYER_JOINED', cb: EventCallback<PlayerJoinedPayload>): () => void;
  public on(event: 'CHAPTER_ADVANCED', cb: EventCallback<ChapterAdvancedPayload>): () => void;
  public on(event: 'CAMPAIGN_CONCLUDED', cb: EventCallback<CampaignConcludedPayload>): () => void;
  public on(event: 'CHAT_MESSAGE', cb: EventCallback<WsChatMessageEvent>): () => void;
  public on(event: '*', cb: EventCallback<TacticalServerEvent>): () => void;
  public on(event: string, cb: EventCallback): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(cb);
    return () => {
      this.listeners.get(event)?.delete(cb);
    };
  }

  public dispatchEvent(type: string, payload: unknown): void {
    const handlers = this.listeners.get(type);
    if (handlers) {
      handlers.forEach((cb) => {
        try {
          cb(payload);
        } catch (e) {
          console.error(`[TacticalWS] Error executing listener for '${type}':`, e);
        }
      });
    }
  }
}

export const wsService = new TacticalWebSocketService();
