/**
 * token_hover_card.test.tsx
 * Comprehensive Vitest Unit & Integration Test Suite for TokenHoverCard.
 * Location: src/__tests__/token_hover_card.test.tsx
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  computeClampedPosition,
  projectKonvaToScreen,
  computeAbilityModifier,
  formatAbilityModifier,
  getHpColorStatus,
} from '../canvas/utils/clamping';
import { TokenHoverCard } from '../canvas/tokens/TokenHoverCard';
import { useTacticalStore } from '../store/useTacticalStore';
import { demoEntitySheets } from '../scenarios/demoSheets';
import type { TurnParticipant } from '../types';

describe('Milestone 4: Rich Floating DOM TokenHoverCard Suite', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useTacticalStore.setState({
      hoveredToken: null,
      playerEntities: {},
    });
  });

  describe('1. Screen Coordinate Projection & Edge Clamping Math', () => {
    it('accurately projects Konva token coordinates to screen viewport coordinates', () => {
      const tokenCanvasX = 160; // 2.5 cells in world (64px/cell)
      const tokenCanvasY = 160;
      const stageTransform = { x: 50, y: 100, scale: 1.5 };
      const containerRect = { left: 200, top: 50 };

      const projected = projectKonvaToScreen(
        tokenCanvasX,
        tokenCanvasY,
        stageTransform,
        containerRect
      );

      // Expected X: 200 + (50 + 160 * 1.5) = 200 + 290 = 490
      // Expected Y: 50 + (100 + 160 * 1.5) = 50 + 340 = 390
      expect(projected.x).toBe(490);
      expect(projected.y).toBe(390);
    });

    it('places card to the right of the token when within screen bounds', () => {
      const placement = computeClampedPosition(
        400, // anchorX
        300, // anchorY
        340, // cardWidth
        380, // cardHeight
        1920, // viewportW
        1080, // viewportH
        28,   // tokenRadius
        12,   // gap
        16    // margin
      );

      // Expected X: 400 + 28 + 12 = 440
      expect(placement.x).toBe(440);
      expect(placement.flippedX).toBe(false);
      expect(placement.flippedY).toBe(false);
    });

    it('flips card to the left when right edge would overflow viewport', () => {
      const placement = computeClampedPosition(
        1750, // anchorX near right edge (1750 + 40 + 340 = 2130 > 1904)
        300,
        340,
        380,
        1920,
        1080,
        28,
        12,
        16
      );

      // Expected X: 1750 - 28 - 12 - 340 = 1370
      expect(placement.x).toBe(1370);
      expect(placement.flippedX).toBe(true);
      expect(placement.x + 340).toBeLessThanOrEqual(1920 - 16);
    });

    it('clamps to left margin when flipped left on very narrow viewport', () => {
      const placement = computeClampedPosition(
        150, // anchorX
        200,
        340,
        300,
        400, // narrow screen (400px)
        600,
        28,
        12,
        16
      );

      expect(placement.x).toBe(16);
      expect(placement.flippedX).toBe(true);
    });

    it('flips card above the token when bottom edge would overflow viewport', () => {
      const placement = computeClampedPosition(
        500,
        950, // anchorY near bottom (950 + 380 = 1330 > 1064)
        340,
        380,
        1920,
        1080,
        28,
        12,
        16
      );

      // Expected Y: 950 - 28 - 12 - 380 = 530
      expect(placement.y).toBe(530);
      expect(placement.flippedY).toBe(true);
      expect(placement.y + 380).toBeLessThanOrEqual(1080 - 16);
    });

    it('clamps to top margin if candidate above is less than margin', () => {
      const placement = computeClampedPosition(
        500,
        200,
        340,
        500, // Very tall card on small screen
        800,
        600,
        28,
        12,
        16
      );

      expect(placement.y).toBeGreaterThanOrEqual(16);
      expect(placement.y + 500).toBeLessThanOrEqual(600);
    });
  });

  describe('2. D&D 5e Rules & Modifier Calculations', () => {
    it('computes ability score modifiers using Math.floor((score - 10) / 2)', () => {
      expect(computeAbilityModifier(10)).toBe(0);
      expect(computeAbilityModifier(11)).toBe(0);
      expect(computeAbilityModifier(12)).toBe(1);
      expect(computeAbilityModifier(14)).toBe(2);
      expect(computeAbilityModifier(16)).toBe(3);
      expect(computeAbilityModifier(18)).toBe(4);
      expect(computeAbilityModifier(20)).toBe(5);
      expect(computeAbilityModifier(8)).toBe(-1);
      expect(computeAbilityModifier(9)).toBe(-1);
      expect(computeAbilityModifier(6)).toBe(-2);
      expect(computeAbilityModifier(1)).toBe(-5);
    });

    it('formats ability modifiers with explicit plus sign for non-negatives', () => {
      expect(formatAbilityModifier(3)).toBe('+3');
      expect(formatAbilityModifier(0)).toBe('+0');
      expect(formatAbilityModifier(-1)).toBe('-1');
    });

    it('evaluates HP color thresholds (green > 50%, yellow 20-50%, red <= 20%)', () => {
      expect(getHpColorStatus(100, 100)).toBe('green');
      expect(getHpColorStatus(51, 100)).toBe('green');
      expect(getHpColorStatus(50, 100)).toBe('yellow');
      expect(getHpColorStatus(21, 100)).toBe('yellow');
      expect(getHpColorStatus(20, 100)).toBe('red');
      expect(getHpColorStatus(5, 100)).toBe('red');
      expect(getHpColorStatus(0, 100)).toBe('red');
      expect(getHpColorStatus(0, 0)).toBe('red');
    });
  });

  describe('3. TokenHoverCard Rendering & Content Integration', () => {
    const mockParticipant: TurnParticipant = {
      id: 'boss_malakor',
      name: 'Malakor, o Devorador',
      is_player: false,
      is_hostile: true,
      initiative: 20,
      current_hp: 145,
      max_hp: 145,
      armor_class: 19,
      is_dead: false,
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 40,
      },
      position: [45, 20],
      level_or_cr: 'CR 7',
    };

    it('returns null when no hoveredToken is present in store or props', () => {
      const html = renderToStaticMarkup(<TokenHoverCard hoveredToken={null} />);
      expect(html).toBe('');
    });

    it('renders full 5e stats for Boss Malakor including Recharge 5-6 badge', () => {
      const malakorSheet = demoEntitySheets['boss_malakor'];

      const html = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: mockParticipant,
            sheet: malakorSheet,
            screenPos: { x: 300, y: 300 },
          }}
          containerBounds={{ width: 1920, height: 1080 }}
        />
      );

      // Name & Header
      expect(html).toContain('Malakor, o Devorador');
      expect(html).toContain('CR 7');

      // Combat Defenses
      expect(html).toContain('145');
      expect(html).toContain('/145');
      expect(html).toContain('19'); // AC
      expect(html).toContain('40ft'); // Speed

      // 6 Ability Scores (STR 18 -> +4, DEX 14 -> +2, CON 18 -> +4, INT 12 -> +1, WIS 14 -> +2, CHA 16 -> +3)
      expect(html).toContain('FOR');
      expect(html).toContain('DES');
      expect(html).toContain('CON');
      expect(html).toContain('+4'); // STR/CON modifier

      // Actions & Recharge Trigger
      expect(html).toContain('Lâmina Fumegante');
      expect(html).toContain('Sopro de Chamas Abissais');
      expect(html).toContain('Recarga 5-6'); // Recharge badge!
    });

    it('gracefully handles tokens without sheets by displaying participant basic stats', () => {
      const minimalToken: TurnParticipant = {
        id: 'npc_guard',
        name: 'Guarda da Cidade',
        is_player: false,
        is_hostile: false,
        initiative: 12,
        current_hp: 18,
        max_hp: 20,
        armor_class: 16,
        is_dead: false,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
        position: [10, 10],
        token_role: 'Aliado',
        level_or_cr: 'CR 1/2',
      };

      const html = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: minimalToken,
            screenPos: { x: 200, y: 200 },
          }}
        />
      );

      expect(html).toContain('Guarda da Cidade');
      expect(html).toContain('CR 1/2');
      expect(html).toContain('18');
      expect(html).toContain('/20');
      expect(html).toContain('16');
    });
  });

  describe('4. Hover Card Lifecycle & Dismissal', () => {
    it('dismisses card immediately when hoveredToken is set to null in store', () => {
      const mockParticipant: TurnParticipant = {
        id: 'hero_valeros',
        name: 'Valeros, o Guardião',
        is_player: true,
        is_hostile: false,
        initiative: 17,
        current_hp: 28,
        max_hp: 28,
        armor_class: 18,
        is_dead: false,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
        position: [15, 15],
      };

      useTacticalStore.getState().setHoveredToken({
        token: mockParticipant,
        screenPos: { x: 300, y: 300 },
      });

      const htmlActive = renderToStaticMarkup(<TokenHoverCard />);
      expect(htmlActive).toContain('Valeros, o Guardião');

      // Dismiss
      useTacticalStore.getState().setHoveredToken(null);
      const htmlDismissed = renderToStaticMarkup(<TokenHoverCard />);

      expect(htmlDismissed).toBe('');
    });
  });
});
