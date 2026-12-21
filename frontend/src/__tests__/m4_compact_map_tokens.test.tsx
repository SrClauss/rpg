/**
 * m4_compact_map_tokens.test.tsx
 * Comprehensive unit & integration test suite for Milestone M4:
 * - Scaled Compact Maps (24x16 & 30x20 dimensions, column labeling AA..AD, coordinate clamping)
 * - Clean Compact Tokens & Badges (suppressed board clutter, scaled 2px HP ring, inner-arc micro-pips)
 * - Deep Hover Sheet (Senses, Alignment, Flavor Text, Legendary Actions budget & chips, Lair details)
 */

import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';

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

import { renderToStaticMarkup } from 'react-dom/server';
import { getGridColumnLabel } from '../canvas/layers/GridLayer';
import { getCompactPipPositions, TokenBadges } from '../canvas/tokens/TokenBadges';
import TacticalToken from '../canvas/tokens/TacticalToken';
import TokenHoverCard from '../canvas/tokens/TokenHoverCard';
import { useTacticalStore } from '../store/useTacticalStore';
import { villageScenario } from '../scenarios/village';
import { ambushScenario } from '../scenarios/ambush';
import { bossLairScenario, bossLairEntities } from '../scenarios/bossLair';
import type { TurnParticipant } from '../types';

describe('Milestone M4: Scaled Compact Maps & Flexible Grids', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ status: 'success' }),
    } as any);
  });

  it('1.1 formats grid column labels beyond Z correctly (0..29)', () => {
    // 0..25 -> A..Z
    expect(getGridColumnLabel(0)).toBe('A');
    expect(getGridColumnLabel(1)).toBe('B');
    expect(getGridColumnLabel(24)).toBe('Y');
    expect(getGridColumnLabel(25)).toBe('Z');

    // 26..29 -> AA..AD (for 30-column boss maps)
    expect(getGridColumnLabel(26)).toBe('AA');
    expect(getGridColumnLabel(27)).toBe('AB');
    expect(getGridColumnLabel(28)).toBe('AC');
    expect(getGridColumnLabel(29)).toBe('AD');

    // Extended wrapping verification
    expect(getGridColumnLabel(51)).toBe('AZ');
    expect(getGridColumnLabel(52)).toBe('BA');
  });

  it('1.2 verifies demo scenarios define enlarged grid dimensions and 36px cell size', () => {
    // Village & Ambush: 24 cols x 16 rows, 36px
    expect(villageScenario.grid_cols).toBe(24);
    expect(villageScenario.grid_rows).toBe(16);
    expect(villageScenario.cell_size).toBe(36);

    expect(ambushScenario.grid_cols).toBe(24);
    expect(ambushScenario.grid_rows).toBe(16);
    expect(ambushScenario.cell_size).toBe(36);

    // Boss Lair: 30 cols x 20 rows, 36px
    expect(bossLairScenario.grid_cols).toBe(30);
    expect(bossLairScenario.grid_rows).toBe(20);
    expect(bossLairScenario.cell_size).toBe(36);
  });

  it('1.3 clamps movement bounds according to flexible grid dimensions in useTacticalStore', async () => {
    const store = useTacticalStore.getState();

    // 1. Village Scenario: 24 cols x 16 rows -> Max X = (24-1)*5 = 115ft, Max Y = (16-1)*5 = 75ft
    store.setScene(villageScenario);
    store.setSceneMode('combat');
    expect(useTacticalStore.getState().gridCols).toBe(24);
    expect(useTacticalStore.getState().gridRows).toBe(16);
    expect(useTacticalStore.getState().cellSize).toBe(36);

    const valeros = villageScenario.participants.find((p) => p.id === 'hero_valeros')!;
    valeros.position = [60.0, 60.0];
    valeros.actions_budget.movement_remaining_ft = 200;

    // Move to 110ft, 70ft should be within bounds and succeed
    const resVillage = await store.moveToken('hero_valeros', 110.0, 70.0);
    expect(resVillage.success).toBe(true);
    let currentParticipant = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
    expect(currentParticipant.position).toEqual([110.0, 70.0]);

    // Move beyond 115ft boundary -> clamps to 115.0, 75.0
    const resVillageClamp = await store.moveToken('hero_valeros', 130.0, 90.0);
    expect(resVillageClamp.success).toBe(true);
    currentParticipant = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'hero_valeros')!;
    expect(currentParticipant.position).toEqual([115.0, 75.0]);

    // 2. Boss Lair Scenario: 30 cols x 20 rows -> Max X = (30-1)*5 = 145ft, Max Y = (20-1)*5 = 95ft
    store.setScene(bossLairScenario);
    expect(useTacticalStore.getState().gridCols).toBe(30);
    expect(useTacticalStore.getState().gridRows).toBe(20);

    const karthus = bossLairScenario.participants.find((p) => p.id === 'boss_malakor')!;
    karthus.position = [100.0, 60.0];
    karthus.actions_budget.movement_remaining_ft = 200;

    const resBoss = await store.moveToken('boss_malakor', 140.0, 90.0);
    expect(resBoss.success).toBe(true);
    currentParticipant = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'boss_malakor')!;
    expect(currentParticipant.position).toEqual([140.0, 90.0]);

    // Move beyond 145ft -> clamps to 145.0, 95.0
    const resBossClamp = await store.moveToken('boss_malakor', 160.0, 110.0);
    expect(resBossClamp.success).toBe(true);
    currentParticipant = useTacticalStore.getState().scene!.participants.find((p) => p.id === 'boss_malakor')!;
    expect(currentParticipant.position).toEqual([145.0, 95.0]);
  });

  it('1.4 supports setGridDimensions and setCellSize store actions', () => {
    const store = useTacticalStore.getState();
    store.setScene(villageScenario);

    store.setGridDimensions(28, 18);
    expect(useTacticalStore.getState().gridCols).toBe(28);
    expect(useTacticalStore.getState().gridRows).toBe(18);
    expect(useTacticalStore.getState().scene?.grid_cols).toBe(28);
    expect(useTacticalStore.getState().scene?.grid_rows).toBe(18);

    store.setCellSize(32);
    expect(useTacticalStore.getState().cellSize).toBe(32);
    expect(useTacticalStore.getState().scene?.cell_size).toBe(32);
  });
});

