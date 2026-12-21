/**
 * Challenger M2.2 Empirical Stress Test Suite
 * Location: src/__tests__/chal2_m2_subgrid_visual_stress.test.tsx
 *
 * Verifies:
 * 1. GridLayer sub-grid subdivision lines count, coordinates, opacity, dash pattern, and event isolation.
 * 2. GridLayer cell boundary line skipping (ensuring no double lines at 5ft boundaries).
 * 3. EffectsLayer distance formatting (fractional vs integer formatting, IEEE 754 precision).
 * 4. EffectsLayer out-of-range feedback and state transitions (Normal -> Dash -> Excedido).
 * 5. EffectsLayer event isolation (listening={false} on all visual nodes).
 * 6. Stress test on extreme coordinates, zero distance, and large maps.
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { GridLayer } from '../canvas/layers/GridLayer';
import { EffectsLayer } from '../canvas/layers/EffectsLayer';
import type { LivingScene } from '../types';

// Mock react-konva to render inspectable semantic markup
vi.mock('react-konva', () => {
  const MockLayer = ({ children, listening, id, name, ...rest }: any) =>
    React.createElement('mock-layer', { id, name, listening: listening !== false ? 'true' : 'false', ...rest }, children);
  const MockGroup = ({ children, listening, id, name, ...rest }: any) =>
    React.createElement('mock-group', { id, name, listening: listening !== false ? 'true' : 'false', ...rest }, children);
  const MockRect = (props: any) => React.createElement('mock-rect', props);
  const MockCircle = (props: any) => React.createElement('mock-circle', props);
  const MockArrow = (props: any) => React.createElement('mock-arrow', props);
  const MockLine = (props: any) => React.createElement('mock-line', props);
  const MockText = (props: any) => React.createElement('mock-text', props, props.text);

  return {
    Layer: MockLayer,
    Group: MockGroup,
    Rect: MockRect,
    Circle: MockCircle,
    Arrow: MockArrow,
    Line: MockLine,
    Text: MockText,
  };
});

describe('Challenger M2.2: Sub-grid & Visual Stress Verification', () => {
  const mockScene: LivingScene = {
    id: 'test_stress_scene',
    name: 'Stress Scene',
    room_code: 'stress_room',
    mode: 'combat',
    grid_cols: 12,
    grid_rows: 8,
    cell_size_px: 64,
    participants: [
      {
        id: 'hero_valeros',
        name: 'Valeros',
        position: [10, 10],
        actions_budget: { movement_remaining_ft: 30, action_used: false, bonus_action_used: false, reaction_used: false },
        is_player: true,
        is_hostile: false,
        initiative: 10,
        current_hp: 30,
        max_hp: 30,
        armor_class: 18,
        is_dead: false,
      },
      {
        id: 'ally_ezren',
        name: 'Ezren',
        position: [20, 20],
        actions_budget: { movement_remaining_ft: 30, action_used: false, bonus_action_used: false, reaction_used: false },
        is_player: true,
        is_hostile: false,
        initiative: 12,
        current_hp: 20,
        max_hp: 20,
        armor_class: 12,
        is_dead: false,
      },
    ],
    obstacles: [
      {
        id: 'wall_1',
        name: 'Stone Wall',
        obstacle_type: 'cover',
        mechanical_effect: '+2 CA',
        x: 15,
        y: 10,
        radius_ft: 5,
        blocks_movement: true,
        blocks_sight: true,
      },
    ],
  } as unknown as LivingScene;

  // =========================================================================
  // 1. GridLayer Sub-grid Subdivision & Event Isolation Stress
  // =========================================================================
  describe('1. GridLayer Sub-grid Structural & Event Isolation Integrity', () => {
    it('1.1 verifies exactly 4 interior subdivision lines per 5ft cell dimension', () => {
      // 12 columns: each 5ft cell must contain exactly 4 internal lines (1ft, 2ft, 3ft, 4ft)
      // Total vertical = 12 * 4 = 48
      // 8 rows: each 5ft cell must contain exactly 4 internal lines
      // Total horizontal = 8 * 4 = 32
      const markup = renderToStaticMarkup(<GridLayer cols={12} rows={8} cellSize={64} />);

      const subgridLines = markup.match(/name="subgrid-line"/g);
      expect(subgridLines).not.toBeNull();
      expect(subgridLines!.length).toBe(48 + 32);

      // Verify that every single cell has exactly 4 subdivision lines and skips the 5th
      for (let c = 0; c < 12; c++) {
        for (let s = 1; s <= 4; s++) {
          const sc = c * 5 + s;
          expect(markup).toContain(`id="sub_vline_${sc}"`);
        }
        // 5ft cell boundary must NOT be in subgrid
        const cellBoundary = (c + 1) * 5;
        expect(markup).not.toContain(`id="sub_vline_${cellBoundary}"`);
      }

      for (let r = 0; r < 8; r++) {
        for (let s = 1; s <= 4; s++) {
          const sr = r * 5 + s;
          expect(markup).toContain(`id="sub_hline_${sr}"`);
        }
        const rowBoundary = (r + 1) * 5;
        expect(markup).not.toContain(`id="sub_hline_${rowBoundary}"`);
      }
    });

    it('1.2 verifies listening={false} on subgrid group, subgrid lines, and visual container', () => {
      const markup = renderToStaticMarkup(<GridLayer cols={12} rows={8} cellSize={64} />);

      // Subgrid group must have listening="false"
      expect(markup).toMatch(/<mock-group[^>]*id="grid-subgrid"[^>]*listening="false"/);

      // Parent visuals container must have listening="false"
      expect(markup).toMatch(/<mock-group[^>]*id="grid-visuals"[^>]*listening="false"/);

      // Verify each subgrid line has listening="false"
      const subgridLineMatches = markup.match(/<mock-line[^>]*name="subgrid-line"[^>]*>/g);
      expect(subgridLineMatches).not.toBeNull();
      expect(subgridLineMatches!.length).toBe(80);
      for (const line of subgridLineMatches!) {
        expect(line).toContain('listening="false"');
      }
    });

    it('1.3 verifies visual attributes: opacity=0.05, dash=[1, 2], strokeWidth=0.5', () => {
      const markup = renderToStaticMarkup(<GridLayer cols={12} rows={8} cellSize={64} />);

      const subgridLineMatches = markup.match(/<mock-line[^>]*name="subgrid-line"[^>]*>/g);
      expect(subgridLineMatches).not.toBeNull();

      for (const line of subgridLineMatches!) {
        expect(line).toContain('opacity="0.05"');
        expect(line).toContain('dash="1,2"');
        expect(line).toContain('strokeWidth="0.5"');
      }
    });

    it('1.4 stress tests sub-grid on expanded 24x16 and 30x20 maps', () => {
      // 24x16 map
      const markup24x16 = renderToStaticMarkup(<GridLayer cols={24} rows={16} cellSize={36} />);
      const lines24x16 = markup24x16.match(/name="subgrid-line"/g);
      expect(lines24x16!.length).toBe(24 * 4 + 16 * 4); // 96 + 64 = 160 lines

      // 30x20 map
      const markup30x20 = renderToStaticMarkup(<GridLayer cols={30} rows={20} cellSize={32} />);
      const lines30x20 = markup30x20.match(/name="subgrid-line"/g);
      expect(lines30x20!.length).toBe(30 * 4 + 20 * 4); // 120 + 80 = 200 lines
    });

    it('1.5 verifies cell click interaction remains unintercepted by subgrid lines', () => {
      const onCellClick = vi.fn();
      const markup = renderToStaticMarkup(
        <GridLayer cols={4} rows={4} cellSize={64} onCellClick={onCellClick} />
      );

      // 16 clickable rects exist in grid-clickable-cells
      const cellRects = markup.match(/name="grid-cell"/g);
      expect(cellRects!.length).toBe(16);

      // grid-subgrid has listening="false", preventing pointer event capture
      expect(markup).toContain('id="grid-subgrid"');
      expect(markup).toMatch(/<mock-group[^>]*id="grid-subgrid"[^>]*listening="false"/);
    });
  });

  // =========================================================================
  // 2. EffectsLayer Distance Feedback Badge & State Stress
  // =========================================================================
  describe('2. EffectsLayer Real-Time Distance Ruler & Warning Feedback', () => {
    it('2.1 formats non-integer distances as fractional numbers (e.g. 12.5 ft, 7.9 ft)', () => {
      // Fractional distance: 12.5 ft
      const markup1 = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [17.5, 0], distanceFt: 12.5 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      expect(markup1).toContain('12.5 ft / 30 ft (Normal)');

      // Fractional distance: 7.9 ft
      const markup2 = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 20], to: [17.5, 22.5], distanceFt: 7.9 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      expect(markup2).toContain('7.9 ft / 30 ft (Normal)');
    });

    it('2.2 formats integer distances as whole numbers without trailing zeros (e.g. 15 ft, 20 ft, 5 ft)', () => {
      // Integer 15 ft
      const markup1 = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [25, 10], distanceFt: 15 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      expect(markup1).toContain('15 ft / 30 ft (Normal)');
      expect(markup1).not.toContain('15.0 ft');

      // Integer 20 ft
      const markup2 = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [10, 30], distanceFt: 20 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      expect(markup2).toContain('20 ft / 30 ft (Normal)');
      expect(markup2).not.toContain('20.0 ft');
    });

    it('2.3 mitigates IEEE 754 floating point precision noise (e.g. 14.599999999999998 -> 14.6 ft)', () => {
      const noisyDistance = 10 + 4.599999999999998; // 14.599999999999998
      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [24.6, 10], distanceFt: noisyDistance },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      // Math.round(val * 10) / 10 turns 14.599999999999998 into 14.6
      expect(markup).toContain('14.6 ft / 30 ft (Normal)');
      expect(markup).not.toContain('14.599999999999998');
    });

    it('2.4 transitions correctly through Normal, Dash, and Excedido (Out-of-range) states', () => {
      // 1. Normal state (<= 30ft): blue stroke, normal text
      const normalMarkup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [35, 10], distanceFt: 25 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      expect(normalMarkup).toContain('25 ft / 30 ft (Normal)');
      expect(normalMarkup).toContain('stroke="#3b82f6"');

      // 2. Dash state (> 30ft, <= 60ft): amber stroke, dash text
      const dashMarkup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [55, 10], distanceFt: 45 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      expect(dashMarkup).toContain('45 ft / 60 ft (Dash)');
      expect(dashMarkup).toContain('stroke="#f59e0b"');

      // 3. Excedido state (> 60ft): red stroke, Excedido text
      const overDashMarkup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [55, 35], distanceFt: 75 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );
      expect(overDashMarkup).toContain('75 ft / 60 ft (Excedido)');
      expect(overDashMarkup).toContain('stroke="#ef4444"');
    });

    it('2.5 verifies destination Circle indicator matches token radius and moves continuously', () => {
      const cellSize = 64;
      const expectedRadius = Math.round(cellSize * 0.42); // 27px

      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [17.5, 22.5], distanceFt: 14.6 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
          cellSize,
        })
      );

      // Continuous pixel center for (17.5, 22.5) with cellSize 64:
      // x = 17.5 / 5 * 64 + 32 = 256
      // y = 22.5 / 5 * 64 + 32 = 320
      expect(markup).toContain('x="256"');
      expect(markup).toContain('y="320"');
      expect(markup).toContain(`radius="${expectedRadius}"`);
    });

    it('2.6 verifies complete event isolation on EffectsLayer (listening={false})', () => {
      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [17.5, 22.5], distanceFt: 14.6 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );

      // Layer and group must be non-interactive
      expect(markup).toMatch(/<mock-layer[^>]*id="effects-layer"[^>]*listening="false"/);
      expect(markup).toMatch(/<mock-group[^>]*id="effects-layer-group"[^>]*listening="false"/);

      // Circle and text elements must have listening="false"
      expect(markup).toContain('listening="false"');
    });

    it('2.7 verifies zero-distance stationary ruler displays clean integer "0 ft"', () => {
      const markup = renderToStaticMarkup(
        React.createElement(EffectsLayer, {
          activeRuler: { from: [10, 10], to: [10, 10], distanceFt: 0 },
          activeTurnTokenId: 'hero_valeros',
          scene: mockScene,
        })
      );

      expect(markup).toContain('0 ft / 30 ft (Normal)');
      expect(markup).not.toContain('0.0 ft');
    });
  });
});
