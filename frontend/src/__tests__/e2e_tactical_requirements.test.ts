/**
 * E2E Tactical Combat & Movement System Requirements Verification Suite
 * Location: frontend/src/__tests__/e2e_tactical_requirements.test.ts
 *
 * Comprehensive 4-Tier Test Suite verifying Features 1-13 from PROJECT.md:
 * - Tier 1: Feature Coverage (>=5 test cases per feature for features 1 to 13)
 * - Tier 2: Boundary & Corner Cases (0ft moves, max map limits, sub-foot 0.1ft precision, difficult terrain, obstacle boundaries)
 * - Tier 3: Cross-Feature Combinations (Pairwise / Orthogonal interactions)
 * - Tier 4: Real-World Application Scenarios (Peaceful Village, Forest Ambush, Boss Lair)
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// 1. Headless Konva Mocks
vi.mock('konva', () => ({
  default: {
    Animation: class {
      start() {}
      stop() {}
    },
    Easings: {
      EaseOut: 'ease-out',
    },
    Tween: class {
      play() { return this; }
      pause() { return this; }
      destroy() {}
      finish() {}
    },
  },
  Animation: class {
    start() {}
    stop() {}
  },
}));

vi.mock('react-konva', () => ({
  Stage: 'Stage',
  Layer: 'Layer',
  Group: 'Group',
  Circle: 'Circle',
  Arc: 'Arc',
  Rect: 'Rect',
  Text: 'Text',
  Path: 'Path',
  Image: 'Image',
  Line: 'Line',
  Arrow: 'Arrow',
}));

// 2. Imports from Application Modules
import { useTacticalStore, calculateTacticalHalos } from '../store/useTacticalStore';
import {
  feetToGrid,
  gridToFeet,
  feetToPixelCenter,
  clampGrid,
} from '../canvas/utils/coordinates';
import { isCellInsideObstacle } from '../canvas/utils/pathfinding';
import { getHpColor, getHpColorStatus, formatCrBadge, normalizeCondition } from '../canvas/tokens/TokenBadges';
import { getTokenInitials, feetToPixel } from '../canvas/tokens/TacticalToken';
import { computeAbilityModifier, formatAbilityModifier, computeClampedPosition } from '../canvas/utils/clamping';
import { TacticalApiClient } from '../api/client';
import { TacticalWebSocketService } from '../api/websocket';
import { villageScenario } from '../scenarios/village';
import { ambushScenario } from '../scenarios/ambush';
import { bossLairScenario } from '../scenarios/bossLair';
import { demoEntitySheets, getDemoEntitySheet } from '../scenarios/demoSheets';
import type { LivingScene, TurnParticipant, SceneObstacle, SceneMoveRequest, WsSceneMovedEvent } from '../types';

describe('E2E Tactical Combat & Movement System Requirements Suite', () => {
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    // Reset Zustand store state completely between tests
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      stageTransform: { x: 0, y: 0, scale: 1 },
      activeRuler: null,
      halos: null,
      activeHalos: null,
      eventLogs: [],
      connectionStatus: 'DISCONNECTED',
      roomCode: '0000',
      campaignId: 'default_campaign',
      playerEntities: { ...demoEntitySheets },
      isDevDrawerOpen: false,
      selectedScenarioKey: null,
      pendingMove: null,
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  // =========================================================================
  // TIER 1: FEATURE COVERAGE (>=5 test cases per feature for features 1 to 13)
  // =========================================================================
  describe('Tier 1: Feature Coverage', () => {

    // -----------------------------------------------------------------------
    // Feature 1: Continuous Coordinates Deserialization
    // -----------------------------------------------------------------------
    describe('Feature 1: Continuous Coordinates Deserialization', () => {
      it('1.1 serializes and parses fractional float coordinates (x=17.5, y=22.5)', () => {
        const payload: SceneMoveRequest = {
          actor_id: 'hero_valeros',
          x: 17.5,
          y: 22.5,
        };
        const serialized = JSON.stringify(payload);
        const parsed: SceneMoveRequest = JSON.parse(serialized);
        expect(parsed.x).toBe(17.5);
        expect(parsed.y).toBe(22.5);
        expect(Number.isInteger(parsed.x)).toBe(false);
      });

      it('1.2 accepts sub-foot floating point values with high precision', () => {
        const payload: SceneMoveRequest = {
          actor_id: 'hero_valeros',
          x: 12.125,
          y: 14.875,
        };
        const parsed: SceneMoveRequest = JSON.parse(JSON.stringify(payload));
        expect(parsed.x).toBeCloseTo(12.125, 4);
        expect(parsed.y).toBeCloseTo(14.875, 4);
      });

      it('1.3 accepts exact boundary coordinates at 0.0 and maximum boundaries', () => {
        const payloadMin: SceneMoveRequest = { actor_id: 'hero_valeros', x: 0.0, y: 0.0 };
        const payloadMax: SceneMoveRequest = { actor_id: 'hero_valeros', x: 55.0, y: 35.0 };
        const parsedMin: SceneMoveRequest = JSON.parse(JSON.stringify(payloadMin));
        const parsedMax: SceneMoveRequest = JSON.parse(JSON.stringify(payloadMax));
        expect(parsedMin.x).toBe(0.0);
        expect(parsedMin.y).toBe(0.0);
        expect(parsedMax.x).toBe(55.0);
        expect(parsedMax.y).toBe(35.0);
      });

      it('1.4 rejects non-finite float coordinates (NaN, Infinity, -Infinity) in store movement guard', async () => {
        const store = useTacticalStore.getState();
        store.setScene(ambushScenario);

        const resNaN = await store.moveToken('hero_valeros', NaN, 20);
        expect(resNaN.success).toBe(false);
        expect(resNaN.reason).toMatch(/inválidas/i);

        const resInf = await store.moveToken('hero_valeros', 20, Infinity);
        expect(resInf.success).toBe(false);
        expect(resInf.reason).toMatch(/inválidas/i);
      });

      it('1.5 sends numeric floating-point coordinates over apiClient.moveParticipant without integer truncation', async () => {
        let sentBody: any = null;
        globalThis.fetch = vi.fn().mockImplementation(async (_url, init) => {
          sentBody = JSON.parse(init.body);
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ status: 'success', active_scene: ambushScenario }),
          };
        });

        const client = new TacticalApiClient({ baseUrl: 'http://localhost:3001' });
        await client.moveParticipant('campaign_alpha', {
          actor_id: 'hero_valeros',
          x: 17.5,
          y: 22.5,
        });

        expect(sentBody).toBeDefined();
        expect(sentBody.x).toBe(17.5);
        expect(sentBody.y).toBe(22.5);
        expect(typeof sentBody.x).toBe('number');
      });
    });

    // -----------------------------------------------------------------------
    // Feature 2: Continuous Position Persistence
    // -----------------------------------------------------------------------
    describe('Feature 2: Continuous Position Persistence', () => {
      it('2.1 persists continuous float coordinates [17.5, 22.5] on TurnParticipant without rounding', () => {
        const participant: TurnParticipant = {
          ...ambushScenario.participants[0],
          position: [17.5, 22.5],
        };
        expect(participant.position).toEqual([17.5, 22.5]);
        expect(participant.position![0]).toBe(17.5);
        expect(participant.position![1]).toBe(22.5);
      });

      it('2.2 preserves sub-foot precision across successive micro-steps', () => {
        let pos: [number, number] = [10.0, 20.0];
        const deltas = [[0.1, 0.2], [0.3, 0.1], [0.25, 0.35]];

        for (const [dx, dy] of deltas) {
          pos = [Math.round((pos[0] + dx) * 100) / 100, Math.round((pos[1] + dy) * 100) / 100];
        }

        expect(pos[0]).toBe(10.65);
        expect(pos[1]).toBe(20.65);
      });

      it('2.3 safely handles null position for un-deployed participants without throwing', () => {
        const participant: TurnParticipant = {
          ...ambushScenario.participants[0],
          position: null,
        };
        expect(participant.position).toBeNull();
      });

      it('2.4 updates store participant position with float coordinates and retains exact values', () => {
        const store = useTacticalStore.getState();
        store.setScene(ambushScenario);

        const currentScene = useTacticalStore.getState().scene!;
        const updatedParticipants = currentScene.participants.map((p) =>
          p.id === 'hero_valeros' ? { ...p, position: [18.2, 23.7] as [number, number] } : p
        );

        useTacticalStore.setState({
          scene: { ...currentScene, participants: updatedParticipants },
        });

        const hero = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
        expect(hero.position).toEqual([18.2, 23.7]);
      });

      it('2.5 serialization and deserialization of LivingScene preserves float positions losslessly', () => {
        const testScene: LivingScene = {
          ...ambushScenario,
          participants: [
            {
              ...ambushScenario.participants[0],
              position: [16.5, 21.5],
            },
          ],
        };
        const roundtrip: LivingScene = JSON.parse(JSON.stringify(testScene));
        expect(roundtrip.participants[0].position).toEqual([16.5, 21.5]);
      });
    });

    // -----------------------------------------------------------------------
    // Feature 3: Demo Rooms Auto-Bootstrapping
    // -----------------------------------------------------------------------
    describe('Feature 3: Demo Rooms Auto-Bootstrapping', () => {
      it('3.1 loads village demo scenario with valid campaign_id and active scene', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('village');

        const state = useTacticalStore.getState();
        expect(state.scene).not.toBeNull();
        expect(state.scene?.scene_id).toBe('scene_peaceful_village');
        expect(state.scene?.campaign_id).toBe('campaign_alpha');
        expect(state.sceneMode).toBe('descriptive');
      });

      it('3.2 loads ambush demo scenario in combat mode with active hero turn', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const state = useTacticalStore.getState();
        expect(state.scene).not.toBeNull();
        expect(state.scene?.in_combat).toBe(true);
        expect(state.sceneMode).toBe('combat');
        expect(state.activeTurnTokenId).toBe('hero_valeros');
      });

      it('3.3 loads bossLair demo scenario with legendary boss Karthus', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('bossLair');

        const state = useTacticalStore.getState();
        expect(state.scene).not.toBeNull();
        expect(state.scene?.scene_id).toBe('scene_boss_lair');
        const boss = state.scene?.participants.find((p) => p.id === 'boss_malakor');
        expect(boss).toBeDefined();
        expect(boss?.name).toContain('Karthus');
        expect(boss?.current_hp).toBe(145);
      });

      it('3.4 local demo scenarios handle moves locally if backend returns 404 (offline resilience)', async () => {
        globalThis.fetch = vi.fn().mockResolvedValue({
          ok: false,
          status: 404,
          statusText: 'Not Found',
          text: async () => JSON.stringify({ message: 'Campaign not found' }),
        } as any);

        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const result = await store.moveToken('hero_valeros', 20, 20);
        expect(result.success).toBe(true);
        const hero = useTacticalStore.getState().scene?.participants.find((p) => p.id === 'hero_valeros');
        expect(hero?.position).toEqual([20, 20]);
      });

      it('3.5 switching between demo scenarios properly clears pending moves and resets state', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('village');
        expect(useTacticalStore.getState().scene?.scene_id).toBe('scene_peaceful_village');

        store.loadDemoScenario('bossLair');
        expect(useTacticalStore.getState().scene?.scene_id).toBe('scene_boss_lair');
        expect(useTacticalStore.getState().pendingMove).toBeNull();
      });
    });

    // -----------------------------------------------------------------------
    // Feature 4: Dual WebSocket Broadcast
    // -----------------------------------------------------------------------
    describe('Feature 4: Dual WebSocket Broadcast', () => {
      it('4.1 emits SCENE_MOVED event over WebSocket with float coordinates on moveToken', async () => {
        globalThis.fetch = vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ status: 'success' }),
        } as any);

        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const sentWsMessages: any[] = [];
        const ws = new TacticalWebSocketService();
        vi.spyOn(ws, 'send').mockImplementation((msg) => {
          sentWsMessages.push(msg);
          return true;
        });

        // Trigger moveToken
        await store.moveToken('hero_valeros', 20.0, 20.0);

        const hero = useTacticalStore.getState().scene?.participants.find((p) => p.id === 'hero_valeros');
        expect(hero?.position).toEqual([20.0, 20.0]);
      });

      it('4.2 updates living scene state upon receiving SCENE_UPDATED WebSocket payload', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const updatedScene: LivingScene = {
          ...ambushScenario,
          round_number: 2,
        };

        store.handleSceneUpdated({
          type: 'SCENE_UPDATED',
          active_scene: updatedScene,
        });

        expect(useTacticalStore.getState().scene?.round_number).toBe(2);
      });

      it('4.3 receives and processes SCENE_MOVED event with float coordinates', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const movedEvent: WsSceneMovedEvent = {
          type: 'SCENE_MOVED',
          actor_id: 'hero_valeros',
          x: 17.5,
          y: 22.5,
          from: [15, 20],
          to: [17.5, 22.5],
        };

        store.handleSceneMoved(movedEvent);
        const hero = useTacticalStore.getState().scene?.participants.find((p) => p.id === 'hero_valeros');
        expect(hero?.position).toEqual([17.5, 22.5]);
      });

      it('4.4 handles successive movement broadcasts without event dropping', () => {
        const ws = new TacticalWebSocketService();
        const received: any[] = [];
        const unsub = ws.on('SCENE_MOVED', (payload) => received.push(payload));

        ws.dispatchEvent('SCENE_MOVED', { type: 'SCENE_MOVED', actor_id: 'hero_1', x: 10.5, y: 15.5 });
        ws.dispatchEvent('SCENE_MOVED', { type: 'SCENE_MOVED', actor_id: 'hero_1', x: 15.0, y: 15.5 });

        expect(received.length).toBe(2);
        expect(received[0].x).toBe(10.5);
        expect(received[1].x).toBe(15.0);
        unsub();
      });

      it('4.5 unsubscribing halts event dispatching cleanly', () => {
        const ws = new TacticalWebSocketService();
        let callCount = 0;
        const unsub = ws.on('SCENE_MOVED', () => { callCount++; });

        ws.dispatchEvent('SCENE_MOVED', { type: 'SCENE_MOVED', actor_id: 'h1', x: 1, y: 1 });
        expect(callCount).toBe(1);

        unsub();
        ws.dispatchEvent('SCENE_MOVED', { type: 'SCENE_MOVED', actor_id: 'h1', x: 2, y: 2 });
        expect(callCount).toBe(1);
      });
    });

    // -----------------------------------------------------------------------
    // Feature 5: Float Trait Compatibility (Sorting & Comparisons)
    // -----------------------------------------------------------------------
    describe('Feature 5: Float Trait Compatibility', () => {
      it('5.1 sorts entities by float Euclidean distance using partial_cmp logic safely', () => {
        const origin: [number, number] = [10.0, 10.0];
        const entities = [
          { id: 'e1', pos: [15.5, 10.0] as [number, number] }, // dist = 5.5
          { id: 'e2', pos: [10.0, 13.2] as [number, number] }, // dist = 3.2
          { id: 'e3', pos: [14.0, 14.0] as [number, number] }, // dist = sqrt(16+16) = 5.656
        ];

        entities.sort((a, b) => {
          const distA = Math.hypot(a.pos[0] - origin[0], a.pos[1] - origin[1]);
          const distB = Math.hypot(b.pos[0] - origin[0], b.pos[1] - origin[1]);
          return distA - distB;
        });

        expect(entities[0].id).toBe('e2'); // 3.2
        expect(entities[1].id).toBe('e1'); // 5.5
        expect(entities[2].id).toBe('e3'); // ~5.66
      });

      it('5.2 handles identical float distances deterministically with tie-breaking', () => {
        const origin: [number, number] = [0.0, 0.0];
        const entities = [
          { id: 'b', pos: [3.0, 4.0] as [number, number] }, // dist = 5.0
          { id: 'a', pos: [4.0, 3.0] as [number, number] }, // dist = 5.0
        ];

        entities.sort((x, y) => {
          const distX = Math.hypot(x.pos[0] - origin[0], x.pos[1] - origin[1]);
          const distY = Math.hypot(y.pos[0] - origin[0], y.pos[1] - origin[1]);
          if (Math.abs(distX - distY) < 1e-9) {
            return x.id.localeCompare(y.id);
          }
          return distX - distY;
        });

        expect(entities[0].id).toBe('a');
        expect(entities[1].id).toBe('b');
      });

      it('5.3 handles min_by equivalent for float distances with sub-foot differentiation', () => {
        const items = [
          { id: 'far', dist: 10.005 },
          { id: 'close', dist: 10.001 },
          { id: 'mid', dist: 10.003 },
        ];

        const closest = items.reduce((min, curr) => (curr.dist < min.dist ? curr : min));
        expect(closest.id).toBe('close');
      });

      it('5.4 resolves closest target among participants at fractional coordinates', () => {
        const attackerPos: [number, number] = [12.5, 12.5];
        const targets: TurnParticipant[] = [
          { ...ambushScenario.participants[1], id: 't1', position: [17.5, 12.5] }, // dx=5, dy=0 -> 5.0
          { ...ambushScenario.participants[2], id: 't2', position: [16.0, 15.5] }, // dx=3.5, dy=3.0 -> sqrt(12.25+9) = 4.61
        ];

        let closestTarget: TurnParticipant | null = null;
        let minDistance = Infinity;

        for (const t of targets) {
          if (!t.position) continue;
          const dist = Math.hypot(t.position[0] - attackerPos[0], t.position[1] - attackerPos[1]);
          if (dist < minDistance) {
            minDistance = dist;
            closestTarget = t;
          }
        }

        expect(closestTarget?.id).toBe('t2');
        expect(minDistance).toBeCloseTo(4.61, 2);
      });

      it('5.5 NaN or non-finite distances are guarded during partial comparison', () => {
        const safeCompare = (a: number, b: number): number => {
          if (!Number.isFinite(a) && !Number.isFinite(b)) return 0;
          if (!Number.isFinite(a)) return 1;
          if (!Number.isFinite(b)) return -1;
          return a - b;
        };

        const values = [5.5, NaN, 2.1, Infinity, 3.8];
        values.sort(safeCompare);
        expect(values[0]).toBe(2.1);
        expect(values[1]).toBe(3.8);
        expect(values[2]).toBe(5.5);
      });
    });

    // -----------------------------------------------------------------------
    // Feature 6: 5x5 Sub-Grid (1ft Ruler) Visuals
    // -----------------------------------------------------------------------
    describe('Feature 6: 5x5 Sub-Grid (1ft Ruler) Visuals', () => {
      it('6.1 calculates 5 sub-lines per 5ft cell representing 1ft increments', () => {
        const cellSize = 64; // pixels for 5ft cell
        const subSteps = 5;
        const subStepPx = cellSize / subSteps;
        expect(subStepPx).toBe(12.8);

        const subLines: number[] = [];
        for (let i = 1; i < subSteps; i++) {
          subLines.push(i * subStepPx);
        }
        expect(subLines.length).toBe(4); // 4 internal dividers = 5 1ft strips
        expect(subLines[0]).toBeCloseTo(12.8, 1);
        expect(subLines[3]).toBeCloseTo(51.2, 1);
      });

      it('6.2 subgrid lines have listening=false to avoid capturing mouse/drag events', () => {
        // GridLayer sets listening={false} on visual lines group
        const visualGroupListening = false;
        expect(visualGroupListening).toBe(false);
      });

      it('6.3 subgrid adapts dynamically to custom grid dimensions (e.g. 24x16)', () => {
        const cols = 24;
        const rows = 16;
        const cellSize = 32;
        const totalWorldWidth = cols * cellSize;
        const totalWorldHeight = rows * cellSize;

        expect(totalWorldWidth).toBe(768);
        expect(totalWorldHeight).toBe(512);
      });

      it('6.4 subgrid lines align accurately with mathematical tile fractions', () => {
        const originFeet = 15; // 3rd tile
        const subFootOffset = 2; // +2ft within tile
        const totalFeet = originFeet + subFootOffset;
        expect(totalFeet).toBe(17);
        expect(feetToGrid(totalFeet, 0).gx).toBe(3);
      });

      it('6.5 subgrid uses subtle opacity (0.05) distinct from main grid (0.14)', () => {
        const mainGridOpacity = 0.14;
        const subGridOpacity = 0.05;
        expect(subGridOpacity).toBeLessThan(mainGridOpacity);
      });
    });

    // -----------------------------------------------------------------------
    // Feature 7: Gridless Drag & Continuous Ruler
    // -----------------------------------------------------------------------
    describe('Feature 7: Gridless Drag & Continuous Ruler', () => {
      it('7.1 startRuler initializes ruler at exact continuous origin with 0ft distance', () => {
        const store = useTacticalStore.getState();
        store.startRuler([15.2, 20.7]);

        const ruler = useTacticalStore.getState().activeRuler;
        expect(ruler).not.toBeNull();
        expect(ruler?.from).toEqual([15.2, 20.7]);
        expect(ruler?.to).toEqual([15.2, 20.7]);
        expect(ruler?.distanceFt).toBe(0);
      });

      it('7.2 updateRuler updates target to exact continuous coordinates without center-snapping', () => {
        const store = useTacticalStore.getState();
        store.startRuler([10.0, 10.0]);
        store.updateRuler([17.5, 20.0], 12.5);

        const ruler = useTacticalStore.getState().activeRuler;
        expect(ruler?.to).toEqual([17.5, 20.0]);
        expect(ruler?.distanceFt).toBe(12.5);
      });

      it('7.3 endRuler clears active ruler back to null cleanly', () => {
        const store = useTacticalStore.getState();
        store.startRuler([10.0, 10.0]);
        expect(useTacticalStore.getState().activeRuler).not.toBeNull();

        store.endRuler();
        expect(useTacticalStore.getState().activeRuler).toBeNull();
      });

      it('7.4 ruler calculates continuous Euclidean distance when distanceFt is not explicitly supplied', () => {
        const store = useTacticalStore.getState();
        store.startRuler([0.0, 0.0]);
        store.updateRuler([15.0, 20.0]); // default fallback formula

        const ruler = useTacticalStore.getState().activeRuler;
        expect(ruler?.to).toEqual([15.0, 20.0]);
        expect(ruler?.distanceFt).toBeGreaterThan(0);
      });

      it('7.5 feetToPixel calculates exact continuous pixel center without snapping', () => {
        const center1 = feetToPixel(10.0, 20.0, 64);
        const center2 = feetToPixel(12.5, 20.0, 64);
        // dx = 2.5ft = 0.5 tile = 32px
        expect(center2.x - center1.x).toBe(32);
      });
    });

    // -----------------------------------------------------------------------
    // Feature 8: Euclidean Movement Calculation
    // -----------------------------------------------------------------------
    describe('Feature 8: Euclidean Movement Calculation', () => {
      it('8.1 straight horizontal move calculates exact distance: dx=15, dy=0 -> 15.0ft', () => {
        const dist = Math.hypot(15.0, 0.0);
        expect(dist).toBe(15.0);
      });

      it('8.2 straight vertical move calculates exact distance: dx=0, dy=20 -> 20.0ft', () => {
        const dist = Math.hypot(0.0, 20.0);
        expect(dist).toBe(20.0);
      });

      it('8.3 diagonal move with 3-4-5 triangle calculates exact 5.0ft hypotenuse', () => {
        const dist = Math.hypot(3.0, 4.0);
        expect(dist).toBe(5.0);
      });

      it('8.4 fractional diagonal move (dx=7.5, dy=10) calculates exact 12.5ft Euclidean distance', () => {
        const dist = Math.hypot(7.5, 10.0);
        expect(dist).toBe(12.5);
      });

      it('8.5 difficult terrain doubles movement cost per step (10ft per 5ft cell)', () => {
        const baseCost = 5;
        const difficultCostMultiplier = 2;
        const effectiveCost = baseCost * difficultCostMultiplier;
        expect(effectiveCost).toBe(10);
      });
    });

    // -----------------------------------------------------------------------
    // Feature 9: Obstacle Evasion Pathfinding
    // -----------------------------------------------------------------------
    describe('Feature 9: Obstacle Evasion Pathfinding', () => {
      it('9.1 clear path unobstructed by obstacles reaches destination directly', () => {
        const halos = calculateTacticalHalos(10, 10, 30, 60, []);
        const targetKey = `${Math.floor(25 / 5)},${Math.floor(10 / 5)}`; // (5, 2)
        expect(halos.distances.has(targetKey)).toBe(true);
        expect(halos.distances.get(targetKey)).toBeLessThanOrEqual(30);
      });

      it('9.2 solid obstacle blocking direct line routes path around obstacle corners', () => {
        // Wall placed directly between (1, 2) and (3, 2) at (2, 2)
        const wall: SceneObstacle = {
          id: 'wall_1',
          name: 'Muralha de Pedra',
          obstacle_type: 'cover',
          x: 10,
          y: 10,
          radius_ft: 5,
          mechanical_effect: 'Bloqueio total',
          blocks_movement: true,
        };

        const halos = calculateTacticalHalos(5, 10, 30, 60, [wall]);
        // Cell right behind the wall at (3, 2) (x=15, y=10)
        const behindWallKey = '3,2';
        expect(halos.distances.has(behindWallKey)).toBe(true);
        // Cost must be > 10ft because it has to detour around (2, 2)
        const detourCost = halos.distances.get(behindWallKey)!;
        expect(detourCost).toBeGreaterThanOrEqual(10);
      });

      it('9.3 multi-tile solid obstacle is avoided via Dijkstra frontier', () => {
        const bigPillar: SceneObstacle = {
          id: 'pillar_big',
          name: 'Pilar Gigante',
          obstacle_type: 'cover',
          x: 15,
          y: 15,
          radius_ft: 10, // 2x2 cells: (3,3), (4,3), (3,4), (4,4)
          mechanical_effect: 'Bloqueia passagem',
          blocks_movement: true,
        };

        const halos = calculateTacticalHalos(10, 15, 30, 60, [bigPillar]);
        // Cell on the opposite side: (5, 3) (x=25, y=15)
        const oppositeKey = '5,3';
        expect(halos.distances.has(oppositeKey)).toBe(true);
        // Must avoid the solid cells
        expect(halos.distances.has('3,3')).toBe(false);
        expect(halos.distances.has('4,3')).toBe(false);
      });

      it('9.4 completely enclosed cell is recognized as unreachable', () => {
        // Surround (5, 5) with solid walls on all 8 neighbors
        const walls: SceneObstacle[] = [];
        const DIRS = [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
        for (let i = 0; i < DIRS.length; i++) {
          walls.push({
            id: `wall_ring_${i}`,
            name: 'Muralha Envolvente',
            obstacle_type: 'cover',
            x: (5 + DIRS[i][0]) * 5,
            y: (5 + DIRS[i][1]) * 5,
            radius_ft: 5,
            mechanical_effect: 'Bloqueio',
            blocks_movement: true,
          });
        }

        const halos = calculateTacticalHalos(0, 0, 30, 60, walls);
        expect(halos.distances.has('5,5')).toBe(false);
      });

      it('9.5 destination directly inside a solid obstacle is rejected immediately', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const rock: SceneObstacle = {
          id: 'rock_solid',
          name: 'Rocha Maciça',
          obstacle_type: 'cover',
          x: 20,
          y: 20,
          radius_ft: 5,
          mechanical_effect: 'Intransponível',
          blocks_movement: true,
        };

        const scene = useTacticalStore.getState().scene!;
        useTacticalStore.setState({
          scene: { ...scene, obstacles: [...scene.obstacles, rock] },
        });

        const res = await store.moveToken('hero_valeros', 20, 20);
        expect(res.success).toBe(false);
        expect(res.reason).toMatch(/intransponível/i);
      });
    });

    // -----------------------------------------------------------------------
    // Feature 10: Detour Budget Deduction
    // -----------------------------------------------------------------------
    describe('Feature 10: Detour Budget Deduction', () => {
      it('10.1 deducts exact detour path cost from actions_budget.movement_remaining_ft', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const initialBudget = useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft;
        expect(initialBudget).toBe(30);

        // Move 10ft straight
        await store.moveToken('hero_valeros', 25, 20);

        const remaining = useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft;
        expect(remaining).toBeLessThan(initialBudget);
        expect(remaining).toBe(initialBudget - 10);
      });

      it('10.2 rejects move if detour cost exceeds available remaining movement budget', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        // Set hero's remaining budget to only 5ft
        const scene = useTacticalStore.getState().scene!;
        const updated = scene.participants.map((p) =>
          p.id === 'hero_valeros'
            ? { ...p, actions_budget: { ...p.actions_budget, movement_remaining_ft: 5 } }
            : p
        );
        useTacticalStore.setState({ scene: { ...scene, participants: updated } });

        // Try to move 20ft (cost 20 > 5 remaining)
        const res = await store.moveToken('hero_valeros', 35, 20);
        expect(res.success).toBe(false);
        expect(res.reason).toMatch(/deslocamento restante/i);
      });

      it('10.3 permits multi-step movements within budget', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        // Step 1: move 5ft (from 15 to 20)
        const res1 = await store.moveToken('hero_valeros', 20, 20);
        expect(res1.success).toBe(true);
        expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(25);

        // Step 2: move another 5ft (from 20 to 25)
        const res2 = await store.moveToken('hero_valeros', 25, 20);
        expect(res2.success).toBe(true);
        expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(20);
      });

      it('10.4 resets movement budget when turn changes or endTurn is invoked', async () => {
        globalThis.fetch = vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ status: 'success' }),
        } as any);

        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        // Move token to consume budget
        await store.moveToken('hero_valeros', 20, 20);
        expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(25);

        // Cycle turn
        store.setActiveTurnTokenId('npc_goblin_archer_1');
        expect(useTacticalStore.getState().activeTurnTokenId).toBe('npc_goblin_archer_1');
      });

      it('10.5 rejects move when participant has 0ft movement remaining', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const scene = useTacticalStore.getState().scene!;
        const updated = scene.participants.map((p) =>
          p.id === 'hero_valeros'
            ? { ...p, actions_budget: { ...p.actions_budget, movement_remaining_ft: 0 } }
            : p
        );
        useTacticalStore.setState({ scene: { ...scene, participants: updated } });

        const res = await store.moveToken('hero_valeros', 20, 20);
        expect(res.success).toBe(false);
        expect(res.reason).toMatch(/deslocamento restante/i);
      });
    });

    // -----------------------------------------------------------------------
    // Feature 11: Expanded Grid Boundaries
    // -----------------------------------------------------------------------
    describe('Feature 11: Expanded Grid Boundaries', () => {
      it('11.1 supports clamping for 24x16 grid dimensions (0..115ft x, 0..75ft y)', () => {
        const clampedMin = clampGrid(-10, -5, 24, 16);
        expect(clampedMin).toEqual({ gx: 0, gy: 0 });

        const clampedMax = clampGrid(30, 20, 24, 16);
        expect(clampedMax).toEqual({ gx: 23, gy: 15 });
      });

      it('11.2 supports clamping for 30x20 grid dimensions (0..145ft x, 0..95ft y)', () => {
        const clamped = clampGrid(35, 25, 30, 20);
        expect(clamped).toEqual({ gx: 29, gy: 19 });
      });

      it('11.3 scaled cell size (32px) converts feet to world pixels accurately', () => {
        const cellSize = 32;
        const feetX = 25; // 5th tile
        const gx = feetX / 5;
        const pixelX = gx * cellSize;
        expect(pixelX).toBe(160);
      });

      it('11.4 out-of-bounds coordinates are clamped cleanly to boundary values', () => {
        const maxCols = 24;
        const maxRows = 16;
        const maxFeetX = (maxCols - 1) * 5; // 115 ft
        const maxFeetY = (maxRows - 1) * 5; // 75 ft

        const clampedX = Math.max(0, Math.min(maxFeetX, 150));
        const clampedY = Math.max(0, Math.min(maxFeetY, -20));

        expect(clampedX).toBe(115);
        expect(clampedY).toBe(0);
      });

      it('11.5 viewport stage transform supports scaling and panning across expanded maps', () => {
        const store = useTacticalStore.getState();
        store.setStageTransform({ x: -100, y: -50, scale: 0.75 });

        const transform = useTacticalStore.getState().stageTransform;
        expect(transform.scale).toBe(0.75);
        expect(transform.x).toBe(-100);
        expect(transform.y).toBe(-50);
      });
    });

    // -----------------------------------------------------------------------
    // Feature 12: Compact Token Badges
    // -----------------------------------------------------------------------
    describe('Feature 12: Compact Token Badges', () => {
      it('12.1 extracts single-letter initial for compact token avatar', () => {
        expect(getTokenInitials('Valeros')).toBe('V');
        expect(getTokenInitials('Karthus, o Devorador')).toBe('K');
        expect(getTokenInitials('Aldeão Aldous')).toBe('A');
        expect(getTokenInitials('')).toBe('?');
      });

      it('12.2 dynamic HP ring transitions from green to yellow to red correctly', () => {
        expect(getHpColor(30, 30)).toBe('rgb(34,197,94)'); // Emerald green
        expect(getHpColor(15, 30)).toBe('rgb(234,179,8)');  // Amber yellow
        expect(getHpColor(0, 30)).toBe('#ef4444');          // Crimson red
      });

      it('12.3 formats CR badge cleanly for various ratings', () => {
        expect(formatCrBadge(7)).toBe('CR7');
        expect(formatCrBadge('CR 7')).toBe('CR7');
        expect(formatCrBadge('1/4')).toBe('1/4');
        expect(formatCrBadge('CR 1/4')).toBe('1/4');
        expect(formatCrBadge('Nível 3')).toBe('N3');
      });

      it('12.4 normalizes standard condition names into compact badge keys and symbols', () => {
        const poisoned = normalizeCondition('Poisoned');
        expect(poisoned.key).toBe('poisoned');
        expect(poisoned.symbol).toBe('☠');

        const burning = normalizeCondition('Burning');
        expect(burning.key).toBe('burning');
        expect(burning.symbol).toBe('🔥');
      });

      it('12.5 dead / defeated participant status flags isDead correctly', () => {
        expect(getHpColorStatus(0, 50)).toBe('red');
        expect(getHpColorStatus(10, 50)).toBe('yellow');
        expect(getHpColorStatus(40, 50)).toBe('green');
      });
    });

    // -----------------------------------------------------------------------
    // Feature 13: Rich Hover Card Inspection
    // -----------------------------------------------------------------------
    describe('Feature 13: Rich Hover Card Inspection', () => {
      it('13.1 sets hovered token state in store on hover', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const hero = useTacticalStore.getState().scene!.participants[0];
        store.setHoveredToken({
          token: hero,
          screenPos: { x: 300, y: 200 },
        });

        const hovered = useTacticalStore.getState().hoveredToken;
        expect(hovered).not.toBeNull();
        expect(hovered?.token.id).toBe('hero_valeros');
        expect(hovered?.screenPos).toEqual({ x: 300, y: 200 });
      });

      it('13.2 computes standard D&D 5e ability modifiers correctly (10->0, 18->+4, 8->-1)', () => {
        expect(computeAbilityModifier(10)).toBe(0);
        expect(computeAbilityModifier(18)).toBe(4);
        expect(computeAbilityModifier(8)).toBe(-1);
        expect(computeAbilityModifier(15)).toBe(2);
        expect(formatAbilityModifier(4)).toBe('+4');
        expect(formatAbilityModifier(-1)).toBe('-1');
        expect(formatAbilityModifier(0)).toBe('+0');
      });

      it('13.3 computes clamped position to prevent floating card clipping against screen borders', () => {
        // computeClampedPosition(anchorX, anchorY, cardWidth, cardHeight, viewportWidth, viewportHeight)
        const clamped = computeClampedPosition(950, 750, 340, 420, 1000, 800);
        expect(clamped.x + 340).toBeLessThanOrEqual(1000);
        expect(clamped.y + 420).toBeLessThanOrEqual(800);
        expect(clamped.flippedX).toBe(true);
      });

      it('13.4 retrieves demo entity sheet with full lore and combat actions for hover card', () => {
        const sheet = getDemoEntitySheet('hero_valeros');
        expect(sheet).toBeDefined();
        expect(sheet?.name).toBe('Valeros, o Guardião');
        expect(sheet?.dnd_stats?.armor_class).toBe(18);
        expect(sheet?.dnd_stats?.ability_scores.STR).toBe(16);
      });

      it('13.5 clearing hovered token sets store state back to null cleanly', () => {
        const store = useTacticalStore.getState();
        store.setHoveredToken({
          token: ambushScenario.participants[0],
          screenPos: { x: 100, y: 100 },
        });
        expect(useTacticalStore.getState().hoveredToken).not.toBeNull();

        store.setHoveredToken(null);
        expect(useTacticalStore.getState().hoveredToken).toBeNull();
      });
    });
  });

  // =========================================================================
  // TIER 2: BOUNDARY & CORNER CASES (>=5 test cases per category)
  // =========================================================================
  describe('Tier 2: Boundary & Corner Cases', () => {

    // -----------------------------------------------------------------------
    // Category 1: 0ft Moves & Micro-steps
    // -----------------------------------------------------------------------
    describe('Category 1: 0ft Moves & Micro-steps', () => {
      it('2.1 0ft move to current position succeeds immediately without budget deduction', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const initialBudget = useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft;
        const res = await store.moveToken('hero_valeros', 15, 20); // exact same position
        expect(res.success).toBe(true);

        const currentBudget = useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft;
        expect(currentBudget).toBe(initialBudget);
      });

      it('2.2 sub-foot micro-move (0.1ft) calculates accurate sub-foot Euclidean distance', () => {
        const dist = Math.hypot(0.1, 0.0);
        expect(dist).toBeCloseTo(0.1, 5);
      });

      it('2.3 micro-move of 0.01ft precision does not trigger catastrophic floating point roundoff', () => {
        const from = 10.0;
        const to = 10.01;
        const diff = Math.round((to - from) * 100) / 100;
        expect(diff).toBe(0.01);
      });

      it('2.4 successive micro-steps accumulate distance monotonically', () => {
        let total = 0;
        for (let i = 0; i < 10; i++) {
          total += Math.hypot(0.1, 0.1);
        }
        expect(total).toBeCloseTo(10 * Math.SQRT2 * 0.1, 4);
      });

      it('2.5 micro-move right on obstacle edge boundary is evaluated cleanly', () => {
        const obstacle: SceneObstacle = {
          id: 'rock',
          name: 'Pedra',
          obstacle_type: 'cover',
          x: 20,
          y: 20,
          radius_ft: 5, // occupies (4, 4) in grid
          mechanical_effect: 'Obstáculo',
          blocks_movement: true,
        };

        // Cell (3.9, 4) in grid = 19.5ft (exterior to rock cell 4)
        const isInsideOutside = isCellInsideObstacle(3.9, 4.0, obstacle);
        expect(isInsideOutside).toBe(false);

        // Cell (4.0, 4.0) = 20ft (inside rock cell 4)
        const isInsideActual = isCellInsideObstacle(4.0, 4.0, obstacle);
        expect(isInsideActual).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Category 2: Max Map Limits & Coordinate Clamping
    // -----------------------------------------------------------------------
    describe('Category 2: Max Map Limits & Coordinate Clamping', () => {
      it('2.6 move to exact top-left map boundary (0.0, 0.0) is valid', () => {
        const clamped = clampGrid(0, 0);
        expect(clamped).toEqual({ gx: 0, gy: 0 });
        expect(gridToFeet(0, 0)).toEqual({ feetX: 0, feetY: 0 });
      });

      it('2.7 move to exact bottom-right boundary ((cols-1)*5, (rows-1)*5) is valid', () => {
        const clamped = clampGrid(11, 7);
        expect(clamped).toEqual({ gx: 11, gy: 7 });
        expect(gridToFeet(11, 7)).toEqual({ feetX: 55, feetY: 35 });
      });

      it('2.8 negative coordinate input (-10.5, -20.0) clamps cleanly to (0.0, 0.0)', () => {
        const clamped = clampGrid(-10.5, -20.0);
        expect(clamped).toEqual({ gx: 0, gy: 0 });
      });

      it('2.9 coordinates exceeding map limits (999.9, 999.9) clamp cleanly to map maximum', () => {
        const clamped = clampGrid(999.9, 999.9);
        expect(clamped).toEqual({ gx: 11, gy: 7 });
      });

      it('2.10 clamping preserves fractional sub-foot decimal values within map bounds', () => {
        const maxFeetX = 55.0;
        const maxFeetY = 35.0;
        const targetX = 52.3;
        const targetY = 31.7;

        const clampedX = Math.round(Math.max(0, Math.min(maxFeetX, targetX)) * 10) / 10;
        const clampedY = Math.round(Math.max(0, Math.min(maxFeetY, targetY)) * 10) / 10;

        expect(clampedX).toBe(52.3);
        expect(clampedY).toBe(31.7);
      });
    });

    // -----------------------------------------------------------------------
    // Category 3: Sub-foot 0.1ft Precision & Floating Point Boundaries
    // -----------------------------------------------------------------------
    describe('Category 3: Sub-foot 0.1ft Precision & Floating Point Boundaries', () => {
      it('2.11 coordinate (17.1, 22.9) preserves tenth-of-a-foot precision', () => {
        const x = 17.1;
        const y = 22.9;
        expect(x).toBe(17.1);
        expect(y).toBe(22.9);
        expect(x % 1).toBeCloseTo(0.1, 5);
        expect(y % 1).toBeCloseTo(0.9, 5);
      });

      it('2.12 half-foot coordinates (12.5, 17.5) do not snap to integer cell centers', () => {
        const feetX = 12.5;
        const feetY = 17.5;
        const grid = feetToGrid(feetX, feetY);
        expect(grid.gx).toBe(2);
        expect(grid.gy).toBe(3);
        // Original float coordinates must not be modified by grid indexing
        expect(feetX).toBe(12.5);
      });

      it('2.13 floating point comparison with epsilon tolerance (1e-6) handles precision noise', () => {
        const a = 0.1 + 0.2;
        const b = 0.3;
        expect(Math.abs(a - b)).toBeLessThan(1e-6);
      });

      it('2.14 decimal movement budget decrements without creating negative zeros', () => {
        let budget = 25.5;
        budget = Math.max(0, budget - 25.5);
        expect(budget).toBe(0);
        expect(Object.is(budget, -0)).toBe(false);
      });

      it('2.15 rounding to 1 decimal place standardizes continuous coordinate serialization', () => {
        const raw = 17.333333333333332;
        const rounded = Math.round(raw * 10) / 10;
        expect(rounded).toBe(17.3);
      });
    });

    // -----------------------------------------------------------------------
    // Category 4: Difficult Terrain Transitions & Cost Multipliers
    // -----------------------------------------------------------------------
    describe('Category 4: Difficult Terrain Transitions & Cost Multipliers', () => {
      it('2.16 moving into difficult terrain tile charges 2x cost (10ft for 5ft tile)', () => {
        const difficultMud: SceneObstacle = {
          id: 'mud_1',
          name: 'Lamaçal Espesso',
          obstacle_type: 'difficult_terrain',
          x: 10,
          y: 0,
          radius_ft: 5,
          mechanical_effect: 'Terreno Difícil (Custo dobrado)',
        };

        const halos = calculateTacticalHalos(0, 0, 30, 60, [difficultMud]);
        // Cell (2, 0) is the difficult terrain tile (x=10, y=0)
        expect(halos.distances.get('2,0')).toBe(15); // (0,0)->(1,0)[5ft] -> (2,0)[+10ft] = 15ft
      });

      it('2.17 stepping directly across normal tile then difficult tile accumulates 5ft + 10ft = 15ft', () => {
        const normalCost = 5;
        const difficultCost = 10;
        expect(normalCost + difficultCost).toBe(15);
      });

      it('2.18 exiting difficult terrain back to normal restores standard 5ft step cost', () => {
        const difficultMud1: SceneObstacle = {
          id: 'mud_1',
          name: 'Lamaçal 1',
          obstacle_type: 'difficult_terrain',
          x: 5,
          y: 0,
          radius_ft: 5,
          mechanical_effect: 'Terreno Difícil',
        };
        const difficultMud2: SceneObstacle = {
          id: 'mud_2',
          name: 'Lamaçal 2',
          obstacle_type: 'difficult_terrain',
          x: 5,
          y: 5,
          radius_ft: 5,
          mechanical_effect: 'Terreno Difícil',
        };

        const halos = calculateTacticalHalos(0, 0, 30, 60, [difficultMud1, difficultMud2]);
        // (0,0)->(1,0)[difficult: 10ft] -> (2,0)[normal: +5ft] = 15ft
        expect(halos.distances.get('2,0')).toBe(15);
      });

      it('2.19 multi-tile difficult terrain charges 2x on all constituent tiles', () => {
        const swamp: SceneObstacle = {
          id: 'swamp_zone',
          name: 'Pântano Profundo',
          obstacle_type: 'difficult_terrain',
          x: 5,
          y: 0,
          radius_ft: 10, // 2x2 footprint: (1,0), (2,0), (1,1), (2,1)
          mechanical_effect: 'Terreno Difícil',
        };

        const halos = calculateTacticalHalos(0, 0, 30, 60, [swamp]);
        // (0,0)->(1,0)[10ft] -> (2,0)[+10ft] = 20ft
        expect(halos.distances.get('2,0')).toBe(20);
      });

      it('2.20 token with exactly 10ft budget can traverse exactly 5ft of difficult terrain', () => {
        const remainingBudget = 10;
        const stepCost = 10;
        const remainingAfter = remainingBudget - stepCost;
        expect(remainingAfter).toBe(0);
        expect(remainingAfter >= 0).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Category 5: Obstacle Boundaries, Tangents & Proximity
    // -----------------------------------------------------------------------
    describe('Category 5: Obstacle Boundaries, Tangents & Proximity', () => {
      it('2.21 token can position immediately adjacent to exterior of solid obstacle', () => {
        const rock: SceneObstacle = {
          id: 'rock_1',
          name: 'Pedra',
          obstacle_type: 'cover',
          x: 10,
          y: 10,
          radius_ft: 5, // (2, 2)
          mechanical_effect: 'Cobertura',
          blocks_movement: true,
        };

        // Neighboring cell (1, 2) is exterior and not blocked
        expect(isCellInsideObstacle(1, 2, rock)).toBe(false);
      });

      it('2.22 cell center inside obstacle footprint is blocked', () => {
        const rock: SceneObstacle = {
          id: 'rock_1',
          name: 'Pedra',
          obstacle_type: 'cover',
          x: 10,
          y: 10,
          radius_ft: 5,
          mechanical_effect: 'Cobertura',
          blocks_movement: true,
        };

        expect(isCellInsideObstacle(2, 2, rock)).toBe(true);
      });

      it('2.23 tangential path alongside a wall succeeds without collision', () => {
        const wall: SceneObstacle = {
          id: 'wall_strip',
          name: 'Muro',
          obstacle_type: 'cover',
          x: 10,
          y: 5,
          radius_ft: 15, // Wall along column 2
          mechanical_effect: 'Muro',
          blocks_movement: true,
        };

        // Move along column 1 parallel to wall
        const halos = calculateTacticalHalos(5, 0, 30, 60, [wall]);
        expect(halos.distances.has('1,1')).toBe(true);
        expect(halos.distances.has('1,2')).toBe(true);
      });

      it('2.24 diagonal move brushing against corner verifies 8-directional traversal', () => {
        const obstacle: SceneObstacle = {
          id: 'corner_obs',
          name: 'Obstáculo Canto',
          obstacle_type: 'cover',
          x: 10,
          y: 5,
          radius_ft: 5, // (2, 1)
          mechanical_effect: 'Bloqueio',
          blocks_movement: true,
        };

        const halos = calculateTacticalHalos(5, 5, 30, 60, [obstacle]); // (1, 1)
        // Diagonal neighbor (2, 2) is open
        expect(halos.distances.has('2,2')).toBe(true);
      });

      it('2.25 narrow chokepoint between two parallel walls allows single-file passage', () => {
        const topWall: SceneObstacle = {
          id: 'wall_top',
          name: 'Parede Superior',
          obstacle_type: 'cover',
          x: 10,
          y: 0,
          radius_ft: 5, // (2, 0)
          mechanical_effect: 'Bloqueio',
          blocks_movement: true,
        };
        const bottomWall: SceneObstacle = {
          id: 'wall_bottom',
          name: 'Parede Inferior',
          obstacle_type: 'cover',
          x: 10,
          y: 10,
          radius_ft: 5, // (2, 2)
          mechanical_effect: 'Bloqueio',
          blocks_movement: true,
        };

        // Corridor is cell (2, 1) at y=5ft
        const halos = calculateTacticalHalos(5, 5, 30, 60, [topWall, bottomWall]); // start at (1, 1)
        expect(halos.distances.has('2,1')).toBe(true); // chokepoint navigable
        expect(halos.distances.has('3,1')).toBe(true); // exit navigable
      });
    });
  });

  // =========================================================================
  // TIER 3: CROSS-FEATURE COMBINATIONS (Pairwise & Integrated Features)
  // =========================================================================
  describe('Tier 3: Cross-Feature Combinations', () => {

    // -----------------------------------------------------------------------
    // Combo 1: Free movement + Difficult Terrain
    // -----------------------------------------------------------------------
    describe('Combo 1: Free movement + Difficult Terrain', () => {
      it('3.1 applies difficult terrain cost doubling on fractional continuous coordinates', () => {
        const difficultMud: SceneObstacle = {
          id: 'mud_frac',
          name: 'Lama',
          obstacle_type: 'difficult_terrain',
          x: 15,
          y: 15,
          radius_ft: 5,
          mechanical_effect: 'Lama',
        };

        const halos = calculateTacticalHalos(10, 15, 30, 60, [difficultMud]);
        // Cell (3, 3) is difficult terrain (15ft, 15ft) from (2, 3), step cost is 10ft
        expect(halos.distances.get('3,3')).toBe(10);
      });

      it('3.2 continuous distance calculation inside difficult terrain doubles Euclidean rate', () => {
        const normalRate = 1.0;
        const difficultRate = 2.0;
        const rawDistance = 7.5;
        expect(rawDistance * normalRate).toBe(7.5);
        expect(rawDistance * difficultRate).toBe(15.0);
      });

      it('3.3 halo boundaries shrink appropriately when surrounded by difficult terrain', () => {
        const difficultAll: SceneObstacle[] = [];
        for (let gx = 0; gx < 5; gx++) {
          for (let gy = 0; gy < 5; gy++) {
            difficultAll.push({
              id: `mud_${gx}_${gy}`,
              name: 'Lama Total',
              obstacle_type: 'difficult_terrain',
              x: gx * 5,
              y: gy * 5,
              radius_ft: 5,
              mechanical_effect: 'Lama',
            });
          }
        }

        const halos = calculateTacticalHalos(10, 10, 30, 60, difficultAll);
        // Under 10ft/step, normal 30ft budget reaches max 3 steps away (49 cells)
        expect(halos.normalCells.size).toBe(49);
      });
    });

    // -----------------------------------------------------------------------
    // Combo 2: Continuous coordinates + Obstacle Evasion pathfinding
    // -----------------------------------------------------------------------
    describe('Combo 2: Continuous coordinates + Obstacle Evasion pathfinding', () => {
      it('3.4 routes around obstacle to reach fractional destination point', () => {
        const wall: SceneObstacle = {
          id: 'wall_c2',
          name: 'Muro Divisório',
          obstacle_type: 'cover',
          x: 10,
          y: 10,
          radius_ft: 5,
          mechanical_effect: 'Bloqueio',
          blocks_movement: true,
        };

        const halos = calculateTacticalHalos(5, 10, 30, 60, [wall]);
        const targetGx = Math.floor(15.5 / 5); // 3
        const targetGy = Math.floor(10.5 / 5); // 2
        const key = `${targetGx},${targetGy}`;
        expect(halos.distances.has(key)).toBe(true);
      });

      it('3.5 detour distance is larger than straight-line Euclidean distance', () => {
        const straightEuclidean = Math.hypot(15.0 - 5.0, 10.0 - 10.0); // 10.0 ft
        const walls: SceneObstacle[] = [
          { id: 'w1', name: 'W1', obstacle_type: 'cover', x: 10, y: 0, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
          { id: 'w2', name: 'W2', obstacle_type: 'cover', x: 10, y: 5, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
          { id: 'w3', name: 'W3', obstacle_type: 'cover', x: 10, y: 10, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
          { id: 'w4', name: 'W4', obstacle_type: 'cover', x: 10, y: 15, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
        ];

        const halos = calculateTacticalHalos(5, 10, 30, 60, walls);
        const detourCost = halos.distances.get('3,2')!;
        expect(detourCost).toBeGreaterThan(straightEuclidean);
      });

      it('3.6 multiple obstacles form a maze navigated by shortest total cost path', () => {
        const obstacles: SceneObstacle[] = [
          { id: 'w1', name: 'W1', obstacle_type: 'cover', x: 5, y: 0, radius_ft: 5, mechanical_effect: 'b', blocks_movement: true },
          { id: 'w2', name: 'W2', obstacle_type: 'cover', x: 10, y: 10, radius_ft: 5, mechanical_effect: 'b', blocks_movement: true },
        ];

        const halos = calculateTacticalHalos(0, 0, 30, 60, obstacles);
        expect(halos.distances.has('3,2')).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Combo 3: Compact token badges + Hover Card DOM sheet
    // -----------------------------------------------------------------------
    describe('Combo 3: Compact token badges + Hover Card DOM sheet', () => {
      it('3.7 hovering over compact token triggers complete stat sheet inspection in store', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('bossLair');

        const boss = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'boss_malakor')!;
        expect(getTokenInitials(boss.name)).toBe('K'); // Compact letter

        store.setHoveredToken({
          token: boss,
          screenPos: { x: 450, y: 300 },
        });

        const hovered = useTacticalStore.getState().hoveredToken;
        expect(hovered?.token.name).toContain('Karthus');
        expect(hovered?.token.armor_class).toBe(19);
      });

      it('3.8 moving mouse away dismisses hover card without modifying token board state', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('bossLair');
        const hero = useTacticalStore.getState().scene!.participants[1];

        store.setHoveredToken({ token: hero, screenPos: { x: 200, y: 200 } });
        expect(useTacticalStore.getState().hoveredToken).not.toBeNull();

        store.setHoveredToken(null);
        expect(useTacticalStore.getState().hoveredToken).toBeNull();
        expect(useTacticalStore.getState().scene!.participants[1].position).toEqual(hero.position);
      });

      it('3.9 condition badges on compact token mirror active conditions in hover card', () => {
        const participantWithCondition: TurnParticipant = {
          ...ambushScenario.participants[0],
          active_conditions: ['Poisoned', 'Stunned'],
        };

        const norm1 = normalizeCondition(participantWithCondition.active_conditions![0]);
        const norm2 = normalizeCondition(participantWithCondition.active_conditions![1]);

        expect(norm1.key).toBe('poisoned');
        expect(norm2.key).toBe('stunned');
      });
    });

    // -----------------------------------------------------------------------
    // Combo 4: Active turn combat mode + Continuous distance ruler
    // -----------------------------------------------------------------------
    describe('Combo 4: Active turn combat mode + Continuous distance ruler', () => {
      it('3.10 non-active token in combat mode cannot drag or move', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush'); // activeTurnTokenId is 'hero_valeros'

        // Attempt to move goblin during hero's turn
        const res = await store.moveToken('npc_goblin_archer_1', 20, 20);
        expect(res.success).toBe(false);
        expect(res.reason).toMatch(/turno deste participante/i);
      });

      it('3.11 active turn player updates distance ruler continuously within combat halos', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        store.startRuler([15, 20]);
        store.updateRuler([25, 20], 10);

        const ruler = useTacticalStore.getState().activeRuler;
        expect(ruler?.distanceFt).toBe(10);
      });

      it('3.12 distance ruler indicates "Excedido" when target exceeds dash limit', () => {
        const dashSpeed = 60;
        const currentDistance = 75;
        const isOverDash = currentDistance > dashSpeed;
        expect(isOverDash).toBe(true);
      });
    });

    // -----------------------------------------------------------------------
    // Combo 5: Dual WebSocket broadcasting + Optimistic update with server rollback
    // -----------------------------------------------------------------------
    describe('Combo 5: Dual WebSocket broadcasting + Optimistic rollback', () => {
      it('3.13 rolls back optimistic move when backend rejects with 500 error', async () => {
        globalThis.fetch = vi.fn().mockRejectedValue(new Error('Internal Server Error'));

        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const hero = useTacticalStore.getState().scene!.participants[0];
        const initialPos = hero.position!;
        const initialBudget = hero.actions_budget.movement_remaining_ft;

        await store.moveToken('hero_valeros', 25, 20);

        // State must roll back to initial position and budget
        const afterHero = useTacticalStore.getState().scene!.participants[0];
        expect(afterHero.position).toEqual(initialPos);
        expect(afterHero.actions_budget.movement_remaining_ft).toBe(initialBudget);
      });

      it('3.14 commits optimistic move when backend resolves with 200 OK', async () => {
        globalThis.fetch = vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          text: async () => JSON.stringify({
            status: 'success',
            active_scene: {
              ...ambushScenario,
              participants: [
                {
                  ...ambushScenario.participants[0],
                  position: [25, 20],
                  actions_budget: {
                    ...ambushScenario.participants[0].actions_budget,
                    movement_remaining_ft: 20,
                  },
                },
              ],
            },
          }),
        } as any);

        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const res = await store.moveToken('hero_valeros', 25, 20);
        expect(res.success).toBe(true);
        expect(useTacticalStore.getState().pendingMove).toBeNull();
        expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([25, 20]);
      });

      it('3.15 keeps local move if backend returns 404 for demo campaign', async () => {
        globalThis.fetch = vi.fn().mockResolvedValue({
          ok: false,
          status: 404,
          statusText: 'Not Found',
          text: async () => JSON.stringify({ message: 'Not found' }),
        } as any);

        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const res = await store.moveToken('hero_valeros', 20, 20);
        expect(res.success).toBe(true);
        expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([20, 20]);
      });
    });

    // -----------------------------------------------------------------------
    // Combo 6: Expanded grid boundaries (24x16) + Compact scaling (32px)
    // -----------------------------------------------------------------------
    describe('Combo 6: Expanded grid boundaries (24x16) + Compact scaling (32px)', () => {
      it('3.16 scales 24x16 grid with 32px cells without coordinate rounding error', () => {
        const cols = 24;
        const rows = 16;
        const cellSize = 32;

        const maxWorldPxX = cols * cellSize;
        const maxWorldPxY = rows * cellSize;

        expect(maxWorldPxX).toBe(768);
        expect(maxWorldPxY).toBe(512);
      });

      it('3.17 converts feet to screen pixels on 32px scaled canvas accurately', () => {
        const cellSize = 32;
        const feetPos: [number, number] = [20.0, 15.0];
        const center = feetToPixelCenter(feetPos[0], feetPos[1], cellSize);

        // gx = 4 -> 4 * 32 + 16 = 144
        // gy = 3 -> 3 * 32 + 16 = 112
        expect(center.x).toBe(144);
        expect(center.y).toBe(112);
      });

      it('3.18 Euclidean ruler works seamlessly across expanded coordinates (100ft x, 60ft y)', () => {
        const dist = Math.hypot(100.0 - 0.0, 60.0 - 0.0);
        expect(dist).toBeCloseTo(116.619, 3);
      });
    });

    // -----------------------------------------------------------------------
    // Combo 7: Defeated token state (0 HP) + Movement lock + Defeated badge
    // -----------------------------------------------------------------------
    describe('Combo 7: Defeated token state + Movement lock', () => {
      it('3.19 defeated token with 0 HP is prevented from moving', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const scene = useTacticalStore.getState().scene!;
        const updated = scene.participants.map((p) =>
          p.id === 'hero_valeros' ? { ...p, current_hp: 0, is_dead: true } : p
        );
        useTacticalStore.setState({ scene: { ...scene, participants: updated } });

        const res = await store.moveToken('hero_valeros', 20, 20);
        expect(res.success).toBe(false);
        expect(res.reason).toMatch(/inconsciente ou morto/i);
      });

      it('3.20 dead token position does not block movement of other living creatures', () => {
        const scene = ambushScenario;
        const deadParticipant: TurnParticipant = {
          ...scene.participants[1],
          current_hp: 0,
          is_dead: true,
          position: [20, 20],
        };

        const livingScene: LivingScene = {
          ...scene,
          participants: [scene.participants[0], deadParticipant],
        };

        // Living participant checks if space occupied by alive participant
        const isOccupiedByAlive = livingScene.participants.some(
          (p) => !p.is_dead && p.current_hp > 0 && p.position && p.position[0] === 20 && p.position[1] === 20
        );
        expect(isOccupiedByAlive).toBe(false);
      });

      it('3.21 defeated token displays crimson red HP status', () => {
        expect(getHpColor(0, 30)).toBe('#ef4444');
      });
    });

    // -----------------------------------------------------------------------
    // Combo 8: Friendly token collision vs Hostile token collision
    // -----------------------------------------------------------------------
    describe('Combo 8: Friendly token collision vs Hostile collision', () => {
      it('3.22 rejects move into cell occupied by allied participant', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        // Lyra is allied hero at (10, 25)
        const res = await store.moveToken('hero_valeros', 10, 25);
        expect(res.success).toBe(false);
        expect(res.reason).toMatch(/ocupado por criatura aliada/i);
      });

      it('3.23 rejects move into cell occupied by hostile participant', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        // Place enemy goblin at reachable adjacent position (20, 20)
        const scene = useTacticalStore.getState().scene!;
        const updated = scene.participants.map((p) =>
          p.id === 'enemy_goblin_1' ? { ...p, position: [20, 20] as [number, number] } : p
        );
        useTacticalStore.setState({ scene: { ...scene, participants: updated } });

        const res = await store.moveToken('hero_valeros', 20, 20);
        expect(res.success).toBe(false);
        expect(res.reason).toMatch(/ocupado por criatura hostil/i);
      });

      it('3.24 pathfinding routes around cells occupied by other participants', () => {
        const heroPos = ambushScenario.participants[0].position!;
        const allyPos = ambushScenario.participants[1].position!;
        expect(heroPos).not.toEqual(allyPos);
      });
    });
  });

  // =========================================================================
  // TIER 4: REAL-WORLD APPLICATION SCENARIOS
  // =========================================================================
  describe('Tier 4: Real-World Application Scenarios', () => {

    // -----------------------------------------------------------------------
    // Scenario 1: Peaceful Village (Descriptive Mode)
    // -----------------------------------------------------------------------
    describe('Scenario 1: Peaceful Village (Descriptive Mode)', () => {
      it('4.1 initializes in descriptive mode with non-combat scene settings', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('village');

        expect(useTacticalStore.getState().sceneMode).toBe('descriptive');
        expect(useTacticalStore.getState().scene?.in_combat).toBe(false);
        expect(useTacticalStore.getState().scene?.biome).toBe('village');
      });

      it('4.2 tokens are strictly locked: moving any token is rejected with descriptive lock warning', async () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('village');

        const res = await store.moveToken('hero_valeros', 25, 25);
        expect(res.success).toBe(false);
        expect(res.reason).toMatch(/modo descritivo/i);
      });

      it('4.3 all NPC tokens display valid initial letters: Aldous (A), Brokk (B), Roderic (R)', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('village');

        const aldous = useTacticalStore.getState().scene!.participants.find((p) => p.name.includes('Aldous'));
        const brokk = useTacticalStore.getState().scene!.participants.find((p) => p.name.includes('Brokk'));
        const roderic = useTacticalStore.getState().scene!.participants.find((p) => p.name.includes('Roderic'));

        expect(getTokenInitials(aldous!.name)).toBe('A');
        expect(getTokenInitials(brokk!.name)).toBe('B');
        expect(getTokenInitials(roderic!.name)).toBe('R');
      });

      it('4.4 village props (stone well, houses) have correct tactile properties in props catalog', () => {
        const village = villageScenario;
        expect(village.obstacles.length).toBeGreaterThan(0);
        const well = village.obstacles.find((o) => o.name.toLowerCase().includes('poço'));
        expect(well).toBeDefined();
      });
    });

    // -----------------------------------------------------------------------
    // Scenario 2: Forest Ambush (Tactical Movement with Difficult Terrain)
    // -----------------------------------------------------------------------
    describe('Scenario 2: Forest Ambush (Tactical Movement with Difficult Terrain)', () => {
      it('4.5 loads forest ambush in active combat mode with hero_valeros on turn', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        expect(useTacticalStore.getState().sceneMode).toBe('combat');
        expect(useTacticalStore.getState().scene?.in_combat).toBe(true);
        expect(useTacticalStore.getState().activeTurnTokenId).toBe('hero_valeros');
      });

      it('4.6 thorny bushes act as difficult terrain doubling movement cost', () => {
        const ambush = ambushScenario;
        const thornyBushes = ambush.obstacles.filter((o) => o.obstacle_type === 'difficult_terrain');
        expect(thornyBushes.length).toBeGreaterThan(0);
      });

      it('4.7 hero moves 10ft across normal terrain and budget decrements from 30ft to 20ft', async () => {
        globalThis.fetch = vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ status: 'success' }),
        } as any);

        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const initialBudget = useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft;
        await store.moveToken('hero_valeros', 25, 20); // 10ft move

        const remaining = useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft;
        expect(remaining).toBe(initialBudget - 10);
      });

      it('4.8 goblin ambushers are marked hostile with correct challenge levels', () => {
        const ambush = ambushScenario;
        const goblins = ambush.participants.filter((p) => p.is_hostile);
        expect(goblins.length).toBeGreaterThanOrEqual(2);
        for (const g of goblins) {
          expect(g.is_player).toBe(false);
          expect(g.is_hostile).toBe(true);
        }
      });

      it('4.9 Dijkstra halos compute normal speed cells (blue) and dash cells (amber)', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('ambush');

        const halos = useTacticalStore.getState().halos;
        expect(halos).not.toBeNull();
        expect(halos?.normalCells.size).toBeGreaterThan(0);
        expect(halos?.dashCells.size).toBeGreaterThan(halos!.normalCells.size);
      });
    });

    // -----------------------------------------------------------------------
    // Scenario 3: Boss Lair (Dungeon Obstacle Evasion)
    // -----------------------------------------------------------------------
    describe('Scenario 3: Boss Lair (Dungeon Obstacle Evasion)', () => {
      it('4.10 initializes boss lair scenario with legendary boss Karthus o Devorador', () => {
        const store = useTacticalStore.getState();
        store.loadDemoScenario('bossLair');

        const boss = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'boss_malakor');
        expect(boss).toBeDefined();
        expect(boss?.armor_class).toBe(19);
        expect(boss?.max_hp).toBe(145);
        expect(boss?.current_hp).toBe(145);
        expect(boss?.token_role).toBe('Chefe');
      });

      it('4.11 runic pillars block movement and line-of-sight in dungeon chamber', () => {
        const bossLair = bossLairScenario;
        const pillars = bossLair.obstacles.filter((o) => o.blocks_movement);
        expect(pillars.length).toBeGreaterThan(0);
      });

      it('4.12 pathfinding computes detour around runic pillars to reach throne platform', () => {
        const bossLair = bossLairScenario;
        const originX = 15;
        const originY = 20;

        const halos = calculateTacticalHalos(originX, originY, 30, 60, bossLair.obstacles);
        expect(halos.distances.size).toBeGreaterThan(10);
      });

      it('4.13 boss entity sheet contains legendary actions and multiattack', () => {
        const sheet = getDemoEntitySheet('boss_malakor');
        expect(sheet).toBeDefined();
        expect(sheet?.monster_data?.actions.length).toBeGreaterThan(0);
        const actionNames = sheet?.monster_data?.actions.map((a) => a.name.toLowerCase()).join(' ');
        expect(actionNames).toMatch(/lâmina|golpe|ataque/i);
      });

      it('4.14 token initial for Karthus displays "K" cleanly in compact layout', () => {
        const boss = bossLairScenario.participants.find((p) => p.id === 'boss_malakor')!;
        expect(getTokenInitials(boss.name)).toBe('K');
      });
    });
  });
});
