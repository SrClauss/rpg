/**
 * Challenger M3.2 Adversarial Detour & Network Sync Stress Test Suite
 * Location: src/__tests__/chal2_m3_detour_real_scenarios_stress.test.tsx
 *
 * Empirical verification of:
 * 1. Demo Scenarios Detour Navigation with Real Obstacles:
 *    - ambush.ts: Oak Tree ('obs_tree_1' at 30, 15) and Boulder ('obs_rocks' at 25, 30)
 *    - bossLair.ts: Obsidian Pillars ('obs_pillar_1' at 30, 10 and 'obs_pillar_2' at 30, 30)
 *    - village.ts: Stone Fountain/Well ('obs_well' at 20, 20) and Market Stalls ('obs_market_stall' at 35, 25)
 * 2. Detour Drag Ruler Feedback in EffectsLayer.tsx:
 *    - Multi-point waypoints polyline matches the detour path geometry
 *    - Distance in label equals detour totalCostFt
 *    - Obstacle, Dash, and Exceeded status feedback
 * 3. Client-Server Synchronization:
 *    - Local optimistic update deducts detour cost
 *    - Backend response reconciles budget correctly using Math.min
 *    - Rollback upon network / server rejection
 */

import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// Mock Konva and react-konva for headless Node environment
vi.mock('konva', () => {
  return {
    default: {
      Animation: class {
        start() {}
        stop() {}
      },
    },
    Animation: class {
      start() {}
      stop() {}
    },
  };
});

vi.mock('react-konva', () => {
  const MockLayer = ({ children, listening, id, name, ...rest }: any) =>
    React.createElement('mock-layer', { id, name, listening: listening !== false ? 'true' : 'false', ...rest }, children);
  const MockGroup = ({ children, listening, id, name, ...rest }: any) =>
    React.createElement('mock-group', { id, name, listening: listening !== false ? 'true' : 'false', ...rest }, children);
  const MockRect = (props: any) => React.createElement('mock-rect', props);
  const MockCircle = (props: any) => React.createElement('mock-circle', props);
  const MockArrow = (props: any) => React.createElement('mock-arrow', props);
  const MockText = (props: any) => React.createElement('mock-text', props, props.text);

  return {
    Layer: MockLayer,
    Group: MockGroup,
    Rect: MockRect,
    Circle: MockCircle,
    Arrow: MockArrow,
    Text: MockText,
  };
});

import { useTacticalStore } from '../store/useTacticalStore';
import { EffectsLayer } from '../canvas/layers/EffectsLayer';
import {
  findShortestDetourPath,
  isPointInsideSolidObstacle,
  segmentIntersectsSolidObstacle,
} from '../canvas/utils/pathfinding';
import { feetToPixelCenter } from '../canvas/utils/coordinates';
import { ambushScenario } from '../scenarios/ambush';
import { bossLairScenario } from '../scenarios/bossLair';
import { villageScenario } from '../scenarios/village';
import { apiClient } from '../api/client';
import { GRID_COLS, GRID_ROWS } from '../types';

