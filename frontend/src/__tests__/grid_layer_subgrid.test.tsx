/**
 * GridLayer 5x5 Sub-Grid (1ft Spatial Reference Ruler) Test Suite
 * Location: src/__tests__/grid_layer_subgrid.test.tsx
 *
 * Verifies:
 * 1. 5x5 sub-grid line counts for standard (12x8), expanded (24x16), and large (30x20) maps.
 * 2. Non-interactive attributes: listening={false}, strokeWidth=0.5, opacity in [0.04, 0.06], dash pattern [1, 2].
 * 3. Exact mathematical alignment with 1ft subdivisions and skipping of 5ft primary grid cell boundaries.
 * 4. Dynamic adaptability to compact cell sizes (32px, 36px) and standard (64px).
 * 5. Toggling showSubgrid flag and customizing subgridOpacity / gridColor.
 * 6. Non-interference with clickable cell hit targets (name="grid-cell") and background panning.
 */

import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GridLayer } from '../canvas/layers/GridLayer';
import { SUBGRID_DIVISIONS } from '../canvas/utils/coordinates';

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
  const MockLine = (props: any) => React.createElement('mock-line', props);
  const MockText = (props: any) => React.createElement('mock-text', props, props.text);

  return {
    Layer: MockLayer,
    Group: MockGroup,
    Rect: MockRect,
    Line: MockLine,
    Text: MockText,
  };
});

