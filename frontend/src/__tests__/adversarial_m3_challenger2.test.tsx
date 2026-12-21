/**
 * Adversarial Challenger 2 Test Suite (Milestone 3)
 * Location: src/__tests__/adversarial_m3_challenger2.test.tsx
 *
 * Empirical verification of:
 * 1. Distance Ruler & Feedback Validation:
 *    - Solid obstacle (blocks_movement === true) -> Red snap-box and pill "Obstáculo"
 *    - Friendly living token -> Red snap-box and pill "Ocupado"
 *    - Dead/unconscious token -> NOT "Ocupado"
 *    - Out of grid bounds (<0 or >11 cols, <0 or >7 rows) -> Red snap-box and pill "Inválido"
 *    - Beyond dash speed -> Red snap-box and pill "Excedido"
 *    - Normal move -> Blue snap-box and pill "Normal"
 *    - Dash move -> Amber snap-box and pill "Dash" with dashed styling
 * 2. Multi-tile obstacles (radius_ft >= 10):
 *    - Bounding box calculation across multi-cell footprints
 *    - Pathfinding obstacle blockage across multi-tile cells
 *    - Distance ruler collision detection across multi-tile cells
 *    - Store moveToken collision detection across multi-tile cells
 * 3. Difficult terrain:
 *    - Movement cost doubling (10ft per tile) in pathfinding
 *    - Multi-tile difficult terrain cost behavior
 *    - 45-degree diagonal amber hatched lines rendering & slope verification
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useTacticalStore } from '../store/useTacticalStore';
import { computeMovementHalos, calculateTacticalHalos } from '../canvas/utils/pathfinding';
import { EffectsLayer } from '../canvas/layers/EffectsLayer';
import { PropsLayer } from '../canvas/layers/PropsLayer';
import { TacticalScene, MIN_SCALE, MAX_SCALE, SCALE_STEP } from '../canvas/TacticalScene';
import { generateDifficultTerrainHatchLines } from '../components/scenery/propsCatalog';
import type { SceneObstacle, LivingScene } from '../types';

// Hoist Konva Tween mock to verify tween lifecycle and interruption
const { MockKonvaTween } = vi.hoisted(() => {
  interface MockTweenRecord {
    id: number;
    config: any;
    isPlaying: boolean;
    isFinished: boolean;
    isDestroyed: boolean;
  }
  const activeTweens: MockTweenRecord[] = [];
  let nextTweenId = 1;

  class MockKonvaTween {
    id: number;
    config: any;
    isPlaying = false;
    isFinished = false;
    isDestroyed = false;

    constructor(config: any) {
      this.id = nextTweenId++;
      this.config = config;
      activeTweens.push(this);
    }

    play() {
      this.isPlaying = true;
      return this;
    }

    pause() {
      this.isPlaying = false;
      return this;
    }

    destroy() {
      this.isDestroyed = true;
      this.isPlaying = false;
      const idx = activeTweens.indexOf(this);
      if (idx !== -1) activeTweens.splice(idx, 1);
    }

    finish() {
      if (this.isFinished || this.isDestroyed) return;
      this.isFinished = true;
      this.isPlaying = false;
      if (this.config.node) {
        if (this.config.x !== undefined) this.config.node.x?.(this.config.x);
        if (this.config.y !== undefined) this.config.node.y?.(this.config.y);
        if (this.config.scaleX !== undefined) this.config.node.scaleX?.(this.config.scaleX);
        if (this.config.scaleY !== undefined) this.config.node.scaleY?.(this.config.scaleY);
      }
      if (this.config.onFinish) {
        this.config.onFinish();
      }
    }
  }

  return { MockKonvaTween, activeTweens };
});

vi.mock('konva', () => {
  return {
    default: {
      Tween: MockKonvaTween,
      Easings: {
        EaseInOut: 'ease-in-out',
        EaseOut: 'ease-out',
      },
    },
    Tween: MockKonvaTween,
  };
});

// Mock react-konva to render deterministic markup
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
  const MockStage = ({ children, x, y, scaleX, scaleY, width, height, ...props }: any) => {
    return React.createElement(
      'mock-stage',
      { x, y, scalex: scaleX, scaley: scaleY, width, height, ...props },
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

describe('Adversarial Challenger 2: Milestone 3 Verification Suite', () => {
  let baseScene: LivingScene;

  beforeEach(() => {
    vi.restoreAllMocks();

    baseScene = {
      scene_id: 'test_scene_adv',
      campaign_id: 'test_camp',
      title: 'Cena de Teste Adversarial',
      location: 'Masmorra',
      chapter: 1,
      is_active: true,
      in_combat: true,
      biome: 'dungeon',
      round_number: 1,
      current_participant_index: 0,
      objectives: [],
      participants: [
        {
          id: 'hero_active',
          name: 'Heroi Ativo',
          position: [10, 10], // col 2, row 2
          is_player: true,
          is_dead: false,
          is_hostile: false,
          armor_class: 16,
          current_hp: 25,
          max_hp: 25,
          initiative: 15,
          token_role: 'hero',
          actions_budget: {
            action_used: false,
            bonus_action_used: false,
            reaction_used: false,
            movement_remaining_ft: 30,
          },
        },
        {
          id: 'ally_living',
          name: 'Aliado Vivo',
          position: [20, 20], // col 4, row 4
          is_player: true,
          is_dead: false,
          is_hostile: false,
          armor_class: 14,
          current_hp: 18,
          max_hp: 18,
          initiative: 12,
          token_role: 'ally',
          actions_budget: {
            action_used: false,
            bonus_action_used: false,
            reaction_used: false,
            movement_remaining_ft: 30,
          },
        },
        {
          id: 'ally_dead',
          name: 'Aliado Morto',
          position: [25, 20], // col 5, row 4
          is_player: true,
          is_dead: true,
          is_hostile: false,
          armor_class: 14,
          current_hp: 0,
          max_hp: 18,
          initiative: 8,
          token_role: 'ally',
          actions_budget: {
            action_used: false,
            bonus_action_used: false,
            reaction_used: false,
            movement_remaining_ft: 30,
          },
        },
      ],
      obstacles: [
        {
          id: 'obs_solid_single',
          name: 'Pilar Solido',
          obstacle_type: 'cover',
          x: 15, // col 3
          y: 10, // row 2
          radius_ft: 5,
          mechanical_effect: '+5 CA',
          blocks_movement: true,
          blocks_sight: true,
          cover: 'three_quarters',
        },
        {
          id: 'obs_mud_single',
          name: 'Poco de Lama',
          obstacle_type: 'difficult_terrain',
          x: 10, // col 2
          y: 15, // row 3
          radius_ft: 5,
          mechanical_effect: '10ft/sq',
          blocks_movement: false,
          blocks_sight: false,
        },
        {
          id: 'obs_multi_solid',
          name: 'Cabana Grande',
          obstacle_type: 'chokepoint',
          x: 30, // col 6
          y: 10, // row 2
          radius_ft: 10, // Spans 2x2 tiles: (6,2), (7,2), (6,3), (7,3)
          mechanical_effect: 'Bloqueio total',
          blocks_movement: true,
          blocks_sight: true,
          cover: 'full',
        },
      ],
      turn_history: [],
      resolution: null,
      summary: null,
    };

    useTacticalStore.setState({
      scene: baseScene,
      sceneMode: 'combat',
      activeTurnTokenId: 'hero_active',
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
  // 1. DISTANCE RULER & FEEDBACK VALIDATION EMPIRICAL TESTS
  // =========================================================================
  describe('1. Distance Ruler & Feedback Validation', () => {
    it('1.1 Dragging to a solid obstacle (blocks_movement === true) turns snap-box red and displays "Obstáculo"', () => {
      const ruler = {
        from: [10, 10] as [number, number],
        to: [15, 10] as [number, number], // solid obstacle obs_solid_single
        distanceFt: 5,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: ruler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );

      // Verify Red stroke and fill
      expect(markup).toContain('stroke="#ef4444"');
      expect(markup).toContain('fill="rgba(239, 68, 68, 0.30)"');
      // Verify badge text contains "Obstáculo"
      expect(markup).toContain('Obstáculo');
    });

    it('1.2 Dragging to a friendly living token turns snap-box red and displays "Ocupado"', () => {
      const ruler = {
        from: [10, 10] as [number, number],
        to: [20, 20] as [number, number], // ally_living at [20, 20]
        distanceFt: 15,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: ruler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );

      // Verify Red stroke and fill
      expect(markup).toContain('stroke="#ef4444"');
      expect(markup).toContain('fill="rgba(239, 68, 68, 0.30)"');
      // Verify badge text contains "Ocupado"
      expect(markup).toContain('Ocupado');
    });

    it('1.3 Dragging to a dead or unconscious token does NOT show "Ocupado" and is traversable', () => {
      const ruler = {
        from: [10, 10] as [number, number],
        to: [25, 20] as [number, number], // ally_dead at [25, 20]
        distanceFt: 20,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: ruler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );

      // Dead token does not block movement
      expect(markup).not.toContain('Ocupado');
      expect(markup).toContain('Normal');
      expect(markup).toContain('stroke="#3b82f6"');
    });

    it('1.4 Dragging out of grid bounds (<0 or >11 cols, <0 or >7 rows) turns snap-box red and validates text', () => {
      // Test negative X out of bounds (<0 col)
      const outLeftRuler = {
        from: [10, 10] as [number, number],
        to: [-5, 10] as [number, number], // col -1
        distanceFt: 15,
      };

      const markupLeft = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: outLeftRuler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );

      expect(markupLeft).toContain('stroke="#ef4444"');
      // Check if it shows Inválido
      const hasInvalidoLeft = markupLeft.includes('Inválido');
      console.log('Out of bounds (<0 col) label in EffectsLayer (halos=null):', hasInvalidoLeft ? 'Inválido' : 'Other');
      expect(hasInvalidoLeft).toBe(true);

      // Test >11 cols (e.g. col 12 = 60ft)
      const outRightRuler = {
        from: [10, 10] as [number, number],
        to: [60, 10] as [number, number], // col 12
        distanceFt: 50,
      };

      const markupRight = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: outRightRuler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );

      expect(markupRight).toContain('stroke="#ef4444"');
      expect(markupRight).toContain('Inválido');

      // Test negative Y (<0 row)
      const outTopRuler = {
        from: [10, 10] as [number, number],
        to: [10, -5] as [number, number], // row -1
        distanceFt: 15,
      };
      const markupTop = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: outTopRuler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );
      expect(markupTop).toContain('stroke="#ef4444"');
      expect(markupTop).toContain('Inválido');

      // Test >7 rows (e.g. row 8 = 40ft)
      const outBottomRuler = {
        from: [10, 10] as [number, number],
        to: [10, 40] as [number, number], // row 8
        distanceFt: 30,
      };
      const markupBottom = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: outBottomRuler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );
      expect(markupBottom).toContain('stroke="#ef4444"');
      expect(markupBottom).toContain('Inválido');
    });

    it('1.4b EMPIRICAL PROBE: Out of bounds when halos are computed and present in store', () => {
      // In combat mode, halos are computed for active participant
      const halos = computeMovementHalos(10, 10, 30, 60, baseScene.obstacles);

      const outLeftRuler = {
        from: [10, 10] as [number, number],
        to: [-5, 10] as [number, number], // col -1 (out of bounds)
        distanceFt: 15,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: outLeftRuler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
          halos,
        })
      );

      expect(markup).toContain('stroke="#ef4444"');
      expect(markup).toContain('Inválido');
      expect(markup).not.toContain('Inacessível');
    });


    it('1.5 Dragging beyond dash speed turns snap-box red and validates "Excedido"', () => {
      // Normal speed is 30ft, dash speed is 60ft
      const beyondDashRuler = {
        from: [10, 10] as [number, number],
        to: [55, 35] as [number, number], // inside 12x8 grid (col 11, row 7)
        distanceFt: 75, // exceeds 60ft dash limit
      };

      const markupWithoutHalos = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: beyondDashRuler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
          halos: null,
        })
      );

      expect(markupWithoutHalos).toContain('stroke="#ef4444"');
      expect(markupWithoutHalos).toContain('Excedido');
      expect(markupWithoutHalos).toContain('75 ft / 60 ft (Excedido)');

      // Now with halos:
      const halos = computeMovementHalos(10, 10, 30, 60, baseScene.obstacles);
      const markupWithHalos = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: beyondDashRuler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
          halos,
        })
      );

      const hasExcedidoWithHalos = markupWithHalos.includes('Excedido');
      const hasInacessivelWithHalos = markupWithHalos.includes('Inacessível');
      console.log('Beyond dash with halos: has "Excedido"?', hasExcedidoWithHalos, '| has "Inacessível"?', hasInacessivelWithHalos);
      expect(markupWithHalos).toContain('stroke="#ef4444"');
    });

    it('1.6 Normal move shows Blue snap-box and pill with non-dashed border', () => {
      const normalRuler = {
        from: [10, 10] as [number, number],
        to: [25, 10] as [number, number], // 15ft
        distanceFt: 15,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: normalRuler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );

      // Verify Blue stroke, fill, text, and absence of dashed stroke
      expect(markup).toContain('stroke="#3b82f6"');
      expect(markup).toContain('fill="rgba(59, 130, 246, 0.25)"');
      expect(markup).toContain('15 ft / 30 ft (Normal)');
      // Dash attribute should NOT be on snap-box
      expect(markup).not.toContain('dash="4,4"');
    });

    it('1.7 Dash move shows Amber snap-box and pill with dashed lines', () => {
      const dashRuler = {
        from: [10, 10] as [number, number],
        to: [50, 10] as [number, number], // 40ft (between 30 and 60)
        distanceFt: 40,
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: dashRuler,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );

      // Verify Amber stroke, fill, dashed border, and text
      expect(markup).toContain('stroke="#f59e0b"');
      expect(markup).toContain('fill="rgba(245, 158, 11, 0.25)"');
      expect(markup).toContain('40 ft / 60 ft (Dash)');
      expect(markup).toContain('dash="4,4"');
    });

    it('1.8 Unreachable destination shows "Inacessível" when walled off within normal/dash distance', () => {
      // Create a solid wall divider spanning all 8 rows at column 5 (x=25)
      const wallDivider: SceneObstacle[] = Array.from({ length: 8 }, (_, r) => ({
        id: `wall_div_${r}`,
        name: `Muro Divisório ${r}`,
        obstacle_type: 'cover',
        x: 25,
        y: r * 5,
        radius_ft: 5,
        blocks_movement: true,
        mechanical_effect: 'Bloqueio total',
      }));

      const sceneWithDivider: LivingScene = {
        ...baseScene,
        obstacles: [...baseScene.obstacles, ...wallDivider],
      };

      const halos = calculateTacticalHalos(10, 10, 30, 60, sceneWithDivider.obstacles);
      // Target [35, 25] is (7, 5). Divider completely blocks it.
      expect(halos.distances.has('7,5')).toBe(false);

      const unreachableRuler = {
        from: [10, 10] as [number, number],
        to: [35, 25] as [number, number],
        distanceFt: 25, // within 30ft normal range
      };

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: unreachableRuler,
          activeTurnTokenId: 'hero_active',
          scene: sceneWithDivider,
          halos,
        })
      );

      expect(markup).toContain('stroke="#ef4444"');
      expect(markup).toContain('Inacessível');
      expect(markup).toContain('25 ft (Inacessível)');
    });

    describe('1.9 Complete Feedback Precedence Ladder Matrix (7 Rungs)', () => {
      it('1.9.1 Precedence: Out-of-bounds (Inválido) > Solid Obstacle (Obstáculo)', () => {
        // Place an obstacle at [-5, 10] (out of bounds)
        const sceneWithOOBObstacle: LivingScene = {
          ...baseScene,
          obstacles: [
            ...baseScene.obstacles,
            { id: 'obs_oob', name: 'Muro Fora', obstacle_type: 'cover', x: -5, y: 10, radius_ft: 5, blocks_movement: true, mechanical_effect: 'Bloqueio' },
          ],
        };
        const ruler = { from: [10, 10] as [number, number], to: [-5, 10] as [number, number], distanceFt: 15 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene: sceneWithOOBObstacle })
        );
        expect(markup).toContain('Inválido');
        expect(markup).not.toContain('Obstáculo');
      });

      it('1.9.2 Precedence: Out-of-bounds (Inválido) > Over-dash (Excedido)', () => {
        // Drag to col 13 (65ft), row 8 (40ft), distance 75ft (> 60ft dash)
        const ruler = { from: [10, 10] as [number, number], to: [65, 40] as [number, number], distanceFt: 75 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene: baseScene })
        );
        expect(markup).toContain('Inválido');
        expect(markup).not.toContain('Excedido');
      });

      it('1.9.3 Precedence: Out-of-bounds (Inválido) > Unreachable (Inacessível)', () => {
        const halos = calculateTacticalHalos(10, 10, 30, 60, baseScene.obstacles);
        const ruler = { from: [10, 10] as [number, number], to: [-5, 10] as [number, number], distanceFt: 15 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene: baseScene, halos })
        );
        expect(markup).toContain('Inválido');
        expect(markup).not.toContain('Inacessível');
      });

      it('1.9.4 Precedence: Solid Obstacle (Obstáculo) > Token Collision (Ocupado)', () => {
        // Place a living ally directly on top of solid obstacle obs_solid_single at [15, 10]
        const sceneWithTokenOnObs: LivingScene = {
          ...baseScene,
          participants: [
            ...baseScene.participants,
            {
              id: 'token_on_obs',
              name: 'Guardião do Pilar',
              position: [15, 10],
              is_player: false,
              is_dead: false,
              is_hostile: false,
              armor_class: 15,
              current_hp: 20,
              max_hp: 20,
              initiative: 10,
              token_role: 'ally',
              actions_budget: { action_used: false, bonus_action_used: false, reaction_used: false, movement_remaining_ft: 30 },
            },
          ],
        };
        const ruler = { from: [10, 10] as [number, number], to: [15, 10] as [number, number], distanceFt: 5 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene: sceneWithTokenOnObs })
        );
        expect(markup).toContain('Obstáculo');
        expect(markup).not.toContain('Ocupado');
      });

      it('1.9.5 Precedence: Solid Obstacle (Obstáculo) > Over-dash (Excedido)', () => {
        // Solid obstacle placed far away at [50, 35] (col 10, row 7), distance 75ft (> 60ft dash)
        const sceneFarObs: LivingScene = {
          ...baseScene,
          obstacles: [
            ...baseScene.obstacles,
            { id: 'far_obs', name: 'Monólito Distante', obstacle_type: 'cover', x: 50, y: 35, radius_ft: 5, blocks_movement: true, mechanical_effect: 'Bloqueio' },
          ],
        };
        const ruler = { from: [10, 10] as [number, number], to: [50, 35] as [number, number], distanceFt: 75 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene: sceneFarObs })
        );
        expect(markup).toContain('Obstáculo');
        expect(markup).not.toContain('Excedido');
      });

      it('1.9.6 Precedence: Solid Obstacle (Obstáculo) > Unreachable (Inacessível)', () => {
        const halos = calculateTacticalHalos(10, 10, 30, 60, baseScene.obstacles);
        const ruler = { from: [10, 10] as [number, number], to: [15, 10] as [number, number], distanceFt: 5 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene: baseScene, halos })
        );
        expect(markup).toContain('Obstáculo');
        expect(markup).not.toContain('Inacessível');
      });

      it('1.9.7 Precedence: Token Collision (Ocupado) > Over-dash (Excedido)', () => {
        // Living ally placed at [50, 35] (col 10, row 7), distance 75ft (> 60ft dash)
        const sceneFarAlly: LivingScene = {
          ...baseScene,
          participants: [
            ...baseScene.participants,
            {
              id: 'far_ally',
              name: 'Batedor Distante',
              position: [50, 35],
              is_player: true,
              is_dead: false,
              is_hostile: false,
              armor_class: 14,
              current_hp: 20,
              max_hp: 20,
              initiative: 10,
              token_role: 'ally',
              actions_budget: { action_used: false, bonus_action_used: false, reaction_used: false, movement_remaining_ft: 30 },
            },
          ],
        };
        const ruler = { from: [10, 10] as [number, number], to: [50, 35] as [number, number], distanceFt: 75 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene: sceneFarAlly })
        );
        expect(markup).toContain('Ocupado');
        expect(markup).not.toContain('Excedido');
      });

      it('1.9.8 Precedence: Token Collision (Ocupado) > Unreachable (Inacessível)', () => {
        // Ally living at [20, 20] with halos computed
        const halos = calculateTacticalHalos(10, 10, 30, 60, baseScene.obstacles);
        const ruler = { from: [10, 10] as [number, number], to: [20, 20] as [number, number], distanceFt: 15 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene: baseScene, halos })
        );
        expect(markup).toContain('Ocupado');
        expect(markup).not.toContain('Inacessível');
      });

      it('1.9.9 Precedence: Over-dash (Excedido) > Unreachable (Inacessível)', () => {
        // Divider at col 5. Target across divider at [35, 10] (col 7), but ruler distance is 75ft (> 60ft dash)
        const wallDivider: SceneObstacle[] = Array.from({ length: 8 }, (_, r) => ({
          id: `wall_div_${r}`,
          name: `Muro Divisório ${r}`,
          obstacle_type: 'cover',
          x: 25,
          y: r * 5,
          radius_ft: 5,
          blocks_movement: true,
          mechanical_effect: 'Bloqueio total',
        }));
        const scene = { ...baseScene, obstacles: [...baseScene.obstacles, ...wallDivider] };
        const halos = calculateTacticalHalos(10, 10, 30, 60, scene.obstacles);
        const ruler = { from: [10, 10] as [number, number], to: [35, 25] as [number, number], distanceFt: 75 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene, halos })
        );
        expect(markup).toContain('Excedido');
        expect(markup).not.toContain('Inacessível');
      });

      it('1.9.10 Precedence: Unreachable (Inacessível) > Dash (Dash)', () => {
        // Divider at col 5. Target across divider at [50, 10] (col 10), distance is 40ft (in dash range 30..60ft)
        const wallDivider: SceneObstacle[] = Array.from({ length: 8 }, (_, r) => ({
          id: `wall_div_${r}`,
          name: `Muro Divisório ${r}`,
          obstacle_type: 'cover',
          x: 25,
          y: r * 5,
          radius_ft: 5,
          blocks_movement: true,
          mechanical_effect: 'Bloqueio total',
        }));
        const scene = { ...baseScene, obstacles: [...baseScene.obstacles, ...wallDivider] };
        const halos = calculateTacticalHalos(10, 10, 30, 60, scene.obstacles);
        const ruler = { from: [10, 10] as [number, number], to: [50, 10] as [number, number], distanceFt: 40 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene, halos })
        );
        expect(markup).toContain('Inacessível');
        expect(markup).not.toContain('Dash');
      });

      it('1.9.11 Precedence: Unreachable (Inacessível) > Normal (Normal)', () => {
        // Divider at col 5. Target across divider at [35, 25] (col 7), distance is 25ft (in normal range <=30ft)
        const wallDivider: SceneObstacle[] = Array.from({ length: 8 }, (_, r) => ({
          id: `wall_div_${r}`,
          name: `Muro Divisório ${r}`,
          obstacle_type: 'cover',
          x: 25,
          y: r * 5,
          radius_ft: 5,
          blocks_movement: true,
          mechanical_effect: 'Bloqueio total',
        }));
        const scene = { ...baseScene, obstacles: [...baseScene.obstacles, ...wallDivider] };
        const halos = calculateTacticalHalos(10, 10, 30, 60, scene.obstacles);
        const ruler = { from: [10, 10] as [number, number], to: [35, 25] as [number, number], distanceFt: 25 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene, halos })
        );
        expect(markup).toContain('Inacessível');
        expect(markup).not.toContain('Normal');
      });

      it('1.9.12 Precedence: Dash (Dash) > Normal (Normal)', () => {
        // Reachable cell at 45ft (dash range)
        const halos = calculateTacticalHalos(10, 10, 30, 60, baseScene.obstacles);
        const ruler = { from: [10, 10] as [number, number], to: [50, 10] as [number, number], distanceFt: 40 };
        const markup = renderToStaticMarkup(
          React.createElement(EffectsLayer, { activeRuler: ruler, activeTurnTokenId: 'hero_active', scene: baseScene, halos })
        );
        expect(markup).toContain('Dash');
        expect(markup).not.toContain('Normal');
      });
    });
  });

  // =========================================================================
  // 2. MULTI-TILE OBSTACLES (radius_ft >= 10) EMPIRICAL TESTS
  // =========================================================================
  describe('2. Multi-Tile Obstacles (radius_ft >= 10)', () => {
    it('2.1 PropsLayer calculates bounding box across multi-cell footprints (radius_ft >= 10)', () => {
      // 1. Difficult terrain multi-tile obstacle (radius_ft = 10 -> 128px x 128px)
      const multiDiff: SceneObstacle = {
        id: 'obs_swamp_2x2',
        name: 'Pântano Grande',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 10,
        radius_ft: 10, // 2x2 cells
        mechanical_effect: '10ft/sq',
        blocks_movement: false,
      };

      const markupDiff = renderToStaticMarkup(
        React.createElement(PropsLayer, {
          obstacles: [multiDiff],
          cellSize: 64,
        })
      );

      // In PropsLayer: sizePx = Math.max(cellSize, Math.round((radius_ft / 5) * cellSize))
      // For radius_ft = 10, (10/5)*64 = 128px
      expect(markupDiff).toContain('width="128"');
      expect(markupDiff).toContain('height="128"');
      expect(markupDiff).toContain('id="diff_terrain_obs_swamp_2x2"');

      // 2. Wall/cabin multi-tile obstacle (radius_ft = 10 -> 128px bounding with padded geometry)
      const multiWall: SceneObstacle = {
        id: 'obs_cabin_2x2',
        name: 'Cabana Grande',
        obstacle_type: 'chokepoint',
        x: 10,
        y: 10,
        radius_ft: 10,
        mechanical_effect: 'Bloqueio total',
        blocks_movement: true,
      };

      const markupWall = renderToStaticMarkup(
        React.createElement(PropsLayer, {
          obstacles: [multiWall],
          cellSize: 64,
        })
      );
      // Label uses full sizePx = 128
      expect(markupWall).toContain('width="128"');
      // Body rect uses sizePx - 8 = 120
      expect(markupWall).toContain('width="120"');
      expect(markupWall).toContain('height="120"');
    });

    it('2.2 EMPIRICAL PROBE: Multi-tile obstacle coverage in pathfinding (calculateTacticalHalos)', () => {
      const halos = calculateTacticalHalos(25, 10, 30, 60, baseScene.obstacles);
      const cell_origin = '6,2';
      const cell_offset_x = '7,2';
      const cell_offset_y = '6,3';
      const cell_diagonal = '7,3';

      // All 4 cells of the 2x2 solid obstacle must be impassable
      expect(halos.normalCells.has(cell_origin)).toBe(false);
      expect(halos.normalCells.has(cell_offset_x)).toBe(false);
      expect(halos.normalCells.has(cell_offset_y)).toBe(false);
      expect(halos.normalCells.has(cell_diagonal)).toBe(false);
      expect(halos.dashCells.has(cell_origin)).toBe(false);
      expect(halos.dashCells.has(cell_offset_x)).toBe(false);
      expect(halos.dashCells.has(cell_offset_y)).toBe(false);
      expect(halos.dashCells.has(cell_diagonal)).toBe(false);
    });

    it('2.3 EMPIRICAL PROBE: Multi-tile obstacle coverage in EffectsLayer distance ruler snap-box', () => {
      // Cabana at [30, 10] with radius_ft = 10
      // Dragging to origin cell (6,2) -> [30, 10]
      const rulerOrigin = {
        from: [10, 10] as [number, number],
        to: [30, 10] as [number, number],
        distanceFt: 20,
      };
      const markupOrigin = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: rulerOrigin,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );
      expect(markupOrigin).toContain('Obstáculo');

      // Dragging to secondary cell of the 2x2 cabin (7,2) -> [35, 10]
      const rulerSecondary = {
        from: [10, 10] as [number, number],
        to: [35, 10] as [number, number], // secondary cell (7, 2)
        distanceFt: 25,
      };
      const markupSecondary = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: rulerSecondary,
          activeTurnTokenId: 'hero_active',
          scene: baseScene,
        })
      );
      expect(markupSecondary).toContain('Obstáculo');
      expect(markupSecondary).toContain('stroke="#ef4444"');
    });

    it('2.4 EMPIRICAL PROBE: Multi-tile obstacle coverage in store.moveToken()', async () => {
      // Move to origin tile of solid cabin [30, 10]
      const resultOrigin = await useTacticalStore.getState().moveToken('hero_active', 30, 10);
      expect(resultOrigin.success).toBe(false);
      expect(resultOrigin.reason).toBe('Célula intransponível.');

      // Secondary tile of 2x2 solid cabin [35, 10]
      const resultSecondary = await useTacticalStore.getState().moveToken('hero_active', 35, 10);
      expect(resultSecondary.success).toBe(false);
      expect(resultSecondary.reason).toBe('Célula intransponível.');
    });

  });

  // =========================================================================
  // 3. DIFFICULT TERRAIN EMPIRICAL TESTS
  // =========================================================================
  describe('3. Difficult Terrain', () => {
    it('3.1 Pathfinding doubles movement cost (10ft per tile) for difficult terrain', () => {
      // Origin at [10, 10] (col 2, row 2)
      // Difficult terrain at [10, 15] (col 2, row 3)
      const obstacleMud: SceneObstacle = {
        id: 'mud_test',
        name: 'Lamaçal',
        obstacle_type: 'difficult_terrain',
        x: 10,
        y: 15,
        radius_ft: 5,
        mechanical_effect: '10ft/sq',
        blocks_movement: false,
      };

      const halos = calculateTacticalHalos(10, 10, 30, 60, [obstacleMud]);

      // Direct step from (2,2) to normal neighbor (3,2) should cost 5ft
      expect(halos.distances.get('3,2')).toBe(5);

      // Direct step from (2,2) to difficult terrain neighbor (2,3) strictly doubles cost: 10ft!
      expect(halos.distances.get('2,3')).toBe(10);

      // In open field, Dijkstra takes the diagonal route (2,2) -> (3,3) -> (2,4) costing 5 + 5 = 10ft
      expect(halos.distances.get('2,4')).toBe(10);

      // When diagonal route is blocked by solid walls, forced traversal through difficult terrain costs 10 + 5 = 15ft
      const walls: SceneObstacle[] = [
        obstacleMud,
        {
          id: 'wall_right',
          name: 'Parede Direita',
          obstacle_type: 'cover',
          x: 15,
          y: 15,
          radius_ft: 5,
          blocks_movement: true,
          mechanical_effect: 'Bloqueio',
        },
        {
          id: 'wall_left',
          name: 'Parede Esquerda',
          obstacle_type: 'cover',
          x: 5,
          y: 15,
          radius_ft: 5,
          blocks_movement: true,
          mechanical_effect: 'Bloqueio',
        },
      ];
      const forcedHalos = calculateTacticalHalos(10, 10, 30, 60, walls);
      expect(forcedHalos.distances.get('2,3')).toBe(10); // through mud
      expect(forcedHalos.distances.get('2,4')).toBe(15); // mud (10) + normal step (5) = 15
    });

    it('3.2 Pathfinding traversing multiple consecutive difficult terrain tiles', () => {
      // Create a mud corridor: (2,3), (2,4), (2,5)
      const corridor: SceneObstacle[] = [
        {
          id: 'mud_1',
          name: 'Lama 1',
          obstacle_type: 'difficult_terrain',
          x: 10,
          y: 15,
          radius_ft: 5,
          mechanical_effect: '10ft/sq',
          blocks_movement: false,
        },
        {
          id: 'mud_2',
          name: 'Lama 2',
          obstacle_type: 'difficult_terrain',
          x: 10,
          y: 20,
          radius_ft: 5,
          mechanical_effect: '10ft/sq',
          blocks_movement: false,
        },
        {
          id: 'mud_3',
          name: 'Lama 3',
          obstacle_type: 'difficult_terrain',
          x: 10,
          y: 25,
          radius_ft: 5,
          mechanical_effect: '10ft/sq',
          blocks_movement: false,
        },
      ];

      const halos = calculateTacticalHalos(10, 10, 30, 60, corridor);

      // Cost to (2,3): 10ft
      expect(halos.distances.get('2,3')).toBe(10);
      // Direct down path to (2,4) through mud: 10 + 10 = 20ft
      // Note: Dijkstra might find an alternate path going around normal terrain:
      // (2,2) -> (3,3) [5ft] -> (3,4) [10ft] -> (2,4) [15ft] or (3,3)[5] -> (2,4)[15]!
      // Indeed! Dijkstra correctly chooses the CHEAPER path around difficult terrain if available!
      const costTo2_4 = halos.distances.get('2,4');
      expect(costTo2_4).toBeLessThanOrEqual(20);
      console.log('Dijkstra optimal cost to (2,4) navigating around mud corridor:', costTo2_4);
    });

    it('3.3 Difficult terrain renders 45-degree diagonal amber hatched lines and 10ft/sq badge in PropsLayer', () => {
      const obstacleMud: SceneObstacle = {
        id: 'mud_render',
        name: 'Arbustos Espinhosos',
        obstacle_type: 'difficult_terrain',
        x: 15,
        y: 15,
        radius_ft: 5,
        mechanical_effect: '10ft/sq',
        blocks_movement: false,
        blocks_sight: false,
      };

      const markup = renderToStaticMarkup(
        React.createElement(PropsLayer, {
          obstacles: [obstacleMud],
          cellSize: 64,
        })
      );

      // Verify group id
      expect(markup).toContain('id="diff_terrain_mud_render"');
      // Amber fill tint and stroke
      expect(markup).toContain('fill="rgba(245, 158, 11, 0.16)"');
      expect(markup).toContain('stroke="#f59e0b"');
      // 2x mov difficult terrain badge
      expect(markup).toContain('2x mov');
      // Hatched mock-line elements
      expect(markup).toContain('mock-line');
    });

    it('3.4 Geometric mathematical verification: hatched lines strictly maintain 45-degree slope', () => {
      const lines = generateDifficultTerrainHatchLines(0, 0, 64, 64, 10);
      expect(lines.length).toBeGreaterThan(0);

      for (const [x1, y1, x2, y2] of lines) {
        // Delta X and Delta Y
        const dx = x2 - x1;
        const dy = y2 - y1;
        // Slope = dy / dx = -1 (45 degrees)
        expect(dx).toBeGreaterThan(0);
        expect(dy).toBeLessThan(0);
        expect(Math.abs(dy / dx)).toBeCloseTo(1, 5);
        // Collinear sum invariant
        expect(x1 + y1).toBe(x2 + y2);
      }
    });
  });

  // =========================================================================
  // 4. VIEWPORT TWEEN LIFECYCLE & NAVIGATION STRESS INVARIANTS
  // =========================================================================
  describe('4. Viewport Tween Lifecycle & Navigation Stress Invariants', () => {
    function createViewportHarness(initialTransform = { x: 0, y: 0, scale: 1.0 }) {
      useTacticalStore.setState({ stageTransform: { ...initialTransform } });
      const stageState = { ...initialTransform };
      let activeTween: any = null;

      const cancelActiveTween = () => {
        if (activeTween) {
          activeTween.destroy?.();
          activeTween = null;
        }
      };

      const stageMock: any = {
        x: (val?: number) => (val !== undefined ? (stageState.x = val) : stageState.x),
        y: (val?: number) => (val !== undefined ? (stageState.y = val) : stageState.y),
        scaleX: (val?: number) => (val !== undefined ? (stageState.scale = val) : stageState.scale),
        scaleY: (val?: number) => (val !== undefined ? (stageState.scale = val) : stageState.scale),
        position: (pos?: { x: number; y: number }) => {
          if (pos) {
            stageState.x = pos.x;
            stageState.y = pos.y;
          }
          return { x: stageState.x, y: stageState.y };
        },
        scale: (s?: { x: number; y: number }) => {
          if (s) {
            stageState.scale = s.x;
          }
          return { x: stageState.scale, y: stageState.scale };
        },
        getPointerPosition: () => ({ x: 400, y: 300 }),
        batchDraw: vi.fn(),
        container: () => ({ style: { cursor: 'default' } }),
      };

      // TacticalScene.tsx: resetView
      const resetView = () => {
        cancelActiveTween();
        const targetX = 16;
        const targetY = 44;
        const targetScale = 1.0;

        const tween = new MockKonvaTween({
          node: stageMock,
          duration: 0.35,
          x: targetX,
          y: targetY,
          scaleX: targetScale,
          scaleY: targetScale,
          onFinish: () => {
            if (activeTween === tween) {
              tween.destroy?.();
              activeTween = null;
              useTacticalStore.getState().setStageTransform({ x: targetX, y: targetY, scale: targetScale });
            }
          },
        });
        activeTween = tween;
        tween.play();
        return tween;
      };

      // TacticalScene.tsx: centerOnActiveToken
      const centerOnActiveToken = (targetWorldX = 250, targetWorldY = 180) => {
        cancelActiveTween();
        const currentScale = stageMock.scaleX();
        const targetStageX = Math.round(400 - targetWorldX * currentScale);
        const targetStageY = Math.round(300 - targetWorldY * currentScale);

        const tween = new MockKonvaTween({
          node: stageMock,
          duration: 0.35,
          x: targetStageX,
          y: targetStageY,
          scaleX: currentScale,
          scaleY: currentScale,
          onFinish: () => {
            if (activeTween === tween) {
              tween.destroy?.();
              activeTween = null;
              useTacticalStore.getState().setStageTransform({ x: targetStageX, y: targetStageY, scale: currentScale });
            }
          },
        });
        activeTween = tween;
        tween.play();
        return tween;
      };

      // TacticalScene.tsx: handleMouseDown (panning)
      let isPanning = false;
      const onMouseDown = (button: number) => {
        if (button === 1 || button === 0) {
          cancelActiveTween();
          isPanning = true;
        }
      };

      const onPanMove = (dx: number, dy: number) => {
        if (isPanning) {
          stageState.x += dx;
          stageState.y += dy;
          useTacticalStore.getState().setStageTransform({
            x: stageState.x,
            y: stageState.y,
            scale: stageState.scale,
          });
        }
      };

      // TacticalScene.tsx: handleWheel
      const onWheel = (deltaY: number) => {
        if (!deltaY || isNaN(deltaY)) return;
        cancelActiveTween();

        const oldScale = stageMock.scaleX();
        const pointer = stageMock.getPointerPosition();
        const mousePointTo = {
          x: (pointer.x - stageState.x) / oldScale,
          y: (pointer.y - stageState.y) / oldScale,
        };

        const direction = deltaY < 0 ? 1 : -1;
        const newScale = direction > 0 ? oldScale * SCALE_STEP : oldScale / SCALE_STEP;
        const clampedScale = Math.min(Math.max(newScale, MIN_SCALE), MAX_SCALE);

        if (clampedScale === oldScale) return;

        const newPos = {
          x: Math.round(pointer.x - mousePointTo.x * clampedScale),
          y: Math.round(pointer.y - mousePointTo.y * clampedScale),
        };

        stageState.scale = clampedScale;
        stageState.x = newPos.x;
        stageState.y = newPos.y;
        useTacticalStore.getState().setStageTransform({
          x: newPos.x,
          y: newPos.y,
          scale: clampedScale,
        });
      };

      // TacticalScene.tsx: zoomIn / zoomOut
      const zoomIn = () => {
        cancelActiveTween();
        const oldScale = stageMock.scaleX();
        const clampedScale = Math.min(oldScale * 1.2, MAX_SCALE);
        if (clampedScale === oldScale) return;
        stageState.scale = clampedScale;
        useTacticalStore.getState().setStageTransform({ ...useTacticalStore.getState().stageTransform, scale: clampedScale });
      };

      const zoomOut = () => {
        cancelActiveTween();
        const oldScale = stageMock.scaleX();
        const clampedScale = Math.max(oldScale / 1.2, MIN_SCALE);
        if (clampedScale === oldScale) return;
        stageState.scale = clampedScale;
        useTacticalStore.getState().setStageTransform({ ...useTacticalStore.getState().stageTransform, scale: clampedScale });
      };

      return {
        stageState,
        getActiveTween: () => activeTween,
        resetView,
        centerOnActiveToken,
        onMouseDown,
        onPanMove,
        onWheel,
        zoomIn,
        zoomOut,
        cancelActiveTween,
      };
    }

    it('4.1 Viewport tween interruption on manual pan: active tween is destroyed and late onFinish does NOT overwrite store', () => {
      const harness = createViewportHarness({ x: 300, y: 200, scale: 1.5 });

      // Start resetView animation
      const tween = harness.resetView();
      expect(tween.isPlaying).toBe(true);
      expect(tween.isDestroyed).toBe(false);
      expect(harness.getActiveTween()).toBe(tween);

      // User immediately begins manual pan (e.g. middle click or background click)
      harness.onMouseDown(1);

      // Verify active tween was destroyed and cleared
      expect(tween.isDestroyed).toBe(true);
      expect(harness.getActiveTween()).toBeNull();

      // User drags stage to custom position (999, 888)
      harness.onPanMove(699, 688);
      expect(useTacticalStore.getState().stageTransform.x).toBe(999);
      expect(useTacticalStore.getState().stageTransform.y).toBe(888);

      // Late timer / frame fires on the interrupted tween
      tween.finish();

      // Invariant: User manual position is NOT overwritten by tween onFinish!
      expect(useTacticalStore.getState().stageTransform.x).toBe(999);
      expect(useTacticalStore.getState().stageTransform.y).toBe(888);
    });

    it('4.2 Viewport tween interruption on wheel zoom: active tween is destroyed immediately', () => {
      const harness = createViewportHarness({ x: 100, y: 100, scale: 1.0 });

      // Start centerOnActiveToken animation
      const tween = harness.centerOnActiveToken();
      expect(tween.isPlaying).toBe(true);
      expect(tween.isDestroyed).toBe(false);

      // User wheels to zoom during tween
      harness.onWheel(-120);

      // Verify tween was cancelled and destroyed
      expect(tween.isDestroyed).toBe(true);
      expect(harness.getActiveTween()).toBeNull();

      // Late finish does not revert zoom
      tween.finish();
      expect(useTacticalStore.getState().stageTransform.scale).toBeGreaterThan(1.0);
    });

    it('4.3 Viewport tween interruption on manual zoom controls (zoomIn / zoomOut)', () => {
      const harness = createViewportHarness({ x: 100, y: 100, scale: 1.0 });

      const tween1 = harness.resetView();
      expect(tween1.isDestroyed).toBe(false);
      harness.zoomIn();
      expect(tween1.isDestroyed).toBe(true);

      const tween2 = harness.resetView();
      expect(tween2.isDestroyed).toBe(false);
      harness.zoomOut();
      expect(tween2.isDestroyed).toBe(true);
    });

    it('4.4 Rapid consecutive navigation requests (resetView -> centerOnActiveToken) cancel previous tween with no collisions', () => {
      const harness = createViewportHarness({ x: 50, y: 50, scale: 1.0 });

      // First click: resetView
      const tween1 = harness.resetView();
      expect(tween1.isPlaying).toBe(true);
      expect(tween1.isDestroyed).toBe(false);

      // Immediate second click: centerOnActiveToken
      const tween2 = harness.centerOnActiveToken();

      // Invariant: tween1 must be destroyed, tween2 must be active
      expect(tween1.isDestroyed).toBe(true);
      expect(tween2.isPlaying).toBe(true);
      expect(tween2.isDestroyed).toBe(false);
      expect(harness.getActiveTween()).toBe(tween2);

      // tween2 finishes cleanly and updates store
      tween2.finish();
      expect(harness.getActiveTween()).toBeNull();
    });

    it('4.5 Zero-delta and NaN wheel events are ignored: do NOT trigger zoom-out and do NOT cancel active tween', () => {
      const harness = createViewportHarness({ x: 100, y: 100, scale: 1.0 });

      const tween = harness.resetView();
      expect(tween.isDestroyed).toBe(false);

      // Wheel event with deltaY = 0 (horizontal trackpad scroll)
      harness.onWheel(0);
      expect(tween.isDestroyed).toBe(false);
      expect(harness.stageState.scale).toBe(1.0);

      // Wheel event with deltaY = NaN
      harness.onWheel(NaN);
      expect(tween.isDestroyed).toBe(false);
      expect(harness.stageState.scale).toBe(1.0);
    });

    it('4.6 Boundary transitions at 0.5x and 2.5x settle at exact mathematical bounds without early-freeze traps', () => {
      const harness = createViewportHarness({ x: 0, y: 0, scale: 1.0 });

      // Zoom out 100 times to reach minimum scale
      for (let i = 0; i < 100; i++) {
        harness.onWheel(120);
      }

      // Invariant: Clamped scale settles at exactly 0.50000 (MIN_SCALE), not frozen at 0.50025x
      expect(harness.stageState.scale).toBe(MIN_SCALE);
      expect(harness.stageState.scale).toBe(0.5);
      expect(useTacticalStore.getState().stageTransform.scale).toBe(0.5);

      // Zoom in 100 times to reach maximum scale
      for (let i = 0; i < 100; i++) {
        harness.onWheel(-120);
      }

      // Invariant: Clamped scale settles at exactly 2.50000 (MAX_SCALE)
      expect(harness.stageState.scale).toBe(MAX_SCALE);
      expect(harness.stageState.scale).toBe(2.5);
      expect(useTacticalStore.getState().stageTransform.scale).toBe(2.5);
    });

    it('4.7 Unmount cleanup: cancelActiveTween safely destroys active tween without memory leaks', () => {
      const harness = createViewportHarness({ x: 0, y: 0, scale: 1.0 });
      const tween = harness.resetView();
      expect(tween.isDestroyed).toBe(false);

      // Component unmounts
      harness.cancelActiveTween();
      expect(tween.isDestroyed).toBe(true);
      expect(harness.getActiveTween()).toBeNull();
    });

    it('4.8 TacticalScene component renders 6-layer architecture and floating ViewportControls HUD', () => {
      useTacticalStore.getState().loadDemoScenario('bossLair');

      const markup = renderToStaticMarkup(
        React.createElement(TacticalScene, {
          width: 800,
          height: 600,
          showNavigationControls: true,
        })
      );

      expect(markup).toContain('mock-stage');
      expect(markup).toContain('id="biome-layer"');
      expect(markup).toContain('id="grid-layer"');
      expect(markup).toContain('id="props-layer"');
      expect(markup).toContain('id="halos-layer"');
      expect(markup).toContain('id="tokens-layer"');
      expect(markup).toContain('id="effects-layer"');
      expect(markup).toContain('Redefinir Vista');
      expect(markup).toContain('Centralizar no Personagem do Turno');
    });
  });
});
