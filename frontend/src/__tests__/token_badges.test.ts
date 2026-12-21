/**
 * TokenBadges Logic & Math Test Suite
 * Location: src/__tests__/token_badges.test.ts
 */

import { describe, it, expect, vi } from 'vitest';

// Mock konva and react-konva to prevent Node canvas binary requirement in headless test runner
vi.mock('konva', () => ({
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
}));

vi.mock('react-konva', () => ({
  Group: 'Group',
  Circle: 'Circle',
  Arc: 'Arc',
  Rect: 'Rect',
  Text: 'Text',
  Path: 'Path',
  Image: 'Image',
}));

import {
  getHpColor,
  getHpColorStatus,
  formatCrBadge,
  normalizeCondition,
  getOrbitPositions,
} from '../canvas/tokens/TokenBadges';
import { getTokenInitials, feetToPixel } from '../canvas/tokens/TacticalToken';

describe('TokenBadges Logic & Math Suite', () => {
  describe('Dynamic HP Color Transition (Green -> Yellow -> Red)', () => {
    it('returns crisp emerald green rgb(34,197,94) at 100% HP', () => {
      const color = getHpColor(50, 50);
      expect(color).toBe('rgb(34,197,94)');
    });

    it('returns exact amber yellow rgb(234,179,8) at 50% HP', () => {
      const color = getHpColor(25, 50);
      expect(color).toBe('rgb(234,179,8)');
    });

    it('returns bright crimson red #ef4444 or rgb(239,68,68) at 0% HP', () => {
      const color = getHpColor(0, 50);
      expect(color).toBe('#ef4444');
    });

    it('handles smooth linear interpolation at 75% HP (halfway between yellow and green)', () => {
      const color = getHpColor(37.5, 50);
      // t = (0.75 - 0.5) * 2 = 0.5
      // r = 234 + (34 - 234) * 0.5 = 134
      // g = 179 + (197 - 179) * 0.5 = 188
      // b = 8 + (94 - 8) * 0.5 = 51
      expect(color).toBe('rgb(134,188,51)');
    });

    it('handles smooth linear interpolation at 25% HP (halfway between red and yellow)', () => {
      const color = getHpColor(12.5, 50);
      // t = 0.25 * 2 = 0.5
      // r = 239 + (234 - 239) * 0.5 = 237 (or 236.5)
      // g = 68 + (179 - 68) * 0.5 = 124 (or 123.5)
      // b = 68 + (8 - 68) * 0.5 = 38
      expect(color).toBe('rgb(237,124,38)');
    });

    it('clamps gracefully on negative HP or 0 max HP', () => {
      expect(getHpColor(-10, 50)).toBe('#ef4444');
      expect(getHpColor(10, 0)).toBe('#ef4444');
    });
  });

  describe('HP Color Status Thresholds', () => {
    it('categorizes > 50% as green', () => {
      expect(getHpColorStatus(26, 50)).toBe('green');
      expect(getHpColorStatus(50, 50)).toBe('green');
    });

    it('categorizes 20% to 50% as yellow', () => {
      expect(getHpColorStatus(25, 50)).toBe('yellow');
      expect(getHpColorStatus(10, 50)).toBe('yellow');
    });

    it('categorizes < 20% as red', () => {
      expect(getHpColorStatus(9, 50)).toBe('red');
      expect(getHpColorStatus(0, 50)).toBe('red');
      expect(getHpColorStatus(-5, 50)).toBe('red');
    });
  });

  describe('Level / CR Badge Formatting', () => {
    it('formats Portuguese Nível 3 to N3', () => {
      expect(formatCrBadge('Nível 3')).toBe('N3');
      expect(formatCrBadge('nível 10')).toBe('N10');
    });

    it('formats English Level 5 to L5', () => {
      expect(formatCrBadge('Level 5')).toBe('L5');
      expect(formatCrBadge('level 12')).toBe('L12');
    });

    it('formats fractional CR like CR 1/4 to 1/4', () => {
      expect(formatCrBadge('CR 1/4')).toBe('1/4');
      expect(formatCrBadge('CR 1/2')).toBe('1/2');
    });

    it('formats integer CR like CR 3 to CR3', () => {
      expect(formatCrBadge('CR 3')).toBe('CR3');
      expect(formatCrBadge('CR 10')).toBe('CR10');
    });

    it('formats numeric CR to CR{num}', () => {
      expect(formatCrBadge(5)).toBe('CR5');
    });

    it('handles null and undefined gracefully', () => {
      expect(formatCrBadge(null)).toBe('');
      expect(formatCrBadge(undefined)).toBe('');
    });
  });

  describe('Condition Normalization & Orbit Placement', () => {
    it('normalizes standard conditions with designated symbol and palette', () => {
      const poisoned = normalizeCondition('Poisoned');
      expect(poisoned.symbol).toBe('☠');
      expect(poisoned.color).toBe('#16a34a');
      expect(poisoned.label).toBe('Envenenado');

      const stunned = normalizeCondition('Stunned');
      expect(stunned.symbol).toBe('✦');
      expect(stunned.color).toBe('#f59e0b');

      const burning = normalizeCondition('Burning');
      expect(burning.symbol).toBe('🔥');
      expect(burning.color).toBe('#dc2626');

      const prone = normalizeCondition('Prone');
      expect(prone.symbol).toBe('⤓');
      expect(prone.color).toBe('#c2410c');

      const blinded = normalizeCondition('Blinded');
      expect(blinded.symbol).toBe('👁');
      expect(blinded.color).toBe('#475569');
    });

    it('normalizes exhaustion object { Exhaustion: 2 }', () => {
      const exh = normalizeCondition({ Exhaustion: 2 });
      expect(exh.symbol).toBe('2');
      expect(exh.label).toBe('Exaustão 2');
      expect(exh.color).toBe('#be123c');
    });

    it('handles unknown conditions with safe fallback', () => {
      const unk = normalizeCondition('Supercharged');
      expect(unk.symbol).toBe('✦');
      expect(unk.color).toBe('#64748b');
    });

    it('calculates orbit positions along top perimeter arc', () => {
      const radius = 28;
      const orbit = radius + 7.5; // 35.5

      // 0 conditions
      expect(getOrbitPositions(0, orbit)).toEqual([]);

      // 1 condition (top center)
      const single = getOrbitPositions(1, orbit);
      expect(single.length).toBe(1);
      expect(single[0].x).toBeCloseTo(0, 1);
      expect(single[0].y).toBeCloseTo(-35.5, 1);

      // 3 conditions (symmetrical arc)
      const triple = getOrbitPositions(3, orbit);
      expect(triple.length).toBe(3);
      // First is at -145 deg (x negative, y negative)
      expect(triple[0].x).toBeLessThan(0);
      expect(triple[0].y).toBeLessThan(0);
      // Middle is at -90 deg (x ~ 0, y negative)
      expect(triple[1].x).toBeCloseTo(0, 1);
      expect(triple[1].y).toBeCloseTo(-35.5, 1);
      // Third is at -35 deg (x positive, y negative)
      expect(triple[2].x).toBeGreaterThan(0);
      expect(triple[2].y).toBeLessThan(0);
      // Symmetry check
      expect(triple[0].x).toBeCloseTo(-triple[2].x, 1);
    });
  });

  describe('TacticalToken Geometry & Fallback Helpers', () => {
    it('extracts uppercase initials correctly', () => {
      expect(getTokenInitials('Valeros')).toBe('V');
      expect(getTokenInitials('Valeros, o Guardião')).toBe('V');
      expect(getTokenInitials('Goblin Boss')).toBe('G');
      expect(getTokenInitials('Acolyte')).toBe('A');
      expect(getTokenInitials('')).toBe('?');
    });

    it('converts feet coordinates to canvas pixel center', () => {
      const cellSize = 64;
      // 25ft -> gx = 5 -> pixelX = 5 * 64 + 32 = 352
      // 20ft -> gy = 4 -> pixelY = 4 * 64 + 32 = 288
      const center = feetToPixel(25, 20, cellSize);
      expect(center.x).toBe(352);
      expect(center.y).toBe(288);
    });
  });
});
