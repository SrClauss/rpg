/**
 * clamping.ts
 * Screen Coordinate Projection & Edge Clamping Utilities for Token Hover Cards.
 * Location: src/canvas/utils/clamping.ts
 */

export interface ScreenCoord {
  x: number;
  y: number;
}

export interface CardPlacement {
  x: number;
  y: number;
  flippedX: boolean;
  flippedY: boolean;
}

/**
 * Computes viewport clientX, clientY from Konva token stage coordinates,
 * container bounding client rect, and stage transform {x, y, scale}.
 */
export function projectKonvaToScreen(
  tokenCanvasX: number,
  tokenCanvasY: number,
  stageTransform: { x: number; y: number; scale: number },
  containerRect: { left: number; top: number }
): ScreenCoord {
  const stagePixelX = stageTransform.x + tokenCanvasX * stageTransform.scale;
  const stagePixelY = stageTransform.y + tokenCanvasY * stageTransform.scale;
  return {
    x: Math.round(containerRect.left + stagePixelX),
    y: Math.round(containerRect.top + stagePixelY),
  };
}

/**
 * Smart screen-edge clamping and flipping for floating cards:
 * 1. Horizontal: Card defaults to the right of the token (anchorX + radius + gap).
 *    If right edge would overflow (x + cardWidth > viewportWidth - margin), flips to left of token (anchorX - radius - gap - cardWidth).
 *    If still overflowing left edge (< margin), clamps to margin.
 * 2. Vertical: Aligns top near anchor (anchorY - offset).
 *    If bottom edge overflows (y + cardHeight > viewportHeight - margin),
 *    tries flipping above anchor (anchorY - radius - gap - cardHeight).
 *    If neither fits, clamps to bottom edge (viewportHeight - cardHeight - margin).
 *    If top overflows (< margin), clamps to margin.
 */
export function computeClampedPosition(
  anchorX: number,
  anchorY: number,
  cardWidth: number,
  cardHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  tokenRadius: number = 28,
  gap: number = 12,
  margin: number = 16
): CardPlacement {
  let x = anchorX + tokenRadius + gap;
  let flippedX = false;
  let flippedY = false;

  // Horizontal right overflow check
  if (x + cardWidth > viewportWidth - margin) {
    x = anchorX - tokenRadius - gap - cardWidth;
    flippedX = true;
  }

  // Left edge clamp
  if (x < margin) {
    x = margin;
  }

  // Vertical placement: offset slightly above token center
  let y = anchorY - Math.min(40, Math.round(cardHeight * 0.15));

  // Bottom overflow check
  if (y + cardHeight > viewportHeight - margin) {
    const candidateAbove = anchorY - tokenRadius - gap - cardHeight;
    if (candidateAbove >= margin) {
      y = candidateAbove;
      flippedY = true;
    } else {
      y = Math.max(margin, viewportHeight - cardHeight - margin);
      flippedY = true;
    }
  }

  // Top edge clamp
  if (y < margin) {
    y = margin;
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    flippedX,
    flippedY,
  };
}

/**
 * Standard D&D 5e Ability Score Modifier: Math.floor((score - 10) / 2)
 */
export function computeAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/**
 * Formats modifier with explicit '+' sign for non-negative values (e.g. "+3", "+0", "-1").
 */
export function formatAbilityModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

/**
 * Formats HP color status:
 * > 50%: green
 * 20% - 50%: yellow
 * <= 20%: red
 */
export function getHpColorStatus(current: number, max: number): 'green' | 'yellow' | 'red' {
  if (max <= 0) return 'red';
  const pct = (current / max) * 100;
  if (pct > 50) return 'green';
  if (pct > 20) return 'yellow';
  return 'red';
}
