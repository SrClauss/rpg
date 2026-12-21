/**
 * Challenger M2.1: Empirical Movement & Grid Verifier Stress Suite
 * Location: src/__tests__/chal1_m2_empirical_movement_stress.test.tsx
 *
 * Exhaustively stress-tests:
 * 1. Continuous dragging & 0.1ft precision (non-integer coordinates, no 5ft snapping, destination circle rendering).
 * 2. Exact Euclidean distance Math.hypot(dx, dy) across diverse geometric configurations.
 * 3. Difficult terrain 2x multiplier for traversed segments (full, partial, boundary, multi-tile).
 * 4. Proximity collision (< 3.5ft boundary, allies, hostiles, dead participants, self micro-movements).
 * 5. UI EffectsLayer vs Store collision threshold alignment and feedback.
 */

import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// Mock react-konva to render inspectable semantic markup
vi.mock('react-konva', () => {
  const MockLayer = ({ children, listening, id, name, ...rest }: any) =>
    React.createElement('mock-layer', { id, name, listening: listening !== false ? 'true' : 'false', ...rest }, children);
  const MockGroup = ({ children, listening, id, name, ...rest }: any) =>
    React.createElement('mock-group', { id, name, listening: listening !== false ? 'true' : 'false', ...rest }, children);
  const MockRect = (props: any) => React.createElement('mock-rect', props);
  const MockCircle = (props: any) => React.createElement('mock-circle', props);
  const MockArrow = (props: any) => React.createElement('mock-arrow', props);
  const MockLine = (props: any) => React.createElement('mock-line', props);
  const MockText = (props: any) => React.createElement('mock-text', props, props.text);

  return {
    Layer: MockLayer,
    Group: MockGroup,
    Rect: MockRect,
    Circle: MockCircle,
    Arrow: MockArrow,
    Line: MockLine,
    Text: MockText,
  };
});

import {
  useTacticalStore,
  calculateSegmentMovementCost,
  segmentIntersectsSolidObstacle,
} from '../store/useTacticalStore';
import { EffectsLayer } from '../canvas/layers/EffectsLayer';
import type { LivingScene, SceneObstacle, TurnParticipant } from '../types';

