/**
 * TacticalScene.tsx
 * High-Performance Multi-Layer Tactical RPG Scene & Combat Engine.
 * Location: src/canvas/TacticalScene.tsx
 *
 * Implements:
 * 1. Responsive canvas container with ResizeObserver.
 * 2. Strict 6-layer Konva hierarchy:
 *    - Layer 1: BiomeLayer (listening={false})
 *    - Layer 2: GridLayer (cell click handling & background pan target)
 *    - Layer 3: PropsLayer (scenery obstacles & tactical indicators)
 *    - Layer 4: HalosLayer (listening={false}, combat halos)
 *    - Layer 5: TokensLayer (interactive tokens with mode locks)
 *    - Layer 6: EffectsLayer (listening={false}, distance ruler & highlights)
 * 3. Viewport Navigation:
 *    - Cursor-centered zooming clamped between 0.5x and 2.5x.
 *    - Middle-click panning (anywhere) & background left-click panning.
 *    - Animated framing via Konva.Tween for resetView and centerOnActiveToken.
 * 4. Floating ViewportControls HUD overlay.
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Stage } from 'react-konva';
import Konva from 'konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { useTacticalStore } from '../store/useTacticalStore';
import { GRID_COLS, GRID_ROWS } from '../types';
import { TILE_SIZE_PX, feetToPixelCenter } from './utils/coordinates';
import { BiomeLayer } from './layers/BiomeLayer';
import {
  SceneBlueprintLayer,
  hitTestBlueprint,
  type BlueprintHoverInfo,
} from './layers/SceneBlueprintLayer';
import { GridLayer } from './layers/GridLayer';
import { PropsLayer } from './layers/PropsLayer';
import { HalosLayer } from './layers/HalosLayer';
import { TokensLayer } from './layers/TokensLayer';
import { EffectsLayer } from './layers/EffectsLayer';
import { FogOfWarLayer } from './layers/FogOfWarLayer';
import { ViewportControls } from './controls/ViewportControls';

export interface TacticalSceneProps {
  /** Explicit width in pixels. If omitted, container resizes responsively */
  width?: number;
  /** Explicit height in pixels. If omitted, container resizes responsively */
  height?: number;
  /** Tile dimension per 5ft cell. Defaults to 64px */
  cellSize?: number;
  /** Tactical grid columns count. Defaults to 12 */
  gridCols?: number;
  /** Tactical grid rows count. Defaults to 8 */
  gridRows?: number;
  /** Additional container CSS classes */
  className?: string;
  /** Whether to show the floating viewport controls HUD. Defaults to true */
  showNavigationControls?: boolean;
  /** Forwarded Stage ref for external canvas inspection */
  stageRef?: React.RefObject<Konva.Stage>;
  /** Callback fired when an empty grid cell is clicked */
  onCellClick?: (gx: number, gy: number, e: KonvaEventObject<MouseEvent>) => void;
  /** Whether to render the Fog of War / Light Source layer. Defaults to false */
  fogEnabled?: boolean;
}

export const MIN_SCALE = 0.5;
export const MAX_SCALE = 2.5;
export const SCALE_STEP = 1.08;