describe('Milestone M4: Clean Compact Tokens & Badges', () => {
  it('2.1 computes inner-arc micro-pip positions strictly inside token radius', () => {
    const radius = 15; // 36px cell has radius ~15px
    const pips1 = getCompactPipPositions(1, radius);
    expect(pips1.length).toBe(1);
    expect(Math.hypot(pips1[0].x, pips1[0].y)).toBeLessThan(radius);

    const pips3 = getCompactPipPositions(3, radius);
    expect(pips3.length).toBe(3);
    for (const pip of pips3) {
      const dist = Math.hypot(pip.x, pip.y);
      expect(dist).toBeLessThan(radius);
      // Pips are placed along upper inner arc (negative y)
      expect(pip.y).toBeLessThan(0);
    }

    const pips5 = getCompactPipPositions(5, radius);
    expect(pips5.length).toBe(5);
    for (const pip of pips5) {
      expect(Math.hypot(pip.x, pip.y)).toBeLessThan(radius);
    }
  });

  it('2.2 suppresses name banner, AC shield, and CR pill in compact mode (radius <= 20)', () => {
    const participant: TurnParticipant = {
      id: 'token_goblin',
      name: 'Goblin Espreitador',
      is_player: false,
      is_hostile: true,
      initiative: 12,
      current_hp: 7,
      max_hp: 7,
      armor_class: 15,
      is_dead: false,
      position: [10, 10],
      level_or_cr: 'CR 1/4',
      active_conditions: ['Poisoned'],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    // Compact token: radius 15 (cellSize 36)
    const markupCompact = renderToStaticMarkup(
      React.createElement(TokenBadges, {
        participant,
        radius: 15,
        compact: true,
      })
    );

    // Board clutter should be suppressed: no text banners, no shield paths
    expect(markupCompact).not.toContain('Goblin Espreitador');
    expect(markupCompact).not.toContain('<Text');
    expect(markupCompact).not.toContain('<Path');

    // Micro-pips (2.2px radius circle) should be rendered
    expect(markupCompact).toContain('radius="2.2"');

    // Scaled HP Ring (innerRadius: radius + 0.5 = 15.5, outerRadius: radius + 2.5 = 17.5)
    // Hostile full-HP token renders crimson halo (#ef4444) instead of misleading bright green
    expect(markupCompact).toContain('fill="#ef4444"');
  });

  it('2.3 renders full board badges when compact is false and radius > 20', () => {
    const participant: TurnParticipant = {
      id: 'token_hero',
      name: 'Valeros Guardião',
      is_player: true,
      is_hostile: false,
      initiative: 15,
      current_hp: 28,
      max_hp: 28,
      armor_class: 18,
      is_dead: false,
      position: [15, 15],
      level_or_cr: 'Nível 3',
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    const markupStandard = renderToStaticMarkup(
      React.createElement(TokenBadges, {
        participant,
        radius: 27,
        compact: false,
      })
    );

    // Full badges should be visible
    expect(markupStandard).toContain('Valeros Guard');
    expect(markupStandard).toContain('text="18"');
    expect(markupStandard).toContain('text="N3"');
  });

  it('2.4 TacticalToken renders bold initial avatar with proportional font size in compact mode', () => {
    const participant: TurnParticipant = {
      id: 'token_boss',
      name: 'Karthus',
      is_player: false,
      is_hostile: true,
      initiative: 18,
      current_hp: 145,
      max_hp: 145,
      armor_class: 19,
      is_dead: false,
      position: [20, 20],
      token_role: 'Chefe',
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 40,
      },
    };

    // Cell size 36 -> radius 15px -> fontSize Math.round(15 * 0.85) = 13px
    const markupToken = renderToStaticMarkup(
      React.createElement(TacticalToken, {
        participant,
        cellSize: 36,
        compact: true,
        useLetterAvatar: true,
      })
    );

    // Initial avatar 'K' rendered with bold font
    expect(markupToken).toContain('text="K"');
    expect(markupToken).toContain('font-size="13"');
    expect(markupToken).toContain('font-style="bold"');
  });
});

describe('Milestone M4: Rich Deep Hover Sheet', () => {
  beforeEach(() => {
    useTacticalStore.setState({
      playerEntities: { ...bossLairEntities },
      hoveredToken: null,
    });
  });

  it('3.1 renders Senses, Alignment, and Flavor Notes in Hover Sheet', () => {
    const bossParticipant = bossLairScenario.participants.find((p) => p.id === 'boss_malakor')!;
    const bossSheet = bossLairEntities.boss_malakor;

    useTacticalStore.setState({
      hoveredToken: {
        token: bossParticipant,
        screenPos: { x: 400, y: 300 },
        sheet: bossSheet,
      },
    });

    const html = renderToStaticMarkup(
      React.createElement(TokenHoverCard, {
        containerBounds: { width: 1920, height: 1080 },
      })
    );

    // Header & Flavor notes
    expect(html).toContain('Karthus, o Devorador');
    expect(html).toMatch(/Arquimago abissal em armadura negra de obsidiana/i);

    // Alignment & Creature type subtitle
    expect(html).toMatch(/Leal e Mau/i);
    expect(html).toMatch(/Medium/i);

    // Senses
    expect(html).toMatch(/Visão no Escuro 120ft/i);
    expect(html).toMatch(/Percepção Passiva 15/i);
  });

  it('3.2 renders Legendary Actions budget header, cost chips, and Lair details', () => {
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

    // Legendary Actions budget header
    expect(html).toMatch(/Ações Lendárias/i);
    expect(html).toMatch(/3\/3 \/ rodada/i);

    // Legendary Action cost badges
    expect(html).toMatch(/Teleporte Sombrio/i);
    expect(html).toMatch(/1 ação/i);
    expect(html).toMatch(/Onda de Choque Rúnica/i);
    expect(html).toMatch(/2 ações/i);

    // Lair details & Regional effects
    expect(html).toMatch(/Covil &amp; Efeitos Regionais|Covil & Efeitos Regionais/i);
    expect(html).toMatch(/A câmara do trono pulsa com energia profana/i);
    expect(html).toMatch(/Névoa sulfurosa obscurece a visão além de 60 pés/i);
  });

  it('3.3 ensures hover card container has role tooltip and scrollable ficha', () => {
    const bossParticipant = bossLairScenario.participants.find((p) => p.id === 'boss_malakor')!;

    useTacticalStore.setState({
      hoveredToken: {
        token: bossParticipant,
        screenPos: { x: 200, y: 200 },
      },
    });

    const html = renderToStaticMarkup(
      React.createElement(TokenHoverCard, {
        containerBounds: { width: 1920, height: 1080 },
      })
    );

    expect(html).toContain('role="tooltip"');
    expect(html).toContain('pointer-events-auto');
    expect(html).toContain('aria-label="Ficha de combate: Karthus, o Devorador"');
  });
});
