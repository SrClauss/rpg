import React, { useEffect, useState } from 'react';
import { Layer, Group, Rect, Ellipse, Line, Circle, Text, Shape } from 'react-konva';
import type { MapBlueprint, MapBuildingFeature, MapPathFeature, MapPropFeature } from '../../types';
import { TILE_SIZE_PX } from '../utils/coordinates';

export interface SceneBlueprintLayerProps {
  blueprint: MapBlueprint;
  width: number;
  height: number;
  cellSize?: number;
}

export const TEXTURE_META: Record<string, { path: string; fallback: string; label: string }> = {
  cobblestone_street: { path: '/assets/textures/cobblestone_street.png', fallback: '#474a4f', label: 'Rua de Paralelepípedo' },
  dirt_road: { path: '/assets/textures/dirt_road.png', fallback: '#5c4936', label: 'Estrada de Terra' },
  river_water: { path: '/assets/textures/river_water.png', fallback: '#163b4d', label: 'Água de Rio' },
  swamp_water: { path: '/assets/textures/swamp_water.png', fallback: '#1d3528', label: 'Água de Pântano' },
  lava_flow: { path: '/assets/textures/lava_flow.png', fallback: '#9a2a12', label: 'Rio de Lava' },
  wooden_dock: { path: '/assets/textures/wooden_dock.png', fallback: '#524133', label: 'Píer / Ponte de Madeira' },
  grass_meadow: { path: '/assets/textures/grass_meadow.png', fallback: '#283b24', label: 'Grama / Campo' },
  forest_floor: { path: '/assets/textures/forest_floor.png', fallback: '#233020', label: 'Chão de Floresta' },
  dungeon_stone: { path: '/assets/textures/dungeon_stone.png', fallback: '#2d3138', label: 'Pedra de Masmorra / Pátio' },
  sand_desert: { path: '/assets/textures/sand_desert.png', fallback: '#9e7e4c', label: 'Areia / Deserto' },
  snow_ground: { path: '/assets/textures/snow_ground.png', fallback: '#b4c4d4', label: 'Neve / Gelo' },
  swamp_mud: { path: '/assets/textures/swamp_mud.png', fallback: '#423422', label: 'Lama de Pântano' },
  volcanic_ash: { path: '/assets/textures/volcanic_ash.png', fallback: '#2f2f34', label: 'Cinza Vulcânica / Basalto' },
  marble_floor: { path: '/assets/textures/marble_floor.png', fallback: '#7c7d82', label: 'Piso de Mármore' },
  wood_planks: { path: '/assets/textures/wood_planks.png', fallback: '#4a3525', label: 'Tábuas de Madeira' },
  carpet_crimson: { path: '/assets/textures/carpet_crimson.png', fallback: '#6c161c', label: 'Tapete Nobre Carmesim' },
  roof_terracotta: { path: '/assets/textures/roof_terracotta.png', fallback: '#7c3f2c', label: 'Telhado de Barro' },
  roof_slate: { path: '/assets/textures/roof_slate.png', fallback: '#36404f', label: 'Telhado de Ardósia' },
  roof_thatch: { path: '/assets/textures/roof_thatch.png', fallback: '#7a663c', label: 'Telhado de Palha' },
  roof_mossy: { path: '/assets/textures/roof_mossy.png', fallback: '#454a2e', label: 'Telhado com Musgo' },
};

export interface BlueprintHoverInfo {
  title: string;
  category: string;
  detail: string;
  color: string;
}