export const TacticalScene: React.FC<TacticalSceneProps> = ({
  width: explicitWidth,
  height: explicitHeight,
  cellSize = TILE_SIZE_PX,
  gridCols = GRID_COLS,
  gridRows = GRID_ROWS,
  className = '',
  showNavigationControls = true,
  stageRef: externalStageRef,
  onCellClick: onCellClickProp,
  fogEnabled = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const internalStageRef = useRef<Konva.Stage | null>(null);
  const activeTweenRef = useRef<Konva.Tween | null>(null);

  // Cancel any currently running viewport animation tween
  const cancelActiveTween = useCallback(() => {
    if (activeTweenRef.current) {
      try {
        activeTweenRef.current.destroy?.();
      } catch {
        // Safe guard against detached nodes or test mocks
      }
      activeTweenRef.current = null;
    }
  }, []);

  // Ensure active tween is destroyed on component unmount
  useEffect(() => {
    return () => {
      cancelActiveTween();
    };
  }, [cancelActiveTween]);


  // Responsive dimensions (explicit props or measured container via ResizeObserver)
  const [hasMeasuredContainer, setHasMeasuredContainer] = useState(
    Boolean(explicitWidth && explicitHeight)
  );
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: explicitWidth ?? 800,
    height: explicitHeight ?? 600,
  });
  const [hoveredFeature, setHoveredFeature] = useState<BlueprintHoverInfo | null>(null);
  const [activeBuilding, setActiveBuilding] = useState<{
    id: string;
    name: string;
    width: number;
    height: number;
    floor_texture?: string;
    roof_texture?: string;
  } | null>(null);
  const [activeFloor, setActiveFloor] = useState<number>(0);

  // Tactical store state & actions
  const scene = useTacticalStore((state) => state.scene);
  const sceneMode = useTacticalStore((state) => state.sceneMode);
  const activeTurnTokenId = useTacticalStore((state) => state.activeTurnTokenId);
  const stageTransform = useTacticalStore((state) => state.stageTransform);
  const setStageTransform = useTacticalStore((state) => state.setStageTransform);
  const moveToken = useTacticalStore((state) => state.moveToken);
  const addLog = useTacticalStore((state) => state.addLog);

  const effectiveGridCols = scene?.grid_cols ?? gridCols;
  const effectiveGridRows = scene?.grid_rows ?? gridRows;
  const effectiveCellSize = scene?.cell_size ?? cellSize;

  const worldWidth = effectiveGridCols * effectiveCellSize;
  const worldHeight = effectiveGridRows * effectiveCellSize;

  const effectiveBiome = (() => {
    if (scene?.biome) return scene.biome;
    const ctx = `${scene?.location ?? ''} ${scene?.title ?? ''}`.toLowerCase();
    if (ctx.includes('salão') || ctx.includes('salao') || ctx.includes('baile') || ctx.includes('taverna') || ctx.includes('palácio') || ctx.includes('palacio') || ctx.includes('corte')) {
      return 'tavern' as const;
    }
    if (ctx.includes('floresta') || ctx.includes('bosque') || ctx.includes('mata')) return 'forest' as const;
    if (ctx.includes('vila') || ctx.includes('aldeia')) return 'village' as const;
    if (ctx.includes('pântano') || ctx.includes('pantano')) return 'swamp' as const;
    if (ctx.includes('neve') || ctx.includes('gelo')) return 'snow' as const;
    if (ctx.includes('estrada') || ctx.includes('trilha')) return 'road' as const;
    return 'dungeon' as const;
  })();

  // Track responsive container resizing via ResizeObserver
  useEffect(() => {
    if (explicitWidth && explicitHeight) {
      setHasMeasuredContainer(true);
      setDimensions({ width: explicitWidth, height: explicitHeight });
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const measure = (w: number, h: number) => {
      if (w > 0 && h > 0) {
        setHasMeasuredContainer(true);
        setDimensions({
          width: explicitWidth ?? Math.round(w),
          height: explicitHeight ?? Math.round(h),
        });
      }
    };

    const rect = container.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      measure(rect.width, rect.height);
    }

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        measure(entry.contentRect.width, entry.contentRect.height);
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, [explicitWidth, explicitHeight]);

  // Keep internalStageRef in sync with externalStageRef if provided
  const setStageInstance = useCallback(
    (stage: Konva.Stage | null) => {
      internalStageRef.current = stage;
      if (externalStageRef && 'current' in externalStageRef) {
        (externalStageRef as React.MutableRefObject<Konva.Stage | null>).current = stage;
      }
    },
    [externalStageRef]
  );

  // Sync store stageTransform when stage node changes
  useEffect(() => {
    const stage = internalStageRef.current;
    if (!stage) return;
    stage.position({ x: stageTransform.x, y: stageTransform.y });
    stage.scale({ x: stageTransform.scale, y: stageTransform.scale });
    stage.batchDraw();
  }, [stageTransform]);

  // Helper to symmetrically fit and center the entire tactical grid in the live container
  const calculateOptimalFit = useCallback(() => {
    const padX = dimensions.width < 640 ? 0.94 : 0.90;
    const padY = dimensions.width < 640 ? 0.84 : 0.86;
    const scaleX = (dimensions.width * padX) / Math.max(100, worldWidth);
    const scaleY = (dimensions.height * padY) / Math.max(100, worldHeight);
    const fitScale = Math.round(Math.min(1.35, Math.max(MIN_SCALE, Math.min(scaleX, scaleY))) * 100) / 100;

    const targetX = Math.round((dimensions.width - worldWidth * fitScale) / 2);
    const targetY = Math.round((dimensions.height - worldHeight * fitScale) / 2);
    return { x: targetX, y: targetY, scale: fitScale };
  }, [dimensions.width, dimensions.height, worldWidth, worldHeight]);

  // Auto-Center & Auto-Fit when scene changes or container resizes (unless user manually interacted)
  const prevSceneIdRef = useRef<string | null>(null);
  const initialFitDoneRef = useRef(false);
  const userInteractedRef = useRef(false);
  const initialTransformRef = useRef<{ x: number; y: number; scale: number } | null>(null);
  const lastFittedDimsRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  useEffect(() => {
    if (!scene || !hasMeasuredContainer) return;
    const isNewScene = prevSceneIdRef.current !== scene.scene_id;
    const dimsChanged =
      !userInteractedRef.current &&
      (Math.abs(lastFittedDimsRef.current.width - dimensions.width) > 24 ||
        Math.abs(lastFittedDimsRef.current.height - dimensions.height) > 24);

    if (isNewScene) {
      userInteractedRef.current = false;
    }

    if (isNewScene || !initialFitDoneRef.current || dimsChanged) {
      prevSceneIdRef.current = scene.scene_id;
      initialFitDoneRef.current = true;
      lastFittedDimsRef.current = { width: dimensions.width, height: dimensions.height };
      const optimal = calculateOptimalFit();
      initialTransformRef.current = optimal;
      setStageTransform(optimal);
    }
  }, [scene?.scene_id, hasMeasuredContainer, dimensions.width, dimensions.height, calculateOptimalFit, setStageTransform]);

  // Viewport Panning Ref State
  const isPanningRef = useRef(false);
  const didPanRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const stageStartPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Mouse Down: Panning initialization
  const handleMouseDown = useCallback((e: KonvaEventObject<MouseEvent>) => {
    const stage = e.target.getStage();
    if (!stage) return;

    const isMiddleClick = e.evt.button === 1;
    const isLeftClick = e.evt.button === 0;
    const isSpacePressed = e.evt.getModifierState?.('Space') || false;

    // Background detection: clicked directly on Stage or on background/grid-cell rects
    const targetName = e.target.name();
    const isBackground =
      e.target === stage ||
      targetName === 'biome-bg' ||
      targetName === 'grid-cell' ||
      targetName === 'grid-bg';

    if (isMiddleClick || (isLeftClick && (isBackground || isSpacePressed))) {
      cancelActiveTween();
      useTacticalStore.getState().setHoveredToken(null);
      e.evt.preventDefault();
      isPanningRef.current = true;
      didPanRef.current = false;
      panStartRef.current = { x: e.evt.clientX, y: e.evt.clientY };
      stageStartPosRef.current = { x: stage.x(), y: stage.y() };
      stage.container().style.cursor = 'grabbing';
    }
  }, [cancelActiveTween]);


  // Mouse Move: Viewport Panning update & Live Tactical Cell Inspector
  const handleMouseMove = useCallback((e: KonvaEventObject<MouseEvent>) => {
    const stage = e.target.getStage();
    if (!stage) return;

    if (isPanningRef.current) {
      const dx = e.evt.clientX - panStartRef.current.x;
      const dy = e.evt.clientY - panStartRef.current.y;

      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        didPanRef.current = true;
        userInteractedRef.current = true;
      }

      const newX = Math.round(stageStartPosRef.current.x + dx);
      const newY = Math.round(stageStartPosRef.current.y + dy);

      stage.position({ x: newX, y: newY });
      stage.batchDraw();
      return;
    }

    // When not panning, update the Live Tactical Cell Inspector
    const pointer = stage.getPointerPosition();
    if (pointer) {
      const worldX = (pointer.x - stage.x()) / stage.scaleX();
      const worldY = (pointer.y - stage.y()) / stage.scaleY();
      const gx = Math.floor(worldX / effectiveCellSize);
      const gy = Math.floor(worldY / effectiveCellSize);

      if (gx >= 0 && gx < effectiveGridCols && gy >= 0 && gy < effectiveGridRows) {
        const colLetter = String.fromCharCode(65 + (gx % 26)) + (gx >= 26 ? Math.floor(gx / 26) : '');
        const rowNumber = gy + 1;
        const cellNotation = `${colLetter}${rowNumber}`;
        const feetX = Math.max(0, Math.round(((worldX) / effectiveCellSize) * 5 * 10) / 10);
        const feetY = Math.max(0, Math.round(((worldY) / effectiveCellSize) * 5 * 10) / 10);

        if (scene?.map_blueprint) {
          setHoveredFeature(hitTestBlueprint(scene.map_blueprint, feetX, feetY));
        } else {
          setHoveredFeature(null);
        }

        // Check if there is an obstacle covering this area
        const obstacle = scene?.obstacles.find((obs) => {
          const obsPixelX = (obs.x / 5) * effectiveCellSize;
          const obsPixelY = (obs.y / 5) * effectiveCellSize;
          const obsSize = Math.max(effectiveCellSize, (obs.radius_ft / 5) * effectiveCellSize);
          return (
            worldX >= obsPixelX &&
            worldX <= obsPixelX + obsSize &&
            worldY >= obsPixelY &&
            worldY <= obsPixelY + obsSize
          );
        });

        // Check if there is a token in this cell
        const participant = scene?.participants.find((p) => {
          const px = p.position ? p.position[0] : 0;
          const py = p.position ? p.position[1] : 0;
          return Math.floor(px / 5) === gx && Math.floor(py / 5) === gy;
        });

        const isDifficultTerrain = obstacle?.obstacle_type === 'difficult_terrain';
        const coverText = obstacle?.cover === 'three_quarters'
          ? '+5 CA'
          : obstacle?.cover === 'half'
          ? '+2 CA'
          : obstacle?.cover === 'full'
          ? 'TOTAL'
          : 'Nenhuma';

        useTacticalStore.getState().setHoveredCell({
          col: gx,
          row: gy,
          colLabel: colLetter,
          cellNotation,
          feetX,
          feetY,
          obstacle,
          participant,
          token: participant,
          isDifficultTerrain,
          coverText,
        });
      } else {
        useTacticalStore.getState().setHoveredCell(null);
        setHoveredFeature(null);
      }
    }
  }, [effectiveCellSize, effectiveGridCols, effectiveGridRows, scene?.obstacles, scene?.participants]);

  // Mouse Up: Viewport Panning termination
  const handleMouseUp = useCallback(() => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      const stage = internalStageRef.current;
      if (stage) {
        stage.container().style.cursor = 'default';
        setStageTransform({
          x: stage.x(),
          y: stage.y(),
          scale: stage.scaleX(),
        });
      }
    }
  }, [setStageTransform]);

  // Window-level mouseup listener to catch drag releases outside the stage
  useEffect(() => {
    const onWindowMouseUp = () => {
      if (isPanningRef.current) {
        handleMouseUp();
      }
    };
    window.addEventListener('mouseup', onWindowMouseUp);
    return () => window.removeEventListener('mouseup', onWindowMouseUp);
  }, [handleMouseUp]);

  // Mouse Wheel: Cursor-Centered Zooming (clamped between MIN_SCALE and MAX_SCALE)
  const handleWheel = useCallback(
    (e: KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();

      // Guard against zero delta (horizontal trackpad scroll) or NaN
      if (!e.evt.deltaY || isNaN(e.evt.deltaY)) return;

      // Abort active tween on manual zoom
      cancelActiveTween();
      userInteractedRef.current = true;
      useTacticalStore.getState().setHoveredToken(null);

      const stage = e.target.getStage();
      if (!stage) return;

      const oldScale = stage.scaleX();
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const mousePointTo = {
        x: (pointer.x - stage.x()) / oldScale,
        y: (pointer.y - stage.y()) / oldScale,
      };

      const direction = e.evt.deltaY < 0 ? 1 : -1;
      const newScale = direction > 0 ? oldScale * SCALE_STEP : oldScale / SCALE_STEP;
      const clampedScale = Math.min(Math.max(newScale, MIN_SCALE), MAX_SCALE);

      if (clampedScale === oldScale) return;

      const newPos = {
        x: Math.round(pointer.x - mousePointTo.x * clampedScale),
        y: Math.round(pointer.y - mousePointTo.y * clampedScale),
      };

      stage.scale({ x: clampedScale, y: clampedScale });
      stage.position(newPos);
      stage.batchDraw();

      setStageTransform({
        x: newPos.x,
        y: newPos.y,
        scale: clampedScale,
      });
    },
    [cancelActiveTween, setStageTransform]
  );

  // Zoom In / Out Helpers
  const zoomIn = useCallback(() => {
    cancelActiveTween();
    userInteractedRef.current = true;
    const stage = internalStageRef.current;
    if (!stage) return;
    const oldScale = stage.scaleX();
    const clampedScale = Math.min(oldScale * 1.2, MAX_SCALE);
    if (clampedScale === oldScale) return;

    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;
    const mousePointTo = {
      x: (centerX - stage.x()) / oldScale,
      y: (centerY - stage.y()) / oldScale,
    };
    const newPos = {
      x: Math.round(centerX - mousePointTo.x * clampedScale),
      y: Math.round(centerY - mousePointTo.y * clampedScale),
    };

    stage.scale({ x: clampedScale, y: clampedScale });
    stage.position(newPos);
    stage.batchDraw();
    setStageTransform({ x: newPos.x, y: newPos.y, scale: clampedScale });
  }, [cancelActiveTween, dimensions.width, dimensions.height, setStageTransform]);

  const zoomOut = useCallback(() => {
    cancelActiveTween();
    userInteractedRef.current = true;
    const stage = internalStageRef.current;
    if (!stage) return;
    const oldScale = stage.scaleX();
    const clampedScale = Math.max(oldScale / 1.2, MIN_SCALE);
    if (clampedScale === oldScale) return;

    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;
    const mousePointTo = {
      x: (centerX - stage.x()) / oldScale,
      y: (centerY - stage.y()) / oldScale,
    };
    const newPos = {
      x: Math.round(centerX - mousePointTo.x * clampedScale),
      y: Math.round(centerY - mousePointTo.y * clampedScale),
    };

    stage.scale({ x: clampedScale, y: clampedScale });
    stage.position(newPos);
    stage.batchDraw();
    setStageTransform({ x: newPos.x, y: newPos.y, scale: clampedScale });
  }, [cancelActiveTween, dimensions.width, dimensions.height, setStageTransform]);

  // Reset View Action (Recomputes optimal symmetric fit for current container)
  const resetView = useCallback(() => {
    cancelActiveTween();
    userInteractedRef.current = false;
    const stage = internalStageRef.current;
    if (!stage) return;

    const target = calculateOptimalFit();
    initialTransformRef.current = target;
    const targetX = target.x;
    const targetY = target.y;
    const targetScale = target.scale;

    // Immediately sync store so HUD zoom % and state update without delay
    setStageTransform({ x: targetX, y: targetY, scale: targetScale });

    if (Konva.Tween) {
      const tween = new Konva.Tween({
        node: stage,
        duration: 0.35,
        easing: Konva.Easings ? Konva.Easings.EaseInOut : undefined,
        x: targetX,
        y: targetY,
        scaleX: targetScale,
        scaleY: targetScale,
        onFinish: () => {
          if (activeTweenRef.current === tween) {
            try {
              tween.destroy?.();
            } catch {
              // Ignore
            }
            activeTweenRef.current = null;
            setStageTransform({ x: targetX, y: targetY, scale: targetScale });
          }
        },
      });
      activeTweenRef.current = tween;
      tween.play();
    } else {
      stage.position({ x: targetX, y: targetY });
      stage.scale({ x: targetScale, y: targetScale });
      stage.batchDraw();
    }
  }, [cancelActiveTween, calculateOptimalFit, setStageTransform]);

  // Center on Active Token Action
  const centerOnActiveToken = useCallback(() => {
    cancelActiveTween();
    userInteractedRef.current = true;
    const stage = internalStageRef.current;
    if (!stage) return;

    const activeParticipant = scene?.participants.find((p) => p.id === activeTurnTokenId);
    const currentScale = stage.scaleX();

    let targetWorldX = worldWidth / 2;
    let targetWorldY = worldHeight / 2;

    if (activeParticipant?.position) {
      const center = feetToPixelCenter(activeParticipant.position[0], activeParticipant.position[1], effectiveCellSize);
      targetWorldX = center.x;
      targetWorldY = center.y;
    }

    const targetStageX = Math.round(dimensions.width / 2 - targetWorldX * currentScale);
    const targetStageY = Math.round(dimensions.height / 2 - targetWorldY * currentScale);

    if (Konva.Tween) {
      const tween = new Konva.Tween({
        node: stage,
        duration: 0.35,
        easing: Konva.Easings ? Konva.Easings.EaseInOut : undefined,
        x: targetStageX,
        y: targetStageY,
        scaleX: currentScale,
        scaleY: currentScale,
        onFinish: () => {
          if (activeTweenRef.current === tween) {
            try {
              tween.destroy?.();
            } catch {
              // Ignore
            }
            activeTweenRef.current = null;
            setStageTransform({ x: targetStageX, y: targetStageY, scale: currentScale });
          }
        },
      });
      activeTweenRef.current = tween;
      tween.play();
    } else {
      stage.position({ x: targetStageX, y: targetStageY });
      stage.batchDraw();
      setStageTransform({ x: targetStageX, y: targetStageY, scale: currentScale });
    }
  }, [cancelActiveTween, activeTurnTokenId, effectiveCellSize, dimensions.height, dimensions.width, scene?.participants, setStageTransform, worldHeight, worldWidth]);


  // Handle cell click (suppressed if the interaction was a pan drag)
  const handleCellClick = useCallback(
    (gx: number, gy: number, e: KonvaEventObject<MouseEvent>) => {
      if (didPanRef.current) return;

      if (onCellClickProp) {
        onCellClickProp(gx, gy, e);
        return;
      }

      // Default tactical movement logic
      const stage = e.target?.getStage?.();
      const pointer = stage?.getPointerPosition?.();
      const worldX = stage && pointer ? (pointer.x - stage.x()) / stage.scaleX() : gx * effectiveCellSize;
      const worldY = stage && pointer ? (pointer.y - stage.y()) / stage.scaleY() : gy * effectiveCellSize;
      const clickedFeetX = Math.max(0, Math.round((worldX / effectiveCellSize) * 5 * 10) / 10);
      const clickedFeetY = Math.max(0, Math.round((worldY / effectiveCellSize) * 5 * 10) / 10);

      // Drill-down: clicar em um edifício abre o mapa interno com níveis (Subsolo / Térreo / 1º Andar)
      const hitBuilding = scene?.map_blueprint?.buildings.find(
        (b) =>
          clickedFeetX >= b.x &&
          clickedFeetX <= b.x + b.width &&
          clickedFeetY >= b.y &&
          clickedFeetY <= b.y + b.height
      );

      if (hitBuilding && sceneMode === 'descriptive') {
        setActiveBuilding({
          id: hitBuilding.id,
          name: hitBuilding.name,
          width: hitBuilding.width,
          height: hitBuilding.height,
          floor_texture: hitBuilding.floor_texture,
          roof_texture: hitBuilding.roof_texture,
        });
        setActiveFloor(0);
        return;
      }

      if (sceneMode === 'descriptive') {
        addLog?.('Modo Descritivo: tokens travados contra movimentação manual.', 'RULE', 'warn');
        return;
      }

      if (activeTurnTokenId) {
        if (stage && pointer) {
          const feetX = Math.round(((worldX - effectiveCellSize / 2) / effectiveCellSize) * 5 * 10) / 10;
          const feetY = Math.round(((worldY - effectiveCellSize / 2) / effectiveCellSize) * 5 * 10) / 10;
          moveToken(activeTurnTokenId, feetX, feetY);
        } else {
          moveToken(activeTurnTokenId, gx * 5, gy * 5);
        }
      }
    },
    [activeTurnTokenId, addLog, effectiveCellSize, moveToken, onCellClickProp, scene?.map_blueprint?.buildings, sceneMode]
  );

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full bg-slate-950 overflow-hidden select-none touch-none ${className}`}
    >
      {/* Floating Viewport HUD Navigation Controls */}
      {showNavigationControls && (
        <ViewportControls
          zoom={stageTransform.scale}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onResetView={resetView}
          onCenterOnActiveToken={centerOnActiveToken}
        />
      )}

      {/* Konva Stage Housing 6-Layer Tactical Canvas */}
      <Stage
        ref={setStageInstance}
        width={dimensions.width}
        height={dimensions.height}
        x={stageTransform.x}
        y={stageTransform.y}
        scaleX={stageTransform.scale}
        scaleY={stageTransform.scale}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        onMouseLeave={() => {
          useTacticalStore.getState().setHoveredCell(null);
          useTacticalStore.getState().setHoveredObstacle(null);
          setHoveredFeature(null);
        }}
      >
        {/* Layer 1: Textured Cartographer Blueprint (or procedural Biome fallback) */}
        {scene?.map_blueprint ? (
          <SceneBlueprintLayer
            blueprint={scene.map_blueprint}
            width={worldWidth}
            height={worldHeight}
            cellSize={effectiveCellSize}
          />
        ) : (
          <BiomeLayer
            biome={effectiveBiome}
            width={worldWidth}
            height={worldHeight}
            cellSize={effectiveCellSize}
            cols={effectiveGridCols}
            rows={effectiveGridRows}
          />
        )}

        {/* Layer 2: 12x8 Tactical Grid & Cell Click Target */}
        <GridLayer
          cols={effectiveGridCols}
          rows={effectiveGridRows}
          cellSize={effectiveCellSize}
          onCellClick={handleCellClick}
        />

        {/* Layer 3: Scenery Obstacles & Tactical Badges */}
        <PropsLayer
          obstacles={scene?.obstacles ?? []}
          cellSize={effectiveCellSize}
        />

        {/* Layer 4: Tactical Movement Halos (Non-interactive) */}
        <HalosLayer
          cellSize={effectiveCellSize}
          gridCols={effectiveGridCols}
          gridRows={effectiveGridRows}
        />

        {/* Layer 5: Tactical Tokens with Mode Locks & Badges */}
        <TokensLayer
          cellSize={effectiveCellSize}
          gridCols={effectiveGridCols}
          gridRows={effectiveGridRows}
          scene={scene}
          fogEnabled={fogEnabled}
        />

        {/* Layer 6: Dynamic Effects, Distance Ruler & Snap Highlights (Non-interactive) */}
        <EffectsLayer
          cellSize={effectiveCellSize}
          gridCols={effectiveGridCols}
          gridRows={effectiveGridRows}
        />

        {/* Optional Layer 7: Fog of War & EmitLight Cutouts */}
        <FogOfWarLayer
          cellSize={effectiveCellSize}
          gridCols={effectiveGridCols}
          gridRows={effectiveGridRows}
          lightSources={scene?.light_sources ?? []}
          participants={scene?.participants ?? []}
          enabled={fogEnabled}
        />
      </Stage>

      {/* Bottom hover readout revealing hovered terrain/structure/prop */}
      {hoveredFeature && !activeBuilding && (
        <div
          className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-950/90 px-3.5 py-1.5 text-xs shadow-lg backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: hoveredFeature.color }}
          />
          <span className="font-bold text-slate-100">{hoveredFeature.title}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
            {hoveredFeature.category}
          </span>
          <span className="text-slate-400 hidden sm:inline">
            · {hoveredFeature.detail}
            {(hoveredFeature.category === 'Edifício' || hoveredFeature.category === 'Interior') &&
              ' · Clique para entrar'}
          </span>
        </div>
      )}

      {/* Multi-floor Interior Drill-Down Overlay */}
      {activeBuilding && (() => {
        const floorCols = Math.max(6, Math.min(16, Math.round(activeBuilding.width / 5)));
        const floorRows = Math.max(5, Math.min(12, Math.round(activeBuilding.height / 5)));
        const floorMeta =
          activeFloor === -1
            ? { label: 'Subsolo / Porão', bg: 'bg-slate-900', border: 'border-slate-600', tile: 'border-slate-700/60', stairs: '↑ Escada para Térreo' }
            : activeFloor === 0
              ? { label: 'Térreo', bg: 'bg-amber-950/70', border: 'border-amber-700/70', tile: 'border-amber-800/40', stairs: '↕ Escada (Porão / 1º Andar)' }
              : { label: '1º Andar (Superior)', bg: 'bg-stone-900/90', border: 'border-sky-600/60', tile: 'border-stone-700/50', stairs: '↓ Escada para Térreo' };

        return (
          <div className="absolute inset-0 z-30 flex flex-col bg-slate-950/95 backdrop-blur-sm p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveBuilding(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  ← Voltar ao Exterior
                </button>
                <span className="text-slate-600">/</span>
                <span className="text-sm font-bold text-white truncate">{activeBuilding.name}</span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-sky-300 border border-slate-700">
                  {floorMeta.label}
                </span>
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-slate-900 border border-slate-800 p-1">
                {[
                  { level: -1, label: 'Subsolo' },
                  { level: 0, label: 'Térreo' },
                  { level: 1, label: '1º Andar' },
                ].map((f) => (
                  <button
                    key={f.level}
                    type="button"
                    onClick={() => setActiveFloor(f.level)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      activeFloor === f.level
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center overflow-auto py-4">
              <div
                className={`relative grid border-4 rounded-xl shadow-2xl ${floorMeta.bg} ${floorMeta.border}`}
                style={{
                  gridTemplateColumns: `repeat(${floorCols}, 44px)`,
                  gridTemplateRows: `repeat(${floorRows}, 44px)`,
                }}
              >
                {Array.from({ length: floorCols * floorRows }).map((_, idx) => {
                  const r = Math.floor(idx / floorCols);
                  const c = idx % floorCols;
                  const isStair = r === 1 && c === floorCols - 2;
                  const isDoor = activeFloor === 0 && r === floorRows - 1 && c === Math.floor(floorCols / 2);
                  return (
                    <div
                      key={idx}
                      className={`border ${floorMeta.tile} flex items-center justify-center text-[10px] font-bold select-none`}
                      title={
                        isStair
                          ? floorMeta.stairs
                          : isDoor
                            ? 'Saída para o exterior'
                            : `${String.fromCharCode(65 + c)}${r + 1}`
                      }
                    >
                      {isStair && (
                        <button
                          type="button"
                          onClick={() => setActiveFloor(activeFloor === 1 ? 0 : activeFloor === 0 ? 1 : 0)}
                          className="w-8 h-8 rounded bg-sky-500/25 border border-sky-400 text-sky-200 cursor-pointer flex items-center justify-center text-xs"
                          title={floorMeta.stairs}
                        >
                          ↕
                        </button>
                      )}
                      {isDoor && (
                        <button
                          type="button"
                          onClick={() => setActiveBuilding(null)}
                          className="w-8 h-8 rounded bg-amber-500/25 border border-amber-400 text-amber-200 cursor-pointer flex items-center justify-center text-[9px]"
                          title="Sair para o mapa externo"
                        >
                          Sair
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-[11px] text-slate-400">
                Dimensão interna: {floorCols * 5}ft × {floorRows * 5}ft · Clique no ícone <strong className="text-sky-300">↕</strong> para subir/descer de nível.
              </p>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default TacticalScene;
