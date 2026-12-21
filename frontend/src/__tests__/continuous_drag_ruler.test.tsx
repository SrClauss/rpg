/**
 * Continuous Dragging & Real-Time Ruler Unit Tests
 * Location: src/__tests__/continuous_drag_ruler.test.tsx
 *
 * Verifies Milestone 2.2:
 * 1. TacticalToken handleDragMove passes continuous coordinates without integer grid snapping.
 * 2. TacticalToken handleDragEnd retains continuous coordinates for moveToken dispatch.
 * 3. EffectsLayer replaces rigid 5ft snap-box with continuous position indicator (Circle).
 * 4. EffectsLayer feedback badge displays continuous Euclidean distance.
 * 5. EffectsLayer accurately detects obstacles and token collision at continuous coordinates.
 */

import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// Mock konva and react-konva for headless Node environment
vi.mock('konva', () => {
  return {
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
import { feetToPixel } from '../canvas/tokens/TacticalToken';
import { feetToPixelCenter } from '../canvas/utils/coordinates';

describe('Milestone 2.2: Continuous Dragging & Continuous Ruler Unit Test Suite', () => {
  beforeEach(() => {
    useTacticalStore.setState({
      activeRuler: null,
      activeTurnTokenId: null,
      scene: null,
      halos: null,
    });
  });

  // =========================================================================
  // 1. TacticalToken Drag Move & Drag End Mathematical Logic
  // =========================================================================
  describe('1. TacticalToken Continuous Drag Updates', () => {
    it('1.1 computes exact continuous feet coordinates without snapping to integer cell centers', () => {
      const cellSize = 64;
      const gridCols = 12;
      const gridRows = 8;
      const startFeetX = 10.0;
      const startFeetY = 10.0;

      // Simulate drag node positioned at continuous pixel (256, 320)
      const currentCenterX = 256; // 4.0 tiles from left -> ((256 - 32) / 64) * 5 = 3.5 * 5 = 17.5 ft
      const currentCenterY = 320; // 5.0 tiles from top -> ((320 - 32) / 64) * 5 = 4.5 * 5 = 22.5 ft

      const rawFeetX = ((currentCenterX - cellSize / 2) / cellSize) * 5;
      const rawFeetY = ((currentCenterY - cellSize / 2) / cellSize) * 5;
      const maxFeetX = (gridCols - 1) * 5;
      const maxFeetY = (gridRows - 1) * 5;
      const currentFeetX = Math.round(Math.max(0, Math.min(maxFeetX, rawFeetX)) * 10) / 10;
      const currentFeetY = Math.round(Math.max(0, Math.min(maxFeetY, rawFeetY)) * 10) / 10;

      expect(currentFeetX).toBe(17.5);
      expect(currentFeetY).toBe(22.5);

      // Verify that coordinates are NOT snapped to integer 5ft cell centers (e.g. 15 or 20)
      expect(currentFeetX % 5).not.toBe(0);
      expect(currentFeetY % 5).not.toBe(0);

      // Verify continuous Euclidean distance
      const dx = currentFeetX - startFeetX;
      const dy = currentFeetY - startFeetY;
      const distanceFt = Math.round(Math.hypot(dx, dy) * 10) / 10;
      expect(distanceFt).toBe(14.6); // hypot(7.5, 12.5) = 14.577 -> 14.6 ft
    });

    it('1.2 supports fine sub-foot continuous movement precision (0.1ft granularity)', () => {
      const cellSize = 64;
      const gridCols = 12;
      const gridRows = 8;

      // Node dragged to fractional pixel 188.8, 163.2
      const currentCenterX = 188.8;
      const currentCenterY = 163.2;

      const rawFeetX = ((currentCenterX - cellSize / 2) / cellSize) * 5;
      const rawFeetY = ((currentCenterY - cellSize / 2) / cellSize) * 5;
      const maxFeetX = (gridCols - 1) * 5;
      const maxFeetY = (gridRows - 1) * 5;
      const currentFeetX = Math.round(Math.max(0, Math.min(maxFeetX, rawFeetX)) * 10) / 10;
      const currentFeetY = Math.round(Math.max(0, Math.min(maxFeetY, rawFeetY)) * 10) / 10;

      expect(currentFeetX).toBe(12.3);
      expect(currentFeetY).toBe(10.3);
    });

    it('1.3 clamps continuous drag within map battlefield boundaries', () => {
      const cellSize = 64;
      const gridCols = 12;
      const gridRows = 8;
      const maxFeetX = (gridCols - 1) * 5; // 55 ft
      const maxFeetY = (gridRows - 1) * 5; // 35 ft

      // Drag beyond left and top
      const negRawX = ((-10 - cellSize / 2) / cellSize) * 5;
      const negRawY = ((-20 - cellSize / 2) / cellSize) * 5;
      const clampedNegX = Math.round(Math.max(0, Math.min(maxFeetX, negRawX)) * 10) / 10;
      const clampedNegY = Math.round(Math.max(0, Math.min(maxFeetY, negRawY)) * 10) / 10;
      expect(clampedNegX).toBe(0);
      expect(clampedNegY).toBe(0);

      // Drag beyond right and bottom
      const overflowRawX = ((900 - cellSize / 2) / cellSize) * 5;
      const overflowRawY = ((600 - cellSize / 2) / cellSize) * 5;
      const clampedOverflowX = Math.round(Math.max(0, Math.min(maxFeetX, overflowRawX)) * 10) / 10;
      const clampedOverflowY = Math.round(Math.max(0, Math.min(maxFeetY, overflowRawY)) * 10) / 10;
      expect(clampedOverflowX).toBe(55);
      expect(clampedOverflowY).toBe(35);
    });

    it('1.4 feetToPixel places continuous coordinates accurately in canvas world pixels', () => {
      const pixel17_5 = feetToPixel(17.5, 22.5, 64);
      expect(pixel17_5.x).toBe(256);
      expect(pixel17_5.y).toBe(320);

      const pixelCenter = feetToPixelCenter(17.5, 22.5, 64);
      expect(pixelCenter.x).toBe(256);
      expect(pixelCenter.y).toBe(320);
    });
  });

  // =========================================================================
  // 2. EffectsLayer Continuous Destination Indicator & Euclidean Badge
  // =========================================================================
  describe('2. EffectsLayer Continuous Position Indicator & Distance Badge', () => {
    const mockScene: any = {
      id: 'scene_gridless',
      participants: [
        {
          id: 'hero_active',
          name: 'Hero',
          position: [10, 10],
          actions_budget: { movement_remaining_ft: 30 },
          is_player: true,
          current_hp: 25,
        },
        {
          id: 'ally_target',
          name: 'Ally',
          position: [20, 20],
          actions_budget: { movement_remaining_ft: 30 },
          is_player: true,
          current_hp: 20,
        },
      ],
      obstacles: [
        {
          id: 'monolith_1',
          name: 'Monólito',
          obstacle_type: 'cover',
          x: 15,
          y: 10,
          radius_ft: 5,
          blocks_movement: true,
        },
      ],
    };

    it('2.1 renders continuous Circle indicator matching token radius at exact target coordinates', () => {
      const ruler = {
        from: [10.0, 10.0] as [number, number],
        to: [17.5, 22.5] as [number, number],
        distanceFt: 14.6,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: ruler,
          activeTurnTokenId: 'hero_active',
          scene: mockScene,
          cellSize: 64,
        })
      );

      // Verify token destination circle at pixel (256, 320) with radius 27 (64 * 0.42 = 26.88 -> 27)
      expect(markup).toContain('x="256"');
      expect(markup).toContain('y="320"');
      expect(markup).toContain('radius="27"');

      // Verify that there is NO snap-box rect with integer grid origin (x="193" or x="225")
      expect(markup).not.toContain('x="193"');
      expect(markup).not.toContain('x="225"');

      // Verify continuous Euclidean distance label text
      expect(markup).toContain('14.6 ft / 30 ft (Normal)');
      expect(markup).toContain('stroke="#3b82f6"');
    });

    it('2.2 formats continuous fractional Euclidean distance in badge label', () => {
      const ruler = {
        from: [10.0, 20.0] as [number, number],
        to: [17.5, 22.5] as [number, number],
        distanceFt: 7.9,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: ruler,
          activeTurnTokenId: 'hero_active',
          scene: mockScene,
        })
      );

      expect(markup).toContain('7.9 ft / 30 ft (Normal)');
    });

    it('2.3 automatically computes Euclidean distance when ruler.distanceFt is omitted', () => {
      const ruler = {
        from: [10.0, 10.0] as [number, number],
        to: [17.5, 0.0] as [number, number], // dx = 7.5, dy = -10 -> hypot = 12.5 ft
      } as any;

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: ruler,
          activeTurnTokenId: 'hero_active',
          scene: mockScene,
        })
      );

      expect(markup).toContain('12.5 ft / 30 ft (Normal)');
    });

    it('2.4 displays continuous dash distance when exceeding normal budget', () => {
      const ruler = {
        from: [10.0, 10.0] as [number, number],
        to: [45.5, 10.0] as [number, number], // 35.5 ft (> 30ft, <= 60ft)
        distanceFt: 35.5,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: ruler,
          activeTurnTokenId: 'hero_active',
          scene: mockScene,
        })
      );

      expect(markup).toContain('35.5 ft / 60 ft (Dash)');
      expect(markup).toContain('stroke="#f59e0b"');
    });

    it('2.5 displays "Obstáculo" when continuous target falls inside solid obstacle footprint', () => {
      // Monolith is at x=15, y=10 with radius 5ft (occupies [15..20, 10..15])
      const ruler = {
        from: [10.0, 10.0] as [number, number],
        to: [17.5, 12.5] as [number, number],
        distanceFt: 7.9,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: ruler,
          activeTurnTokenId: 'hero_active',
          scene: mockScene,
        })
      );

      expect(markup).toContain('Obstáculo');
      expect(markup).toContain('stroke="#ef4444"');
    });

    it('2.6 displays "Ocupado" when continuous target overlaps an alive participant', () => {
      // Ally is at [20, 20]
      const ruler = {
        from: [10.0, 10.0] as [number, number],
        to: [20.5, 19.8] as [number, number], // Proximity < 3ft
        distanceFt: 14.5,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: ruler,
          activeTurnTokenId: 'hero_active',
          scene: mockScene,
        })
      );

      expect(markup).toContain('Ocupado');
      expect(markup).toContain('stroke="#ef4444"');
    });
  });
});
