import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TacticalWebSocketService } from '../api/websocket';
import { useTacticalStore } from '../store/useTacticalStore';
import { apiClient, ApiError } from '../api/client';
import { ambushScenario } from '../scenarios/ambush';

// Mock WebSocket class for testing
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

  constructor(url: string) {
    this.url = url;
    // Simulate async connection
    setTimeout(() => {
      if (this.readyState === MockWebSocket.CONNECTING) {
        this.readyState = MockWebSocket.OPEN;
        this.onopen?.();
      }
    }, 10);
  }

  send(data: string) {
    this.sentMessages.push(data);
  }

  close() {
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

describe('Adversarial Challenge 1: WebSocket Connection Lifecycle & Reconnect Resilience', () => {
  let originalWebSocket: any;

  beforeEach(() => {
    originalWebSocket = (globalThis as any).WebSocket;
    (globalThis as any).WebSocket = MockWebSocket;
    vi.useFakeTimers();
  });

  afterEach(() => {
    (globalThis as any).WebSocket = originalWebSocket;
    vi.useRealTimers();
  });

  it('correctly transitions through DISCONNECTED -> CONNECTING -> CONNECTED state', async () => {
    const ws = new TacticalWebSocketService({
      baseUrl: 'ws://localhost:3001',
      defaultRoomCode: 'TEST_ROOM',
    });

    const statusChanges: string[] = [];
    ws.onStatusChange((status) => statusChanges.push(status));

    expect(ws.getStatus()).toBe('DISCONNECTED');
    ws.connect();
    expect(ws.getStatus()).toBe('CONNECTING');

    // Advance timers so mock socket opens
    await vi.advanceTimersByTimeAsync(20);
    expect(ws.getStatus()).toBe('CONNECTED');
    expect(statusChanges).toEqual(['DISCONNECTED', 'CONNECTING', 'CONNECTED']);

    ws.disconnect();
    expect(ws.getStatus()).toBe('DISCONNECTED');
  });

  it('tolerates non-JSON and malformed payloads without crashing', async () => {
    const ws = new TacticalWebSocketService({ baseUrl: 'ws://localhost:3001' });
    ws.connect();
    await vi.advanceTimersByTimeAsync(20);

    const receivedEvents: any[] = [];
    ws.on('*', (payload) => receivedEvents.push(payload));

    const socketInstance = (ws as any).ws as MockWebSocket;
    expect(socketInstance).toBeDefined();

    // Send malformed non-JSON strings
    socketInstance.simulateServerMessage('THIS_IS_NOT_JSON');
    socketInstance.simulateServerMessage('{ incomplete_json: ');
    socketInstance.simulateServerMessage('');
    socketInstance.simulateServerMessage('12345');
    socketInstance.simulateServerMessage('null');
    socketInstance.simulateServerMessage('{"no_type_field": true}');

    // None should crash or register as valid events
    expect(receivedEvents.length).toBe(0);

    // Now send valid event
    socketInstance.simulateServerMessage({ type: 'SCENE_STARTED', scene: { id: 's1' } });
    expect(receivedEvents.length).toBe(1);
    expect(receivedEvents[0].type).toBe('SCENE_STARTED');

    ws.disconnect();
  });

  it('handles unexpected server disconnect and enters exponential backoff reconnect', async () => {
    const ws = new TacticalWebSocketService({
      baseUrl: 'ws://localhost:3001',
      initialReconnectDelayMs: 100,
      maxReconnectDelayMs: 1000,
      backoffFactor: 2,
      maxRetries: 3,
    });

    ws.connect();
    await vi.advanceTimersByTimeAsync(20);
    expect(ws.getStatus()).toBe('CONNECTED');

    const socketInstance = (ws as any).ws as MockWebSocket;

    // Simulate unexpected server drop
    socketInstance.simulateServerDisconnect();
    expect(ws.getStatus()).toBe('DISCONNECTED');

    // After backoff timer (100ms + up to 500ms jitter), it should attempt reconnect
    await vi.advanceTimersByTimeAsync(650);
    expect(ws.getStatus()).toBe('CONNECTED');

    ws.disconnect();
  });

  it('stops reconnecting after maxRetries is reached', async () => {
    // A WebSocket mock that always fails immediately
    class FailingWebSocket {
      public readyState = MockWebSocket.CONNECTING;
      public onclose: (() => void) | null = null;
      public onerror: ((e: any) => void) | null = null;
      constructor() {
        setTimeout(() => {
          this.onerror?.(new Error('Connection refused'));
          this.readyState = MockWebSocket.CLOSED;
          this.onclose?.();
        }, 5);
      }
      close() {}
      send() {}
    }

    (globalThis as any).WebSocket = FailingWebSocket;

    const ws = new TacticalWebSocketService({
      baseUrl: 'ws://localhost:3001',
      initialReconnectDelayMs: 50,
      maxReconnectDelayMs: 200,
      backoffFactor: 1.5,
      maxRetries: 3,
    });

    ws.connect();
    // Advance enough time for initial try + 3 retries
    for (let i = 0; i < 5; i++) {
      await vi.advanceTimersByTimeAsync(1000);
    }

    // Reconnection attempts should be capped at maxRetries (3)
    expect((ws as any).reconnectAttempt).toBe(3);
    ws.disconnect();
  });

  it('cleans up pending reconnect timers when disconnect() is called', async () => {
    const ws = new TacticalWebSocketService({
      baseUrl: 'ws://localhost:3001',
      initialReconnectDelayMs: 500,
    });

    ws.connect();
    await vi.advanceTimersByTimeAsync(20);
    expect(ws.getStatus()).toBe('CONNECTED');

    // Simulate unexpected drop
    ((ws as any).ws as MockWebSocket).simulateServerDisconnect();
    expect((ws as any).reconnectTimer).not.toBeNull();

    // User calls disconnect() intentionally
    ws.disconnect();
    expect((ws as any).reconnectTimer).toBeNull();
    expect(ws.getStatus()).toBe('DISCONNECTED');

    // Advance time past reconnect delay - should NOT reconnect
    await vi.advanceTimersByTimeAsync(2000);
    expect(ws.getStatus()).toBe('DISCONNECTED');
  });

  it('isolates listener errors so one broken callback does not crash others', async () => {
    const ws = new TacticalWebSocketService();
    let secondListenerCalled = false;

    ws.on('SCENE_STARTED', () => {
      throw new Error('Exploding listener');
    });

    ws.on('SCENE_STARTED', () => {
      secondListenerCalled = true;
    });

    // Dispatching should catch the error and execute the second listener
    expect(() => {
      ws.dispatchEvent('SCENE_STARTED', { type: 'SCENE_STARTED' });
    }).not.toThrow();

    expect(secondListenerCalled).toBe(true);
  });
});

describe('Adversarial Challenge 2: Optimistic Move Rollback on REST Rejection', () => {
  beforeEach(() => {
    // Clean store state before each test
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      eventLogs: [],
      halos: null,
      pendingMove: null,
      campaignId: 'camp_test',
    });
  });

  it('rolls back position, movement budget, and halos when REST rejects with 400', async () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    const store = useTacticalStore.getState();

    expect(store.sceneMode).toBe('combat');
    expect(store.activeTurnTokenId).toBe('hero_valeros');

    const hero = store.scene!.participants.find((p) => p.id === 'hero_valeros')!;
    const initialPos = hero.position ? ([...hero.position] as [number, number]) : [0, 0]; // [15, 20]
    const initialBudget = hero.actions_budget.movement_remaining_ft; // 30

    // Mock API rejection (e.g. server validation failure)
    const spy = vi.spyOn(apiClient, 'moveParticipant').mockRejectedValueOnce(
      new ApiError(400, 'Movimento ilegal: servidor rejeitou a rota')
    );

    // Target: [20, 20] (5ft step)
    const result = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);

    expect(result.success).toBe(false);
    expect(result.reason).toContain('Movimento ilegal');

    // Verify rollback in store
    const updatedStore = useTacticalStore.getState();
    const rolledBackHero = updatedStore.scene!.participants.find((p) => p.id === 'hero_valeros')!;

    expect(rolledBackHero.position).toEqual(initialPos);
    expect(rolledBackHero.actions_budget.movement_remaining_ft).toBe(initialBudget);
    expect(updatedStore.pendingMove).toBeNull();

    // Verify halos recomputed around rolled-back position
    expect(updatedStore.halos).not.toBeNull();
    const originKey = `${initialPos[0] / 5},${initialPos[1] / 5}`;
    expect(updatedStore.halos!.distances.get(originKey)).toBe(0);

    spy.mockRestore();
  });

  it('rolls back cleanly on sudden network timeout / offline fetch error', async () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    const store = useTacticalStore.getState();
    const hero = store.scene!.participants.find((p) => p.id === 'hero_valeros')!;
    const initialPos = hero.position ? ([...hero.position] as [number, number]) : [0, 0];

    const spy = vi.spyOn(apiClient, 'moveParticipant').mockRejectedValueOnce(
      new TypeError('Failed to fetch (Network connection lost)')
    );

    const result = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);

    expect(result.success).toBe(false);
    expect(result.reason).toContain('Failed to fetch');

    const updatedHero = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
    expect(updatedHero.position).toEqual(initialPos);
    expect(useTacticalStore.getState().pendingMove).toBeNull();

    spy.mockRestore();
  });

  it('rejects moves locally without network emission when moving into solid obstacles', async () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    const spy = vi.spyOn(apiClient, 'moveParticipant');

    // In ambush, obs_tree_1 is at [30, 15] and blocks_movement: true
    const result = await useTacticalStore.getState().moveToken('hero_valeros', 30, 15);

    expect(result.success).toBe(false);
    expect(result.reason).toContain('Célula intransponível');
    expect(spy).not.toHaveBeenCalled();

    spy.mockRestore();
  });

  it('rejects moves locally when participant movement budget is exhausted', async () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    const spy = vi.spyOn(apiClient, 'moveParticipant');

    // Exhaust Valeros budget
    const state = useTacticalStore.getState();
    const updatedParticipants = state.scene!.participants.map((p) =>
      p.id === 'hero_valeros'
        ? { ...p, actions_budget: { ...p.actions_budget, movement_remaining_ft: 0 } }
        : p
    );
    useTacticalStore.setState({
      scene: { ...state.scene!, participants: updatedParticipants },
    });

    const result = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
    expect(result.success).toBe(false);
    expect(result.reason).toContain('Sem deslocamento restante');
    expect(spy).not.toHaveBeenCalled();

    spy.mockRestore();
  });

  it('rejects moves locally when attempting to move into a cell occupied by a hostile token', async () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    const spy = vi.spyOn(apiClient, 'moveParticipant');

    // In ambush, enemy_goblin_1 is at [45, 15]
    const result = await useTacticalStore.getState().moveToken('hero_valeros', 45, 15);
    expect(result.success).toBe(false);
    expect(result.reason).toContain('Espaço ocupado por criatura hostil');
    expect(spy).not.toHaveBeenCalled();

    spy.mockRestore();
  });

  it('properly updates and clears pendingMove when REST move succeeds', async () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    const originalScene = useTacticalStore.getState().scene!;

    const updatedScene = {
      ...originalScene,
      participants: originalScene.participants.map((p) =>
        p.id === 'hero_valeros'
          ? { ...p, position: [20, 20] as [number, number], actions_budget: { ...p.actions_budget, movement_remaining_ft: 25 } }
          : p
      ),
    };

    const spy = vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
      status: 'success',
      active_scene: updatedScene,
    });

    const result = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
    expect(result.success).toBe(true);
    expect(useTacticalStore.getState().pendingMove).toBeNull();
    expect(useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!.position).toEqual([20, 20]);

    spy.mockRestore();
  });
});

