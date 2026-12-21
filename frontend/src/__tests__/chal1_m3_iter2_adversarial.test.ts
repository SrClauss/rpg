/**
 * Empirical Adversarial Test Suite — Milestone 3 Iteration 2
 * Challenger M3.2.1
 * Location: frontend/src/__tests__/chal1_m3_iter2_adversarial.test.ts
 *
 * Verifies:
 * 1. All diagonal touch configurations (NW-SE, NE-SW, checkerboard 3x3 pattern).
 * 2. Rays grazing vertices with subgrid precision (e.g. from 9.99 to 10.01 ft).
 * 3. Enclosed rooms of different shapes (cardinal 4-wall, diamond 4-wall, L-shaped enclosure).
 * 4. Verification that no ray can slip through and no detour can cut corners.
 * 5. Zero regressions on standard straight paths and open fields.
 */

import { describe, it, expect } from 'vitest';
import {
  findShortestDetourPath,
  isLineOfSightClear,
  isPointInsideSolidObstacle,
  type TacticalObstacle,
} from '../canvas/utils/pathfinding';

describe('Empirical Adversarial Suite: Pathfinding & Line-of-Sight Hardening (M3.2.1)', () => {
  // Helper to create solid obstacles
  const createSolidWall = (id: string, gx: number, gy: number, radiusFt: number = 5): TacticalObstacle => ({
    id,
    name: `Wall_${id}`,
    obstacle_type: 'cover',
    x: gx * 5,
    y: gy * 5,
    radius_ft: radiusFt,
    mechanical_effect: 'Solid Barrier',
    blocks_movement: true,
  });

  // Helper to create difficult terrain obstacles
  const createDifficultTerrain = (id: string, gx: number, gy: number, radiusFt: number = 5): TacticalObstacle => ({
    id,
    name: `Mud_${id}`,
    obstacle_type: 'difficult_terrain',
    x: gx * 5,
    y: gy * 5,
    radius_ft: radiusFt,
    mechanical_effect: 'Difficult Terrain',
    blocks_movement: false,
  });

  // --------------------------------------------------------------------------
  // Suite 1: Diagonal Touch Configurations
  // --------------------------------------------------------------------------
  describe('1. Diagonal Touch Configurations', () => {
    it('1.1 NW-SE Diagonal Touch: blocks direct ray and forces valid contour around corner', () => {
      // Wall 1 at (1, 1) [5..10, 5..10] and Wall 2 at (2, 2) [10..15, 10..15]
      // They touch at vertex (10, 10).
      const walls: TacticalObstacle[] = [
        createSolidWall('w1', 1, 1),
        createSolidWall('w2', 2, 2),
      ];

      // Crossing ray from cell (2, 1) [x: 12.5, y: 7.5] to cell (1, 2) [x: 7.5, y: 12.5]
      expect(isLineOfSightClear(12.5, 7.5, 7.5, 12.5, walls)).toBe(false);
      // Reverse ray must also be blocked
      expect(isLineOfSightClear(7.5, 12.5, 12.5, 7.5, walls)).toBe(false);

      // Pathfinding must find detour around outside without squeezing through (10, 10)
      const res = findShortestDetourPath(12.5, 7.5, 7.5, 12.5, walls);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(2);
      const euclideanDist = Math.hypot(7.5 - 12.5, 12.5 - 7.5); // ~7.07 ft
      expect(res.totalCostFt).toBeGreaterThan(euclideanDist);

      // Invariant: no waypoint lands inside solid obstacles
      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, walls)).toBe(false);
      }

      // Invariant: all consecutive segments in detour have clear line of sight
      for (let i = 0; i < res.waypoints.length - 1; i++) {
        const [x1, y1] = res.waypoints[i];
        const [x2, y2] = res.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, walls)).toBe(true);
      }
    });

    it('1.2 NE-SW Diagonal Touch: blocks direct ray and forces valid contour around corner', () => {
      // Wall 1 at (1, 2) [5..10, 10..15] and Wall 2 at (2, 1) [10..15, 5..10]
      // They touch at vertex (10, 10).
      const walls: TacticalObstacle[] = [
        createSolidWall('w1', 1, 2),
        createSolidWall('w2', 2, 1),
      ];

      // Crossing ray from cell (1, 1) [x: 7.5, y: 7.5] to cell (2, 2) [x: 12.5, y: 12.5]
      expect(isLineOfSightClear(7.5, 7.5, 12.5, 12.5, walls)).toBe(false);
      expect(isLineOfSightClear(12.5, 12.5, 7.5, 7.5, walls)).toBe(false);

      // Subgrid precision close to the seam: (9.0, 9.0) to (11.0, 11.0)
      expect(isLineOfSightClear(9.0, 9.0, 11.0, 11.0, walls)).toBe(false);

      const res = findShortestDetourPath(7.5, 7.5, 12.5, 12.5, walls);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(2);
      expect(res.totalCostFt).toBeGreaterThan(Math.hypot(5, 5));

      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, walls)).toBe(false);
      }
      for (let i = 0; i < res.waypoints.length - 1; i++) {
        const [x1, y1] = res.waypoints[i];
        const [x2, y2] = res.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, walls)).toBe(true);
      }
    });

    it('1.3 3x3 Checkerboard Pattern: blocks all diagonal ray shortcuts between white squares', () => {
      // Checkerboard 3x3 pattern in cells [1..3, 1..3]:
      // Solid walls at black squares: (1, 1), (3, 1), (2, 2), (1, 3), (3, 3)
      // Empty cells at white squares: (2, 1), (1, 2), (3, 2), (2, 3)
      const checkerboardWalls: TacticalObstacle[] = [
        createSolidWall('cb_1_1', 1, 1),
        createSolidWall('cb_3_1', 3, 1),
        createSolidWall('cb_2_2', 2, 2),
        createSolidWall('cb_1_3', 1, 3),
        createSolidWall('cb_3_3', 3, 3),
      ];

      // White squares centers:
      const wNorth: [number, number] = [12.5, 7.5];  // cell (2, 1)
      const wWest: [number, number] = [7.5, 12.5];   // cell (1, 2)
      const wEast: [number, number] = [17.5, 12.5];  // cell (3, 2)
      const wSouth: [number, number] = [12.5, 17.5]; // cell (2, 3)

      // All 4 diagonal transitions between adjacent white squares touch at corners of (2, 2)
      expect(isLineOfSightClear(wNorth[0], wNorth[1], wWest[0], wWest[1], checkerboardWalls)).toBe(false);
      expect(isLineOfSightClear(wNorth[0], wNorth[1], wEast[0], wEast[1], checkerboardWalls)).toBe(false);
      expect(isLineOfSightClear(wWest[0], wWest[1], wSouth[0], wSouth[1], checkerboardWalls)).toBe(false);
      expect(isLineOfSightClear(wEast[0], wEast[1], wSouth[0], wSouth[1], checkerboardWalls)).toBe(false);

      // Detour from wNorth to wSouth with open exterior grid:
      // It must route around the exterior (e.g. gx=0 or gx=4 or gy=0 or gy=4)
      const res = findShortestDetourPath(wNorth[0], wNorth[1], wSouth[0], wSouth[1], checkerboardWalls);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(2);

      // Verify that no waypoint cuts through (2, 2) or any center diagonal vertex
      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, checkerboardWalls)).toBe(false);
      }
      for (let i = 0; i < res.waypoints.length - 1; i++) {
        const [x1, y1] = res.waypoints[i];
        const [x2, y2] = res.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, checkerboardWalls)).toBe(true);
      }
    });

    it('1.4 Inverted 3x3 Checkerboard: center cell is completely isolated by diagonal touches', () => {
      // Inverted checkerboard:
      // Solid walls at (2, 1), (1, 2), (3, 2), (2, 3)
      // Empty cells at (1, 1), (3, 1), (2, 2) [center], (1, 3), (3, 3)
      const invertedWalls: TacticalObstacle[] = [
        createSolidWall('inv_2_1', 2, 1),
        createSolidWall('inv_1_2', 1, 2),
        createSolidWall('inv_3_2', 3, 2),
        createSolidWall('inv_2_3', 2, 3),
      ];

      const center: [number, number] = [12.5, 12.5]; // cell (2, 2)

      // Center is surrounded diagonally by the 4 touching walls
      expect(isLineOfSightClear(7.5, 7.5, center[0], center[1], invertedWalls)).toBe(false);
      expect(isLineOfSightClear(17.5, 7.5, center[0], center[1], invertedWalls)).toBe(false);
      expect(isLineOfSightClear(7.5, 17.5, center[0], center[1], invertedWalls)).toBe(false);
      expect(isLineOfSightClear(17.5, 17.5, center[0], center[1], invertedWalls)).toBe(false);

      // Pathfinding into center from any outside corner must FAIL completely
      const pathFromNW = findShortestDetourPath(7.5, 7.5, center[0], center[1], invertedWalls);
      expect(pathFromNW.pathFound).toBe(false);
      expect(pathFromNW.waypoints).toEqual([]);
      expect(pathFromNW.totalCostFt).toBe(Infinity);

      const pathFromSE = findShortestDetourPath(17.5, 17.5, center[0], center[1], invertedWalls);
      expect(pathFromSE.pathFound).toBe(false);
      expect(pathFromSE.waypoints).toEqual([]);
      expect(pathFromSE.totalCostFt).toBe(Infinity);
    });

    it('1.5 Multi-Tile 2x2 Obstacles: diagonal touch at vertex blocks direct ray and detours', () => {
      // Block 1: 2x2 solid obstacle at (0, 0), radius_ft = 10 (cells gx 0..1, gy 0..1, footprint x: 0..10, y: 0..10)
      // Block 2: 2x2 solid obstacle at (2, 2), radius_ft = 10 (cells gx 2..3, gy 2..3, footprint x: 10..20, y: 10..20)
      // They touch diagonally at vertex (10, 10).
      const multiTileBlocks: TacticalObstacle[] = [
        createSolidWall('block1', 0, 0, 10),
        createSolidWall('block2', 2, 2, 10),
      ];

      // Crossing ray from cell (1, 2) [7.5, 12.5] to cell (2, 1) [12.5, 7.5]
      expect(isLineOfSightClear(7.5, 12.5, 12.5, 7.5, multiTileBlocks)).toBe(false);
      expect(isLineOfSightClear(12.5, 7.5, 7.5, 12.5, multiTileBlocks)).toBe(false);

      // Pathfinding must route around the 2x2 blocks and not slip through (10, 10)
      const res = findShortestDetourPath(7.5, 12.5, 12.5, 7.5, multiTileBlocks);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(2);
      expect(res.totalCostFt).toBeGreaterThan(Math.hypot(5, 5));

      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, multiTileBlocks)).toBe(false);
      }
      for (let i = 0; i < res.waypoints.length - 1; i++) {
        const [x1, y1] = res.waypoints[i];
        const [x2, y2] = res.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, multiTileBlocks)).toBe(true);
      }
    });

    it('1.6 5-Tile Diagonal Wall Strip: impermeable to perpendicular rays and forced detour around ends', () => {
      // Diagonal wall strip from (1, 1) to (5, 5):
      // Touching at (10, 10), (15, 15), (20, 20), (25, 25)
      const diagonalStrip: TacticalObstacle[] = [
        createSolidWall('ds_1', 1, 1),
        createSolidWall('ds_2', 2, 2),
        createSolidWall('ds_3', 3, 3),
        createSolidWall('ds_4', 4, 4),
        createSolidWall('ds_5', 5, 5),
      ];

      // Perpendicular ray attempting to cross the middle seam:
      // from cell (1, 3) [7.5, 17.5] to cell (3, 1) [17.5, 7.5]
      expect(isLineOfSightClear(7.5, 17.5, 17.5, 7.5, diagonalStrip)).toBe(false);
      // From cell (2, 4) [12.5, 22.5] to cell (4, 2) [22.5, 12.5]
      expect(isLineOfSightClear(12.5, 22.5, 22.5, 12.5, diagonalStrip)).toBe(false);

      // Detour must route around either the upper end (gx < 1) or lower end (gx > 5)
      const res = findShortestDetourPath(7.5, 17.5, 17.5, 7.5, diagonalStrip);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(2);
      expect(res.totalCostFt).toBeGreaterThan(Math.hypot(10, 10));

      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, diagonalStrip)).toBe(false);
      }
    });
  });

  // --------------------------------------------------------------------------
  // Suite 2: Vertex Grazing with Subgrid Precision
  // --------------------------------------------------------------------------
  describe('2. Subgrid Precision Vertex Grazing', () => {
    // Single solid wall at cell (2, 2) [x: 10..15, y: 10..15]
    // Top-left corner vertex is (10.0, 10.0)
    const singleWall: TacticalObstacle[] = [createSolidWall('single', 2, 2)];

    it('2.1 Horizontal ray grazing top edge at y = 9.99 ft (clear) vs y = 10.01 ft (blocked)', () => {
      // Ray passing horizontally from x=5 to x=20:
      // At y = 9.99: strictly outside cell (2, 2) (lies in gy = 1) -> clear
      expect(isLineOfSightClear(5.0, 9.99, 20.0, 9.99, singleWall)).toBe(true);

      // At y = 10.01: penetrates cell (2, 2) (lies in gy = 2 for x in [10, 15)) -> blocked
      expect(isLineOfSightClear(5.0, 10.01, 20.0, 10.01, singleWall)).toBe(false);
    });

    it('2.2 Vertical ray grazing left edge at x = 9.99 ft (clear) vs x = 10.01 ft (blocked)', () => {
      // Ray passing vertically from y=5 to y=20:
      // At x = 9.99: strictly outside cell (2, 2) (lies in gx = 1) -> clear
      expect(isLineOfSightClear(9.99, 5.0, 9.99, 20.0, singleWall)).toBe(true);

      // At x = 10.01: penetrates cell (2, 2) (lies in gx = 2 for y in [10, 15)) -> blocked
      expect(isLineOfSightClear(10.01, 5.0, 10.01, 20.0, singleWall)).toBe(false);
    });

    it('2.3 Diagonal ray crossing directly into vertex (10.0, 10.0) or interior', () => {
      // Target at (9.99, 9.99) is in cell (1, 1), outside the wall -> clear
      expect(isLineOfSightClear(5.0, 5.0, 9.99, 9.99, singleWall)).toBe(true);
      const resClear = findShortestDetourPath(5.0, 5.0, 9.99, 9.99, singleWall);
      expect(resClear.pathFound).toBe(true);
      expect(resClear.waypoints).toEqual([[5.0, 5.0], [9.99, 9.99]]);

      // Target at (10.01, 10.01) is inside cell (2, 2) -> blocked & rejected
      expect(isLineOfSightClear(5.0, 5.0, 10.01, 10.01, singleWall)).toBe(false);
      const resBlocked = findShortestDetourPath(5.0, 5.0, 10.01, 10.01, singleWall);
      expect(resBlocked.pathFound).toBe(false);
      expect(resBlocked.waypoints).toEqual([]);
      expect(resBlocked.totalCostFt).toBe(Infinity);
    });

    it('2.4 Near-miss diagonal ray grazing outside vertex (10, 10) vs clipping through it', () => {
      // Ray 1: from (0.0, 19.98) to (19.98, 0.0)
      // Midpoint is at (9.99, 9.99), completely staying in gx <= 1 or gy <= 1 -> clear
      expect(isLineOfSightClear(0.0, 19.98, 19.98, 0.0, singleWall)).toBe(true);

      // Ray 2: from (0.0, 20.02) to (20.02, 0.0)
      // Midpoint is at (10.01, 10.01), penetrates cell (2, 2) -> blocked
      expect(isLineOfSightClear(0.0, 20.02, 20.02, 0.0, singleWall)).toBe(false);
    });

    it('2.5 Single obstacle corner cutting: ray between adjacent orthogonal cells crossing corner is blocked', () => {
      // Move from (7.5, 12.5) in cell (1, 2) to (12.5, 7.5) in cell (2, 1)
      // Straight line cuts through vertex (10.0, 10.0) of single obstacle at (2, 2)
      expect(isLineOfSightClear(7.5, 12.5, 12.5, 7.5, singleWall)).toBe(false);

      // Detour must route around corner via cell (1, 1) [e.g. (7.5, 7.5)]
      const res = findShortestDetourPath(7.5, 12.5, 12.5, 7.5, singleWall);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(2);
      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, singleWall)).toBe(false);
      }
    });

    it('2.6 Extreme subgrid precision (1e-3 ft): grazing vertex at 9.999 ft vs entering at 10.001 ft', () => {
      // Vertex is at (10.0, 10.0) of single obstacle at (2, 2) [10..15, 10..15]
      // Ray passing 0.001 ft outside left edge: x = 9.999 ft
      expect(isLineOfSightClear(9.999, 5.0, 9.999, 20.0, singleWall)).toBe(true);
      // Ray passing 0.001 ft inside left edge: x = 10.001 ft
      expect(isLineOfSightClear(10.001, 5.0, 10.001, 20.0, singleWall)).toBe(false);

      // Ray passing 0.001 ft outside top edge: y = 9.999 ft
      expect(isLineOfSightClear(5.0, 9.999, 20.0, 9.999, singleWall)).toBe(true);
      // Ray passing 0.001 ft inside top edge: y = 10.001 ft
      expect(isLineOfSightClear(5.0, 10.001, 20.0, 10.001, singleWall)).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // Suite 3: Enclosed Rooms of Different Shapes
  // --------------------------------------------------------------------------
  describe('3. Enclosed Rooms of Different Shapes', () => {
    it('3.1 Cardinal 4-wall Enclosure: completely blocks line of sight and prevents penetration', () => {
      // 4 walls surrounding cell (3, 3) [x: 15..20, y: 15..20]:
      // North: (3, 2), South: (3, 4), West: (2, 3), East: (4, 3)
      const cardinalBox: TacticalObstacle[] = [
        createSolidWall('box_n', 3, 2),
        createSolidWall('box_s', 3, 4),
        createSolidWall('box_w', 2, 3),
        createSolidWall('box_e', 4, 3),
      ];

      const outside: [number, number] = [5.0, 5.0];
      const inside: [number, number] = [17.5, 17.5];

      // Direct line from outside to inside is blocked
      expect(isLineOfSightClear(outside[0], outside[1], inside[0], inside[1], cardinalBox)).toBe(false);
      expect(isLineOfSightClear(inside[0], inside[1], outside[0], outside[1], cardinalBox)).toBe(false);

      // Pathfinding outside -> inside fails
      const pathIn = findShortestDetourPath(outside[0], outside[1], inside[0], inside[1], cardinalBox);
      expect(pathIn.pathFound).toBe(false);
      expect(pathIn.waypoints).toEqual([]);
      expect(pathIn.totalCostFt).toBe(Infinity);

      // Pathfinding inside -> outside fails
      const pathOut = findShortestDetourPath(inside[0], inside[1], outside[0], outside[1], cardinalBox);
      expect(pathOut.pathFound).toBe(false);
      expect(pathOut.waypoints).toEqual([]);
      expect(pathOut.totalCostFt).toBe(Infinity);

      // Test all 4 diagonal corner seams into the box
      expect(isLineOfSightClear(12.5, 12.5, inside[0], inside[1], cardinalBox)).toBe(false); // NW seam
      expect(isLineOfSightClear(22.5, 12.5, inside[0], inside[1], cardinalBox)).toBe(false); // NE seam
      expect(isLineOfSightClear(12.5, 22.5, inside[0], inside[1], cardinalBox)).toBe(false); // SW seam
      expect(isLineOfSightClear(22.5, 22.5, inside[0], inside[1], cardinalBox)).toBe(false); // SE seam
    });

    it('3.2 Diamond Enclosure: completely blocks line of sight and prevents penetration through diagonal ring', () => {
      // 8-wall diagonal diamond ring enclosing center cell (4, 4) [x: 20..25, y: 20..25]:
      // Top: (4, 1), NE: (5, 2), (6, 3), Right: (7, 4)
      // SE: (6, 5), (5, 6), Bottom: (4, 7), SW: (3, 6), (2, 5), Left: (1, 4), NW: (2, 3), (3, 2)
      // Smaller diamond ring enclosing (3, 3):
      // Walls at: (3, 1), (4, 2), (5, 3), (4, 4), (3, 5), (2, 4), (1, 3), (2, 2)
      const diamondRing: TacticalObstacle[] = [
        createSolidWall('dm_3_1', 3, 1),
        createSolidWall('dm_4_2', 4, 2),
        createSolidWall('dm_5_3', 5, 3),
        createSolidWall('dm_4_4', 4, 4),
        createSolidWall('dm_3_5', 3, 5),
        createSolidWall('dm_2_4', 2, 4),
        createSolidWall('dm_1_3', 1, 3),
        createSolidWall('dm_2_2', 2, 2),
      ];

      const centerRoom: [number, number] = [17.5, 17.5]; // cell (3, 3)
      const outsidePoint: [number, number] = [2.5, 2.5];   // cell (0, 0)

      // LOS from outside to inside must be blocked
      expect(isLineOfSightClear(outsidePoint[0], outsidePoint[1], centerRoom[0], centerRoom[1], diamondRing)).toBe(false);

      // Detour path from outside to inside must fail
      const res = findShortestDetourPath(outsidePoint[0], outsidePoint[1], centerRoom[0], centerRoom[1], diamondRing);
      expect(res.pathFound).toBe(false);
      expect(res.waypoints).toEqual([]);
      expect(res.totalCostFt).toBe(Infinity);

      // Verify each diagonal touch joint in the diamond ring is impermeable
      // Joint between (2, 2) and (3, 1) at vertex (15, 10)
      expect(isLineOfSightClear(12.5, 7.5, 17.5, 12.5, diamondRing)).toBe(false);
      // Joint between (4, 2) and (5, 3) at vertex (25, 15)
      expect(isLineOfSightClear(22.5, 17.5, 27.5, 12.5, diamondRing)).toBe(false);
    });

    it('3.3 L-shaped Enclosure: impenetrable when sealed, navigable only through doorway when door is open', () => {
      // Sealed L-shaped corridor interior: cells (2, 2), (2, 3), (2, 4), (3, 4), (4, 4)
      // Surrounding walls:
      const sealedLBox: TacticalObstacle[] = [
        // North outer
        createSolidWall('l_1_1', 1, 1),
        createSolidWall('l_2_1', 2, 1),
        createSolidWall('l_3_1', 3, 1),
        // Inner corner
        createSolidWall('l_3_2', 3, 2),
        createSolidWall('l_3_3', 3, 3),
        createSolidWall('l_4_3', 4, 3),
        // East outer
        createSolidWall('l_5_3', 5, 3),
        createSolidWall('l_5_4', 5, 4),
        createSolidWall('l_5_5', 5, 5),
        // South outer
        createSolidWall('l_1_5', 1, 5),
        createSolidWall('l_2_5', 2, 5),
        createSolidWall('l_3_5', 3, 5),
        createSolidWall('l_4_5', 4, 5),
        // West outer
        createSolidWall('l_1_2', 1, 2),
        createSolidWall('l_1_3', 1, 3), // Doorway cell when removed
        createSolidWall('l_1_4', 1, 4),
      ];

      const outside: [number, number] = [2.5, 2.5];   // cell (0, 0)
      const insideFootOfL: [number, number] = [22.5, 22.5]; // cell (4, 4)

      // When fully sealed, path to insideFootOfL must be impossible
      expect(isLineOfSightClear(outside[0], outside[1], insideFootOfL[0], insideFootOfL[1], sealedLBox)).toBe(false);
      const sealedRes = findShortestDetourPath(outside[0], outside[1], insideFootOfL[0], insideFootOfL[1], sealedLBox);
      expect(sealedRes.pathFound).toBe(false);
      expect(sealedRes.waypoints).toEqual([]);
      expect(sealedRes.totalCostFt).toBe(Infinity);

      // Now open doorway at (1, 3)
      const openDoorLBox = sealedLBox.filter((obs) => obs.id !== 'l_1_3');

      // Now pathfinding must succeed by entering through the door (1, 3) and navigating the L-turn
      const openRes = findShortestDetourPath(outside[0], outside[1], insideFootOfL[0], insideFootOfL[1], openDoorLBox);
      expect(openRes.pathFound).toBe(true);
      expect(openRes.waypoints.length).toBeGreaterThanOrEqual(3);

      // Verify no waypoint cuts through any remaining solid wall
      for (const [wx, wy] of openRes.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, openDoorLBox)).toBe(false);
      }
      // Verify every segment is clear
      for (let i = 0; i < openRes.waypoints.length - 1; i++) {
        const [x1, y1] = openRes.waypoints[i];
        const [x2, y2] = openRes.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, openDoorLBox)).toBe(true);
      }
    });

    it('3.4 Deep blind L-turn corridor: direct ray blocked by inner bend, detour turns corner cleanly', () => {
      // Vertical corridor at gx=1, gy in [1..5]
      // Horizontal corridor at gy=5, gx in [1..4]
      // Inner solid corner block at gx in [2..3], gy in [1..4]
      const blindLCorridor: TacticalObstacle[] = [
        createSolidWall('inner_2_1', 2, 1),
        createSolidWall('inner_2_2', 2, 2),
        createSolidWall('inner_2_3', 2, 3),
        createSolidWall('inner_2_4', 2, 4),
        createSolidWall('inner_3_1', 3, 1),
        createSolidWall('inner_3_2', 3, 2),
        createSolidWall('inner_3_3', 3, 3),
        createSolidWall('inner_3_4', 3, 4),
      ];

      const startTop: [number, number] = [7.5, 7.5];   // cell (1, 1)
      const targetFoot: [number, number] = [22.5, 27.5]; // cell (4, 5)

      // Direct ray crosses inner corner block -> MUST be blocked
      expect(isLineOfSightClear(startTop[0], startTop[1], targetFoot[0], targetFoot[1], blindLCorridor)).toBe(false);

      // Detour must find the path down and turn into the horizontal arm
      const res = findShortestDetourPath(startTop[0], startTop[1], targetFoot[0], targetFoot[1], blindLCorridor);
      expect(res.pathFound).toBe(true);
      // Because it must turn the blind corner around (2, 4), it cannot be a direct 2-point line
      expect(res.waypoints.length).toBeGreaterThanOrEqual(3);

      // Euclidean distance is hypot(15, 20) = 25 ft. The detour must be longer.
      expect(res.totalCostFt).toBeGreaterThan(25.0);

      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, blindLCorridor)).toBe(false);
      }
      for (let i = 0; i < res.waypoints.length - 1; i++) {
        const [x1, y1] = res.waypoints[i];
        const [x2, y2] = res.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, blindLCorridor)).toBe(true);
      }
    });

    it('3.5 Enclosed 2x2 room: permits free internal movement but completely isolates from exterior', () => {
      // 2x2 room in cells gx in [2, 3], gy in [2, 3]
      // Completely surrounded by 12 solid perimeter walls:
      const roomPerimeter: TacticalObstacle[] = [
        createSolidWall('p_1_1', 1, 1),
        createSolidWall('p_2_1', 2, 1),
        createSolidWall('p_3_1', 3, 1),
        createSolidWall('p_4_1', 4, 1),
        createSolidWall('p_1_4', 1, 4),
        createSolidWall('p_2_4', 2, 4),
        createSolidWall('p_3_4', 3, 4),
        createSolidWall('p_4_4', 4, 4),
        createSolidWall('p_1_2', 1, 2),
        createSolidWall('p_1_3', 1, 3),
        createSolidWall('p_4_2', 4, 2),
        createSolidWall('p_4_3', 4, 3),
      ];

      const roomPosA: [number, number] = [12.5, 12.5]; // cell (2, 2)
      const roomPosB: [number, number] = [17.5, 17.5]; // cell (3, 3)
      const exteriorPos: [number, number] = [2.5, 2.5]; // cell (0, 0)

      // Internal movement within room: line of sight clear and pathFound true
      expect(isLineOfSightClear(roomPosA[0], roomPosA[1], roomPosB[0], roomPosB[1], roomPerimeter)).toBe(true);
      const internalRes = findShortestDetourPath(roomPosA[0], roomPosA[1], roomPosB[0], roomPosB[1], roomPerimeter);
      expect(internalRes.pathFound).toBe(true);
      expect(internalRes.waypoints).toEqual([[roomPosA[0], roomPosA[1]], [roomPosB[0], roomPosB[1]]]);
      expect(internalRes.totalCostFt).toBeCloseTo(Math.hypot(5, 5), 1);

      // Infiltration from exterior: fails completely
      expect(isLineOfSightClear(exteriorPos[0], exteriorPos[1], roomPosA[0], roomPosA[1], roomPerimeter)).toBe(false);
      const entryRes = findShortestDetourPath(exteriorPos[0], exteriorPos[1], roomPosA[0], roomPosA[1], roomPerimeter);
      expect(entryRes.pathFound).toBe(false);
      expect(entryRes.waypoints).toEqual([]);
      expect(entryRes.totalCostFt).toBe(Infinity);

      // Escape to exterior: fails completely
      expect(isLineOfSightClear(roomPosB[0], roomPosB[1], exteriorPos[0], exteriorPos[1], roomPerimeter)).toBe(false);
      const escapeRes = findShortestDetourPath(roomPosB[0], roomPosB[1], exteriorPos[0], exteriorPos[1], roomPerimeter);
      expect(escapeRes.pathFound).toBe(false);
      expect(escapeRes.waypoints).toEqual([]);
      expect(escapeRes.totalCostFt).toBe(Infinity);
    });
  });

  // --------------------------------------------------------------------------
  // Suite 4: Waypoint Integrity & Corner-Cutting Verification
  // --------------------------------------------------------------------------
  describe('4. Waypoint Integrity & Corner-Cutting Verification', () => {
    it('4.1 Contouring around a solid 3x1 barrier without cutting top or bottom corners', () => {
      // Horizontal wall of length 3 at gy=3, gx \in [2, 4]
      const barrier: TacticalObstacle[] = [
        createSolidWall('b1', 2, 3),
        createSolidWall('b2', 3, 3),
        createSolidWall('b3', 4, 3),
      ];

      // Start at (17.5, 7.5) [cell (3, 1)], target at (17.5, 27.5) [cell (3, 5)]
      expect(isLineOfSightClear(17.5, 7.5, 17.5, 27.5, barrier)).toBe(false);

      const res = findShortestDetourPath(17.5, 7.5, 17.5, 27.5, barrier);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(2);
      expect(res.totalCostFt).toBeGreaterThan(20.0);

      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, barrier)).toBe(false);
      }
      for (let i = 0; i < res.waypoints.length - 1; i++) {
        const [x1, y1] = res.waypoints[i];
        const [x2, y2] = res.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, barrier)).toBe(true);
      }
    });

    it('4.2 S-curve detour around two offset blocking walls', () => {
      // Wall 1 at gx=2, gy \in [1..3]
      // Wall 2 at gx=4, gy \in [3..5]
      const walls: TacticalObstacle[] = [
        createSolidWall('w1a', 2, 1),
        createSolidWall('w1b', 2, 2),
        createSolidWall('w1c', 2, 3),
        createSolidWall('w2a', 4, 3),
        createSolidWall('w2b', 4, 4),
        createSolidWall('w2c', 4, 5),
      ];

      // Start at (5.0, 12.5) [cell (1, 2)], end at (27.5, 22.5) [cell (5, 4)]
      expect(isLineOfSightClear(5.0, 12.5, 27.5, 22.5, walls)).toBe(false);

      const res = findShortestDetourPath(5.0, 12.5, 27.5, 22.5, walls);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints.length).toBeGreaterThan(3);

      for (const [wx, wy] of res.waypoints) {
        expect(isPointInsideSolidObstacle(wx, wy, walls)).toBe(false);
      }
      for (let i = 0; i < res.waypoints.length - 1; i++) {
        const [x1, y1] = res.waypoints[i];
        const [x2, y2] = res.waypoints[i + 1];
        expect(isLineOfSightClear(x1, y1, x2, y2, walls)).toBe(true);
      }
    });
  });

  // --------------------------------------------------------------------------
  // Suite 5: Zero Regressions on Standard Straight Paths & Open Fields
  // --------------------------------------------------------------------------
  describe('5. Zero Regressions on Standard Straight Paths & Open Fields', () => {
    it('5.1 Unobstructed open field: exact 2-point direct line with Euclidean cost', () => {
      const fromX = 2.3;
      const fromY = 4.7;
      const toX = 28.6;
      const toY = 19.4;

      expect(isLineOfSightClear(fromX, fromY, toX, toY, [])).toBe(true);

      const res = findShortestDetourPath(fromX, fromY, toX, toY, []);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints).toEqual([[fromX, fromY], [toX, toY]]);

      const expectedDist = Math.hypot(toX - fromX, toY - fromY);
      const expectedRounded = Math.round(expectedDist * 10) / 10;
      expect(res.totalCostFt).toBe(expectedRounded);
    });

    it('5.2 Straight line through difficult terrain: line of sight clear, doubled movement cost', () => {
      // Difficult terrain at cell (2, 2) [x: 10..15, y: 10..15]
      const diffObs = [createDifficultTerrain('diff_1', 2, 2)];

      // Move horizontally through cell (2, 2) from (5.0, 12.5) to (20.0, 12.5)
      expect(isLineOfSightClear(5.0, 12.5, 20.0, 12.5, diffObs)).toBe(true);

      const res = findShortestDetourPath(5.0, 12.5, 20.0, 12.5, diffObs);
      expect(res.pathFound).toBe(true);
      expect(res.waypoints).toEqual([[5.0, 12.5], [20.0, 12.5]]);

      // Distance is 15ft. 5ft normal + 5ft difficult*2 + 5ft normal = 20ft
      expect(res.totalCostFt).toBe(20.0);
    });

    it('5.3 Boundary guards and identical coordinates', () => {
      // Identical coordinates
      const sameRes = findShortestDetourPath(10.5, 10.5, 10.5, 10.5, []);
      expect(sameRes.pathFound).toBe(true);
      expect(sameRes.waypoints).toEqual([[10.5, 10.5]]);
      expect(sameRes.totalCostFt).toBe(0);

      // Out of bounds start or end (< 0 or > max)
      expect(findShortestDetourPath(-1, 5, 10, 10, []).pathFound).toBe(false);
      expect(findShortestDetourPath(10, -1, 10, 10, []).pathFound).toBe(false);
      expect(findShortestDetourPath(10, 10, 999, 10, []).pathFound).toBe(false);
      expect(findShortestDetourPath(10, 10, 10, 999, []).pathFound).toBe(false);

      // Inside solid obstacle start or end
      const solid = [createSolidWall('wall', 2, 2)];
      expect(findShortestDetourPath(12.5, 12.5, 5.0, 5.0, solid).pathFound).toBe(false);
      expect(findShortestDetourPath(5.0, 5.0, 12.5, 12.5, solid).pathFound).toBe(false);
    });
  });
});
