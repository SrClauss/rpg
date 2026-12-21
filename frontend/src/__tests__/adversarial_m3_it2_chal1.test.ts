/**
 * Adversarial Challenger 1 Test Suite (Milestone 3 Iteration 2)
 * Location: src/__tests__/adversarial_m3_it2_chal1.test.ts
 *
 * Empirical verification and stress testing of:
 * 1. 1x1, 2x2, 3x3 Obstacle Footprints:
 *    - Footprint span formula and boundary coverage
 *    - Hit testing via isCellInsideObstacle across full spans
 *    - Edge and corner clipping near arena grid boundaries (12x8)
 *    - calculateTacticalHalos exclusion of all footprint cells
 * 2. Overlapping Obstacles (Solid vs Difficult Terrain Precedence):
 *    - Solid defined before difficult terrain
 *    - Difficult terrain defined before solid (order-independence)
 *    - Partial overlaps: shared cells blocked, non-shared difficult cells passable
 *    - Difficult terrain stacking invariance (10ft cost, non-exponential)
 * 3. Dijkstra Pathfinding Routing Around Multi-Tile Obstacles & Cost Accounting:
 *    - Routing around 2x2 and 3x3 solid barriers
 *    - Forced traversal through multi-tile difficult terrain corridors
 *    - Fully enclosed / walled-off unreachable partitions
 * 4. Movement Rejection in useTacticalStore.moveToken:
 *    - Rejection on every cell of 1x1, 2x2, 3x3 solid obstacles
 *    - Rejection on solid cells of overlapping obstacles
 *    - Rejection on unreachable cells behind multi-tile barriers
 *    - Rejection when Dijkstra detour cost exceeds remaining movement budget
 *    - Successful move into multi-tile difficult terrain with accurate budget deduction
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useTacticalStore, calculateTacticalHalos } from '../store/useTacticalStore';
import { isCellInsideObstacle } from '../components/scenery/propsCatalog';
import { apiClient } from '../api/client';
import type { SceneObstacle, LivingScene } from '../types';

describe('Adversarial Challenger 1: Multi-Tile Footprints & Dijkstra Pathfinding Stress Suite', () => {
  let baseScene: LivingScene;

  beforeEach(() => {
    vi.restoreAllMocks();

    baseScene = {
      scene_id: 'adv_chal1_scene',
      campaign_id: 'adv_camp_1',
      title: 'Cena de Teste Adversarial Multi-Tile',
      location: 'Câmara Tática',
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
      participants: [
        {
          id: 'hero_1',
          name: 'Guerreiro Ativo',
          position: [5, 5], // gx=1, gy=1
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
        },
      ],
      obstacles: [],
    };

    useTacticalStore.setState({
      scene: baseScene,
      sceneMode: 'combat',
      activeTurnTokenId: 'hero_1',
      selectedTokenId: 'hero_1',
      hoveredToken: null,
      eventLogs: [],
      halos: null,
      pendingMove: null,
      campaignId: 'adv_camp_1',
    });
  });

  // =========================================================================
  // 1. 1x1, 2x2, 3x3 OBSTACLE FOOTPRINT RESOLUTION & SPAN GEOMETRY
  // =========================================================================
  describe('1. 1x1, 2x2, 3x3 Obstacle Footprint Verification', () => {
    it('1.1 1x1 Obstacle (radius_ft = 5) precisely covers exactly 1 cell', () => {
      const obs1x1: SceneObstacle = {
        id: 'obs_1x1',
        name: 'Pilar Pequeno',
        obstacle_type: 'cover',
        x: 15, // gx = 3
        y: 20, // gy = 4
        radius_ft: 5,
        mechanical_effect: '+2 CA',
        blocks_movement: true,
      };

      // Exactly cell (3, 4) must be inside
      expect(isCellInsideObstacle(3, 4, obs1x1)).toBe(true);

      // Neighboring cells must NOT be inside
      expect(isCellInsideObstacle(2, 4, obs1x1)).toBe(false);
      expect(isCellInsideObstacle(4, 4, obs1x1)).toBe(false);
      expect(isCellInsideObstacle(3, 3, obs1x1)).toBe(false);
      expect(isCellInsideObstacle(3, 5, obs1x1)).toBe(false);
      expect(isCellInsideObstacle(4, 5, obs1x1)).toBe(false);

      // Halos verification: only (3, 4) is blocked
      const halos = calculateTacticalHalos(5, 5, 30, 60, [obs1x1]);
      expect(halos.normalCells.has('3,4')).toBe(false);
      expect(halos.dashCells.has('3,4')).toBe(false);
      expect(halos.normalCells.has('2,4')).toBe(true);
      expect(halos.normalCells.has('3,3')).toBe(true);
    });

    it('1.2 2x2 Obstacle (radius_ft = 10) precisely covers all 4 cells and no perimeter cells', () => {
      const obs2x2: SceneObstacle = {
        id: 'obs_2x2',
        name: 'Mesa Grande',
        obstacle_type: 'cover',
        x: 15, // gx = 3
        y: 20, // gy = 4
        radius_ft: 10, // span = 2 -> cells (3,4), (4,4), (3,5), (4,5)
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      const expectedInside = [
        [3, 4],
        [4, 4],
        [3, 5],
        [4, 5],
      ];

      for (const [gx, gy] of expectedInside) {
        expect(isCellInsideObstacle(gx, gy, obs2x2)).toBe(true);
      }

      // Perimeter outside checks
      const expectedOutside = [
        [2, 4], [5, 4], // horizontal flanks
        [3, 3], [4, 3], // top flank
        [3, 6], [4, 6], // bottom flank
        [2, 3], [5, 6], // diagonal corners
      ];

      for (const [gx, gy] of expectedOutside) {
        expect(isCellInsideObstacle(gx, gy, obs2x2)).toBe(false);
      }

      // Halos: all 4 cells are excluded
      const halos = calculateTacticalHalos(5, 5, 30, 60, [obs2x2]);
      for (const [gx, gy] of expectedInside) {
        expect(halos.normalCells.has(`${gx},${gy}`)).toBe(false);
        expect(halos.dashCells.has(`${gx},${gy}`)).toBe(false);
      }
    });

    it('1.3 3x3 Obstacle (radius_ft = 15) precisely covers all 9 cells and no exterior cells', () => {
      const obs3x3: SceneObstacle = {
        id: 'obs_3x3',
        name: 'Ruína Antiga 3x3',
        obstacle_type: 'cover',
        x: 10, // gx = 2
        y: 10, // gy = 2
        radius_ft: 15, // span = 3 -> gx in [2, 3, 4], gy in [2, 3, 4]
        mechanical_effect: 'Bloqueio maciço',
        blocks_movement: true,
      };

      let countInside = 0;
      for (let gx = 0; gx < 12; gx++) {
        for (let gy = 0; gy < 8; gy++) {
          const inside = isCellInsideObstacle(gx, gy, obs3x3);
          const shouldBeInside = gx >= 2 && gx <= 4 && gy >= 2 && gy <= 4;
          expect(inside).toBe(shouldBeInside);
          if (inside) countInside++;
        }
      }
      expect(countInside).toBe(9);

      // Halos: all 9 cells are excluded
      const halos = calculateTacticalHalos(5, 5, 30, 60, [obs3x3]);
      for (let gx = 2; gx <= 4; gx++) {
        for (let gy = 2; gy <= 4; gy++) {
          expect(halos.normalCells.has(`${gx},${gy}`)).toBe(false);
          expect(halos.dashCells.has(`${gx},${gy}`)).toBe(false);
        }
      }
    });

    it('1.4 Robustness to non-grid-aligned coordinates and boundary clipping', () => {
      // Coordinate not a multiple of 5: x = 17.8, y = 23.4 (floored to gx=3, gy=4)
      const offGridObs: SceneObstacle = {
        id: 'off_grid_2x2',
        name: 'Carroça Quebrada',
        obstacle_type: 'cover',
        x: 17.8,
        y: 23.4,
        radius_ft: 10, // span = 2 -> (3,4), (4,4), (3,5), (4,5)
        mechanical_effect: '',
        blocks_movement: true,
      };

      expect(isCellInsideObstacle(3, 4, offGridObs)).toBe(true);
      expect(isCellInsideObstacle(4, 5, offGridObs)).toBe(true);
      expect(isCellInsideObstacle(2, 4, offGridObs)).toBe(false);

      // Obstacle exceeding grid edge: gx=10, gy=6 on a 12x8 grid with radius_ft=15 (span 3)
      // Covered inside arena: (10,6), (11,6), (10,7), (11,7) [4 tiles inside, 5 tiles outside]
      const edgeObs: SceneObstacle = {
        id: 'edge_3x3',
        name: 'Muralha de Fronteira',
        obstacle_type: 'cover',
        x: 50, // gx = 10
        y: 30, // gy = 6
        radius_ft: 15, // span = 3
        mechanical_effect: 'Fim do mapa',
        blocks_movement: true,
      };

      // Halos computation must not throw or crash due to out-of-bounds cells
      expect(() => calculateTacticalHalos(5, 5, 30, 60, [edgeObs])).not.toThrow();

      const halos = calculateTacticalHalos(5, 5, 30, 60, [edgeObs]);
      // Arena-contained cells are blocked
      expect(halos.normalCells.has('10,6')).toBe(false);
      expect(halos.normalCells.has('11,6')).toBe(false);
      expect(halos.normalCells.has('10,7')).toBe(false);
      expect(halos.normalCells.has('11,7')).toBe(false);

      // Arena-free neighbor (9,6) at distance 40ft is reachable in dash (dash limit 60ft)
      expect(halos.dashCells.has('9,6')).toBe(true);
      expect(halos.normalCells.has('9,6')).toBe(false);
      // Arena-free neighbor closer (4,4) at distance 15ft is reachable in normal
      expect(halos.normalCells.has('4,4')).toBe(true);
    });
  });

  // =========================================================================
  // 2. OVERLAPPING OBSTACLES: SOLID VS DIFFICULT TERRAIN PRECEDENCE
  // =========================================================================
  describe('2. Overlapping Obstacles Precedence (Solid vs Difficult Terrain)', () => {
    it('2.1 Solid takes precedence over difficult terrain when solid is defined first', () => {
      const solidFirst: SceneObstacle[] = [
        {
          id: 'solid_wall_1',
          name: 'Muralha de Pedra',
          obstacle_type: 'chokepoint',
          x: 15, // gx = 3, gy = 3
          y: 15,
          radius_ft: 10, // 2x2 solid
          mechanical_effect: 'Bloqueio',
          blocks_movement: true,
        },
        {
          id: 'swamp_mud_1',
          name: 'Pântano Espesso',
          obstacle_type: 'difficult_terrain',
          x: 15, // gx = 3, gy = 3
          y: 15,
          radius_ft: 10, // 2x2 difficult terrain
          mechanical_effect: '10ft/sq',
          blocks_movement: false,
        },
      ];

      const halos = calculateTacticalHalos(5, 5, 30, 60, solidFirst);

      // All 4 cells must be BLOCKED because of solid wall
      expect(halos.normalCells.has('3,3')).toBe(false);
      expect(halos.dashCells.has('3,3')).toBe(false);
      expect(halos.normalCells.has('4,3')).toBe(false);
      expect(halos.normalCells.has('3,4')).toBe(false);
      expect(halos.normalCells.has('4,4')).toBe(false);
    });

    it('2.2 Solid takes precedence over difficult terrain when difficult terrain is defined first (Order Invariance)', () => {
      const diffFirst: SceneObstacle[] = [
        {
          id: 'swamp_mud_2',
          name: 'Pântano Espesso',
          obstacle_type: 'difficult_terrain',
          x: 15, // gx = 3, gy = 3
          y: 15,
          radius_ft: 10, // 2x2 difficult terrain
          mechanical_effect: '10ft/sq',
          blocks_movement: false,
        },
        {
          id: 'solid_wall_2',
          name: 'Muralha de Pedra',
          obstacle_type: 'chokepoint',
          x: 15, // gx = 3, gy = 3
          y: 15,
          radius_ft: 10, // 2x2 solid
          mechanical_effect: 'Bloqueio',
          blocks_movement: true,
        },
      ];

      const halos = calculateTacticalHalos(5, 5, 30, 60, diffFirst);

      // Order must NOT downgrade solid blockage into traversable difficult terrain!
      expect(halos.normalCells.has('3,3')).toBe(false);
      expect(halos.dashCells.has('3,3')).toBe(false);
      expect(halos.normalCells.has('4,3')).toBe(false);
      expect(halos.normalCells.has('3,4')).toBe(false);
      expect(halos.normalCells.has('4,4')).toBe(false);
    });

    it('2.3 Partial overlap: Shared tile is blocked, non-shared difficult tiles remain traversable at 10ft/tile', () => {
      // Solid 2x2 at (2, 2) covering: (2,2), (3,2), (2,3), (3,3)
      const solid: SceneObstacle = {
        id: 'solid_2x2',
        name: 'Pedregulho 2x2',
        obstacle_type: 'cover',
        x: 10, // gx = 2
        y: 10, // gy = 2
        radius_ft: 10,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Difficult terrain 2x2 at (3, 3) covering: (3,3), (4,3), (3,4), (4,4)
      const diff: SceneObstacle = {
        id: 'diff_2x2',
        name: 'Arbustos 2x2',
        obstacle_type: 'difficult_terrain',
        x: 15, // gx = 3
        y: 15, // gy = 3
        radius_ft: 10,
        mechanical_effect: '10ft/sq',
        blocks_movement: false,
      };

      const halos = calculateTacticalHalos(5, 5, 30, 60, [diff, solid]);

      // Overlapping tile (3, 3): must be BLOCKED
      expect(halos.normalCells.has('3,3')).toBe(false);
      expect(halos.dashCells.has('3,3')).toBe(false);

      // Exclusive solid tiles: must be BLOCKED
      expect(halos.normalCells.has('2,2')).toBe(false);
      expect(halos.normalCells.has('3,2')).toBe(false);
      expect(halos.normalCells.has('2,3')).toBe(false);

      // Exclusive difficult terrain tiles: must be TRAVERSABLE
      expect(halos.normalCells.has('4,3')).toBe(true);
      expect(halos.normalCells.has('3,4')).toBe(true);
      expect(halos.normalCells.has('4,4')).toBe(true);

      // Verify that stepping into non-shared difficult terrain charges 10ft
      // Step from (1, 1) directly to (2, 1) [normal = 5ft] -> to (3, 1) [normal = 10ft] -> to (4, 2) [normal = 15ft] -> to (4, 3) [diff = +10ft = 25ft]
      expect(halos.distances.get('4,3')).toBe(25);
    });

    it('2.4 Overlapping difficult terrain tiles do not stack to 20ft (standard 5e rule)', () => {
      // Two overlapping difficult terrains on cell (2, 1)
      const diff1: SceneObstacle = {
        id: 'mud1',
        name: 'Lama',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 5,
        radius_ft: 5,
        mechanical_effect: '10ft/sq',
        blocks_movement: false,
      };
      const diff2: SceneObstacle = {
        id: 'mud2',
        name: 'Gelo',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 5,
        radius_ft: 5,
        mechanical_effect: '10ft/sq',
        blocks_movement: false,
      };

      const halos = calculateTacticalHalos(5, 5, 30, 60, [diff1, diff2]);
      // Step from (1, 1) to (2, 1) must cost 10ft, NOT 20ft
      expect(halos.distances.get('2,1')).toBe(10);
    });
  });

  // =========================================================================
  // 3. DIJKSTRA PATHFINDING ROUTING & COST ACCOUNTING
  // =========================================================================
  describe('3. Dijkstra Pathfinding Routing Around Multi-Tile Obstacles', () => {
    it('3.1 Accurately routes around a 3x3 solid monolith in open ground', () => {
      // Token at (1, 3) [x=5, y=15]
      // 3x3 Monolith at gx=3, gy=2 (x=15, y=10) covering rows 2..4, cols 3..5
      // Target at (7, 3) [x=35, y=15]
      const monolith3x3: SceneObstacle = {
        id: 'monolith_3x3',
        name: 'Monólito Maciço',
        obstacle_type: 'chokepoint',
        x: 15,
        y: 10,
        radius_ft: 15,
        mechanical_effect: 'Bloqueio total 3x3',
        blocks_movement: true,
      };

      const halos = calculateTacticalHalos(5, 15, 30, 60, [monolith3x3]);

      // Direct horizontal route (col 3, 4, 5 at row 3) is strictly blocked
      expect(halos.normalCells.has('3,3')).toBe(false);
      expect(halos.normalCells.has('4,3')).toBe(false);
      expect(halos.normalCells.has('5,3')).toBe(false);

      // Target (7, 3) must be reachable via detour around rows 1 or 5
      expect(halos.distances.has('7,3')).toBe(true);

      // Optimal detour path:
      // (1,3) -> (2,2) [5ft] -> (3,1) [10ft] -> (4,1) [15ft] -> (5,1) [20ft] -> (6,2) [25ft] -> (7,3) [30ft]
      const detourCost = halos.distances.get('7,3');
      expect(detourCost).toBe(30);
      expect(halos.normalCells.has('7,3')).toBe(true);
    });

    it('3.2 Accounts for forced multi-tile difficult terrain corridor costs', () => {
      // Start at (0, 2)
      // Corridor between row 1 (solid wall) and row 3 (solid wall)
      // Row 2 from col 1 to col 3 is a 3x1 difficult terrain stretch
      const obstacles: SceneObstacle[] = [
        // Solid wall on row 1 (cols 0..4)
        { id: 'w1', name: 'Wall', obstacle_type: 'cover', x: 0, y: 5, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w2', name: 'Wall', obstacle_type: 'cover', x: 5, y: 5, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w3', name: 'Wall', obstacle_type: 'cover', x: 10, y: 5, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w4', name: 'Wall', obstacle_type: 'cover', x: 15, y: 5, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w5', name: 'Wall', obstacle_type: 'cover', x: 20, y: 5, radius_ft: 5, mechanical_effect: '', blocks_movement: true },

        // Solid wall on row 3 (cols 0..4)
        { id: 'w6', name: 'Wall', obstacle_type: 'cover', x: 0, y: 15, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w7', name: 'Wall', obstacle_type: 'cover', x: 5, y: 15, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w8', name: 'Wall', obstacle_type: 'cover', x: 10, y: 15, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w9', name: 'Wall', obstacle_type: 'cover', x: 15, y: 15, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w10', name: 'Wall', obstacle_type: 'cover', x: 20, y: 15, radius_ft: 5, mechanical_effect: '', blocks_movement: true },

        // 3 consecutive difficult terrain tiles at (1,2), (2,2), (3,2)
        { id: 'mud1', name: 'Lama', obstacle_type: 'difficult_terrain', x: 5, y: 10, radius_ft: 5, mechanical_effect: '', blocks_movement: false },
        { id: 'mud2', name: 'Lama', obstacle_type: 'difficult_terrain', x: 10, y: 10, radius_ft: 5, mechanical_effect: '', blocks_movement: false },
        { id: 'mud3', name: 'Lama', obstacle_type: 'difficult_terrain', x: 15, y: 10, radius_ft: 5, mechanical_effect: '', blocks_movement: false },
      ];

      const halos = calculateTacticalHalos(0, 10, 30, 60, obstacles);

      // (0,2) -> (1,2) [mud: 10ft]
      expect(halos.distances.get('1,2')).toBe(10);
      // (1,2) -> (2,2) [mud: +10 = 20ft]
      expect(halos.distances.get('2,2')).toBe(20);
      // (2,2) -> (3,2) [mud: +10 = 30ft]
      expect(halos.distances.get('3,2')).toBe(30);
      // (3,2) -> (4,2) [normal: +5 = 35ft]
      expect(halos.distances.get('4,2')).toBe(35);

      // Normal budget is 30ft: (3,2) is reachable under normal, but (4,2) strictly requires DASH!
      expect(halos.normalCells.has('3,2')).toBe(true);
      expect(halos.normalCells.has('4,2')).toBe(false);
      expect(halos.dashCells.has('4,2')).toBe(true);
    });

    it('3.3 Fully partitioned arena makes separated region completely unreachable', () => {
      // Barrier of multi-tile solid obstacles dividing col 5 across all rows 0..7
      const partition: SceneObstacle[] = [
        { id: 'p1', name: 'Muro A', obstacle_type: 'chokepoint', x: 25, y: 0, radius_ft: 10, mechanical_effect: '', blocks_movement: true }, // rows 0..1, cols 5..6
        { id: 'p2', name: 'Muro B', obstacle_type: 'chokepoint', x: 25, y: 10, radius_ft: 10, mechanical_effect: '', blocks_movement: true }, // rows 2..3, cols 5..6
        { id: 'p3', name: 'Muro C', obstacle_type: 'chokepoint', x: 25, y: 20, radius_ft: 10, mechanical_effect: '', blocks_movement: true }, // rows 4..5, cols 5..6
        { id: 'p4', name: 'Muro D', obstacle_type: 'chokepoint', x: 25, y: 30, radius_ft: 10, mechanical_effect: '', blocks_movement: true }, // rows 6..7, cols 5..6
      ];

      const halos = calculateTacticalHalos(5, 5, 30, 60, partition);

      // Right side of partition (col 7..11) must have NO reachable cells whatsoever
      for (let gy = 0; gy < 8; gy++) {
        for (let gx = 7; gx < 12; gx++) {
          const key = `${gx},${gy}`;
          expect(halos.distances.has(key)).toBe(false);
          expect(halos.normalCells.has(key)).toBe(false);
          expect(halos.dashCells.has(key)).toBe(false);
        }
      }
    });
  });

  // =========================================================================
  // 4. MOVEMENT REJECTION IN STORE.MOVETOKEN
  // =========================================================================
  describe('4. Store Movement Rejection (moveToken)', () => {
    it('4.1 Rejects moving into ANY of the 9 cells of a 3x3 solid obstacle', async () => {
      const monolith3x3: SceneObstacle = {
        id: 'ruin_3x3',
        name: 'Ruína Imperial',
        obstacle_type: 'cover',
        x: 15, // gx = 3
        y: 10, // gy = 2
        radius_ft: 15, // span = 3: cols 3..5, rows 2..4
        mechanical_effect: 'Bloqueio total',
        blocks_movement: true,
      };

      const sceneWithObstacle: LivingScene = {
        ...baseScene,
        obstacles: [monolith3x3],
      };
      useTacticalStore.setState({ scene: sceneWithObstacle });

      // Test all 9 cells: each must return success: false and reason: 'Célula intransponível.'
      for (let gx = 3; gx <= 5; gx++) {
        for (let gy = 2; gy <= 4; gy++) {
          const feetX = gx * 5;
          const feetY = gy * 5;
          const result = await useTacticalStore.getState().moveToken('hero_1', feetX, feetY);
          expect(result.success).toBe(false);
          expect(result.reason).toBe('Célula intransponível.');
        }
      }
    });

    it('4.2 Rejects moving into overlapping solid cell even if difficult terrain is also present', async () => {
      const overlapping: SceneObstacle[] = [
        {
          id: 'swamp_overlay',
          name: 'Pântano Espesso',
          obstacle_type: 'difficult_terrain',
          x: 10,
          y: 10,
          radius_ft: 10,
          mechanical_effect: '10ft/sq',
          blocks_movement: false,
        },
        {
          id: 'boulder_overlay',
          name: 'Pedregulho 2x2',
          obstacle_type: 'cover',
          x: 10,
          y: 10,
          radius_ft: 10,
          mechanical_effect: 'Bloqueio',
          blocks_movement: true,
        },
      ];

      useTacticalStore.setState({
        scene: { ...baseScene, obstacles: overlapping },
      });

      // Target cell (2, 2) [x=10, y=10] has both swamp and boulder
      const result = await useTacticalStore.getState().moveToken('hero_1', 10, 10);
      expect(result.success).toBe(false);
      expect(result.reason).toBe('Célula intransponível.');

      // Target secondary cell (3, 3) [x=15, y=15]
      const resultSec = await useTacticalStore.getState().moveToken('hero_1', 15, 15);
      expect(resultSec.success).toBe(false);
      expect(resultSec.reason).toBe('Célula intransponível.');
    });

    it('4.3 Rejects moving to a cell rendered unreachable by a multi-tile barrier', async () => {
      const partition: SceneObstacle[] = [
        { id: 'p1', name: 'Muro A', obstacle_type: 'chokepoint', x: 25, y: 0, radius_ft: 10, mechanical_effect: '', blocks_movement: true },
        { id: 'p2', name: 'Muro B', obstacle_type: 'chokepoint', x: 25, y: 10, radius_ft: 10, mechanical_effect: '', blocks_movement: true },
        { id: 'p3', name: 'Muro C', obstacle_type: 'chokepoint', x: 25, y: 20, radius_ft: 10, mechanical_effect: '', blocks_movement: true },
        { id: 'p4', name: 'Muro D', obstacle_type: 'chokepoint', x: 25, y: 30, radius_ft: 10, mechanical_effect: '', blocks_movement: true },
      ];

      useTacticalStore.setState({
        scene: { ...baseScene, obstacles: partition },
      });

      // Attempt to move to col 8 (x=40, y=15) across the impassable wall
      const result = await useTacticalStore.getState().moveToken('hero_1', 40, 15);
      expect(result.success).toBe(false);
      expect(result.reason).toBe('Destino inacessível: caminho bloqueado por obstáculos.');
    });

    it('4.4 Rejects move when Dijkstra detour around multi-tile obstacle exceeds movement budget', async () => {
      // 3x3 Monolith blocking direct path
      const monolith3x3: SceneObstacle = {
        id: 'monolith_3x3',
        name: 'Monólito Maciço',
        obstacle_type: 'chokepoint',
        x: 15,
        y: 10,
        radius_ft: 15,
        mechanical_effect: '',
        blocks_movement: true,
      };

      // Set remaining movement budget to 20ft (detour around 3x3 takes 30ft)
      const limitedParticipant = {
        ...baseScene.participants[0],
        actions_budget: {
          ...baseScene.participants[0].actions_budget,
          movement_remaining_ft: 20,
        },
      };

      useTacticalStore.setState({
        scene: { ...baseScene, participants: [limitedParticipant], obstacles: [monolith3x3] },
      });

      // Target at (7, 3) [x=35, y=15] costs 30ft to route around monolith
      const result = await useTacticalStore.getState().moveToken('hero_1', 35, 15);
      expect(result.success).toBe(false);
      expect(result.reason).toBe('Sem deslocamento restante suficiente.');
    });

    it('4.5 Allows moving into secondary cell of multi-tile difficult terrain and accurately deducts budget', async () => {
      const diff2x2: SceneObstacle = {
        id: 'swamp_2x2',
        name: 'Pântano 2x2',
        obstacle_type: 'difficult_terrain',
        x: 10, // gx = 2
        y: 5,  // gy = 1
        radius_ft: 10, // cells (2,1), (3,1), (2,2), (3,2)
        mechanical_effect: '10ft/sq',
        blocks_movement: false,
      };

      useTacticalStore.setState({
        scene: { ...baseScene, obstacles: [diff2x2] },
      });

      // Mock apiClient.moveParticipant to return success
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: undefined,
      } as any);

      // Hero at (1, 1) [x=5, y=5] with 30ft budget
      // Move to secondary cell of difficult terrain: (3, 1) [x=15, y=5]
      // Dijkstra chooses optimal route bypassing (2,1) through open row 0:
      // (1,1) -> (2,0) [clear: 5ft] -> (3,1) [diff: +10ft] = 15ft optimal Dijkstra cost!
      const result = await useTacticalStore.getState().moveToken('hero_1', 15, 5);
      expect(result.success).toBe(true);

      const state = useTacticalStore.getState();
      const updatedHero = state.scene!.participants.find((p) => p.id === 'hero_1')!;
      expect(updatedHero.position).toEqual([15, 5]);
      // Budget: 30 - 15 = 15ft remaining!
      expect(updatedHero.actions_budget.movement_remaining_ft).toBe(15);
    });

    it('4.6 Deducts full doubled cost (20ft) when walls force token through all difficult cells', async () => {
      const diff2x2: SceneObstacle = {
        id: 'swamp_2x2',
        name: 'Pântano 2x2',
        obstacle_type: 'difficult_terrain',
        x: 10, // gx = 2
        y: 5,  // gy = 1
        radius_ft: 10, // cells (2,1), (3,1), (2,2), (3,2)
        mechanical_effect: '10ft/sq',
        blocks_movement: false,
      };

      // Block row 0 and row 2 with walls, forcing straight traversal through (2,1) and (3,1)
      const forcedWalls: SceneObstacle[] = [
        diff2x2,
        { id: 'w_top1', name: 'Wall', obstacle_type: 'cover', x: 5, y: 0, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w_top2', name: 'Wall', obstacle_type: 'cover', x: 10, y: 0, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w_top3', name: 'Wall', obstacle_type: 'cover', x: 15, y: 0, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w_bot1', name: 'Wall', obstacle_type: 'cover', x: 5, y: 10, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w_bot2', name: 'Wall', obstacle_type: 'cover', x: 10, y: 10, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w_bot3', name: 'Wall', obstacle_type: 'cover', x: 15, y: 10, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
      ];

      useTacticalStore.setState({
        scene: { ...baseScene, obstacles: forcedWalls },
      });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: undefined,
      } as any);

      // Hero at (1, 1) [x=5, y=5] with 30ft budget
      // Forced path: (1,1) -> (2,1) [diff: 10ft] -> (3,1) [diff: 10ft] = 20ft total cost!
      const result = await useTacticalStore.getState().moveToken('hero_1', 15, 5);
      expect(result.success).toBe(true);

      const state = useTacticalStore.getState();
      const updatedHero = state.scene!.participants.find((p) => p.id === 'hero_1')!;
      expect(updatedHero.position).toEqual([15, 5]);
      // Budget: 30 - 20 = 10ft remaining!
      expect(updatedHero.actions_budget.movement_remaining_ft).toBe(10);
    });
  });
});
