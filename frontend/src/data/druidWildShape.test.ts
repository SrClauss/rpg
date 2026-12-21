import { describe, expect, it } from 'vitest';
import {
  WILD_SHAPE_BEASTS,
  applyWildShapeToSheet,
  revertWildShapeOnSheet,
  type DruidSheetSnapshot,
} from './druidWildShape';

describe('Druid Wild Shape sheet transformation', () => {
  const baseDruid: DruidSheetSnapshot = {
    hp: 30,
    maxHp: 30,
    ac: 14,
    speedFt: 30,
    scores: {
      STR: 10,
      DEX: 14,
      CON: 14,
      INT: 12,
      WIS: 18,
      CHA: 10,
    },
  };

  it('transforms physical stats and preserves mental stats when entering Brown Bear form', () => {
    const bear = WILD_SHAPE_BEASTS.find((b) => b.id === 'brown_bear')!;
    const transformed = applyWildShapeToSheet(baseDruid, bear);

    // Physical stats & vitals replaced by beast form
    expect(transformed.hp).toBe(34);
    expect(transformed.maxHp).toBe(34);
    expect(transformed.ac).toBe(11);
    expect(transformed.speedFt).toBe(40);
    expect(transformed.scores.STR).toBe(19);
    expect(transformed.scores.DEX).toBe(10);
    expect(transformed.scores.CON).toBe(16);

    // Mental stats preserved
    expect(transformed.scores.INT).toBe(12);
    expect(transformed.scores.WIS).toBe(18);
    expect(transformed.scores.CHA).toBe(10);
    expect(transformed.activeForm?.id).toBe('brown_bear');
    expect(transformed.savedOriginalSheet).toBeTruthy();
  });

  it('reverts to original sheet with zero overflow damage when ending Wild Shape voluntarily', () => {
    const wolf = WILD_SHAPE_BEASTS.find((b) => b.id === 'wolf')!;
    const transformed = applyWildShapeToSheet(baseDruid, wolf);
    const reverted = revertWildShapeOnSheet(transformed, 0);

    expect(reverted.hp).toBe(30);
    expect(reverted.maxHp).toBe(30);
    expect(reverted.ac).toBe(14);
    expect(reverted.speedFt).toBe(30);
    expect(reverted.scores).toEqual(baseDruid.scores);
    expect(reverted.activeForm).toBeNull();
    expect(reverted.savedOriginalSheet).toBeNull();
  });

  it('applies overflow damage to original Druid HP when beast form drops to 0 HP', () => {
    const bear = WILD_SHAPE_BEASTS.find((b) => b.id === 'brown_bear')!;
    const transformed = applyWildShapeToSheet(baseDruid, bear);
    const reverted = revertWildShapeOnSheet(transformed, 12);

    expect(reverted.hp).toBe(18); // 30 - 12 overflow
    expect(reverted.maxHp).toBe(30);
    expect(reverted.scores.STR).toBe(10);
    expect(reverted.scores.WIS).toBe(18);
    expect(reverted.activeForm).toBeNull();
  });
});
