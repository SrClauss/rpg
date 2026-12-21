import { applyChromaFilter, SPRITESHEET_CONFIG } from './spritesheet';

// Global in-memory cache of chroma-keyed transparent PNG dataURLs & HTMLCanvasElements
const spriteDataUrlCache = new Map<string, string>();
const spriteCanvasCache = new Map<string, HTMLCanvasElement>();
const sheetImageCache = new Map<string, Promise<HTMLImageElement>>();

function clampGridCoord(value: number, maxExclusive: number): number {
  return Math.max(0, Math.min(maxExclusive - 1, Math.floor(value)));
}

export function getSpriteCacheKey(url: string, row: number, col: number): string {
  const r = clampGridCoord(row, SPRITESHEET_CONFIG.GRID_ROWS);
  const c = clampGridCoord(col, SPRITESHEET_CONFIG.GRID_COLS);
  return `${url}#r${r}c${c}`;
}

export function parseSpritesheetAvatar(
  avatarUrl?: string | null,
  sheetUrl?: string,
  row?: number,
  col?: number
): { url: string; row: number; col: number } | null {
  if (sheetUrl && typeof row === 'number' && typeof col === 'number') {
    return { url: sheetUrl, row, col };
  }
  if (!avatarUrl) return null;
  const match = avatarUrl.match(/^(.+)#r(\d+)c(\d+)$/);
  if (match) {
    return {
      url: match[1],
      row: Number(match[2]),
      col: Number(match[3]),
    };
  }
  return null;
}

export function formatSpritesheetAvatarUrl(sheetUrl: string, row: number, col: number): string {
  return `${sheetUrl}#r${row}c${col}`;
}

export function loadSheetImage(url: string): Promise<HTMLImageElement> {
  const existing = sheetImageCache.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    if (typeof Image === 'undefined') {
      reject(new Error('Image API unavailable'));
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      sheetImageCache.delete(url);
      reject(new Error(`Failed to load avatar sheet: ${url}`));
    };
    img.src = url;
  });

  sheetImageCache.set(url, promise);
  return promise;
}

export function getCachedSpriteCanvas(key: string): HTMLCanvasElement | undefined {
  return spriteCanvasCache.get(key);
}

export function getCachedSpriteDataUrl(key: string): string | undefined {
  return spriteDataUrlCache.get(key);
}

/**
 * Slices a 5x5 spritesheet cell, clips to a circle, and strips magenta/green chroma background.
 * Caches the resulting HTMLCanvasElement for zero-overhead Konva rendering.
 */
export async function getChromaKeyedSpriteCanvas(
  url: string,
  row: number,
  col: number
): Promise<HTMLCanvasElement> {
  const clampedRow = clampGridCoord(row, SPRITESHEET_CONFIG.GRID_ROWS);
  const clampedCol = clampGridCoord(col, SPRITESHEET_CONFIG.GRID_COLS);
  const cacheKey = `${url}#r${clampedRow}c${clampedCol}`;

  const cached = spriteCanvasCache.get(cacheKey);
  if (cached) return cached;

  const img = await loadSheetImage(url);
  if (typeof document === 'undefined') {
    throw new Error('Canvas environment unavailable');
  }

  const cellW = img.naturalWidth / SPRITESHEET_CONFIG.GRID_COLS;
  const cellH = img.naturalHeight / SPRITESHEET_CONFIG.GRID_ROWS;
  if (!cellW || !cellH) {
    throw new Error('Invalid spritesheet dimensions');
  }

  const outSize = Math.min(
    SPRITESHEET_CONFIG.OUTPUT_SIZE,
    Math.max(96, Math.round(Math.min(cellW, cellH)))
  );
  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  const cx = outSize / 2;
  const cy = outSize / 2;
  const radius = outSize * (SPRITESHEET_CONFIG.MASK_RADIUS / SPRITESHEET_CONFIG.CELL_WIDTH);

  ctx.clearRect(0, 0, outSize, outSize);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  ctx.drawImage(
    img,
    clampedCol * cellW,
    clampedRow * cellH,
    cellW,
    cellH,
    0,
    0,
    outSize,
    outSize
  );
  ctx.restore();

  try {
    const imgData = ctx.getImageData(0, 0, outSize, outSize);
    const cleared = applyChromaFilter(imgData.data, SPRITESHEET_CONFIG.CHROMA_MAGENTA_TOLERANCE);
    if (cleared > 0) {
      ctx.putImageData(imgData, 0, 0);
    }
  } catch {
    // Circular clip still masks outer background if canvas is tainted
  }

  spriteCanvasCache.set(cacheKey, canvas);
  return canvas;
}

export async function getChromaKeyedSpriteDataUrl(
  url: string,
  row: number,
  col: number
): Promise<string> {
  const cacheKey = getSpriteCacheKey(url, row, col);
  const cached = spriteDataUrlCache.get(cacheKey);
  if (cached) return cached;

  const canvas = await getChromaKeyedSpriteCanvas(url, row, col);
  const dataUrl = canvas.toDataURL('image/png');
  spriteDataUrlCache.set(cacheKey, dataUrl);
  return dataUrl;
}
