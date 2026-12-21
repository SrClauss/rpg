/**
 * chal2_m4_compact_tokens_stress.test.tsx
 * Empirical Adversarial Challenge Test Suite for Milestone M4 (Challenger M4.2)
 *
 * Scope:
 * 1. Token clearance & overhang in 32px and 36px cells (mathematical verification of halo, HP ring, initial, pips <= cell boundary)
 * 2. Badge suppression (complete absence of Name banner <Rect>/<Text>, AC shield <Path>, and CR pill <Rect>/<Text> when isCompact=true)
 * 3. Condition micro-pips (getCompactPipPositions geometry, distance <= radius, upper inner arc, symmetry)
 * 4. Rich Hover Card stress (Boss Karthus, Player character, senses, alignment, flavor text, legendary actions, malformed/missing fields)
 * 5. Viewport edge clamping on 24x16 and 30x20 maps (computeClampedPosition, boundary edge cases, live rendered style)
 */

import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// Mock konva and react-konva for headless node testing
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

import { TokenBadges, getCompactPipPositions } from '../canvas/tokens/TokenBadges';
import TacticalToken from '../canvas/tokens/TacticalToken';
import TokenHoverCard from '../canvas/tokens/TokenHoverCard';
import { computeClampedPosition } from '../canvas/utils/clamping';
import { useTacticalStore } from '../store/useTacticalStore';
import { bossLairScenario, bossLairEntities } from '../scenarios/bossLair';
import { villageScenario } from '../scenarios/village';
import type { TurnParticipant, WorldEntitySheet } from '../types';