describe('Challenger M3.2: Adversarial Detour Navigation & Network Sync Stress', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useTacticalStore.setState({
      activeRuler: null,
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      scene: null,
      halos: null,
      pendingMove: null,
      eventLogs: [],
      sceneMode: 'combat',
    });
  });

  // =========================================================================
  // 1. Real Demo Scenarios Detour Pathfinding
  // =========================================================================
  describe('1. Real Demo Scenarios Detour Pathfinding', () => {
    describe('1.1 Forest Ambush (ambush.ts) Obstacle Detours', () => {
      const oakTree = ambushScenario.obstacles.find((o) => o.id === 'obs_tree_1')!;
      const boulder = ambushScenario.obstacles.find((o) => o.id === 'obs_rocks')!;
      const bushes = ambushScenario.obstacles.find((o) => o.id === 'obs_bushes')!;

      it('confirms ambush scenario obstacles exist and have correct blocking attributes', () => {
        expect(oakTree).toBeDefined();
        expect(oakTree.x).toBe(30);
        expect(oakTree.y).toBe(15);
        expect(oakTree.blocks_movement).toBe(true);

        expect(boulder).toBeDefined();
        expect(boulder.x).toBe(25);
        expect(boulder.y).toBe(30);
        expect(boulder.blocks_movement).toBe(true);

        expect(bushes).toBeDefined();
        expect(bushes.obstacle_type).toBe('difficult_terrain');
        expect(bushes.blocks_movement).toBe(false);
      });

      it('routes around oak tree (obs_tree_1 at 30, 15) when moving horizontally across it', () => {
        // Direct line from (20, 15) to (40, 15) passes through oak tree at (30, 15)
        const isBlocked = segmentIntersectsSolidObstacle(20, 15, 40, 15, ambushScenario.obstacles);
        expect(isBlocked).toBe(true);

        const detour = findShortestDetourPath(
          20,
          15,
          40,
          15,
          ambushScenario.obstacles,
          GRID_COLS,
          GRID_ROWS
        );

        expect(detour.pathFound).toBe(true);
        // Direct Euclidean distance is 20ft; detour must take longer route
        expect(detour.totalCostFt).toBeGreaterThan(20);
        expect(detour.waypoints.length).toBeGreaterThanOrEqual(3);
        expect(detour.waypoints[0]).toEqual([20, 15]);
        expect(detour.waypoints[detour.waypoints.length - 1]).toEqual([40, 15]);

        // None of the waypoints may land inside the solid oak tree cell (6, 3)
        for (const [wx, wy] of detour.waypoints) {
          expect(isPointInsideSolidObstacle(wx, wy, [oakTree])).toBe(false);
        }
      });

      it('routes around boulder (obs_rocks at 25, 30) when moving vertically across it', () => {
        // Direct line from (25, 20) to (25, 35) passes through boulder at (25, 30)
        const isBlocked = segmentIntersectsSolidObstacle(25, 20, 25, 35, ambushScenario.obstacles);
        expect(isBlocked).toBe(true);

        const detour = findShortestDetourPath(
          25,
          20,
          25,
          35,
          ambushScenario.obstacles,
          GRID_COLS,
          GRID_ROWS
        );

        expect(detour.pathFound).toBe(true);
        // Direct Euclidean distance is 15ft; detour must take longer route
        expect(detour.totalCostFt).toBeGreaterThan(15);
        expect(detour.waypoints[0]).toEqual([25, 20]);
        expect(detour.waypoints[detour.waypoints.length - 1]).toEqual([25, 35]);

        // Waypoints must avoid boulder cell
        for (const [wx, wy] of detour.waypoints) {
          expect(isPointInsideSolidObstacle(wx, wy, [boulder])).toBe(false);
        }
      });

      it('rejects move if target lies directly inside oak tree or boulder', () => {
        const intoTree = findShortestDetourPath(20, 15, 30, 15, ambushScenario.obstacles);
        expect(intoTree.pathFound).toBe(false);
        expect(intoTree.totalCostFt).toBe(Infinity);

        const intoBoulder = findShortestDetourPath(25, 20, 25, 30, ambushScenario.obstacles);
        expect(intoBoulder.pathFound).toBe(false);
        expect(intoBoulder.totalCostFt).toBe(Infinity);
      });
    });

    describe('1.2 Boss Lair (bossLair.ts) Obsidian Pillars', () => {
      const pillarNorth = bossLairScenario.obstacles.find((o) => o.id === 'obs_pillar_1')!;
      const pillarSouth = bossLairScenario.obstacles.find((o) => o.id === 'obs_pillar_2')!;
      const lavaChasm = bossLairScenario.obstacles.find((o) => o.id === 'obs_lava_chasm')!;

      it('confirms boss lair obsidian pillars exist and block movement', () => {
        expect(pillarNorth).toBeDefined();
        expect(pillarNorth.x).toBe(30);
        expect(pillarNorth.y).toBe(10);
        expect(pillarNorth.blocks_movement).toBe(true);

        expect(pillarSouth).toBeDefined();
        expect(pillarSouth.x).toBe(30);
        expect(pillarSouth.y).toBe(30);
        expect(pillarSouth.blocks_movement).toBe(true);

        expect(lavaChasm).toBeDefined();
        expect(lavaChasm.blocks_movement).toBe(false);
      });

      it('routes around north obsidian pillar (obs_pillar_1 at 30, 10)', () => {
        // Move from (20, 10) to (40, 10) directly blocked by north pillar
        const blocked = segmentIntersectsSolidObstacle(20, 10, 40, 10, bossLairScenario.obstacles);
        expect(blocked).toBe(true);

        const detour = findShortestDetourPath(
          20,
          10,
          40,
          10,
          bossLairScenario.obstacles,
          GRID_COLS,
          GRID_ROWS
        );

        expect(detour.pathFound).toBe(true);
        expect(detour.totalCostFt).toBeGreaterThan(20);
        expect(detour.waypoints.length).toBeGreaterThanOrEqual(3);
        expect(detour.waypoints[0]).toEqual([20, 10]);
        expect(detour.waypoints[detour.waypoints.length - 1]).toEqual([40, 10]);
      });

      it('routes around south obsidian pillar (obs_pillar_2 at 30, 30)', () => {
        // Move from (20, 30) to (40, 30) directly blocked by south pillar
        const blocked = segmentIntersectsSolidObstacle(20, 30, 40, 30, bossLairScenario.obstacles);
        expect(blocked).toBe(true);

        const detour = findShortestDetourPath(
          20,
          30,
          40,
          30,
          bossLairScenario.obstacles,
          GRID_COLS,
          GRID_ROWS
        );

        expect(detour.pathFound).toBe(true);
        expect(detour.totalCostFt).toBeGreaterThan(20);
        expect(detour.waypoints.length).toBeGreaterThanOrEqual(3);
      });

      it('navigates central corridor between north and south pillars without being blocked', () => {
        // Central corridor along y = 20ft: from (15, 20) to (45, 20)
        // Passes between (30, 10) and (30, 30)
        const detour = findShortestDetourPath(
          15,
          20,
          45,
          20,
          bossLairScenario.obstacles,
          GRID_COLS,
          GRID_ROWS
        );

        expect(detour.pathFound).toBe(true);
        // Central lane is clear line of sight, so direct 30ft
        expect(detour.totalCostFt).toBe(30);
        expect(detour.waypoints).toEqual([
          [15, 20],
          [45, 20],
        ]);
      });
    });

    describe('1.3 Peaceful Village (village.ts) Fountain, Stalls & Houses', () => {
      const well = villageScenario.obstacles.find((o) => o.id === 'obs_well')!;
      const marketStall = villageScenario.obstacles.find((o) => o.id === 'obs_market_stall')!;
      const house1 = villageScenario.obstacles.find((o) => o.id === 'obs_house_1')!;

      it('confirms village obstacles exist and block movement', () => {
        expect(well).toBeDefined();
        expect(well.x).toBe(20);
        expect(well.y).toBe(20);
        expect(well.blocks_movement).toBe(true);

        expect(marketStall).toBeDefined();
        expect(marketStall.x).toBe(35);
        expect(marketStall.y).toBe(25);
        expect(marketStall.blocks_movement).toBe(true);

        expect(house1).toBeDefined();
        expect(house1.radius_ft).toBe(10);
        expect(house1.blocks_movement).toBe(true);
      });

      it('routes around stone well (obs_well at 20, 20)', () => {
        // Move from (10, 20) to (30, 20) blocked by stone well
        const blocked = segmentIntersectsSolidObstacle(10, 20, 30, 20, villageScenario.obstacles);
        expect(blocked).toBe(true);

        const detour = findShortestDetourPath(
          10,
          20,
          30,
          20,
          villageScenario.obstacles,
          GRID_COLS,
          GRID_ROWS
        );

        expect(detour.pathFound).toBe(true);
        expect(detour.totalCostFt).toBeGreaterThan(20);
        expect(detour.waypoints.length).toBeGreaterThanOrEqual(3);
      });

      it('routes around market stall (obs_market_stall at 35, 25)', () => {
        // Move from (35, 15) to (35, 35) blocked by market stall
        const blocked = segmentIntersectsSolidObstacle(35, 15, 35, 35, villageScenario.obstacles);
        expect(blocked).toBe(true);

        const detour = findShortestDetourPath(
          35,
          15,
          35,
          35,
          villageScenario.obstacles,
          GRID_COLS,
          GRID_ROWS
        );

        expect(detour.pathFound).toBe(true);
        expect(detour.totalCostFt).toBeGreaterThan(20);
        expect(detour.waypoints.length).toBeGreaterThanOrEqual(3);
      });

      it('routes around 10ft multi-tile house (obs_house_1 at 10, 10)', () => {
        // Multi-tile house spans x: 10..20, y: 10..20
        // Moving from (5, 15) to (25, 15)
        const detour = findShortestDetourPath(
          5,
          15,
          25,
          15,
          villageScenario.obstacles,
          GRID_COLS,
          GRID_ROWS
        );

        expect(detour.pathFound).toBe(true);
        expect(detour.totalCostFt).toBeGreaterThan(20);
        // Verify path does not enter any cell of house
        for (const [wx, wy] of detour.waypoints) {
          expect(isPointInsideSolidObstacle(wx, wy, [house1])).toBe(false);
        }
      });
    });
  });

  // =========================================================================
  // 2. Detour Drag Ruler Feedback in EffectsLayer.tsx
  // =========================================================================
  describe('2. Detour Drag Ruler Feedback in EffectsLayer.tsx', () => {
    it('2.1 renders Arrow polyline with exact waypoints matching detour path', () => {
      const waypoints: [number, number][] = [
        [10, 10],
        [15, 5],
        [20, 10],
      ];
      const cellSize = 64;

      const markup = renderToStaticMarkup(
        <EffectsLayer
          cellSize={cellSize}
          activeRuler={{
            from: [10, 10],
            to: [20, 10],
            distanceFt: 14.1,
            waypoints,
          }}
          activeTurnTokenId="hero_valeros"
          scene={ambushScenario}
        />
      );

      // Verify Arrow element exists
      expect(markup).toContain('mock-arrow');

      // Calculate expected points array
      const expectedPoints = waypoints.map((wp) => feetToPixelCenter(wp[0], wp[1], cellSize));
      const expectedPointsStr = expectedPoints.flatMap((p) => [p.x, p.y]).join(',');

      expect(markup).toContain(`points="${expectedPointsStr}"`);
    });

    it('2.2 label text displays exact detour distance supplied in ruler.distanceFt', () => {
      const markup = renderToStaticMarkup(
        <EffectsLayer
          cellSize={64}
          activeRuler={{
            from: [20, 15],
            to: [40, 15],
            distanceFt: 24.1,
            waypoints: [
              [20, 15],
              [30, 10],
              [40, 15],
            ],
          }}
          activeTurnTokenId="hero_valeros"
          scene={ambushScenario}
        />
      );

      expect(markup).toContain('24.1 ft');
      expect(markup).toContain('(Normal)');
    });

    it('2.3 dynamically calculates detour distance when ruler.distanceFt is undefined and path intersects solid obstacle', () => {
      // Direct path from (20, 15) to (40, 15) intersects oak tree at (30, 15)
      // When distanceFt is omitted/undefined, EffectsLayer must calculate detour cost
      const markup = renderToStaticMarkup(
        <EffectsLayer
          cellSize={64}
          activeRuler={{
            from: [20, 15],
            to: [40, 15],
            distanceFt: undefined as any,
          }}
          activeTurnTokenId="hero_valeros"
          scene={ambushScenario}
        />
      );

      const expectedDetour = findShortestDetourPath(20, 15, 40, 15, ambushScenario.obstacles);
      expect(expectedDetour.pathFound).toBe(true);

      // Label must contain detour totalCostFt, NOT the straight Euclidean 20 ft
      expect(markup).toContain(`${expectedDetour.totalCostFt} ft`);
      expect(markup).not.toContain('20 ft /');
    });

    it('2.4 displays (Obstáculo) in red when target position lands inside solid obstacle', () => {
      // Oak tree at (30, 15)
      const markup = renderToStaticMarkup(
        <EffectsLayer
          cellSize={64}
          activeRuler={{
            from: [15, 20],
            to: [30, 15],
            distanceFt: undefined as any,
          }}
          activeTurnTokenId="hero_valeros"
          scene={ambushScenario}
        />
      );

      expect(markup).toContain('(Obstáculo)');
      expect(markup).toContain('stroke="#ef4444"');
    });

    it('2.5 displays (Dash) with dashed amber styling when detour cost falls between normal and dash speed', () => {
      // Active hero has 30ft normal speed, 60ft dash speed
      const markup = renderToStaticMarkup(
        <EffectsLayer
          cellSize={64}
          activeRuler={{
            from: [10, 10],
            to: [50, 10],
            distanceFt: 45.0, // > 30ft and <= 60ft
          }}
          activeTurnTokenId="hero_valeros"
          scene={ambushScenario}
        />
      );

      expect(markup).toContain('(Dash)');
      expect(markup).toContain('stroke="#f59e0b"');
      expect(markup).toContain('dash="6,4"');
    });

    it('2.6 displays (Excedido) in red when detour cost exceeds dash speed limit', () => {
      const markup = renderToStaticMarkup(
        <EffectsLayer
          cellSize={64}
          activeRuler={{
            from: [10, 10],
            to: [55, 35],
            distanceFt: 65.5, // > 60ft
          }}
          activeTurnTokenId="hero_valeros"
          scene={ambushScenario}
        />
      );

      expect(markup).toContain('(Excedido)');
      expect(markup).toContain('stroke="#ef4444"');
    });
  });

  // =========================================================================
  // 3. Client-Server Synchronization and Budget Reconciliation
  // =========================================================================
  describe('3. Client-Server Synchronization and Budget Reconciliation', () => {
    it('3.1 local optimistic update deducts exact detour cost from movement_remaining_ft', async () => {
      // Set up ambush scenario in store with hero_valeros on turn
      useTacticalStore.setState({
        scene: ambushScenario,
        sceneMode: 'combat',
        activeTurnTokenId: 'hero_valeros',
        campaignId: 'campaign_alpha',
      });

      // Move from (15, 20) around oak tree to (40, 15)
      // Oak tree at (30, 15) blocks direct line
      const directBlocked = segmentIntersectsSolidObstacle(15, 20, 40, 15, ambushScenario.obstacles);
      expect(directBlocked).toBe(true);

      const detour = findShortestDetourPath(15, 20, 40, 15, ambushScenario.obstacles);
      expect(detour.pathFound).toBe(true);
      expect(detour.totalCostFt).toBeLessThanOrEqual(30); // within 30ft budget

      // Mock backend 200 OK without active_scene
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: undefined,
      } as any);

      const moveRes = await useTacticalStore.getState().moveToken('hero_valeros', 40, 15);
      expect(moveRes.success).toBe(true);

      const hero = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
      expect(hero.position).toEqual([40, 15]);

      const expectedRemaining = Math.max(0, Math.round((30 - detour.totalCostFt) * 10) / 10);
      expect(hero.actions_budget.movement_remaining_ft).toBe(expectedRemaining);
    });

    it('3.2 backend response reconciles budget using Math.min to preserve detour deduction', async () => {
      useTacticalStore.setState({
        scene: ambushScenario,
        sceneMode: 'combat',
        activeTurnTokenId: 'hero_valeros',
        campaignId: 'campaign_alpha',
      });

      // Detour from (15, 20) to (35, 10): blocks around oak tree
      const detour = findShortestDetourPath(15, 20, 35, 10, ambushScenario.obstacles);
      expect(detour.pathFound).toBe(true);
      const detourCost = detour.totalCostFt; // e.g. ~23.5ft
      const localRemaining = Math.max(0, Math.round((30 - detourCost) * 10) / 10);

      // Suppose backend calculates naive straight-line Euclidean distance:
      // Euclidean from (15, 20) to (35, 10) is sqrt(20^2 + 10^2) = 22.36 -> 22.4ft
      // Server remaining budget would be 30 - 22.4 = 7.6ft.
      // But detour cost is larger (say 24.1ft, so localRemaining is 5.9ft).
      // When server returns 7.6ft, store must take Math.min(7.6, 5.9) = 5.9ft!
      const serverBudget = localRemaining + 2.0; // Server naively calculated higher remaining budget

      const mockServerScene = {
        ...ambushScenario,
        participants: ambushScenario.participants.map((p) => {
          if (p.id === 'hero_valeros') {
            return {
              ...p,
              position: [35, 10] as [number, number],
              actions_budget: {
                ...p.actions_budget,
                movement_remaining_ft: serverBudget,
              },
            };
          }
          return p;
        }),
      };

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: mockServerScene,
      } as any);

      const moveRes = await useTacticalStore.getState().moveToken('hero_valeros', 35, 10);
      expect(moveRes.success).toBe(true);

      const hero = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
      // Must preserve the lower localRemaining (5.9ft) instead of overwriting with server's 7.9ft
      expect(hero.actions_budget.movement_remaining_ft).toBe(localRemaining);
      expect(hero.actions_budget.movement_remaining_ft).toBeLessThan(serverBudget);
    });

    it('3.3 backend response adopts server budget when server budget is lower than local budget', async () => {
      useTacticalStore.setState({
        scene: ambushScenario,
        sceneMode: 'combat',
        activeTurnTokenId: 'hero_valeros',
        campaignId: 'campaign_alpha',
      });

      // Detour move
      const detour = findShortestDetourPath(15, 20, 35, 10, ambushScenario.obstacles);
      const localRemaining = Math.max(0, Math.round((30 - detour.totalCostFt) * 10) / 10);

      // Server incurred an additional environmental penalty or opportunity cost (lower budget)
      const stricterServerBudget = Math.max(1, localRemaining - 3.0);

      const mockServerScene = {
        ...ambushScenario,
        participants: ambushScenario.participants.map((p) => {
          if (p.id === 'hero_valeros') {
            return {
              ...p,
              position: [35, 10] as [number, number],
              actions_budget: {
                ...p.actions_budget,
                movement_remaining_ft: stricterServerBudget,
              },
            };
          }
          return p;
        }),
      };

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        success: true,
        active_scene: mockServerScene,
      } as any);

      const moveRes = await useTacticalStore.getState().moveToken('hero_valeros', 35, 10);
      expect(moveRes.success).toBe(true);

      const hero = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
      // Math.min(stricterServerBudget, localRemaining) must adopt stricterServerBudget
      expect(hero.actions_budget.movement_remaining_ft).toBe(stricterServerBudget);
    });

    it('3.4 rolls back optimistic move when backend rejects with server error', async () => {
      useTacticalStore.setState({
        scene: ambushScenario,
        sceneMode: 'combat',
        activeTurnTokenId: 'hero_valeros',
        campaignId: 'campaign_alpha',
      });

      const initialPos = ambushScenario.participants[0].position!;
      const initialBudget = ambushScenario.participants[0].actions_budget.movement_remaining_ft;

      // Mock server 500 rejection
      vi.spyOn(apiClient, 'moveParticipant').mockRejectedValueOnce(
        new Error('HTTP 500: Internal Server Error')
      );

      const moveRes = await useTacticalStore.getState().moveToken('hero_valeros', 35, 10);
      expect(moveRes.success).toBe(false);

      const hero = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
      // Restored back to initial position and budget
      expect(hero.position).toEqual(initialPos);
      expect(hero.actions_budget.movement_remaining_ft).toBe(initialBudget);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });
  });
});
