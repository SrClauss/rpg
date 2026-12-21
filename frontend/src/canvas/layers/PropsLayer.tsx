/**
 * PropsLayer.tsx
 * Tactical RPG Scenery Obstacles & Props Canvas Layer with Rule Badges.
 * Location: src/canvas/layers/PropsLayer.tsx
 *
 * Renders:
 * 1. Scene obstacles: walls, trees, boulders, tables, columns, pits, bushes, wells.
 * 2. Tactical rule visual indicators:
 *    - `blocks_movement`: Solid impassable perimeter borders.
 *    - `blocks_sight`: Dark volumetric drop shadow indicating vision occlusion.
 *    - `cover`: Tactical shield badges (+2 CA half, +5 CA three-quarters, TOTAL full).
 *    - `difficult_terrain`: 45-degree diagonal amber/yellow hatched lines (10ft per tile).
 */

import React, { useMemo, useState, useEffect } from 'react';
import { Layer, Group, Rect, Circle, Line, Text, Image as KonvaImage } from 'react-konva';
import type { SceneObstacle } from '../../types';
import { useTacticalStore } from '../../store/useTacticalStore';
import { TILE_SIZE_PX } from '../utils/coordinates';
import {
  getObstacleVisualDefinition,
  TACTICAL_COVER_MAP,
  generateDifficultTerrainHatchLines,
  type PropCategory,
} from '../../components/scenery/propsCatalog';

export interface PropsLayerProps {
  obstacles?: SceneObstacle[];
  cellSize?: number;
  showTacticalBadges?: boolean;
  showDifficultTerrainHatching?: boolean;
  onObstacleClick?: (obstacle: SceneObstacle) => void;
}

