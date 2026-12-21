/**
 * BiomeLayer.tsx
 * Procedural Vector & Pattern Styling for 7 Tactical RPG Biomes.
 * Location: src/canvas/layers/BiomeLayer.tsx
 *
 * Supports biomes: 'village' | 'forest' | 'dungeon' | 'tavern' | 'swamp' | 'snow' | 'road'
 * 100% vector-based rendering with zero external spritesheets or image assets.
 * Layer is non-interactive (listening={false}).
 */

import React, { useMemo } from 'react';
import { Layer, Group, Rect, Circle, Line } from 'react-konva';
import type { Biome } from '../../types';
import { GRID_COLS, GRID_ROWS } from '../../types';
import { TILE_SIZE_PX } from '../utils/coordinates';
import { BIOME_THEMES } from '../../components/scenery/propsCatalog';

export interface BiomeLayerProps {
  biome?: Biome;
  width?: number;
  height?: number;
  cellSize?: number;
  cols?: number;
  rows?: number;
}

/**
 * Deterministic pseudo-random generator based on 2D coordinates and seed.
 */
function pseudoRandom(x: number, y: number, seed = 42): number {
  const val = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453;
  return val - Math.floor(val);
}

export const BiomeLayer: React.FC<BiomeLayerProps> = ({
  biome = 'dungeon',
  width = GRID_COLS * TILE_SIZE_PX,
  height = GRID_ROWS * TILE_SIZE_PX,
  cellSize = TILE_SIZE_PX,
  cols = GRID_COLS,
  rows = GRID_ROWS,
}) => {
  const theme = BIOME_THEMES[biome] ?? BIOME_THEMES.dungeon;

  // Memoized procedural cell grid details
  const cellAccents = useMemo(() => {
    const accents: React.ReactNode[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cellX = c * cellSize;
        const cellY = r * cellSize;
        const seedVal = pseudoRandom(c, r);

        // Subtle base shade perturbation per cell
        if (seedVal > 0.5) {
          accents.push(
            <Rect
              key={`cell_var_${c}_${r}`}
              x={cellX}
              y={cellY}
              width={cellSize}
              height={cellSize}
              fill={theme.tileVariantColor}
              opacity={0.35 + seedVal * 0.25}
              listening={false}
            />
          );
        }

        // Biome-specific procedural elements
        switch (biome) {
          case 'village': {
            // Village: dirt/cobblestone path crossing rows 3-4, scattered wildflowers
            const isPath = r === 3 || r === 4;
            if (isPath) {
              accents.push(
                <Rect
                  key={`path_${c}_${r}`}
                  x={cellX}
                  y={cellY}
                  width={cellSize}
                  height={cellSize}
                  fill="#574838"
                  opacity={0.6}
                  listening={false}
                />
              );
              // Cobblestone specks
              const s = cellSize / 64;
              for (let i = 0; i < 3; i++) {
                const px = cellX + cellSize * 0.15 + pseudoRandom(c + i, r + 1) * (cellSize * 0.7);
                const py = cellY + cellSize * 0.15 + pseudoRandom(c - i, r + 2) * (cellSize * 0.7);
                accents.push(
                  <Circle
                    key={`pebble_${c}_${r}_${i}`}
                    x={px}
                    y={py}
                    radius={Math.max(1, (2 + pseudoRandom(c, r + i) * 2) * s)}
                    fill="#78716c"
                    listening={false}
                  />
                );
              }
            } else if (seedVal > 0.65) {
              // Wildflowers in pasture
              const s = cellSize / 64;
              const fx = cellX + cellSize * 0.18 + seedVal * (cellSize * 0.6);
              const fy = cellY + cellSize * 0.18 + (1 - seedVal) * (cellSize * 0.6);
              const flowerColor = theme.accentColors[Math.floor(seedVal * theme.accentColors.length)];
              accents.push(
                <Circle
                  key={`flower_${c}_${r}`}
                  x={fx}
                  y={fy}
                  radius={Math.max(1.2, 2.5 * s)}
                  fill={flowerColor}
                  listening={false}
                />
              );
            }
            break;
          }

          case 'forest': {
            // Forest: Tree canopy shadow blobs and fallen autumn leaves
            const s = cellSize / 64;
            if (seedVal > 0.6) {
              const shadowX = cellX + cellSize * 0.5;
              const shadowY = cellY + cellSize * 0.5;
              accents.push(
                <Circle
                  key={`shadow_${c}_${r}`}
                  x={shadowX}
                  y={shadowY}
                  radius={cellSize * 0.45}
                  fill="#0a140a"
                  opacity={0.3}
                  listening={false}
                />
              );
            }
            // Fallen leaves
            if (seedVal > 0.4) {
              const lx = cellX + cellSize * 0.2 + seedVal * (cellSize * 0.55);
              const ly = cellY + cellSize * 0.2 + (1 - seedVal) * (cellSize * 0.55);
              accents.push(
                <Circle
                  key={`leaf_${c}_${r}`}
                  x={lx}
                  y={ly}
                  radius={Math.max(1, 2 * s)}
                  fill={theme.accentColors[Math.floor(seedVal * 2)]}
                  opacity={0.8}
                  listening={false}
                />
              );
            }
            break;
          }

          case 'dungeon': {
            // Dungeon: flagstone seams (subdivided at cell half), cracks & fissures
            const s = cellSize / 64;
            accents.push(
              <Line
                key={`seam_h_${c}_${r}`}
                points={[cellX, cellY + cellSize * 0.5, cellX + cellSize, cellY + cellSize * 0.5]}
                stroke="#101317"
                strokeWidth={1}
                opacity={0.5}
                listening={false}
              />
            );
            if (seedVal > 0.75) {
              // Jagged stone crack scaled proportionally
              const startX = cellX + 16 * s;
              const startY = cellY + 10 * s;
              accents.push(
                <Line
                  key={`crack_${c}_${r}`}
                  points={[
                    startX,
                    startY,
                    startX + 8 * s,
                    startY + 14 * s,
                    startX + 4 * s,
                    startY + 26 * s,
                    startX + 16 * s,
                    startY + 38 * s,
                  ]}
                  stroke="#0f172a"
                  strokeWidth={Math.max(0.8, 1.2 * s)}
                  opacity={0.6}
                  listening={false}
                />
              );
            }
            break;
          }

          case 'tavern': {
            // Tavern: Wood floorboards (4 planks per cell, spaced proportionally) with nail heads
            for (let p = 1; p < 4; p++) {
              const plankY = cellY + (p * cellSize) / 4;
              accents.push(
                <Line
                  key={`plank_${c}_${r}_${p}`}
                  points={[cellX, plankY, cellX + cellSize, plankY]}
                  stroke="#231206"
                  strokeWidth={1}
                  opacity={0.55}
                  listening={false}
                />
              );
            }
            // Iron nail heads at plank ends
            if (seedVal > 0.4) {
              const s = cellSize / 64;
              accents.push(
                <Circle
                  key={`nail_${c}_${r}`}
                  x={cellX + Math.max(2, 4 * s)}
                  y={cellY + (cellSize / 4)}
                  radius={Math.max(1, 1.5 * s)}
                  fill="#150a03"
                  listening={false}
                />
              );
              accents.push(
                <Circle
                  key={`nail2_${c}_${r}`}
                  x={cellX + cellSize - Math.max(2, 4 * s)}
                  y={cellY + cellSize * 0.5}
                  radius={Math.max(1, 1.5 * s)}
                  fill="#150a03"
                  listening={false}
                />
              );
            }
            break;
          }

          case 'swamp': {
            // Swamp: Stagnant bog pools and cattail reeds
            const s = cellSize / 64;
            if (seedVal > 0.65) {
              accents.push(
                <Circle
                  key={`pool_${c}_${r}`}
                  x={cellX + cellSize * 0.5}
                  y={cellY + cellSize * 0.5}
                  radius={cellSize * 0.35}
                  fill="#0c1711"
                  stroke="#0d9488"
                  strokeWidth={1}
                  opacity={0.4}
                  listening={false}
                />
              );
            } else if (seedVal < 0.3) {
              // Reeds scaled with cell size
              const rx = cellX + 20 * s;
              const ry = cellY + 24 * s;
              accents.push(
                <Line
                  key={`reed1_${c}_${r}`}
                  points={[rx, ry + 20 * s, rx - 3 * s, ry]}
                  stroke="#3f6212"
                  strokeWidth={Math.max(1, 1.5 * s)}
                  listening={false}
                />
              );
              accents.push(
                <Line
                  key={`reed2_${c}_${r}`}
                  points={[rx + 6 * s, ry + 20 * s, rx + 10 * s, ry + 2 * s]}
                  stroke="#3f6212"
                  strokeWidth={Math.max(1, 1.5 * s)}
                  listening={false}
                />
              );
            }
            break;
          }

          case 'snow': {
            // Snow: Frozen blue drifts and frost sparkles
            const s = cellSize / 64;
            if (seedVal > 0.6) {
              accents.push(
                <Line
                  key={`drift_${c}_${r}`}
                  points={[
                    cellX,
                    cellY + 20 * s,
                    cellX + 24 * s,
                    cellY + 12 * s,
                    cellX + 48 * s,
                    cellY + 36 * s,
                    cellX + cellSize,
                    cellY + 28 * s,
                  ]}
                  stroke="#94a3b8"
                  strokeWidth={Math.max(1, 1.5 * s)}
                  tension={0.5}
                  opacity={0.45}
                  listening={false}
                />
              );
            }
            if (seedVal > 0.75) {
              accents.push(
                <Circle
                  key={`sparkle_${c}_${r}`}
                  x={cellX + cellSize * 0.25 + seedVal * (cellSize * 0.5)}
                  y={cellY + cellSize * 0.25 + (1 - seedVal) * (cellSize * 0.5)}
                  radius={Math.max(1.2, 2 * s)}
                  fill="#ffffff"
                  opacity={0.9}
                  listening={false}
                />
              );
            }
            break;
          }

          case 'road': {
            // Road: Central packed earth path (rows 2 to 5) flanked by grass
            const isRoad = r >= 2 && r <= 5;
            if (!isRoad) {
              // Roadside grass
              accents.push(
                <Rect
                  key={`road_grass_${c}_${r}`}
                  x={cellX}
                  y={cellY}
                  width={cellSize}
                  height={cellSize}
                  fill="#2e4320"
                  opacity={0.7}
                  listening={false}
                />
              );
            } else if (r === 3 || r === 4) {
              // Parallel cart wheel rut grooves
              const rutY = r === 3 ? cellY + cellSize * 0.7 : cellY + cellSize * 0.3;
              accents.push(
                <Line
                  key={`rut_${c}_${r}`}
                  points={[cellX, rutY, cellX + cellSize, rutY]}
                  stroke="#382517"
                  strokeWidth={Math.max(1.5, 3 * (cellSize / 64))}
                  opacity={0.5}
                  listening={false}
                />
              );
            }
            break;
          }
        }
      }
    }
    return accents;
  }, [biome, cellSize, cols, rows, theme]);

  return (
    <Layer id="biome-layer" listening={false}>
      <Group id="biome-layer-group" listening={false}>
        {/* 1. Base Biome Canvas Fill */}
        <Rect
          name="biome-bg"
          x={0}
          y={0}
          width={width}
          height={height}
          fill={theme.baseColor}
          listening={false}
        />

        {/* 2. Procedural Tile & Biome Accents */}
        {cellAccents}

        {/* 3. Ambient Vignette / Lighting Wash */}
        {theme.ambientColor && (
          <Rect
            x={0}
            y={0}
            width={width}
            height={height}
            fill={theme.ambientColor}
            opacity={theme.ambientOpacity ?? 0.04}
            listening={false}
          />
        )}
      </Group>
    </Layer>
  );
};

export default BiomeLayer;
