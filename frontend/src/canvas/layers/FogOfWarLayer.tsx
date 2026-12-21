/**
 * FogOfWarLayer.tsx
 * Renders dynamic Fog of War and light-source cutouts (EmitLight: Light, Dancing Lights, etc.)
 * using Konva destination-out compositing.
 */
import React from 'react';
import { Layer, Rect, Circle } from 'react-konva';
import type { LightSource, TurnParticipant } from '../../types';
import { TILE_SIZE_FT } from '../../types';

export interface FogOfWarLayerProps {
  gridCols: number;
  gridRows: number;
  cellSize: number;
  lightSources: LightSource[];
  participants: TurnParticipant[];
  enabled?: boolean;
}

export const FogOfWarLayer: React.FC<FogOfWarLayerProps> = ({
  gridCols,
  gridRows,
  cellSize,
  lightSources,
  participants,
  enabled = false,
}) => {
  if (!enabled) return null;

  const mapWidth = gridCols * cellSize;
  const mapHeight = gridRows * cellSize;
  const pxPerFoot = cellSize / TILE_SIZE_FT;

  // Player tokens provide a default 15ft personal vision/torch aura when fog is active
  const playerAuras = participants
    .filter((p) => p.is_player && !p.is_dead && p.position)
    .map((p) => ({
      id: `vision_${p.id}`,
      x: p.position![0],
      y: p.position![1],
      radiusFt: 15,
    }));

  return (
    <Layer listening={false}>
      {/* Base darkness / fog of war */}
      <Rect
        x={0}
        y={0}
        width={mapWidth}
        height={mapHeight}
        fill="rgba(2, 6, 23, 0.78)"
      />

      {/* Carve out player vision auras */}
      {playerAuras.map((aura) => (
        <Circle
          key={aura.id}
          x={aura.x * pxPerFoot}
          y={aura.y * pxPerFoot}
          radius={aura.radiusFt * pxPerFoot}
          fill="#000000"
          globalCompositeOperation="destination-out"
        />
      ))}

      {/* Carve out active EmitLight spell / torch sources */}
      {lightSources.map((src) => {
        const totalRadiusFt = src.bright_ft + src.dim_ft;
        if (totalRadiusFt <= 0) return null;
        return (
          <Circle
            key={src.id}
            x={src.x * pxPerFoot}
            y={src.y * pxPerFoot}
            radius={totalRadiusFt * pxPerFoot}
            fill="#000000"
            globalCompositeOperation="destination-out"
          />
        );
      })}
    </Layer>
  );
};
