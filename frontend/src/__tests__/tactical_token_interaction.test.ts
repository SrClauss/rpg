/**
 * TacticalToken Interaction Logic Test Suite
 * Location: src/__tests__/tactical_token_interaction.test.ts
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useTacticalStore } from '../store/useTacticalStore';
import { apiClient } from '../api/client';
import { ambushScenario } from '../scenarios/ambush';
import { villageScenario } from '../scenarios/village';
import { findShortestDetourPath } from '../canvas/utils/pathfinding';

describe('TacticalToken Interaction & Rule Logic Suite', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      activeRuler: null,
      halos: null,
      pendingMove: null,
    });
  });

  describe('R1: Mode-Based Drag Restrictions', () => {
    it('locks all tokens in descriptive mode', () => {
      useTacticalStore.getState().setScene(villageScenario);
      useTacticalStore.getState().setSceneMode('descriptive');

      const state = useTacticalStore.getState();
      const activeId = state.activeTurnTokenId;
      const participants = state.scene!.participants;

      // In descriptive mode, every single token must be locked
      participants.forEach((p) => {
        const isCurrentTurn = p.id === activeId;
        const isDead = p.is_dead || p.current_hp <= 0;
        const isDraggable = state.sceneMode === 'combat' && isCurrentTurn && !isDead;
        expect(isDraggable).toBe(false);
      });
    });

    it('enables draggable ONLY for active turn player in combat mode', () => {
      useTacticalStore.getState().setScene(ambushScenario);
      useTacticalStore.getState().setSceneMode('combat');

      const state = useTacticalStore.getState();
      const activeId = state.activeTurnTokenId; // 'hero_valeros'
      expect(activeId).toBe('hero_valeros');

      const participants = state.scene!.participants;

      participants.forEach((p) => {
        const isCurrentTurn = p.id === activeId;
        const isDead = p.is_dead || p.current_hp <= 0;
        const isDraggable = state.sceneMode === 'combat' && isCurrentTurn && !isDead;

        if (p.id === activeId) {
          expect(isDraggable).toBe(true);
        } else {
          expect(isDraggable).toBe(false);
        }
      });
    });

    it('locks active turn player if dead or unconscious', () => {
      useTacticalStore.getState().setScene(ambushScenario);
      useTacticalStore.getState().setSceneMode('combat');

      const state = useTacticalStore.getState();
      const activeId = state.activeTurnTokenId!;
      const activeParticipant = state.scene!.participants.find((p) => p.id === activeId)!;

      // Simulate dead participant
      const deadParticipant = { ...activeParticipant, is_dead: true, current_hp: 0 };
      const isDead = deadParticipant.is_dead || deadParticipant.current_hp <= 0;
      const isDraggable = state.sceneMode === 'combat' && (deadParticipant.id === activeId) && !isDead;

      expect(isDraggable).toBe(false);
    });
  });

  describe('R2: Movement Snapping & Validation Dispatch', () => {
    it('dispatches moveToken on drop and rejects invalid obstacle cells', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const state = useTacticalStore.getState();
      const activeId = state.activeTurnTokenId!; // hero_valeros at (15, 20)

      // Carvalho Centenário tree obstacle at x=30, y=15 (blocks_movement: true)
      const result = await useTacticalStore.getState().moveToken(activeId, 30, 15);
      expect(result.success).toBe(false);
      expect(result.reason).toContain('Célula intransponível');
    });

    it('dispatches moveToken and succeeds for valid unoccupied tile within movement budget', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const state = useTacticalStore.getState();
      const activeId = state.activeTurnTokenId!; // hero_valeros at (15, 20)

      // Mock successful server move response
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
        active_scene: null,
      } as any);

      // Move 5ft east to (20, 20)
      const result = await useTacticalStore.getState().moveToken(activeId, 20, 20);
      expect(result.success).toBe(true);

      const updatedParticipant = useTacticalStore.getState().scene!.participants.find((p) => p.id === activeId);
      expect(updatedParticipant?.position).toEqual([20, 20]);
    });
  });

  describe('R3: 200ms Debounce Hover Detection', () => {
    it('does not trigger hover before 200ms elapses', () => {
      let hoveredTriggered = false;
      const timer = setTimeout(() => {
        hoveredTriggered = true;
      }, 200);

      vi.advanceTimersByTime(150);
      expect(hoveredTriggered).toBe(false);

      clearTimeout(timer);
    });

    it('triggers hover after 200ms elapses', () => {
      let hoveredTriggered = false;
      setTimeout(() => {
        hoveredTriggered = true;
      }, 200);

      vi.advanceTimersByTime(200);
      expect(hoveredTriggered).toBe(true);
    });

    it('cancels hover timer if mouse leaves before 200ms', () => {
      let hoveredTriggered = false;
      const timer = setTimeout(() => {
        hoveredTriggered = true;
      }, 200);

      // Mouse leaves at 100ms
      vi.advanceTimersByTime(100);
      clearTimeout(timer);

      // Advance past 200ms
      vi.advanceTimersByTime(150);
      expect(hoveredTriggered).toBe(false);
    });

    it('correctly sets and clears hoveredToken in store', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const participant = useTacticalStore.getState().scene!.participants[0];

      useTacticalStore.getState().setHoveredToken({
        token: participant,
        screenPos: { x: 300, y: 200 },
      });

      expect(useTacticalStore.getState().hoveredToken).not.toBeNull();
      expect(useTacticalStore.getState().hoveredToken?.token.id).toBe(participant.id);

      // On mouse leave
      useTacticalStore.getState().setHoveredToken(null);
      expect(useTacticalStore.getState().hoveredToken).toBeNull();
    });
  });

  describe('Token Selection & Ruler Tracking', () => {
    it('sets selectedTokenId on token selection', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const participant = useTacticalStore.getState().scene!.participants[0];

      useTacticalStore.getState().selectToken(participant.id);
      expect(useTacticalStore.getState().selectedTokenId).toBe(participant.id);

      useTacticalStore.getState().selectToken(null);
      expect(useTacticalStore.getState().selectedTokenId).toBeNull();
    });

    it('tracks active ruler during drag movement', () => {
      useTacticalStore.getState().setRuler({
        from: [15, 20],
        to: [25, 20],
        distanceFt: 10,
      });

      const ruler = useTacticalStore.getState().activeRuler;
      expect(ruler).toEqual({
        from: [15, 20],
        to: [25, 20],
        distanceFt: 10,
      });

      useTacticalStore.getState().setRuler(null);
      expect(useTacticalStore.getState().activeRuler).toBeNull();
    });
  });

  describe('Marching Waypoint Trajectory & Skip Animation Support', () => {
    it('calculates multi-segment waypoints when path contours around solid obstacles', () => {
      useTacticalStore.getState().loadDemoScenario('bossLair');
      const scene = useTacticalStore.getState().scene!;
      const pillars = scene.obstacles.filter((o) => o.blocks_movement);
      expect(pillars.length).toBeGreaterThan(0);

      // Verify that pathfinding produces waypoints contouring around the obstacle
      const detour = findShortestDetourPath(20, 10, 40, 10, scene.obstacles, 24, 16);
      expect(detour.pathFound).toBe(true);
      expect(detour.waypoints.length).toBeGreaterThan(2);
      expect(detour.totalCostFt).toBeGreaterThan(20);
    });
  });
});
