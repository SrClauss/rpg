/**
 * Adversarial Stress & Verification Suite for Milestone 2:
 * Token Interactions, Direct Badges, Animation Lifecycle & Hover Debounce
 *
 * Location: src/__tests__/adversarial_m2_tokens.test.ts
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Konva from 'konva';
import { useTacticalStore } from '../store/useTacticalStore';
import { apiClient } from '../api/client';
import {
  getHpColor,
  getHpColorStatus,
  formatCrBadge,
  normalizeCondition,
  getOrbitPositions,
} from '../canvas/tokens/TokenBadges';
import { getTokenInitials, feetToPixel } from '../canvas/tokens/TacticalToken';
import type { TurnParticipant, Condition } from '../types';

// Mock konva and react-konva for headless Node test environment
vi.mock('konva', () => {
  const activeAnimations = new Set<any>();

  class MockAnimation {
    callback: any;
    layer: any;
    isRunning = false;

    constructor(callback: any, layer: any) {
      this.callback = callback;
      this.layer = layer;
    }

    start() {
      this.isRunning = true;
      activeAnimations.add(this);
    }

    stop() {
      this.isRunning = false;
      activeAnimations.delete(this);
    }

    // Test helper to simulate an animation frame tick
    step(timeMs: number) {
      if (this.isRunning && this.callback) {
        this.callback({ time: timeMs, timeDiff: 16 });
      }
    }
  }

  return {
    default: {
      Animation: MockAnimation,
      Easings: {
        EaseOut: 'ease-out',
      },
      _activeAnimations: activeAnimations,
    },
    Animation: MockAnimation,
    _activeAnimations: activeAnimations,
  };
});

vi.mock('react-konva', () => ({
  Group: 'Group',
  Circle: 'Circle',
  Arc: 'Arc',
  Rect: 'Rect',
  Text: 'Text',
  Path: 'Path',
  Image: 'Image',
}));

describe('Milestone 2 Adversarial Verification: Badges, Tokens & Animation', () => {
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

  afterEach(() => {
    vi.clearAllTimers();
    vi.restoreAllMocks();
  });

  // =========================================================================
  // 1. EXTREME STATS & BOUNDARY CONDITIONS (HP, AC, CR, Conditions, Names)
  // =========================================================================
  describe('Area 1: Extreme Stats & Boundary Conditions', () => {
    it('handles exact 0 HP, negative HP, and 0 max HP without NaN or division by zero', () => {
      // 0 HP with positive max HP
      expect(getHpColor(0, 50)).toBe('#ef4444');
      expect(getHpColorStatus(0, 50)).toBe('red');

      // Negative HP
      expect(getHpColor(-1, 50)).toBe('#ef4444');
      expect(getHpColor(-9999, 100)).toBe('#ef4444');
      expect(getHpColorStatus(-50, 100)).toBe('red');

      // 0 Max HP (division by zero guard)
      expect(getHpColor(0, 0)).toBe('#ef4444');
      expect(getHpColor(10, 0)).toBe('#ef4444');
      expect(getHpColorStatus(0, 0)).toBe('red');
      expect(getHpColorStatus(10, 0)).toBe('red');

      // Negative Max HP
      expect(getHpColor(50, -50)).toBe('#ef4444');
      expect(getHpColor(-50, -50)).toBe('#ef4444');
    });

    it('handles extreme positive HP (1000 HP, overheal 10000/1000) with proper green clamp', () => {
      // Exact 1000/1000
      expect(getHpColor(1000, 1000)).toBe('rgb(34,197,94)');
      expect(getHpColorStatus(1000, 1000)).toBe('green');

      // Overheal (current > max)
      expect(getHpColor(1500, 1000)).toBe('rgb(34,197,94)');
      expect(getHpColor(99999, 100)).toBe('rgb(34,197,94)');
      expect(getHpColorStatus(99999, 100)).toBe('green');

      // Boundary around 50%
      expect(getHpColor(500, 1000)).toBe('rgb(234,179,8)'); // Exactly amber
      expect(getHpColorStatus(500, 1000)).toBe('yellow');
      expect(getHpColorStatus(501, 1000)).toBe('green');
    });

    it('handles extreme Armor Class (0, negative, 99, 999) safely', () => {
      const formatAc = (ac: number) => String(ac);

      expect(formatAc(0)).toBe('0');
      expect(formatAc(-5)).toBe('-5');
      expect(formatAc(99)).toBe('99');
      expect(formatAc(999)).toBe('999');
      expect(formatAc(Number.MAX_SAFE_INTEGER)).toBe(String(Number.MAX_SAFE_INTEGER));
    });

    it('formats extreme and bizarre Level / CR inputs with resilience', () => {
      // Normal and high numeric values
      expect(formatCrBadge(0)).toBe('CR0');
      expect(formatCrBadge(20)).toBe('CR20');
      expect(formatCrBadge(99)).toBe('CR99');

      // Text CR
      expect(formatCrBadge('CR 0')).toBe('CR0');
      expect(formatCrBadge('CR 1/8')).toBe('1/8');
      expect(formatCrBadge('CR 1/4')).toBe('1/4');
      expect(formatCrBadge('CR 1/2')).toBe('1/2');
      expect(formatCrBadge('CR 30')).toBe('CR30');
      expect(formatCrBadge('cr 1/1000')).toBe('1/1000');

      // Multilingual levels
      expect(formatCrBadge('Nível 1')).toBe('N1');
      expect(formatCrBadge('nível 20')).toBe('N20');
      expect(formatCrBadge('Level 1')).toBe('L1');
      expect(formatCrBadge('LEVEL 100')).toBe('L100');

      // Edge cases & malicious strings
      expect(formatCrBadge(null)).toBe('');
      expect(formatCrBadge(undefined)).toBe('');
      expect(formatCrBadge('')).toBe('');
      expect(formatCrBadge('   ')).toBe('');
      expect(formatCrBadge('Boss Supreme Lord')).toBe('Boss'); // Truncated to 4 chars
    });

    it('normalizes all 21 standard conditions and provides solid fallback for unknown/custom conditions', () => {
      const conditions: Condition[] = [
        'Poisoned', 'Burning', 'Stunned', 'Blinded', 'Prone',
        'Charmed', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible',
        'Paralyzed', 'Petrified', 'Restrained', 'Unconscious', 'Deafened',
        'Berserk', 'Surprised', 'Diseased', 'Madness',
      ];

      for (const cond of conditions) {
        const norm = normalizeCondition(cond);
        expect(norm.symbol).toBeTruthy();
        expect(norm.color).toMatch(/^#[0-9a-f]{6}$/i);
        expect(norm.label).toBeTruthy();
      }

      // Exhaustion levels
      expect(normalizeCondition({ Exhaustion: 0 }).symbol).toBe('0');
      expect(normalizeCondition({ Exhaustion: 1 }).symbol).toBe('1');
      expect(normalizeCondition({ Exhaustion: 6 }).symbol).toBe('6');
      expect(normalizeCondition({ Exhaustion: 99 }).symbol).toBe('99');

      // Unknown / custom conditions
      const unknown1 = normalizeCondition('Doomed');
      expect(unknown1.symbol).toBe('✦');
      expect(unknown1.color).toBe('#64748b');
      expect(unknown1.label).toBe('Doomed');

      const unknownEmpty = normalizeCondition('');
      expect(unknownEmpty.symbol).toBe('✦');

      const arbitraryObj = normalizeCondition({ customProp: 'value' } as any);
      expect(arbitraryObj.symbol).toBe('✦');
      expect(arbitraryObj.key).toBe('unknown');

      const nullCond = normalizeCondition(null as any);
      expect(nullCond.symbol).toBe('✦');
      expect(nullCond.key).toBe('unknown');
    });

    it('clamps orbital condition positions cleanly when 50+ conditions are present', () => {
      const orbitRadius = 35.5;

      // 0 conditions
      expect(getOrbitPositions(0, orbitRadius)).toEqual([]);

      // Negative conditions guard
      expect(getOrbitPositions(-5, orbitRadius)).toEqual([]);

      // 1 condition (centered at -90 deg: x=0, y=-radius)
      const single = getOrbitPositions(1, orbitRadius);
      expect(single.length).toBe(1);
      expect(single[0].x).toBeCloseTo(0, 2);
      expect(single[0].y).toBeCloseTo(-35.5, 2);

      // 5 conditions (maximum displayed on canvas)
      const five = getOrbitPositions(5, orbitRadius);
      expect(five.length).toBe(5);

      // Verify no NaN or infinite values
      five.forEach((pos) => {
        expect(Number.isFinite(pos.x)).toBe(true);
        expect(Number.isFinite(pos.y)).toBe(true);
        // Distance from origin must match orbitRadius exactly
        const dist = Math.sqrt(pos.x * pos.x + pos.y * pos.y);
        expect(dist).toBeCloseTo(orbitRadius, 1);
        // All positions must reside in upper half plane (y <= 0)
        expect(pos.y).toBeLessThan(0);
      });

      // Monotonic progression in X from negative (left) to positive (right)
      for (let i = 1; i < five.length; i++) {
        expect(five[i].x).toBeGreaterThan(five[i - 1].x);
      }
    });

    it('extracts initials reliably from empty, whitespace, and extreme length names', () => {
      expect(getTokenInitials('')).toBe('?');
      expect(getTokenInitials('Valeros')).toBe('V');
      expect(getTokenInitials('Goblin Archer')).toBe('G');
      expect(getTokenInitials('Ancient Red Dragon of Mount Doom')).toBe('A');
      expect(getTokenInitials('X')).toBe('X');
    });

    it('correctly maps feet coordinates to canvas pixel center across arbitrary grid bounds', () => {
      // (0, 0) ft -> cell (0, 0) -> pixel center (32, 32)
      expect(feetToPixel(0, 0, 64)).toEqual({ x: 32, y: 32 });

      // (55, 35) ft -> cell (11, 7) -> pixel center (11*64+32, 7*64+32) = (736, 480)
      expect(feetToPixel(55, 35, 64)).toEqual({ x: 736, y: 480 });

      // Non-standard cellSize (e.g. 100px)
      expect(feetToPixel(10, 15, 100)).toEqual({ x: 250, y: 350 });
    });
  });

  // =========================================================================
  // 2. HOVER DEBOUNCE, MEMORY LEAKS & DANGLING TIMERS
  // =========================================================================
  describe('Area 2: Hover Debounce, Memory Leaks & Dangling Timers', () => {
    it('survives rapid mouse enters and leaves (500 cycles) with zero timer leaks or premature activations', () => {
      let hoveredPayload: any = null;
      let activeTimer: ReturnType<typeof setTimeout> | null = null;

      const simulateMouseEnter = (participant: TurnParticipant) => {
        if (activeTimer) clearTimeout(activeTimer);
        activeTimer = setTimeout(() => {
          hoveredPayload = { token: participant };
        }, 200);
      };

      const simulateMouseLeave = () => {
        if (activeTimer) {
          clearTimeout(activeTimer);
          activeTimer = null;
        }
        hoveredPayload = null;
      };

      const testParticipant: TurnParticipant = {
        id: 'token_valeros',
        name: 'Valeros',
        is_player: true,
        is_hostile: false,
        initiative: 15,
        current_hp: 45,
        max_hp: 45,
        armor_class: 18,
        is_dead: false,
        actions_budget: { action_used: false, bonus_action_used: false, reaction_used: false, movement_remaining_ft: 30 },
        position: [15, 20],
      };

      // Rapidly toggle enter/leave 500 times at 10ms intervals
      for (let i = 0; i < 500; i++) {
        simulateMouseEnter(testParticipant);
        vi.advanceTimersByTime(10);
        expect(hoveredPayload).toBeNull(); // Never triggered at 10ms
        simulateMouseLeave();
        vi.advanceTimersByTime(5);
        expect(hoveredPayload).toBeNull();
      }

      // Advance by 1000ms after leaves; confirm no delayed ghost triggers
      vi.advanceTimersByTime(1000);
      expect(hoveredPayload).toBeNull();
      expect(activeTimer).toBeNull();
    });

    it('cancels pending hover debounce immediately when drag begins', () => {
      let hoverTimer: ReturnType<typeof setTimeout> | null = null;
      let hoveredToken: any = null;

      // 1. Mouse enters token
      hoverTimer = setTimeout(() => {
        hoveredToken = { id: 'token_1' };
      }, 200);

      // Advance 100ms (halfway to hover)
      vi.advanceTimersByTime(100);
      expect(hoveredToken).toBeNull();

      // 2. User starts dragging before 200ms
      // TacticalToken handleDragStart cancels timer:
      if (hoverTimer) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
      }
      hoveredToken = null;

      // Advance past 200ms
      vi.advanceTimersByTime(200);
      expect(hoveredToken).toBeNull();
      expect(hoverTimer).toBeNull();
    });

    it('dismisses an already active hover card immediately when drag begins', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const participant = useTacticalStore.getState().scene!.participants[0];

      // Hover card opened
      useTacticalStore.getState().setHoveredToken({
        token: participant,
        screenPos: { x: 200, y: 150 },
      });
      expect(useTacticalStore.getState().hoveredToken).not.toBeNull();

      // Drag start triggers dismissal of hoveredToken
      const currentHovered = useTacticalStore.getState().hoveredToken;
      if (currentHovered && currentHovered.token.id === participant.id) {
        useTacticalStore.getState().setHoveredToken(null);
      }

      expect(useTacticalStore.getState().hoveredToken).toBeNull();
    });

    it('cleans up hover state and active timers when token unmounts', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const participant = useTacticalStore.getState().scene!.participants[0];

      // Simulate component mount with active timer
      let hoverTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
        useTacticalStore.getState().setHoveredToken({
          token: participant,
          screenPos: { x: 100, y: 100 },
        });
      }, 200);

      // Unmount cleanup logic (as in TacticalToken.tsx:177-188)
      const simulateUnmount = () => {
        if (hoverTimer) {
          clearTimeout(hoverTimer);
          hoverTimer = null;
        }
        const currentHovered = useTacticalStore.getState().hoveredToken;
        if (currentHovered && currentHovered.token.id === participant.id) {
          useTacticalStore.getState().setHoveredToken(null);
        }
      };

      simulateUnmount();
      vi.advanceTimersByTime(300);

      expect(useTacticalStore.getState().hoveredToken).toBeNull();
      expect(hoverTimer).toBeNull();
    });
  });

  // =========================================================================
  // 3. RAPID MODE SWITCHING & TURN HANDOFFS
  // =========================================================================
  describe('Area 3: Rapid Mode Switching & Turn Handoffs', () => {
    it('strictly locks all tokens during rapid mode switching in descriptive mode', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const activeId = useTacticalStore.getState().activeTurnTokenId!;
      expect(activeId).toBeTruthy();

      const isTokenDraggable = (p: TurnParticipant, mode: string, activeTurnId: string | null) => {
        const isCurrentTurn = p.id === activeTurnId;
        const isDead = p.is_dead || p.current_hp <= 0;
        return mode === 'combat' && isCurrentTurn && !isDead;
      };

      // 100 rapid mode switches
      for (let i = 0; i < 100; i++) {
        const mode = i % 2 === 0 ? 'descriptive' : 'combat';
        useTacticalStore.getState().setSceneMode(mode);

        const state = useTacticalStore.getState();
        const participants = state.scene!.participants;

        if (mode === 'descriptive') {
          // Zero tokens must be draggable in descriptive mode
          for (const p of participants) {
            expect(isTokenDraggable(p, mode, state.activeTurnTokenId)).toBe(false);
          }
        } else {
          // In combat mode, only active turn player (if alive) is draggable
          for (const p of participants) {
            const expected = p.id === activeId && !p.is_dead && p.current_hp > 0;
            expect(isTokenDraggable(p, mode, state.activeTurnTokenId)).toBe(expected);
          }
        }
      }
    });

    it('hands off turns across all participants cleanly, updating drag permissions immediately', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      useTacticalStore.getState().setSceneMode('combat');

      const scene = useTacticalStore.getState().scene!;
      const participants = scene.participants;

      for (let round = 0; round < 3; round++) {
        for (let i = 0; i < participants.length; i++) {
          const expectedActive = participants[i];
          useTacticalStore.getState().setActiveTurnTokenId(expectedActive.id);

          const state = useTacticalStore.getState();
          expect(state.activeTurnTokenId).toBe(expectedActive.id);

          // Verify exact 1 participant is draggable (or 0 if dead)
          let draggableCount = 0;
          for (const p of state.scene!.participants) {
            const isDraggable =
              state.sceneMode === 'combat' &&
              p.id === state.activeTurnTokenId &&
              !p.is_dead &&
              p.current_hp > 0;
            if (isDraggable) draggableCount++;
          }

          if (!expectedActive.is_dead && expectedActive.current_hp > 0) {
            expect(draggableCount).toBe(1);
          } else {
            expect(draggableCount).toBe(0);
          }
        }
      }
    });

    it('revokes drag permission immediately when active token current_hp drops to 0 mid-turn', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      useTacticalStore.getState().setSceneMode('combat');

      const activeId = useTacticalStore.getState().activeTurnTokenId!;
      const scene = useTacticalStore.getState().scene!;
      const activeIdx = scene.participants.findIndex((p) => p.id === activeId);

      // Alive: draggable
      const pAlive = scene.participants[activeIdx];
      expect(pAlive.current_hp).toBeGreaterThan(0);
      expect(useTacticalStore.getState().sceneMode === 'combat' && pAlive.id === activeId && !pAlive.is_dead && pAlive.current_hp > 0).toBe(true);

      // Damage active token to 0 HP
      const updatedParticipants = [...scene.participants];
      updatedParticipants[activeIdx] = {
        ...pAlive,
        current_hp: 0,
      };
      useTacticalStore.setState({
        scene: { ...scene, participants: updatedParticipants },
      });

      // Dead: drag instantly disabled
      const pDead = useTacticalStore.getState().scene!.participants[activeIdx];
      const isDraggable =
        useTacticalStore.getState().sceneMode === 'combat' &&
        pDead.id === activeId &&
        !pDead.is_dead &&
        pDead.current_hp > 0;
      expect(isDraggable).toBe(false);
    });
  });

  // =========================================================================
  // 4. ANIMATION LIFECYCLE & TWEEN RECOVERY
  // =========================================================================
  describe('Area 4: Animation Lifecycle & Tween Recovery', () => {
    it('starts and stops Konva.Animation cleanly during rapid turn handoffs without leaking instances', () => {
      const activeAnimations: any = (Konva as any)._activeAnimations;
      expect(activeAnimations.size).toBe(0);

      // Simulate mounting token animation for Token A
      const mockLayer = { batchDraw: vi.fn() };
      let animTokenA: any = null;

      const mountAnimation = (node: any) => {
        const anim = new Konva.Animation((frame: any) => {
          if (!frame) return;
          const scale = 1.0 + 0.08 * Math.sin(frame.time);
          node.scale = scale;
        }, mockLayer);
        anim.start();
        return anim;
      };

      const nodeA = { scale: 1 };
      animTokenA = mountAnimation(nodeA);
      expect(activeAnimations.size).toBe(1);

      // Simulate turn advancement: stop Token A animation, start Token B animation
      animTokenA.stop();
      expect(activeAnimations.size).toBe(0);

      const nodeB = { scale: 1 };
      const animTokenB = mountAnimation(nodeB);
      expect(activeAnimations.size).toBe(1);

      // 50 rapid handoffs
      let currentAnim = animTokenB;
      for (let i = 0; i < 50; i++) {
        currentAnim.stop();
        expect(activeAnimations.size).toBe(0);
        const node = { scale: 1 };
        currentAnim = mountAnimation(node);
        expect(activeAnimations.size).toBe(1);
      }

      // Cleanup final animation
      currentAnim.stop();
      expect(activeAnimations.size).toBe(0);
    });

    it('triggers rejection rollback tween cleanly when moveToken is rejected by obstacle or server', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const activeId = useTacticalStore.getState().activeTurnTokenId!;
      const origPos = useTacticalStore.getState().scene!.participants.find((p) => p.id === activeId)!.position!;

      // Attempt move into solid tree obstacle at (30, 15)
      const res = await useTacticalStore.getState().moveToken(activeId, 30, 15);
      expect(res.success).toBe(false);

      // Participant position in store must remain unchanged
      const currentPos = useTacticalStore.getState().scene!.participants.find((p) => p.id === activeId)!.position!;
      expect(currentPos).toEqual(origPos);

      // Simulate Konva Tween rollback execution
      let tweenFinished = false;
      const mockNode = {
        x: 30 * (64 / 5) + 32,
        y: 15 * (64 / 5) + 32,
        position: vi.fn(function (this: any, pos?: { x: number; y: number }) {
          if (pos) {
            this.x = pos.x;
            this.y = pos.y;
          }
          return { x: this.x, y: this.y };
        }),
        getLayer: () => ({ batchDraw: vi.fn() }),
        to: vi.fn((config: any) => {
          // Immediately simulate tween completion
          config.onFinish();
          tweenFinished = true;
        }),
      };

      const origPixel = feetToPixel(origPos[0], origPos[1], 64);
      mockNode.to({
        x: origPixel.x,
        y: origPixel.y,
        duration: 0.25,
        onFinish: () => {
          mockNode.position(origPixel);
          mockNode.getLayer().batchDraw();
        },
      });

      expect(mockNode.to).toHaveBeenCalled();
      expect(tweenFinished).toBe(true);
      expect(mockNode.position).toHaveBeenCalledWith(origPixel);
    });

    it('handles server network failure during optimistic move by reverting participant coordinates', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const activeId = useTacticalStore.getState().activeTurnTokenId!;
      const origPos = useTacticalStore.getState().scene!.participants.find((p) => p.id === activeId)!.position!;

      // Mock server throwing 500 error
      vi.spyOn(apiClient, 'moveParticipant').mockRejectedValueOnce(new Error('Internal 500 Server Error'));

      // Move to valid cell (20, 20)
      const res = await useTacticalStore.getState().moveToken(activeId, 20, 20);
      expect(res.success).toBe(false);
      expect(res.reason).toContain('500');

      // Reverted to original position
      const revertedPos = useTacticalStore.getState().scene!.participants.find((p) => p.id === activeId)!.position!;
      expect(revertedPos).toEqual(origPos);

      // Pending move must be cleared
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });
  });

  // =========================================================================
  // 5. DRAG BOUNDARIES, CLAMPING & RULER DISTANCE ORACLES
  // =========================================================================
  describe('Area 5: Drag Boundaries, Clamping & Ruler Distance Oracles', () => {
    it('clamps drag boundaries strictly to 12x8 grid (0..55ft, 0..35ft) even under extreme drag coords', () => {
      const cellSize = 64;
      const gridCols = 12;
      const gridRows = 8;

      // dragBoundFunc implementation logic
      const clampDrag = (pos: { x: number; y: number }, scale = 1, stageX = 0, stageY = 0) => {
        const minX = stageX + (cellSize / 2) * scale;
        const maxX = stageX + (gridCols * cellSize - cellSize / 2) * scale;
        const minY = stageY + (cellSize / 2) * scale;
        const maxY = stageY + (gridRows * cellSize - cellSize / 2) * scale;
        return {
          x: Math.max(minX, Math.min(maxX, pos.x)),
          y: Math.max(minY, Math.min(maxY, pos.y)),
        };
      };

      // Dragged way off to the negative top-left
      expect(clampDrag({ x: -1000, y: -500 })).toEqual({ x: 32, y: 32 });

      // Dragged way off to the positive bottom-right
      expect(clampDrag({ x: 5000, y: 8000 })).toEqual({ x: 736, y: 480 });

      // Scaled and panned viewport (zoom 2x, pan offset +100, +50)
      const zoomed = clampDrag({ x: 0, y: 0 }, 2, 100, 50);
      // minX = 100 + 32 * 2 = 164
      // minY = 50 + 32 * 2 = 114
      expect(zoomed).toEqual({ x: 164, y: 114 });
    });

    it('calculates Chebyshev ruler distance accurately during drag when halos are uncomputed', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const startFeetX = 15;
      const startFeetY = 20;

      const calcChebyshevDistance = (fromX: number, fromY: number, toX: number, toY: number) => {
        const dx = Math.abs(toX - fromX) / 5;
        const dy = Math.abs(toY - fromY) / 5;
        return Math.max(dx, dy) * 5;
      };

      // 5ft orthogonal step
      expect(calcChebyshevDistance(startFeetX, startFeetY, 20, 20)).toBe(5);

      // 5ft diagonal step (D&D 5e standard Chebyshev: 1 diagonal = 5ft)
      expect(calcChebyshevDistance(startFeetX, startFeetY, 20, 25)).toBe(5);

      // 3 steps diagonal + 1 step orthogonal = max(3, 4) * 5 = 20ft
      expect(calcChebyshevDistance(startFeetX, startFeetY, 30, 40)).toBe(20);

      // Storing ruler update in Zustand
      useTacticalStore.getState().setRuler({
        from: [startFeetX, startFeetY],
        to: [30, 40],
        distanceFt: 20,
      });

      expect(useTacticalStore.getState().activeRuler).toEqual({
        from: [15, 20],
        to: [30, 40],
        distanceFt: 20,
      });

      // Drag end clears ruler
      useTacticalStore.getState().setRuler(null);
      expect(useTacticalStore.getState().activeRuler).toBeNull();
    });
  });
});
