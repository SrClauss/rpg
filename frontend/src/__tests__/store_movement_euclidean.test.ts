import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  useTacticalStore,
  calculateSegmentMovementCost,
} from '../store/useTacticalStore';
import type { LivingScene, SceneObstacle, TurnParticipant } from '../types';

describe('useTacticalStore: Euclidean Movement, Difficult Terrain & Proximity Collision', () => {
  let mockScene: LivingScene;

  beforeEach(() => {
    // Mock globalThis.fetch to avoid interference with any background server
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ status: 'success' }),
    } as any);

    const hero: TurnParticipant = {
      id: 'hero_valeros',
      name: 'Valeros',
      is_player: true,
      is_hostile: false,
      initiative: 18,
      current_hp: 28,
      max_hp: 28,
      armor_class: 18,
      is_dead: false,
      position: [15, 20],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    const ally: TurnParticipant = {
      id: 'hero_lyra',
      name: 'Lyra',
      is_player: true,
      is_hostile: false,
      initiative: 15,
      current_hp: 20,
      max_hp: 20,
      armor_class: 14,
      is_dead: false,
      position: [25, 20],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    const enemy: TurnParticipant = {
      id: 'enemy_goblin',
      name: 'Goblin',
      is_player: false,
      is_hostile: true,
      initiative: 10,
      current_hp: 7,
      max_hp: 7,
      armor_class: 15,
      is_dead: false,
      position: [40, 20],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    mockScene = {
      scene_id: 'test_scene',
      campaign_id: 'test_campaign',
      title: 'Campo Tático de Teste',
      location: 'Arena',
      chapter: 1,
      is_active: true,
      in_combat: true,
      biome: 'forest',
      round_number: 1,
      current_participant_index: 0,
      opening_narration: 'Batalha iniciada.',
      objectives: [],
      participants: [hero, ally, enemy],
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
      eventLogs: [],
    });
  });

  // -------------------------------------------------------------------------
  // 1. calculateSegmentMovementCost Helper Tests
  // -------------------------------------------------------------------------
  describe('calculateSegmentMovementCost helper', () => {
    it('calculates exact Euclidean distance on straight horizontal and vertical paths', () => {
      const hMove = calculateSegmentMovementCost(10, 20, 25, 20, []);
      expect(hMove.distFt).toBe(15.0);
      expect(hMove.costFt).toBe(15.0);
      expect(hMove.hasDifficultTerrain).toBe(false);

      const vMove = calculateSegmentMovementCost(10, 20, 10, 32.5, []);
      expect(vMove.distFt).toBe(12.5);
      expect(vMove.costFt).toBe(12.5);
    });

    it('calculates exact Euclidean hypotenuse on diagonal and fractional moves', () => {
      // 3-4-5 right triangle
      const diag345 = calculateSegmentMovementCost(0, 0, 3.0, 4.0, []);
      expect(diag345.distFt).toBe(5.0);
      expect(diag345.costFt).toBe(5.0);

      // Fractional coordinates: dx=7.5, dy=10.0 -> sqrt(56.25 + 100) = 12.5
      const fractional = calculateSegmentMovementCost(10.0, 10.0, 17.5, 20.0, []);
      expect(fractional.distFt).toBe(12.5);
      expect(fractional.costFt).toBe(12.5);
    });

    it('returns 0 for zero-distance movement', () => {
      const zero = calculateSegmentMovementCost(15.5, 22.3, 15.5, 22.3, []);
      expect(zero.distFt).toBe(0);
      expect(zero.costFt).toBe(0);
      expect(zero.hasDifficultTerrain).toBe(false);
    });

    it('doubles cost (2x) when moving entirely within difficult terrain', () => {
      const mud: SceneObstacle = {
        id: 'mud_zone',
        name: 'Lamaçal',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 10,
        radius_ft: 10, // covers 10ft..20ft in x and y
        mechanical_effect: 'Terreno Difícil',
      };

      // Move 5ft inside mud: (11, 12) -> (16, 12)
      const res = calculateSegmentMovementCost(11, 12, 16, 12, [mud]);
      expect(res.distFt).toBe(5.0);
      expect(res.costFt).toBe(10.0); // 5ft * 2 = 10ft
      expect(res.hasDifficultTerrain).toBe(true);
    });

    it('applies 2x multiplier proportionally when crossing into difficult terrain', () => {
      // Difficult terrain at x=15..20, y=20..25 (cell 3,4)
      const bushes: SceneObstacle = {
        id: 'bushes',
        name: 'Arbustos',
        obstacle_type: 'difficult_terrain',
        x: 15,
        y: 20,
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
      };

      // Move from x=10 to x=20 along y=22.5:
      // - 10ft to 15ft: normal terrain (5ft -> cost 5ft)
      // - 15ft to 20ft: difficult terrain (5ft -> cost 10ft)
      // Total cost: 5 + 10 = 15ft
      const res = calculateSegmentMovementCost(10, 22.5, 20, 22.5, [bushes]);
      expect(res.distFt).toBe(10.0);
      expect(res.costFt).toBe(15.0);
      expect(res.hasDifficultTerrain).toBe(true);
    });

    it('does not double cost for solid cover obstacles (non-difficult terrain)', () => {
      const wall: SceneObstacle = {
        id: 'stone_wall',
        name: 'Muralha',
        obstacle_type: 'cover',
        x: 15,
        y: 20,
        radius_ft: 5,
        mechanical_effect: '+5 CA',
        blocks_movement: false,
      };

      const res = calculateSegmentMovementCost(10, 20, 20, 20, [wall]);
      expect(res.distFt).toBe(10.0);
      expect(res.costFt).toBe(10.0);
      expect(res.hasDifficultTerrain).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // 2. useTacticalStore.moveToken: Continuous Euclidean Distance Deduction
  // -------------------------------------------------------------------------
  describe('Continuous Euclidean Distance Deduction in moveToken', () => {
    it('deducts exact Euclidean distance from movement_remaining_ft for fractional moves within tile', async () => {
      const store = useTacticalStore.getState();
      // Hero starts at [15, 20] with 30ft budget
      // Move 2.5ft diagonally: dx = 1.5, dy = 2.0 -> hypot = 2.5ft
      const res = await store.moveToken('hero_valeros', 16.5, 22.0);
      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants[0];
      expect(p.position).toEqual([16.5, 22.0]);
      expect(p.actions_budget.movement_remaining_ft).toBe(27.5); // 30 - 2.5 = 27.5
    });

    it('deducts exact Euclidean distance across tile boundaries without 5ft grid snapping', async () => {
      const store = useTacticalStore.getState();
      // Hero starts at [15, 20]. Move 8.0ft vertically to [15.0, 12.0] (crosses tile boundaries without colliding with ally at [25, 20])
      const res = await store.moveToken('hero_valeros', 15.0, 12.0);
      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants[0];
      expect(p.position).toEqual([15.0, 12.0]);
      expect(p.actions_budget.movement_remaining_ft).toBe(22.0); // 30 - 8 = 22
    });

    it('permits successive fractional movements accumulating continuous budget consumption', async () => {
      const store = useTacticalStore.getState();
      // Step 1: move 3.5ft -> budget 26.5ft
      const res1 = await store.moveToken('hero_valeros', 18.5, 20.0);
      expect(res1.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(26.5);

      // Step 2: move 6.5ft vertically to y=13.5 -> budget 20.0ft
      const res2 = await store.moveToken('hero_valeros', 18.5, 13.5);
      expect(res2.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(20.0);
    });
  });

  // -------------------------------------------------------------------------
  // 3. Difficult Terrain Movement Cost Doubling in moveToken
  // -------------------------------------------------------------------------
  describe('Difficult Terrain Cost Doubling in moveToken', () => {
    it('deducts doubled cost when token traverses difficult terrain', async () => {
      const mud: SceneObstacle = {
        id: 'mud_swamp',
        name: 'Lodo Espesso',
        obstacle_type: 'difficult_terrain',
        x: 15,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
      };

      useTacticalStore.setState({
        scene: { ...mockScene, obstacles: [mud] },
      });

      // Move hero to start near mud: [15, 10]
      const scene = useTacticalStore.getState().scene!;
      scene.participants[0].position = [15, 10];
      useTacticalStore.setState({ scene });

      // Move 5ft inside mud to [20, 10]
      const res = await useTacticalStore.getState().moveToken('hero_valeros', 20, 10);
      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants[0];
      expect(p.actions_budget.movement_remaining_ft).toBe(20.0); // 30 - (5 * 2) = 20
    });

    it('rejects movement if doubled difficult terrain cost exceeds remaining budget', async () => {
      const mud: SceneObstacle = {
        id: 'mud_swamp',
        name: 'Lodo Espesso',
        obstacle_type: 'difficult_terrain',
        x: 15,
        y: 20,
        radius_ft: 10, // x: 15..25
        mechanical_effect: 'Terreno Difícil',
      };

      // Set remaining budget to only 8ft
      const scene = useTacticalStore.getState().scene!;
      scene.participants[0].actions_budget.movement_remaining_ft = 8;
      useTacticalStore.setState({
        scene: { ...scene, obstacles: [mud] },
      });

      // Try to move 5ft through mud (costs 10ft > 8ft available)
      const res = await useTacticalStore.getState().moveToken('hero_valeros', 20, 20);
      expect(res.success).toBe(false);
      expect(res.reason).toMatch(/deslocamento restante/i);
    });
  });

  // -------------------------------------------------------------------------
  // 4. Proximity Collision Checks (< 3.5ft)
  // -------------------------------------------------------------------------
  describe('Proximity Collision Checks (< 3.5ft)', () => {
    it('rejects move within 3.5ft of an allied creature with allied space message', async () => {
      // Ally is at [25, 20]. Move hero to [24.0, 20.0] (dist = 1.0ft < 3.5ft)
      const res = await useTacticalStore.getState().moveToken('hero_valeros', 24.0, 20.0);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Espaço ocupado por criatura aliada.');
    });

    it('rejects move within 3.5ft of a hostile creature with hostile space message', async () => {
      // Hostile goblin is at [40, 20]. Move hero to [38.0, 20.0] (dist = 2.0ft < 3.5ft)
      // Provide hero enough movement budget to reach
      const scene = useTacticalStore.getState().scene!;
      scene.participants[0].actions_budget.movement_remaining_ft = 60;
      useTacticalStore.setState({ scene });

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 38.0, 20.0);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Espaço ocupado por criatura hostil.');
    });

    it('allows moving to a position at or beyond 3.5ft from another creature', async () => {
      // Ally is at [25, 20]. Move hero to [21.4, 20.0] (dist = 3.6ft >= 3.5ft)
      const res = await useTacticalStore.getState().moveToken('hero_valeros', 21.4, 20.0);
      expect(res.success).toBe(true);
    });

    it('allows moving onto a position occupied by a dead creature', async () => {
      // Kill the ally
      const scene = useTacticalStore.getState().scene!;
      scene.participants[1].is_dead = true;
      scene.participants[1].current_hp = 0;
      useTacticalStore.setState({ scene });

      // Move hero directly onto ally's position [25, 20]
      const res = await useTacticalStore.getState().moveToken('hero_valeros', 25.0, 20.0);
      expect(res.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([25.0, 20.0]);
    });

    it('does not cause token to collide with itself on micro-movement', async () => {
      // Hero at [15, 20]. Move 0.5ft to [15.5, 20.0]
      const res = await useTacticalStore.getState().moveToken('hero_valeros', 15.5, 20.0);
      expect(res.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([15.5, 20.0]);
    });
  });
});