const PROP_LABELS: Record<string, { category: string; detail: string; color: string }> = {
  tree: { category: 'Árvore', detail: 'Copa densa · Cobertura parcial / bloqueia visão', color: '#4ade80' },
  bush: { category: 'Arbusto', detail: 'Vegetação densa · Terreno difícil / camuflagem', color: '#86efac' },
  well: { category: 'Poço de Pedra', detail: 'Fonte de água · Cobertura parcial', color: '#38bdf8' },
  campfire: { category: 'Fogueira', detail: 'Fonte de luz e calor · Perigo de queimadura', color: '#fb923c' },
  cart: { category: 'Carroça', detail: 'Prop de madeira · Cobertura parcial', color: '#d6a36b' },
  crates: { category: 'Caixas / Barris', detail: 'Obstáculo · Cobertura parcial', color: '#d6a36b' },
  boulder: { category: 'Rocha', detail: 'Pedra maciça · Cobertura 3/4', color: '#94a3b8' },
  bed: { category: 'Cama', detail: 'Mobília interna · Espaço de descanso / cobertura baixa', color: '#e2a898' },
  table: { category: 'Mesa', detail: 'Mobília interna · Cobertura parcial (+2 CA)', color: '#d6a36b' },
  chest: { category: 'Baú', detail: 'Recipiente trancável · Pode conter itens', color: '#facc15' },
  fireplace: { category: 'Lareira', detail: 'Fonte de luz e calor · Risco de fogo', color: '#fb923c' },
  bookshelf: { category: 'Estante', detail: 'Mobília de estudo · Cobertura 3/4', color: '#b48a5c' },
  rug: { category: 'Tapete', detail: 'Decoração de piso · Caminhável', color: '#f87171' },
  counter: { category: 'Balcão', detail: 'Mobília interna · Cobertura parcial', color: '#c49664' },
};

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/** Identifies which map blueprint layer/structure sits at the given world coordinate (in feet). */
export function hitTestBlueprint(bp: MapBlueprint, xFt: number, yFt: number): BlueprintHoverInfo {
  // 1. Canopy / props (topmost)
  for (let i = bp.canopy_props.length - 1; i >= 0; i--) {
    const p = bp.canopy_props[i];
    const r = p.radius_ft ?? 5;
    if (Math.hypot(xFt - p.x, yFt - p.y) <= r) {
      const meta = PROP_LABELS[p.kind] ?? { category: 'Elemento', detail: 'Prop do cenário', color: '#cbd5e1' };
      return { title: p.name, category: meta.category, detail: meta.detail, color: meta.color };
    }
  }

  // 2. Buildings / roofs
  for (let i = bp.buildings.length - 1; i >= 0; i--) {
    const b = bp.buildings[i];
    if (xFt >= b.x && xFt <= b.x + b.width && yFt >= b.y && yFt <= b.y + b.height) {
      if (b.show_interior) {
        const floorLabel = TEXTURE_META[b.floor_texture ?? 'wood_planks']?.label ?? 'Piso interno';
        return {
          title: b.name,
          category: 'Interior',
          detail: `${floorLabel} · Área interna acessível`,
          color: '#38bdf8',
        };
      }
      const roofLabel = TEXTURE_META[b.roof_texture]?.label ?? b.roof_texture;
      return {
        title: b.name,
        category: 'Edifício',
        detail: `${roofLabel} · Bloqueia movimento e visão`,
        color: '#f59e0b',
      };
    }
  }

  // 3. Paths (streets, roads, rivers, bridges, walls)
  for (let i = bp.paths.length - 1; i >= 0; i--) {
    const path = bp.paths[i];
    const halfW = (path.width_ft || 10) / 2 + 1.5;
    for (let j = 0; j < path.points.length - 1; j++) {
      const [x1, y1] = path.points[j];
      const [x2, y2] = path.points[j + 1];
      if (distToSegment(xFt, yFt, x1, y1, x2, y2) <= halfW) {
        const texLabel = TEXTURE_META[path.texture]?.label ?? path.texture;
        const kindLabel =
          path.kind === 'river' ? 'Rio / Água' :
          path.kind === 'street' ? 'Rua' :
          path.kind === 'bridge' ? 'Ponte' :
          path.kind === 'wall' ? 'Muralha' : 'Estrada';
        const mod = path.blocks_movement
          ? ' · Bloqueia movimento'
          : path.is_difficult_terrain
          ? ' · Terreno difícil'
          : '';
        return {
          title: path.name,
          category: kindLabel,
          detail: `${texLabel}${mod}`,
          color: path.kind === 'river' ? '#38bdf8' : '#cbd5e1',
        };
      }
    }
  }

  // 4. Zones
  for (let i = bp.zones.length - 1; i >= 0; i--) {
    const z = bp.zones[i];
    const hit =
      z.shape === 'ellipse'
        ? Math.pow((xFt - (z.x + z.width / 2)) / (z.width / 2), 2) +
            Math.pow((yFt - (z.y + z.height / 2)) / (z.height / 2), 2) <= 1
        : xFt >= z.x && xFt <= z.x + z.width && yFt >= z.y && yFt <= z.y + z.height;
    if (hit) {
      const texLabel = TEXTURE_META[z.texture]?.label ?? z.texture;
      return {
        title: z.name,
        category: 'Área / Zona',
        detail: `${texLabel}${z.is_difficult_terrain ? ' · Terreno difícil' : ''}`,
        color: '#a78bfa',
      };
    }
  }

  // 5. Base terrain
  const baseLabel = TEXTURE_META[bp.base_terrain]?.label ?? bp.base_terrain;
  return {
    title: baseLabel,
    category: 'Terreno Base',
    detail: 'Superfície caminhável',
    color: '#94a3b8',
  };
}

