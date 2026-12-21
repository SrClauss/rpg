/**
 * chal1_m4_enlarged_map_stress.test.ts
 * Adversarial Empirical Stress Test Suite for Milestone M4:
 * - Map Enlargement & Flexible Grids (24x16 & 30x20)
 * - Boundary Clamping at Extreme Corners
 * - Tactical Halos Extension into cols > 11 and rows > 7
 * - Long-Range Detour Pathfinding across Enlarged Grids around Solid Barriers
 * - Bi-alphabetic Column Labeling (0..50+: A..Z, AA..AZ, BA..)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock konva and react-konva for headless Node environment
vi.mock('konva', () => ({
  default: {
    Animation: class {
      start() {}
      stop() {}
    },
    Easings: {
      EaseOut: 'ease-out',
    },
  },
  Animation: class {
    start() {}
    stop() {}
  },
}));

vi.mock('react-konva', () => ({
  Group: 'Group',
  Circle: 'Circle',
  Arc: 'Arc',
  Rect: 'Rect',
  Text: 'Text',
  Path: 'Path',
  Line: 'Line',
  Image: 'Image',
  Layer: 'Layer',
}));

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GridLayer, getGridColumnLabel } from '../canvas/layers/GridLayer';
import { HalosLayer } from '../canvas/layers/HalosLayer';
import {
  calculateTacticalHalos,
  findDijkstraHalos,
  findShortestDetourPath,
  isLineOfSightClear,
  type TacticalObstacle,
} from '../canvas/utils/pathfinding';
import { useTacticalStore } from '../store/useTacticalStore';
import { villageScenario } from '../scenarios/village';
import { bossLairScenario } from '../scenarios/bossLair';
import type { LivingScene, SceneObstacle } from '../types';

describe('Adversarial Stress Test: Milestone M4 Enlarged Map & Boundary Clamping', () => {
  beforeEach(() => {
    // Reset fetch mock to prevent unhandled rejections during store sync
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ status: 'success' }),
    } as any);
  });

  // =========================================================================
  // 1. Extreme Corner Moves on 24x16 Grid & Boundary Clamping
  // =========================================================================
  describe('1. Extreme Corner Moves on 24x16 Grid (Village / Ambush)', () => {
    it('1.1 moves token to extreme corner (115, 75) ft without jumping back to 55ft/35ft', async () => {
      const store = useTacticalStore.getState();
      store.setScene(villageScenario);
      store.setSceneMode('combat');

      expect(useTacticalStore.getState().gridCols).toBe(24);
      expect(useTacticalStore.getState().gridRows).toBe(16);

      const valeros = villageScenario.participants.find((p) => p.id === 'hero_valeros')!;
      valeros.position = [5.0, 5.0];
      valeros.actions_budget.movement_remaining_ft = 300;

      // Move directly to the exact bottom-right boundary: (24-1)*5 = 115ft, (16-1)*5 = 75ft
      const res = await store.moveToken('hero_valeros', 115.0, 75.0);
      expect(res.success).toBe(true);

      const updatedParticipant = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
      // Crucial assertion: Token position MUST be exactly [115, 75] and NOT rolled back or clamped to 55ft/35ft
      expect(updatedParticipant.position).toEqual([115.0, 75.0]);
      expect(updatedParticipant.position![0]).toBeGreaterThan(55);
      expect(updatedParticipant.position![1]).toBeGreaterThan(35);
    });

    it('1.2 clamps out-of-bounds attempts on 24x16 to (115, 75) without reverting', async () => {
      const store = useTacticalStore.getState();
      store.setScene(villageScenario);
      store.setSceneMode('combat');

      const valeros = villageScenario.participants.find((p) => p.id === 'hero_valeros')!;
      valeros.position = [100.0, 60.0];
      valeros.actions_budget.movement_remaining_ft = 300;

      // Target far beyond grid: (130, 95)
      const resOver = await store.moveToken('hero_valeros', 130.0, 95.0);
      expect(resOver.success).toBe(true);

      let p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([115.0, 75.0]);

      // Target massive coordinates: (500, 300)
      const resMassive = await store.moveToken('hero_valeros', 500.0, 300.0);
      expect(resMassive.success).toBe(true);
      p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([115.0, 75.0]);

      // Target negative coordinates: (-25, -40) -> clamps to (0, 0)
      const resNeg = await store.moveToken('hero_valeros', -25.0, -40.0);
      expect(resNeg.success).toBe(true);
      p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([0.0, 0.0]);
    });

    it('1.3 traverses all 4 extreme corners of 24x16 grid successfully', async () => {
      const store = useTacticalStore.getState();
      store.setScene(villageScenario);
      store.setSceneMode('combat');

      const valeros = villageScenario.participants.find((p) => p.id === 'hero_valeros')!;
      valeros.position = [0.0, 0.0];
      valeros.actions_budget.movement_remaining_ft = 1000;

      // Corner 1: Top-Right (115, 0)
      let res = await store.moveToken('hero_valeros', 115.0, 0.0);
      expect(res.success).toBe(true);
      let p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([115.0, 0.0]);

      // Corner 2: Bottom-Right (115, 75)
      res = await store.moveToken('hero_valeros', 115.0, 75.0);
      expect(res.success).toBe(true);
      p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([115.0, 75.0]);

      // Corner 3: Bottom-Left (0, 75)
      res = await store.moveToken('hero_valeros', 0.0, 75.0);
      expect(res.success).toBe(true);
      p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([0.0, 75.0]);

      // Corner 4: Top-Left (0, 0)
      res = await store.moveToken('hero_valeros', 0.0, 0.0);
      expect(res.success).toBe(true);
      p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([0.0, 0.0]);
    });

    it('1.4 preserves continuous fractional precision near 24x16 boundaries', async () => {
      const store = useTacticalStore.getState();
      store.setScene(villageScenario);
      store.setSceneMode('combat');

      const valeros = villageScenario.participants.find((p) => p.id === 'hero_valeros')!;
      valeros.position = [100.0, 60.0];
      valeros.actions_budget.movement_remaining_ft = 100;

      // Valid sub-grade coordinate 0.3ft before border: (114.7, 74.4)
      const res = await store.moveToken('hero_valeros', 114.7, 74.4);
      expect(res.success).toBe(true);
      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([114.7, 74.4]);
    });

    it('1.5 legacy scenes without grid_cols continue clamping to (55, 35) preserving backward compatibility', async () => {
      const store = useTacticalStore.getState();

      const legacyScene: LivingScene = {
        ...villageScenario,
        scene_id: 'legacy_mock',
        title: 'Legacy Scene',
        grid_cols: undefined,
        grid_rows: undefined,
        cell_size: undefined,
        participants: [
          {
            ...villageScenario.participants[0],
            id: 'legacy_hero',
            name: 'Old Hero',
            position: [10.0, 10.0],
            actions_budget: {
              ...villageScenario.participants[0].actions_budget,
              movement_remaining_ft: 100,
            },
          },
        ],
        obstacles: [],
      };

      store.setScene(legacyScene);
      store.setSceneMode('combat');
      expect(useTacticalStore.getState().gridCols).toBe(12);
      expect(useTacticalStore.getState().gridRows).toBe(8);

      // Attempting to move to 115, 75 on a legacy 12x8 scene clamps to (55, 35)
      const res = await store.moveToken('legacy_hero', 115.0, 75.0);
      expect(res.success).toBe(true);
      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'legacy_hero')!;
      expect(p.position).toEqual([55.0, 35.0]);
    });

    it('1.6 handles boundary micro-movements beyond edge without moving or throwing', async () => {
      const store = useTacticalStore.getState();
      store.setScene(villageScenario);
      store.setSceneMode('combat');

      const valeros = villageScenario.participants.find((p) => p.id === 'hero_valeros')!;
      valeros.position = [115.0, 75.0];
      valeros.actions_budget.movement_remaining_ft = 30;

      // Micro-move beyond corner: (115.2, 75.2) -> clamps to (115.0, 75.0) which equals curX, curY
      const res = await store.moveToken('hero_valeros', 115.2, 75.2);
      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'hero_valeros')!;
      expect(p.position).toEqual([115.0, 75.0]);
      // Budget was not deducted because token did not move
      expect(p.actions_budget.movement_remaining_ft).toBe(30);
    });
  });

  // =========================================================================
  // 2. Extreme Corner Moves on 30x20 Grid & Boundary Clamping
  // =========================================================================
  describe('2. Extreme Corner Moves on 30x20 Grid (Boss Lair)', () => {
    it('2.1 moves token to extreme corner (145, 95) ft on 30x20 grid', async () => {
      const store = useTacticalStore.getState();
      store.setScene(bossLairScenario);
      store.setSceneMode('combat');

      expect(useTacticalStore.getState().gridCols).toBe(30);
      expect(useTacticalStore.getState().gridRows).toBe(20);

      const malakor = bossLairScenario.participants.find((p) => p.id === 'boss_malakor')!;
      malakor.position = [50.0, 50.0];
      malakor.actions_budget.movement_remaining_ft = 300;

      // Move directly to exact bottom-right boundary: (30-1)*5 = 145ft, (20-1)*5 = 95ft
      const res = await store.moveToken('boss_malakor', 145.0, 95.0);
      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'boss_malakor')!;
      expect(p.position).toEqual([145.0, 95.0]);
      expect(p.position![0]).toBeGreaterThan(115);
      expect(p.position![1]).toBeGreaterThan(75);
    });

    it('2.2 clamps out-of-bounds coordinates to (145, 95) on 30x20', async () => {
      const store = useTacticalStore.getState();
      store.setScene(bossLairScenario);
      store.setSceneMode('combat');

      const malakor = bossLairScenario.participants.find((p) => p.id === 'boss_malakor')!;
      malakor.position = [130.0, 80.0];
      malakor.actions_budget.movement_remaining_ft = 300;

      // Target far beyond grid: (180, 130)
      const res = await store.moveToken('boss_malakor', 180.0, 130.0);
      expect(res.success).toBe(true);

      let p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'boss_malakor')!;
      expect(p.position).toEqual([145.0, 95.0]);

      // Move along right edge to top-right corner: (145, -50) -> clamps to (145, 0)
      const resTR = await store.moveToken('boss_malakor', 145.0, -50.0);
      expect(resTR.success).toBe(true);
      p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'boss_malakor')!;
      expect(p.position).toEqual([145.0, 0.0]);

      // Move along top edge to bottom-left corner: (-30, 95) -> clamps to (0, 95)
      const resBL = await store.moveToken('boss_malakor', -30.0, 95.0);
      expect(resBL.success).toBe(true);
      p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'boss_malakor')!;
      expect(p.position).toEqual([0.0, 95.0]);
    });

    it('2.3 preserves fractional coordinates near 30x20 boundaries', async () => {
      const store = useTacticalStore.getState();
      store.setScene(bossLairScenario);
      store.setSceneMode('combat');

      const malakor = bossLairScenario.participants.find((p) => p.id === 'boss_malakor')!;
      malakor.position = [140.0, 90.0];
      malakor.actions_budget.movement_remaining_ft = 100;

      // Fractional coordinate (144.8, 94.6)
      const res = await store.moveToken('boss_malakor', 144.8, 94.6);
      expect(res.success).toBe(true);

      const p = useTacticalStore.getState().scene!.participants.find((x) => x.id === 'boss_malakor')!;
      expect(p.position).toEqual([144.8, 94.6]);
    });

    it('2.4 rejects move to boundary corner when occupied by a solid obstacle on 30x20', async () => {
      const store = useTacticalStore.getState();
      const customBossScene: LivingScene = {
        ...bossLairScenario,
        obstacles: [
          ...bossLairScenario.obstacles,
          {
            id: 'obs_corner_pillar',
            name: 'Pilar do Canto',
            obstacle_type: 'cover',
            x: 145,
            y: 95,
            radius_ft: 5,
            mechanical_effect: 'Bloqueio total',
            blocks_movement: true,
            blocks_sight: true,
            cover: 'full',
          },
        ],
      };

      store.setScene(customBossScene);
      store.setSceneMode('combat');

      const malakor = customBossScene.participants.find((p) => p.id === 'boss_malakor')!;
      malakor.position = [135.0, 85.0];
      malakor.actions_budget.movement_remaining_ft = 100;

      const res = await store.moveToken('boss_malakor', 145.0, 95.0);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Célula intransponível.');
    });
  });

  // =========================================================================
  // 3. Tactical Halos Calculation on 24x16 and 30x20
  // =========================================================================
  describe('3. Tactical Halos Calculation on 24x16 and 30x20 Grids', () => {
    it('3.1 calculates tactical halos expanding well into columns > 11 and rows > 7 on 24x16', () => {
      // Origin at (60, 40) ft -> cell (12, 8). This is already outside the legacy 12x8 grid!
      const originX = 60;
      const originY = 40;
      const normalSpeedFt = 30; // 6 cells
      const dashSpeedFt = 60;   // 12 cells

      const halos = calculateTacticalHalos(originX, originY, normalSpeedFt, dashSpeedFt, [], 24, 16);

      // Verify origin cell exists
      expect(halos.distances.get('12,8')).toBe(0);
      expect(halos.normalCells.has('12,8')).toBe(true);

      // Collect all gx and gy in halos
      const gxs = new Set<number>();
      const gys = new Set<number>();

      let countColAbove11 = 0;
      let countRowAbove7 = 0;

      halos.dashCells.forEach((key) => {
        const [gx, gy] = key.split(',').map(Number);
        gxs.add(gx);
        gys.add(gy);
        if (gx > 11) countColAbove11++;
        if (gy > 7) countRowAbove7++;
      });

      // Assert that halos extensively cover columns > 11 and rows > 7
      expect(countColAbove11).toBeGreaterThan(50);
      expect(countRowAbove7).toBeGreaterThan(50);

      // Check max and min bounds
      const maxGx = Math.max(...Array.from(gxs));
      const minGx = Math.min(...Array.from(gxs));
      const maxGy = Math.max(...Array.from(gys));
      const minGy = Math.min(...Array.from(gys));

      // With 60ft dash from col 12, gx should reach up to min(23, 12 + 12) = 23 (edge of 24x16)
      expect(maxGx).toBe(23);
      expect(minGx).toBeLessThanOrEqual(6);
      // gy from 8 should reach up to min(15, 8 + 12) = 15 (edge of 24x16)
      expect(maxGy).toBe(15);
      expect(minGy).toBeLessThanOrEqual(2);

      // Crucial: No cells should exceed 24x16 boundaries
      halos.dashCells.forEach((key) => {
        const [gx, gy] = key.split(',').map(Number);
        expect(gx).toBeGreaterThanOrEqual(0);
        expect(gx).toBeLessThan(24);
        expect(gy).toBeGreaterThanOrEqual(0);
        expect(gy).toBeLessThan(16);
      });
    });

    it('3.2 calculates tactical halos reaching col 29 and row 19 on 30x20', () => {
      // Origin at (110, 70) ft -> cell (22, 14)
      const originX = 110;
      const originY = 70;
      const normalSpeedFt = 35; // 7 cells
      const dashSpeedFt = 70;   // 14 cells

      const halos = calculateTacticalHalos(originX, originY, normalSpeedFt, dashSpeedFt, [], 30, 20);

      expect(halos.distances.get('22,14')).toBe(0);

      // Check reaching rightmost column 29 (AD) and bottommost row 19
      expect(halos.dashCells.has('29,14')).toBe(true);
      expect(halos.dashCells.has('22,19')).toBe(true);
      expect(halos.dashCells.has('29,19')).toBe(true);

      // Verify no cell exceeds 30 cols or 20 rows
      halos.dashCells.forEach((key) => {
        const [gx, gy] = key.split(',').map(Number);
        expect(gx).toBeGreaterThanOrEqual(0);
        expect(gx).toBeLessThan(30);
        expect(gy).toBeGreaterThanOrEqual(0);
        expect(gy).toBeLessThan(20);
      });
    });

    it('3.3 findDijkstraHalos tracks cameFrom across enlarged 24x16 grid', () => {
      const originX = 60;
      const originY = 40;
      const halos = findDijkstraHalos(originX, originY, 30, 60, [], 24, 16);

      // Verify path parentage exists for cells far outside 12x8
      expect(halos.cameFrom.has('18,12')).toBe(true);
      const parent = halos.cameFrom.get('18,12');
      expect(parent).toBeDefined();

      const [pgx, pgy] = parent!.split(',').map(Number);
      expect(Math.abs(pgx - 18)).toBeLessThanOrEqual(1);
      expect(Math.abs(pgy - 12)).toBeLessThanOrEqual(1);
    });

    it('3.4 useTacticalStore recomputeHalos populates cells in cols > 11 and rows > 7', () => {
      const store = useTacticalStore.getState();
      store.setScene(villageScenario);
      store.setSceneMode('combat');

      const valeros = villageScenario.participants.find((p) => p.id === 'hero_valeros')!;
      valeros.position = [65.0, 45.0]; // cell (13, 9)
      valeros.actions_budget.movement_remaining_ft = 30;

      store.setActiveTurnTokenId('hero_valeros');
      store.recomputeHalos();

      const halos = useTacticalStore.getState().halos;
      expect(halos).not.toBeNull();
      expect(halos!.distances.get('13,9')).toBe(0);

      // Cells adjacent to (13, 9) must be present in normalCells
      expect(halos!.normalCells.has('14,9')).toBe(true);
      expect(halos!.normalCells.has('13,10')).toBe(true);
      expect(halos!.normalCells.has('15,10')).toBe(true);

      // Count normal cells with gx > 11 and gy > 7
      let countExtended = 0;
      halos!.normalCells.forEach((key) => {
        const [gx, gy] = key.split(',').map(Number);
        if (gx > 11 && gy > 7) countExtended++;
      });
      expect(countExtended).toBeGreaterThan(10);
    });

    it('3.5 renders HalosLayer on 24x16 and 30x20 and contains rects beyond column 11 and row 7', () => {
      // 24x16 scene halos at (60, 40)
      const halos24 = calculateTacticalHalos(60, 40, 30, 60, [], 24, 16);
      const html24 = renderToStaticMarkup(
        React.createElement(HalosLayer, {
          cellSize: 36,
          gridCols: 24,
          gridRows: 16,
          halos: halos24,
          sceneMode: 'combat',
        })
      );

      // Verify that Rects with x >= 12*36 = 432 and y >= 8*36 = 288 are rendered in the HTML markup
      expect(html24).toContain('x="433"'); // (12 * 36) + 1
      expect(html24).toContain('y="289"'); // (8 * 36) + 1

      // 30x20 scene halos at (100, 60)
      const halos30 = calculateTacticalHalos(100, 60, 35, 70, [], 30, 20);
      const html30 = renderToStaticMarkup(
        React.createElement(HalosLayer, {
          cellSize: 36,
          gridCols: 30,
          gridRows: 20,
          halos: halos30,
          sceneMode: 'combat',
        })
      );
      // Col 25 * 36 + 1 = 901
      expect(html30).toContain('x="901"');
    });
  });

  // =========================================================================
  // 4. Long-Range Detour Pathfinding Across 24x16/30x20 Around Barriers
  // =========================================================================
  describe('4. Long-Range Detour Pathfinding Across 24x16/30x20 Around Barriers', () => {
    it('4.1 navigates long-range detour in 24x16 from (5, 5) to (110, 70) around a vertical barrier', () => {
      // Barrier: a solid vertical wall at column 12 (x=60 ft), spanning rows 0 to 11 (y=0..55 ft).
      // The passage is open only at rows 12..15 (y=60..75 ft).
      const verticalWall: TacticalObstacle = {
        id: 'barrier_wall_col12',
        name: 'Great Wall of Col 12',
        x: 60,
        y: 0,
        radius_ft: 60, // spans originGx=12, originGy=0, dx=0..12, dy=0..12
        mechanical_effect: 'Bloqueio total',
        blocks_movement: true,
        blocks_sight: true,
        cover: 'full',
        obstacle_type: 'cover',
      };

      const obstacles: TacticalObstacle[] = [verticalWall];

      // Direct line between (5, 5) and (110, 70) passes right through x=60 around y=40, which hits the wall!
      expect(isLineOfSightClear(5, 5, 110, 70, obstacles)).toBe(false);

      // Invoke detour pathfinding across 24x16 grid
      const result = findShortestDetourPath(5, 5, 110, 70, obstacles, 24, 16);

      expect(result.pathFound).toBe(true);
      expect(result.waypoints.length).toBeGreaterThanOrEqual(2);

      // Start and end waypoints match exact request
      expect(result.waypoints[0]).toEqual([5, 5]);
      expect(result.waypoints[result.waypoints.length - 1]).toEqual([110, 70]);

      // Waypoints must successfully contour around the wall: intermediate points must pass through the gap
      // (either south of the wall at y >= 60, or clear of x=60..120)
      const directEuclidean = Math.round(Math.hypot(110 - 5, 70 - 5) * 10) / 10;
      expect(result.totalCostFt).toBeGreaterThan(directEuclidean);

      // Ensure NO waypoint lies inside the solid obstacle
      result.waypoints.forEach(([wx, wy]) => {
        const wgx = Math.floor(wx / 5);
        const wgy = Math.floor(wy / 5);
        const inWall = wgx >= 12 && wgx < 24 && wgy >= 0 && wgy < 12;
        expect(inWall).toBe(false);
      });
    });

    it('4.2 navigates long-range detour in 30x20 from (10, 85) to (140, 10) around a horizontal fortress wall', () => {
      // Horizontal fortress wall at row 10 (y=50), spanning columns 0 to 24 (x=0..120 ft)
      // The only pass is at columns 25..29 (x=125..145 ft).
      const obstacles: TacticalObstacle[] = [];
      for (let c = 0; c < 25; c++) {
        obstacles.push({
          id: `wall_${c}`,
          name: `Wall Segment ${c}`,
          x: c * 5,
          y: 50,
          radius_ft: 5,
          mechanical_effect: 'Bloqueio total',
          blocks_movement: true,
          blocks_sight: true,
          cover: 'full',
          obstacle_type: 'cover',
        });
      }

      // Start at (10, 85) [below wall], Target at (140, 10) [above wall, far right]
      expect(isLineOfSightClear(10, 85, 140, 10, obstacles)).toBe(false);

      const result = findShortestDetourPath(10, 85, 140, 10, obstacles, 30, 20);

      expect(result.pathFound).toBe(true);
      expect(result.waypoints[0]).toEqual([10, 85]);
      expect(result.waypoints[result.waypoints.length - 1]).toEqual([140, 10]);

      // Verify that the path routed rightward through the gap at col >= 25 (x >= 125 ft)
      const reachedGap = result.waypoints.some(([x, _y]) => x >= 125);
      expect(reachedGap).toBe(true);

      expect(Number.isFinite(result.totalCostFt)).toBe(true);
      expect(result.totalCostFt).toBeGreaterThan(0);
    });

    it('4.3 fails gracefully when destination on enlarged map is completely surrounded by walls', () => {
      // Create an impenetrable room in 24x16 at cols 20..22, rows 12..14
      const obstacles: TacticalObstacle[] = [];
      for (let gx = 19; gx <= 23; gx++) {
        for (let gy = 11; gy <= 15; gy++) {
          if (gx === 19 || gx === 23 || gy === 11 || gy === 15) {
            obstacles.push({
              id: `room_wall_${gx}_${gy}`,
              name: 'Room Wall',
              x: gx * 5,
              y: gy * 5,
              radius_ft: 5,
              mechanical_effect: 'Bloqueio total',
              blocks_movement: true,
              blocks_sight: true,
              cover: 'full',
              obstacle_type: 'cover',
            });
          }
        }
      }

      // Target (105, 65) is inside the sealed room (gx=21, gy=13)
      const result = findShortestDetourPath(10, 10, 105, 65, obstacles, 24, 16);
      expect(result.pathFound).toBe(false);
      expect(result.waypoints).toHaveLength(0);
      expect(result.totalCostFt).toBe(Infinity);
    });

    it('4.4 executes long-range detour move in useTacticalStore and correctly deducts budget', async () => {
      const store = useTacticalStore.getState();

      // Custom 24x16 scene with a barrier in the center
      const testObstacle: SceneObstacle = {
        id: 'center_wall',
        name: 'Center Divide',
        x: 50,
        y: 0,
        radius_ft: 50, // spans x=50..100, y=0..50
        mechanical_effect: 'Bloqueio total',
        blocks_movement: true,
        blocks_sight: true,
        cover: 'full',
        obstacle_type: 'cover',
      };

      const customScene: LivingScene = {
        ...villageScenario,
        scene_id: 'custom_24x16',
        title: 'Custom Enlarged Scene',
        grid_cols: 24,
        grid_rows: 16,
        cell_size: 36,
        participants: [
          {
            ...villageScenario.participants[0],
            id: 'runner',
            name: 'Speedy Scout',
            position: [10.0, 10.0],
            actions_budget: {
              ...villageScenario.participants[0].actions_budget,
              movement_remaining_ft: 300,
            },
          },
        ],
        obstacles: [testObstacle],
      };

      store.setScene(customScene);
      store.setSceneMode('combat');
      store.setActiveTurnTokenId('runner');

      // Move from (10, 10) to (110, 70) around center_wall
      const res = await store.moveToken('runner', 110.0, 70.0);
      expect(res.success).toBe(true);

      const runner = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'runner')!;
      expect(runner.position).toEqual([110.0, 70.0]);

      // Direct Euclidean distance is Math.hypot(110-10, 70-10) = 116.6ft.
      // Contouring around center divide costs ~121.6 - 121.9ft (depending on spline curvature). Remaining budget is ~178.1 - 178.4ft.
      const directEuclidean = Math.hypot(110 - 10, 70 - 10);
      expect(runner.actions_budget.movement_remaining_ft).toBeLessThan(300 - directEuclidean);
      expect(runner.actions_budget.movement_remaining_ft).toBeCloseTo(178.1, 0);
    });

    it('4.5 supports exact grid border coordinate (cols * 5, rows * 5) in findShortestDetourPath', () => {
      // 24 cols * 5 = 120 ft, 16 rows * 5 = 80 ft
      const result = findShortestDetourPath(0, 0, 120, 80, [], 24, 16);
      expect(result.pathFound).toBe(true);
      expect(result.waypoints[0]).toEqual([0, 0]);
      expect(result.waypoints[1]).toEqual([120, 80]);
      expect(result.totalCostFt).toBeCloseTo(Math.hypot(120, 80), 1);
    });
  });

  // =========================================================================
  // 5. Grid Column Labels from Col 0 to Col 50 (and Beyond)
  // =========================================================================
  describe('5. Grid Column Labels (0 to 50+ Bi-alphabetic Sequence)', () => {
    it('5.1 verifies standard single letter columns 0..25 (A..Z)', () => {
      const expected = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      for (let i = 0; i < 26; i++) {
        expect(getGridColumnLabel(i)).toBe(expected[i]);
      }
    });

    it('5.2 verifies multi-letter columns 26..51 (AA..AZ)', () => {
      expect(getGridColumnLabel(26)).toBe('AA');
      expect(getGridColumnLabel(27)).toBe('AB');
      expect(getGridColumnLabel(28)).toBe('AC');
      expect(getGridColumnLabel(29)).toBe('AD'); // 30th column of 30x20 boss map!
      expect(getGridColumnLabel(30)).toBe('AE');
      expect(getGridColumnLabel(40)).toBe('AO');
      expect(getGridColumnLabel(50)).toBe('AY');
      expect(getGridColumnLabel(51)).toBe('AZ');
    });

    it('5.3 verifies multi-letter columns 52..77 (BA..BZ)', () => {
      expect(getGridColumnLabel(52)).toBe('BA');
      expect(getGridColumnLabel(53)).toBe('BB');
      expect(getGridColumnLabel(76)).toBe('BY');
      expect(getGridColumnLabel(77)).toBe('BZ');
    });

    it('5.4 verifies columns 78..103 (CA..CZ)', () => {
      expect(getGridColumnLabel(78)).toBe('CA');
      expect(getGridColumnLabel(103)).toBe('CZ');
    });

    it('5.5 exhaustively tests sequence 0..52 for uniqueness, valid ASCII uppercase, and no invalid offsets', () => {
      const seen = new Set<string>();

      for (let col = 0; col <= 52; col++) {
        const label = getGridColumnLabel(col);

        // Label must not be empty
        expect(label.length).toBeGreaterThanOrEqual(1);
        expect(label.length).toBeLessThanOrEqual(2);

        // Label must contain only uppercase A-Z characters
        expect(/^[A-Z]+$/.test(label)).toBe(true);

        // Every column label must be distinct
        expect(seen.has(label)).toBe(false);
        seen.add(label);
      }

      expect(seen.size).toBe(53);
    });

    it('5.6 renders GridLayer for 30x20 grid with column header AD and coordinate watermarks', () => {
      const html = renderToStaticMarkup(
        React.createElement(GridLayer, {
          cols: 30,
          rows: 20,
          cellSize: 36,
          showCoordinates: true,
          showCellWatermarks: true,
        })
      );

      // Verify that column label AD (col 29) is rendered in static Konva markup
      expect(html).toContain('AD');
      // Verify that row 20 is rendered
      expect(html).toContain('20');
    });
  });
});
