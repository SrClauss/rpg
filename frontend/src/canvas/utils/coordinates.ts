/**
 * Unified Coordinate Transformation Utilities for Tactical RPG Canvas Engine
 * Location: src/canvas/utils/coordinates.ts
 *
 * Provides bidirectional transformations between:
 * 1. World Feet Coordinates: [0..60ft, 0..40ft]
 * 2. Tactical Grid Indices: [0..11, 0..7] (5ft squares)
 * 3. Canvas World Pixel Coordinates: [0..768px, 0..512px] (64px per 5ft cell)
 * 4. DOM Viewport Screen Coordinates (with Pan/Zoom transform & stage bounding client rect)
 */

import { GRID_COLS, GRID_ROWS, TILE_SIZE_FT } from '../../types';

export const TILE_SIZE_PX = 64; // Default tile width and height in world pixels
export const COMPACT_TILE_SIZE_PX = 36; // Compact tile size for larger maps & half-size tokens
export const STEP_SIZE_FT = 2.5; // Half-square step precision (2.5ft)
export const SUBGRID_DIVISIONS = 5; // 5x5 = 25 sub-squares (1ft each) per 5ft cell
export const MIN_GRID_COLS = 12;
export const MAX_GRID_COLS = 40;
export const MIN_GRID_ROWS = 8;
export const MAX_GRID_ROWS = 30;

/**
 * Converts continuous world pixels (center-relative) to continuous feet.
 */
export function pixelsToFeetContinuous(px: number, py: number, tileSize = TILE_SIZE_PX): { feetX: number; feetY: number } {
  const feetX = ((px - tileSize / 2) / tileSize) * TILE_SIZE_FT;
  const feetY = ((py - tileSize / 2) / tileSize) * TILE_SIZE_FT;
  return {
    feetX: Math.round(feetX * 10) / 10,
    feetY: Math.round(feetY * 10) / 10,
  };
}

export interface WorldPos {
  x: number;
  y: number;
}

export interface GridPos {
  gx: number;
  gy: number;
}

export interface FeetPos {
  feetX: number;
  feetY: number;
}

/**
 * Converts world feet coordinates (e.g. 15ft, 20ft) to grid indices (3, 4).
 */
export function feetToGrid(feetX: number, feetY: number): GridPos {
  return {
    gx: Math.floor(feetX / TILE_SIZE_FT),
    gy: Math.floor(feetY / TILE_SIZE_FT),
  };
}

/**
 * Converts grid indices (e.g. 3, 4) to world feet coordinates (15ft, 20ft).
 */
export function gridToFeet(gx: number, gy: number): FeetPos {
  return {
    feetX: gx * TILE_SIZE_FT,
    feetY: gy * TILE_SIZE_FT,
  };
}

/**
 * Converts grid indices (gx, gy) to top-left world pixel coordinates.
 */
export function gridToWorld(gx: number, gy: number, tileSize = TILE_SIZE_PX): WorldPos {
  return {
    x: gx * tileSize,
    y: gy * tileSize,
  };
}

/**
 * Converts grid indices (gx, gy) to center world pixel coordinates.
 */
export function gridToWorldCenter(gx: number, gy: number, tileSize = TILE_SIZE_PX): WorldPos {
  return {
    x: gx * tileSize + tileSize / 2,
    y: gy * tileSize + tileSize / 2,
  };
}

/**
 * Converts world pixel coordinates to grid indices.
 */
export function worldToGrid(worldX: number, worldY: number, tileSize = TILE_SIZE_PX): GridPos {
  return {
    gx: Math.floor(worldX / tileSize),
    gy: Math.floor(worldY / tileSize),
  };
}

/**
 * Converts world feet coordinates directly to top-left world pixel coordinates.
 */
export function feetToWorld(feetX: number, feetY: number, tileSize = TILE_SIZE_PX): WorldPos {
  return {
    x: (feetX / TILE_SIZE_FT) * tileSize,
    y: (feetY / TILE_SIZE_FT) * tileSize,
  };
}

/**
 * Converts world feet coordinates directly to center world pixel coordinates.
 */
export function feetToPixelCenter(feetX: number, feetY: number, tileSize = TILE_SIZE_PX): WorldPos {
  return {
    x: (feetX / TILE_SIZE_FT) * tileSize + tileSize / 2,
    y: (feetY / TILE_SIZE_FT) * tileSize + tileSize / 2,
  };
}

/**
 * Converts world pixel coordinates to snapped 5ft world feet coordinates.
 */
export function worldToFeet(worldX: number, worldY: number, tileSize = TILE_SIZE_PX): FeetPos {
  const gx = Math.floor(worldX / tileSize);
  const gy = Math.floor(worldY / tileSize);
  return gridToFeet(gx, gy);
}

/**
 * Clamps grid coordinates to battlefield dimensions [0..GRID_COLS-1, 0..GRID_ROWS-1].
 */
export function clampGrid(gx: number, gy: number, cols = GRID_COLS, rows = GRID_ROWS): GridPos {
  return {
    gx: Math.max(0, Math.min(cols - 1, gx)),
    gy: Math.max(0, Math.min(rows - 1, gy)),
  };
}

/**
 * Converts world pixel coordinates to absolute DOM screen coordinates.
 */
export function worldToScreen(
  worldX: number,
  worldY: number,
  stageTransform: { x: number; y: number; scale: number },
  stageRect?: { left: number; top: number }
): { x: number; y: number } {
  const stageX = stageTransform.x;
  const stageY = stageTransform.y;
  const scale = stageTransform.scale;
  const rectLeft = stageRect?.left ?? 0;
  const rectTop = stageRect?.top ?? 0;

  return {
    x: rectLeft + stageX + worldX * scale,
    y: rectTop + stageY + worldY * scale,
  };
}

/**
 * Converts absolute DOM screen coordinates back to world pixel coordinates.
 */
export function screenToWorld(
  screenX: number,
  screenY: number,
  stageTransform: { x: number; y: number; scale: number },
  stageRect?: { left: number; top: number }
): WorldPos {
  const stageX = stageTransform.x;
  const stageY = stageTransform.y;
  const scale = stageTransform.scale;
  const rectLeft = stageRect?.left ?? 0;
  const rectTop = stageRect?.top ?? 0;

  return {
    x: (screenX - rectLeft - stageX) / scale,
    y: (screenY - rectTop - stageY) / scale,
  };
}

/**
 * Snaps a coordinate in feet to the nearest step (e.g. 2.5ft half-square).
 */
export function snapFeetToStep(feet: number, stepFt = STEP_SIZE_FT): number {
  return Math.round(feet / stepFt) * stepFt;
}

/**
 * Clamps grid dimensions within allowed min/max bounds.
 */
export function clampGridDimensions(cols: number, rows: number): { cols: number; rows: number } {
  return {
    cols: Math.max(MIN_GRID_COLS, Math.min(MAX_GRID_COLS, cols)),
    rows: Math.max(MIN_GRID_ROWS, Math.min(MAX_GRID_ROWS, rows)),
  };
}

