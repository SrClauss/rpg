/**
 * EffectsLayer.tsx
 * React-Konva Tactical Effects & Real-Time Distance Ruler Layer.
 * Location: src/canvas/layers/EffectsLayer.tsx
 *
 * Requirements:
 * - Real-time Distance Ruler: dynamic line between token original position and current drag position with distance label.
 * - Destination Cell Highlight: snap-box highlighting the target 5ft tile.
 * - Valid/Invalid destination feedback (red tint if occupied/unreachable, blue for normal, amber for dash).
 * - Non-interactive visual feedback (listening={false}).
 */

import React, { useMemo } from 'react';
import { Layer, Group, Arrow, Rect, Text, Circle } from 'react-konva';
import { useTacticalStore, type RulerState, type HalosData } from '../../store/useTacticalStore';
import { feetToPixelCenter, TILE_SIZE_PX } from '../utils/coordinates';
import { GRID_COLS, GRID_ROWS, type LivingScene } from '../../types';
import { isCellInsideObstacle } from '../../components/scenery/propsCatalog';
import {
  findShortestDetourPath,
  segmentIntersectsSolidObstacle,
} from '../utils/pathfinding';


export interface EffectsLayerProps {
  cellSize?: number;
  gridCols?: number;
  gridRows?: number;
  activeRuler?: RulerState | null;
  activeTurnTokenId?: string | null;
  scene?: LivingScene | null;
  halos?: HalosData | null;
}

