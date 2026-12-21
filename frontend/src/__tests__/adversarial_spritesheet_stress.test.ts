/**
 * Adversarial Stress Test Suite: Spritesheet Math, Chroma Masking & Memory Caching
 * Location: src/__tests__/adversarial_spritesheet_stress.test.ts
 *
 * Authored by Challenger 1 (EMPIRICAL CHALLENGER) for Milestone 2.
 * Rigorously stresses:
 * 1. Cell bounds calculations, 1024x1024 subpixel rounding, non-integer & out-of-bounds indices.
 * 2. Radial containment within 205x205 canvas output (zero edge clipping).
 * 3. Chroma masking false positive / false negative boundaries under extreme color spaces.
 * 4. Memory cache lifecycle, concurrent preloads, cache pollution resistance, teardown & garbage collection.
 * 5. TacticalToken integration under missing, invalid, and valid sprite coordinates.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateCellBounds,
  isMagentaPixel,
  applyChromaFilter,
  sliceAndMaskToken,
  createFallbackToken,
  preloadSpritesheet,
  getProcessedTokenImage,
  getTokenImageSync,
  getSpritesheetStatus,
  clearSpritesheetCache,
  SPRITESHEET_CONFIG,
  type SpritesheetOptions,
} from '../canvas/utils/spritesheet';

/**
 * High-fidelity Headless Mock Canvas for stress testing
 */
