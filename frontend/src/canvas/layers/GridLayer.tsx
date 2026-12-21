/**
 * GridLayer.tsx
 * Crisp 12x8 Tactical RPG Grid with Coordinates & Intersections.
 * Location: src/canvas/layers/GridLayer.tsx
 *
 * Renders:
 * 1. 12 columns x 8 rows (60ft x 40ft), 64px cell size (768px x 512px world).
 * 2. Crisp 1px grid lines with subtle opacity.
 * 3. Tactical crosshair marks at grid intersections (+).
 * 4. Coordinate indicators (Alphanumeric A-L / 1-8 or Feet increments 0..55ft / 0..35ft).
 * 5. Cell click handling for tactical actions and background pan detection.
 */

import React, { useMemo } from 'react';
import { Layer, Group, Line, Text, Rect } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { GRID_COLS, GRID_ROWS } from '../../types';
import { TILE_SIZE_PX, SUBGRID_DIVISIONS } from '../utils/coordinates';

export interface GridLayerProps {
  cols?: number;
  rows?: number;
  cellSize?: number;
  gridColor?: string;
  gridOpacity?: number;
  showCoordinates?: boolean;
  coordinateFormat?: 'alphanumeric' | 'feet';
  showIntersections?: boolean;
  showCellWatermarks?: boolean;
  showSubgrid?: boolean;
  subgridDivisions?: number;
  subgridOpacity?: number;
  onCellClick?: (gx: number, gy: number, e: KonvaEventObject<MouseEvent>) => void;
}

/**
 * Generates battle-map column lettering.
 * Columns 0..25 are mapped to A..Z.
 * Columns 26..29 (and beyond) are mapped to AA..AD.
 */
export function getGridColumnLabel(colIndex: number): string {
  if (colIndex < 26) {
    return String.fromCharCode(65 + colIndex);
  }
  const first = String.fromCharCode(65 + Math.floor(colIndex / 26) - 1);
  const second = String.fromCharCode(65 + (colIndex % 26));
  return `${first}${second}`;
}

