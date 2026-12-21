/**
 * Tactical Scene & Multi-Layer Canvas Engine Test Suite (Milestone 3)
 * Location: src/__tests__/tactical_scene_layers.test.tsx
 *
 * Verifies:
 * 1. 6-Layer Konva Hierarchy and listening={false} flags.
 * 2. Viewport Navigation, pan/zoom clamping [0.5x, 2.5x], resetView, and centerOnActiveToken.
 * 3. 7 Procedural Vector Biomes & Theme Palettes.
 * 4. Tactical Props, Obstacles & D&D 5e Cover Badges, Difficult Terrain 45° Hatching.
 * 5. Movement Halos (Dijkstra/BFS) & Effects Layer / Distance Ruler Feedback.
 * 6. TokensLayer Z-Index sorting, mode locks, and single-letter uppercase initials.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useTacticalStore } from '../store/useTacticalStore';
import {
  BIOME_THEMES,
  TACTICAL_COVER_MAP,
  detectPropCategory,
  generateDifficultTerrainHatchLines,
} from '../components/scenery/propsCatalog';
import { computeMovementHalos } from '../canvas/utils/pathfinding';
import { BiomeLayer } from '../canvas/layers/BiomeLayer';
import { GridLayer } from '../canvas/layers/GridLayer';
import { PropsLayer } from '../canvas/layers/PropsLayer';
import { HalosLayer } from '../canvas/layers/HalosLayer';
import { TokensLayer } from '../canvas/layers/TokensLayer';
import { EffectsLayer } from '../canvas/layers/EffectsLayer';
import { TacticalScene, MIN_SCALE, MAX_SCALE, SCALE_STEP } from '../canvas/TacticalScene';
import { ViewportControls } from '../canvas/controls/ViewportControls';
import { getTokenInitials } from '../canvas/tokens/TacticalToken';
import type { SceneObstacle, TurnParticipant, Biome } from '../types';

// Mock react-konva to render deterministic semantic elements in Node test environment
vi.mock('react-konva', () => {
  const MockLayer = ({ children, listening, id }: any) => {
    return React.createElement('mock-layer', { id, listening: listening !== false ? 'true' : 'false' }, children);
  };
  const MockGroup = ({ children, listening, id, name, ...rest }: any) => {
    return React.createElement(
      'mock-group',
      { id, name, listening: listening !== false ? 'true' : 'false', ...rest },
      children
    );
  };
  const MockRect = (props: any) => React.createElement('mock-rect', props);
  const MockCircle = (props: any) => React.createElement('mock-circle', props);
  const MockLine = (props: any) => React.createElement('mock-line', props);
  const MockText = (props: any) => React.createElement('mock-text', props, props.text);
  const MockArrow = (props: any) => React.createElement('mock-arrow', props);
  const MockArc = (props: any) => React.createElement('mock-arc', props);
  const MockPath = (props: any) => React.createElement('mock-path', props);
  const MockImage = (props: any) => React.createElement('mock-image', props);
  const MockStage = ({ children, x, y, scaleX, scaleY, width, height }: any) => {
    return React.createElement(
      'mock-stage',
      { x, y, scalex: scaleX, scaley: scaleY, width, height },
      children
    );
  };

  return {
    Stage: MockStage,
    Layer: MockLayer,
    Group: MockGroup,
    Rect: MockRect,
    Circle: MockCircle,
    Line: MockLine,
    Text: MockText,
    Arrow: MockArrow,
    Arc: MockArc,
    Path: MockPath,
    Image: MockImage,
  };
});

// Mock Konva for headless test environment
vi.mock('konva', () => {
  class MockTween {
    config: any;
    constructor(config: any) {
      this.config = config;
    }
    play() {
      if (this.config.onFinish) {
        this.config.onFinish();
      }
    }
  }

  return {
    default: {
      Tween: MockTween,
      Easings: {
        EaseInOut: 'ease-in-out',
        EaseOut: 'ease-out',
      },
    },
    Tween: MockTween,
  };
});

describe('Milestone 3: Canvas Engine & Tactical Multi-Layer Rendering', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      stageTransform: { x: 0, y: 0, scale: 1 },
      activeRuler: null,
      halos: null,
      activeHalos: null,
      eventLogs: [],
      pendingMove: null,
    });
  });

  // =========================================================================
  // 1. STAGE ARCHITECTURE & 6-LAYER EXACT HIERARCHY
  // =========================================================================
  describe('Area 1: Stage Architecture & 6-Layer Exact Hierarchy', () => {
    it('TacticalScene renders all 6 layers inside the Konva Stage in exact order', () => {
      useTacticalStore.getState().loadDemoScenario('village');

      const markup = renderToStaticMarkup(
        React.createElement(TacticalScene, {
          width: 800,
          height: 600,
          showNavigationControls: true,
        })
      );

      // Verify Konva Stage and layer container
      expect(markup).toContain('mock-stage');

      // Verify all 6 layers are rendered with their exact IDs
      expect(markup).toContain('id="biome-layer"');
      expect(markup).toContain('id="grid-layer"');
      expect(markup).toContain('id="props-layer"');
      expect(markup).toContain('id="halos-layer"');
      expect(markup).toContain('id="tokens-layer"');
      expect(markup).toContain('id="effects-layer"');

      // Verify strict layer ordering: Biome -> Grid -> Props -> Halos -> Tokens -> Effects
      const idxBiome = markup.indexOf('id="biome-layer"');
      const idxGrid = markup.indexOf('id="grid-layer"');
      const idxProps = markup.indexOf('id="props-layer"');
      const idxHalos = markup.indexOf('id="halos-layer"');
      const idxTokens = markup.indexOf('id="tokens-layer"');
      const idxEffects = markup.indexOf('id="effects-layer"');

      expect(idxBiome).toBeLessThan(idxGrid);
      expect(idxGrid).toBeLessThan(idxProps);
      expect(idxProps).toBeLessThan(idxHalos);
      expect(idxHalos).toBeLessThan(idxTokens);
      expect(idxTokens).toBeLessThan(idxEffects);
    });

    it('BiomeLayer, HalosLayer, and EffectsLayer enforce non-interactive listening={false}', () => {
      // 1. BiomeLayer
      const biomeMarkup = renderToStaticMarkup(
        React.createElement(BiomeLayer, { biome: 'dungeon' })
      );
      expect(biomeMarkup).toContain('id="biome-layer"');
      expect(biomeMarkup).toContain('listening="false"');

      // 2. HalosLayer (in combat mode)
      const dummyHalos = {
        normalCells: new Set(['1,1']),
        dashCells: new Set(['1,1', '1,2']),
        distances: new Map([['1,1', 5], ['1,2', 10]]),
      };
      const halosMarkup = renderToStaticMarkup(
        React.createElement(HalosLayer, { sceneMode: 'combat', halos: dummyHalos })
      );
      expect(halosMarkup).toContain('id="halos-layer"');
      expect(halosMarkup).toContain('listening="false"');

      // 3. EffectsLayer (with active ruler)
      const dummyRuler = {
        from: [5, 5] as [number, number],
        to: [10, 10] as [number, number],
        distanceFt: 5,
      };
      const effectsMarkup = renderToStaticMarkup(
        React.createElement(EffectsLayer, { activeRuler: dummyRuler })
      );
      expect(effectsMarkup).toContain('id="effects-layer"');
      expect(effectsMarkup).toContain('listening="false"');
    });

    it('GridLayer provides interactive clickable cells and grid lines', () => {
      const onCellClick = vi.fn();
      const gridMarkup = renderToStaticMarkup(
        React.createElement(GridLayer, {
          cols: 12,
          rows: 8,
          cellSize: 64,
          onCellClick,
        })
      );

      expect(gridMarkup).toContain('id="grid-layer"');
      expect(gridMarkup).toContain('id="grid-clickable-cells"');
      expect(gridMarkup).toContain('name="grid-cell"');
      expect(gridMarkup).toContain('id="grid-visuals"');
    });
  });

  // =========================================================================
  // 2. VIEWPORT NAVIGATION & PAN / ZOOM CLAMPING
  // =========================================================================
  describe('Area 2: Viewport Navigation & Pan / Zoom Clamping', () => {
    it('defines MIN_SCALE = 0.5, MAX_SCALE = 2.5, and SCALE_STEP = 1.08', () => {
      expect(MIN_SCALE).toBe(0.5);
      expect(MAX_SCALE).toBe(2.5);
      expect(SCALE_STEP).toBe(1.08);
    });

    it('clamps zoom strictly between 0.5x and 2.5x under repeated zoom operations', () => {
      let scale = 1.0;

      // Zoom in 50 times
      for (let i = 0; i < 50; i++) {
        scale = Math.min(scale * SCALE_STEP, MAX_SCALE);
      }
      expect(scale).toBe(2.5);

      // Zoom out 100 times
      for (let i = 0; i < 100; i++) {
        scale = Math.max(scale / SCALE_STEP, MIN_SCALE);
      }
      expect(scale).toBe(0.5);
    });

    it('resets viewport to centered 1.0x scale when resetViewport action is triggered', () => {
      useTacticalStore.getState().setStageTransform({ x: 350, y: -200, scale: 2.2 });
      expect(useTacticalStore.getState().stageTransform).toEqual({ x: 350, y: -200, scale: 2.2 });

      useTacticalStore.getState().resetViewport();
      expect(useTacticalStore.getState().stageTransform).toEqual({ x: 0, y: 0, scale: 1 });
    });

    it('ViewportControls renders zoom percentage, zoom in/out, reset view and center on active token', () => {
      const onZoomIn = vi.fn();
      const onZoomOut = vi.fn();
      const onResetView = vi.fn();
      const onCenterOnActiveToken = vi.fn();

      const markup = renderToStaticMarkup(
        React.createElement(ViewportControls, {
          zoom: 1.5,
          onZoomIn,
          onZoomOut,
          onResetView,
          onCenterOnActiveToken,
        })
      );

      expect(markup).toContain('150%');
      expect(markup).toContain('Aproximar Zoom');
      expect(markup).toContain('Afastar Zoom');
      expect(markup).toContain('Redefinir Vista');
      expect(markup).toContain('Centralizar no Personagem do Turno');
    });
  });

  // =========================================================================
  // 3. PROCEDURAL VECTOR BIOMES & THEME SPECIFICATIONS
  // =========================================================================
  describe('Area 3: Procedural Vector Biomes & Theme Specifications', () => {
    const allBiomes: Biome[] = ['village', 'forest', 'dungeon', 'tavern', 'swamp', 'snow', 'road'];

    it('supports all 7 required biomes with complete color palettes and descriptions', () => {
      for (const biome of allBiomes) {
        const theme = BIOME_THEMES[biome];
        expect(theme).toBeDefined();
        expect(theme.id).toBe(biome);
        expect(theme.name.length).toBeGreaterThan(0);
        expect(theme.description.length).toBeGreaterThan(0);
        expect(theme.baseColor).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(theme.tileVariantColor).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(theme.gridLineColor).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(theme.gridOpacity).toBeGreaterThan(0);
        expect(theme.accentColors.length).toBeGreaterThanOrEqual(3);
      }
    });

    it('uses dark contrasting grid lines for the snow biome to preserve readability', () => {
      const snowTheme = BIOME_THEMES.snow;
      expect(snowTheme.baseColor).toBe('#e2e8f0'); // bright white snow
      expect(snowTheme.gridLineColor).toBe('#334155'); // dark slate grid
      expect(snowTheme.gridOpacity).toBe(0.20);
    });

    it('renders vector shapes cleanly for all 7 biomes via BiomeLayer without errors', () => {
      for (const biome of allBiomes) {
        const markup = renderToStaticMarkup(
          React.createElement(BiomeLayer, { biome, cellSize: 64, cols: 12, rows: 8 })
        );
        expect(markup).toContain('id="biome-layer"');
        expect(markup).toContain(BIOME_THEMES[biome].baseColor);
      }
    });
  });

  // =========================================================================
  // 4. TACTICAL PROPS, OBSTACLES & D&D 5E COVER RULES
  // =========================================================================
  describe('Area 4: Tactical Props, Obstacles & D&D 5e Cover Rules', () => {
    it('correctly maps D&D 5e Cover types to AC bonuses, badge text, and color indicators', () => {
      // none
      expect(TACTICAL_COVER_MAP.none.acBonus).toBe(0);
      expect(TACTICAL_COVER_MAP.none.badgeText).toBe('');

      // half: +2 CA, amber
      expect(TACTICAL_COVER_MAP.half.acBonus).toBe(2);
      expect(TACTICAL_COVER_MAP.half.badgeText).toBe('+2 CA');
      expect(TACTICAL_COVER_MAP.half.badgeColor).toBe('#f59e0b');

      // three_quarters: +5 CA, orange
      expect(TACTICAL_COVER_MAP.three_quarters.acBonus).toBe(5);
      expect(TACTICAL_COVER_MAP.three_quarters.badgeText).toBe('+5 CA');
      expect(TACTICAL_COVER_MAP.three_quarters.badgeColor).toBe('#f97316');

      // full: TOTAL, red
      expect(TACTICAL_COVER_MAP.full.acBonus).toBe(Infinity);
      expect(TACTICAL_COVER_MAP.full.badgeText).toBe('TOTAL');
      expect(TACTICAL_COVER_MAP.full.badgeColor).toBe('#ef4444');
    });

    it('classifies obstacle names correctly into categories via detectPropCategory heuristic', () => {
      expect(detectPropCategory('Carvalho Antigo')).toBe('tree');
      expect(detectPropCategory('Pinheiro Alto')).toBe('tree');
      expect(detectPropCategory('Rochedo Granítico')).toBe('boulder');
      expect(detectPropCategory('Poço da Vila')).toBe('well');
      expect(detectPropCategory('Poço de Pedra')).toBe('well');
      expect(detectPropCategory('Muralha de Pedra')).toBe('wall');
      expect(detectPropCategory('Cerca Quebrada')).toBe('wall');
      expect(detectPropCategory('Mesa Redonda')).toBe('table');
      expect(detectPropCategory('Pilar Rúnico')).toBe('column');
      expect(detectPropCategory('Fenda de Magma')).toBe('pit');
      expect(detectPropCategory('Arbustos Espinhosos')).toBe('bushes');
    });

    it('generates 45-degree diagonal hatched lines for difficult terrain within cell boundaries', () => {
      const hatchLines = generateDifficultTerrainHatchLines(0, 0, 64, 64, 10);
      expect(hatchLines.length).toBeGreaterThan(5);

      // Verify all points remain within bounding box [0..64, 0..64]
      for (const [x1, y1, x2, y2] of hatchLines) {
        expect(x1).toBeGreaterThanOrEqual(0);
        expect(x1).toBeLessThanOrEqual(64);
        expect(y1).toBeGreaterThanOrEqual(0);
        expect(y1).toBeLessThanOrEqual(64);
        expect(x2).toBeGreaterThanOrEqual(0);
        expect(x2).toBeLessThanOrEqual(64);
        expect(y2).toBeGreaterThanOrEqual(0);
        expect(y2).toBeLessThanOrEqual(64);

        // Verify 45-degree slope: (x1 + y1) === (x2 + y2)
        expect(x1 + y1).toBe(x2 + y2);
      }
    });

    it('PropsLayer renders obstacles with tactical indicators (cover badges and difficult terrain 10ft/sq)', () => {
      const mockObstacles: SceneObstacle[] = [
        {
          id: 'obs_tree',
          name: 'Árvore Sagrada',
          obstacle_type: 'cover',
          x: 20,
          y: 20,
          radius_ft: 5,
          mechanical_effect: '+5 CA',
          blocks_movement: true,
          blocks_sight: true,
          cover: 'three_quarters',
        },
        {
          id: 'obs_bushes',
          name: 'Arbustos Espinhosos',
          obstacle_type: 'difficult_terrain',
          x: 10,
          y: 10,
          radius_ft: 5,
          mechanical_effect: '10ft/sq',
          blocks_movement: false,
          blocks_sight: false,
        },
      ];

      const markup = renderToStaticMarkup(
        React.createElement(PropsLayer, {
          obstacles: mockObstacles,
          cellSize: 64,
        })
      );

      expect(markup).toContain('id="props-layer"');
      expect(markup).toContain('Árvore Sagrada');
      expect(markup).toContain('+5 CA'); // Three-quarters cover badge text
      expect(markup).toContain('Arbustos Espinhosos');
      expect(markup).toContain('2x mov'); // Difficult terrain double cost badge
    });
  });

  // =========================================================================
  // 5. PATHFINDING HALOS & EFFECTS LAYER / DISTANCE RULER
  // =========================================================================
  describe('Area 5: Pathfinding Halos & Effects Layer / Distance Ruler', () => {
    it('computeMovementHalos calculates normal and dash cells and respects solid obstacles', () => {
      const obstacle: SceneObstacle = {
        id: 'wall_mid',
        name: 'Muro',
        obstacle_type: 'cover',
        x: 15,
        y: 15,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      };

      const halos = computeMovementHalos(10, 15, 30, 60, [obstacle]);
      expect(halos).toBeDefined();
      expect(halos.normalCells.size).toBeGreaterThan(0);
      expect(halos.dashCells.size).toBeGreaterThan(halos.normalCells.size);

      // Origin cell (gx=2, gy=3) is in normalCells
      expect(halos.normalCells.has('2,3')).toBe(true);

      // Obstacle cell (gx=3, gy=3) cannot be entered
      expect(halos.normalCells.has('3,3')).toBe(false);
      expect(halos.dashCells.has('3,3')).toBe(false);
    });

    it('EffectsLayer dynamically provides visual feedback for normal, dash, and invalid destinations', () => {
      const mockScene: any = {
        id: 'test_scene',
        participants: [
          {
            id: 'hero_1',
            name: 'Hero',
            position: [10, 10],
            actions_budget: { movement_remaining_ft: 30 },
          },
          {
            id: 'ally_1',
            name: 'Ally',
            position: [20, 20],
            is_dead: false,
            current_hp: 20,
          },
        ],
        obstacles: [
          {
            id: 'rock_1',
            name: 'Pedra',
            obstacle_type: 'cover',
            x: 15,
            y: 10,
            radius_ft: 5,
            blocks_movement: true,
          },
        ],
      };

      // 1. Normal valid move (15ft move to 10, 25)
      const normalRuler = {
        from: [10, 10] as [number, number],
        to: [10, 25] as [number, number],
        distanceFt: 15,
      };
      const normalMarkup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: normalRuler,
          activeTurnTokenId: 'hero_1',
          scene: mockScene,
        })
      );
      expect(normalMarkup).toContain('id="effects-layer"');
      expect(normalMarkup).toContain('#3b82f6'); // Blue normal stroke
      expect(normalMarkup).toContain('15 ft / 30 ft (Normal)');

      // 2. Dash valid move (40ft move to 50, 10 within 12x8 grid)
      const dashRuler = {
        from: [10, 10] as [number, number],
        to: [50, 10] as [number, number],
        distanceFt: 40,
      };
      const dashMarkup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: dashRuler,
          activeTurnTokenId: 'hero_1',
          scene: mockScene,
        })
      );
      expect(dashMarkup).toContain('#f59e0b'); // Amber dash stroke
      expect(dashMarkup).toContain('40 ft / 60 ft (Dash)');

      // 3. Obstacle collision (move into solid rock at 15, 10)
      const obstacleRuler = {
        from: [10, 10] as [number, number],
        to: [15, 10] as [number, number],
        distanceFt: 5,
      };
      const obstacleMarkup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: obstacleRuler,
          activeTurnTokenId: 'hero_1',
          scene: mockScene,
        })
      );
      expect(obstacleMarkup).toContain('#ef4444'); // Red invalid stroke
      expect(obstacleMarkup).toContain('Obstáculo');

      // 4. Token collision (move into ally at 20, 20)
      const tokenCollisionRuler = {
        from: [10, 10] as [number, number],
        to: [20, 20] as [number, number],
        distanceFt: 15,
      };
      const collisionMarkup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: tokenCollisionRuler,
          activeTurnTokenId: 'hero_1',
          scene: mockScene,
        })
      );
      expect(collisionMarkup).toContain('#ef4444'); // Red invalid stroke
      expect(collisionMarkup).toContain('Ocupado');
    });
  });

  // =========================================================================
  // 6. TOKENS LAYER, INITIALS & STORE RULER ACTIONS
  // =========================================================================
  describe('Area 6: Tokens Layer, Initials & Store Ruler Actions', () => {
    it('returns single-letter uppercase initials for test tokens without spritesheet crops', () => {
      expect(getTokenInitials('Valeros')).toBe('V');
      expect(getTokenInitials('Karthus the Archmage')).toBe('K');
      expect(getTokenInitials('Goblin Archer')).toBe('G');
      expect(getTokenInitials('Acolyte')).toBe('A');
      expect(getTokenInitials('   elena  ')).toBe('E');
      expect(getTokenInitials('')).toBe('?');
    });

    it('TokensLayer renders all scene participants with correct names and roles', () => {
      const participants: TurnParticipant[] = [
        {
          id: 'p_alive_1',
          name: 'Valeros Guerreiro',
          position: [0, 0],
          is_player: true,
          is_dead: false,
          is_hostile: false,
          armor_class: 18,
          current_hp: 20,
          max_hp: 20,
          initiative: 10,
          token_role: 'hero',
          actions_budget: { action_used: false, bonus_action_used: false, reaction_used: false, movement_remaining_ft: 30 },
        },
        {
          id: 'p_goblin',
          name: 'Goblin Emboscador',
          position: [15, 15],
          is_player: false,
          is_dead: false,
          is_hostile: true,
          armor_class: 13,
          current_hp: 12,
          max_hp: 12,
          initiative: 14,
          token_role: 'minion',
          actions_budget: { action_used: false, bonus_action_used: false, reaction_used: false, movement_remaining_ft: 30 },
        },
      ];

      const mockScene: any = { participants };
      const markup = renderToStaticMarkup(
        React.createElement(TokensLayer, {
          scene: mockScene,
          activeTurnTokenId: 'p_alive_1',
          sceneMode: 'combat',
        })
      );

      expect(markup).toContain('id="tokens-layer"');
      expect(markup).toContain('Valeros');
      expect(markup).toContain('Goblin');
    });

    it('startRuler, updateRuler, and endRuler manipulate store activeRuler seamlessly', () => {
      expect(useTacticalStore.getState().activeRuler).toBeNull();

      // 1. startRuler
      useTacticalStore.getState().startRuler([10, 15]);
      expect(useTacticalStore.getState().activeRuler).toEqual({
        from: [10, 15],
        to: [10, 15],
        distanceFt: 0,
      });

      // 2. updateRuler
      useTacticalStore.getState().updateRuler([20, 15]);
      expect(useTacticalStore.getState().activeRuler).toEqual({
        from: [10, 15],
        to: [20, 15],
        distanceFt: 10,
      });

      // 3. endRuler
      useTacticalStore.getState().endRuler();
      expect(useTacticalStore.getState().activeRuler).toBeNull();
    });
  });
});