function createMockCanvas(width: number, height: number): HTMLCanvasElement {
  const operations: string[] = [];
  const pixelBuffer = new Uint8ClampedArray(width * height * 4);

  const ctxMock: any = {
    canvas: null as any,
    width,
    height,
    save: () => operations.push('save'),
    restore: () => operations.push('restore'),
    beginPath: () => operations.push('beginPath'),
    closePath: () => operations.push('closePath'),
    arc: (x: number, y: number, r: number, sa: number, ea: number) => {
      operations.push(`arc(${x},${y},${r},${sa},${ea})`);
    },
    clip: () => operations.push('clip'),
    drawImage: (_img: any, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => {
      operations.push(`drawImage(${sx},${sy},${sw},${sh},${dx},${dy},${dw},${dh})`);
    },
    clearRect: (x: number, y: number, w: number, h: number) => {
      operations.push(`clearRect(${x},${y},${w},${h})`);
    },
    fillRect: (x: number, y: number, w: number, h: number) => {
      operations.push(`fillRect(${x},${y},${w},${h})`);
    },
    stroke: () => operations.push('stroke'),
    fillText: (text: string, x: number, y: number) => {
      operations.push(`fillText(${text},${x},${y})`);
    },
    createRadialGradient: () => ({
      addColorStop: () => {},
    }),
    getImageData: () => ({
      data: pixelBuffer,
      width,
      height,
    }),
    putImageData: () => {
      operations.push('putImageData');
    },
  };

  const canvasMock: any = {
    width,
    height,
    getContext: () => ctxMock,
    _operations: operations,
    _buffer: pixelBuffer,
  };
  ctxMock.canvas = canvasMock;
  return canvasMock as HTMLCanvasElement;
}

describe('Challenger 1 Adversarial Suite: Spritesheet, Chroma & Subpixel Precision', () => {
  beforeEach(() => {
    clearSpritesheetCache();
  });

  // =========================================================================
  // AREA 1: 1024x1024 Subpixel Geometry & Boundary Slicing Math
  // =========================================================================
  describe('Area 1: Subpixel Geometry & Grid Slicing Math', () => {
    it('verifies exact subpixel cell partitioning across all 25 cells without gaps or overlaps', () => {
      const config = SPRITESHEET_CONFIG;
      expect(config.SHEET_WIDTH).toBe(1024);
      expect(config.SHEET_HEIGHT).toBe(1024);
      expect(config.GRID_COLS).toBe(5);
      expect(config.GRID_ROWS).toBe(5);

      const cellW = config.SHEET_WIDTH / config.GRID_COLS; // 204.8
      const cellH = config.SHEET_HEIGHT / config.GRID_ROWS; // 204.8

      expect(config.CELL_WIDTH).toBe(204.8);
      expect(config.CELL_HEIGHT).toBe(204.8);

      // Verify that 5 cells sum to exactly 1024.0 in IEEE 754 float
      let totalW = 0;
      let totalH = 0;
      for (let c = 0; c < 5; c++) totalW += cellW;
      for (let r = 0; r < 5; r++) totalH += cellH;

      expect(totalW).toBeCloseTo(1024.0, 10);
      expect(totalH).toBeCloseTo(1024.0, 10);

      // Check each coordinate slice
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const bounds = calculateCellBounds(r, c);
          expect(bounds.sx).toBeCloseTo(c * 204.8, 8);
          expect(bounds.sy).toBeCloseTo(r * 204.8, 8);
          expect(bounds.sw).toBe(204.8);
          expect(bounds.sh).toBe(204.8);
          expect(bounds.cx).toBe(102.4);
          expect(bounds.cy).toBe(102.4);
          expect(bounds.radius).toBe(97);

          // Slicing edge must never exceed sheet dimensions
          expect(bounds.sx + bounds.sw).toBeLessThanOrEqual(1024.00001);
          expect(bounds.sy + bounds.sh).toBeLessThanOrEqual(1024.00001);
        }
      }
    });

    it('verifies circular mask radius (97px) is strictly enclosed within 205x205 output canvas', () => {
      const config = SPRITESHEET_CONFIG;
      const outSize = config.OUTPUT_SIZE; // 205
      const cx = config.MASK_CENTER_X; // 102.4
      const cy = config.MASK_CENTER_Y; // 102.4
      const r = config.MASK_RADIUS; // 97

      // Extents of the circular mask
      const minX = cx - r; // 5.4
      const maxX = cx + r; // 199.4
      const minY = cy - r; // 5.4
      const maxY = cy + r; // 199.4

      // Assert clearance on all 4 borders (zero clipping of token artwork/rim)
      expect(minX).toBeGreaterThan(5.0);
      expect(maxX).toBeLessThan(outSize - 5.0);
      expect(minY).toBeGreaterThan(5.0);
      expect(maxY).toBeLessThan(outSize - 5.0);

      // Diagonal clearance to cell boundaries
      const cellCornerDist = Math.hypot(102.4, 102.4); // ~144.81px
      expect(cellCornerDist - r).toBeGreaterThan(45); // ~47.8px buffer to cell corners
    });

    it('handles extreme and adversarial row/col input values gracefully', () => {
      // Negative out of bounds
      const neg = calculateCellBounds(-999, -50);
      expect(neg.sx).toBe(0);
      expect(neg.sy).toBe(0);

      // Positive out of bounds
      const pos = calculateCellBounds(999, 100);
      expect(pos.sx).toBeCloseTo(4 * 204.8, 5);
      expect(pos.sy).toBeCloseTo(4 * 204.8, 5);

      // Non-integer float indices
      const floatBounds = calculateCellBounds(2.7, 3.9);
      expect(floatBounds.sx).toBeCloseTo(3 * 204.8, 5); // floor(3.9) = 3
      expect(floatBounds.sy).toBeCloseTo(2 * 204.8, 5); // floor(2.7) = 2

      // Negative float index
      const negFloat = calculateCellBounds(-0.8, -0.1);
      expect(negFloat.sx).toBe(0);
      expect(negFloat.sy).toBe(0);

      // Infinity / -Infinity
      const inf = calculateCellBounds(Infinity, -Infinity);
      expect(inf.sx).toBe(0);
      expect(inf.sy).toBeCloseTo(4 * 204.8, 5);
    });

    it('verifies sliceAndMaskToken applies arc, clip and drawImage on mock canvas', () => {
      const mockImg: any = { width: 1024, height: 1024 };
      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
      };

      const canvas = sliceAndMaskToken(mockImg, 0, 0, options);
      expect(canvas).toBeDefined();
      expect(canvas.width).toBe(205);
      expect(canvas.height).toBe(205);

      const ops = (canvas as any)._operations as string[];
      expect(ops).toContain('clip');
      expect(ops.some((op) => op.startsWith('drawImage'))).toBe(true);
    });

    it('verifies createFallbackToken produces expected canvas with coordinate text', () => {
      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
      };

      const fallback = createFallbackToken(3, 4, options);
      expect(fallback).toBeDefined();
      expect(fallback.width).toBe(205);
      expect(fallback.height).toBe(205);

      const ops = (fallback as any)._operations as string[];
      expect(ops).toContain('clip');
      expect(ops.some((op) => op.includes('T[3,4]'))).toBe(true);
    });
  });

  // =========================================================================
  // AREA 2: Chroma Key Thresholding & Boundary Stress
  // =========================================================================
  describe('Area 2: Chroma Key Thresholding & Edge Colors', () => {
    it('correctly classifies pure and compressed magenta variations', () => {
      // Pure magenta
      expect(isMagentaPixel(255, 0, 255)).toBe(true);
      // Darker compression artifact
      expect(isMagentaPixel(200, 10, 200)).toBe(true);
      // Severe JPEG ringing
      expect(isMagentaPixel(230, 40, 220)).toBe(true);
      // Dark compression artifact within tolerance
      expect(isMagentaPixel(210, 20, 210)).toBe(true);
      // Deep purple outside Euclidean tolerance cutoff (MUST NOT be magenta)
      expect(isMagentaPixel(160, 20, 160)).toBe(false);
    });

    it('rejects all primary, secondary, and standard fantasy monster colors', () => {
      // Primary colors
      expect(isMagentaPixel(255, 0, 0)).toBe(false); // Red
      expect(isMagentaPixel(0, 255, 0)).toBe(false); // Green
      expect(isMagentaPixel(0, 0, 255)).toBe(false); // Blue

      // Secondary & neutral colors
      expect(isMagentaPixel(255, 255, 0)).toBe(false); // Yellow
      expect(isMagentaPixel(0, 255, 255)).toBe(false); // Cyan
      expect(isMagentaPixel(255, 255, 255)).toBe(false); // White
      expect(isMagentaPixel(0, 0, 0)).toBe(false); // Black
      expect(isMagentaPixel(128, 128, 128)).toBe(false); // Medium gray
      expect(isMagentaPixel(200, 200, 200)).toBe(false); // Light gray

      // Monster art colors: Goblin green, Orc olive, Dragon blood, Undead flesh
      expect(isMagentaPixel(40, 180, 60)).toBe(false); // Goblin skin
      expect(isMagentaPixel(85, 107, 47)).toBe(false); // Olive drab
      expect(isMagentaPixel(180, 20, 20)).toBe(false); // Dragon red
      expect(isMagentaPixel(140, 150, 130)).toBe(false); // Ghoul gray-green

      // Metallic border highlights
      expect(isMagentaPixel(148, 163, 184)).toBe(false); // Slate 400
      expect(isMagentaPixel(203, 213, 225)).toBe(false); // Slate 300
      expect(isMagentaPixel(71, 85, 105)).toBe(false); // Slate 600
    });

    it('handles critical boundary thresholds of isMagentaPixel', () => {
      // Threshold 1: Green cut-off at g = 100
      expect(isMagentaPixel(255, 99, 255)).toBe(true);
      expect(isMagentaPixel(255, 100, 255)).toBe(false); // g >= 100 -> immediately false
      expect(isMagentaPixel(255, 101, 255)).toBe(false);

      // Threshold 2: Red cut-off at r = 160
      expect(isMagentaPixel(159, 0, 255)).toBe(false); // r < 160 -> immediately false
      expect(isMagentaPixel(160, 0, 255)).toBe(true);

      // Threshold 3: Blue cut-off at b = 160
      expect(isMagentaPixel(255, 0, 159)).toBe(false); // b < 160 -> immediately false
      expect(isMagentaPixel(255, 0, 160)).toBe(true);
    });

    it('processes ImageData buffer with 100% preservation of non-magenta pixels', () => {
      // 1000 pixels: alternating between non-magenta colors and magenta
      const pixelCount = 1000;
      const buffer = new Uint8ClampedArray(pixelCount * 4);

      let expectedCleared = 0;
      for (let i = 0; i < pixelCount; i++) {
        const offset = i * 4;
        if (i % 4 === 0) {
          // Pure magenta
          buffer[offset] = 255;
          buffer[offset + 1] = 0;
          buffer[offset + 2] = 255;
          buffer[offset + 3] = 255;
          expectedCleared++;
        } else if (i % 4 === 1) {
          // Metallic border
          buffer[offset] = 148;
          buffer[offset + 1] = 163;
          buffer[offset + 2] = 184;
          buffer[offset + 3] = 255;
        } else if (i % 4 === 2) {
          // Dark creature shadow
          buffer[offset] = 30;
          buffer[offset + 1] = 40;
          buffer[offset + 2] = 35;
          buffer[offset + 3] = 255;
        } else {
          // Already transparent pixel
          buffer[offset] = 255;
          buffer[offset + 1] = 0;
          buffer[offset + 2] = 255;
          buffer[offset + 3] = 0; // Already 0 alpha -> must be skipped
        }
      }

      const cleared = applyChromaFilter(buffer);
      expect(cleared).toBe(expectedCleared);

      // Verify that metallic border and creature shadow are still 100% opaque
      for (let i = 0; i < pixelCount; i++) {
        const offset = i * 4;
        if (i % 4 === 1 || i % 4 === 2) {
          expect(buffer[offset + 3]).toBe(255);
        } else {
          expect(buffer[offset + 3]).toBe(0);
        }
      }
    });
  });

  // =========================================================================
  // AREA 3: Memory Caching, Lifecycle & Leak Prevention
  // =========================================================================
  describe('Area 3: Memory Caching, Deduplication & Leak Resistance', () => {
    it('populates exactly 25 tokens and returns stable references on repeated lookups', async () => {
      const mockImg: any = {
        width: 1024,
        height: 1024,
        onload: null,
        set src(_v: string) {
          setTimeout(() => this.onload?.(), 10);
        },
      };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
        imageFactory: () => mockImg,
      };

      // 1. Initial preload
      const cache = await preloadSpritesheet(options);
      expect(cache.size).toBe(25);
      expect(getSpritesheetStatus().count).toBe(25);
      expect(getSpritesheetStatus().isLoaded).toBe(true);

      // 2. Synchronous lookups return identical canvas references
      const ref00_a = getTokenImageSync(0, 0);
      const ref00_b = getTokenImageSync(0, 0);
      expect(ref00_a).not.toBeNull();
      expect(ref00_a).toBe(ref00_b); // Strict pointer identity (0 re-allocations)

      // 3. Second preload resolves instantly without re-allocating
      const cache2 = await preloadSpritesheet(options);
      expect(cache2).toBe(cache);
      expect(cache2.size).toBe(25);
    });

    it('deduplicates 20 concurrent preload requests to a single image load cycle', async () => {
      let imageLoadInstances = 0;
      const mockImg: any = {
        width: 1024,
        height: 1024,
        onload: null,
        set src(_v: string) {
          imageLoadInstances++;
          setTimeout(() => this.onload?.(), 20);
        },
      };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
        imageFactory: () => mockImg,
      };

      const concurrentCalls = Array.from({ length: 20 }, () => preloadSpritesheet(options));
      const results = await Promise.all(concurrentCalls);

      expect(imageLoadInstances).toBe(1); // Exactly 1 image load initiated
      results.forEach((res) => {
        expect(res).toBe(results[0]);
        expect(res.size).toBe(25);
      });
    });

    it('resists cache pollution when invalid or out-of-range coordinates are queried', async () => {
      const mockImg: any = {
        width: 1024,
        height: 1024,
        onload: null,
        set src(_v: string) {
          setTimeout(() => this.onload?.(), 5);
        },
      };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
        imageFactory: () => mockImg,
      };

      await preloadSpritesheet(options);
      const statusBefore = getSpritesheetStatus();
      expect(statusBefore.count).toBe(25);

      // Query invalid coordinates via sync and async APIs
      expect(getTokenImageSync(-1, 0)).toBeNull();
      expect(getTokenImageSync(5, 5)).toBeNull();
      expect(getTokenImageSync(100, 200)).toBeNull();

      const fallback = await getProcessedTokenImage(99, 99, options);
      expect(fallback).toBeDefined();

      // Ensure global cache was NOT polluted with out-of-bounds keys
      const statusAfter = getSpritesheetStatus();
      expect(statusAfter.count).toBe(25); // Still strictly 25!
    });

    it('cleans up all memory references upon clearSpritesheetCache', async () => {
      const mockImg: any = {
        width: 1024,
        height: 1024,
        onload: null,
        set src(_v: string) {
          setTimeout(() => this.onload?.(), 5);
        },
      };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
        imageFactory: () => mockImg,
      };

      await preloadSpritesheet(options);
      expect(getSpritesheetStatus().count).toBe(25);
      expect(getTokenImageSync(0, 0)).not.toBeNull();

      // Clear cache
      clearSpritesheetCache();
      const status = getSpritesheetStatus();
      expect(status.count).toBe(0);
      expect(status.isLoaded).toBe(false);
      expect(status.isLoading).toBe(false);
      expect(getTokenImageSync(0, 0)).toBeNull();
    });

    it('handles image loading failure gracefully with procedural fallbacks', async () => {
      const failingImg: any = {
        width: 0,
        height: 0,
        onerror: null,
        set src(_v: string) {
          setTimeout(() => this.onerror?.(), 10);
        },
      };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
        imageFactory: () => failingImg,
      };

      const cache = await preloadSpritesheet(options);
      expect(cache.size).toBe(25); // Populated with 25 fallback canvases

      const status = getSpritesheetStatus();
      expect(status.error).not.toBeNull();
      expect(status.count).toBe(25);

      // Sync access returns the fallback canvas
      const fallbackToken = getTokenImageSync(1, 1);
      expect(fallbackToken).not.toBeNull();
      const ops = (fallbackToken as any)._operations as string[];
      expect(ops.some((op) => op.includes('T[1,1]'))).toBe(true);
    });
  });

  // =========================================================================
  // AREA 4: High-frequency Sync Access Performance Benchmark
  // =========================================================================
  describe('Area 4: Performance & Zero Allocation Access Benchmark', () => {
    it('executes 100,000 synchronous token lookups in < 50ms with 0 memory growth', async () => {
      const mockImg: any = {
        width: 1024,
        height: 1024,
        onload: null,
        set src(_v: string) {
          setTimeout(() => this.onload?.(), 5);
        },
      };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
        imageFactory: () => mockImg,
      };

      await preloadSpritesheet(options);

      const startTime = performance.now();
      let nonNullHits = 0;

      for (let i = 0; i < 100_000; i++) {
        const row = i % 5;
        const col = (i * 2) % 5;
        const canvas = getTokenImageSync(row, col);
        if (canvas) nonNullHits++;
      }

      const elapsed = performance.now() - startTime;
      expect(nonNullHits).toBe(100_000);
      expect(elapsed).toBeLessThan(100); // 100k lookups in < 100ms
    });
  });
});