export const GridLayer: React.FC<GridLayerProps> = ({
  cols = GRID_COLS,
  rows = GRID_ROWS,
  cellSize = TILE_SIZE_PX,
  gridColor = '#ffffff',
  gridOpacity = 0.14,
  showCoordinates = true,
  coordinateFormat = 'alphanumeric',
  showIntersections = true,
  showCellWatermarks = false,
  showSubgrid = true,
  subgridDivisions = SUBGRID_DIVISIONS,
  subgridOpacity = 0.05,
  onCellClick,
}) => {
  const worldWidth = cols * cellSize;
  const worldHeight = rows * cellSize;

  // 1. 5x5 Sub-Grid Lines (1ft Spatial Reference Ruler)
  const subgridLines = useMemo(() => {
    if (!showSubgrid || subgridDivisions <= 1) return null;

    const lines: React.ReactNode[] = [];
    const subCell = cellSize / subgridDivisions;
    const totalSubCols = cols * subgridDivisions;
    const totalSubRows = rows * subgridDivisions;

    // Vertical subgrid lines (skip lines aligning with main 5ft grid cell boundaries)
    for (let sc = 1; sc < totalSubCols; sc++) {
      if (sc % subgridDivisions === 0) continue;
      const x = sc * subCell;
      lines.push(
        <Line
          key={`sub_vline_${sc}`}
          id={`sub_vline_${sc}`}
          name="subgrid-line"
          points={[x, 0, x, worldHeight]}
          stroke={gridColor}
          strokeWidth={0.5}
          opacity={subgridOpacity}
          dash={[1, 2]}
          listening={false}
        />
      );
    }

    // Horizontal subgrid lines (skip lines aligning with main 5ft grid cell boundaries)
    for (let sr = 1; sr < totalSubRows; sr++) {
      if (sr % subgridDivisions === 0) continue;
      const y = sr * subCell;
      lines.push(
        <Line
          key={`sub_hline_${sr}`}
          id={`sub_hline_${sr}`}
          name="subgrid-line"
          points={[0, y, worldWidth, y]}
          stroke={gridColor}
          strokeWidth={0.5}
          opacity={subgridOpacity}
          dash={[1, 2]}
          listening={false}
        />
      );
    }

    return lines;
  }, [
    showSubgrid,
    subgridDivisions,
    cols,
    rows,
    cellSize,
    worldWidth,
    worldHeight,
    gridColor,
    subgridOpacity,
  ]);

  // 2. Primary 5ft Grid Lines
  const { vLines, hLines } = useMemo(() => {
    const vertical: React.ReactNode[] = [];
    const horizontal: React.ReactNode[] = [];

    // Vertical lines
    for (let c = 0; c <= cols; c++) {
      const x = c * cellSize;
      vertical.push(
        <Line
          key={`vline_${c}`}
          id={`vline_${c}`}
          points={[x, 0, x, worldHeight]}
          stroke={gridColor}
          strokeWidth={1}
          opacity={gridOpacity}
          listening={false}
        />
      );
    }

    // Horizontal lines
    for (let r = 0; r <= rows; r++) {
      const y = r * cellSize;
      horizontal.push(
        <Line
          key={`hline_${r}`}
          id={`hline_${r}`}
          points={[0, y, worldWidth, y]}
          stroke={gridColor}
          strokeWidth={1}
          opacity={gridOpacity}
          listening={false}
        />
      );
    }

    return { vLines: vertical, hLines: horizontal };
  }, [cols, rows, cellSize, worldWidth, worldHeight, gridColor, gridOpacity]);

  // 2. Crosshair Intersections (+)
  const crosshairs = useMemo(() => {
    if (!showIntersections) return null;
    const elements: React.ReactNode[] = [];
    const arm = 3; // Crosshair arm length

    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const x = c * cellSize;
        const y = r * cellSize;
        elements.push(
          <Line
            key={`cross_h_${c}_${r}`}
            points={[x - arm, y, x + arm, y]}
            stroke={gridColor}
            strokeWidth={1}
            opacity={gridOpacity * 1.5}
            listening={false}
          />,
          <Line
            key={`cross_v_${c}_${r}`}
            points={[x, y - arm, x, y + arm]}
            stroke={gridColor}
            strokeWidth={1}
            opacity={gridOpacity * 1.5}
            listening={false}
          />
        );
      }
    }
    return elements;
  }, [cols, rows, cellSize, gridColor, gridOpacity, showIntersections]);

  // 3. Tactical Coordinate Labels
  const coordinates = useMemo(() => {
    if (!showCoordinates) return null;
    const labels: React.ReactNode[] = [];

    // Column Labels (top margin of cell)
    for (let c = 0; c < cols; c++) {
      const text =
        coordinateFormat === 'alphanumeric'
          ? getGridColumnLabel(c) // A, B, C... AA, AB...
          : `${c * 5}ft`;
      const x = c * cellSize;
      labels.push(
        <Text
          key={`col_label_${c}`}
          x={x}
          y={4}
          width={cellSize}
          text={text}
          fontSize={9}
          fontFamily="monospace"
          fill={gridColor}
          opacity={gridOpacity * 2.2}
          align="center"
          listening={false}
        />
      );
    }

    // Row Labels (left margin of cell)
    for (let r = 0; r < rows; r++) {
      const text =
        coordinateFormat === 'alphanumeric'
          ? String(r + 1) // 1, 2, 3...
          : `${r * 5}ft`;
      const y = r * cellSize + cellSize / 2 - 4;
      labels.push(
        <Text
          key={`row_label_${r}`}
          x={4}
          y={y}
          text={text}
          fontSize={9}
          fontFamily="monospace"
          fill={gridColor}
          opacity={gridOpacity * 2.2}
          align="left"
          listening={false}
        />
      );
    }

    // Optional Cell Corner Watermarks (e.g. "A1", "B2")
    if (showCellWatermarks) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const colChar = getGridColumnLabel(c);
          const cellMark = `${colChar}${r + 1}`;
          labels.push(
            <Text
              key={`cell_mark_${c}_${r}`}
              x={c * cellSize + 4}
              y={r * cellSize + 4}
              text={cellMark}
              fontSize={8}
              fontFamily="monospace"
              fill={gridColor}
              opacity={gridOpacity * 0.8}
              listening={false}
            />
          );
        }
      }
    }

    return labels;
  }, [cols, rows, cellSize, gridColor, gridOpacity, showCoordinates, coordinateFormat, showCellWatermarks]);

  return (
    <Layer id="grid-layer">
      <Group id="grid-layer-group">
        {/* 1. Clickable Cell Hit Targets & Background Pan Surface */}
        <Group id="grid-clickable-cells">
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((_, c) => (
              <Rect
                key={`cell_click_${c}_${r}`}
                name="grid-cell"
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize}
                height={cellSize}
                fill="transparent"
                onClick={onCellClick ? (e) => onCellClick(c, r, e) : undefined}
                onTap={onCellClick ? (e) => onCellClick(c, r, e as any) : undefined}
              />
            ))
          )}
        </Group>

        {/* 2. Grid Visual Lines (non-listening) */}
        <Group id="grid-visuals" listening={false}>
          {subgridLines && (
            <Group id="grid-subgrid" listening={false}>
              {subgridLines}
            </Group>
          )}
          {vLines}
          {hLines}
          {crosshairs}
          {coordinates}
        </Group>
      </Group>
    </Layer>
  );
};

export default GridLayer;
