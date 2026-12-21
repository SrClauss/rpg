import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TacticalWebSocketService } from '../api/websocket';
import { useTacticalStore } from '../store/useTacticalStore';
import { apiClient, ApiError } from '../api/client';
import { ambushScenario } from '../scenarios/ambush';
import { villageScenario } from '../scenarios/village';
import type { LivingScene } from '../types';

// Mock WebSocket class for testing room transitions
class MockWebSocket {
  static OPEN = 1;
  static CLOSED = 3;
  static CONNECTING = 0;
  static CLOSING = 2;

  public readyState: number = MockWebSocket.CONNECTING;
  public url: string;
  public onopen: (() => void) | null = null;
  public onclose: (() => void) | null = null;
  public onerror: ((err: any) => void) | null = null;
  public onmessage: ((event: { data: string }) => void) | null = null;
  public sentMessages: string[] = [];
  public closeCallCount = 0;

  constructor(url: string) {
    this.url = url;
    setTimeout(() => {
      if (this.readyState === MockWebSocket.CONNECTING) {
        this.readyState = MockWebSocket.OPEN;
        this.onopen?.();
      }
    }, 5);
  }

  send(data: string) {
    this.sentMessages.push(data);
  }

  close() {
    this.closeCallCount++;
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.();
  }

  simulateServerMessage(data: any) {
    const raw = typeof data === 'string' ? data : JSON.stringify(data);
    this.onmessage?.({ data: raw });
  }

  simulateServerError(err: any = new Error('Socket failure')) {
    this.onerror?.(err);
  }

  simulateServerDisconnect() {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.();
  }
}