export const PropsLayer: React.FC<PropsLayerProps> = ({
  obstacles = [],
  cellSize = TILE_SIZE_PX,
  showTacticalBadges = true,
  showDifficultTerrainHatching = true,
  onObstacleClick,
}) => {
  const [loadedImages, setLoadedImages] = useState<Record<string, HTMLImageElement>>({});

  useEffect(() => {
    let isMounted = true;
    obstacles.forEach((obs) => {
      const visualDef = getObstacleVisualDefinition(obs);
      const url = obs.image_url || visualDef.image_url;
      if (url && !loadedImages[obs.id]) {
        if (typeof Image !== 'undefined') {
          const img = new Image();
          img.src = url;
          img.onload = () => {
            if (isMounted) {
              setLoadedImages((prev) => ({ ...prev, [obs.id]: img }));
            }
          };
        }
      }
    });
    return () => {
      isMounted = false;
    };
  }, [obstacles]);

  const renderedProps = useMemo(() => {
    return obstacles.map((obs) => {
      const visualDef = getObstacleVisualDefinition(obs);
      const rawCover = String(obs.cover ?? visualDef.cover ?? 'none').toLowerCase();
      const normalizedCover = rawCover === 'total' ? 'full' : rawCover;
      const coverInfo =
        TACTICAL_COVER_MAP[normalizedCover as keyof typeof TACTICAL_COVER_MAP] ??
        TACTICAL_COVER_MAP.none;

      // Bounding box in canvas world pixels
      const pixelX = (obs.x / 5) * cellSize;
      const pixelY = (obs.y / 5) * cellSize;
      // Multi-tile support: radius_ft >= 10 spans 2+ cells (128px), 5ft spans 64px
      const sizePx = Math.max(cellSize, Math.round((obs.radius_ft / 5) * cellSize));
      const centerX = pixelX + sizePx / 2;
      const centerY = pixelY + sizePx / 2;
      const radiusPx = sizePx / 2 - 4;

      const isDifficultTerrain = obs.obstacle_type === 'difficult_terrain';
      const blocksMovement = obs.blocks_movement ?? visualDef.blocks_movement;
      const blocksSight = obs.blocks_sight ?? visualDef.blocks_sight;

      return (
        <Group
          key={obs.id}
          id={`obstacle_${obs.id}`}
          onClick={() => onObstacleClick?.(obs)}
          onTap={() => onObstacleClick?.(obs)}
          onMouseEnter={(e) => {
            const stage = e.target.getStage();
            if (stage) {
              stage.container().style.cursor = 'help';
              const pointer = stage.getPointerPosition();
              const containerRect = stage.container().getBoundingClientRect();
              const screenX = containerRect.left + (pointer ? pointer.x : pixelX + sizePx / 2);
              const screenY = containerRect.top + (pointer ? pointer.y : pixelY);
              useTacticalStore.getState().setHoveredObstacle({
                obstacle: obs,
                screenPos: { x: screenX, y: screenY },
              });
            }
          }}
          onMouseMove={(e) => {
            const stage = e.target.getStage();
            if (stage) {
              const pointer = stage.getPointerPosition();
              if (pointer) {
                const containerRect = stage.container().getBoundingClientRect();
                useTacticalStore.getState().setHoveredObstacle({
                  obstacle: obs,
                  screenPos: {
                    x: containerRect.left + pointer.x,
                    y: containerRect.top + pointer.y,
                  },
                });
              }
            }
          }}
          onMouseLeave={(e) => {
            const stage = e.target.getStage();
            if (stage) {
              stage.container().style.cursor = 'default';
            }
            useTacticalStore.getState().setHoveredObstacle(null);
          }}
        >
          {/* 1. DIFFICULT TERRAIN HATCHING (if applicable) */}
          {isDifficultTerrain && showDifficultTerrainHatching && (
            <Group id={`diff_terrain_${obs.id}`}>
              {/* Amber tint background */}
              <Rect
                x={pixelX}
                y={pixelY}
                width={sizePx}
                height={sizePx}
                fill="rgba(245, 158, 11, 0.16)"
                stroke="#f59e0b"
                strokeWidth={1}
                dash={[4, 4]}
                listening={false}
              />
              {/* 45-degree diagonal hatched lines */}
              {generateDifficultTerrainHatchLines(pixelX, pixelY, sizePx, sizePx, 10).map((l, i) => (
                <Line
                  key={`hatch_${obs.id}_${i}`}
                  points={l}
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  opacity={0.65}
                  listening={false}
                />
              ))}
              {/* Tactical difficult terrain cost badge */}
              <Rect
                x={pixelX + 2}
                y={pixelY + sizePx - 15}
                width={34}
                height={12}
                fill="#1e1b4b"
                cornerRadius={2}
                stroke="#f59e0b"
                strokeWidth={0.8}
                listening={false}
              />
              <Text
                x={pixelX + 3}
                y={pixelY + sizePx - 14}
                width={32}
                text="2x mov"
                fontSize={7.5}
                fontFamily="monospace"
                fontStyle="bold"
                fill="#fbbf24"
                align="center"
                listening={false}
              />
            </Group>
          )}

          {/* 2. PROCEDURAL PROP GRAPHICS OR SPRITE IMAGE */}
          {!isDifficultTerrain && (
            <Group
              id={`prop_body_${obs.id}`}
              shadowColor="#000000"
              shadowBlur={blocksSight ? 16 : 8}
              shadowOpacity={blocksSight ? 0.8 : 0.4}
              shadowOffset={blocksSight ? { x: 4, y: 6 } : { x: 2, y: 3 }}
            >
              {loadedImages[obs.id] ? (
                <KonvaImage
                  image={loadedImages[obs.id]}
                  x={pixelX}
                  y={pixelY}
                  width={sizePx}
                  height={sizePx}
                />
              ) : (
                renderPropGraphic(visualDef.category, pixelX, pixelY, sizePx, centerX, centerY, radiusPx, visualDef)
              )}
            </Group>
          )}

          {/* 3. BLOCKS MOVEMENT SOLID PERIMETER BORDER (if impassable) */}
          {blocksMovement && !isDifficultTerrain && (
            <Rect
              x={pixelX + 2}
              y={pixelY + 2}
              width={sizePx - 4}
              height={sizePx - 4}
              stroke="#ef4444"
              strokeWidth={1.5}
              cornerRadius={6}
              opacity={0.4}
              dash={[6, 3]}
              listening={false}
            />
          )}

          {/* 4. TACTICAL COVER OR HAZARD BADGE */}
          {showTacticalBadges && coverInfo.cover !== 'none' && obs.obstacle_type !== 'hazard' && (
            <Group
              id={`badge_${obs.id}`}
              x={pixelX + sizePx - 34}
              y={pixelY + 3}
              listening={false}
            >
              <Rect
                width={32}
                height={14}
                fill="#0f172a"
                cornerRadius={3}
                stroke={coverInfo.badgeColor}
                strokeWidth={1}
                shadowColor="#000000"
                shadowBlur={3}
                shadowOpacity={0.6}
              />
              <Text
                x={0}
                y={2.5}
                width={32}
                text={coverInfo.badgeText}
                fontSize={8}
                fontFamily="monospace"
                fontStyle="bold"
                fill={coverInfo.badgeColor}
                align="center"
              />
            </Group>
          )}

          {/* Accessible Name Label (Hidden from visual clutter, preserved for accessibility & tests) */}
          <Text
            id={`prop_label_${obs.id}`}
            x={pixelX}
            y={pixelY}
            width={sizePx}
            text={obs.name}
            visible={false}
            listening={false}
          />
        </Group>
      );
    });
  }, [obstacles, cellSize, showTacticalBadges, showDifficultTerrainHatching, onObstacleClick, loadedImages]);

  return (
    <Layer id="props-layer">
      <Group id="props-layer-group">{renderedProps}</Group>
    </Layer>
  );
};

