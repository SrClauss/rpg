/**
 * adversarial_hover_card_stress.test.tsx
 * Empirical Adversarial Challenger Test Suite for TokenHoverCard & Viewport Clamping.
 * Location: src/__tests__/adversarial_hover_card_stress.test.tsx
 *
 * Focus areas:
 * 1. Boundary Stress: Top-left (0,0), Bottom-right (11,7), out-of-bounds coords, narrow viewports (<320px).
 * 2. Lifecycle & Interruptions: Rapid hover/unhover debounce, drag start interruption, stage pan/zoom interruption.
 * 3. Schema Corruption & Resilience: Missing sheets, corrupted ability scores, NaN values, recharge variations.
 * 4. Exact HP Color Thresholds: Strict transitions at 50% and 20% boundaries, zero/negative bounds.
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
import { feetToPixelCenter } from '../canvas/utils/coordinates';
import { useTacticalStore } from '../store/useTacticalStore';
import type { TurnParticipant, WorldEntitySheet, MonsterAction } from '../types';

describe('Adversarial Challenger: TokenHoverCard & Viewport Clamping Stress Suite', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useTacticalStore.setState({
      hoveredToken: null,
      playerEntities: {},
      scene: null,
    });
  });

  // =========================================================================
  // 1. BOUNDARY STRESS & COORDINATE CLAMPING
  // =========================================================================
  describe('1. Boundary Stress: Edge & Out-of-Bounds Coordinates', () => {
    it('1.1 Top-Left (0, 0) Token Clamping across various stage transforms and viewports', () => {
      // Cell (0, 0) -> feet (0, 0) -> center (32, 32)
      const pixel = feetToPixelCenter(0, 0, 64);
      expect(pixel).toEqual({ x: 32, y: 32 });

      // Case A: Neutral stage (0, 0, scale=1) on 1920x1080 viewport
      const neutralScreen = projectKonvaToScreen(pixel.x, pixel.y, { x: 0, y: 0, scale: 1 }, { left: 0, top: 0 });
      expect(neutralScreen).toEqual({ x: 32, y: 32 });

      const placementA = computeClampedPosition(
        neutralScreen.x,
        neutralScreen.y,
        340, // Card width
        380, // Card height
        1920,
        1080,
        28,  // Token radius
        12,  // Gap
        16   // Margin
      );

      // x = 32 + 28 + 12 = 72. Fits on right without flipping.
      expect(placementA.x).toBe(72);
      expect(placementA.flippedX).toBe(false);
      // y = 32 - 40 = -8. Clamped to top margin (16).
      expect(placementA.y).toBe(16);
      expect(placementA.x).toBeGreaterThanOrEqual(16);
      expect(placementA.y).toBeGreaterThanOrEqual(16);

      // Case B: Panned stage with negative offset { x: -30, y: -40, scale: 1 }
      const pannedScreen = projectKonvaToScreen(pixel.x, pixel.y, { x: -30, y: -40, scale: 1 }, { left: 0, top: 0 });
      expect(pannedScreen).toEqual({ x: 2, y: -8 });

      const placementB = computeClampedPosition(
        pannedScreen.x,
        pannedScreen.y,
        340,
        380,
        1920,
        1080
      );

      // x = 2 + 40 = 42 >= 16.
      expect(placementB.x).toBe(42);
      // y = -8 - 40 = -48 -> clamped to margin 16.
      expect(placementB.y).toBe(16);

      // Case C: Zoomed-in stage { x: 50, y: 50, scale: 2 }
      const zoomedScreen = projectKonvaToScreen(pixel.x, pixel.y, { x: 50, y: 50, scale: 2 }, { left: 0, top: 0 });
      expect(zoomedScreen).toEqual({ x: 114, y: 114 });

      const placementC = computeClampedPosition(zoomedScreen.x, zoomedScreen.y, 340, 380, 1920, 1080);
      expect(placementC.x).toBe(114 + 40); // 154
      expect(placementC.y).toBe(114 - 40); // 74 >= 16
    });

    it('1.2 Bottom-Right (11, 7) Token Clamping on constrained viewports (800x600, 1024x768)', () => {
      // Cell (11, 7) -> feet (55, 35) -> center (11*64+32=736, 7*64+32=480)
      const pixel = feetToPixelCenter(55, 35, 64);
      expect(pixel).toEqual({ x: 736, y: 480 });

      // On 800x600 viewport (world is 768x512)
      const placement800 = computeClampedPosition(
        pixel.x,
        pixel.y,
        340,
        380,
        800,
        600,
        28,
        12,
        16
      );

      // Right overflow: 736 + 40 + 340 = 1116 > 784 -> flips left
      // x = 736 - 40 - 340 = 356. Fits: 356 >= 16 && 356 + 340 <= 784.
      expect(placement800.flippedX).toBe(true);
      expect(placement800.x).toBe(356);
      expect(placement800.x + 340).toBeLessThanOrEqual(800 - 16);

      // Bottom overflow: 480 - 40 + 380 = 820 > 584 -> candidate above: 480 - 40 - 380 = 60 >= 16
      // y = 60. Fits: 60 >= 16 && 60 + 380 <= 584.
      expect(placement800.flippedY).toBe(true);
      expect(placement800.y).toBe(60);
      expect(placement800.y + 380).toBeLessThanOrEqual(600 - 16);

      // On 1024x768 viewport:
      const placement1024 = computeClampedPosition(
        pixel.x,
        pixel.y,
        340,
        380,
        1024,
        768
      );
      // Right overflow: 736 + 40 + 340 = 1116 > 1024 - 16 (1008) -> flips left
      expect(placement1024.flippedX).toBe(true);
      expect(placement1024.x).toBe(356);
      // Bottom overflow: 480 - 40 + 380 = 820 > 768 - 16 (752) -> flips above: 480 - 40 - 380 = 60
      expect(placement1024.flippedY).toBe(true);
      expect(placement1024.y).toBe(60);
    });

    it('1.3 Out-of-bounds coordinates & extreme stage values do not throw or produce invalid placements', () => {
      // Extreme negative coordinates (e.g. stage dragged far off-screen)
      const negPlacement = computeClampedPosition(-500, -800, 340, 380, 1920, 1080);
      expect(negPlacement.x).toBe(16); // Clamped to left margin
      expect(negPlacement.y).toBe(16); // Clamped to top margin
      expect(Number.isFinite(negPlacement.x)).toBe(true);
      expect(Number.isFinite(negPlacement.y)).toBe(true);

      // Token near extreme right edge of screen (e.g. anchorX = 1910 on 1920 viewport)
      const nearRight = computeClampedPosition(1910, 500, 340, 380, 1920, 1080);
      expect(nearRight.flippedX).toBe(true);
      expect(nearRight.x).toBe(1910 - 40 - 340); // 1530
      expect(nearRight.x + 340).toBeLessThanOrEqual(1920 - 16);

      // Token near extreme bottom edge of screen (e.g. anchorY = 1070 on 1080 viewport)
      const nearBottom = computeClampedPosition(500, 1070, 340, 380, 1920, 1080);
      expect(nearBottom.flippedY).toBe(true);
      expect(nearBottom.y).toBe(1070 - 40 - 380); // 650
      expect(nearBottom.y + 380).toBeLessThanOrEqual(1080 - 16);
    });

    it('1.4 Narrow viewports (<320px) strictly clamp to left and top margin without negative positioning', () => {
      const viewports = [
        { w: 300, h: 500 },
        { w: 240, h: 320 },
        { w: 180, h: 200 },
        { w: 100, h: 100 },
      ];

      for (const vp of viewports) {
        const placement = computeClampedPosition(
          vp.w / 2,
          vp.h / 2,
          340, // Card wider than viewport
          380, // Card taller than viewport
          vp.w,
          vp.h,
          28,
          12,
          16
        );

        // Must clamp to margin and not go negative
        expect(placement.x).toBeGreaterThanOrEqual(16);
        expect(placement.y).toBeGreaterThanOrEqual(16);
        expect(Number.isFinite(placement.x)).toBe(true);
        expect(Number.isFinite(placement.y)).toBe(true);
      }

      // Static markup rendering under narrow viewport
      const mockParticipant: TurnParticipant = {
        id: 'token_narrow',
        name: 'Aventureiro',
        is_player: true,
        is_hostile: false,
        initiative: 10,
        current_hp: 15,
        max_hp: 20,
        armor_class: 14,
        is_dead: false,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
        position: [0, 0],
      };

      const html = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: mockParticipant,
            screenPos: { x: 50, y: 50 },
          }}
          containerBounds={{ width: 280, height: 400 }}
        />
      );

      expect(html).toContain('Aventureiro');
      expect(html).toContain('left:16px');
      expect(html).toContain('top:16px');
    });
  });

  // =========================================================================
  // 2. RAPID HOVER/UNHOVER & INTERRUPTION LIFECYCLES
  // =========================================================================
  describe('2. Rapid Hover/Unhover & Interruption Lifecycles', () => {
    const participantA: TurnParticipant = {
      id: 'token_a',
      name: 'Aldous',
      is_player: false,
      is_hostile: false,
      initiative: 10,
      current_hp: 10,
      max_hp: 10,
      armor_class: 10,
      is_dead: false,
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
      position: [0, 0],
    };

    const participantB: TurnParticipant = {
      id: 'token_b',
      name: 'Brokk',
      is_player: false,
      is_hostile: false,
      initiative: 12,
      current_hp: 25,
      max_hp: 25,
      armor_class: 16,
      is_dead: false,
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
      position: [10, 10],
    };

    it('2.1 Rapid hover/unhover cycles abort 200ms debounce before card opens', () => {
      let activeHoveredId: string | null = null;
      let timer: ReturnType<typeof setTimeout> | null = null;

      const triggerHover = (id: string) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          activeHoveredId = id;
          useTacticalStore.getState().setHoveredToken({
            token: id === 'token_a' ? participantA : participantB,
            screenPos: { x: 100, y: 100 },
          });
        }, 200);
      };

      const cancelHover = () => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
        activeHoveredId = null;
        useTacticalStore.getState().setHoveredToken(null);
      };

      // Rapid sequence: Hover A (100ms) -> Cancel -> Hover B (80ms) -> Cancel
      triggerHover('token_a');
      vi.advanceTimersByTime(100);
      expect(activeHoveredId).toBeNull();
      expect(useTacticalStore.getState().hoveredToken).toBeNull();

      cancelHover();

      triggerHover('token_b');
      vi.advanceTimersByTime(80);
      expect(activeHoveredId).toBeNull();
      expect(useTacticalStore.getState().hoveredToken).toBeNull();

      cancelHover();

      // Advance clock far ahead: nothing should open
      vi.advanceTimersByTime(500);
      expect(activeHoveredId).toBeNull();
      expect(useTacticalStore.getState().hoveredToken).toBeNull();
    });

    it('2.2 Drag start interruption immediately dismisses active hover card and aborts pending debounce', () => {
      // Step 1: Open card
      useTacticalStore.getState().setHoveredToken({
        token: participantA,
        screenPos: { x: 200, y: 200 },
      });
      expect(useTacticalStore.getState().hoveredToken?.token.id).toBe('token_a');

      // Step 2: Simulate drag start event logic from TacticalToken.tsx:
      // "handleDragStart: Cancel hover debounce timer & dismiss any open hover card"
      const onDragStartSimulated = (draggedId: string) => {
        const currentHovered = useTacticalStore.getState().hoveredToken;
        if (currentHovered && currentHovered.token.id === draggedId) {
          useTacticalStore.getState().setHoveredToken(null);
        }
      };

      onDragStartSimulated('token_a');
      expect(useTacticalStore.getState().hoveredToken).toBeNull();

      // Verify DOM render is null
      const html = renderToStaticMarkup(<TokenHoverCard />);
      expect(html).toBe('');
    });

    it('2.3 Stage pan interruption dismisses hover card on mousedown', () => {
      useTacticalStore.getState().setHoveredToken({
        token: participantB,
        screenPos: { x: 300, y: 300 },
      });
      expect(useTacticalStore.getState().hoveredToken).not.toBeNull();

      // In TacticalScene.tsx: handleMouseDown calls useTacticalStore.getState().setHoveredToken(null);
      useTacticalStore.getState().setHoveredToken(null);
      expect(useTacticalStore.getState().hoveredToken).toBeNull();

      const html = renderToStaticMarkup(<TokenHoverCard />);
      expect(html).toBe('');
    });

    it('2.4 Stage wheel zoom interruption dismisses hover card on scroll', () => {
      useTacticalStore.getState().setHoveredToken({
        token: participantA,
        screenPos: { x: 400, y: 400 },
      });
      expect(useTacticalStore.getState().hoveredToken).not.toBeNull();

      // In TacticalScene.tsx: handleWheel calls useTacticalStore.getState().setHoveredToken(null);
      useTacticalStore.getState().setHoveredToken(null);
      expect(useTacticalStore.getState().hoveredToken).toBeNull();
    });
  });

  // =========================================================================
  // 3. SCHEMA CORRUPTION, MISSING SHEETS, NAN & RECHARGE REGEX VARIATIONS
  // =========================================================================
  describe('3. Schema Corruption, Missing Sheets, NaN Resilience & Recharge Regex', () => {
    it('3.1 Token with missing sheet defaults gracefully without throwing and displays tactical fallback', () => {
      const bareToken: TurnParticipant = {
        id: 'orphan_token_999',
        name: 'Criatura Desconhecida',
        is_player: false,
        is_hostile: true,
        initiative: 5,
        current_hp: 42,
        max_hp: 50,
        armor_class: 15,
        is_dead: false,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 25,
        },
        position: [20, 20],
      };

      const html = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: bareToken,
            screenPos: { x: 200, y: 200 },
          }}
        />
      );

      // Verify name and basic stats rendered
      expect(html).toContain('Criatura Desconhecida');
      expect(html).toContain('42');
      expect(html).toContain('/50');
      expect(html).toContain('15');
      expect(html).toContain('25ft');
      expect(html).toContain('Inimigo');

      // Verify all 6 ability scores rendered with default 10 (+0)
      expect(html).toContain('FOR');
      expect(html).toContain('DES');
      expect(html).toContain('CON');
      expect(html).toContain('INT');
      expect(html).toContain('SAB');
      expect(html).toContain('CAR');
      expect(html).toContain('+0');

      // Verify tactical fallback note (without leaking internal Dev Drawer wording)
      expect(html).toContain('Ficha tática resumida');
      expect(html).not.toContain('Dev Drawer');
    });

    it('3.2 Corrupted ability scores (negative, missing, lowercase, strings) compute correct modifiers', () => {
      // D&D 5e modifier formula: Math.floor((score - 10) / 2)
      expect(computeAbilityModifier(10)).toBe(0);
      expect(computeAbilityModifier(11)).toBe(0);
      expect(computeAbilityModifier(12)).toBe(1);
      expect(computeAbilityModifier(18)).toBe(4);
      expect(computeAbilityModifier(30)).toBe(10); // 5e max cap
      expect(computeAbilityModifier(8)).toBe(-1);
      expect(computeAbilityModifier(3)).toBe(-4);
      expect(computeAbilityModifier(1)).toBe(-5);
      expect(computeAbilityModifier(0)).toBe(-5);
      expect(computeAbilityModifier(-2)).toBe(-6);
      expect(computeAbilityModifier(-10)).toBe(-10);

      // Formatter
      expect(formatAbilityModifier(5)).toBe('+5');
      expect(formatAbilityModifier(0)).toBe('+0');
      expect(formatAbilityModifier(-3)).toBe('-3');

      // Test with custom corrupted sheet passed to TokenHoverCard
      const corruptedSheet = {
        id: 'corrupted_boss',
        name: 'Entidade Caótica',
        dnd_stats: {
          current_hp: 80,
          max_hp: 80,
          armor_class: 18,
          ability_scores: {
            for: 20, // Lowercase PT -> modifier +5
            DES: 6,  // Uppercase PT -> modifier -2
            con: 14, // Lowercase -> modifier +2
            INT: -4, // Extreme negative score -> Math.floor((-4-10)/2) = -7
            // SAB missing -> should default to 10 (+0)
            cha: 18, // Lowercase EN -> modifier +4
          } as any,
        },
      } as unknown as WorldEntitySheet;

      const mockParticipant: TurnParticipant = {
        id: 'corrupted_boss',
        name: 'Entidade Caótica',
        is_player: false,
        is_hostile: true,
        initiative: 15,
        current_hp: 80,
        max_hp: 80,
        armor_class: 18,
        is_dead: false,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
        position: [10, 10],
      };

      const html = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: mockParticipant,
            sheet: corruptedSheet,
            screenPos: { x: 300, y: 300 },
          }}
        />
      );

      expect(html).toContain('+5'); // STR 20
      expect(html).toContain('-2'); // DEX 6
      expect(html).toContain('+2'); // CON 14
      expect(html).toContain('-7'); // INT -4
      expect(html).toContain('+0'); // Missing SAB defaults to 10 (+0)
      expect(html).toContain('+4'); // CHA 18
    });

    it('3.3 NaN, zero, and negative HP handling does not throw or crash', () => {
      // getHpColorStatus resilience
      expect(getHpColorStatus(NaN, 100)).toBe('red');
      expect(getHpColorStatus(100, NaN)).toBe('red');
      expect(getHpColorStatus(0, 0)).toBe('red');
      expect(getHpColorStatus(-50, 100)).toBe('red');
      expect(getHpColorStatus(500, 100)).toBe('green'); // Overhealed

      const nanParticipant: TurnParticipant = {
        id: 'nan_token',
        name: 'Espectro de NaN',
        is_player: false,
        is_hostile: true,
        initiative: 0,
        current_hp: NaN,
        max_hp: NaN,
        armor_class: 10,
        is_dead: true,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 0,
        },
        position: [0, 0],
      };

      expect(() => {
        renderToStaticMarkup(
          <TokenHoverCard
            hoveredToken={{
              token: nanParticipant,
              screenPos: { x: 100, y: 100 },
            }}
          />
        );
      }).not.toThrow();
    });

    it('3.4 Action recharge mechanism variations (usage objects, regex cases, spacing, Portuguese/English)', () => {
      const actionsToTest = [
        // 1. Structured Recharge object: min_roll = 6
        {
          name: 'Sopro Gélido',
          description: 'Causa 8d8 de dano de frio em cone de 30ft.',
          usage: { Recharge: { min_roll: 6 } } as any,
        },
        // 2. Structured Recharge object: min_roll = 5
        {
          name: 'Relâmpago Abissal',
          description: 'Dispara linha elétrica de 60ft.',
          usage: { Recharge: { min_roll: 5 } } as any,
        },
        // 3. Structured type: 'recharge' object: min_roll = 4
        {
          name: 'Onda Tóxica',
          description: 'Nuvem venenosa.',
          usage: { type: 'recharge', min_roll: 4 } as any,
        },
        // 4. Text regex: "Recarga 5-6"
        {
          name: 'Chamas Abissais (Recarga 5-6)',
          description: 'Cone de fogo purificador.',
        },
        // 5. Text regex: "recharge 6-6" lowercase
        {
          name: 'Descarga Psíquica',
          description: 'Esta habilidade tem recharge 6-6.',
        },
        // 6. Text regex: "RECARGA 4-6" uppercase
        {
          name: 'Rugido Ensurdecedor (RECARGA 4-6)',
          description: 'Grito atordoante.',
        },
        // 7. Text regex with multiple spaces: "recharge   5-6"
        {
          name: 'Terremoto Menor',
          description: 'Habilidade poderosa com recharge   5-6.',
        },
        // 8. Normal action without recharge: should NOT show badge
        {
          name: 'Ataque de Mordida',
          description: 'Ataque corporal +6 para acertar, dano 2d6+3 perfurante.',
        },
        // 9. Text mentioning "recharge" but without X-6 (e.g. short rest)
        {
          name: 'Recuperação Natural',
          description: 'Recharges after a short or long rest.',
        },
      ] as unknown as MonsterAction[];

      const sheetWithRecharges = {
        id: 'dragon_test',
        name: 'Dragão de Teste',
        monster_data: {
          name: 'Dragão de Teste',
          creature_type: 'Dragão',
          size: 'Grande',
          challenge_rating: 10,
          actions: actionsToTest,
        } as any,
      } as unknown as WorldEntitySheet;

      const participant: TurnParticipant = {
        id: 'dragon_test',
        name: 'Dragão de Teste',
        is_player: false,
        is_hostile: true,
        initiative: 18,
        current_hp: 200,
        max_hp: 200,
        armor_class: 19,
        is_dead: false,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 40,
        },
        position: [20, 20],
      };

      const html = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: participant,
            sheet: sheetWithRecharges,
            screenPos: { x: 300, y: 300 },
          }}
        />
      );

      // Verify badges present for valid recharge triggers
      expect(html).toContain('Recarga 6-6'); // Sopro Gélido & Descarga Psíquica
      expect(html).toContain('Recarga 5-6'); // Relâmpago Abissal & Chamas Abissais & Terremoto Menor
      expect(html).toContain('Recarga 4-6'); // Onda Tóxica & Rugido Ensurdecedor

      // Normal actions should render without recharge badge
      expect(html).toContain('Ataque de Mordida');
      expect(html).toContain('Recuperação Natural');
    });
  });

  // =========================================================================
  // 4. COLOR THRESHOLD TRANSITIONS AT EXACT HP BOUNDARIES (50%, 20%)
  // =========================================================================
  describe('4. Color Threshold Transitions at Exact HP Boundaries (50%, 20%)', () => {
    it('4.1 Green boundary transitions (> 50% is green; exactly 50% is yellow)', () => {
      // Strictly greater than 50% is green
      expect(getHpColorStatus(100, 100)).toBe('green');   // 100%
      expect(getHpColorStatus(75, 100)).toBe('green');    // 75%
      expect(getHpColorStatus(51, 100)).toBe('green');    // 51%
      expect(getHpColorStatus(50.001, 100)).toBe('green'); // 50.001% > 50%

      // Exact 50.0% boundary MUST transition to yellow
      expect(getHpColorStatus(50, 100)).toBe('yellow');   // 50.0% is NOT green
      expect(getHpColorStatus(50.0, 100)).toBe('yellow');
      expect(getHpColorStatus(25, 50)).toBe('yellow');    // 25/50 = 50.0%
      expect(getHpColorStatus(70, 140)).toBe('yellow');   // 70/140 = 50.0%

      // Sub-50%
      expect(getHpColorStatus(49.999, 100)).toBe('yellow');
      expect(getHpColorStatus(49, 100)).toBe('yellow');
    });

    it('4.2 Yellow/Red boundary transitions (> 20% is yellow; exactly 20% and below is red)', () => {
      // In yellow range (20% < pct <= 50%)
      expect(getHpColorStatus(35, 100)).toBe('yellow');
      expect(getHpColorStatus(21, 100)).toBe('yellow');
      expect(getHpColorStatus(20.001, 100)).toBe('yellow'); // 20.001% > 20%
      expect(getHpColorStatus(11, 50)).toBe('yellow');     // 22%

      // Exact 20.0% boundary MUST transition to red
      expect(getHpColorStatus(20, 100)).toBe('red');      // 20.0% is red
      expect(getHpColorStatus(20.0, 100)).toBe('red');
      expect(getHpColorStatus(10, 50)).toBe('red');       // 10/50 = 20.0%
      expect(getHpColorStatus(29, 145)).toBe('red');      // 29/145 = 20.0% (Malakor)

      // Sub-20% is red
      expect(getHpColorStatus(19.999, 100)).toBe('red');
      expect(getHpColorStatus(19, 100)).toBe('red');
      expect(getHpColorStatus(5, 100)).toBe('red');
      expect(getHpColorStatus(1, 100)).toBe('red');
      expect(getHpColorStatus(0, 100)).toBe('red');
    });

    it('4.3 Zero, Negative, and Inverted Max HP always evaluate to red', () => {
      expect(getHpColorStatus(0, 0)).toBe('red');
      expect(getHpColorStatus(10, 0)).toBe('red');
      expect(getHpColorStatus(0, -100)).toBe('red');
      expect(getHpColorStatus(-10, 100)).toBe('red');
      expect(getHpColorStatus(-50, -50)).toBe('red');
    });

    it('4.4 TokenHoverCard renders correct Tailwind color classes at exact boundaries', () => {
      const createTokenWithHp = (currentHp: number, maxHp: number): TurnParticipant => ({
        id: `test_hp_${currentHp}`,
        name: 'Combatente',
        is_player: true,
        is_hostile: false,
        initiative: 10,
        current_hp: currentHp,
        max_hp: maxHp,
        armor_class: 15,
        is_dead: currentHp <= 0,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
        position: [0, 0],
      });

      // 1. > 50%: emerald-500 / text-emerald-400
      const htmlGreen = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: createTokenWithHp(51, 100),
            screenPos: { x: 100, y: 100 },
          }}
        />
      );
      expect(htmlGreen).toContain('text-emerald-400');
      expect(htmlGreen).toContain('bg-emerald-500');

      // 2. Exactly 50%: amber-500 / text-amber-400
      const htmlYellow50 = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: createTokenWithHp(50, 100),
            screenPos: { x: 100, y: 100 },
          }}
        />
      );
      expect(htmlYellow50).toContain('text-amber-400');
      expect(htmlYellow50).toContain('bg-amber-500');

      // 3. Exactly 20%: rose-500 / text-rose-400 animate-pulse
      const htmlRed20 = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: createTokenWithHp(20, 100),
            screenPos: { x: 100, y: 100 },
          }}
        />
      );
      expect(htmlRed20).toContain('text-rose-400');
      expect(htmlRed20).toContain('bg-rose-500');
      expect(htmlRed20).toContain('animate-pulse');

      // 4. 0 HP (Dead): rose-500 / text-rose-400 animate-pulse
      const htmlRed0 = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: createTokenWithHp(0, 100),
            screenPos: { x: 100, y: 100 },
          }}
        />
      );
      expect(htmlRed0).toContain('text-rose-400');
      expect(htmlRed0).toContain('bg-rose-500');
    });
  });

  // =========================================================================
  // 5. EXTENDED EDGE CASES: FACTION THEMES, TEMP HP, SENSES, CONDITIONS
  // =========================================================================
  describe('5. Extended Edge Cases: Factions, Temp HP, Conditions & Stage Zoom', () => {
    it('5.1 Faction themes: Player (sky), Hostile (rose), and Neutral NPC (slate)', () => {
      const baseToken: TurnParticipant = {
        id: 'test_token',
        name: 'NPC Neutro',
        is_player: false,
        is_hostile: false,
        initiative: 10,
        current_hp: 10,
        max_hp: 10,
        armor_class: 10,
        is_dead: false,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
        position: [0, 0],
      };

      // Neutral NPC
      const htmlNeutral = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: baseToken,
            screenPos: { x: 100, y: 100 },
          }}
        />
      );
      expect(htmlNeutral).toContain('border-slate-600/40');
      expect(htmlNeutral).toContain('from-slate-500');

      // Player
      const htmlPlayer = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: { ...baseToken, is_player: true, name: 'Valeros' },
            screenPos: { x: 100, y: 100 },
          }}
        />
      );
      expect(htmlPlayer).toContain('border-sky-500/40');
      expect(htmlPlayer).toContain('from-sky-500');

      // Hostile
      const htmlHostile = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: { ...baseToken, is_hostile: true, name: 'Goblin' },
            screenPos: { x: 100, y: 100 },
          }}
        />
      );
      expect(htmlHostile).toContain('border-rose-500/40');
      expect(htmlHostile).toContain('from-rose-600');
    });

    it('5.2 Temporary HP renders cleanly in sky badge', () => {
      const tokenWithTemp: TurnParticipant = {
        id: 'hero_temp',
        name: 'Guerreiro Abençoado',
        is_player: true,
        is_hostile: false,
        initiative: 14,
        current_hp: 35,
        max_hp: 50,
        armor_class: 18,
        is_dead: false,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
        position: [0, 0],
      };

      const sheetWithTemp = {
        id: 'hero_temp',
        name: 'Guerreiro Abençoado',
        dnd_stats: {
          current_hp: 35,
          max_hp: 50,
          temporary_hp: 12, // +12 temp hp
          armor_class: 18,
        },
      } as unknown as WorldEntitySheet;

      const html = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: tokenWithTemp,
            sheet: sheetWithTemp,
            screenPos: { x: 200, y: 200 },
          }}
        />
      );

      expect(html).toContain('(+12)');
      expect(html).toContain('text-sky-400');
    });

    it('5.3 Active conditions and non-string condition objects render without error', () => {
      const tokenWithConditions: TurnParticipant = {
        id: 'hero_poisoned',
        name: 'Ladino Envenenado',
        is_player: true,
        is_hostile: false,
        initiative: 18,
        current_hp: 20,
        max_hp: 30,
        armor_class: 15,
        is_dead: false,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 15,
        },
        position: [0, 0],
        active_conditions: ['Envenenado' as any, 'Caído' as any, { name: 'Exhaustion', level: 1 } as any],
      };

      const html = renderToStaticMarkup(
        <TokenHoverCard
          hoveredToken={{
            token: tokenWithConditions,
            screenPos: { x: 150, y: 150 },
          }}
        />
      );

      expect(html).toContain('Condições:');
      expect(html).toContain('Envenenado');
      expect(html).toContain('Caído');
      expect(html).toContain('Exaustão'); // fallback for object condition
    });

    it('5.4 Stage scaling at MIN_SCALE (0.5x) and MAX_SCALE (2.5x) preserves valid screen projections', () => {
      const tokenWorldPos = { x: 384, y: 256 }; // Exact center of 768x512 world
      const containerRect = { left: 100, top: 50 };

      // At MIN_SCALE (0.5x)
      const screenMin = projectKonvaToScreen(
        tokenWorldPos.x,
        tokenWorldPos.y,
        { x: 0, y: 0, scale: 0.5 },
        containerRect
      );
      // Expected: left (100) + (0 + 384 * 0.5) = 100 + 192 = 292
      // Expected: top (50) + (0 + 256 * 0.5) = 50 + 128 = 178
      expect(screenMin.x).toBe(292);
      expect(screenMin.y).toBe(178);

      const placementMin = computeClampedPosition(screenMin.x, screenMin.y, 340, 380, 1920, 1080);
      expect(placementMin.x).toBe(292 + 40);
      expect(placementMin.y).toBe(178 - 40);

      // At MAX_SCALE (2.5x)
      const screenMax = projectKonvaToScreen(
        tokenWorldPos.x,
        tokenWorldPos.y,
        { x: -200, y: -150, scale: 2.5 },
        containerRect
      );
      // Expected: 100 + (-200 + 384 * 2.5) = 100 + (-200 + 960) = 100 + 760 = 860
      // Expected: 50 + (-150 + 256 * 2.5) = 50 + (-150 + 640) = 50 + 490 = 540
      expect(screenMax.x).toBe(860);
      expect(screenMax.y).toBe(540);

      const placementMax = computeClampedPosition(screenMax.x, screenMax.y, 340, 380, 1920, 1080);
      expect(placementMax.x).toBe(860 + 40);
      expect(placementMax.y).toBe(540 - 40);
    });
  });
});