describe('Challenger 2 Adversarial Verification Suite', () => {
  let originalWebSocket: any;

  beforeEach(() => {
    originalWebSocket = (globalThis as any).WebSocket;
    (globalThis as any).WebSocket = MockWebSocket;
    // Reset store state
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      activeRuler: null,
      halos: null,
      pendingMove: null,
      eventLogs: [],
      roomCode: '0000',
      campaignId: 'camp_test',
    });
  });

  afterEach(() => {
    (globalThis as any).WebSocket = originalWebSocket;
    vi.restoreAllMocks();
  });

  // =========================================================================
  // AREA 1: Scenario switches during in-flight move rejections
  // =========================================================================
  describe('Area 1: Scenario switches during in-flight move rejections', () => {
    it('does not overwrite newly switched scenario (ambush -> village) when move rejects', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      expect(useTacticalStore.getState().scene?.scene_id).toBe('scene_forest_ambush');

      let rejectPromise!: (err: any) => void;
      const delayedPromise = new Promise((_, reject) => {
        rejectPromise = reject;
      });

      const spy = vi.spyOn(apiClient, 'moveParticipant').mockReturnValueOnce(delayedPromise as any);

      // Start move
      const movePromise = useTacticalStore.getState().moveToken('hero_valeros', 20, 20);

      // Immediate scenario switch to village
      useTacticalStore.getState().loadDemoScenario('village');
      expect(useTacticalStore.getState().scene?.scene_id).toBe('scene_peaceful_village');
      const villageHeroPos = useTacticalStore.getState().scene?.participants[0].position;

      // Now server rejects the original move
      rejectPromise(new ApiError(400, 'Invalid move route on server'));
      const res = await movePromise;

      expect(res.success).toBe(false);
      // Verify village scene was not mutated
      const currentScene = useTacticalStore.getState().scene;
      expect(currentScene?.scene_id).toBe('scene_peaceful_village');
      expect(currentScene?.participants[0].position).toEqual(villageHeroPos);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
      spy.mockRestore();
    });

    it('does not corrupt state when switching across multiple scenarios (ambush -> village -> bossLair)', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');

      let rejectPromise!: (err: any) => void;
      const delayedPromise = new Promise((_, reject) => {
        rejectPromise = reject;
      });
      vi.spyOn(apiClient, 'moveParticipant').mockReturnValueOnce(delayedPromise as any);

      const movePromise = useTacticalStore.getState().moveToken('hero_valeros', 20, 20);

      // Switch multiple times
      useTacticalStore.getState().loadDemoScenario('village');
      useTacticalStore.getState().loadDemoScenario('bossLair');
      expect(useTacticalStore.getState().scene?.scene_id).toBe('scene_boss_lair');

      // Server rejects
      rejectPromise(new ApiError(500, 'Database error'));
      await movePromise;

      // Boss Lair must remain active and unaffected
      expect(useTacticalStore.getState().scene?.scene_id).toBe('scene_boss_lair');
      expect(useTacticalStore.getState().scene?.title).toBe('Câmara do Trono Carmesim');
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });

    it('does not corrupt participants if scenario is re-loaded fresh before rejection', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const initialPos = ambushScenario.participants[0].position;

      let rejectPromise!: (err: any) => void;
      const delayedPromise = new Promise((_, reject) => {
        rejectPromise = reject;
      });
      vi.spyOn(apiClient, 'moveParticipant').mockReturnValueOnce(delayedPromise as any);

      const movePromise = useTacticalStore.getState().moveToken('hero_valeros', 20, 20);

      // Re-load fresh ambush
      useTacticalStore.getState().loadDemoScenario('ambush');
      expect(useTacticalStore.getState().pendingMove).toBeNull();

      // Server rejects stale move
      rejectPromise(new ApiError(403, 'Forbidden'));
      await movePromise;

      // Re-loaded scenario must have clean initial position, not corrupted
      const hero = useTacticalStore.getState().scene?.participants.find((p) => p.id === 'hero_valeros');
      expect(hero?.position).toEqual(initialPos);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });

    it('handles WebSocket SCENE_UPDATED arriving during in-flight move rejection', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');

      let rejectPromise!: (err: any) => void;
      const delayedPromise = new Promise((_, reject) => {
        rejectPromise = reject;
      });
      vi.spyOn(apiClient, 'moveParticipant').mockReturnValueOnce(delayedPromise as any);

      const movePromise = useTacticalStore.getState().moveToken('hero_valeros', 20, 20);

      // Server broadcasts authoritative scene update via WS before REST rejection returns
      const serverScene: LivingScene = {
        ...ambushScenario,
        title: 'Authoritative Server Ambush',
        round_number: 5,
      };
      useTacticalStore.getState().handleSceneUpdated({
        type: 'SCENE_UPDATED',
        active_scene: serverScene,
      });

      expect(useTacticalStore.getState().scene?.round_number).toBe(5);
      expect(useTacticalStore.getState().pendingMove).toBeNull();

      // Now REST rejects
      rejectPromise(new ApiError(409, 'Conflict'));
      await movePromise;

      // Authoritative round number 5 remains, pendingMove is null
      expect(useTacticalStore.getState().scene?.round_number).toBe(5);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });

    it('does not throw or resurrect scene if scene was resolved while move in-flight', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');

      let rejectPromise!: (err: any) => void;
      const delayedPromise = new Promise((_, reject) => {
        rejectPromise = reject;
      });
      vi.spyOn(apiClient, 'moveParticipant').mockReturnValueOnce(delayedPromise as any);

      const movePromise = useTacticalStore.getState().moveToken('hero_valeros', 20, 20);

      // Scene ends while move was in flight
      useTacticalStore.getState().handleSceneResolved({
        type: 'SCENE_RESOLVED',
        campaign_id: 'camp_test',
        resolution: 'Party Defeated',
        xp_awarded: 0,
      } as any);

      expect(useTacticalStore.getState().scene).toBeNull();

      // REST rejects
      rejectPromise(new Error('Network drop'));
      const res = await movePromise;

      expect(res.success).toBe(false);
      expect(useTacticalStore.getState().scene).toBeNull();
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });
  });

  // =========================================================================
  // AREA 2: pendingMove is cleared on success without active_scene
  // =========================================================================
  describe('Area 2: pendingMove clearing under all server response variants', () => {
    it('clears pendingMove when server responds with success but active_scene is undefined', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        movement_cost_ft: 10,
      } as any);

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
      expect(res.success).toBe(true);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });

    it('clears pendingMove when server responds with active_scene is null', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: null,
      } as any);

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
      expect(res.success).toBe(true);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });

    it('clears pendingMove when server responds with full active_scene', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const updatedScene: LivingScene = {
        ...ambushScenario,
        round_number: 2,
      };
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: updatedScene,
      } as any);

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
      expect(res.success).toBe(true);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
      expect(useTacticalStore.getState().scene?.round_number).toBe(2);
    });

    it('clears pendingMove on network timeout / fetch error', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      vi.spyOn(apiClient, 'moveParticipant').mockRejectedValueOnce(new TypeError('Failed to fetch'));

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
      expect(res.success).toBe(false);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });

    it('clears pendingMove on HTTP 400 bad request', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      vi.spyOn(apiClient, 'moveParticipant').mockRejectedValueOnce(new ApiError(400, 'Bad move'));

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
      expect(res.success).toBe(false);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });

    it('clears pendingMove when handleTurnProcessed is dispatched', () => {
      useTacticalStore.setState({
        pendingMove: { tokenId: 'hero_valeros', originalPos: [10, 20], originalBudget: 30 },
      });
      useTacticalStore.getState().handleTurnProcessed({
        type: 'TURN_PROCESSED',
        active_scene: ambushScenario,
      } as any);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });
  });

  // =========================================================================
  // AREA 3: WebSocket room transitions cleanly switch rooms
  // =========================================================================
  describe('Area 3: WebSocket room transitions', () => {
    it('detaches listeners and closes existing socket on room change', () => {
      const wsService = new TacticalWebSocketService({ baseUrl: 'ws://localhost:3001', defaultRoomCode: 'ROOM_ALPHA' });
      wsService.connect('ROOM_ALPHA');

      const socketA = (wsService as any).ws as MockWebSocket;
      expect(socketA).toBeDefined();
      expect(socketA.url).toBe('ws://localhost:3001/ws/ROOM_ALPHA');

      // Now switch to ROOM_BETA
      wsService.connect('ROOM_BETA');

      // Old socket must have its handlers nullified and close called
      expect(socketA.onclose).toBeNull();
      expect(socketA.onerror).toBeNull();
      expect(socketA.onmessage).toBeNull();
      expect(socketA.onopen).toBeNull();
      expect(socketA.closeCallCount).toBeGreaterThanOrEqual(1);

      const socketB = (wsService as any).ws as MockWebSocket;
      expect(socketB).toBeDefined();
      expect(socketB).not.toBe(socketA);
      expect(socketB.url).toBe('ws://localhost:3001/ws/ROOM_BETA');
      expect(wsService.getRoomCode()).toBe('ROOM_BETA');

      wsService.disconnect();
    });

    it('cancels pending reconnect timer and resets attempts on room change', () => {
      vi.useFakeTimers();
      const wsService = new TacticalWebSocketService({
        baseUrl: 'ws://localhost:3001',
        defaultRoomCode: 'ROOM_OLD',
        initialReconnectDelayMs: 2000,
      });

      wsService.connect('ROOM_OLD');
      const socket = (wsService as any).ws as MockWebSocket;
      // Simulate socket error and disconnect
      socket.simulateServerError();
      socket.simulateServerDisconnect();

      expect(wsService.getStatus()).toBe('DISCONNECTED');
      expect((wsService as any).reconnectTimer).not.toBeNull();
      expect((wsService as any).reconnectAttempt).toBe(1);

      // Switch room while reconnect timer is ticking
      wsService.connect('ROOM_NEW');

      // Reconnect attempt reset to 0
      expect((wsService as any).reconnectAttempt).toBe(0);
      expect(wsService.getRoomCode()).toBe('ROOM_NEW');
      expect((wsService as any).ws.url).toBe('ws://localhost:3001/ws/ROOM_NEW');

      vi.useRealTimers();
      wsService.disconnect();
    });

    it('handles rapid sequential room transitions (R1 -> R2 -> R3 -> R4)', () => {
      const wsService = new TacticalWebSocketService({ baseUrl: 'ws://localhost:3001', defaultRoomCode: 'R1' });
      wsService.connect('R1');
      const s1 = (wsService as any).ws;

      wsService.connect('R2');
      const s2 = (wsService as any).ws;

      wsService.connect('R3');
      const s3 = (wsService as any).ws;

      wsService.connect('R4');
      const s4 = (wsService as any).ws;

      // S1, S2, S3 must be closed with nullified handlers
      expect(s1.onmessage).toBeNull();
      expect(s2.onmessage).toBeNull();
      expect(s3.onmessage).toBeNull();
      expect(s4.url).toBe('ws://localhost:3001/ws/R4');
      expect(wsService.getRoomCode()).toBe('R4');

      wsService.disconnect();
    });

    it('correctly URL-encodes room codes with special characters and spaces', () => {
      const wsService = new TacticalWebSocketService({ baseUrl: 'ws://localhost:3001', defaultRoomCode: '0000' });
      wsService.connect('Tavern 42 / VIP & Secret');

      expect((wsService as any).ws.url).toBe('ws://localhost:3001/ws/Tavern%2042%20%2F%20VIP%20%26%20Secret');
      wsService.disconnect();
    });

    it('ignores late server messages on old socket after room switch', () => {
      const wsService = new TacticalWebSocketService({ baseUrl: 'ws://localhost:3001', defaultRoomCode: 'ROOM_A' });
      wsService.connect('ROOM_A');
      const oldSocket = (wsService as any).ws as MockWebSocket;

      const receivedMessages: any[] = [];
      wsService.on('*', (data) => receivedMessages.push(data));

      // Switch to ROOM_B
      wsService.connect('ROOM_B');

      // Stale message arrives on oldSocket
      oldSocket.simulateServerMessage({ type: 'SCENE_STARTED', scene: { title: 'Ghost Room' } });

      // Must NOT be processed
      expect(receivedMessages.length).toBe(0);

      wsService.disconnect();
    });

    it('switches room when setRoomCode is used then connect() is called with no arguments', () => {
      const wsService = new TacticalWebSocketService({ baseUrl: 'ws://localhost:3001', defaultRoomCode: '0000' });
      wsService.connect('0000');
      expect((wsService as any).ws.url).toBe('ws://localhost:3001/ws/0000');

      // Change code via setter
      wsService.setRoomCode('ROOM_SETTER');
      // Connect without arguments
      wsService.connect();

      expect((wsService as any).ws.url).toBe('ws://localhost:3001/ws/ROOM_SETTER');
      expect(wsService.getRoomCode()).toBe('ROOM_SETTER');

      wsService.disconnect();
    });
  });

  // =========================================================================
  // AREA 4: Scene resolution cleanup
  // =========================================================================
  describe('Area 4: Scene resolution cleanup', () => {
    it('handleSceneResolved nullifies scene, activeTurnTokenId, selectedTokenId, hoveredToken, activeRuler, halos, pendingMove', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      useTacticalStore.getState().selectToken('hero_valeros');
      useTacticalStore.getState().setHoveredToken({
        token: ambushScenario.participants[0],
        screenPos: { x: 50, y: 50 },
      });
      useTacticalStore.getState().setRuler({
        from: [10, 20],
        to: [15, 20],
        distanceFt: 5,
      });
      useTacticalStore.setState({
        pendingMove: { tokenId: 'hero_valeros', originalPos: [10, 20], originalBudget: 30 },
      });

      expect(useTacticalStore.getState().scene).not.toBeNull();
      expect(useTacticalStore.getState().selectedTokenId).toBe('hero_valeros');
      expect(useTacticalStore.getState().hoveredToken).not.toBeNull();
      expect(useTacticalStore.getState().activeRuler).not.toBeNull();
      expect(useTacticalStore.getState().halos).not.toBeNull();
      expect(useTacticalStore.getState().pendingMove).not.toBeNull();

      // Resolve scene
      useTacticalStore.getState().handleSceneResolved({
        type: 'SCENE_RESOLVED',
        campaign_id: 'camp_test',
        resolution: 'Party Achieved Objective',
        xp_awarded: 1200,
      } as any);

      const state = useTacticalStore.getState();
      expect(state.scene).toBeNull();
      expect(state.activeTurnTokenId).toBeNull();
      expect(state.selectedTokenId).toBeNull();
      expect(state.hoveredToken).toBeNull();
      expect(state.activeRuler).toBeNull();
      expect(state.halos).toBeNull();
      expect(state.pendingMove).toBeNull();
    });

    it('methods handle null scene gracefully without crashing or throwing', async () => {
      // Scene is null
      expect(useTacticalStore.getState().scene).toBeNull();

      // moveToken returns safe error
      const moveRes = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
      expect(moveRes.success).toBe(false);
      expect(moveRes.reason).toBe('Nenhuma cena ativa no momento.');

      // endTurn does not throw
      await expect(useTacticalStore.getState().endTurn()).resolves.not.toThrow();

      // recomputeHalos does not throw and leaves halos null
      expect(() => useTacticalStore.getState().recomputeHalos()).not.toThrow();
      expect(useTacticalStore.getState().halos).toBeNull();

      // toggleSceneMode toggles cleanly
      expect(() => useTacticalStore.getState().toggleSceneMode()).not.toThrow();
      expect(useTacticalStore.getState().sceneMode).toBe('combat');
    });

    it('setScene also cleanly resets selection, hover, ruler, and pendingMove', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      useTacticalStore.getState().selectToken('enemy_goblin_1');
      useTacticalStore.getState().setHoveredToken({
        token: ambushScenario.participants[2],
        screenPos: { x: 30, y: 30 },
      });
      useTacticalStore.setState({
        pendingMove: { tokenId: 'enemy_goblin_1', originalPos: [45, 10], originalBudget: 30 },
      });

      // Now set another scene
      useTacticalStore.getState().setScene(villageScenario);

      const state = useTacticalStore.getState();
      expect(state.scene?.scene_id).toBe('scene_peaceful_village');
      expect(state.selectedTokenId).toBeNull();
      expect(state.hoveredToken).toBeNull();
      expect(state.activeRuler).toBeNull();
      expect(state.pendingMove).toBeNull();
    });
  });
});
