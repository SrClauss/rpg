/**
 * Spritesheet Slicing & Magenta Chroma Masking Test Suite
 * Location: src/__tests__/spritesheet.test.ts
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
 * Headless Canvas Mock for Node / Vitest testing environment
 */
function createMockCanvas(width: number, height: number): HTMLCanvasElement {
  const operations: string[] = [];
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
      data: new Uint8ClampedArray(width * height * 4),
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
  };
  ctxMock.canvas = canvasMock;
  return canvasMock as HTMLCanvasElement;
}

describe('Spritesheet & Chroma Masking Suite', () => {
  beforeEach(() => {
    clearSpritesheetCache();
  });

  describe('Grid Slicing Coordinates', () => {
    it('calculates correct bounds for cell (0, 0)', () => {
      const b = calculateCellBounds(0, 0);
      expect(b.sx).toBe(0);
      expect(b.sy).toBe(0);
      expect(b.sw).toBe(204.8);
      expect(b.sh).toBe(204.8);
      expect(b.cx).toBe(102.4);
      expect(b.cy).toBe(102.4);
      expect(b.radius).toBe(97);
    });

    it('calculates correct bounds for bottom-right cell (4, 4)', () => {
      const b = calculateCellBounds(4, 4);
      expect(b.sx).toBeCloseTo(4 * 204.8, 2);
      expect(b.sy).toBeCloseTo(4 * 204.8, 2);
      expect(b.sw).toBe(204.8);
      expect(b.sh).toBe(204.8);
      expect(b.cx).toBe(102.4);
      expect(b.cy).toBe(102.4);
    });

    it('clamps negative or out-of-range cell indices', () => {
      const bNegative = calculateCellBounds(-1, -2);
      expect(bNegative.sx).toBe(0);
      expect(bNegative.sy).toBe(0);

      const bOverflow = calculateCellBounds(10, 10);
      expect(bOverflow.sx).toBeCloseTo(4 * 204.8, 2);
      expect(bOverflow.sy).toBeCloseTo(4 * 204.8, 2);
    });
  });

  describe('Magenta Chroma Keying & False Positive Immunity', () => {
    it('detects pure magenta #FF00FF and compression variants', () => {
      // Pure magenta
      expect(isMagentaPixel(255, 0, 255)).toBe(true);
      // Empirical corner samples from monsters_5x5_sheet.jpg
      expect(isMagentaPixel(250, 4, 251)).toBe(true);
      expect(isMagentaPixel(251, 5, 252)).toBe(true);
      expect(isMagentaPixel(255, 14, 249)).toBe(true);
      expect(isMagentaPixel(250, 17, 255)).toBe(true);
      // Edge compression ringing
      expect(isMagentaPixel(240, 30, 240)).toBe(true);
    });

    it('strictly preserves creature artwork, metallic borders, and other colors (0 false positives)', () => {
      // Dark creature skin / shadow
      expect(isMagentaPixel(42, 57, 54)).toBe(false);
      // Metallic rim highlight
      expect(isMagentaPixel(135, 144, 147)).toBe(false);
      // Closest purple creature art pixel found inside r <= 97 (dist = 177.3)
      expect(isMagentaPixel(175, 148, 199)).toBe(false);
      // Purple and violet creature artwork (adversarial false-positive prevention)
      expect(isMagentaPixel(180, 60, 180)).toBe(false); // Purple robe (dist = 121.86 > 110)
      expect(isMagentaPixel(170, 70, 190)).toBe(false); // Violet spell glow (dist = 127.87 > 110)
      expect(isMagentaPixel(160, 50, 180)).toBe(false); // Dark violet shadow (dist = 130.96 > 110)
      // Green goblin skin
      expect(isMagentaPixel(34, 197, 94)).toBe(false);
      expect(isMagentaPixel(80, 160, 50)).toBe(false);
      // Red dragon scales
      expect(isMagentaPixel(220, 38, 38)).toBe(false);
      // White / bright highlight
      expect(isMagentaPixel(255, 255, 255)).toBe(false);
      // Blue magic glow
      expect(isMagentaPixel(56, 189, 248)).toBe(false);
    });
  });

  describe('Chroma Buffer Filtering', () => {
    it('clears alpha to 0 for magenta pixels and preserves opaque artwork pixels', () => {
      // 5 pixels: [0] magenta, [1] green art, [2] metallic rim, [3] edge magenta, [4] purple creature robe
      const buffer = new Uint8ClampedArray([
        250, 4, 251, 255,    // Pixel 0: Magenta -> should clear
        34, 197, 94, 255,     // Pixel 1: Green art -> should keep
        135, 144, 147, 255,   // Pixel 2: Metallic rim -> should keep
        255, 14, 249, 255,    // Pixel 3: Magenta -> should clear
        180, 60, 180, 255,    // Pixel 4: Purple robe -> should keep (NOT magenta)
      ]);

      const cleared = applyChromaFilter(buffer);
      expect(cleared).toBe(2);

      // Pixel 0 cleared
      expect(buffer[3]).toBe(0);
      // Pixel 1 kept
      expect(buffer[7]).toBe(255);
      // Pixel 2 kept
      expect(buffer[11]).toBe(255);
      // Pixel 3 cleared
      expect(buffer[15]).toBe(0);
      // Pixel 4 kept
      expect(buffer[19]).toBe(255);
    });
  });

  describe('Sub-pixel Slice & Circular Masking', () => {
    it('executes sub-pixel clipping and draws from sheet', () => {
      const mockSource: any = { width: 1024, height: 1024 };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
      };

      const result = sliceAndMaskToken(mockSource, 1, 2, options);
      expect(result).toBeDefined();

      const ops = (result as any)._operations as string[];
      expect(ops).toContain('beginPath');
      expect(ops.some((op) => op.startsWith('arc(102.4,102.4,97'))).toBe(true);
      expect(ops).toContain('clip');
      expect(ops.some((op) => op.startsWith('drawImage'))).toBe(true);
    });
  });

  describe('Procedural Fallback Token Generator', () => {
    it('generates slate disk with coordinate badge on asset load failure', () => {
      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
      };

      const fallback = createFallbackToken(2, 3, options);
      expect(fallback).toBeDefined();

      const ops = (fallback as any)._operations as string[];
      expect(ops).toContain('clip');
      expect(ops).toContain('stroke');
      expect(ops.some((op) => op.includes('T[2,3]'))).toBe(true);
    });
  });

  describe('Cache, Preload & Deduplication', () => {
    it('returns null synchronously before preload and cached canvas after preload', async () => {
      expect(getTokenImageSync(0, 0)).toBeNull();

      // Mock image factory that simulates successful image loading
      const mockImg: any = {
        width: 1024,
        height: 1024,
        onload: null,
        onerror: null,
        set src(_v: string) {
          setTimeout(() => {
            if (this.onload) this.onload();
          }, 10);
        },
      };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
        imageFactory: () => mockImg,
      };

      const cache = await preloadSpritesheet(options);
      expect(cache.size).toBe(SPRITESHEET_CONFIG.TOTAL_TOKENS);

      const cached = getTokenImageSync(0, 0);
      expect(cached).not.toBeNull();
      expect(cached?.width).toBe(205);

      const status = getSpritesheetStatus();
      expect(status.isLoaded).toBe(true);
      expect(status.count).toBe(25);
    });

    it('deduplicates concurrent preload calls', async () => {
      let createCount = 0;
      const mockImg: any = {
        width: 1024,
        height: 1024,
        onload: null,
        set src(_v: string) {
          createCount++;
          setTimeout(() => {
            if (this.onload) this.onload();
          }, 15);
        },
      };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
        imageFactory: () => mockImg,
      };

      const [p1, p2, p3] = await Promise.all([
        preloadSpritesheet(options),
        preloadSpritesheet(options),
        preloadSpritesheet(options),
      ]);

      expect(p1).toBe(p2);
      expect(p2).toBe(p3);
      expect(createCount).toBe(1);
    });

    it('resolves getProcessedTokenImage with processed or fallback token', async () => {
      const mockImg: any = {
        width: 1024,
        height: 1024,
        onload: null,
        set src(_v: string) {
          setTimeout(() => {
            if (this.onload) this.onload();
          }, 5);
        },
      };

      const options: SpritesheetOptions = {
        canvasFactory: (w, h) => createMockCanvas(w, h),
        imageFactory: () => mockImg,
      };

      const tokenCanvas = await getProcessedTokenImage(1, 1, options);
      expect(tokenCanvas).toBeDefined();
      expect(tokenCanvas.width).toBe(205);
    });
  });
});
