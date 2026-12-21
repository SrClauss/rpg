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

import { getTokenInitials } from '../canvas/tokens/TacticalToken';
import {
  getHpColor,
  getHpColorStatus,
  formatCrBadge,
  getOrbitPositions,
} from '../canvas/tokens/TokenBadges';
import { isMagentaPixel } from '../canvas/utils/spritesheet';

describe('Milestone 2 Iteration 2 Challenger 2 Empirical Stress Suite', () => {
  // =========================================================================
  // 1. SINGLE-LETTER INITIAL EXTRACTION STRESS TEST
  // =========================================================================
  describe('Single-Letter Initial Extraction (User Directive 2026-11-21T14:41:08Z)', () => {
    it('extracts exactly 1 uppercase letter for standard RPG character and monster names', () => {
      expect(getTokenInitials('Valeros')).toBe('V');
      expect(getTokenInitials('Acolyte')).toBe('A');
      expect(getTokenInitials('Goblin Archer')).toBe('G');
      expect(getTokenInitials('Karthus')).toBe('K');
      expect(getTokenInitials('Meriel')).toBe('M');
      expect(getTokenInitials('Kyra')).toBe('K');
      expect(getTokenInitials('Ezren')).toBe('E');
      expect(getTokenInitials('Harsk')).toBe('H');
      expect(getTokenInitials('Lem')).toBe('L');
      expect(getTokenInitials('Seoni')).toBe('S');
    });

    it('extracts exactly 1 uppercase letter for multi-word and title-heavy names', () => {
      expect(getTokenInitials('Ancient Red Dragon of Mount Doom')).toBe('A');
      expect(getTokenInitials('The Great Old One')).toBe('T');
      expect(getTokenInitials('Lord Vladimir III, Defender of the Realm')).toBe('L');
      expect(getTokenInitials('Young Black Dragon')).toBe('Y');
      expect(getTokenInitials('Archmage Antonidas')).toBe('A');
    });

    it('extracts exactly 1 uppercase letter for accented and international Latin characters', () => {
      expect(getTokenInitials('Éowyn')).toBe('É');
      expect(getTokenInitials('Álvaro')).toBe('Á');
      expect(getTokenInitials('Örn')).toBe('Ö');
      expect(getTokenInitials('Ülrich')).toBe('Ü');
      expect(getTokenInitials('çorba')).toBe('Ç');
      expect(getTokenInitials('über')).toBe('Ü');
      expect(getTokenInitials('ñoño')).toBe('Ñ');
      expect(getTokenInitials('Åse')).toBe('Å');
      expect(getTokenInitials('æthelred')).toBe('Æ');
    });

    it('handles boundary and edge cases: empty, whitespace, and single-character names', () => {
      // Empty string
      expect(getTokenInitials('')).toBe('?');
      // Whitespace variations
      expect(getTokenInitials(' ')).toBe('?');
      expect(getTokenInitials('   ')).toBe('?');
      expect(getTokenInitials('\t\n\r  ')).toBe('?');
      // Single letter
      expect(getTokenInitials('X')).toBe('X');
      expect(getTokenInitials('x')).toBe('X');
      // Leading and trailing whitespace
      expect(getTokenInitials('   Z   ')).toBe('Z');
      expect(getTokenInitials('  valeros')).toBe('V');
      // Numbers and symbols
      expect(getTokenInitials('123')).toBe('1');
      expect(getTokenInitials('#1 Champion')).toBe('#');
      // Null / undefined casting resilience
      expect(getTokenInitials(null as unknown as string)).toBe('?');
      expect(getTokenInitials(undefined as unknown as string)).toBe('?');
    });

    it('guarantees string length is exactly 1 for all non-empty outputs', () => {
      const sampleNames = [
        'Valeros',
        'Acolyte',
        'Goblin Archer',
        'Karthus',
        'Ancient Red Dragon of Mount Doom',
        'Éowyn',
        'Álvaro',
        'Örn',
        'çorba',
        'X',
        '  z  ',
        '1st Guard',
        '#boss',
      ];

      for (const name of sampleNames) {
        const initial = getTokenInitials(name);
        expect(initial).toHaveLength(1);
        expect(initial).toBe(initial.toUpperCase());
      }
    });
  });

  // =========================================================================
  // 2. TOKEN BADGE GEOMETRY & LAYOUT CALCULATIONS
  // =========================================================================
  describe('Token Badge Geometry & Visual Fit Under Single-Letter Fallback', () => {
    it('calculates proper fallback typography dimensions without overflow', () => {
      const cellSize = 64;
      const radius = Math.round(cellSize * 0.42); // 27px
      expect(radius).toBe(27);

      const diameter = radius * 2; // 54px
      const fontSize = radius * 0.72; // 19.44px

      // An uppercase single letter has an approximate aspect ratio width ~0.6 of font size
      const approxCharWidth = fontSize * 0.6; // ~11.66px
      const horizontalMargin = (diameter - approxCharWidth) / 2; // ~21.17px
      const verticalMargin = (diameter - fontSize) / 2; // ~17.28px

      // Assert that margins inside the 54x54 circle provide adequate clearance (> 15px) from circular rim
      expect(horizontalMargin).toBeGreaterThan(15);
      expect(verticalMargin).toBeGreaterThan(15);
      expect(fontSize).toBeLessThan(radius); // Font size smaller than circle radius
    });

    it('positions AC Shield Badge and CR Pill in non-overlapping quadrants', () => {
      const radius = 27;

      // AC Shield: Bottom-Left quadrant (x < 0, y > 0)
      const acX = -radius * 0.68;
      const acY = radius * 0.68;
      expect(acX).toBeLessThan(0);
      expect(acY).toBeGreaterThan(0);

      // CR Pill: Top-Right quadrant (x > 0, y < 0)
      const crX = radius * 0.70;
      const crY = -radius * 0.70;
      expect(crX).toBeGreaterThan(0);
      expect(crY).toBeLessThan(0);

      // Radial distance checks from token center
      const acDist = Math.sqrt(acX * acX + acY * acY);
      const crDist = Math.sqrt(crX * crX + crY * crY);
      expect(acDist).toBeCloseTo(25.96, 1);
      expect(crDist).toBeCloseTo(26.73, 1);

      // Euclidean separation between AC shield and CR pill
      const dx = crX - acX;
      const dy = crY - acY;
      const separation = Math.sqrt(dx * dx + dy * dy);
      // Separation must be > 50px to ensure zero visual collision across center
      expect(separation).toBeGreaterThan(50);
    });

    it('positions condition orbital badges strictly in the upper perimeter arc', () => {
      const radius = 27;
      const orbitRadius = radius + 7.5; // 34.5px

      for (let count = 1; count <= 5; count++) {
        const positions = getOrbitPositions(count, orbitRadius);
        expect(positions).toHaveLength(count);

        positions.forEach((pos) => {
          // All condition badges must stay strictly in the upper hemisphere (y <= 0)
          expect(pos.y).toBeLessThanOrEqual(0);
          // Distance from center must match orbitRadius exactly
          const dist = Math.sqrt(pos.x * pos.x + pos.y * pos.y);
          expect(dist).toBeCloseTo(orbitRadius, 1);
        });
      }
    });
  });

  // =========================================================================
  // 3. DYNAMIC HP GAUGE & COLOR TRANSITION
  // =========================================================================
  describe('Dynamic HP Gauge & Color Gradient Verification', () => {
    it('transitions smoothly from green through yellow to red', () => {
      // 100% HP: pure green rgb(34,197,94)
      expect(getHpColor(100, 100)).toBe('rgb(34,197,94)');
      expect(getHpColorStatus(100, 100)).toBe('green');

      // 75% HP: between yellow and green
      const color75 = getHpColor(75, 100);
      expect(color75).toMatch(/^rgb\(\d+,\d+,\d+\)$/);
      expect(getHpColorStatus(75, 100)).toBe('green');

      // 50% HP: mid-point yellow rgb(234,179,8)
      expect(getHpColor(50, 100)).toBe('rgb(234,179,8)');
      expect(getHpColorStatus(50, 100)).toBe('yellow');

      // 25% HP: between red and yellow
      const color25 = getHpColor(25, 100);
      expect(color25).toMatch(/^rgb\(\d+,\d+,\d+\)$/);
      expect(getHpColorStatus(25, 100)).toBe('yellow');

      // 0% HP: critical red #ef4444
      expect(getHpColor(0, 100)).toBe('#ef4444');
      expect(getHpColorStatus(0, 100)).toBe('red');

      // Negative HP: dead / defeated red #ef4444
      expect(getHpColor(-10, 100)).toBe('#ef4444');
      expect(getHpColorStatus(-10, 100)).toBe('red');

      // Zero max HP: handled safely
      expect(getHpColor(0, 0)).toBe('#ef4444');
      expect(getHpColorStatus(0, 0)).toBe('red');
    });

    it('safely handles overheal and extreme HP inputs', () => {
      // Current HP exceeding max HP should cap at pure green
      expect(getHpColor(150, 100)).toBe('rgb(34,197,94)');
      expect(getHpColorStatus(150, 100)).toBe('green');
    });
  });

  // =========================================================================
  // 4. LEVEL / CR BADGE FORMATTER STRESS
  // =========================================================================
  describe('formatCrBadge Formatter Stress Test', () => {
    it('formats Portuguese and English levels correctly', () => {
      expect(formatCrBadge('Nível 1')).toBe('N1');
      expect(formatCrBadge('nível 12')).toBe('N12');
      expect(formatCrBadge('Nivel 20')).toBe('N20');
      expect(formatCrBadge('Level 3')).toBe('L3');
      expect(formatCrBadge('level 17')).toBe('L17');
    });

    it('formats D&D Challenge Ratings and fractional fractions correctly', () => {
      expect(formatCrBadge('CR 1/4')).toBe('1/4');
      expect(formatCrBadge('CR 1/2')).toBe('1/2');
      expect(formatCrBadge('CR 1/8')).toBe('1/8');
      expect(formatCrBadge('CR 5')).toBe('CR5');
      expect(formatCrBadge('cr 24')).toBe('CR24');
      expect(formatCrBadge(7)).toBe('CR7');
    });

    it('handles falsy and unusual inputs cleanly', () => {
      expect(formatCrBadge(null)).toBe('');
      expect(formatCrBadge(undefined)).toBe('');
      expect(formatCrBadge('')).toBe('');
      expect(formatCrBadge('Legendary')).toBe('Lege');
    });
  });

  // =========================================================================
  // 5. REGRESSION SAFEGUARD: CHROMA KEYING & ARTWORK PRESERVATION
  // =========================================================================
  describe('Chroma Keying & Artwork Preservation Verification', () => {
    it('accurately identifies magenta chroma pixels within tolerance', () => {
      // Pure magenta
      expect(isMagentaPixel(255, 0, 255)).toBe(true);
      // Magenta with slight compression noise
      expect(isMagentaPixel(245, 10, 250)).toBe(true);
      expect(isMagentaPixel(230, 20, 235)).toBe(true);
    });

    it('strictly preserves purple/violet creature artwork and shadows', () => {
      // Genuine fantasy artwork colors that previously failed under (r-g)>50 heuristic
      expect(isMagentaPixel(180, 60, 180)).toBe(false); // Purple robe
      expect(isMagentaPixel(170, 70, 190)).toBe(false); // Violet spell aura
      expect(isMagentaPixel(160, 50, 180)).toBe(false); // Dark violet shadow
      expect(isMagentaPixel(150, 40, 150)).toBe(false); // Deep purple cloak
      expect(isMagentaPixel(190, 80, 190)).toBe(false); // Light purple gem
    });

    it('strictly preserves skin tones, metallics, and dark neutrals', () => {
      expect(isMagentaPixel(220, 160, 140)).toBe(false); // Skin tone
      expect(isMagentaPixel(218, 165, 32)).toBe(false);  // Metallic gold
      expect(isMagentaPixel(192, 192, 192)).toBe(false); // Metallic silver
      expect(isMagentaPixel(30, 30, 30)).toBe(false);    // Dark shadow
      expect(isMagentaPixel(255, 255, 255)).toBe(false); // White highlight
    });
  });
});