// Module-level image cache so switching scenes never re-downloads textures
const imageCache: Record<string, HTMLImageElement> = {};

function useTextureImages(ids: string[]): Record<string, HTMLImageElement> {
  const [loaded, setLoaded] = useState<Record<string, HTMLImageElement>>(() => {
    const initial: Record<string, HTMLImageElement> = {};
    for (const id of ids) {
      if (imageCache[id]?.complete) initial[id] = imageCache[id];
    }
    return initial;
  });

  const key = ids.slice().sort().join(',');

  useEffect(() => {
    let cancelled = false;
    const unique = Array.from(new Set(ids));

    for (const id of unique) {
      const meta = TEXTURE_META[id];
      if (!meta) continue;
      if (imageCache[id]?.complete) {
        setLoaded((prev) => (prev[id] ? prev : { ...prev, [id]: imageCache[id] }));
        continue;
      }
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCache[id] = img;
        if (!cancelled) {
          setLoaded((prev) => ({ ...prev, [id]: img }));
        }
      };
      img.src = meta.path;
    }

    return () => {
      cancelled = true;
    };
  }, [key]);

  return loaded;
}

export const SceneBlueprintLayer: React.FC<SceneBlueprintLayerProps> = ({
  blueprint,
  width,
  height,
  cellSize = TILE_SIZE_PX,
}) => {
  const pxPerFt = cellSize / 5;
  const patternScale = (cellSize * 2.5) / 256;

  // Collect all texture IDs referenced by this blueprint
  const neededTextures = [
    blueprint.base_terrain,
    ...blueprint.paths.map((p) => p.texture),
    ...blueprint.zones.map((z) => z.texture),
    ...blueprint.buildings.map((b) => b.roof_texture),
    ...blueprint.buildings.map((b) => b.floor_texture ?? 'wood_planks'),
  ];
  const textures = useTextureImages(neededTextures);

  const baseImg = textures[blueprint.base_terrain];
  const baseFallback = TEXTURE_META[blueprint.base_terrain]?.fallback ?? '#233020';

  const renderPath = (path: MapPathFeature) => {
    if (!path.points || path.points.length < 2) return null;
    const ptsPx = path.points.flatMap(([x, y]) => [x * pxPerFt, y * pxPerFt]);
    const strokeW = Math.max(cellSize, path.width_ft * pxPerFt);
    const texImg = textures[path.texture];
    const fallbackColor = TEXTURE_META[path.texture]?.fallback ?? '#5c4936';

    const bankColor =
      path.kind === 'river'
        ? '#2c2822'
        : path.kind === 'street'
        ? '#272a30'
        : path.kind === 'bridge'
        ? '#3b281a'
        : '#3d3023';

    return (
      <Group key={path.id} listening={false}>
        {/* Organic border / shoulder / riverbank */}
        <Line
          points={ptsPx}
          stroke={bankColor}
          strokeWidth={strokeW + Math.max(8, cellSize * 0.35)}
          lineCap="butt"
          lineJoin="round"
          tension={path.kind === 'river' || path.kind === 'road' ? 0.35 : 0.1}
          opacity={0.85}
          listening={false}
        />
        {/* Textured path stroke via custom CanvasPattern */}
        <Shape
          listening={false}
          sceneFunc={(ctx) => {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(ptsPx[0], ptsPx[1]);
            for (let i = 2; i < ptsPx.length; i += 2) {
              ctx.lineTo(ptsPx[i], ptsPx[i + 1]);
            }
            ctx.lineCap = 'butt';
            ctx.lineJoin = 'round';
            ctx.lineWidth = strokeW;
            if (texImg) {
              const pat = ctx.createPattern(texImg, 'repeat');
              if (pat) {
                const mat = new DOMMatrix().scale(patternScale, patternScale);
                if (typeof pat.setTransform === 'function') {
                  pat.setTransform(mat);
                }
                ctx.strokeStyle = pat;
              } else {
                ctx.strokeStyle = fallbackColor;
              }
            } else {
              ctx.strokeStyle = fallbackColor;
            }
            ctx.stroke();

            // Subtle inner water shimmer or bridge edge rails
            if (path.kind === 'river') {
              ctx.strokeStyle = 'rgba(147, 213, 240, 0.16)';
              ctx.lineWidth = Math.max(2, strokeW * 0.25);
              ctx.stroke();
            } else if (path.kind === 'bridge') {
              ctx.strokeStyle = 'rgba(20, 12, 6, 0.7)';
              ctx.lineWidth = strokeW + 4;
              ctx.setLineDash([6, 4]);
              ctx.stroke();
            }
            ctx.restore();
          }}
        />
      </Group>
    );
  };

  const renderBuilding = (b: MapBuildingFeature) => {
    const bx = b.x * pxPerFt;
    const by = b.y * pxPerFt;
    const bw = b.width * pxPerFt;
    const bh = b.height * pxPerFt;

    // Cutaway mode: show interior floor & perimeter walls without roof!
    if (b.show_interior) {
      const floorKey = b.floor_texture ?? 'wood_planks';
      const floorImg = textures[floorKey];
      const floorFallback = TEXTURE_META[floorKey]?.fallback ?? '#4a3525';
      const wallThick = Math.max(5, cellSize * 0.18);
      const doorLen = Math.max(16, cellSize * 0.9);
      return (
        <Group key={b.id} listening={false}>
          <Rect
            x={bx}
            y={by}
            width={bw}
            height={bh}
            fill={floorImg ? undefined : floorFallback}
            fillPatternImage={floorImg}
            fillPatternRepeat="repeat"
            fillPatternScale={{ x: patternScale * 0.75, y: patternScale * 0.75 }}
            stroke="#292524"
            strokeWidth={wallThick}
            listening={false}
          />
          {/* Doorway opening cutting across perimeter wall */}
          {b.door_side === 'north' && (
            <Rect x={bx + bw / 2 - doorLen / 2} y={by - wallThick / 2 - 1} width={doorLen} height={wallThick + 2} fill="#92623a" listening={false} />
          )}
          {b.door_side === 'south' && (
            <Rect x={bx + bw / 2 - doorLen / 2} y={by + bh - wallThick / 2 - 1} width={doorLen} height={wallThick + 2} fill="#92623a" listening={false} />
          )}
          {b.door_side === 'west' && (
            <Rect x={bx - wallThick / 2 - 1} y={by + bh / 2 - doorLen / 2} width={wallThick + 2} height={doorLen} fill="#92623a" listening={false} />
          )}
          {b.door_side === 'east' && (
            <Rect x={bx + bw - wallThick / 2 - 1} y={by + bh / 2 - doorLen / 2} width={wallThick + 2} height={doorLen} fill="#92623a" listening={false} />
          )}
          {/* Top-left subtle room tag */}
          <Text
            x={bx + wallThick + 4}
            y={by + wallThick + 3}
            text={b.name}
            fontSize={Math.max(9, Math.min(11, cellSize * 0.27))}
            fontStyle="bold"
            fill="rgba(248, 250, 252, 0.78)"
            shadowColor="rgba(0,0,0,0.9)"
            shadowBlur={3}
            listening={false}
          />
        </Group>
      );
    }

    const roofImg = textures[b.roof_texture];
    const roofFallback = TEXTURE_META[b.roof_texture]?.fallback ?? '#7c3f2c';
    const isHorizontal = (b.ridge_axis ?? 'horizontal') !== 'vertical';

    // Door marker coordinates
    const doorLen = Math.max(10, cellSize * 0.45);
    const doorThick = Math.max(4, cellSize * 0.14);
    let doorRect: { x: number; y: number; w: number; h: number } | null = null;
    switch (b.door_side) {
      case 'north':
        doorRect = { x: bx + bw / 2 - doorLen / 2, y: by - doorThick / 2, w: doorLen, h: doorThick };
        break;
      case 'south':
        doorRect = { x: bx + bw / 2 - doorLen / 2, y: by + bh - doorThick / 2, w: doorLen, h: doorThick };
        break;
      case 'west':
        doorRect = { x: bx - doorThick / 2, y: by + bh / 2 - doorLen / 2, w: doorThick, h: doorLen };
        break;
      case 'east':
        doorRect = { x: bx + bw - doorThick / 2, y: by + bh / 2 - doorLen / 2, w: doorThick, h: doorLen };
        break;
    }

    return (
      <Group key={b.id} listening={false}>
        {/* Ground shadow + textured pitched roof */}
        <Rect
          x={bx}
          y={by}
          width={bw}
          height={bh}
          cornerRadius={3}
          fill={roofImg ? undefined : roofFallback}
          fillPatternImage={roofImg}
          fillPatternRepeat="repeat"
          fillPatternScale={{ x: patternScale * 0.85, y: patternScale * 0.85 }}
          stroke="#18120e"
          strokeWidth={2.5}
          shadowColor="rgba(0, 0, 0, 0.78)"
          shadowBlur={14}
          shadowOffset={{ x: 7, y: 9 }}
          listening={false}
        />

        {/* Pitched roof directional shading (gives 3D top-down depth) */}
        {isHorizontal ? (
          <>
            <Rect
              x={bx}
              y={by}
              width={bw}
              height={bh / 2}
              fill="rgba(255, 245, 220, 0.08)"
              listening={false}
            />
            <Rect
              x={bx}
              y={by + bh / 2}
              width={bw}
              height={bh / 2}
              fill="rgba(0, 0, 0, 0.28)"
              listening={false}
            />
            {/* Roof ridge beam */}
            <Line
              points={[bx + 3, by + bh / 2, bx + bw - 3, by + bh / 2]}
              stroke="rgba(20, 14, 10, 0.72)"
              strokeWidth={3}
              listening={false}
            />
          </>
        ) : (
          <>
            <Rect
              x={bx}
              y={by}
              width={bw / 2}
              height={bh}
              fill="rgba(255, 245, 220, 0.08)"
              listening={false}
            />
            <Rect
              x={bx + bw / 2}
              y={by}
              width={bw / 2}
              height={bh}
              fill="rgba(0, 0, 0, 0.28)"
              listening={false}
            />
            <Line
              points={[bx + bw / 2, by + 3, bx + bw / 2, by + bh - 3]}
              stroke="rgba(20, 14, 10, 0.72)"
              strokeWidth={3}
              listening={false}
            />
          </>
        )}

        {/* Entrance door threshold */}
        {doorRect && (
          <Rect
            x={doorRect.x}
            y={doorRect.y}
            width={doorRect.w}
            height={doorRect.h}
            fill="#92623a"
            stroke="#1f140b"
            strokeWidth={1.5}
            cornerRadius={1}
            listening={false}
          />
        )}

        {/* Subtle building label */}
        <Text
          x={bx + 6}
          y={by + 6}
          width={Math.max(10, bw - 12)}
          height={Math.max(10, bh - 12)}
          text={b.name}
          align="center"
          verticalAlign="middle"
          wrap="word"
          ellipsis={true}
          fontSize={Math.max(9, Math.min(11, cellSize * 0.27))}
          fontStyle="bold"
          fill="rgba(248, 250, 252, 0.9)"
          shadowColor="rgba(0,0,0,0.95)"
          shadowBlur={4}
          listening={false}
        />
      </Group>
    );
  };

  const renderCanopyProp = (p: MapPropFeature) => {
    const px = p.x * pxPerFt;
    const py = p.y * pxPerFt;
    const r = Math.max(cellSize * 0.4, (p.radius_ft ?? 5) * pxPerFt);

    if (p.kind === 'tree' || p.kind === 'bush') {
      const baseGreen = p.kind === 'tree' ? '#1f4023' : '#2a4d29';
      const midGreen = p.kind === 'tree' ? '#2c5930' : '#396634';
      const lightGreen = p.kind === 'tree' ? '#3d733e' : '#4a8042';
      return (
        <Group key={p.id} x={px} y={py} listening={false}>
          <Circle
            x={5}
            y={6}
            radius={r}
            fill="rgba(0, 0, 0, 0.45)"
            listening={false}
          />
          <Circle radius={r} fill={baseGreen} stroke="#102112" strokeWidth={1.5} listening={false} />
          <Circle x={-r * 0.18} y={-r * 0.18} radius={r * 0.72} fill={midGreen} listening={false} />
          <Circle x={-r * 0.28} y={-r * 0.28} radius={r * 0.4} fill={lightGreen} opacity={0.8} listening={false} />
        </Group>
      );
    }

    if (p.kind === 'well') {
      return (
        <Group key={p.id} x={px} y={py} listening={false}>
          <Circle x={3} y={4} radius={r * 0.75} fill="rgba(0,0,0,0.5)" listening={false} />
          <Circle radius={r * 0.72} fill="#64748b" stroke="#1e293b" strokeWidth={2} listening={false} />
          <Circle radius={r * 0.45} fill="#0c2638" stroke="#334155" strokeWidth={1.5} listening={false} />
        </Group>
      );
    }

    if (p.kind === 'campfire') {
      return (
        <Group key={p.id} x={px} y={py} listening={false}>
          <Circle radius={r * 1.1} fill="rgba(251, 146, 60, 0.22)" listening={false} />
          <Circle radius={r * 0.55} fill="#44403c" stroke="#1c1917" strokeWidth={1.5} listening={false} />
          <Circle radius={r * 0.34} fill="#f97316" listening={false} />
          <Circle radius={r * 0.18} fill="#fde047" listening={false} />
        </Group>
      );
    }

    if (p.kind === 'bed') {
      const w = r * 1.5;
      const h = r * 1.05;
      return (
        <Group key={p.id} x={px} y={py} listening={false}>
          <Rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#5c3a21" stroke="#1c1917" strokeWidth={1.5} cornerRadius={2} shadowColor="rgba(0,0,0,0.5)" shadowBlur={5} shadowOffset={{ x: 2, y: 3 }} listening={false} />
          <Rect x={-w / 2 + 2} y={-h / 2 + 2} width={w * 0.28} height={h - 4} fill="#e7e5e4" cornerRadius={2} listening={false} />
          <Rect x={-w / 2 + w * 0.32} y={-h / 2 + 2} width={w * 0.65} height={h - 4} fill="#7f1d1d" cornerRadius={2} listening={false} />
        </Group>
      );
    }

    if (p.kind === 'table' || p.kind === 'counter') {
      const w = p.kind === 'counter' ? r * 2.0 : r * 1.55;
      const h = p.kind === 'counter' ? r * 0.7 : r * 0.95;
      return (
        <Group key={p.id} x={px} y={py} listening={false}>
          <Rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#6b4423" stroke="#29180b" strokeWidth={1.8} cornerRadius={2} shadowColor="rgba(0,0,0,0.55)" shadowBlur={6} shadowOffset={{ x: 2, y: 3 }} listening={false} />
          <Line points={[-w / 2 + 3, 0, w / 2 - 3, 0]} stroke="rgba(20,12,6,0.35)" strokeWidth={1} listening={false} />
        </Group>
      );
    }

    if (p.kind === 'chest') {
      const w = r * 1.0;
      const h = r * 0.7;
      return (
        <Group key={p.id} x={px} y={py} listening={false}>
          <Rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#713f12" stroke="#1c1917" strokeWidth={1.5} cornerRadius={2} listening={false} />
          <Line points={[-w / 2, 0, w / 2, 0]} stroke="#ca8a04" strokeWidth={1.5} listening={false} />
          <Rect x={-2} y={-2} width={4} height={4} fill="#facc15" listening={false} />
        </Group>
      );
    }

    if (p.kind === 'fireplace') {
      const w = r * 1.25;
      const h = r * 0.75;
      return (
        <Group key={p.id} x={px} y={py} listening={false}>
          <Rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#44403c" stroke="#1c1917" strokeWidth={2} cornerRadius={2} listening={false} />
          <Circle radius={h * 0.36} fill="#ea580c" listening={false} />
          <Circle radius={h * 0.2} fill="#fde047" listening={false} />
        </Group>
      );
    }

    if (p.kind === 'bookshelf') {
      const w = r * 1.6;
      const h = r * 0.6;
      return (
        <Group key={p.id} x={px} y={py} listening={false}>
          <Rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#452c1e" stroke="#1c1917" strokeWidth={1.5} cornerRadius={1} listening={false} />
          <Line points={[-w / 3, -h / 2 + 2, -w / 3, h / 2 - 2]} stroke="#991b1b" strokeWidth={3} listening={false} />
          <Line points={[0, -h / 2 + 2, 0, h / 2 - 2]} stroke="#1d4ed8" strokeWidth={3} listening={false} />
          <Line points={[w / 3, -h / 2 + 2, w / 3, h / 2 - 2]} stroke="#15803d" strokeWidth={3} listening={false} />
        </Group>
      );
    }

    if (p.kind === 'rug') {
      return (
        <Group key={p.id} x={px} y={py} listening={false}>
          <Rect x={-r * 1.4} y={-r * 0.9} width={r * 2.8} height={r * 1.8} fill="#7f1d1d" stroke="#b48a3e" strokeWidth={2} cornerRadius={2} opacity={0.88} listening={false} />
        </Group>
      );
    }

    // Default prop (cart, crates, boulder)
    const fill = p.kind === 'boulder' ? '#57534e' : '#785032';
    return (
      <Group key={p.id} x={px} y={py} listening={false}>
        <Rect
          x={-r * 0.6}
          y={-r * 0.45}
          width={r * 1.2}
          height={r * 0.9}
          fill={fill}
          stroke="#1c1917"
          strokeWidth={1.5}
          cornerRadius={p.kind === 'boulder' ? r * 0.35 : 2}
          shadowColor="rgba(0,0,0,0.55)"
          shadowBlur={6}
          shadowOffset={{ x: 3, y: 4 }}
          listening={false}
        />
      </Group>
    );
  };

  return (
    <Layer listening={false}>
      {/* 1. Seamless Base Terrain */}
      <Rect
        x={0}
        y={0}
        width={width}
        height={height}
        fill={baseImg ? undefined : baseFallback}
        fillPatternImage={baseImg}
        fillPatternRepeat="repeat"
        fillPatternScale={{ x: patternScale, y: patternScale }}
        listening={false}
      />

      {/* 2. Textured Zones (plazas, clearings, yards) */}
      {blueprint.zones.map((z) => {
        const zImg = textures[z.texture];
        const zFallback = TEXTURE_META[z.texture]?.fallback ?? '#3f454d';
        const zx = z.x * pxPerFt;
        const zy = z.y * pxPerFt;
        const zw = z.width * pxPerFt;
        const zh = z.height * pxPerFt;
        if (z.shape === 'ellipse') {
          return (
            <Ellipse
              key={z.id}
              x={zx + zw / 2}
              y={zy + zh / 2}
              radiusX={zw / 2}
              radiusY={zh / 2}
              fill={zImg ? undefined : zFallback}
              fillPatternImage={zImg}
              fillPatternRepeat="repeat"
              fillPatternScale={{ x: patternScale, y: patternScale }}
              stroke="rgba(15, 23, 42, 0.45)"
              strokeWidth={2}
              listening={false}
            />
          );
        }
        return (
          <Rect
            key={z.id}
            x={zx}
            y={zy}
            width={zw}
            height={zh}
            cornerRadius={6}
            fill={zImg ? undefined : zFallback}
            fillPatternImage={zImg}
            fillPatternRepeat="repeat"
            fillPatternScale={{ x: patternScale, y: patternScale }}
            stroke="rgba(15, 23, 42, 0.45)"
            strokeWidth={2}
            listening={false}
          />
        );
      })}

      {/* 3. Paths: rivers, streets, roads, bridges */}
      {blueprint.paths.map(renderPath)}

      {/* 4. Buildings with textured roofs & cast shadows */}
      {blueprint.buildings.map(renderBuilding)}

      {/* 5. Trees, wells, carts, campfires */}
      {blueprint.canopy_props.map(renderCanopyProp)}
    </Layer>
  );
};
