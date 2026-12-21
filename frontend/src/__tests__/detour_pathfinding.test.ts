/**
 * Unit Test Suite for Milestone 3 Contouring Detour Pathfinding
 * Location: src/__tests__/detour_pathfinding.test.ts
 */

import { describe, it, expect } from 'vitest';
import {
  findShortestDetourPath,
  isLineOfSightClear,
  findDijkstraHalos,
  reconstructPath,
  isPointInsideSolidObstacle,
  type TacticalObstacle,
} from '../canvas/utils/pathfinding';

describe('Milestone 3 (R3): A* Detour Pathfinding & Contouring Movement', () => {
  // =========================================================================
  // 1. Unobstructed Direct Paths (Euclidean Fidelity)
  // =========================================================================
  describe('1. Unobstructed Direct Movement', () => {
    it('1.1 straight horizontal move returns direct 2-waypoint path with exact distance', () => {
      const res = findShortestDetourPath(10, 20, 25, 20, []);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBe(15.0);
      expect(res.waypoints).toEqual([
        [10, 20],
        [25, 20],
      ]);
    });

    it('1.2 straight vertical move returns direct 2-waypoint path with exact distance', () => {
      const res = findShortestDetourPath(10, 10, 10, 30, []);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBe(20.0);
      expect(res.waypoints).toEqual([
        [10, 10],
        [10, 30],
      ]);
    });

    it('1.3 3-4-5 right triangle diagonal move calculates exact 5.0ft hypotenuse', () => {
      const res = findShortestDetourPath(0, 0, 3, 4, []);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBe(5.0);
      expect(res.waypoints).toEqual([
        [0, 0],
        [3, 4],
      ]);
    });

    it('1.4 zero-distance move (from === to) returns single waypoint and 0 cost', () => {
      const res = findShortestDetourPath(17.5, 22.5, 17.5, 22.5, []);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBe(0);
      expect(res.waypoints).toEqual([[17.5, 22.5]]);
    });

    it('1.5 straight path through difficult terrain doubles segment cost', () => {
      const mud: TacticalObstacle = {
        id: 'mud_1',
        name: 'Lamaçal',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 10,
        radius_ft: 10, // covers 10ft..20ft
        mechanical_effect: 'Terreno Difícil',
      };
      // Move 5ft inside mud: (10, 12) to (15, 12)
      const res = findShortestDetourPath(10, 12, 15, 12, [mud]);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBe(10.0); // 5ft * 2 = 10ft
    });
  });

  // =========================================================================
  // 2. Obstacle Contouring & Detour Routing
  // =========================================================================
  describe('2. Obstacle Contouring & Detour Routing', () => {
    it('2.1 routes around a single 1x1 solid wall blocking direct path', () => {
      // Wall placed at cell (2, 2) [10ft..15ft x, 10ft..15ft y]
      const wall: TacticalObstacle = {
        id: 'stone_wall',
        name: 'Muralha de Pedra',
        obstacle_type: 'cover',
        x: 10,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Moving from (5, 12.5) to (20, 12.5) across the wall
      const res = findShortestDetourPath(5, 12.5, 20, 12.5, [wall]);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThanOrEqual(3);
      // Detour cost must be greater than straight-line 15ft
      expect(res.totalCostFt).toBeGreaterThan(15.0);
      // Ensure no waypoint penetrates inside the wall [10..15] x [10..15]
      for (const [wx, wy] of res.waypoints) {
        const inWall = wx > 10 && wx < 15 && wy > 10 && wy < 15;
        expect(inWall).toBe(false);
      }
    });

    it('2.2 routes around multi-tile 2x2 solid pillar', () => {
      const bigPillar: TacticalObstacle = {
        id: 'pillar_2x2',
        name: 'Pilar Gigante',
        obstacle_type: 'cover',
        x: 15,
        y: 15,
        radius_ft: 10, // 2x2 cells: gx 3..4, gy 3..4 (15ft..25ft)
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Moving from (10, 20) to (30, 20)
      const res = findShortestDetourPath(10, 20, 30, 20, [bigPillar]);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBeGreaterThan(20.0);
      // Ensure no waypoint is inside the pillar footprint
      for (const [wx, wy] of res.waypoints) {
        const inPillar = wx > 15 && wx < 25 && wy > 15 && wy < 25;
        expect(inPillar).toBe(false);
      }
    });

    it('2.3 navigates around a long vertical wall divider', () => {
      // Wall spanning gy=0..4 along gx=3 (x=15..20, y=0..25)
      const wallDivider: TacticalObstacle[] = [];
      for (let gy = 0; gy < 5; gy++) {
        wallDivider.push({
          id: `wall_${gy}`,
          name: 'Divisória',
          obstacle_type: 'cover',
          x: 15,
          y: gy * 5,
          radius_ft: 5,
          mechanical_effect: 'Muro',
          blocks_movement: true,
        });
      }

      // Moving from (10, 10) to (25, 10). Must contour around the end of the wall at gy >= 5 (y >= 25)
      const res = findShortestDetourPath(10, 10, 25, 10, wallDivider);
      expect(res.pathFound).toBe(true);
      // Must round the bottom of the wall: y reaches at least 25
      const maxY = Math.max(...res.waypoints.map((w) => w[1]));
      expect(maxY).toBeGreaterThanOrEqual(25);
    });

    it('2.4 navigates out of a U-shaped pocket barrier', () => {
      // U-shape opening upwards (North): left wall gx=2 (y 15..25), bottom wall gx=3 gy=5, right wall gx=4 (y 15..25)
      const uShapeWalls: TacticalObstacle[] = [
        { id: 'w_l1', name: 'W', obstacle_type: 'cover', x: 10, y: 15, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
        { id: 'w_l2', name: 'W', obstacle_type: 'cover', x: 10, y: 20, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
        { id: 'w_bottom', name: 'W', obstacle_type: 'cover', x: 15, y: 25, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
        { id: 'w_r1', name: 'W', obstacle_type: 'cover', x: 20, y: 15, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
        { id: 'w_r2', name: 'W', obstacle_type: 'cover', x: 20, y: 20, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
      ];

      // Start inside pocket at (17.5, 20), target outside below at (17.5, 35)
      const res = findShortestDetourPath(17.5, 20, 17.5, 35, uShapeWalls);
      expect(res.pathFound).toBe(true);
      // Must exit North (y < 15) before heading South (y > 25)
      const minY = Math.min(...res.waypoints.map((w) => w[1]));
      expect(minY).toBeLessThan(15);
    });
  });

  // =========================================================================
  // 3. Corner Cutting Prevention
  // =========================================================================
  describe('3. Corner Cutting Prevention', () => {
    it('3.1 does not cut corners diagonally past a solid obstacle vertex', () => {
      // Solid obstacle at cell (2, 1) [10ft..15ft x, 5ft..10ft y]
      const cornerObs: TacticalObstacle = {
        id: 'corner_obs',
        name: 'Quina Sólida',
        obstacle_type: 'cover',
        x: 10,
        y: 5,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      // Moving from (5, 5) (cell 1, 1) to (15, 15) (cell 3, 3)
      const res = findShortestDetourPath(5, 5, 15, 15, [cornerObs]);
      expect(res.pathFound).toBe(true);
      // The direct diagonal (5,5) -> (15,15) cuts the corner vertex at (10, 10).
      // A valid contour must NOT pass through the wall interior or corner vertex.
      for (let i = 0; i < res.waypoints.length - 1; i++) {
        const [x1, y1] = res.waypoints[i];
        const [x2, y2] = res.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, [cornerObs])).toBe(true);
      }
    });

    it('3.2 prevents diagonal squeezing through two solid walls touching at corners', () => {
      // Two walls touching at vertex (10, 10): (1, 2) [5..10, 10..15] and (2, 1) [10..15, 5..10]
      const diagonalWalls: TacticalObstacle[] = [
        { id: 'w1', name: 'W1', obstacle_type: 'cover', x: 5, y: 10, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
        { id: 'w2', name: 'W2', obstacle_type: 'cover', x: 10, y: 5, radius_ft: 5, mechanical_effect: 'Bloqueio', blocks_movement: true },
      ];

      // Direct line between (5, 5) and (15, 15) must not have line of sight
      expect(isLineOfSightClear(5, 5, 15, 15, diagonalWalls)).toBe(false);

      // Start at (5, 5) (cell 1, 1), target at (15, 15) (cell 3, 3)
      const res = findShortestDetourPath(5, 5, 15, 15, diagonalWalls);
      expect(res.pathFound).toBe(true);
      // Path cannot cut between W1 and W2; it must route around them
      expect(res.waypoints.length).toBeGreaterThan(2);
      expect(res.totalCostFt).toBeGreaterThan(14.14);
      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, diagonalWalls)).toBe(false);
      }
    });

    it('3.3 prevents entering an enclosed room surrounded by 4 cardinal walls touching at corners', () => {
      // 4 orthogonal walls surrounding cell (3, 3) [15..20, 15..20]
      const cardinalBox: TacticalObstacle[] = [
        { id: 'c_n', name: 'North', obstacle_type: 'cover', x: 15, y: 10, radius_ft: 5, mechanical_effect: 'Muro', blocks_movement: true },
        { id: 'c_s', name: 'South', obstacle_type: 'cover', x: 15, y: 20, radius_ft: 5, mechanical_effect: 'Muro', blocks_movement: true },
        { id: 'c_w', name: 'West', obstacle_type: 'cover', x: 10, y: 15, radius_ft: 5, mechanical_effect: 'Muro', blocks_movement: true },
        { id: 'c_e', name: 'East', obstacle_type: 'cover', x: 20, y: 15, radius_ft: 5, mechanical_effect: 'Muro', blocks_movement: true },
      ];

      // A ray from (5, 5) to (17.5, 17.5) crosses diagonally at (15, 15) between North and West walls
      expect(isLineOfSightClear(5, 5, 17.5, 17.5, cardinalBox)).toBe(false);

      // Pathfinding must fail because all cardinal and diagonal entrances are blocked
      const res = findShortestDetourPath(5, 5, 17.5, 17.5, cardinalBox);
      expect(res.pathFound).toBe(false);
      expect(res.waypoints).toEqual([]);
      expect(res.totalCostFt).toBe(Infinity);
    });
  });

  // =========================================================================
  // 4. Continuous & Fractional Coordinates Handling
  // =========================================================================
  describe('4. Continuous & Fractional Coordinates', () => {
    it('4.1 routes between fractional start and destination points', () => {
      const pillar: TacticalObstacle = {
        id: 'pillar_frac',
        name: 'Pilar',
        obstacle_type: 'cover',
        x: 15,
        y: 15,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      const res = findShortestDetourPath(12.3, 17.4, 23.8, 17.4, [pillar]);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints[0]).toEqual([12.3, 17.4]);
      expect(res.waypoints[res.waypoints.length - 1]).toEqual([23.8, 17.4]);
      expect(res.totalCostFt).toBeGreaterThan(11.5);
    });

    it('4.2 token brushing near wall boundary (x=9.9) does not falsely collide with wall at x=10', () => {
      const wall: TacticalObstacle = {
        id: 'wall_brush',
        name: 'Muro',
        obstacle_type: 'cover',
        x: 10,
        y: 5,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      const res = findShortestDetourPath(9.9, 0, 9.9, 20, [wall]);
      expect(res.pathFound).toBe(true);
      expect(res.totalCostFt).toBe(20.0);
    });
  });

  // =========================================================================
  // 5. Boundary & Error Conditions
  // =========================================================================
  describe('5. Boundary & Error Conditions', () => {
    it('5.1 returns pathFound: false when destination is inside solid obstacle', () => {
      const rock: TacticalObstacle = {
        id: 'rock',
        name: 'Rocha',
        obstacle_type: 'cover',
        x: 20,
        y: 20,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      const res = findShortestDetourPath(5, 5, 22.5, 22.5, [rock]);
      expect(res.pathFound).toBe(false);
      expect(res.waypoints).toEqual([]);
      expect(res.totalCostFt).toBe(Infinity);
    });

    it('5.2 returns pathFound: false when start position is inside solid obstacle', () => {
      const rock: TacticalObstacle = {
        id: 'rock',
        name: 'Rocha',
        obstacle_type: 'cover',
        x: 10,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      const res = findShortestDetourPath(12.5, 12.5, 25, 25, [rock]);
      expect(res.pathFound).toBe(false);
      expect(res.waypoints).toEqual([]);
      expect(res.totalCostFt).toBe(Infinity);
    });

    it('5.3 returns pathFound: false when destination is completely enclosed by walls', () => {
      const walls: TacticalObstacle[] = [];
      const DIRS = [
        [-1, -1], [0, -1], [1, -1],
        [-1, 0],           [1, 0],
        [-1, 1],  [0, 1],  [1, 1],
      ];
      for (let i = 0; i < DIRS.length; i++) {
        walls.push({
          id: `wall_${i}`,
          name: 'Muralha',
          obstacle_type: 'cover',
          x: (5 + DIRS[i][0]) * 5,
          y: (5 + DIRS[i][1]) * 5,
          radius_ft: 5,
          mechanical_effect: 'Bloqueio',
          blocks_movement: true,
        });
      }

      // Start outside at (0, 0), target inside at (25, 25) (cell 5, 5)
      const res = findShortestDetourPath(0, 0, 25, 25, walls);
      expect(res.pathFound).toBe(false);
      expect(res.waypoints).toEqual([]);
      expect(res.totalCostFt).toBe(Infinity);
    });

    it('5.4 returns pathFound: false when start or destination is out of grid bounds', () => {
      const resOOBStart = findShortestDetourPath(-5, 10, 20, 20, []);
      expect(resOOBStart.pathFound).toBe(false);

      const resOOBDest = findShortestDetourPath(10, 10, 100, 100, [], 12, 8); // max x=60, y=40
      expect(resOOBDest.pathFound).toBe(false);
    });
  });

  // =========================================================================
  // 6. Halos & Path Reconstruction Helpers
  // =========================================================================
  describe('6. Halos & Path Reconstruction Helpers', () => {
    it('6.1 findDijkstraHalos tracks cameFrom parent pointers accurately', () => {
      const halos = findDijkstraHalos(10, 10, 30, 60, []);
      expect(halos.cameFrom.has('3,2')).toBe(true);
      expect(halos.cameFrom.get('3,2')).toBeDefined();
    });

    it('6.2 reconstructPath reconstructs cell sequence from origin to target', () => {
      const halos = findDijkstraHalos(10, 10, 30, 60, []);
      const path = reconstructPath(halos.cameFrom, '4,2');
      expect(path.length).toBeGreaterThan(1);
      expect(path[0]).toEqual([2, 2]); // start cell
      expect(path[path.length - 1]).toEqual([4, 2]); // target cell
    });

    it('6.3 isLineOfSightClear returns true for clear path and false when blocked', () => {
      const wall: TacticalObstacle = {
        id: 'wall_los',
        name: 'Muro',
        obstacle_type: 'cover',
        x: 15,
        y: 15,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      expect(isLineOfSightClear(10, 17.5, 25, 17.5, [wall])).toBe(false);
      expect(isLineOfSightClear(10, 5, 25, 5, [wall])).toBe(true);
    });
  });
});
