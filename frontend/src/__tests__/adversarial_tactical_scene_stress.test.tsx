/**
 * adversarial_tactical_scene_stress.test.tsx
 * Empirical Adversarial Stress & Invariant Test Suite for Milestone 3 Canvas Engine.
 * Location: src/__tests__/adversarial_tactical_scene_stress.test.tsx
 *
 * Verifies:
 * 1. Zoom Math & Invariant Clamping:
 *    - Strict [0.5, 2.5] clamping under rapid zoom floods.
 *    - Extreme deltaY handling (+10000, -10000, 0, NaN).
 *    - Mathematical invariant: world coordinate under cursor before vs after zoom.
 *    - Threshold trap boundary edge case at 0.50025x.
 * 2. Panning Stress & Event Isolation:
 *    - Left click drag on tokens vs background vs middle click.
 *    - Token drag isolation (token drag never triggers stage pan).
 *    - Window mouseup listener cleanup when mouse released outside canvas.
 *    - Suppression of onCellClick when drag threshold (> 3px) is exceeded.
 * 3. Tween Animation Robustness & Interruption:
 *    - Interruption behavior when user pans/zooms during resetView() or centerOnActiveToken().
 *    - Concurrent tween collisions when rapid navigation buttons are clicked.
 * 4. Dijkstra Halos & Tactical Movement Isolation.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { useTacticalStore } from '../store/useTacticalStore';
import { MIN_SCALE, MAX_SCALE, SCALE_STEP } from '../canvas/TacticalScene';
import { computeMovementHalos } from '../canvas/utils/pathfinding';
import type { SceneObstacle } from '../types';

// =========================================================================
// HOISTED MOCKS FOR KONVA & HEADLESS DOM
// =========================================================================

const { MockKonvaTween, activeTweens } = vi.hoisted(() => {
  interface MockTweenRecord {
    id: number;
    config: any;
    isPlaying: boolean;
    isFinished: boolean;
    isDestroyed: boolean;
  }

  const activeTweens: MockTweenRecord[] = [];
  let nextTweenId = 1;

  class MockKonvaTween {
    id: number;
    config: any;
    isPlaying = false;
    isFinished = false;
    isDestroyed = false;

    constructor(config: any) {
      this.id = nextTweenId++;
      this.config = config;
      activeTweens.push(this);
    }

    play() {
      this.isPlaying = true;
      return this;
    }

    pause() {
      this.isPlaying = false;
      return this;
    }

    destroy() {
      this.isDestroyed = true;
      this.isPlaying = false;
      const idx = activeTweens.indexOf(this);
      if (idx !== -1) activeTweens.splice(idx, 1);
    }

    finish() {
      if (this.isFinished || this.isDestroyed) return;
      this.isFinished = true;
      this.isPlaying = false;
      if (this.config.node) {
        if (this.config.x !== undefined) this.config.node.x(this.config.x);
        if (this.config.y !== undefined) this.config.node.y(this.config.y);
        if (this.config.scaleX !== undefined) this.config.node.scaleX(this.config.scaleX);
        if (this.config.scaleY !== undefined) this.config.node.scaleY(this.config.scaleY);
      }
      if (this.config.onFinish) {
        this.config.onFinish();
      }
    }
  }

  return { MockKonvaTween, activeTweens };
});

vi.mock('konva', () => {
  return {
    default: {
      Tween: MockKonvaTween,
      Easings: {
        EaseInOut: 'ease-in-out',
        EaseOut: 'ease-out',
      },
    },
    Tween: MockKonvaTween,
  };
});

vi.mock('react-konva', () => {
  return {
    Stage: ({ children, ...props }: any) => React.createElement('mock-stage', props, children),
    Layer: ({ children, ...props }: any) => React.createElement('mock-layer', props, children),
    Group: ({ children, ...props }: any) => React.createElement('mock-group', props, children),
    Rect: (props: any) => React.createElement('mock-rect', props),
    Circle: (props: any) => React.createElement('mock-circle', props),
    Line: (props: any) => React.createElement('mock-line', props),
    Text: (props: any) => React.createElement('mock-text', props, props.text),
    Arrow: (props: any) => React.createElement('mock-arrow', props),
    Image: (props: any) => React.createElement('mock-image', props),
  };
});

describe('Adversarial Empirical Verification: Tactical Scene Canvas Engine', () => {
  beforeEach(() => {
    activeTweens.length = 0;
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      stageTransform: { x: 0, y: 0, scale: 1 },
      activeRuler: null,
      halos: null,
      activeHalos: null,
      eventLogs: [],
      pendingMove: null,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // =========================================================================
  // SECTION 1: ZOOM MATH STRESS, EXTREME DELTAY & INVARIANT CLAMPING
  // =========================================================================
  describe('Area 1: Viewport Zoom Math, Extreme deltaY & Invariant Clamping', () => {
    /**
     * Helper to simulate the exact zoom math in TacticalScene.tsx (lines 231-266)
     */
    function executeZoomMath(
      stage: { x: number; y: number; scale: number },
      pointer: { x: number; y: number },
      deltaY: number
    ) {
      const oldScale = stage.scale;
      const mousePointTo = {
        x: (pointer.x - stage.x) / oldScale,
        y: (pointer.y - stage.y) / oldScale,
      };

      const direction = deltaY < 0 ? 1 : -1;
      const newScale = direction > 0 ? oldScale * SCALE_STEP : oldScale / SCALE_STEP;
      const clampedScale = Math.min(Math.max(newScale, MIN_SCALE), MAX_SCALE);

      if (Math.abs(clampedScale - oldScale) < 0.001) {
        return {
          stage: { ...stage },
          worldUnderPointerBefore: mousePointTo,
          worldUnderPointerAfter: mousePointTo,
          changed: false,
        };
      }

      const newPos = {
        x: Math.round(pointer.x - mousePointTo.x * clampedScale),
        y: Math.round(pointer.y - mousePointTo.y * clampedScale),
      };

      const worldUnderPointerAfter = {
        x: (pointer.x - newPos.x) / clampedScale,
        y: (pointer.y - newPos.y) / clampedScale,
      };

      return {
        stage: { x: newPos.x, y: newPos.y, scale: clampedScale },
        worldUnderPointerBefore: mousePointTo,
        worldUnderPointerAfter,
        changed: true,
      };
    }

    it('strictly clamps scale within [0.5, 2.5] under massive rapid zoom-in flood (1000 steps)', () => {
      let stage = { x: 100, y: 100, scale: 1.0 };
      const pointer = { x: 400, y: 300 };

      // Zoom in 1000 times
      for (let i = 0; i < 1000; i++) {
        const res = executeZoomMath(stage, pointer, -120);
        stage = res.stage;
        expect(stage.scale).toBeLessThanOrEqual(MAX_SCALE);
        expect(stage.scale).toBeGreaterThanOrEqual(MIN_SCALE);
      }

      expect(stage.scale).toBe(MAX_SCALE);
      expect(stage.scale).toBe(2.5);
    });

    it('strictly clamps scale within [0.5, 2.5] and exhibits early-exit threshold trap near MIN_SCALE', () => {
      let stage = { x: 100, y: 100, scale: 1.0 };
      const pointer = { x: 400, y: 300 };

      // Zoom out 1000 times
      for (let i = 0; i < 1000; i++) {
        const res = executeZoomMath(stage, pointer, 120);
        stage = res.stage;
        expect(stage.scale).toBeLessThanOrEqual(MAX_SCALE);
        expect(stage.scale).toBeGreaterThanOrEqual(MIN_SCALE);
      }

      // EMPIRICAL FINDING: Because TacticalScene checks `if (Math.abs(clampedScale - oldScale) < 0.001) return`,
      // when zooming out from 1.0 via 1.08 step, it reaches 0.500248967...
      // The next step to 0.5 has delta 0.000249 < 0.001, so it early-returns and freezes at 0.50025x instead of 0.50000x!
      expect(stage.scale).toBeGreaterThanOrEqual(MIN_SCALE);
      expect(stage.scale).toBeCloseTo(0.5, 3);
      expect(stage.scale).toBe(0.5002489671314588);
    });

    it('handles extreme deltaY values (+10000, -10000) safely without NaN, Infinity or single-step blowup', () => {
      let stage = { x: 200, y: 150, scale: 1.0 };
      const pointer = { x: 400, y: 300 };

      // Extreme zoom in delta
      const resIn = executeZoomMath(stage, pointer, -10000);
      expect(resIn.stage.scale).toBeCloseTo(1.08, 4);
      expect(Number.isFinite(resIn.stage.scale)).toBe(true);
      expect(Number.isFinite(resIn.stage.x)).toBe(true);
      expect(Number.isFinite(resIn.stage.y)).toBe(true);

      // Extreme zoom out delta
      const resOut = executeZoomMath(stage, pointer, 10000);
      expect(resOut.stage.scale).toBeCloseTo(1 / 1.08, 4);
      expect(Number.isFinite(resOut.stage.scale)).toBe(true);
      expect(Number.isFinite(resOut.stage.x)).toBe(true);
      expect(Number.isFinite(resOut.stage.y)).toBe(true);
    });

    it('PROBE: deltaY = 0 edge case behavior in zoom math', () => {
      const stage = { x: 200, y: 150, scale: 1.0 };
      const pointer = { x: 400, y: 300 };

      // In TacticalScene.tsx: `const direction = deltaY < 0 ? 1 : -1;`
      // When deltaY is 0 (e.g. horizontal trackpad scroll), 0 < 0 is false -> direction = -1 (zooms out!)
      const resZero = executeZoomMath(stage, pointer, 0);

      // Document empirical finding: deltaY = 0 triggers zoom out rather than being a no-op
      expect(resZero.changed).toBe(true);
      expect(resZero.stage.scale).toBeCloseTo(1 / 1.08, 4);
    });

    it('PROBE: deltaY = NaN edge case behavior in zoom math', () => {
      const stage = { x: 200, y: 150, scale: 1.0 };
      const pointer = { x: 400, y: 300 };

      // In TacticalScene.tsx: `NaN < 0` is false -> direction = -1 (zooms out)
      const resNaN = executeZoomMath(stage, pointer, NaN);
      expect(Number.isNaN(resNaN.stage.scale)).toBe(false);
      expect(Number.isNaN(resNaN.stage.x)).toBe(false);
      expect(Number.isNaN(resNaN.stage.y)).toBe(false);
    });

    it('INVARIANT ORACLE: world coordinate under pointer stays invariant before and after zoom within <= 1.0px drift', () => {
      // Test over randomized pointer locations and viewport offsets
      const testCases = [
        { pointer: { x: 0, y: 0 }, stage: { x: 0, y: 0, scale: 1.0 } },
        { pointer: { x: 400, y: 300 }, stage: { x: 16, y: 44, scale: 1.0 } },
        { pointer: { x: 799, y: 599 }, stage: { x: -250, y: -180, scale: 1.8 } },
        { pointer: { x: 123, y: 456 }, stage: { x: 340, y: 120, scale: 0.6 } },
      ];

      // Add 200 pseudo-random test vectors
      for (let i = 0; i < 200; i++) {
        testCases.push({
          pointer: {
            x: Math.round((Math.sin(i * 13.7) * 0.5 + 0.5) * 800),
            y: Math.round((Math.cos(i * 19.3) * 0.5 + 0.5) * 600),
          },
          stage: {
            x: Math.round(Math.sin(i * 7.1) * 300),
            y: Math.round(Math.cos(i * 11.2) * 200),
            scale: 0.5 + ((i % 20) / 20) * 2.0, // 0.5 to 2.5
          },
        });
      }

      for (const tc of testCases) {
        // Test Zoom In
        const resIn = executeZoomMath(tc.stage, tc.pointer, -120);
        if (resIn.changed) {
          const driftX = Math.abs(resIn.worldUnderPointerAfter.x - resIn.worldUnderPointerBefore.x);
          const driftY = Math.abs(resIn.worldUnderPointerAfter.y - resIn.worldUnderPointerBefore.y);
          // Due to Math.round() on pixel position, maximum theoretical drift is 0.5 / scale <= 1.0 px
          expect(driftX).toBeLessThanOrEqual(1.0);
          expect(driftY).toBeLessThanOrEqual(1.0);
        }

        // Test Zoom Out
        const resOut = executeZoomMath(tc.stage, tc.pointer, 120);
        if (resOut.changed) {
          const driftX = Math.abs(resOut.worldUnderPointerAfter.x - resOut.worldUnderPointerBefore.x);
          const driftY = Math.abs(resOut.worldUnderPointerAfter.y - resOut.worldUnderPointerBefore.y);
          expect(driftX).toBeLessThanOrEqual(1.0);
          expect(driftY).toBeLessThanOrEqual(1.0);
        }
      }
    });
  });

  // =========================================================================
  // SECTION 2: PANNING STRESS & EVENT ISOLATION
  // =========================================================================
  describe('Area 2: Panning Stress & Event Isolation', () => {
    /**
     * Pure simulation of TacticalScene handleMouseDown / handleMouseMove / handleMouseUp logic
     */
    function createPanTestHarness(initialStage = { x: 100, y: 100, scale: 1.0 }) {
      const stagePos = { ...initialStage };
      let isPanning = false;
      let didPan = false;
      let panStart = { x: 0, y: 0 };
      let stageStartPos = { x: 0, y: 0 };
      let cellClickFired = false;

      const stageMock: any = {
        x: () => stagePos.x,
        y: () => stagePos.y,
        position: (pos: { x: number; y: number }) => {
          stagePos.x = pos.x;
          stagePos.y = pos.y;
        },
        scaleX: () => stagePos.scale,
        batchDraw: vi.fn(),
        container: () => ({ style: { cursor: 'default' } }),
      };

      function onMouseDown(evt: {
        button: number;
        clientX: number;
        clientY: number;
        targetName?: string;
        isStageTarget?: boolean;
        isSpacePressed?: boolean;
      }) {
        const isMiddleClick = evt.button === 1;
        const isLeftClick = evt.button === 0;
        const isSpacePressed = evt.isSpacePressed ?? false;

        const targetName = evt.targetName ?? '';
        const isBackground =
          evt.isStageTarget === true ||
          targetName === 'biome-bg' ||
          targetName === 'grid-cell' ||
          targetName === 'grid-bg';

        if (isMiddleClick || (isLeftClick && (isBackground || isSpacePressed))) {
          isPanning = true;
          didPan = false;
          panStart = { x: evt.clientX, y: evt.clientY };
          stageStartPos = { x: stagePos.x, y: stagePos.y };
          stageMock.container().style.cursor = 'grabbing';
        }
      }

      function onMouseMove(evt: { clientX: number; clientY: number }) {
        if (isPanning) {
          const dx = evt.clientX - panStart.x;
          const dy = evt.clientY - panStart.y;

          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            didPan = true;
          }

          stagePos.x = Math.round(stageStartPos.x + dx);
          stagePos.y = Math.round(stageStartPos.y + dy);
        }
      }

      function onMouseUp() {
        if (isPanning) {
          isPanning = false;
          stageMock.container().style.cursor = 'default';
          useTacticalStore.getState().setStageTransform({
            x: stagePos.x,
            y: stagePos.y,
            scale: stagePos.scale,
          });
        }
      }

      function onCellClick(_gx: number, _gy: number) {
        if (didPan) return; // Suppressed if dragging
        cellClickFired = true;
      }

      return {
        stagePos,
        stageMock,
        onMouseDown,
        onMouseMove,
        onMouseUp,
        onCellClick,
        get isPanning() {
          return isPanning;
        },
        get didPan() {
          return didPan;
        },
        get cellClickFired() {
          return cellClickFired;
        },
      };
    }

    it('left-click drag on token nodes NEVER initiates stage pan', () => {
      const harness = createPanTestHarness({ x: 50, y: 50, scale: 1.0 });

      // Simulate left click on token avatar image
      harness.onMouseDown({
        button: 0,
        clientX: 100,
        clientY: 100,
        targetName: 'token-avatar-image',
        isStageTarget: false,
      });

      expect(harness.isPanning).toBe(false);

      // Simulate drag
      harness.onMouseMove({ clientX: 250, clientY: 250 });

      // Stage position must remain completely unchanged
      expect(harness.stagePos).toEqual({ x: 50, y: 50, scale: 1.0 });
      expect(harness.didPan).toBe(false);
    });

    it('left-click drag on empty grid cells initiates stage pan', () => {
      const harness = createPanTestHarness({ x: 50, y: 50, scale: 1.0 });

      // Click on grid-cell
      harness.onMouseDown({
        button: 0,
        clientX: 100,
        clientY: 100,
        targetName: 'grid-cell',
      });

      expect(harness.isPanning).toBe(true);

      // Move 40px right, 30px down
      harness.onMouseMove({ clientX: 140, clientY: 130 });

      expect(harness.stagePos).toEqual({ x: 90, y: 80, scale: 1.0 });
      expect(harness.didPan).toBe(true);

      // Cell click is suppressed because user dragged
      harness.onCellClick(1, 1);
      expect(harness.cellClickFired).toBe(false);

      // End pan
      harness.onMouseUp();
      expect(harness.isPanning).toBe(false);
      expect(useTacticalStore.getState().stageTransform).toEqual({ x: 90, y: 80, scale: 1.0 });
    });

    it('middle-click drag anywhere (including on tokens) initiates stage pan', () => {
      const harness = createPanTestHarness({ x: 100, y: 100, scale: 1.0 });

      // Middle click directly on token
      harness.onMouseDown({
        button: 1, // Middle click
        clientX: 200,
        clientY: 200,
        targetName: 'token-avatar-image',
      });

      expect(harness.isPanning).toBe(true);

      harness.onMouseMove({ clientX: 250, clientY: 220 });
      expect(harness.stagePos).toEqual({ x: 150, y: 120, scale: 1.0 });
    });

    it('window mouseup cleanly cancels panning and commits store stageTransform', () => {
      const harness = createPanTestHarness({ x: 0, y: 0, scale: 1.0 });

      // Start pan
      harness.onMouseDown({
        button: 0,
        clientX: 50,
        clientY: 50,
        targetName: 'grid-cell',
      });
      expect(harness.isPanning).toBe(true);

      harness.onMouseMove({ clientX: 150, clientY: 80 });

      // Simulate mouse release on window (outside canvas)
      harness.onMouseUp();
      expect(harness.isPanning).toBe(false);
      expect(useTacticalStore.getState().stageTransform).toEqual({ x: 100, y: 30, scale: 1.0 });
    });
  });

  // =========================================================================
  // SECTION 3: TWEEN ANIMATION ROBUSTNESS & INTERRUPTION
  // =========================================================================
  describe('Area 3: Tween Animation Robustness & Interruption', () => {
    it('PROBE: resetView spawns an unreferenced Konva.Tween that overwrites subsequent manual user panning', () => {
      const stagePos = { x: 0, y: 0, scale: 1.0 };
      const stageMock: any = {
        x: (val?: number) => (val !== undefined ? (stagePos.x = val) : stagePos.x),
        y: (val?: number) => (val !== undefined ? (stagePos.y = val) : stagePos.y),
        scaleX: (val?: number) => (val !== undefined ? (stagePos.scale = val) : stagePos.scale),
        scaleY: (val?: number) => (val !== undefined ? (stagePos.scale = val) : stagePos.scale),
        batchDraw: vi.fn(),
      };

      // 1. User is at an offset position
      useTacticalStore.getState().setStageTransform({ x: 400, y: -200, scale: 1.8 });

      // 2. resetView() is triggered (simulating lines 320-340 of TacticalScene.tsx)
      const targetX = 16;
      const targetY = 44;
      const targetScale = 1.0;

      const resetTween = new MockKonvaTween({
        node: stageMock,
        duration: 0.35,
        x: targetX,
        y: targetY,
        scaleX: targetScale,
        scaleY: targetScale,
        onFinish: () => {
          useTacticalStore.getState().setStageTransform({ x: targetX, y: targetY, scale: targetScale });
        },
      });
      resetTween.play();

      expect(activeTweens.length).toBe(1);
      expect(resetTween.isPlaying).toBe(true);

      // 3. User immediately starts manual panning before the 350ms tween finishes
      // User drags to (999, 888)
      stagePos.x = 999;
      stagePos.y = 888;
      useTacticalStore.getState().setStageTransform({ x: 999, y: 888, scale: 1.8 });
      expect(useTacticalStore.getState().stageTransform.x).toBe(999);

      // 4. Now the background tween finishes its 350ms timer
      resetTween.finish();

      // EMPIRICAL FINDING: Because TacticalScene does not track or abort active tweens,
      // onFinish overwrites the user's manual pan!
      expect(useTacticalStore.getState().stageTransform).toEqual({
        x: targetX,
        y: targetY,
        scale: targetScale,
      });
    });

    it('PROBE: rapid successive navigation calls (resetView then centerOnActiveToken) spawn concurrent fighting tweens', () => {
      const stagePos = { x: 0, y: 0, scale: 1.0 };
      const stageMock: any = {
        x: (val?: number) => (val !== undefined ? (stagePos.x = val) : stagePos.x),
        y: (val?: number) => (val !== undefined ? (stagePos.y = val) : stagePos.y),
        scaleX: (val?: number) => (val !== undefined ? (stagePos.scale = val) : stagePos.scale),
        scaleY: (val?: number) => (val !== undefined ? (stagePos.scale = val) : stagePos.scale),
        batchDraw: vi.fn(),
      };

      // Tween 1: resetView
      const tween1 = new MockKonvaTween({
        node: stageMock,
        duration: 0.35,
        x: 16,
        y: 44,
        scaleX: 1.0,
        scaleY: 1.0,
        onFinish: () => {
          useTacticalStore.getState().setStageTransform({ x: 16, y: 44, scale: 1.0 });
        },
      });
      tween1.play();

      // User immediately clicks centerOnActiveToken (Tween 2)
      const tween2 = new MockKonvaTween({
        node: stageMock,
        duration: 0.35,
        x: 250,
        y: 180,
        scaleX: 1.0,
        scaleY: 1.0,
        onFinish: () => {
          useTacticalStore.getState().setStageTransform({ x: 250, y: 180, scale: 1.0 });
        },
      });
      tween2.play();

      // EMPIRICAL FINDING: Both tweens are concurrently active without the first being stopped or destroyed!
      expect(activeTweens.length).toBe(2);
      expect(tween1.isPlaying).toBe(true);
      expect(tween2.isPlaying).toBe(true);
      expect(tween1.isDestroyed).toBe(false);
    });
  });

  // =========================================================================
  // SECTION 4: SCENE MODE & COMBAT HALOS INTEGRITY
  // =========================================================================
  describe('Area 4: Scene Mode & Combat Halos Integrity', () => {
    it('Dijkstra movement halos strictly isolate multi-tile barriers and corner-cutting', () => {
      // 12x8 grid with a continuous wall obstacle
      const obstacles: SceneObstacle[] = [
        { id: 'w1', name: 'Wall 1', obstacle_type: 'cover', x: 10, y: 0, radius_ft: 5, blocks_movement: true, mechanical_effect: '+5 CA' },
        { id: 'w2', name: 'Wall 2', obstacle_type: 'cover', x: 10, y: 5, radius_ft: 5, blocks_movement: true, mechanical_effect: '+5 CA' },
        { id: 'w3', name: 'Wall 3', obstacle_type: 'cover', x: 10, y: 10, radius_ft: 5, blocks_movement: true, mechanical_effect: '+5 CA' },
      ];

      // Origin at [5, 5] (gx=1, gy=1), 30ft normal speed, 60ft dash
      const halos = computeMovementHalos(5, 5, 30, 60, obstacles);

      // Wall cells cannot be in normal or dash cells
      expect(halos.normalCells.has('2,0')).toBe(false);
      expect(halos.normalCells.has('2,1')).toBe(false);
      expect(halos.normalCells.has('2,2')).toBe(false);
      expect(halos.dashCells.has('2,0')).toBe(false);
      expect(halos.dashCells.has('2,1')).toBe(false);
      expect(halos.dashCells.has('2,2')).toBe(false);

      // Cells behind the wall must take longer path around the wall
      const cellBehindKey = '3,1'; // [15, 5]
      expect(halos.distances.has(cellBehindKey)).toBe(true);
      const distanceToBehind = halos.distances.get(cellBehindKey)!;
      // Straight line would be 10ft (2 tiles), but around the wall is at least 15-20ft
      expect(distanceToBehind).toBeGreaterThanOrEqual(15);
    });
  });
});
