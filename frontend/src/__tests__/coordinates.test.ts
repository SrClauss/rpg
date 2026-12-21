/**
 * Coordinate Transformation Test Suite
 * Location: src/__tests__/coordinates.test.ts
 */

import { describe, it, expect } from 'vitest';
import {
  feetToGrid,
  gridToFeet,
  gridToWorld,
  gridToWorldCenter,
  worldToGrid,
  feetToWorld,
  feetToPixelCenter,
  worldToFeet,
  clampGrid,
  worldToScreen,
  screenToWorld,
} from '../canvas/utils/coordinates';

describe('Coordinate Transformation Utilities Suite', () => {
  describe('Feet <-> Grid Conversion (5ft square tiles)', () => {
    it('converts feet to grid indices with integer floor', () => {
      expect(feetToGrid(0, 0)).toEqual({ gx: 0, gy: 0 });
      expect(feetToGrid(5, 10)).toEqual({ gx: 1, gy: 2 });
      expect(feetToGrid(15, 20)).toEqual({ gx: 3, gy: 4 });
      expect(feetToGrid(55, 35)).toEqual({ gx: 11, gy: 7 });
      // Non-multiples of 5
      expect(feetToGrid(17.4, 23.9)).toEqual({ gx: 3, gy: 4 });
    });

    it('converts grid indices to world feet coordinates', () => {
      expect(gridToFeet(0, 0)).toEqual({ feetX: 0, feetY: 0 });
      expect(gridToFeet(3, 4)).toEqual({ feetX: 15, feetY: 20 });
      expect(gridToFeet(11, 7)).toEqual({ feetX: 55, feetY: 35 });
    });
  });

  describe('Grid <-> World Pixels Conversion (64px tile size)', () => {
    it('converts grid indices to top-left world pixel coordinates', () => {
      expect(gridToWorld(0, 0)).toEqual({ x: 0, y: 0 });
      expect(gridToWorld(3, 4)).toEqual({ x: 192, y: 256 });
      expect(gridToWorld(11, 7)).toEqual({ x: 11 * 64, y: 7 * 64 });
    });

    it('converts grid indices to center world pixel coordinates', () => {
      expect(gridToWorldCenter(0, 0)).toEqual({ x: 32, y: 32 });
      expect(gridToWorldCenter(3, 4)).toEqual({ x: 192 + 32, y: 256 + 32 });
    });

    it('converts world pixel coordinates to grid indices', () => {
      expect(worldToGrid(0, 0)).toEqual({ gx: 0, gy: 0 });
      expect(worldToGrid(192, 256)).toEqual({ gx: 3, gy: 4 });
      expect(worldToGrid(210, 270)).toEqual({ gx: 3, gy: 4 });
    });
  });

  describe('Feet <-> World Direct Helpers', () => {
    it('converts feet directly to top-left world pixel coordinates', () => {
      expect(feetToWorld(15, 20)).toEqual({ x: 192, y: 256 });
    });

    it('converts feet directly to center world pixel coordinates', () => {
      expect(feetToPixelCenter(15, 20)).toEqual({ x: 224, y: 288 });
      expect(feetToPixelCenter(0, 0)).toEqual({ x: 32, y: 32 });
    });

    it('converts arbitrary world pixel coordinates to snapped 5ft feet coordinates', () => {
      expect(worldToFeet(210, 270)).toEqual({ feetX: 15, feetY: 20 });
      expect(worldToFeet(0, 0)).toEqual({ feetX: 0, feetY: 0 });
    });
  });

  describe('Battlefield Bounds Clamping', () => {
    it('clamps coordinates to standard 12x8 battlefield boundary', () => {
      expect(clampGrid(-5, -3)).toEqual({ gx: 0, gy: 0 });
      expect(clampGrid(0, 0)).toEqual({ gx: 0, gy: 0 });
      expect(clampGrid(5, 4)).toEqual({ gx: 5, gy: 4 });
      expect(clampGrid(11, 7)).toEqual({ gx: 11, gy: 7 });
      expect(clampGrid(15, 20)).toEqual({ gx: 11, gy: 7 });
    });

    it('supports custom column and row dimensions', () => {
      expect(clampGrid(20, 20, 20, 20)).toEqual({ gx: 19, gy: 19 });
    });
  });

  describe('World <-> Screen Invertible Transformations', () => {
    it('projects world pixels to DOM screen coordinates with pan and zoom', () => {
      const transform = { x: 100, y: 50, scale: 1.5 };
      const stageRect = { left: 20, top: 10 };

      // world (200, 100) -> screen: 20 + 100 + 200 * 1.5 = 420; 10 + 50 + 100 * 1.5 = 210
      const screen = worldToScreen(200, 100, transform, stageRect);
      expect(screen.x).toBe(420);
      expect(screen.y).toBe(210);
    });

    it('inverts DOM screen coordinates back to world pixel coordinates cleanly', () => {
      const transform = { x: 150, y: -80, scale: 2.0 };
      const stageRect = { left: 30, top: 40 };

      const origWorld = { x: 345, y: 178 };
      const screen = worldToScreen(origWorld.x, origWorld.y, transform, stageRect);
      const restoredWorld = screenToWorld(screen.x, screen.y, transform, stageRect);

      expect(restoredWorld.x).toBeCloseTo(origWorld.x, 5);
      expect(restoredWorld.y).toBeCloseTo(origWorld.y, 5);
    });
  });
});