describe('Adversarial Challenge 3: Scenario Switching & State Hydration Stress Test', () => {
  beforeEach(() => {
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      eventLogs: [],
      halos: null,
      pendingMove: null,
    });
  });

  it('survives 100 rapid scenario switches without state corruption, stale IDs, or leaks', () => {
    const keys: ('village' | 'ambush' | 'bossLair')[] = ['village', 'ambush', 'bossLair'];

    for (let i = 0; i < 100; i++) {
      const targetKey = keys[i % 3];
      // Set some dummy transient state before switching to test if it cleans up
      useTacticalStore.getState().selectToken('random_token_stale');
      useTacticalStore.getState().setRuler({ from: [0, 0], to: [10, 10], distanceFt: 10 });

      useTacticalStore.getState().loadDemoScenario(targetKey);
      const state = useTacticalStore.getState();

      // Invariants for each scenario
      expect(state.selectedScenarioKey).toBe(targetKey);
      expect(state.scene).not.toBeNull();
      expect(state.selectedTokenId).toBeNull(); // Must be cleared
      expect(state.activeRuler).toBeNull();     // Must be cleared
      expect(state.hoveredToken).toBeNull();    // Must be cleared

      if (targetKey === 'village') {
        expect(state.sceneMode).toBe('descriptive');
        expect(state.scene!.biome).toBe('village');
        expect(state.scene!.in_combat).toBe(false);
        expect(state.activeTurnTokenId).toBe('hero_valeros');
        expect(state.halos).toBeNull(); // Descriptive mode must NOT compute combat halos
      } else if (targetKey === 'ambush') {
        expect(state.sceneMode).toBe('combat');
        expect(state.scene!.biome).toBe('forest');
        expect(state.scene!.in_combat).toBe(true);
        expect(state.activeTurnTokenId).toBe('hero_valeros');
        expect(state.halos).not.toBeNull();
        expect(state.halos!.normalCells.size).toBeGreaterThan(0);
        expect(state.halos!.dashCells.size).toBeGreaterThan(0);
      } else if (targetKey === 'bossLair') {
        expect(state.sceneMode).toBe('combat');
        expect(state.scene!.biome).toBe('dungeon');
        expect(state.scene!.in_combat).toBe(true);
        expect(state.activeTurnTokenId).toBe('boss_malakor');
        expect(state.halos).not.toBeNull();
        expect(state.halos!.normalCells.size).toBeGreaterThan(0);
      }
    }
  });

  it('caps event logs at 100 entries even under rapid log injection', () => {
    for (let i = 0; i < 150; i++) {
      useTacticalStore.getState().addLog(`Stress test entry #${i}`, 'STRESS');
    }

    const logs = useTacticalStore.getState().eventLogs;
    expect(logs.length).toBe(100);
    expect(logs[0].message).toBe('Stress test entry #149');
  });

  it('preserves scenario template integrity when tokens move in store', async () => {
    // Record original ambush coordinates in the scenario template
    const initialAmbushHeroPos = ambushScenario.participants[0].position
      ? [...ambushScenario.participants[0].position]
      : [0, 0];

    // Load ambush and move Valeros
    useTacticalStore.getState().loadDemoScenario('ambush');

    const spy = vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
      status: 'success',
      active_scene: {
        ...ambushScenario,
        participants: ambushScenario.participants.map((p) =>
          p.id === 'hero_valeros' ? { ...p, position: [20, 20] as [number, number] } : p
        ),
      },
    });

    await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);

    // Check store has new position
    const storePos = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!.position;
    expect(storePos).toEqual([20, 20]);

    // Check the exported template object itself was NOT mutated
    expect(ambushScenario.participants[0].position).toEqual(initialAmbushHeroPos);

    spy.mockRestore();
  });
});

