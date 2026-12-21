/**
 * TacticalToken.tsx
 * Complete Tactical RPG Canvas Token component for react-konva.
 * Location: src/canvas/tokens/TacticalToken.tsx
 *
 * Integrates:
 * 1. Processed spritesheet artwork rendering from cache with high-contrast procedural fallback.
 * 2. Active turn pulsing highlight halo using Konva.Animation (60fps without React re-renders).
 * 3. Selection ring indicator (dashed golden halo).
 * 4. TokenBadges integration (HP ring, AC shield, Level/CR badge, Name banner, orbiting condition icons).
 * 5. Drag restrictions (strictly locked in 'descriptive' mode; enabled ONLY for active turn player in 'combat' mode).
 * 6. Bounds clamping, 5ft tile snapping, moveToken dispatch with rejection rollback tween, and 200ms debounced hover card trigger.
 */

import React, { useRef, useEffect, useMemo, useCallback, useState } from 'react';
import { Group, Image as KonvaImage, Circle, Text } from 'react-konva';
import Konva from 'konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { IFrame } from 'konva/lib/types';
import type { TurnParticipant, SceneMode } from '../../types';
import { GRID_COLS, GRID_ROWS } from '../../types';
import { useTacticalStore } from '../../store/useTacticalStore';
import { TokenBadges } from './TokenBadges';
import { getTokenImageSync } from '../utils/spritesheet';
import {
  getCachedSpriteCanvas,
  getChromaKeyedSpriteCanvas,
  getSpriteCacheKey,
  parseSpritesheetAvatar,
} from '../utils/spriteLoader';
import { TILE_SIZE_PX } from '../utils/coordinates';
import {
  findShortestDetourPath,
  segmentIntersectsSolidObstacle,
} from '../utils/pathfinding';

export interface TacticalTokenProps {
  participant: TurnParticipant;
  cellSize?: number; // Canvas pixels per 5ft cell (default 64)
  isActiveTurn?: boolean; // Optional override; defaults to store's activeTurnTokenId === participant.id
  isSelected?: boolean; // Optional override; defaults to store's selectedTokenId === participant.id
  sceneMode?: SceneMode; // Optional override; defaults to store's sceneMode
  gridCols?: number; // Tactical grid columns (default 12)
  gridRows?: number; // Tactical grid rows (default 8)
  tokenImage?: HTMLCanvasElement | HTMLImageElement | null; // Direct image override
  getTokenCanvas?: (row: number, col: number) => HTMLCanvasElement | null; // Spritesheet lookup override
  compact?: boolean; // Optional explicit compact mode flag
  useLetterAvatar?: boolean; // Force single-letter vector avatar even if sprite is cached
  onSelect?: (participantId: string) => void;
  onHoverStart?: (e: KonvaEventObject<MouseEvent>, participant: TurnParticipant) => void;
  onHoverEnd?: (e: KonvaEventObject<MouseEvent>, participant: TurnParticipant) => void;
  onDragStart?: (e: KonvaEventObject<DragEvent>, participant: TurnParticipant) => void;
  onDragMove?: (e: KonvaEventObject<DragEvent>, participant: TurnParticipant) => void;
  onDragEnd?: (e: KonvaEventObject<DragEvent>, participant: TurnParticipant) => void;
}

/**
 * Extracts 1-2 character initials for token fallback avatar.
 */
export function getTokenInitials(name: string): string {
  if (!name) return '?';
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed[0].toUpperCase() : '?';
}

/**
 * Computes pixel center coordinates from feet coordinates: [x_ft, y_ft]
 */
export function feetToPixel(feetX: number, feetY: number, cellSize = TILE_SIZE_PX): { x: number; y: number } {
  const gx = feetX / 5;
  const gy = feetY / 5;
  return {
    x: gx * cellSize + cellSize / 2,
    y: gy * cellSize + cellSize / 2,
  };
}

