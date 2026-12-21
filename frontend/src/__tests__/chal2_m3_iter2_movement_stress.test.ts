/**
 * Challenger M3.2.2 Movement Stress & Budget Exhaustion Adversarial Test Suite
 * Location: src/__tests__/chal2_m3_iter2_movement_stress.test.ts
 *
 * Empirical verification of:
 * 1. Path detour through mixed terrain:
 *    - Analytical accuracy of calculateSegmentMovementCost with normal + difficult splits (50%, 75%, 100%)
 *    - Detour routing through forced difficult terrain corridors around solid obstacles
 *    - A* optimal path selection: preferring cheaper normal detours over difficult terrain detours
 *    - Multi-tile (2x2) difficult terrain detour cost accounting
 *    - Fractional subgrid coordinates in mixed terrain
 * 2. Budget boundary exhaustion (just enough vs just insufficient) and rollback:
 *    - Detour where budget is just enough (cost <= budget) -> succeeds and deducts accurate cost
 *    - Detour where budget is just insufficient (cost > budget) -> rejected, no position or budget change
 *    - Exact boundary condition (cost === budget) -> succeeds, leaving exactly 0ft
 *    - Server rejection rollback -> participant position and budget restored, pendingMove cleared
 *    - Destination inside fully enclosed solid walls -> rejected with unreachable reason
 * 3. Rapid succession of moves around obstacles:
 *    - Sequential weaving around multiple staggered pillars with budget tracking
 *    - Rapid move with server rejection rollback followed by alternative recovery move
 *    - High-frequency micro-movement orbit around an obstacle perimeter
 *    - Alternating moves between normal and difficult terrain
 *    - Turn advancement (endTurn) resetting budget for subsequent movement cycles
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  useTacticalStore,
  calculateSegmentMovementCost,
  findShortestDetourPath,
} from '../store/useTacticalStore';
import { apiClient } from '../api/client';
import type { SceneObstacle, LivingScene, TurnParticipant } from '../types';

describe('Challenger M3.2.2: Adversarial Movement Costs, Difficult Terrain & Budget Exhaustion Suite', () => {
  let baseScene: LivingScene;
  let heroParticipant: TurnParticipant;

  beforeEach(() => {
    vi.restoreAllMocks();

    heroParticipant = {
      id: 'hero_valeros',
      name: 'Valeros',
      position: [5, 10], // gx=1, gy=2
      is_player: true,
      is_dead: false,
      is_hostile: false,
      armor_class: 18,
      current_hp: 30,
      max_hp: 30,
      initiative: 16,
      token_role: 'hero',
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    baseScene = {
      scene_id: 'adv_movement_stress_scene',
      campaign_id: 'adv_camp_stress',
      title: 'Cena de Teste de Movimentação e Terreno Misto',
      location: 'Câmara de Provação',
      chapter: 1,
      is_active: true,
      in_combat: true,
      biome: 'dungeon',
      round_number: 1,
      current_participant_index: 0,
      objectives: [],
      turn_history: [],
      resolution: null,
      summary: '',
      participants: [heroParticipant],
      obstacles: [],
    };

    useTacticalStore.setState({
      scene: baseScene,
      sceneMode: 'combat',
      activeTurnTokenId: 'hero_valeros',
      selectedTokenId: 'hero_valeros',
      hoveredToken: null,
      eventLogs: [],
      halos: null,
      pendingMove: null,
      campaignId: 'adv_camp_stress',
    });
  });

  // =========================================================================
  // 1. PATH DETOUR THROUGH MIXED TERRAIN & COST CALCULATION ACCURACY
  // =========================================================================
  describe('1. Path Detour Through Mixed Terrain & Cost Calculation Accuracy', () => {
    it('1.1 Analytical segment cost: calculates exact 1x normal vs 2x difficult splits', () => {
      // Difficult terrain obstacle covering gx=2..3 (x=10..20, y=0..10)
      const swamp: SceneObstacle = {
        id: 'swamp_zone',
        name: 'Pântano Profundo',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 0,
        radius_ft: 10, // span = 2 -> gx in [2, 3], gy in [0, 1]
        mechanical_effect: 'Terreno Difícil (Custo 2x)',
        blocks_movement: false,
      };

      // Case A: 50% normal (x=0..10), 50% difficult (x=10..20) along y=5
      // Normal dist = 10ft, Difficult dist = 10ft -> Cost = 10 + 10*2 = 30ft
      const cost5050 = calculateSegmentMovementCost(0, 5, 20, 5, [swamp]);
      expect(cost5050.distFt).toBe(20.0);
      expect(cost5050.costFt).toBe(30.0);
      expect(cost5050.hasDifficultTerrain).toBe(true);

      // Case B: 100% normal terrain (x=0..10, y=15) -> Cost = 10ft
      const costNormal = calculateSegmentMovementCost(0, 15, 10, 15, [swamp]);
      expect(costNormal.distFt).toBe(10.0);
      expect(costNormal.costFt).toBe(10.0);
      expect(costNormal.hasDifficultTerrain).toBe(false);

      // Case C: 100% difficult terrain (x=10..20, y=5) -> Cost = 10 * 2 = 20ft
      const costAllDiff = calculateSegmentMovementCost(10, 5, 20, 5, [swamp]);
      expect(costAllDiff.distFt).toBe(10.0);
      expect(costAllDiff.costFt).toBe(20.0);
      expect(costAllDiff.hasDifficultTerrain).toBe(true);

      // Case D: 75% difficult, 25% normal: from x=7.5 to x=17.5 (total dist 10ft)
      // Normal: 7.5..10 (2.5ft -> cost 2.5ft)
      // Difficult: 10..17.5 (7.5ft -> cost 15ft)
      // Total cost = 17.5ft
      const cost7525 = calculateSegmentMovementCost(7.5, 5, 17.5, 5, [swamp]);
      expect(cost7525.distFt).toBe(10.0);
      expect(cost7525.costFt).toBe(17.5);
      expect(cost7525.hasDifficultTerrain).toBe(true);
    });

    it('1.2 Detour around a solid wall forced through a difficult terrain corridor', () => {
      // Wall blocking direct line from (5, 10) to (25, 10)
      const centralWall: SceneObstacle = {
        id: 'wall_center',
        name: 'Muralha Central',
        obstacle_type: 'cover',
        x: 15, // gx=3
        y: 10, // gy=2
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Wall blocking the southern detour at gy=3
      const southWall: SceneObstacle = {
        id: 'wall_south',
        name: 'Muralha Sul',
        obstacle_type: 'cover',
        x: 15, // gx=3
        y: 15, // gy=3
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Difficult terrain placed in the only open northern corridor at gy=1 (x=15, y=5)
      const northMud: SceneObstacle = {
        id: 'mud_north',
        name: 'Lamaçal Norte',
        obstacle_type: 'difficult_terrain',
        x: 15, // gx=3
        y: 5,  // gy=1
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
        blocks_movement: false,
      };

      // Control: Detour with only the two walls (corridor is normal terrain)
      const controlDetour = findShortestDetourPath(5, 10, 25, 10, [centralWall, southWall]);
      expect(controlDetour.pathFound).toBe(true);
      expect(controlDetour.waypoints.length).toBeGreaterThanOrEqual(3);

      // Experiment: Detour with difficult terrain inside northern corridor
      const mixedDetour = findShortestDetourPath(5, 10, 25, 10, [centralWall, southWall, northMud]);
      expect(mixedDetour.pathFound).toBe(true);

      // Invariant: no waypoints inside solid walls
      for (const [wx, wy] of mixedDetour.waypoints) {
        const gx = Math.floor(wx / 5);
        const gy = Math.floor(wy / 5);
        expect(gx === 3 && (gy === 2 || gy === 3)).toBe(false);
      }

      // Detour cost through difficult terrain must be strictly higher than through normal terrain
      expect(mixedDetour.totalCostFt).toBeGreaterThan(controlDetour.totalCostFt);
      // Expected additional cost reflects the doubled distance in cell (3, 1) (~5-10ft extra)
      expect(mixedDetour.totalCostFt - controlDetour.totalCostFt).toBeGreaterThanOrEqual(4.0);
    });

    it('1.3 A* chooses normal detour route over difficult terrain route when both are available', () => {
      // Wall blocking direct line from (5, 10) to (25, 10) at (15, 10)
      const centralWall: SceneObstacle = {
        id: 'wall_center',
        name: 'Muralha Central',
        obstacle_type: 'cover',
        x: 15, // gx=3
        y: 10, // gy=2
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Difficult terrain placed ONLY in the southern corridor at (15, 15) (gy=3)
      const southMud: SceneObstacle = {
        id: 'mud_south',
        name: 'Lamaçal Sul',
        obstacle_type: 'difficult_terrain',
        x: 15, // gx=3
        y: 15, // gy=3
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
        blocks_movement: false,
      };

      // Northern corridor at (15, 5) (gy=1) is completely normal terrain
      const detour = findShortestDetourPath(5, 10, 25, 10, [centralWall, southMud]);
      expect(detour.pathFound).toBe(true);

      // The optimal path must detour North through gy=1 to avoid the 2x cost at gy=3
      const intermediateWaypoints = detour.waypoints.slice(1, -1);
      expect(intermediateWaypoints.length).toBeGreaterThan(0);
      for (const [, wy] of intermediateWaypoints) {
        // Waypoints must stay North (wy <= 10, specifically around y=7.5 or y=5)
        expect(wy).toBeLessThanOrEqual(10.0);
      }

      // Detour cost should be equal to the unobstructed control detour North
      const controlDetour = findShortestDetourPath(5, 10, 25, 10, [centralWall]);
      expect(detour.totalCostFt).toBeCloseTo(controlDetour.totalCostFt, 1);
    });

    it('1.4 Multi-tile (2x2) mixed terrain detour cost accounting', () => {
      // Solid pillar at (15, 10)
      const pillar: SceneObstacle = {
        id: 'obs_pillar',
        name: 'Pilar Sólido',
        obstacle_type: 'cover',
        x: 15,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // 2x2 Difficult terrain swamp covering gx=2..3, gy=0..1 (x=10..20, y=0..10)
      const largeSwamp: SceneObstacle = {
        id: 'obs_swamp_2x2',
        name: 'Pântano 2x2',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 0,
        radius_ft: 10, // span = 2
        mechanical_effect: 'Terreno Difícil 2x2',
        blocks_movement: false,
      };

      // Detour from (5, 5) to (25, 5) directly across the 2x2 swamp, contouring above the pillar
      const detour = findShortestDetourPath(5, 5, 25, 5, [pillar, largeSwamp]);
      expect(detour.pathFound).toBe(true);

      // Distance is ~20ft straight across y=5, all within the swamp between x=10 and x=20
      // 10ft normal (x=5..10 and x=20..25) + 10ft swamp (x=10..20, 2x cost = 20ft)
      // Total expected cost = 10 + 20 = 30ft
      expect(detour.totalCostFt).toBeCloseTo(30.0, 1);
    });

    it('1.5 Fractional subgrid coordinates in mixed terrain detour', () => {
      // Solid obstacle at (15, 10)
      const obstacle: SceneObstacle = {
        id: 'stone_block',
        name: 'Bloco de Pedra',
        obstacle_type: 'cover',
        x: 15,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Mud at (15, 5)
      const mud: SceneObstacle = {
        id: 'mud_patch',
        name: 'Lama',
        obstacle_type: 'difficult_terrain',
        x: 15,
        y: 5,
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
        blocks_movement: false,
      };

      // Start and end with continuous subgrid coordinates
      const fromX = 7.3;
      const fromY = 11.2;
      const toX = 22.8;
      const toY = 11.2;

      const detour = findShortestDetourPath(fromX, fromY, toX, toY, [obstacle, mud]);
      expect(detour.pathFound).toBe(true);
      expect(Number.isFinite(detour.totalCostFt)).toBe(true);
      expect(detour.totalCostFt).toBeGreaterThan(0);

      // Verify first and last waypoints match exactly
      expect(detour.waypoints[0]).toEqual([fromX, fromY]);
      expect(detour.waypoints[detour.waypoints.length - 1]).toEqual([toX, toY]);
    });
  });

  // =========================================================================
  // 2. BUDGET BOUNDARY EXHAUSTION (JUST ENOUGH VS JUST INSUFFICIENT) & ROLLBACK
  // =========================================================================
  describe('2. Budget Boundary Exhaustion & Rollback Rejection', () => {
    it('2.1 Detour succeeds when budget is just enough (cost <= budget)', async () => {
      // Wall at (15, 10) requiring detour from (5, 10) to (25, 10)
      const wall: SceneObstacle = {
        id: 'wall_detour',
        name: 'Muralha',
        obstacle_type: 'cover',
        x: 15,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      useTacticalStore.setState({
        scene: { ...baseScene, obstacles: [wall] },
      });

      // Compute exact detour cost
      const detour = findShortestDetourPath(5, 10, 25, 10, [wall]);
      expect(detour.pathFound).toBe(true);
      const exactCost = detour.totalCostFt; // typically ~22.4ft

      // Configure budget to be just enough: exactCost + 1.5ft
      const budget = Math.round((exactCost + 1.5) * 10) / 10;
      const updatedParticipant: TurnParticipant = {
        ...heroParticipant,
        actions_budget: {
          ...heroParticipant.actions_budget,
          movement_remaining_ft: budget,
        },
      };

      useTacticalStore.setState({
        scene: { ...baseScene, participants: [updatedParticipant], obstacles: [wall] },
      });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: undefined,
      } as any);

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 25, 10);
      expect(res.success).toBe(true);

      const updatedHero = useTacticalStore.getState().scene!.participants[0];
      expect(updatedHero.position).toEqual([25, 10]);
      // Remaining budget should be exactly budget - exactCost
      expect(updatedHero.actions_budget.movement_remaining_ft).toBeCloseTo(budget - exactCost, 1);
    });

    it('2.2 Detour is rejected when budget is just insufficient (cost > budget)', async () => {
      const wall: SceneObstacle = {
        id: 'wall_detour',
        name: 'Muralha',
        obstacle_type: 'cover',
        x: 15,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      const detour = findShortestDetourPath(5, 10, 25, 10, [wall]);
      expect(detour.pathFound).toBe(true);
      const exactCost = detour.totalCostFt; // e.g. 22.4ft

      // Configure budget to be just insufficient: exactCost - 0.5ft
      const insufficientBudget = Math.round((exactCost - 0.5) * 10) / 10;
      const limitedParticipant: TurnParticipant = {
        ...heroParticipant,
        actions_budget: {
          ...heroParticipant.actions_budget,
          movement_remaining_ft: insufficientBudget,
        },
      };

      useTacticalStore.setState({
        scene: { ...baseScene, participants: [limitedParticipant], obstacles: [wall] },
      });

      const moveSpy = vi.spyOn(apiClient, 'moveParticipant');

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 25, 10);
      expect(res.success).toBe(false);
      expect(res.reason).toMatch(/deslocamento restante suficiente/i);

      // Invariants: position and budget must NOT change
      const hero = useTacticalStore.getState().scene!.participants[0];
      expect(hero.position).toEqual([5, 10]);
      expect(hero.actions_budget.movement_remaining_ft).toBe(insufficientBudget);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
      // No server call should have been attempted
      expect(moveSpy).not.toHaveBeenCalled();
    });

    it('2.3 Exact boundary condition: detour cost equals budget exactly', async () => {
      const wall: SceneObstacle = {
        id: 'wall_boundary',
        name: 'Muralha',
        obstacle_type: 'cover',
        x: 15,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      const detour = findShortestDetourPath(5, 10, 25, 10, [wall]);
      expect(detour.pathFound).toBe(true);
      const exactCost = detour.totalCostFt;

      const exactParticipant: TurnParticipant = {
        ...heroParticipant,
        actions_budget: {
          ...heroParticipant.actions_budget,
          movement_remaining_ft: exactCost,
        },
      };

      useTacticalStore.setState({
        scene: { ...baseScene, participants: [exactParticipant], obstacles: [wall] },
      });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: undefined,
      } as any);

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 25, 10);
      expect(res.success).toBe(true);

      const hero = useTacticalStore.getState().scene!.participants[0];
      expect(hero.position).toEqual([25, 10]);
      // Budget is now exactly 0.0
      expect(hero.actions_budget.movement_remaining_ft).toBe(0);

      // Next movement attempt must fail immediately due to 0 budget
      const followUp = await useTacticalStore.getState().moveToken('hero_valeros', 30, 10);
      expect(followUp.success).toBe(false);
      expect(followUp.reason).toMatch(/deslocamento restante suficiente/i);
    });

    it('2.4 Server rejection rollback after valid detour path', async () => {
      const wall: SceneObstacle = {
        id: 'wall_rollback',
        name: 'Muralha',
        obstacle_type: 'cover',
        x: 15,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      useTacticalStore.setState({
        scene: { ...baseScene, obstacles: [wall] },
      });

      // Mock server to reject the move with validation error
      vi.spyOn(apiClient, 'moveParticipant').mockRejectedValueOnce(
        new Error('Server validation error: movement out of range')
      );

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 25, 10);
      expect(res.success).toBe(false);
      expect(res.reason).toContain('Server validation error');

      // Verify complete rollback to original state
      const hero = useTacticalStore.getState().scene!.participants[0];
      expect(hero.position).toEqual([5, 10]);
      expect(hero.actions_budget.movement_remaining_ft).toBe(30);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });

    it('2.5 Rejection when destination is an enclosed room (unreachable path)', async () => {
      // 4 cardinal walls surrounding cell (3, 3) [x=15, y=15]
      const cardinalBox: SceneObstacle[] = [
        { id: 'w_north', name: 'Norte', obstacle_type: 'cover', x: 15, y: 10, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
        { id: 'w_south', name: 'Sul', obstacle_type: 'cover', x: 15, y: 20, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
        { id: 'w_west', name: 'Oeste', obstacle_type: 'cover', x: 10, y: 15, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
        { id: 'w_east', name: 'Leste', obstacle_type: 'cover', x: 20, y: 15, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
      ];

      useTacticalStore.setState({
        scene: { ...baseScene, obstacles: cardinalBox },
      });

      // Target (17.5, 17.5) is inside cell (3, 3) enclosed by the 4 walls
      const res = await useTacticalStore.getState().moveToken('hero_valeros', 17.5, 17.5);
      expect(res.success).toBe(false);
      expect(res.reason).toMatch(/Destino inacessível|caminho bloqueado/i);

      // Hero remains at original position with intact budget
      const hero = useTacticalStore.getState().scene!.participants[0];
      expect(hero.position).toEqual([5, 10]);
      expect(hero.actions_budget.movement_remaining_ft).toBe(30);
    });
  });

  // =========================================================================
  // 3. RAPID SUCCESSION OF MOVES AROUND OBSTACLES
  // =========================================================================
  describe('3. Rapid Succession of Moves Around Obstacles', () => {
    it('3.1 Sequential 4-step move weaving around staggered obstacles with budget tracking', async () => {
      // Two staggered obstacles: Obstacle 1 at (10, 10) and Obstacle 2 at (20, 20)
      const obs1: SceneObstacle = {
        id: 'obs_1',
        name: 'Pilar 1',
        obstacle_type: 'cover',
        x: 10,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };
      const obs2: SceneObstacle = {
        id: 'obs_2',
        name: 'Pilar 2',
        obstacle_type: 'cover',
        x: 20,
        y: 20,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      useTacticalStore.setState({
        scene: { ...baseScene, obstacles: [obs1, obs2] },
      });

      // Mock server moves to succeed
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        success: true,
        active_scene: undefined,
      } as any);

      // Step 1: Detour from (5, 10) around Pillar 1 to (15, 10)
      const res1 = await useTacticalStore.getState().moveToken('hero_valeros', 15, 10);
      expect(res1.success).toBe(true);
      let hero = useTacticalStore.getState().scene!.participants[0];
      expect(hero.position).toEqual([15, 10]);
      const budgetAfterStep1 = hero.actions_budget.movement_remaining_ft;
      expect(budgetAfterStep1).toBeLessThan(30);
      expect(budgetAfterStep1).toBeGreaterThan(10);

      // Step 2: Unobstructed cardinal move south from (15, 10) to (15, 20) (10ft straight)
      const res2 = await useTacticalStore.getState().moveToken('hero_valeros', 15, 20);
      expect(res2.success).toBe(true);
      hero = useTacticalStore.getState().scene!.participants[0];
      expect(hero.position).toEqual([15, 20]);
      const budgetAfterStep2 = hero.actions_budget.movement_remaining_ft;
      expect(budgetAfterStep2).toBeCloseTo(budgetAfterStep1 - 10, 1);

      // Step 3: Try ambitious detour around Pillar 2 to (30, 20) requiring ~20ft (more than remaining budget)
      const res3 = await useTacticalStore.getState().moveToken('hero_valeros', 30, 20);
      expect(res3.success).toBe(false);
      expect(res3.reason).toMatch(/deslocamento restante suficiente/i);
      hero = useTacticalStore.getState().scene!.participants[0];
      expect(hero.position).toEqual([15, 20]); // Position unchanged
      expect(hero.actions_budget.movement_remaining_ft).toBe(budgetAfterStep2);

      // Step 4: Short move of 2.5ft to (15, 22.5) within remaining budget
      const res4 = await useTacticalStore.getState().moveToken('hero_valeros', 15, 22.5);
      expect(res4.success).toBe(true);
      hero = useTacticalStore.getState().scene!.participants[0];
      expect(hero.position).toEqual([15, 22.5]);
      expect(hero.actions_budget.movement_remaining_ft).toBeCloseTo(budgetAfterStep2 - 2.5, 1);
    });

    it('3.2 Rapid move with server rejection rollback followed by successful alternative move', async () => {
      const obstacle: SceneObstacle = {
        id: 'obs_rock',
        name: 'Pedregulho',
        obstacle_type: 'cover',
        x: 10,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      useTacticalStore.setState({
        scene: { ...baseScene, obstacles: [obstacle] },
      });

      // Move 1: Short preliminary move from (5, 10) to (5, 15) (5ft) -> Succeeds
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: undefined,
      } as any);

      const res1 = await useTacticalStore.getState().moveToken('hero_valeros', 5, 15);
      expect(res1.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([5, 15]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(25);

      // Move 2: Attempt move to (25, 15), but server rejects
      vi.spyOn(apiClient, 'moveParticipant').mockRejectedValueOnce(
        new Error('Network timeout')
      );

      const res2 = await useTacticalStore.getState().moveToken('hero_valeros', 25, 15);
      expect(res2.success).toBe(false);
      // Hero must roll back to (5, 15) and 25ft budget
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([5, 15]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(25);

      // Move 3: Alternative move North to (5, 5) (10ft) -> Succeeds
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: undefined,
      } as any);

      const res3 = await useTacticalStore.getState().moveToken('hero_valeros', 5, 5);
      expect(res3.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([5, 5]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(15);
    });

    it('3.3 High-frequency orbit around an obstacle perimeter accurately accumulates costs', async () => {
      // 1x1 pillar at (15, 15) [x=15..20, y=15..20]
      const pillar: SceneObstacle = {
        id: 'center_pillar',
        name: 'Pilar Central',
        obstacle_type: 'cover',
        x: 15,
        y: 15,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Hero starts at (10, 10) with 40ft budget
      const hero: TurnParticipant = {
        ...heroParticipant,
        position: [10, 10],
        actions_budget: {
          ...heroParticipant.actions_budget,
          movement_remaining_ft: 40,
        },
      };

      useTacticalStore.setState({
        scene: { ...baseScene, participants: [hero], obstacles: [pillar] },
      });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        success: true,
        active_scene: undefined,
      } as any);

      // 4 orbital moves forming a perimeter square around the pillar:
      // (10, 10) -> (25, 10) [15ft] -> (25, 25) [15ft] -> (10, 25) [15ft]
      // Move 1: (10, 10) to (25, 10) [15ft unobstructed horizontal above the pillar]
      const m1 = await useTacticalStore.getState().moveToken('hero_valeros', 25, 10);
      expect(m1.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([25, 10]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(25);

      // Move 2: (25, 10) to (25, 25) [15ft unobstructed vertical to the right of the pillar]
      const m2 = await useTacticalStore.getState().moveToken('hero_valeros', 25, 25);
      expect(m2.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([25, 25]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(10);

      // Move 3: (25, 25) to (10, 25) [15ft requires 15ft, but only 10ft left] -> REJECTED!
      const m3 = await useTacticalStore.getState().moveToken('hero_valeros', 10, 25);
      expect(m3.success).toBe(false);
      expect(m3.reason).toMatch(/deslocamento restante suficiente/i);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([25, 25]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(10);

      // Move 4: Partial step of 10ft to (15, 25) -> EXACT BUDGET EXHAUSTION
      const m4 = await useTacticalStore.getState().moveToken('hero_valeros', 15, 25);
      expect(m4.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([15, 25]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(0);
    });

    it('3.4 Rapid alternation between normal and difficult terrain cells', async () => {
      // Striped difficult terrain at gx=2, gy=1 (x=10..15, y=5..10)
      const mudStripe: SceneObstacle = {
        id: 'mud_stripe',
        name: 'Faixa de Lama',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 5,
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
        blocks_movement: false,
      };

      const heroAtStart: TurnParticipant = {
        ...heroParticipant,
        position: [5, 7.5],
        actions_budget: {
          ...heroParticipant.actions_budget,
          movement_remaining_ft: 30,
        },
      };

      useTacticalStore.setState({
        scene: { ...baseScene, participants: [heroAtStart], obstacles: [mudStripe] },
      });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        success: true,
        active_scene: undefined,
      } as any);

      // Step 1: Move 5ft in normal terrain from (5, 7.5) to (10, 7.5) -> Cost 5ft (budget 30 -> 25ft)
      const s1 = await useTacticalStore.getState().moveToken('hero_valeros', 10, 7.5);
      expect(s1.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([10, 7.5]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(25);

      // Step 2: Move 5ft inside difficult terrain from (10, 7.5) to (15, 7.5) -> Cost 10ft (budget 25 -> 15ft)
      const s2 = await useTacticalStore.getState().moveToken('hero_valeros', 15, 7.5);
      expect(s2.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([15, 7.5]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(15);

      // Step 3: Move 5ft in normal terrain from (15, 7.5) to (20, 7.5) -> Cost 5ft (budget 15 -> 10ft)
      const s3 = await useTacticalStore.getState().moveToken('hero_valeros', 20, 7.5);
      expect(s3.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([20, 7.5]);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(10);
    });

    it('3.5 Turn advancement (endTurn) resets movement budget after exhaustion', async () => {
      // Deplete budget to 0
      useTacticalStore.setState({
        scene: {
          ...baseScene,
          participants: [
            {
              ...heroParticipant,
              actions_budget: {
                ...heroParticipant.actions_budget,
                movement_remaining_ft: 0,
              },
            },
          ],
        },
      });

      // Verify movement is blocked at 0 budget
      const moveFail = await useTacticalStore.getState().moveToken('hero_valeros', 10, 10);
      expect(moveFail.success).toBe(false);

      // Advance turn (offline/demo mode updates local participant budget)
      vi.spyOn(apiClient, 'endTurn').mockRejectedValueOnce(new Error('Offline demo'));
      await useTacticalStore.getState().endTurn();

      // In offline mode, endTurn restores 30ft budget
      const refreshedHero = useTacticalStore.getState().scene!.participants[0];
      expect(refreshedHero.actions_budget.movement_remaining_ft).toBe(30);

      // Verify movement is now permitted again
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: undefined,
      } as any);

      const moveSuccess = await useTacticalStore.getState().moveToken('hero_valeros', 10, 10);
      expect(moveSuccess.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([10, 10]);
    });
  });

  // =========================================================================
  // 4. CORNER CASES & INTEGRITY INVARIANTS
  // =========================================================================
  describe('4. Integrity Invariants & Edge Cases', () => {
    it('4.1 Rejects movement when participant is dead or at 0 HP', async () => {
      const deadParticipant: TurnParticipant = {
        ...heroParticipant,
        is_dead: true,
        current_hp: 0,
      };

      useTacticalStore.setState({
        scene: { ...baseScene, participants: [deadParticipant] },
      });

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 10, 10);
      expect(res.success).toBe(false);
      expect(res.reason).toMatch(/inconsciente ou morto/i);
    });

    it('4.2 Zero-distance movement succeeds with 0 cost deduction', async () => {
      const res = await useTacticalStore.getState().moveToken('hero_valeros', 5, 10);
      expect(res.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft).toBe(30);
    });

    it('4.3 Rejects movement when trying to move out of active turn', async () => {
      useTacticalStore.setState({
        activeTurnTokenId: 'other_token',
      });

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 10, 10);
      expect(res.success).toBe(false);
      expect(res.reason).toMatch(/Não é o turno deste participante/i);
    });

    it('4.4 Rejects movement when scene mode is descriptive', async () => {
      useTacticalStore.setState({
        sceneMode: 'descriptive',
      });

      const res = await useTacticalStore.getState().moveToken('hero_valeros', 10, 10);
      expect(res.success).toBe(false);
      expect(res.reason).toMatch(/modo descritivo/i);
    });
  });
});