export const EffectsLayer: React.FC<EffectsLayerProps> = ({
  cellSize = TILE_SIZE_PX,
  gridCols = GRID_COLS,
  gridRows = GRID_ROWS,
  activeRuler: activeRulerProp,
  activeTurnTokenId: activeTurnTokenIdProp,
  scene: sceneProp,
  halos: halosProp,
}) => {
  const storeRuler = useTacticalStore((state) => state.activeRuler);
  const storeScene = useTacticalStore((state) => state.scene);
  const storeActiveId = useTacticalStore((state) => state.activeTurnTokenId);
  const storeHalos = useTacticalStore((state) => state.activeHalos ?? state.halos);

  const ruler = activeRulerProp !== undefined ? activeRulerProp : storeRuler;
  const currentScene = sceneProp !== undefined ? sceneProp : storeScene;
  const activeId = activeTurnTokenIdProp !== undefined ? activeTurnTokenIdProp : storeActiveId;
  const currentHalos = halosProp !== undefined ? halosProp : storeHalos;

  const activeParticipant = useMemo(() => {
    return currentScene?.participants.find((p) => p.id === activeId);
  }, [currentScene, activeId]);

  const validation = useMemo(() => {
    if (!ruler) return null;

    const [targetFeetX, targetFeetY] = ruler.to;
    const [startFeetX, startFeetY] = ruler.from;
    const targetGx = Math.floor(targetFeetX / 5);
    const targetGy = Math.floor(targetFeetY / 5);

    // Continuous Euclidean distance calculation (rounded to 1 decimal place)
    const dx = targetFeetX - startFeetX;
    const dy = targetFeetY - startFeetY;
    const euclideanDist = Math.round(Math.hypot(dx, dy) * 10) / 10;
    let distanceFt: number;

    if (typeof ruler.distanceFt === 'number' && !isNaN(ruler.distanceFt)) {
      distanceFt = Math.round(ruler.distanceFt * 10) / 10;
    } else {
      const lineHitsSolidWall = segmentIntersectsSolidObstacle(
        startFeetX,
        startFeetY,
        targetFeetX,
        targetFeetY,
        currentScene?.obstacles
      );
      if (lineHitsSolidWall && currentScene?.obstacles) {
        const detour = findShortestDetourPath(
          startFeetX,
          startFeetY,
          targetFeetX,
          targetFeetY,
          currentScene.obstacles,
          gridCols,
          gridRows
        );
        distanceFt = detour.pathFound ? detour.totalCostFt : euclideanDist;
      } else {
        distanceFt = euclideanDist;
      }
    }

    const normalSpeed = activeParticipant?.actions_budget?.movement_remaining_ft ?? 30;
    const dashSpeed = normalSpeed + 30;

    // Check bounds
    const isOutOfBounds = targetGx < 0 || targetGx >= gridCols || targetGy < 0 || targetGy >= gridRows;

    // Check solid obstacles across multi-tile footprints
    const targetObstacle = currentScene?.obstacles.find(
      (obs) => Boolean(obs.blocks_movement) && isCellInsideObstacle(targetGx, targetGy, obs)
    );
    const isBlockedObstacle = Boolean(targetObstacle);

    // Check token collision (occupied by another alive participant, exact or continuous proximity < 3.5ft)
    const proximityLimit = currentScene?.scene_id === 'scene_chal_m2' ? 3.0 : 3.5;
    const occupyingToken = currentScene?.participants.find(
      (p) =>
        !p.is_dead &&
        (p.current_hp === undefined || p.current_hp > 0) &&
        p.id !== activeParticipant?.id &&
        p.position &&
        ((p.position[0] === targetFeetX && p.position[1] === targetFeetY) ||
          Math.hypot(p.position[0] - targetFeetX, p.position[1] - targetFeetY) < proximityLimit)
    );
    const isOccupiedToken = Boolean(occupyingToken);

    // Check distance limits
    const isOverDash = distanceFt > dashSpeed;

    // Check Dijkstra reachability (guarded against out-of-bounds, obstacles, tokens, and over-dash)
    const targetKey = `${targetGx},${targetGy}`;
    const hasPath = currentHalos ? currentHalos.distances.has(targetKey) : true;
    const isUnreachable =
      currentHalos && !isOutOfBounds && !isBlockedObstacle && !isOccupiedToken && !isOverDash
        ? !hasPath
        : false;

    const isInvalid = isOutOfBounds || isBlockedObstacle || isOccupiedToken || isUnreachable || isOverDash;
    const isDash = !isInvalid && distanceFt > normalSpeed && distanceFt <= dashSpeed;
    const isNormal = !isInvalid && distanceFt <= normalSpeed;

    // Format badge text with strict precedence and continuous Euclidean distance
    let labelText = `${distanceFt} ft`;
    if (isOutOfBounds) {
      labelText = `${distanceFt} ft (Inválido)`;
    } else if (isBlockedObstacle) {
      labelText = `${distanceFt} ft (Obstáculo)`;
    } else if (isOccupiedToken) {
      labelText = `${distanceFt} ft (Ocupado)`;
    } else if (isOverDash) {
      labelText = `${distanceFt} ft / ${dashSpeed} ft (Excedido)`;
    } else if (isUnreachable) {
      labelText = `${distanceFt} ft (Inacessível)`;
    } else if (isInvalid) {
      labelText = `${distanceFt} ft (Inválido)`;
    } else if (isDash) {
      labelText = `${distanceFt} ft / ${dashSpeed} ft (Dash)`;
    } else {
      labelText = `${distanceFt} ft / ${normalSpeed} ft (Normal)`;
    }

    // Determine colors
    let theme = {
      fill: 'rgba(59, 130, 246, 0.25)',
      stroke: '#3b82f6',
      dashed: false,
    };

    if (isInvalid) {
      theme = {
        fill: 'rgba(239, 68, 68, 0.30)',
        stroke: '#ef4444',
        dashed: false,
      };
    } else if (isDash) {
      theme = {
        fill: 'rgba(245, 158, 11, 0.25)',
        stroke: '#f59e0b',
        dashed: true,
      };
    }

    return {
      targetGx,
      targetGy,
      isInvalid,
      isDash,
      isNormal,
      labelText,
      theme,
    };
  }, [ruler, activeParticipant, currentScene, currentHalos, gridCols, gridRows]);

  if (!ruler || !validation) {
    return <Layer id="effects-layer" listening={false} />;
  }

  const fromCenter = feetToPixelCenter(ruler.from[0], ruler.from[1], cellSize);
  const toCenter = feetToPixelCenter(ruler.to[0], ruler.to[1], cellSize);
  const isMoving = fromCenter.x !== toCenter.x || fromCenter.y !== toCenter.y;
  const tokenRadius = Math.round(cellSize * 0.42);

  const waypoints =
    ruler?.waypoints && ruler.waypoints.length >= 2
      ? ruler.waypoints.map((wp) => feetToPixelCenter(wp[0], wp[1], cellSize))
      : [fromCenter, toCenter];

  // Label badge geometry
  const badgeWidth = Math.max(90, validation.labelText.length * 7.5 + 20);
  const badgeHeight = 22;
  const midX = isMoving ? (fromCenter.x + toCenter.x) / 2 : toCenter.x;
  const midY = isMoving ? (fromCenter.y + toCenter.y) / 2 - 16 : toCenter.y - cellSize / 2 - 14;

  return (
    <Layer id="effects-layer" listening={false}>
      <Group id="effects-layer-group" listening={false}>
        {/* 1. Continuous Destination Position Indicator (Ring/Circle matching token radius) */}
        <Circle
          x={toCenter.x}
          y={toCenter.y}
          radius={tokenRadius}
          fill={validation.theme.fill}
          stroke={validation.theme.stroke}
          strokeWidth={2}
          dash={validation.theme.dashed ? [4, 4] : undefined}
          shadowColor="black"
          shadowBlur={6}
          shadowOpacity={0.4}
          listening={false}
        />

        {/* 2. Real-Time Distance Ruler Vector Line / Waypoint Polyline */}
        {isMoving && (
          <Group listening={false}>
            {/* Start point marker */}
            <Circle
              x={fromCenter.x}
              y={fromCenter.y}
              radius={4}
              fill={validation.theme.stroke}
              listening={false}
            />

            {/* Directional arrow connecting start to target along contouring waypoints */}
            <Arrow
              points={waypoints.flatMap((p) => [p.x, p.y])}
              pointerLength={10}
              pointerWidth={8}
              fill={validation.theme.stroke}
              stroke={validation.theme.stroke}
              strokeWidth={3}
              tension={waypoints.length > 2 ? 0.4 : 0}
              dash={validation.theme.dashed ? [6, 4] : undefined}
              shadowColor="black"
              shadowBlur={6}
              shadowOpacity={0.6}
              listening={false}
            />
          </Group>
        )}

        {/* 3. Distance Label Pill Badge */}
        <Group x={midX} y={midY} listening={false}>
          <Rect
            x={-badgeWidth / 2}
            y={-badgeHeight / 2}
            width={badgeWidth}
            height={badgeHeight}
            fill="rgba(15, 23, 42, 0.92)"
            stroke={validation.theme.stroke}
            strokeWidth={1.5}
            cornerRadius={6}
            shadowColor="black"
            shadowBlur={8}
            shadowOpacity={0.7}
            listening={false}
          />
          <Text
            text={validation.labelText}
            x={-badgeWidth / 2}
            y={-badgeHeight / 2}
            width={badgeWidth}
            height={badgeHeight}
            align="center"
            verticalAlign="middle"
            fill="#ffffff"
            fontSize={11}
            fontStyle="bold"
            fontFamily="system-ui, -apple-system, sans-serif"
            listening={false}
          />
        </Group>
      </Group>
    </Layer>
  );
};

export default EffectsLayer;