describe('Adversarial Deep Probing: Race Conditions & Corner Cases', () => {
  let originalWebSocket: any;

  beforeEach(() => {
    originalWebSocket = (globalThis as any).WebSocket;
    (globalThis as any).WebSocket = MockWebSocket;
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      eventLogs: [],
      halos: null,
      pendingMove: null,
    });
  });

  afterEach(() => {
    (globalThis as any).WebSocket = originalWebSocket;
  });

  it('PROBE: Does in-flight move rejection overwrite a newly switched scenario?', async () => {
    // 1. Load ambush
    useTacticalStore.getState().loadDemoScenario('ambush');
    expect(useTacticalStore.getState().selectedScenarioKey).toBe('ambush');

    // 2. Start an in-flight move that takes time to reject
    let rejectPromise: (err: any) => void;
    const pendingApiPromise = new Promise((_, reject) => {
      rejectPromise = reject;
    });

    const spy = vi.spyOn(apiClient, 'moveParticipant').mockReturnValueOnce(pendingApiPromise as any);

    // Trigger move
    const movePromise = useTacticalStore.getState().moveToken('hero_valeros', 20, 20);

    // 3. User immediately switches to 'village' before API responds
    useTacticalStore.getState().loadDemoScenario('village');
    expect(useTacticalStore.getState().selectedScenarioKey).toBe('village');
    expect(useTacticalStore.getState().scene!.scene_id).toBe('scene_peaceful_village');

    // 4. API now rejects
    rejectPromise!(new ApiError(500, 'Server crashed'));
    const result = await movePromise;

    expect(result.success).toBe(false);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();

    // 5. Inspect store: is it STILL village, or did rollback overwrite it with ambush?
    const currentScene = useTacticalStore.getState().scene;
    console.log('[PROBE 1 RESULT] Current scene ID after rollback:', currentScene?.scene_id);
    expect(currentScene?.scene_id).toBe('scene_peaceful_village');
  });

  it('PROBE: Does a successful move without active_scene in response leave pendingMove stuck?', async () => {
    useTacticalStore.getState().loadDemoScenario('ambush');

    // Server returns success but no active_scene field
    const spy = vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
      success: true,
      movement_cost_ft: 5,
    } as any);

    const result = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
    expect(result.success).toBe(true);

    const pendingMove = useTacticalStore.getState().pendingMove;
    console.log('[PROBE 2 RESULT] pendingMove after success without active_scene:', pendingMove);

    // If pendingMove is not null, it is stuck
    expect(pendingMove).toBeNull();

    spy.mockRestore();
  });

  it('PROBE: WebSocket connect(newRoom) does not switch room if socket is already open', async () => {
    const ws = new TacticalWebSocketService({ baseUrl: 'ws://localhost:3001', defaultRoomCode: '0000' });
    ws.connect('0000');

    // Simulate socket open
    const socket1 = (ws as any).ws;
    socket1.readyState = MockWebSocket.OPEN;
    socket1.onopen?.();

    expect(ws.getStatus()).toBe('CONNECTED');
    expect(ws.getRoomCode()).toBe('0000');

    // Call connect with room 'ROOM_999'
    ws.connect('ROOM_999');

    // Check what happened:
    console.log('[PROBE 3 RESULT] roomCode is:', ws.getRoomCode(), 'socket URL is:', (ws as any).ws?.url);
    // Is the socket reconnected to ROOM_999 or still on 0000?
    expect((ws as any).ws?.url).toBe('ws://localhost:3001/ws/ROOM_999');

    ws.disconnect();
  });

  it('PROBE: handleSceneResolved leaves stale selectedTokenId and hoveredToken when scene is cleared', () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    useTacticalStore.getState().selectToken('enemy_goblin_1');
    useTacticalStore.getState().setHoveredToken({
      token: ambushScenario.participants[2],
      screenPos: { x: 100, y: 100 },
    });

    expect(useTacticalStore.getState().selectedTokenId).toBe('enemy_goblin_1');
    expect(useTacticalStore.getState().hoveredToken).not.toBeNull();

    // Scene is resolved and archived
    useTacticalStore.getState().handleSceneResolved({
      type: 'SCENE_RESOLVED',
      campaign_id: 'camp_test',
      resolution: 'Triumph',
      xp_awarded: 500,
    } as any);

    const state = useTacticalStore.getState();
    expect(state.scene).toBeNull();
    console.log('[PROBE 4 RESULT] selectedTokenId after scene resolved:', state.selectedTokenId);
    console.log('[PROBE 4 RESULT] hoveredToken after scene resolved:', state.hoveredToken);

    // Stale selection should be cleared when scene is null
    expect(state.selectedTokenId).toBeNull();
    expect(state.hoveredToken).toBeNull();
  });
});


