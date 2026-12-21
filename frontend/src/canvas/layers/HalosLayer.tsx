/**
 * HalosLayer.tsx
 * React-Konva Tactical Movement Halos Layer.
 * Location: src/canvas/layers/HalosLayer.tsx
 *
 * Requirements:
 * - Blue Normal Halo: 30ft speed, rgba(59, 130, 246, 0.25) with solid border rgba(59, 130, 246, 0.8)
 * - Amber Dash Halo: 60ft dash range, rgba(245, 158, 11, 0.20) with dashed border rgba(245, 158, 11, 0.8)
 * - Dynamic update on active participant turn change or movement
 * - Non-interactive background indicator (listening={false})
 * - Rendered only in combat mode
 */

import React, { useMemo } from 'react';
import { Layer, Rect, Group } from 'react-konva';
import { useTacticalStore, type HalosData } from '../../store/useTacticalStore';
import { TILE_SIZE_PX } from '../utils/coordinates';
import { GRID_COLS, GRID_ROWS, type SceneMode } from '../../types';

export interface HalosLayerProps {
  cellSize?: number;
  gridCols?: number;
  gridRows?: number;
  halos?: HalosData | null;
  sceneMode?: SceneMode;
}

export const HalosLayer: React.FC<HalosLayerProps> = ({
  cellSize = TILE_SIZE_PX,
  gridCols = GRID_COLS,
  gridRows = GRID_ROWS,
  halos: halosProp,
  sceneMode: sceneModeProp,
}) => {
  const storeSceneMode = useTacticalStore((state) => state.sceneMode);
  const storeHalos = useTacticalStore((state) => state.activeHalos ?? state.halos);

  const effectiveMode = sceneModeProp ?? storeSceneMode;
  const effectiveHalos = halosProp !== undefined ? halosProp : storeHalos;

  // Halos are strictly displayed in combat mode when pathfinding data exists
  const isVisible = effectiveMode === 'combat' && effectiveHalos !== null;

  // Partition cells into normal cells and pure dash cells (avoiding double fill)
  const { normalCellList, dashOnlyCellList } = useMemo(() => {
    if (!effectiveHalos) return { normalCellList: [], dashOnlyCellList: [] };

    const normal = Array.from(effectiveHalos.normalCells);
    const dashOnly: string[] = [];

    effectiveHalos.dashCells.forEach((key) => {
      if (!effectiveHalos.normalCells.has(key)) {
        dashOnly.push(key);
      }
    });

    return { normalCellList: normal, dashOnlyCellList: dashOnly };
  }, [effectiveHalos]);

  if (!isVisible) {
    return <Layer id="halos-layer" listening={false} />;
  }

  return (
    <Layer id="halos-layer" listening={false}>
      <Group id="halos-layer-group" listening={false}>
        {/* 1. Amber Dash Halo (dash range: cost > normal && cost <= dash) - Clean Soft Fill without noisy cell borders */}
        {dashOnlyCellList.map((key) => {
          const [gxStr, gyStr] = key.split(',');
          const gx = parseInt(gxStr, 10);
          const gy = parseInt(gyStr, 10);
          if (gx < 0 || gx >= gridCols || gy < 0 || gy >= gridRows) return null;

          return (
            <Rect
              key={`dash_${key}`}
              x={gx * cellSize}
              y={gy * cellSize}
              width={cellSize}
              height={cellSize}
              fill="rgba(245, 158, 11, 0.14)"
              stroke="rgba(245, 158, 11, 0.25)"
              strokeWidth={0.5}
              listening={false}
            />
          );
        })}

        {/* 2. Blue Normal Halo (normal range: cost <= normal speed) */}
        {normalCellList.map((key) => {
          const [gxStr, gyStr] = key.split(',');
          const gx = parseInt(gxStr, 10);
          const gy = parseInt(gyStr, 10);
          if (gx < 0 || gx >= gridCols || gy < 0 || gy >= gridRows) return null;

          return (
            <Rect
              key={`normal_${key}`}
              x={gx * cellSize + 1}
              y={gy * cellSize + 1}
              width={cellSize - 2}
              height={cellSize - 2}
              fill="rgba(59, 130, 246, 0.25)"
              stroke="rgba(59, 130, 246, 0.8)"
              strokeWidth={1.5}
              cornerRadius={2}
              listening={false}
            />
          );
        })}
      </Group>
    </Layer>
  );
};

export default HalosLayer;