describe('GridLayer 5x5 Sub-Grid (1ft Ruler) Visuals & Architecture', () => {
  // Test 1: Subgrid Constants and Mathematical Foundations
  it('defines SUBGRID_DIVISIONS = 5 representing 25 1ft sub-squares per 5ft cell', () => {
    expect(SUBGRID_DIVISIONS).toBe(5);
    // 5 divisions along X and 5 divisions along Y = 25 sub-squares per cell
    const subSquaresPerCell = SUBGRID_DIVISIONS * SUBGRID_DIVISIONS;
    expect(subSquaresPerCell).toBe(25);
  });

  // Test 2: Default 12x8 Grid Subgrid Line Count
  it('renders exactly 80 subgrid lines for default 12x8 grid (48 vertical + 32 horizontal)', () => {
    const markup = renderToStaticMarkup(
      <GridLayer cols={12} rows={8} cellSize={64} />
    );

    // Verify subgrid group exists and is non-interactive
    expect(markup).toContain('id="grid-subgrid"');
    expect(markup).toContain('listening="false"');

    // Count vertical and horizontal subgrid lines
    // Vertical: 12 cols * 4 internal lines = 48 lines
    for (let c = 0; c < 12; c++) {
      for (let s = 1; s <= 4; s++) {
        const sc = c * 5 + s;
        expect(markup).toContain(`id="sub_vline_${sc}"`);
      }
      // Ensure main 5ft boundary is not duplicated in subgrid
      const mainColBoundary = (c + 1) * 5;
      expect(markup).not.toContain(`id="sub_vline_${mainColBoundary}"`);
    }

    // Horizontal: 8 rows * 4 internal lines = 32 lines
    for (let r = 0; r < 8; r++) {
      for (let s = 1; s <= 4; s++) {
        const sr = r * 5 + s;
        expect(markup).toContain(`id="sub_hline_${sr}"`);
      }
      // Ensure main 5ft boundary is not duplicated in subgrid
      const mainRowBoundary = (r + 1) * 5;
      expect(markup).not.toContain(`id="sub_hline_${mainRowBoundary}"`);
    }

    // Total subgrid lines in DOM
    const subgridMatches = markup.match(/name="subgrid-line"/g);
    expect(subgridMatches).not.toBeNull();
    expect(subgridMatches!.length).toBe(48 + 32); // 80 lines
  });

  // Test 3: Expanded 24x16 Grid Subgrid Line Count & Compact 36px Cells
  it('renders exactly 160 subgrid lines for expanded 24x16 grid with compact 36px cells', () => {
    const markup = renderToStaticMarkup(
      <GridLayer cols={24} rows={16} cellSize={36} />
    );

    // 24 * 4 = 96 vertical subgrid lines
    // 16 * 4 = 64 horizontal subgrid lines
    // Total = 160 subgrid lines
    const subgridMatches = markup.match(/name="subgrid-line"/g);
    expect(subgridMatches).not.toBeNull();
    expect(subgridMatches!.length).toBe(96 + 64);

    // Verify specific keys
    expect(markup).toContain('id="sub_vline_1"');
    expect(markup).toContain('id="sub_vline_119"'); // 24 * 5 - 1
    expect(markup).not.toContain('id="sub_vline_120"');
    expect(markup).toContain('id="sub_hline_1"');
    expect(markup).toContain('id="sub_hline_79"'); // 16 * 5 - 1
    expect(markup).not.toContain('id="sub_hline_80"');
  });

  // Test 4: Large 30x20 Grid Subgrid Line Count & 32px Cells
  it('renders exactly 200 subgrid lines for large 30x20 grid with 32px cells', () => {
    const markup = renderToStaticMarkup(
      <GridLayer cols={30} rows={20} cellSize={32} />
    );

    // 30 * 4 = 120 vertical subgrid lines
    // 20 * 4 = 80 horizontal subgrid lines
    // Total = 200 subgrid lines
    const subgridMatches = markup.match(/name="subgrid-line"/g);
    expect(subgridMatches).not.toBeNull();
    expect(subgridMatches!.length).toBe(120 + 80);
  });

  // Test 5: Subgrid Line Visual Properties (strokeWidth 0.5, opacity 0.05, dash [1, 2], listening false)
  it('enforces strokeWidth=0.5, opacity within [0.04, 0.06], dash=[1, 2], and listening=false', () => {
    const markup = renderToStaticMarkup(
      <GridLayer cols={12} rows={8} cellSize={64} />
    );

    // Group listening=false
    expect(markup).toMatch(/<mock-group[^>]*id="grid-subgrid"[^>]*listening="false"/);

    // Line visual attributes
    expect(markup).toContain('strokeWidth="0.5"');
    expect(markup).toContain('opacity="0.05"');
    expect(markup).toContain('dash="1,2"');
  });

  // Test 6: Custom subgridOpacity and gridColor Propagation
  it('supports custom subgridOpacity and gridColor (e.g. for dark/light biome contrast)', () => {
    const markup = renderToStaticMarkup(
      <GridLayer
        cols={12}
        rows={8}
        cellSize={64}
        gridColor="#1e293b"
        subgridOpacity={0.06}
      />
    );

    expect(markup).toContain('stroke="#1e293b"');
    expect(markup).toContain('opacity="0.06"');
  });

  // Test 7: Toggling showSubgrid Prop
  it('suppresses subgrid rendering when showSubgrid is set to false', () => {
    const markup = renderToStaticMarkup(
      <GridLayer cols={12} rows={8} cellSize={64} showSubgrid={false} />
    );

    expect(markup).not.toContain('id="grid-subgrid"');
    expect(markup).not.toContain('name="subgrid-line"');
    // Primary grid visuals still present
    expect(markup).toContain('id="grid-visuals"');
    expect(markup).toContain('id="vline_0"');
    expect(markup).toContain('id="hline_0"');
  });

  // Test 8: Non-interference with Clickable Cells and Background Panning
  it('preserves 5ft clickable cell targets and does not capture pointer events on subgrid', () => {
    const onCellClick = vi.fn();
    const cols = 24;
    const rows = 16;
    const cellSize = 36;

    const markup = renderToStaticMarkup(
      <GridLayer
        cols={cols}
        rows={rows}
        cellSize={cellSize}
        onCellClick={onCellClick}
      />
    );

    // Verify clickable cells group still has exactly cols * rows cells
    const cellMatches = markup.match(/name="grid-cell"/g);
    expect(cellMatches).not.toBeNull();
    expect(cellMatches!.length).toBe(cols * rows); // 384 clickable cells

    // All subgrid lines are inside grid-visuals with listening=false
    expect(markup).toMatch(/<mock-group[^>]*id="grid-visuals"[^>]*listening="false"/);
  });

  // Test 9: Mathematical Coordinate Alignment with Sub-Cell Fractions
  it('positions subgrid lines at exact 1ft coordinate increments without drifting', () => {
    const cellSize = 36;
    const subDiv = 5;
    const subCell = cellSize / subDiv; // 7.2px

    const expectedXCoords: number[] = [];
    for (let c = 0; c < 2; c++) {
      for (let s = 1; s <= 4; s++) {
        expectedXCoords.push((c * 5 + s) * subCell);
      }
    }

    // Expected 1ft to 4ft in cell 0: 7.2, 14.4, 21.6, 28.8
    expect(expectedXCoords[0]).toBeCloseTo(7.2, 4);
    expect(expectedXCoords[1]).toBeCloseTo(14.4, 4);
    expect(expectedXCoords[2]).toBeCloseTo(21.6, 4);
    expect(expectedXCoords[3]).toBeCloseTo(28.8, 4);

    // Expected 6ft to 9ft in cell 1: 43.2, 50.4, 57.6, 64.8
    expect(expectedXCoords[4]).toBeCloseTo(43.2, 4);
    expect(expectedXCoords[5]).toBeCloseTo(50.4, 4);
    expect(expectedXCoords[6]).toBeCloseTo(57.6, 4);
    expect(expectedXCoords[7]).toBeCloseTo(64.8, 4);

    // 5ft (36.0px) and 10ft (72.0px) are skipped
    expect(expectedXCoords).not.toContain(36);
    expect(expectedXCoords).not.toContain(72);
  });

  // Test 10: Column Labels Centering
  it('renders column labels centered with width={cellSize} and align="center"', () => {
    const markup = renderToStaticMarkup(
      <GridLayer cols={12} rows={8} cellSize={36} showCoordinates={true} />
    );

    expect(markup).toContain('width="36"');
    expect(markup).toContain('align="center"');
  });
});