describe('Challenger M4.2 - Suite 1: Mathematical Clearance & Overhang Verification', () => {
  it('1.1 32px cell: verifies all visual token elements strictly respect 16px cell half-width', () => {
    const cellSize = 32;
    const cellHalfWidth = cellSize / 2; // 16.0px
    const radius = Math.round(cellSize * 0.42); // 13px
    const isCompact = cellSize <= 48 || radius <= 20; // true

    expect(cellHalfWidth).toBe(16.0);
    expect(radius).toBe(13);
    expect(isCompact).toBe(true);

    // 1. Halo outer radius
    const haloRadius = radius + (isCompact ? 2.5 : 6.5); // 15.5px
    expect(haloRadius).toBe(15.5);
    expect(haloRadius).toBeLessThanOrEqual(cellHalfWidth);
    const haloClearance = cellHalfWidth - haloRadius;
    expect(haloClearance).toBe(0.5); // 0.5px margin to cell boundary

    // 2. Selection ring radius
    const selectionRingRadius = radius + (isCompact ? 2.5 : 6.5);
    expect(selectionRingRadius).toBeLessThanOrEqual(cellHalfWidth);

    // 3. HP ring outer radius
    const hpRingOuterRadius = isCompact ? radius + 2.5 : radius + 4.5;
    expect(hpRingOuterRadius).toBe(15.5);
    expect(hpRingOuterRadius).toBeLessThanOrEqual(cellHalfWidth);

    // 4. Token metallic bezel
    expect(radius).toBeLessThanOrEqual(cellHalfWidth);

    // 5. Initial avatar extent (centered, box width = radius * 2 = 26px)
    const initialExtent = radius; // +/- 13px from center
    expect(initialExtent).toBeLessThanOrEqual(cellHalfWidth);

    // 6. Condition micro-pips (orbit + pip radius)
    const pipPositions = getCompactPipPositions(4, radius);
    for (const pip of pipPositions) {
      const pipCenterDist = Math.hypot(pip.x, pip.y);
      const pipOuterDist = pipCenterDist + 2.2; // 2.2px circle radius
      expect(pipOuterDist).toBeLessThanOrEqual(cellHalfWidth);
      // In fact, it must stay strictly inside the token circle
      expect(pipOuterDist).toBeLessThanOrEqual(radius + 0.01);
    }
  });

  it('1.2 36px cell: verifies all visual token elements strictly respect 18px cell half-width', () => {
    const cellSize = 36;
    const cellHalfWidth = cellSize / 2; // 18.0px
    const radius = Math.round(cellSize * 0.42); // 15px
    const isCompact = cellSize <= 48 || radius <= 20; // true

    expect(cellHalfWidth).toBe(18.0);
    expect(radius).toBe(15);
    expect(isCompact).toBe(true);

    // 1. Halo outer radius
    const haloRadius = radius + (isCompact ? 2.5 : 6.5); // 17.5px
    expect(haloRadius).toBe(17.5);
    expect(haloRadius).toBeLessThanOrEqual(cellHalfWidth);
    const haloClearance = cellHalfWidth - haloRadius;
    expect(haloClearance).toBe(0.5);

    // 2. HP ring outer radius
    const hpRingOuterRadius = isCompact ? radius + 2.5 : radius + 4.5;
    expect(hpRingOuterRadius).toBe(17.5);
    expect(hpRingOuterRadius).toBeLessThanOrEqual(cellHalfWidth);

    // 3. Condition micro-pips (orbit + pip radius)
    const pipPositions = getCompactPipPositions(4, radius);
    for (const pip of pipPositions) {
      const pipCenterDist = Math.hypot(pip.x, pip.y);
      const pipOuterDist = pipCenterDist + 2.2;
      expect(pipOuterDist).toBeLessThanOrEqual(cellHalfWidth);
      expect(pipOuterDist).toBeLessThanOrEqual(radius + 0.01);
    }
  });

  it('1.3 sweeps compact cell sizes [32..48] and verifies zero bleed across neighbor cells', () => {
    for (let c = 32; c <= 48; c += 2) {
      const halfWidth = c / 2;
      const r = Math.round(c * 0.42);
      const isCompact = c <= 48 || r <= 20;

      const haloR = r + (isCompact ? 2.5 : 6.5);
      const hpOuterR = isCompact ? r + 2.5 : r + 4.5;

      expect(haloR).toBeLessThanOrEqual(halfWidth);
      expect(hpOuterR).toBeLessThanOrEqual(halfWidth);

      const pips = getCompactPipPositions(4, r);
      for (const p of pips) {
        expect(Math.hypot(p.x, p.y) + 2.2).toBeLessThanOrEqual(halfWidth);
      }
    }
  });

  it('1.4 renders TacticalToken at 32px and 36px and inspects Konva halo radius in markup', () => {
    const participant: TurnParticipant = {
      id: 'token_valeros',
      name: 'Valeros',
      is_player: true,
      is_hostile: false,
      initiative: 14,
      current_hp: 20,
      max_hp: 20,
      armor_class: 18,
      is_dead: false,
      position: [10, 10],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    // 32px cell: radius 13 -> halo radius 15.5
    const markup32 = renderToStaticMarkup(
      React.createElement(TacticalToken, {
        participant,
        cellSize: 32,
        isActiveTurn: true,
      })
    );
    expect(markup32).toContain('radius="15.5"');
    expect(markup32).not.toContain('radius="19.5"'); // standard halo radius + 6.5 would be 19.5

    // 36px cell: radius 15 -> halo radius 17.5
    const markup36 = renderToStaticMarkup(
      React.createElement(TacticalToken, {
        participant,
        cellSize: 36,
        isActiveTurn: true,
      })
    );
    expect(markup36).toContain('radius="17.5"');
    expect(markup36).not.toContain('radius="21.5"'); // standard halo radius + 6.5 would be 21.5
  });
});

describe('Challenger M4.2 - Suite 2: Complete Konva Badge Suppression in Compact Mode', () => {
  const fullParticipant: TurnParticipant = {
    id: 'hero_valeros',
    name: 'Valeros, o Guardião Lendário',
    is_player: true,
    is_hostile: false,
    initiative: 16,
    current_hp: 30,
    max_hp: 30,
    armor_class: 19,
    level_or_cr: 'Nível 5',
    is_dead: false,
    position: [15, 15],
    active_conditions: ['Poisoned', 'Stunned', 'Blinded'],
    actions_budget: {
      action_used: false,
      bonus_action_used: false,
      reaction_used: false,
      movement_remaining_ft: 30,
    },
  };

  it('2.1 TokenBadges with compact=true completely omits Text name, AC shield Path, and CR Rect', () => {
    const markup = renderToStaticMarkup(
      React.createElement(TokenBadges, {
        participant: fullParticipant,
        radius: 15,
        compact: true,
      })
    );

    // 1. Name banner suppressed
    expect(markup).not.toContain('Valeros');
    expect(markup).not.toContain('Valeros, o Guardião Lendário');

    // 2. AC medieval shield path suppressed
    expect(markup).not.toContain('<Path');
    expect(markup).not.toContain('M -9 -9 L 9 -9');

    // 3. CR pill rect suppressed
    expect(markup).not.toContain('N5');
    expect(markup).not.toContain('Nível 5');

    // 4. In compact mode, condition icons are micro-pips (<Circle>), NOT <Text>
    // Total <Text> elements in compact TokenBadges when alive MUST BE ZERO!
    expect(markup).not.toContain('<Text');

    // 5. Total <Rect> elements (name tag bg, CR pill bg) MUST BE ZERO!
    expect(markup).not.toContain('<Rect');

    // 6. Confirms HP ring Arcs and micro-pip Circles are rendered
    expect(markup).toContain('<Arc');
    expect(markup).toContain('<Circle');
  });

  it('2.2 TokenBadges auto-detects compact mode when radius <= 20 and compact is undefined', () => {
    for (const testRadius of [10, 13, 15, 18, 20]) {
      const markup = renderToStaticMarkup(
        React.createElement(TokenBadges, {
          participant: fullParticipant,
          radius: testRadius,
        })
      );
      expect(markup).not.toContain('<Text');
      expect(markup).not.toContain('<Path');
      expect(markup).not.toContain('<Rect');
    }
  });

  it('2.3 TokenBadges renders all badges when compact=false and radius > 20', () => {
    const markup = renderToStaticMarkup(
      React.createElement(TokenBadges, {
        participant: fullParticipant,
        radius: 27,
        compact: false,
      })
    );

    // Name banner present
    expect(markup).toContain('Valeros, o Gu');
    // AC shield Path present
    expect(markup).toContain('<Path');
    expect(markup).toContain('text="19"');
    // CR pill present
    expect(markup).toContain('text="N5"');
    // Condition symbols present in Text
    expect(markup).toContain('text="☠"');
  });

  it('2.4 TacticalToken in compact mode suppresses all badges and renders only clean initial avatar', () => {
    const markup = renderToStaticMarkup(
      React.createElement(TacticalToken, {
        participant: fullParticipant,
        cellSize: 36,
        useLetterAvatar: true,
      })
    );

    // The ONLY Text element should be the 'V' initial avatar
    const textMatches = markup.match(/<Text[^>]*>/g) || [];
    expect(textMatches.length).toBe(1);
    expect(markup).toContain('text="V"');

    // No AC shield Path
    expect(markup).not.toContain('<Path');
    // No Name tag or CR pill Rect
    expect(markup).not.toContain('<Rect');
  });
});

describe('Challenger M4.2 - Suite 3: Condition Micro-Pips Geometry & Arc Positioning', () => {
  it('3.1 asserts getCompactPipPositions places all pips strictly inside radius for counts 1..10', () => {
    const testRadii = [10, 12, 13, 15, 18, 20];

    for (const radius of testRadii) {
      for (let count = 1; count <= 10; count++) {
        const pips = getCompactPipPositions(count, radius);
        expect(pips.length).toBe(count);

        for (let i = 0; i < pips.length; i++) {
          const pip = pips[i];
          const dist = Math.hypot(pip.x, pip.y);

          // Center distance strictly less than radius
          expect(dist).toBeLessThan(radius);

          // Y is strictly negative (upper arc)
          expect(pip.y).toBeLessThan(0);

          // X is within [-radius, radius]
          expect(pip.x).toBeGreaterThanOrEqual(-radius);
          expect(pip.x).toBeLessThanOrEqual(radius);
        }
      }
    }
  });

  it('3.2 verifies bilateral symmetry and monotonic left-to-right ordering of pips', () => {
    const radius = 15;
    for (let count = 2; count <= 8; count++) {
      const pips = getCompactPipPositions(count, radius);

      // Check strictly left-to-right
      for (let i = 0; i < pips.length - 1; i++) {
        expect(pips[i].x).toBeLessThan(pips[i + 1].x);
      }

      // Check bilateral symmetry around y-axis
      for (let i = 0; i < Math.floor(count / 2); i++) {
        const left = pips[i];
        const right = pips[count - 1 - i];
        expect(Math.abs(left.x + right.x)).toBeLessThanOrEqual(0.15); // x_left ≈ -x_right
        expect(Math.abs(left.y - right.y)).toBeLessThanOrEqual(0.15); // y_left ≈ y_right
      }
    }
  });

  it('3.3 handles count <= 0 gracefully by returning empty array', () => {
    expect(getCompactPipPositions(0, 15)).toEqual([]);
    expect(getCompactPipPositions(-3, 15)).toEqual([]);
  });

  it('3.4 TokenBadges clamps compact condition pips to at most 4 even with 10 active conditions', () => {
    const conditionsMany = [
      'Poisoned', 'Stunned', 'Blinded', 'Burning', 'Prone',
      'Charmed', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible',
    ];
    const participant: TurnParticipant = {
      id: 'token_hydra',
      name: 'Hydra',
      is_player: false,
      is_hostile: true,
      initiative: 10,
      current_hp: 50,
      max_hp: 50,
      armor_class: 15,
      is_dead: false,
      position: [10, 10],
      active_conditions: conditionsMany as any,
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    const markup = renderToStaticMarkup(
      React.createElement(TokenBadges, {
        participant,
        radius: 15,
        compact: true,
      })
    );

    // In compact mode, slice(0, 4) limits pips to 4
    const pipMatches = markup.match(/radius="2.2"/g) || [];
    expect(pipMatches.length).toBe(4);
  });
});

describe('Challenger M4.2 - Suite 4: Rich Hover Card Stress Testing', () => {
  beforeEach(() => {
    useTacticalStore.setState({
      playerEntities: { ...bossLairEntities },
      hoveredToken: null,
    });
  });

  it('4.1 renders Boss Creature (Karthus) with Senses, Alignment, Flavor Text, Legendary Actions, and Lair', () => {
    const bossParticipant = bossLairScenario.participants.find((p) => p.id === 'boss_malakor')!;
    const bossSheet = bossLairEntities.boss_malakor;

    useTacticalStore.setState({
      hoveredToken: {
        token: bossParticipant,
        screenPos: { x: 500, y: 350 },
        sheet: bossSheet,
      },
    });

    const html = renderToStaticMarkup(
      React.createElement(TokenHoverCard, {
        containerBounds: { width: 1920, height: 1080 },
      })
    );

    // Name & Subtitle
    expect(html).toContain('Karthus, o Devorador');
    expect(html).toContain('Medium');
    expect(html).toContain('Leal e Mau');

    // Description / Flavor Text
    expect(html).toContain('Arquimago abissal em armadura negra de obsidiana');

    // Senses
    expect(html).toContain('Visão no Escuro 120ft');
    expect(html).toContain('Percepção Passiva 15');

    // Stats
    expect(html).toContain('145'); // HP
    expect(html).toContain('19');  // CA

    // Legendary Actions budget & actions
    expect(html).toContain('Ações Lendárias');
    expect(html).toContain('3/3 / rodada');
    expect(html).toContain('Teleporte Sombrio');
    expect(html).toContain('1 ação');
    expect(html).toContain('Onda de Choque Rúnica');
    expect(html).toContain('2 ações');

    // Lair details & regional effects
    expect(html).toContain('A câmara do trono pulsa com energia profana');
    expect(html).toContain('Névoa sulfurosa obscurece a visão além de 60 pés');
  });

  it('4.2 renders Player Character (Valeros) with Class, 6 Ability Modifiers, Temp HP, and NO Legendary block', () => {
    const valerosParticipant = villageScenario.participants.find((p) => p.id === 'hero_valeros')!;
    const valerosSheet: WorldEntitySheet = {
      id: 'hero_valeros',
      name: 'Valeros Guardião',
      entity_type: 'Player',
      description: 'Guerreiro veterano de mil batalhas.',
      memory_impacts: [],
      custom_flags: {
        class: 'Guerreiro',
        alignment: 'Leal e Bom',
      },
      dnd_stats: {
        current_hp: 25,
        max_hp: 28,
        temporary_hp: 5,
        armor_class: 18,
        proficiencies: [],
        spell_slots_total: {},
        spell_slots_used: {},
        conditions: [],
        class_resources: {},
        ability_scores: {
          FOR: 18,
          DES: 12,
          CON: 16,
          INT: 10,
          SAB: 12,
          CAR: 8,
        },
      },
    };

    useTacticalStore.setState({
      hoveredToken: {
        token: valerosParticipant,
        screenPos: { x: 300, y: 200 },
        sheet: valerosSheet,
      },
    });

    const html = renderToStaticMarkup(
      React.createElement(TokenHoverCard, {
        containerBounds: { width: 1920, height: 1080 },
      })
    );

    // Subtitle & Alignment
    expect(html).toContain('Guerreiro • Leal e Bom');

    // Temp HP (+5)
    expect(html).toContain('(+5)');
    expect(html).toContain('25');
    expect(html).toContain('/28');

    // 6 Ability Modifiers (+4, +1, +3, +0, +1, -1)
    expect(html).toContain('+4');
    expect(html).toContain('+3');
    expect(html).toContain('+0');
    expect(html).toContain('-1');

    // NO legendary actions block for standard player
    expect(html).not.toContain('Ações Lendárias');
    expect(html).not.toContain('Covil');
  });

  it('4.3 survives malformed, missing, and adversarial sheet data without crashing', () => {
    const testCases: Array<{ label: string; sheet: any; tokenOverrides?: Partial<TurnParticipant> }> = [
      {
        label: 'Completely undefined sheet',
        sheet: undefined,
      },
      {
        label: 'Empty sheet object',
        sheet: {} as any,
      },
      {
        label: 'Corrupted monster_data (empty object)',
        sheet: { monster_data: {} } as any,
      },
      {
        label: 'Corrupted senses array with nulls, numbers, strange objects',
        sheet: {
          monster_data: {
            senses: [null, undefined, 42, 'Sentido Místico 30ft', { foo: 'bar' }, { type: 'Darkvision', range_feet: 60 }],
          },
        } as any,
      },
      {
        label: 'Corrupted actions array with missing action_type, description, name',
        sheet: {
          monster_data: {
            actions: [
              { name: 'Golpe Fantasma', description: 'Ataca sem tipo' },
              { name: 'Sopro de Gelo', action_type: 'Action', usage: { Recharge: { min_roll: 5 } } },
            ],
          },
        } as any,
      },
      {
        label: 'Legendary block with empty values and missing fields',
        sheet: {
          monster_data: {
            legendary: {
              current_legendary_actions: 0,
              max_legendary_actions: 0,
            },
          },
        } as any,
      },
      {
        label: 'Empty ability scores object (defaults to 10 -> +0)',
        sheet: {
          dnd_stats: {
            ability_scores: {},
          },
        } as any,
      },
      {
        label: 'Resistances object with empty defense arrays and nonmagical resistance flag',
        sheet: {
          monster_data: {
            resistances: {
              damage_vulnerabilities: [],
              damage_resistances: [],
              damage_immunities: [],
              condition_immunities: [],
              nonmagical_physical_resistance: true,
            },
          },
        } as any,
      },
      {
        label: 'Pathological HP values (0/0, negative HP, extreme max HP)',
        sheet: {
          dnd_stats: {
            current_hp: -50,
            max_hp: 0,
          },
        } as any,
      },
      {
        label: 'Exhaustion condition object and special character name',
        sheet: undefined,
        tokenOverrides: {
          name: '<script>alert("xss")</script> & 特殊文字',
          active_conditions: [{ Exhaustion: 4 } as any, 'Burning'],
        },
      },
    ];

    const baseParticipant: TurnParticipant = {
      id: 'stress_token',
      name: 'Entidade de Teste',
      is_player: false,
      is_hostile: true,
      initiative: 10,
      current_hp: 10,
      max_hp: 10,
      armor_class: 12,
      is_dead: false,
      position: [5, 5],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    for (const tc of testCases) {
      const activeToken = { ...baseParticipant, ...tc.tokenOverrides };
      expect(() => {
        const html = renderToStaticMarkup(
          React.createElement(TokenHoverCard, {
            hoveredToken: {
              token: activeToken,
              screenPos: { x: 400, y: 300 },
              sheet: tc.sheet,
            },
            containerBounds: { width: 1920, height: 1080 },
          })
        );
        expect(html.length).toBeGreaterThan(0);
        expect(html).toContain('role="tooltip"');
      }).not.toThrow();
    }
  });
});

describe('Challenger M4.2 - Suite 5: Viewport Edge Clamping & Projection on 24x16 and 30x20 Maps', () => {
  const cardWidth = 340;
  const cardHeight = 380;
  const tokenRadius = 15; // 36px cell has radius 15px
  const gap = 12;
  const margin = 16;

  it('5.1 24x16 map: clamps top-left and bottom-right corners cleanly inside 1024x768 viewport', () => {
    const viewportW = 1024;
    const viewportH = 768;

    // Top-Left corner: anchor at (18, 18)
    const topLeft = computeClampedPosition(18, 18, cardWidth, cardHeight, viewportW, viewportH, tokenRadius, gap, margin);
    // x = 18 + 15 + 12 = 45. 45 + 340 = 385 <= 1008
    expect(topLeft.x).toBe(45);
    expect(topLeft.flippedX).toBe(false);
    // y = 18 - 57 = -39 -> clamped to margin (16)
    expect(topLeft.y).toBe(margin);
    expect(topLeft.x + cardWidth).toBeLessThanOrEqual(viewportW - margin);
    expect(topLeft.y + cardHeight).toBeLessThanOrEqual(viewportH - margin);

    // Bottom-Right corner: anchor at (846, 558)
    // (cell 23, 15: 23*36+18=846, 15*36+18=558)
    const bottomRight = computeClampedPosition(846, 558, cardWidth, cardHeight, viewportW, viewportH, tokenRadius, gap, margin);
    // Right overflow: 846 + 15 + 12 + 340 = 1213 > 1008 -> flips left
    // x = 846 - 15 - 12 - 340 = 479
    expect(bottomRight.flippedX).toBe(true);
    expect(bottomRight.x).toBe(479);
    expect(bottomRight.x).toBeGreaterThanOrEqual(margin);
    expect(bottomRight.x + cardWidth).toBeLessThanOrEqual(viewportW - margin);

    // Bottom overflow: 558 + 380 = 938 > 752 -> flips above
    // candidateAbove = 558 - 15 - 12 - 380 = 151 >= 16
    expect(bottomRight.flippedY).toBe(true);
    expect(bottomRight.y).toBe(151);
    expect(bottomRight.y).toBeGreaterThanOrEqual(margin);
    expect(bottomRight.y + cardHeight).toBeLessThanOrEqual(viewportH - margin);
  });

  it('5.2 30x20 map: clamps extreme corner at (1062, 702) inside 1280x800 viewport', () => {
    const viewportW = 1280;
    const viewportH = 800;

    // Cell (29, 19): center = 29*36+18 = 1062, 19*36+18 = 702
    const pos = computeClampedPosition(1062, 702, cardWidth, cardHeight, viewportW, viewportH, tokenRadius, gap, margin);

    // Right overflow: 1062 + 15 + 12 + 340 = 1429 > 1264 -> flipped left
    // x = 1062 - 15 - 12 - 340 = 695
    expect(pos.flippedX).toBe(true);
    expect(pos.x).toBe(695);
    expect(pos.x).toBeGreaterThanOrEqual(margin);
    expect(pos.x + cardWidth).toBeLessThanOrEqual(viewportW - margin);

    // Bottom overflow: 702 - 57 + 380 = 1025 > 784 -> flipped above
    // candidateAbove = 702 - 15 - 12 - 380 = 295
    expect(pos.flippedY).toBe(true);
    expect(pos.y).toBe(295);
    expect(pos.y).toBeGreaterThanOrEqual(margin);
    expect(pos.y + cardHeight).toBeLessThanOrEqual(viewportH - margin);
  });

  it('5.3 handles ultra-tight viewport (smaller than card itself) safely without NaN or negative values', () => {
    const tightW = 320;
    const tightH = 300;
    const pos = computeClampedPosition(300, 280, cardWidth, cardHeight, tightW, tightH, tokenRadius, gap, margin);

    // Must clamp to margin and never be negative or NaN
    expect(pos.x).toBe(margin);
    expect(pos.y).toBe(margin);
    expect(Number.isFinite(pos.x)).toBe(true);
    expect(Number.isFinite(pos.y)).toBe(true);
  });

  it('5.4 renders TokenHoverCard at bottom-right corner and verifies inline position coordinates', () => {
    const participant: TurnParticipant = {
      id: 'token_boss_corner',
      name: 'Karthus Corner',
      is_player: false,
      is_hostile: true,
      initiative: 20,
      current_hp: 100,
      max_hp: 100,
      armor_class: 20,
      is_dead: false,
      position: [145, 95], // corner of 30x20
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 40,
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(TokenHoverCard, {
        hoveredToken: {
          token: participant,
          screenPos: { x: 1062, y: 702 },
        },
        containerBounds: { width: 1280, height: 800 },
      })
    );

    // Flipped to left: x = 682 (with tokenRadius 28 default in hover card: 1062 - 28 - 12 - 340 = 682)
    // Flipped above: y = 282 (1062 - 28 - 12 - 380 = 282)
    expect(html).toContain('left:682px');
    expect(html).toContain('top:282px');
    expect(html).toContain('pointer-events-auto');
    expect(html).toContain('role="tooltip"');
  });
});