export const TacticalToken: React.FC<TacticalTokenProps> = ({
  participant,
  cellSize = TILE_SIZE_PX,
  isActiveTurn: isActiveTurnProp,
  isSelected: isSelectedProp,
  sceneMode: sceneModeProp,
  gridCols = GRID_COLS,
  gridRows = GRID_ROWS,
  tokenImage = null,
  getTokenCanvas,
  compact,
  useLetterAvatar = false,
  onSelect,
  onHoverStart,
  onHoverEnd,
  onDragStart,
  onDragMove,
  onDragEnd,
}) => {
  // Zustand store subscriptions
  const storeSceneMode = useTacticalStore((state) => state.sceneMode);
  const storeActiveTurnId = useTacticalStore((state) => state.activeTurnTokenId);
  const storeSelectedId = useTacticalStore((state) => state.selectedTokenId);
  const playerEntities = useTacticalStore((state) => state.playerEntities);
  const hoveredToken = useTacticalStore((state) => state.hoveredToken);
  const scene = useTacticalStore((state) => state.scene);

  // Store actions
  const moveToken = useTacticalStore((state) => state.moveToken);
  const selectToken = useTacticalStore((state) => state.selectToken);
  const setHoveredToken = useTacticalStore((state) => state.setHoveredToken);
  const setRuler = useTacticalStore((state) => state.setRuler);

  // Interaction refs
  const groupRef = useRef<Konva.Group>(null);
  const activeHaloRef = useRef<Konva.Circle>(null);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDraggingRef = useRef(false);
  const wasDraggedRef = useRef(false);
  const isMarchingRef = useRef(false);
  const activeTweenRef = useRef<Konva.Tween | null>(null);
  const onSkipMarchRef = useRef<(() => void) | null>(null);
  const initialPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Combat status & Drag Restrictions (R1)
  const effectiveMode = sceneModeProp ?? storeSceneMode;
  const isCurrentTurn = isActiveTurnProp !== undefined ? isActiveTurnProp : (storeActiveTurnId === participant.id);
  const isSelected = isSelectedProp !== undefined ? isSelectedProp : (storeSelectedId === participant.id);
  const isDead = participant.is_dead || participant.current_hp <= 0;
  const isCombat = effectiveMode === 'combat';

  // Rule R1: Strictly locked in descriptive mode; draggable ONLY for active turn player who is alive in combat mode
  const isDraggable = isCombat && isCurrentTurn && !isDead;

  // Position calculation
  const posFeet = participant.position ?? [0, 0];
  const { x: pixelX, y: pixelY } = useMemo(
    () => feetToPixel(posFeet[0], posFeet[1], cellSize),
    [posFeet[0], posFeet[1], cellSize]
  );

  // Token radius (42% of cell size leaves room for badges and grid border)
  const radius = useMemo(() => Math.round(cellSize * 0.42), [cellSize]);
  const isCompact = compact !== undefined ? compact : cellSize <= 48 || radius <= 20;

  // Synchronize Konva group position whenever participant.position updates externally (unless actively dragging or marching)
  useEffect(() => {
    const node = groupRef.current;
    if (node && !isDraggingRef.current && !isMarchingRef.current) {
      node.position({ x: pixelX, y: pixelY });
      node.getLayer()?.batchDraw();
    }
  }, [pixelX, pixelY]);

  // Global keyboard listener to allow skipping trajectory animation via Space or Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isMarchingRef.current && (e.code === 'Space' || e.key === 'Escape')) {
        e.preventDefault();
        onSkipMarchRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (activeTweenRef.current) {
        try {
          activeTweenRef.current.destroy?.();
        } catch {
          // Ignore
        }
        activeTweenRef.current = null;
      }
    };
  }, []);

  // Active turn pulsing animation via Konva.Animation (60fps without React re-renders)
  useEffect(() => {
    if (!isCurrentTurn || !activeHaloRef.current) return;

    const haloNode = activeHaloRef.current;
    const layer = haloNode.getLayer();
    if (!layer) return;

    // 1.4-second sinusoidal pulse cycle
    const anim = new Konva.Animation((frame?: IFrame) => {
      if (!frame) return;
      const period = 1400; // ms
      const progress = (frame.time % period) / period;
      const sinProgress = Math.sin(progress * Math.PI * 2); // -1..1
      const normalized = (sinProgress + 1) / 2; // 0..1

      // Subtle breathing scale: 1.00 -> 1.08
      const scale = 1.0 + 0.08 * normalized;
      // Opacity oscillation: 0.50 -> 0.95
      const opacity = 0.50 + 0.45 * normalized;
      // Shadow blur oscillation: 6 -> 14
      const blur = 6 + 8 * normalized;

      haloNode.scale({ x: scale, y: scale });
      haloNode.opacity(opacity);
      haloNode.shadowBlur(blur);
    }, layer);

    anim.start();

    return () => {
      anim.stop();
      if (haloNode) {
        haloNode.scale({ x: 1, y: 1 });
        haloNode.opacity(1);
      }
    };
  }, [isCurrentTurn]);

  // Clean up hover timer and store state on unmount
  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      const currentHovered = useTacticalStore.getState().hoveredToken;
      if (currentHovered && currentHovered.token.id === participant.id) {
        useTacticalStore.getState().setHoveredToken(null);
      }
    };
  }, [participant.id]);

  // Resolve effective image URL or #rXcY spritesheet from participant or hydrated sheet
  const effectiveTokenUrl = useMemo(() => {
    if (participant.token_image) return participant.token_image;
    const sheet = playerEntities[participant.id];
    const flags = sheet?.custom_flags as Record<string, unknown> | undefined;
    const flagImg = flags?.avatar_url ?? flags?.token_image;
    return typeof flagImg === 'string' && flagImg.length > 0 ? flagImg : undefined;
  }, [participant.token_image, participant.id, playerEntities]);

  const parsedSheet = useMemo(
    () => parseSpritesheetAvatar(effectiveTokenUrl),
    [effectiveTokenUrl]
  );

  // Image loading for participant.token_image (both direct images and #rXcY spritesheets)
  const [loadedDirectImage, setLoadedDirectImage] = useState<HTMLImageElement | HTMLCanvasElement | null>(() => {
    if (parsedSheet) {
      return getCachedSpriteCanvas(getSpriteCacheKey(parsedSheet.url, parsedSheet.row, parsedSheet.col)) ?? null;
    }
    return null;
  });

  useEffect(() => {
    if (!effectiveTokenUrl) {
      setLoadedDirectImage(null);
      return;
    }
    if (parsedSheet) {
      const key = getSpriteCacheKey(parsedSheet.url, parsedSheet.row, parsedSheet.col);
      const cached = getCachedSpriteCanvas(key);
      if (cached) {
        setLoadedDirectImage(cached);
        return;
      }
      let cancelled = false;
      getChromaKeyedSpriteCanvas(parsedSheet.url, parsedSheet.row, parsedSheet.col)
        .then((canvas) => {
          if (!cancelled) {
            setLoadedDirectImage(canvas);
            groupRef.current?.getLayer()?.batchDraw();
          }
        })
        .catch(() => {
          if (!cancelled) setLoadedDirectImage(null);
        });
      return () => {
        cancelled = true;
      };
    }

    let cancelled = false;
    const img = new Image();
    img.src = effectiveTokenUrl;
    img.onload = () => {
      if (!cancelled) {
        setLoadedDirectImage(img);
        groupRef.current?.getLayer()?.batchDraw();
      }
    };
    return () => {
      cancelled = true;
    };
  }, [effectiveTokenUrl, parsedSheet]);

  // Spritesheet canvas lookup or direct token_image
  const spriteImage = useMemo(() => {
    if (tokenImage) return tokenImage;
    if (loadedDirectImage) return loadedDirectImage;
    if (participant.sprite_coords) {
      if (getTokenCanvas) {
        return getTokenCanvas(participant.sprite_coords.row, participant.sprite_coords.col);
      }
      return getTokenImageSync(participant.sprite_coords.row, participant.sprite_coords.col);
    }
    return null;
  }, [tokenImage, loadedDirectImage, participant.sprite_coords, getTokenCanvas]);

  // Drag bounding box constraint: keep token center inside canvas grid
  const dragBoundFunc = useCallback(
    (pos: { x: number; y: number }) => {
      const stage = groupRef.current?.getStage();
      if (!stage) {
        const minX = cellSize / 2;
        const maxX = gridCols * cellSize - cellSize / 2;
        const minY = cellSize / 2;
        const maxY = gridRows * cellSize - cellSize / 2;
        return {
          x: Math.max(minX, Math.min(maxX, pos.x)),
          y: Math.max(minY, Math.min(maxY, pos.y)),
        };
      }

      const scale = stage.scaleX() || 1;
      const stageX = stage.x();
      const stageY = stage.y();

      const minX = stageX + (cellSize / 2) * scale;
      const maxX = stageX + (gridCols * cellSize - cellSize / 2) * scale;
      const minY = stageY + (cellSize / 2) * scale;
      const maxY = stageY + (gridRows * cellSize - cellSize / 2) * scale;

      return {
        x: Math.max(minX, Math.min(maxX, pos.x)),
        y: Math.max(minY, Math.min(maxY, pos.y)),
      };
    },
    [cellSize, gridCols, gridRows]
  );

  // -------------------------------------------------------------
  // Mouse & Hover Event Handlers (200ms Debounce)
  // -------------------------------------------------------------
  const handleMouseEnter = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      if (isDraggingRef.current) return;

      const container = e.target.getStage()?.container();
      if (container) {
        container.style.cursor = isDraggable ? 'grab' : 'pointer';
      }

      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }

      // 200ms debounce hover timer for floating DOM card
      hoverTimerRef.current = setTimeout(() => {
        const group = groupRef.current;
        if (!group) return;

        const stage = group.getStage();
        let screenPos = { x: 0, y: 0 };
        if (stage) {
          const containerRect = stage.container().getBoundingClientRect();
          const absPos = group.getAbsolutePosition();
          screenPos = {
            x: containerRect.left + absPos.x,
            y: containerRect.top + absPos.y,
          };
        }

        setHoveredToken({
          token: participant,
          screenPos,
        });
      }, 200);

      onHoverStart?.(e, participant);
    },
    [isDraggable, onHoverStart, participant, playerEntities, setHoveredToken]
  );

  const handleMouseLeave = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }

      if (!isDraggingRef.current) {
        const container = e.target.getStage()?.container();
        if (container) {
          container.style.cursor = 'default';
        }
      }

      // Dismiss with a short grace period (300ms) to allow moving mouse into the hover card to scroll
      setTimeout(() => {
        const state = useTacticalStore.getState();
        if (state.isHoverCardInteracting) {
          return;
        }
        if (state.hoveredToken && state.hoveredToken.token.id === participant.id) {
          state.setHoveredToken(null);
        }
      }, 300);

      onHoverEnd?.(e, participant);
    },
    [onHoverEnd, participant]
  );

  // -------------------------------------------------------------
  // Drag Lifecycle Event Handlers
  // -------------------------------------------------------------
  const handleDragStart = useCallback(
    (e: KonvaEventObject<DragEvent>) => {
      isDraggingRef.current = true;
      wasDraggedRef.current = true;

      // 1. Cancel hover debounce timer & dismiss any open hover card
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      if (hoveredToken && hoveredToken.token.id === participant.id) {
        setHoveredToken(null);
      }

      // 2. Set cursor to grabbing
      const container = e.target.getStage()?.container();
      if (container) {
        container.style.cursor = 'grabbing';
      }

      // 3. Elevate z-index above all other tokens during dragging
      e.target.moveToTop();

      // 4. Record starting feet coordinates and world pixel position
      const startFeetX = participant.position?.[0] ?? 0;
      const startFeetY = participant.position?.[1] ?? 0;
      const orig = feetToPixel(startFeetX, startFeetY, cellSize);
      initialPosRef.current = orig;

      // 5. Initialize active ruler in store
      setRuler({
        from: [startFeetX, startFeetY],
        to: [startFeetX, startFeetY],
        distanceFt: 0,
      });

      onDragStart?.(e, participant);
    },
    [cellSize, hoveredToken, onDragStart, participant, setHoveredToken, setRuler]
  );

  const handleDragMove = useCallback(
    (e: KonvaEventObject<DragEvent>) => {
      const node = e.target;
      const startFeetX = participant.position?.[0] ?? 0;
      const startFeetY = participant.position?.[1] ?? 0;

      // Node position is centered at (pixelX, pixelY)
      const currentCenterX = node.x();
      const currentCenterY = node.y();

      // Free movement (Gridless): translate to continuous feet coordinates (0.1ft precision) without integer grid snapping
      const rawFeetX = ((currentCenterX - cellSize / 2) / cellSize) * 5;
      const rawFeetY = ((currentCenterY - cellSize / 2) / cellSize) * 5;
      const maxFeetX = (gridCols - 1) * 5;
      const maxFeetY = (gridRows - 1) * 5;
      const currentFeetX = Math.round(Math.max(0, Math.min(maxFeetX, rawFeetX)) * 10) / 10;
      const currentFeetY = Math.round(Math.max(0, Math.min(maxFeetY, rawFeetY)) * 10) / 10;

      // Continuous Euclidean distance calculation
      const dx = currentFeetX - startFeetX;
      const dy = currentFeetY - startFeetY;
      const directDist = Math.round(Math.hypot(dx, dy) * 10) / 10;

      // Obstacle detour pathfinding during drag
      const lineBlocked = segmentIntersectsSolidObstacle(
        startFeetX,
        startFeetY,
        currentFeetX,
        currentFeetY,
        scene?.obstacles
      );

      if (lineBlocked && scene?.obstacles) {
        const detour = findShortestDetourPath(
          startFeetX,
          startFeetY,
          currentFeetX,
          currentFeetY,
          scene.obstacles,
          gridCols,
          gridRows
        );
        setRuler({
          from: [startFeetX, startFeetY],
          to: [currentFeetX, currentFeetY],
          distanceFt: detour.pathFound ? detour.totalCostFt : directDist,
          waypoints: detour.pathFound ? detour.waypoints : undefined,
        });
      } else {
        setRuler({
          from: [startFeetX, startFeetY],
          to: [currentFeetX, currentFeetY],
          distanceFt: directDist,
        });
      }

      onDragMove?.(e, participant);
    },
    [cellSize, gridCols, gridRows, onDragMove, participant, scene, setRuler]
  );

  const handleDragEnd = useCallback(
    async (e: KonvaEventObject<DragEvent>) => {
      isDraggingRef.current = false;
      setTimeout(() => {
        wasDraggedRef.current = false;
      }, 100);

      // Clear active ruler
      setRuler(null);

      // Reset cursor
      const container = e.target.getStage()?.container();
      if (container) {
        container.style.cursor = isDraggable ? 'grab' : 'pointer';
      }

      const startFeetX = participant.position?.[0] ?? 0;
      const startFeetY = participant.position?.[1] ?? 0;
      const origPixel = initialPosRef.current;

      const node = e.target;
      const currentCenterX = node.x();
      const currentCenterY = node.y();

      // Free movement (Gridless): use exact continuous feet coordinates where the player dropped the token
      const rawFeetX = ((currentCenterX - cellSize / 2) / cellSize) * 5;
      const rawFeetY = ((currentCenterY - cellSize / 2) / cellSize) * 5;
      const maxFeetX = (gridCols - 1) * 5;
      const maxFeetY = (gridRows - 1) * 5;
      const targetFeetX = Math.round(Math.max(0, Math.min(maxFeetX, rawFeetX)) * 10) / 10;
      const targetFeetY = Math.round(Math.max(0, Math.min(maxFeetY, rawFeetY)) * 10) / 10;

      const continuousPixel = feetToPixel(targetFeetX, targetFeetY, cellSize);

      // If released on original position, reset visually back immediately without network dispatch
      if (targetFeetX === startFeetX && targetFeetY === startFeetY) {
        node.position(origPixel);
        node.getLayer()?.batchDraw();
        onDragEnd?.(e, participant);
        return;
      }

      // Check if path contours around obstacles (waypoints)
      let waypoints: [number, number][] = [[startFeetX, startFeetY], [targetFeetX, targetFeetY]];
      const lineBlocked = segmentIntersectsSolidObstacle(
        startFeetX,
        startFeetY,
        targetFeetX,
        targetFeetY,
        scene?.obstacles
      );
      if (lineBlocked && scene?.obstacles) {
        const detour = findShortestDetourPath(
          startFeetX,
          startFeetY,
          targetFeetX,
          targetFeetY,
          scene.obstacles,
          gridCols,
          gridRows
        );
        if (detour.pathFound && detour.waypoints.length >= 2) {
          waypoints = detour.curveWaypoints && detour.curveWaypoints.length >= 2 ? detour.curveWaypoints : detour.waypoints;
        }
      }

      // Dispatch moveToken action to store with continuous coordinates and trajectory
      const moveRes = await moveToken(participant.id, targetFeetX, targetFeetY, waypoints);

      // If move rejected, smoothly animate back to origin
      if (!moveRes.success) {
        if (typeof (node as any).to === 'function') {
          (node as any).to({
            x: origPixel.x,
            y: origPixel.y,
            duration: 0.25,
            easing: Konva.Easings ? Konva.Easings.EaseOut : undefined,
            onFinish: () => {
              node.position(origPixel);
              node.getLayer()?.batchDraw();
            },
          });
        } else {
          node.position(origPixel);
          node.getLayer()?.batchDraw();
        }
        onDragEnd?.(e, participant);
        return;
      }

      // If motion was interrupted midway by a hazard or trap:
      let effectiveDestinationPixel = continuousPixel;
      if (moveRes.trigger_interrupted) {
        const [intX, intY] = moveRes.trigger_interrupted.interrupted_at;
        effectiveDestinationPixel = feetToPixel(intX, intY, cellSize);

        // Truncate waypoints up to the interrupted coordinate
        const truncatedWps: [number, number][] = [];
        for (const wp of waypoints) {
          truncatedWps.push(wp);
          if (Math.hypot(wp[0] - intX, wp[1] - intY) < 1.0) {
            break;
          }
        }
        if (truncatedWps.length === 0 || Math.hypot(truncatedWps[truncatedWps.length - 1][0] - intX, truncatedWps[truncatedWps.length - 1][1] - intY) >= 1.0) {
          truncatedWps.push([intX, intY]);
        }
        waypoints = truncatedWps;
      }

      // Movement accepted: animate smooth step-by-step march across waypoints with skip support
      const pixelWaypoints = waypoints.map(([fx, fy]) => feetToPixel(fx, fy, cellSize));

      // Reset node to starting point before starting step-by-step march
      node.position(origPixel);
      node.getLayer()?.batchDraw();

      isMarchingRef.current = true;

      // Function to immediately skip animation and jump straight to destination
      const finishMarchImmediately = () => {
        if (!isMarchingRef.current) return;
        isMarchingRef.current = false;
        onSkipMarchRef.current = null;
        if (activeTweenRef.current) {
          try {
            activeTweenRef.current.destroy?.();
          } catch {
            // Ignore
          }
          activeTweenRef.current = null;
        }
        node.position(effectiveDestinationPixel);
        node.getLayer()?.batchDraw();
      };

      onSkipMarchRef.current = finishMarchImmediately;

      let currentStep = 1;
      const animateNextStep = () => {
        if (!isMarchingRef.current) return;
        if (currentStep >= pixelWaypoints.length) {
          isMarchingRef.current = false;
          onSkipMarchRef.current = null;
          activeTweenRef.current = null;
          node.position(effectiveDestinationPixel);
          node.getLayer()?.batchDraw();
          return;
        }

        const targetP = pixelWaypoints[currentStep];
        const prevP = pixelWaypoints[currentStep - 1];
        const segDistPx = Math.hypot(targetP.x - prevP.x, targetP.y - prevP.y);
        // March speed: ~180px/s, clamped between 0.12s and 0.45s per segment
        const segDuration = Math.max(0.12, Math.min(0.45, segDistPx / 180));

        if (Konva.Tween) {
          const tween = new Konva.Tween({
            node,
            duration: segDuration,
            easing: Konva.Easings ? Konva.Easings.Linear : undefined,
            x: targetP.x,
            y: targetP.y,
            onFinish: () => {
              currentStep++;
              animateNextStep();
            },
          });
          activeTweenRef.current = tween;
          tween.play();
        } else {
          node.position(targetP);
          node.getLayer()?.batchDraw();
          currentStep++;
          animateNextStep();
        }
      };

      animateNextStep();

      onDragEnd?.(e, participant);
    },
    [cellSize, gridCols, gridRows, isDraggable, moveToken, onDragEnd, participant, scene?.obstacles, setRuler]
  );

  const handleClick = useCallback(() => {
    // If clicked while marching, immediately skip the march animation and land at destination
    if (isMarchingRef.current && onSkipMarchRef.current) {
      onSkipMarchRef.current();
      return;
    }
    if (wasDraggedRef.current) return;
    selectToken(participant.id);
    onSelect?.(participant.id);
  }, [onSelect, participant.id, selectToken]);

  // Faction styling
  const isHostile = participant.is_hostile;
  const isPlayer = participant.is_player;
  const metallicRimColor = isHostile ? '#dc2626' : isPlayer ? '#d97706' : '#06b6d4';
  const fallbackBgColor = isHostile ? '#450a0a' : isPlayer ? '#0f2942' : '#164e63';
  const fallbackTextColor = isHostile ? '#fca5a5' : isPlayer ? '#93c5fd' : '#67e8f9';

  // Active turn halo color
  const haloStrokeColor = isHostile ? '#f59e0b' : '#38bdf8';
  const haloShadowColor = isHostile ? '#d97706' : '#0284c7';

  return (
    <Group
      ref={groupRef}
      x={pixelX}
      y={pixelY}
      draggable={isDraggable}
      dragBoundFunc={dragBoundFunc}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
      onTap={handleClick}
    >
      {/* 1. Active Turn Pulsing Highlight Halo */}
      {isCurrentTurn && (
        <Circle
          ref={activeHaloRef}
          radius={radius + (isCompact ? 2.5 : 6.5)}
          stroke={haloStrokeColor}
          strokeWidth={isCompact ? 1.5 : 3}
          shadowColor={haloShadowColor}
          shadowBlur={isCompact ? 4 : 10}
          shadowOpacity={0.85}
          listening={false}
        />
      )}

      {/* 2. Selection Ring Indicator (dashed amber) */}
      {isSelected && !isCurrentTurn && (
        <Circle
          radius={radius + (isCompact ? 2.5 : 6.5)}
          stroke="#fde047"
          strokeWidth={isCompact ? 1.5 : 2}
          dash={isCompact ? [3, 2] : [4, 3]}
          opacity={0.95}
          listening={false}
        />
      )}

      {/* 3. Token Artwork or High-Quality Fallback */}
      {spriteImage && !useLetterAvatar ? (
        <KonvaImage
          image={spriteImage}
          width={radius * 2}
          height={radius * 2}
          offsetX={radius}
          offsetY={radius}
        />
      ) : (
        <Group>
          {/* Fallback circle background */}
          <Circle
            radius={radius}
            fill={fallbackBgColor}
            stroke={metallicRimColor}
            strokeWidth={isCompact ? 1.5 : 2}
          />
          {/* Character Initials */}
          <Text
            text={getTokenInitials(participant.name)}
            fontSize={isCompact ? Math.round(radius * 0.85) : radius * 0.72}
            fontStyle="bold"
            fill={fallbackTextColor}
            align="center"
            verticalAlign="middle"
            width={radius * 2}
            height={radius * 2}
            offsetX={radius}
            offsetY={radius}
          />
        </Group>
      )}

      {/* 4. Outer Metallic Bezel / Rim */}
      <Circle
        radius={radius}
        stroke={metallicRimColor}
        strokeWidth={isCompact ? 1.5 : 2}
        listening={false}
      />

      {/* 5. Direct Visual Badges (HP, AC, CR, Name, Orbiting Conditions) */}
      <TokenBadges
        participant={participant}
        radius={radius}
        compact={isCompact}
      />
    </Group>
  );
};

export default TacticalToken;