/**
 * Pure Konva Vector Graphics Generator for Prop Categories
 */
function renderPropGraphic(
  category: PropCategory,
  pixelX: number,
  pixelY: number,
  sizePx: number,
  centerX: number,
  centerY: number,
  radiusPx: number,
  visualDef: any
): React.ReactNode {
  switch (category) {
    case 'tree':
      return (
        <Group>
          {/* Outer foliage canopy scallops */}
          <Circle x={centerX} y={centerY} radius={radiusPx} fill={visualDef.primaryColor} />
          <Circle x={centerX - 8} y={centerY - 6} radius={radiusPx * 0.65} fill={visualDef.secondaryColor} opacity={0.8} />
          <Circle x={centerX + 8} y={centerY + 6} radius={radiusPx * 0.55} fill={visualDef.secondaryColor} opacity={0.8} />
          <Circle x={centerX} y={centerY - 8} radius={radiusPx * 0.45} fill="#4ade80" opacity={0.4} />
          {/* Central tree trunk */}
          <Circle x={centerX} y={centerY} radius={radiusPx * 0.25} fill={visualDef.accentColor} stroke="#271102" strokeWidth={1} />
        </Group>
      );

    case 'boulder':
      return (
        <Group>
          {/* Faceted stone body */}
          <Circle
            x={centerX}
            y={centerY}
            radius={radiusPx}
            fill={visualDef.primaryColor}
            stroke="#1e293b"
            strokeWidth={1.5}
          />
          {/* Highlight light edge */}
          <Circle
            x={centerX - 5}
            y={centerY - 5}
            radius={radiusPx * 0.65}
            fill={visualDef.secondaryColor}
            opacity={0.85}
          />
          {/* Shadow crevice */}
          <Line
            points={[centerX - 4, centerY - 6, centerX + 6, centerY + 8]}
            stroke="#1e293b"
            strokeWidth={1.5}
          />
        </Group>
      );

    case 'wall':
      return (
        <Group>
          {/* Solid masonry block */}
          <Rect
            x={pixelX + 4}
            y={pixelY + 4}
            width={sizePx - 8}
            height={sizePx - 8}
            fill={visualDef.primaryColor}
            stroke="#0f172a"
            strokeWidth={1.5}
            cornerRadius={4}
          />
          {/* Beveled top cap */}
          <Rect
            x={pixelX + 8}
            y={pixelY + 8}
            width={sizePx - 16}
            height={sizePx - 16}
            fill={visualDef.secondaryColor}
            cornerRadius={2}
          />
          {/* Brick mortar lines */}
          <Line
            points={[pixelX + 8, centerY, pixelX + sizePx - 8, centerY]}
            stroke="#1e293b"
            strokeWidth={1}
          />
        </Group>
      );

    case 'table':
      return (
        <Group>
          {/* Polished wood tabletop */}
          <Rect
            x={pixelX + 6}
            y={pixelY + 8}
            width={sizePx - 12}
            height={sizePx - 16}
            fill={visualDef.primaryColor}
            stroke="#451a03"
            strokeWidth={1.5}
            cornerRadius={4}
          />
          {/* Wood grain line */}
          <Line
            points={[pixelX + 10, centerY, pixelX + sizePx - 10, centerY]}
            stroke="#78350f"
            strokeWidth={1}
            opacity={0.7}
          />
        </Group>
      );

    case 'column':
      return (
        <Group>
          {/* Outer stone pillar pedestal */}
          <Circle
            x={centerX}
            y={centerY}
            radius={radiusPx}
            fill={visualDef.primaryColor}
            stroke="#1e293b"
            strokeWidth={1.5}
          />
          {/* Concentric fluted ring */}
          <Circle
            x={centerX}
            y={centerY}
            radius={radiusPx * 0.7}
            fill={visualDef.secondaryColor}
            stroke="#334155"
            strokeWidth={1}
          />
          {/* Central runic / crystal core */}
          <Circle
            x={centerX}
            y={centerY}
            radius={radiusPx * 0.35}
            fill={visualDef.accentColor}
            shadowColor={visualDef.accentColor}
            shadowBlur={8}
            shadowOpacity={0.8}
          />
        </Group>
      );

    case 'pit':
      return (
        <Group>
          {/* Outer jagged chasm rim */}
          <Circle
            x={centerX}
            y={centerY}
            radius={radiusPx}
            fill="#050505"
            stroke="#7f1d1d"
            strokeWidth={2}
          />
          {/* Magma / hazard glow */}
          <Circle
            x={centerX}
            y={centerY}
            radius={radiusPx * 0.7}
            fill={visualDef.secondaryColor}
            opacity={0.8}
            shadowColor="#ea580c"
            shadowBlur={10}
            shadowOpacity={0.9}
          />
          <Circle
            x={centerX}
            y={centerY}
            radius={radiusPx * 0.35}
            fill={visualDef.accentColor}
          />
        </Group>
      );

    case 'well':
      return (
        <Group>
          {/* Outer stone well wall */}
          <Circle
            x={centerX}
            y={centerY}
            radius={radiusPx}
            fill={visualDef.primaryColor}
            stroke="#1e293b"
            strokeWidth={2}
          />
          {/* Deep blue water inside */}
          <Circle
            x={centerX}
            y={centerY}
            radius={radiusPx * 0.75}
            fill={visualDef.secondaryColor}
          />
          {/* Wooden crossbeam */}
          <Line
            points={[centerX - radiusPx * 0.9, centerY, centerX + radiusPx * 0.9, centerY]}
            stroke={visualDef.accentColor}
            strokeWidth={3}
          />
        </Group>
      );

    case 'bushes':
    default:
      return (
        <Group>
          <Circle x={centerX} y={centerY} radius={radiusPx} fill={visualDef.primaryColor} />
          <Circle x={centerX - 6} y={centerY - 4} radius={radiusPx * 0.6} fill={visualDef.secondaryColor} />
          <Circle x={centerX + 6} y={centerY + 4} radius={radiusPx * 0.5} fill={visualDef.secondaryColor} />
        </Group>
      );
  }
}

export default PropsLayer;
