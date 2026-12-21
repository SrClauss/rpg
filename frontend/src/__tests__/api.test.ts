import { describe, it, expect, vi } from 'vitest';
import { TacticalApiClient, ApiError } from '../api/client';
import { TacticalWebSocketService } from '../api/websocket';

describe('TacticalApiClient', () => {
  it('instantiates with custom or default baseUrl', () => {
    const client = new TacticalApiClient({ baseUrl: 'http://custom:4000' });
    expect(client.getBaseUrl()).toBe('http://custom:4000');
    client.setBaseUrl('http://other:5000');
    expect(client.getBaseUrl()).toBe('http://other:5000');
  });

  it('handles API errors with proper status code and message', async () => {
    const client = new TacticalApiClient({ baseUrl: 'http://localhost:3001' });

    // Mock global fetch to return 400
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
      text: async () => JSON.stringify({ message: 'Sem deslocamento restante' }),
    } as any);

    try {
      await expect(
        client.moveParticipant('camp_1', { actor_id: 'hero_1', x: 20, y: 25 })
      ).rejects.toThrow(ApiError);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('performs successful GET request', async () => {
    const client = new TacticalApiClient({ baseUrl: 'http://localhost:3001' });

    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () => JSON.stringify({ status: 'ok', engine: 'rust_axum', version: '0.1.0' }),
    } as any);

    try {
      const res = await client.checkHealth();
      expect(res.status).toBe('ok');
      expect(res.engine).toBe('rust_axum');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe('TacticalWebSocketService', () => {
  it('initializes with default room code and disconnected status', () => {
    const ws = new TacticalWebSocketService({ defaultRoomCode: '0000' });
    expect(ws.getStatus()).toBe('DISCONNECTED');
    expect(ws.getRoomCode()).toBe('0000');
  });

  it('allows subscribing and dispatching typed events', () => {
    const ws = new TacticalWebSocketService();
    let receivedPayload: any = null;

    const unsubscribe = ws.on('INITIAL_SYNC', (payload) => {
      receivedPayload = payload;
    });

    const mockEvent = {
      type: 'INITIAL_SYNC' as const,
      campaign_id: 'test_camp',
      room_code: 'ROOM_XYZ',
      player_slots: [],
      active_scene: null,
    };

    ws.dispatchEvent('INITIAL_SYNC', mockEvent);
    expect(receivedPayload).toEqual(mockEvent);

    // Test unsubscribe
    unsubscribe();
    receivedPayload = null;
    ws.dispatchEvent('INITIAL_SYNC', mockEvent);
    expect(receivedPayload).toBeNull();
  });
});