describe('Challenger M2.1: Empirical Movement & Grid Verifier Suite', () => {
  let mockScene: LivingScene;
  let hero: TurnParticipant;
  let ally: TurnParticipant;
  let hostileGoblin: TurnParticipant;

  beforeEach(() => {
    // Mock network fetch
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ status: 'success' }),
    } as any);

    hero = {
      id: 'hero_valeros',
      name: 'Valeros',
      is_player: true,
      is_hostile: false,
      initiative: 18,
      current_hp: 30,
      max_hp: 30,
      armor_class: 18,
      is_dead: false,
      position: [15.0, 20.0],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    ally = {
      id: 'ally_lyra',
      name: 'Lyra',
      is_player: true,
      is_hostile: false,
      initiative: 14,
      current_hp: 20,
      max_hp: 20,
      armor_class: 14,
      is_dead: false,
      position: [25.0, 20.0],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    hostileGoblin = {
      id: 'enemy_goblin',
      name: 'Goblin',
      is_player: false,
      is_hostile: true,
      initiative: 10,
      current_hp: 12,
      max_hp: 12,
      armor_class: 13,
      is_dead: false,
      position: [40.0, 20.0],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    mockScene = {
      scene_id: 'scene_chal_m2',
      campaign_id: 'camp_chal_m2',
      title: 'Desafio Tático M2.1',
      location: 'Câmara de Verificação',
      chapter: 1,
      is_active: true,
      in_combat: true,
      biome: 'dungeon',
      round_number: 1,
      current_participant_index: 0,
      opening_narration: 'Verificação empírica de movimento tático.',
      objectives: [],
      participants: [hero, ally, hostileGoblin],
      obstacles: [],
      turn_history: [],
      resolution: null,
      summary: null,
    };

    useTacticalStore.setState({
      scene: mockScene,
      sceneMode: 'combat',
      activeTurnTokenId: 'hero_valeros',
      selectedTokenId: null,
      hoveredToken: null,
      halos: null,
      pendingMove: null,
      activeRuler: null,
      eventLogs: [],
    });
  });

  // =========================================================================
  // Section 1: Continuous Dragging & 0.1ft Precision
  // =========================================================================
  describe('1. Continuous Dragging & 0.1ft Precision', () => {
    it('1.1 verifies dragging to non-integer coordinates (x: 17.3, y: 22.8) does NOT snap to (15, 20) or (20, 25)', async () => {
      const store = useTacticalStore.getState();
      // Hero starts at [15.0, 20.0]
      // Target is fractional non-integer coordinates: (17.3, 22.8)
      const res = await store.moveToken('hero_valeros', 17.3, 22.8);
      expect(res.success).toBe(true);

      const updatedHero = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
      expect(updatedHero.position).toEqual([17.3, 22.8]);

      // Assert that neither coordinate snapped to integer multiples of 5
      expect(updatedHero.position![0]).toBe(17.3);
      expect(updatedHero.position![1]).toBe(22.8);
      expect(updatedHero.position![0] % 5).not.toBe(0);
      expect(updatedHero.position![1] % 5).not.toBe(0);

      // Verify exact Euclidean budget deduction
      // dx = 17.3 - 15.0 = 2.3; dy = 22.8 - 20.0 = 2.8
      // hypot(2.3, 2.8) = sqrt(5.29 + 7.84) = sqrt(13.13) = 3.6235 -> rounded to 3.6ft
      // New budget = 30 - 3.6 = 26.4ft
      expect(updatedHero.actions_budget.movement_remaining_ft).toBe(26.4);
    });

    it('1.2 verifies coordinate clamping at 0.1ft boundary precision without truncation', async () => {
      const store = useTacticalStore.getState();
      // Max boundary for 12 cols, 8 rows is (11*5 = 55ft, 7*5 = 35ft)
      // Test position right at 54.9, 34.9
      hero.actions_budget.movement_remaining_ft = 100;
      hero.position = [50.0, 30.0];
      useTacticalStore.setState({ scene: { ...mockScene, participants: [hero, ally, hostileGoblin] } });

      const res = await store.moveToken('hero_valeros', 54.9, 34.9);
      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([54.9, 34.9]);

      // Move beyond boundary (56.2, 37.8) -> should clamp to exact maximum (55.0, 35.0)
      const resClamp = await store.moveToken('hero_valeros', 56.2, 37.8);
      expect(resClamp.success).toBe(true);
      const pClamped = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(pClamped.position).toEqual([55.0, 35.0]);
    });

    it('1.3 verifies destination circle matches token radius and renders without visual glitching', () => {
      // Cell size 64px -> token radius Math.round(64 * 0.42) = 27px
      const ruler = {
        from: [15.0, 20.0] as [number, number],
        to: [17.3, 22.8] as [number, number],
        distanceFt: 3.6,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          cellSize: 64,
          activeRuler: ruler,
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );

      // feetToPixelCenter(17.3, 22.8, 64):
      // gx = 17.3 / 5 = 3.46 -> x = 3.46 * 64 + 32 = 253.44
      // gy = 22.8 / 5 = 4.56 -> y = 4.56 * 64 + 32 = 323.84 (IEEE 754: 323.84000000000003)
      expect(markup).toContain('radius="27"');
      expect(markup).toContain('x="253.44"');
      expect(markup).toMatch(/y="323\.84/);
      expect(markup).toContain('stroke="#3b82f6"'); // normal valid stroke
      expect(markup).toContain('listening="false"'); // non-interactive

      // Check compact cell size 36px -> token radius Math.round(36 * 0.42) = 15px
      const compactMarkup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          cellSize: 36,
          activeRuler: ruler,
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      expect(compactMarkup).toContain('radius="15"');
    });
  });

  // =========================================================================
  // Section 2: Euclidean Distance Formula & Oracles
  // =========================================================================
  describe('2. Exact Euclidean Distance Formula & Oracles', () => {
    it('2.1 matches mathematical oracle Math.hypot(dx, dy) across various test vectors', () => {
      const testCases = [
        { from: [0, 0], to: [3, 4], expectedDist: 5.0 },
        { from: [10, 10], to: [15, 22], expectedDist: 13.0 },
        { from: [5, 5], to: [11, 13], expectedDist: 10.0 }, // dx=6, dy=8 -> hypot=10
        { from: [20, 20], to: [27, 44], expectedDist: 25.0 }, // dx=7, dy=24 -> hypot=25
        { from: [10.0, 10.0], to: [11.5, 12.0], expectedDist: 2.5 }, // dx=1.5, dy=2.0 -> hypot=2.5
        { from: [0, 0], to: [0.1, 0.0], expectedDist: 0.1 }, // sub-foot micro move
        { from: [15.5, 20.5], to: [15.5, 20.5], expectedDist: 0.0 }, // zero move
      ];

      for (const tc of testCases) {
        const res = calculateSegmentMovementCost(tc.from[0], tc.from[1], tc.to[0], tc.to[1], []);
        expect(res.distFt).toBeCloseTo(tc.expectedDist, 1);
        expect(res.costFt).toBeCloseTo(tc.expectedDist, 1);
        expect(res.hasDifficultTerrain).toBe(false);
      }
    });

    it('2.2 handles 0ft move cleanly without changing position or deducting budget', async () => {
      const store = useTacticalStore.getState();
      const res = await store.moveToken('hero_valeros', 15.0, 20.0);
      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([15.0, 20.0]);
      expect(p.actions_budget.movement_remaining_ft).toBe(30);
    });

    it('2.3 accumulates budget deductions monotonically across successive micro-steps', async () => {
      const store = useTacticalStore.getState();
      // Step 1: 0.5ft move
      await store.moveToken('hero_valeros', 15.5, 20.0);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(29.5);

      // Step 2: 1.2ft move
      await store.moveToken('hero_valeros', 16.7, 20.0);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(28.3);

      // Step 3: 0.3ft move
      await store.moveToken('hero_valeros', 17.0, 20.0);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(28.0);
    });
  });

  // =========================================================================
  // Section 3: Difficult Terrain 2x Multiplier
  // =========================================================================
  describe('3. Difficult Terrain 2x Multiplier', () => {
    const mudObstacle: SceneObstacle = {
      id: 'mud_swamp',
      name: 'Pântano Lodoso',
      obstacle_type: 'difficult_terrain',
      x: 20, // grid col 4 (covers 20..25 ft)
      y: 20, // grid row 4 (covers 20..25 ft)
      radius_ft: 5,
      mechanical_effect: 'Terreno Difícil',
      blocks_movement: false,
    };

    it('3.1 charges exactly 2x multiplier for movement fully inside difficult terrain', () => {
      // 4ft movement inside mud: (21, 21) -> (21, 25)
      const res = calculateSegmentMovementCost(21, 21, 21, 25, [mudObstacle]);
      expect(res.distFt).toBe(4.0);
      expect(res.costFt).toBe(8.0); // 4ft * 2 = 8ft
      expect(res.hasDifficultTerrain).toBe(true);
    });

    it('3.2 charges 1x for normal portion and 2x for difficult portion when traversing boundary', () => {
      // Move from x=15 to x=25 at y=22.5:
      // x: 15..20 is normal (5ft -> cost 5ft)
      // x: 20..25 is difficult (5ft -> cost 10ft)
      // Total cost = 15ft
      const res = calculateSegmentMovementCost(15, 22.5, 25, 22.5, [mudObstacle]);
      expect(res.distFt).toBe(10.0);
      expect(res.costFt).toBe(15.0);
      expect(res.hasDifficultTerrain).toBe(true);
    });

    it('3.3 handles multi-tile difficult terrain (span=2, 10ft diameter) accurately', () => {
      const largeMud: SceneObstacle = {
        id: 'large_mud',
        name: 'Grande Lamaçal',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 10,
        radius_ft: 10, // covers 10..20 ft in x and y
        mechanical_effect: 'Terreno Difícil',
      };

      // Traverse entire 10ft length from (10, 15) to (20, 15)
      const res = calculateSegmentMovementCost(10, 15, 20, 15, [largeMud]);
      expect(res.distFt).toBe(10.0);
      expect(res.costFt).toBe(20.0); // 10ft * 2 = 20ft
    });

    it('3.4 does not double-count cost when multiple difficult terrain obstacles overlap', () => {
      const mudA: SceneObstacle = {
        id: 'mud_a',
        name: 'Lama A',
        obstacle_type: 'difficult_terrain',
        x: 20,
        y: 20,
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
      };
      const mudB: SceneObstacle = {
        id: 'mud_b',
        name: 'Lama B',
        obstacle_type: 'difficult_terrain',
        x: 20,
        y: 20,
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
      };

      // Moving through both overlapping mud obstacles should still charge 2x, NOT 4x
      const res = calculateSegmentMovementCost(20, 22.5, 25, 22.5, [mudA, mudB]);
      expect(res.distFt).toBe(5.0);
      expect(res.costFt).toBe(10.0); // 5ft * 2 = 10ft (not 20ft)
    });

    it('3.5 rejects move in store when difficult terrain doubled cost exceeds available budget', async () => {
      const store = useTacticalStore.getState();
      hero.actions_budget.movement_remaining_ft = 9.0;
      useTacticalStore.setState({
        scene: { ...mockScene, obstacles: [mudObstacle] },
      });

      // Move ally far away so proximity collision is not triggered
      ally.position = [5.0, 5.0];
      // Moving from [15, 22.5] to [25, 22.5] costs 15ft > 9ft budget
      hero.position = [15.0, 22.5];
      useTacticalStore.setState({
        scene: {
          ...mockScene,
          obstacles: [mudObstacle],
          participants: [hero, ally, hostileGoblin],
        },
      });

      const res = await store.moveToken('hero_valeros', 25.0, 22.5);
      expect(res.success).toBe(false);
      expect(res.reason).toMatch(/Sem deslocamento restante suficiente/);
    });
  });

  // =========================================================================
  // Section 4: Proximity Collision (< 3.5ft) vs Self Micro-Movements
  // =========================================================================
  describe('4. Proximity Collision (< 3.5ft) vs Self Micro-Movements', () => {
    it('4.1 blocks moving within 3.5ft of an allied creature (distance < 3.5ft)', async () => {
      const store = useTacticalStore.getState();
      // Ally is at [25.0, 20.0]. Hero starts at [15.0, 20.0]
      // Move hero to [21.6, 20.0] -> dist = 25.0 - 21.6 = 3.4ft < 3.5ft
      const res = await store.moveToken('hero_valeros', 21.6, 20.0);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Espaço ocupado por criatura aliada.');
    });

    it('4.2 permits moving exactly at or beyond 3.5ft from an allied creature (distance >= 3.5ft)', async () => {
      const store = useTacticalStore.getState();
      // Ally is at [25.0, 20.0]. Move hero to [21.5, 20.0] -> dist = 3.5ft
      const res = await store.moveToken('hero_valeros', 21.5, 20.0);
      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([21.5, 20.0]);
    });

    it('4.3 blocks moving within 3.5ft of a hostile creature', async () => {
      const store = useTacticalStore.getState();
      // Hostile goblin is at [40.0, 20.0]. Give hero 60ft budget to reach
      hero.actions_budget.movement_remaining_ft = 60;
      useTacticalStore.setState({ scene: { ...mockScene, participants: [hero, ally, hostileGoblin] } });

      // Move to [37.0, 20.0] -> dist = 3.0ft < 3.5ft
      const res = await store.moveToken('hero_valeros', 37.0, 20.0);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Espaço ocupado por criatura hostil.');
    });

    it('4.4 allows active token self micro-movements (< 3.5ft from self origin)', async () => {
      const store = useTacticalStore.getState();
      // Hero starts at [15.0, 20.0]
      // Micro-move 0.1ft to [15.1, 20.0] (dist from self = 0.1ft < 3.5ft)
      const res01 = await store.moveToken('hero_valeros', 15.1, 20.0);
      expect(res01.success).toBe(true);

      // Micro-move 1.0ft to [16.1, 20.0] (dist = 1.0ft)
      const res10 = await store.moveToken('hero_valeros', 16.1, 20.0);
      expect(res10.success).toBe(true);

      // Micro-move 2.5ft to [18.6, 20.0] (dist = 2.5ft)
      const res25 = await store.moveToken('hero_valeros', 18.6, 20.0);
      expect(res25.success).toBe(true);
    });

    it('4.5 allows moving onto space of a dead ally or defeated hostile creature', async () => {
      const store = useTacticalStore.getState();
      // Kill the ally at [25.0, 20.0]
      ally.is_dead = true;
      ally.current_hp = 0;
      useTacticalStore.setState({ scene: { ...mockScene, participants: [hero, ally, hostileGoblin] } });

      // Move directly to [25.0, 20.0] (dist = 0.0ft)
      const resAlly = await store.moveToken('hero_valeros', 25.0, 20.0);
      expect(resAlly.success).toBe(true);

      // Kill the goblin at [40.0, 20.0]
      hostileGoblin.is_dead = true;
      hostileGoblin.current_hp = 0;
      hero.actions_budget.movement_remaining_ft = 60;
      useTacticalStore.setState({ scene: { ...mockScene, participants: [hero, ally, hostileGoblin] } });

      const resEnemy = await store.moveToken('hero_valeros', 40.0, 20.0);
      expect(resEnemy.success).toBe(true);
    });
  });

  // =========================================================================
  // Section 5: UI EffectsLayer vs Store Collision Threshold Alignment
  // =========================================================================
  describe('5. UI EffectsLayer vs Store Collision Consistency', () => {
    it('5.1 verifies EffectsLayer visual collision indicator behavior at proximity threshold', () => {
      // Ally is at [25.0, 20.0]
      // Test 1: At 2.5ft proximity (< 3.0ft), EffectsLayer flags "(Ocupado)" and stroke #ef4444
      const rulerClose = {
        from: [15.0, 20.0] as [number, number],
        to: [22.5, 20.0] as [number, number], // dist = 2.5ft from ally
        distanceFt: 7.5,
      };

      const markupClose = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: rulerClose,
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      expect(markupClose).toContain('Ocupado');
      expect(markupClose).toContain('stroke="#ef4444"');

      // Test 2: At 3.2ft proximity (between 3.0ft and 3.5ft)
      // Store rejects this move (< 3.5ft), but EffectsLayer uses < 3.0ft threshold
      const rulerDiscrepancy = {
        from: [15.0, 20.0] as [number, number],
        to: [21.8, 20.0] as [number, number], // dist = 3.2ft from ally
        distanceFt: 6.8,
      };

      const markupDiscrepancy = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: rulerDiscrepancy,
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );

      // Documenting the threshold difference:
      // In EffectsLayer, 3.2ft >= 3.0ft so occupyingToken is false (shows Normal)
      // While in store.moveToken, 3.2ft < 3.5ft so moveToken rejects with "Espaço ocupado"
      expect(markupDiscrepancy).toContain('Normal');
    });
  });

  // =========================================================================
  // Section 6: Solid Obstacle Detour & Collision
  // =========================================================================
  describe('6. Solid Obstacle Detour & Destination Collision', () => {
    const wallObstacle: SceneObstacle = {
      id: 'stone_wall',
      name: 'Muralha de Pedra',
      obstacle_type: 'cover',
      x: 20, // grid col 4 (20..25 ft)
      y: 15, // grid row 3 (15..20 ft)
      radius_ft: 5,
      mechanical_effect: '+5 CA',
      blocks_movement: true,
    };

    it('6.1 rejects movement when target destination is inside a solid obstacle', async () => {
      const store = useTacticalStore.getState();
      useTacticalStore.setState({
        scene: { ...mockScene, obstacles: [wallObstacle] },
      });

      // Destination (22.5, 17.5) is inside wall (x: 20..25, y: 15..20)
      const res = await store.moveToken('hero_valeros', 22.5, 17.5);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Célula intransponível.');
    });

    it('6.2 enforces detour cost when direct segment intersects a solid obstacle', async () => {
      const store = useTacticalStore.getState();
      // 1-cell thick wall spanning cols 0..4 (x: 0..25, y: 20..25)
      const wallSegments: SceneObstacle[] = [
        { id: 'w0', name: 'Muro', obstacle_type: 'cover', x: 0, y: 20, radius_ft: 5, blocks_movement: true, mechanical_effect: '' },
        { id: 'w1', name: 'Muro', obstacle_type: 'cover', x: 5, y: 20, radius_ft: 5, blocks_movement: true, mechanical_effect: '' },
        { id: 'w2', name: 'Muro', obstacle_type: 'cover', x: 10, y: 20, radius_ft: 5, blocks_movement: true, mechanical_effect: '' },
        { id: 'w3', name: 'Muro', obstacle_type: 'cover', x: 15, y: 20, radius_ft: 5, blocks_movement: true, mechanical_effect: '' },
        { id: 'w4', name: 'Muro', obstacle_type: 'cover', x: 20, y: 20, radius_ft: 5, blocks_movement: true, mechanical_effect: '' },
      ];

      // Hero at [10.0, 15.0]. Target at [10.0, 30.0].
      // Direct Euclidean distance is 15.0ft.
      // But wall blocks cols 0..4 at row 4 (y: 20..25).
      // Routing around wall requires reaching col 5 (x=25), taking at least 6 steps = 30ft.
      // With budget 20ft, the move must be rejected for insufficient movement budget.
      hero.position = [10.0, 15.0];
      ally.position = [5.0, 5.0];
      hostileGoblin.position = [5.0, 10.0];
      hero.actions_budget.movement_remaining_ft = 20.0;

      useTacticalStore.setState({
        scene: {
          ...mockScene,
          obstacles: wallSegments,
          participants: [hero, ally, hostileGoblin],
        },
      });

      const wallHit = segmentIntersectsSolidObstacle(10.0, 15.0, 10.0, 30.0, wallSegments);
      expect(wallHit).toBe(true);

      // Must be rejected because detour cost (30ft) exceeds available budget (20ft)
      const res = await store.moveToken('hero_valeros', 10.0, 30.0);
      expect(res.success).toBe(false);
      expect(res.reason).toMatch(/Sem deslocamento restante suficiente|Destino inacessível/);
    });
  });

  // =========================================================================
  // Section 7: Robustness Guards & Mode Locks
  // =========================================================================
  describe('7. Robustness Guards & Mode Locks', () => {
    it('7.1 rejects non-finite coordinates (NaN, Infinity)', async () => {
      const store = useTacticalStore.getState();
      const resNaN = await store.moveToken('hero_valeros', NaN, 20.0);
      expect(resNaN.success).toBe(false);
      expect(resNaN.reason).toBe('Coordenadas inválidas.');

      const resInf = await store.moveToken('hero_valeros', 15.0, Infinity);
      expect(resInf.success).toBe(false);
      expect(resInf.reason).toBe('Coordenadas inválidas.');
    });

    it('7.2 rejects move when scene is in descriptive mode', async () => {
      const store = useTacticalStore.getState();
      useTacticalStore.setState({ sceneMode: 'descriptive' });

      const res = await store.moveToken('hero_valeros', 16.0, 20.0);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Tokens bloqueados no modo descritivo.');
    });

    it('7.3 rejects move when participant is not the active turn token', async () => {
      const store = useTacticalStore.getState();
      // Active turn is hero_valeros. Attempt to move ally_lyra
      const res = await store.moveToken('ally_lyra', 26.0, 20.0);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Não é o turno deste participante.');
    });

    it('7.4 rejects move when participant is dead or at 0 HP', async () => {
      const store = useTacticalStore.getState();
      hero.is_dead = true;
      hero.current_hp = 0;
      useTacticalStore.setState({
        scene: { ...mockScene, participants: [hero, ally, hostileGoblin] },
      });

      const res = await store.moveToken('hero_valeros', 16.0, 20.0);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Participante está inconsciente ou morto.');
    });
  });
});
