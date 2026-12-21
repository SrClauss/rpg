/**
 * Challenger M3.1 Empirical Stress Test Suite
 * Location: frontend/src/__tests__/chal1_m3_contouring_stress.test.ts
 *
 * Adversarial verification of Milestone 3 (Contouring Detour Pathfinding):
 * 1. Multi-tile solid obstacles (L-shaped, diagonal walls, circular boulders).
 * 2. Corner-cutting avoidance & diagonal touching obstacle loophole analysis.
 * 3. Fractional / continuous coordinates (subgrid start/end, segment clearance).
 * 4. Waypoint pruning & raycast smoothing (minimal inflection points, line-of-sight validation).
 * 5. Budget exhaustion & error handling (in-wall dest, enclosed dest, budget exceeded, combat/descriptive modes).
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  findShortestDetourPath,
  isLineOfSightClear,
  type TacticalObstacle,
} from '../canvas/utils/pathfinding';
import { isCellInsideObstacle } from '../components/scenery/propsCatalog';
import { useTacticalStore } from '../store/useTacticalStore';
import type { LivingScene } from '../types';

describe('Challenger M3.1: Contouring Detour Pathfinding Empirical Stress Test', () => {
  // Helper to sample line segments at high density and verify no sample penetrates solid obstacle
  function assertPathClearOfObstacles(
    waypoints: [number, number][],
    obstacles: TacticalObstacle[]
  ) {
    expect(waypoints.length).toBeGreaterThanOrEqual(2);
    for (let w = 0; w < waypoints.length - 1; w++) {
      const [x1, y1] = waypoints[w];
      const [x2, y2] = waypoints[w + 1];
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const samples = Math.max(20, Math.ceil(dist * 5)); // 5 samples per foot (every 2.4 inches)
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const sx = x1 + t * (x2 - x1);
        const sy = y1 + t * (y2 - y1);
        const gx = sx / 5;
        const gy = sy / 5;
        for (const obs of obstacles) {
          if (obs.blocks_movement) {
            const inside = isCellInsideObstacle(gx, gy, obs);
            if (inside) {
              throw new Error(
                `Path collision detected at (${sx.toFixed(2)}, ${sy.toFixed(2)}) (grid cell [${gx.toFixed(2)}, ${gy.toFixed(2)}]) inside obstacle "${obs.name}" [x=${obs.x}, y=${obs.y}, radius=${obs.radius_ft}]`
              );
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // Section 1: Complex Multi-Tile Obstacles & Corner-Cutting Analysis
  // =========================================================================
  describe('1. Complex Obstacles & Corner-Cutting Analysis', () => {
    it('1.1 strictly contours around an L-shaped corner wall without cutting through the inside corner', () => {
      // L-shaped wall in cells (2,2), (2,3), (3,2)
      // Footprint: [10..15, 10..20] and [15..20, 10..15]
      const lWall: TacticalObstacle[] = [
        { id: 'l1', name: 'L-Corner', obstacle_type: 'cover', x: 10, y: 10, radius_ft: 5, mechanical_effect: 'Wall', blocks_movement: true },
        { id: 'l2', name: 'L-Stem', obstacle_type: 'cover', x: 10, y: 15, radius_ft: 5, mechanical_effect: 'Wall', blocks_movement: true },
        { id: 'l3', name: 'L-Arm', obstacle_type: 'cover', x: 15, y: 10, radius_ft: 5, mechanical_effect: 'Wall', blocks_movement: true },
      ];

      // Route from (7.5, 7.5) [outside corner] to (17.5, 17.5) [inside the crook of the L]
      const res = findShortestDetourPath(7.5, 7.5, 17.5, 17.5, lWall);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(2);
      expect(res.totalCostFt).toBeGreaterThan(Math.hypot(10, 10));

      // Assert that every step along the continuous polyline stays completely outside the L-wall
      expect(() => assertPathClearOfObstacles(res.waypoints, lWall)).not.toThrow();
    });

    it('1.2 empirical investigation: touching diagonal obstacles allow diagonal corner-cutting due to raycast gap', () => {
      // Two wall blocks touching at vertex (10, 10):
      // Block A at gx=1, gy=2 (5..10, 10..15)
      // Block B at gx=2, gy=1 (10..15, 5..10)
      const diagonalTouchWalls: TacticalObstacle[] = [
        { id: 'w_diag_1', name: 'Diag Wall 1', obstacle_type: 'cover', x: 5, y: 10, radius_ft: 5, mechanical_effect: 'Wall', blocks_movement: true },
        { id: 'w_diag_2', name: 'Diag Wall 2', obstacle_type: 'cover', x: 10, y: 5, radius_ft: 5, mechanical_effect: 'Wall', blocks_movement: true },
      ];

      // Move from (7.5, 7.5) in cell (1, 1) to (12.5, 12.5) in cell (2, 2)
      // The line from (7.5, 7.5) to (12.5, 12.5) crosses right through vertex (10, 10) between touching walls.
      const losClear = isLineOfSightClear(7.5, 7.5, 12.5, 12.5, diagonalTouchWalls);
      const res = findShortestDetourPath(7.5, 7.5, 12.5, 12.5, diagonalTouchWalls);

      // Empirical Verification:
      // isLineOfSightClear returns false because ray crosses diagonally across touching solid obstacle corners.
      // Consequently, findShortestDetourPath routes around the diagonal walls instead of taking a 2-waypoint direct shortcut.
      expect(losClear).toBe(false);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(2);
      expect(res.totalCostFt).toBeGreaterThan(7.1);
    });

    it('1.3 blocks crossing a diagonal wall chain when path intersects tile interiors', () => {
      // 5-tile diagonal wall: (1,1), (2,2), (3,3), (4,4), (5,5) touching corner-to-corner
      const diagonalChain: TacticalObstacle[] = [];
      for (let i = 1; i <= 5; i++) {
        diagonalChain.push({
          id: `diag_chain_${i}`,
          name: `Diag Chain ${i}`,
          obstacle_type: 'cover',
          x: i * 5,
          y: i * 5,
          radius_ft: 5,
          mechanical_effect: 'Wall',
          blocks_movement: true,
        });
      }

      // Try to cross horizontally from Northwest (5, 15) to Southeast (25, 15)
      // Straight line intersects cell (3, 3) at [15..20, 15..20]
      const res = findShortestDetourPath(5, 15, 25, 15, diagonalChain);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBeGreaterThan(20.0);
      expect(() => assertPathClearOfObstacles(res.waypoints, diagonalChain)).not.toThrow();
    });

    it('1.4 contours around a large 3x3 circular boulder without cutting into any of its cells', () => {
      // 3x3 obstacle (radius_ft = 15): gx 3..5, gy 2..4 (15..30ft x, 10..25ft y)
      const largeBoulder: TacticalObstacle = {
        id: 'boulder_3x3',
        name: 'Monólito Gigante',
        obstacle_type: 'cover',
        x: 15,
        y: 10,
        radius_ft: 15,
        mechanical_effect: 'Rochedo',
        blocks_movement: true,
      };

      // Path from (10, 17.5) to (35, 17.5) directly obstructed by the boulder
      const res = findShortestDetourPath(10, 17.5, 35, 17.5, [largeBoulder]);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBeGreaterThan(25.0);
      expect(() => assertPathClearOfObstacles(res.waypoints, [largeBoulder])).not.toThrow();
    });
  });

  // =========================================================================
  // Section 2: Fractional / Continuous Coordinates & Waypoint Pruning
  // =========================================================================
  describe('2. Fractional Coordinates & Waypoint Pruning', () => {
    it('2.1 routes accurately from fractional start (12.3, 17.8) to fractional dest (32.1, 14.6)', () => {
      // Tree prop at (20, 10) radius 10 (spans 20..30ft x, 10..20ft y)
      const tree: TacticalObstacle = {
        id: 'ancient_oak',
        name: 'Carvalho Antigo',
        obstacle_type: 'cover',
        x: 20,
        y: 10,
        radius_ft: 10,
        mechanical_effect: 'Árvore Sólida',
        blocks_movement: true,
      };

      const start: [number, number] = [12.3, 17.8];
      const dest: [number, number] = [32.1, 14.6];

      const res = findShortestDetourPath(start[0], start[1], dest[0], dest[1], [tree]);
      expect(res.pathFound).toBe(true);

      // Start and end must exactly match input continuous precision
      expect(res.waypoints[0]).toEqual(start);
      expect(res.waypoints[res.waypoints.length - 1]).toEqual(dest);

      // Cost must exceed straight line Euclidean distance
      const euclideanDist = Math.hypot(dest[0] - start[0], dest[1] - start[1]);
      expect(res.totalCostFt).toBeGreaterThan(euclideanDist);

      // Path must not penetrate tree obstacle
      expect(() => assertPathClearOfObstacles(res.waypoints, [tree])).not.toThrow();
    });

    it('2.2 performs waypoint pruning / line-of-sight shortcutting efficiently', () => {
      // Pillar at (15, 15) radius 5
      const pillar: TacticalObstacle = {
        id: 'pillar_mid',
        name: 'Pilar',
        obstacle_type: 'cover',
        x: 15,
        y: 15,
        radius_ft: 5,
        mechanical_effect: 'Pilar',
        blocks_movement: true,
      };

      // Route from (5, 17.5) to (25, 17.5)
      const res = findShortestDetourPath(5, 17.5, 25, 17.5, [pillar]);
      expect(res.pathFound).toBe(true);

      // String-pulling should produce a concise path (start, contour inflection points, destination)
      // rather than an unpruned grid zigzag of 8+ nodes.
      expect(res.waypoints.length).toBeLessThanOrEqual(5);

      // Every segment between consecutive waypoints must have clear line-of-sight
      for (let i = 0; i < res.waypoints.length - 1; i++) {
        const [x1, y1] = res.waypoints[i];
        const [x2, y2] = res.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, [pillar])).toBe(true);
      }
    });

    it('2.3 calculates correct detour cost when routing around obstacle and through difficult terrain', () => {
      // Wall at (15, 10) radius 5
      const wall: TacticalObstacle = {
        id: 'wall_mid',
        name: 'Muro',
        obstacle_type: 'cover',
        x: 15,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Muro',
        blocks_movement: true,
      };

      // Difficult terrain swamp south of the wall at (15, 15) radius 5
      const swamp: TacticalObstacle = {
        id: 'swamp_south',
        name: 'Pântano',
        obstacle_type: 'difficult_terrain',
        x: 15,
        y: 15,
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
        blocks_movement: false,
      };

      const res = findShortestDetourPath(10, 12.5, 25, 12.5, [wall, swamp]);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBeGreaterThan(15.0);
    });
  });

  // =========================================================================
  // Section 3: Budget Exhaustion & Error Conditions
  // =========================================================================
  describe('3. Budget Exhaustion & Error Conditions', () => {
    it('3.1 rejects path when destination is inside a solid obstacle', () => {
      const wall: TacticalObstacle = {
        id: 'solid_block',
        name: 'Bloco de Pedra',
        obstacle_type: 'cover',
        x: 20,
        y: 20,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Destination (22.5, 22.5) is inside wall (20..25 x, 20..25 y)
      const res = findShortestDetourPath(10, 10, 22.5, 22.5, [wall]);
      expect(res.pathFound).toBe(false);
      expect(res.waypoints).toEqual([]);
      expect(res.totalCostFt).toBe(Infinity);
    });

    it('3.2 rejects path when destination is completely enclosed by an 8-wall ring (unreachable)', () => {
      // 8 surrounding walls enclosing cell (3, 3) [15..20, 15..20]
      const ringWalls: TacticalObstacle[] = [];
      const DIRS = [
        [-1, -1], [0, -1], [1, -1],
        [-1, 0],           [1, 0],
        [-1, 1],  [0, 1],  [1, 1],
      ];
      for (let i = 0; i < DIRS.length; i++) {
        const [dx, dy] = DIRS[i];
        ringWalls.push({
          id: `f_ring_${i}`,
          name: `Wall ${i}`,
          obstacle_type: 'cover',
          x: (3 + dx) * 5,
          y: (3 + dy) * 5,
          radius_ft: 5,
          mechanical_effect: 'Muro',
          blocks_movement: true,
        });
      }

      // Destination is inside the enclosed room at (17.5, 17.5)
      const res = findShortestDetourPath(5, 5, 17.5, 17.5, ringWalls);
      expect(res.pathFound).toBe(false);
      expect(res.waypoints).toEqual([]);
      expect(res.totalCostFt).toBe(Infinity);
    });

    it('3.3 empirical observation: 4 cardinal walls touching at corners leak line-of-sight diagonally', () => {
      // 4 orthogonal walls surrounding cell (3, 3) without diagonal corner blocks
      const cardinalBox: TacticalObstacle[] = [
        { id: 'c_n', name: 'North', obstacle_type: 'cover', x: 15, y: 10, radius_ft: 5, mechanical_effect: 'Muro', blocks_movement: true },
        { id: 'c_s', name: 'South', obstacle_type: 'cover', x: 15, y: 20, radius_ft: 5, mechanical_effect: 'Muro', blocks_movement: true },
        { id: 'c_w', name: 'West', obstacle_type: 'cover', x: 10, y: 15, radius_ft: 5, mechanical_effect: 'Muro', blocks_movement: true },
        { id: 'c_e', name: 'East', obstacle_type: 'cover', x: 20, y: 15, radius_ft: 5, mechanical_effect: 'Muro', blocks_movement: true },
      ];

      // A ray from (5, 5) to (17.5, 17.5) crosses diagonally at (15, 15) between North and West walls
      const los = isLineOfSightClear(5, 5, 17.5, 17.5, cardinalBox);
      const res = findShortestDetourPath(5, 5, 17.5, 17.5, cardinalBox);

      // Demonstrates remediation: ray cannot penetrate diagonal seam and path is rejected
      expect(los).toBe(false);
      expect(res.pathFound).toBe(false);
      expect(res.waypoints).toEqual([]);
      expect(res.totalCostFt).toBe(Infinity);
    });

    it('3.4 rejects path when destination is out of grid bounds', () => {
      const res1 = findShortestDetourPath(10, 10, -5, 10, []);
      expect(res1.pathFound).toBe(false);

      const res2 = findShortestDetourPath(10, 10, 10, 999, []);
      expect(res2.pathFound).toBe(false);
    });
  });

  // =========================================================================
  // Section 4: Tactical Store Integration & Movement Validation
  // =========================================================================
  describe('4. Tactical Store Integration & Movement Budget Stress', () => {
    const createTestScene = (overrides?: Partial<LivingScene>): LivingScene => ({
      scene_id: 'scene_stress',
      campaign_id: 'campaign_stress',
      title: 'Stress Test Arena',
      location: 'Arena',
      chapter: 1,
      is_active: true,
      in_combat: true,
      round_number: 1,
      current_participant_index: 0,
      objectives: [],
      turn_history: [],
      resolution: null,
      summary: null,
      participants: [
        {
          id: 'hero_active',
          name: 'Guerreiro Ativo',
          is_player: true,
          is_hostile: false,
          initiative: 20,
          current_hp: 45,
          max_hp: 45,
          armor_class: 18,
          is_dead: false,
          position: [10, 15],
          actions_budget: {
            movement_remaining_ft: 30,
            action_used: false,
            bonus_action_used: false,
            reaction_used: false,
          },
        },
        {
          id: 'hero_inactive',
          name: 'Mago Aliado',
          is_player: true,
          is_hostile: false,
          initiative: 10,
          current_hp: 25,
          max_hp: 25,
          armor_class: 12,
          is_dead: false,
          position: [25, 25],
          actions_budget: {
            movement_remaining_ft: 30,
            action_used: false,
            bonus_action_used: false,
            reaction_used: false,
          },
        },
      ],
      obstacles: [
        {
          id: 'wall_blocking',
          name: 'Paredão',
          obstacle_type: 'cover',
          x: 15,
          y: 10,
          radius_ft: 5,
          mechanical_effect: '+5 CA',
          blocks_movement: true,
          blocks_sight: true,
        },
      ],
      ...overrides,
    });

    beforeEach(() => {
      useTacticalStore.setState({
        scene: createTestScene(),
        sceneMode: 'combat',
        activeTurnTokenId: 'hero_active',
        selectedTokenId: 'hero_active',
        eventLogs: [],
        halos: null,
      });
    });

    it('4.1 rejects move when detour cost exceeds remaining movement budget', async () => {
      const store = useTacticalStore.getState();
      // Set remaining budget to only 10ft
      useTacticalStore.setState({
        scene: {
          ...store.scene!,
          participants: store.scene!.participants.map((p) =>
            p.id === 'hero_active'
              ? { ...p, actions_budget: { ...p.actions_budget, movement_remaining_ft: 10 } }
              : p
          ),
        },
      });

      // Move from (10, 15) to (25, 10) requiring detour around wall at (15, 10).
      // Straight line is ~15.8ft, detour is > 18ft. Budget is only 10ft.
      const result = await useTacticalStore.getState().moveToken('hero_active', 25, 10);

      expect(result.success).toBe(false);
      expect(result.reason).toContain('Sem deslocamento restante suficiente');

      // Verify token position did NOT change
      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_active')!;
      expect(p.position).toEqual([10, 15]);
      expect(p.actions_budget.movement_remaining_ft).toBe(10);
    });

    it('4.2 deducts exact detour cost from movement budget when move is within budget', async () => {
      // Hero at (10, 12.5), Wall at (15, 10), Destination at (20, 12.5)
      // Moving from (10, 12.5) to (20, 12.5) across the wall at (15, 10..15)
      const res = await useTacticalStore.getState().moveToken('hero_active', 20, 12.5);

      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_active')!;
      expect(p.position).toEqual([20, 12.5]);
      // Budget must have been deducted by more than straight Euclidean distance (10ft)
      expect(p.actions_budget.movement_remaining_ft).toBeLessThan(20);
      expect(p.actions_budget.movement_remaining_ft).toBeGreaterThan(0);
    });

    it('4.3 rejects moveToken when destination is inside solid obstacle', async () => {
      // Wall is at x: 15, y: 10 (spans 15..20, 10..15)
      const res = await useTacticalStore.getState().moveToken('hero_active', 17.5, 12.5);

      expect(res.success).toBe(false);
      expect(res.reason).toBe('Célula intransponível.');
    });

    it('4.4 rejects moveToken when token is not active turn participant in combat mode', async () => {
      const res = await useTacticalStore.getState().moveToken('hero_inactive', 25, 20);

      expect(res.success).toBe(false);
      expect(res.reason).toBe('Não é o turno deste participante.');
    });

    it('4.5 rejects moveToken when sceneMode is descriptive', async () => {
      useTacticalStore.setState({ sceneMode: 'descriptive' });
      const res = await useTacticalStore.getState().moveToken('hero_active', 10, 10);

      expect(res.success).toBe(false);
      expect(res.reason).toBe('Tokens bloqueados no modo descritivo.');
    });

    it('4.6 rejects moveToken when participant is dead', async () => {
      const store = useTacticalStore.getState();
      useTacticalStore.setState({
        scene: {
          ...store.scene!,
          participants: store.scene!.participants.map((p) =>
            p.id === 'hero_active' ? { ...p, is_dead: true, current_hp: 0 } : p
          ),
        },
      });

      const res = await useTacticalStore.getState().moveToken('hero_active', 10, 10);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Participante está inconsciente ou morto.');
    });
  });
});
