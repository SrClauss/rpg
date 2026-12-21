import React, { useRef, useState, useLayoutEffect, useEffect } from 'react';
import { Shield, AlertTriangle, EyeOff, Footprints, Compass, XCircle, CheckCircle2 } from 'lucide-react';
import { useTacticalStore, type HoveredObstacleState } from '../../store/useTacticalStore';
import {
  getObstacleVisualDefinition,
  TACTICAL_COVER_MAP,
} from '../../components/scenery/propsCatalog';
import { getGridColumnLabel } from '../layers/GridLayer';

export interface ObstacleHoverCardProps {
  hoveredObstacle?: HoveredObstacleState | null;
  className?: string;
}

export const ObstacleHoverCard: React.FC<ObstacleHoverCardProps> = ({
  hoveredObstacle: propHover,
  className = '',
}) => {
  const storeHoveredObstacle = useTacticalStore((state) => state.hoveredObstacle);
  const activeHover = propHover !== undefined ? propHover : storeHoveredObstacle;

  const cardRef = useRef<HTMLDivElement>(null);
  const [measuredSize, setMeasuredSize] = useState<{ width: number; height: number }>({
    width: 290,
    height: 220,
  });

  const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
  useIsomorphicLayoutEffect(() => {
    if (!activeHover || !cardRef.current) return;
    const { offsetWidth, offsetHeight } = cardRef.current;
    if (offsetWidth > 0 && offsetHeight > 0) {
      if (offsetWidth !== measuredSize.width || offsetHeight !== measuredSize.height) {
        setMeasuredSize({ width: offsetWidth, height: offsetHeight });
      }
    }
  }, [activeHover, measuredSize.width, measuredSize.height]);

  if (!activeHover) {
    return null;
  }

  const { obstacle, screenPos } = activeHover;
  const visualDef = getObstacleVisualDefinition(obstacle);
  const rawCover = String(obstacle.cover ?? visualDef.cover ?? 'none').toLowerCase();
  const normalizedCover = rawCover === 'total' ? 'full' : rawCover;
  const coverKey: 'none' | 'half' | 'three_quarters' | 'full' =
    normalizedCover in TACTICAL_COVER_MAP
      ? (normalizedCover as 'none' | 'half' | 'three_quarters' | 'full')
      : 'none';
  const coverInfo = TACTICAL_COVER_MAP[coverKey];
  const blocksMovement = obstacle.blocks_movement ?? visualDef.blocks_movement;
  const blocksSight = obstacle.blocks_sight ?? visualDef.blocks_sight;
  const isDifficultTerrain = obstacle.obstacle_type === 'difficult_terrain';
  const isHazard = obstacle.obstacle_type === 'hazard';

  // Compute grid label: e.g. "D2"
  const gx = Math.floor(obstacle.x / 5);
  const gy = Math.floor(obstacle.y / 5);
  const gridCoordLabel = `${getGridColumnLabel(gx)}${gy + 1}`;

  // Smart position clamping
  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1920;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 1080;
  const margin = 16;
  const gap = 14;

  let posX = screenPos.x + gap;
  let posY = screenPos.y - measuredSize.height / 2;

  // Flip horizontally if overflow
  if (posX + measuredSize.width > viewportW - margin) {
    posX = screenPos.x - measuredSize.width - gap;
  }
  // Clamp vertically
  if (posY < margin) {
    posY = margin;
  } else if (posY + measuredSize.height > viewportH - margin) {
    posY = viewportH - measuredSize.height - margin;
  }

  // Header styling & icon
  let typeLabel = 'Cenário & Obstáculo';
  let badgeColor = 'bg-slate-800 text-slate-300 border-slate-700';
  let accentGradient = 'from-amber-500 via-orange-400 to-amber-500';

  if (isHazard) {
    typeLabel = 'Perigo Mecânico (Hazard)';
    badgeColor = 'bg-rose-950/80 text-rose-300 border-rose-600';
    accentGradient = 'from-rose-600 via-red-500 to-amber-500';
  } else if (isDifficultTerrain) {
    typeLabel = 'Terreno Difícil (Custo 2x)';
    badgeColor = 'bg-amber-950/80 text-amber-300 border-amber-600';
    accentGradient = 'from-amber-500 via-yellow-400 to-amber-600';
  } else if (coverInfo.cover !== 'none') {
    typeLabel = `Cobertura ${coverInfo.cover === 'three_quarters' ? 'Três-Quartos' : coverInfo.cover === 'half' ? 'Parcial' : 'Total'}`;
    badgeColor = 'bg-sky-950/80 text-sky-300 border-sky-600';
    accentGradient = 'from-sky-500 via-cyan-400 to-blue-500';
  }

  return (
    <div
      ref={cardRef}
      role="tooltip"
      aria-label={`Detalhes do obstáculo: ${obstacle.name}`}
      style={{
        position: 'fixed',
        left: `${posX}px`,
        top: `${posY}px`,
      }}
      className={`z-50 pointer-events-none select-none w-72 max-w-[320px] rounded-xl bg-slate-900/95 backdrop-blur-md border border-slate-700/80 shadow-2xl text-slate-100 font-sans text-xs transition-opacity duration-150 ${className}`}
    >
      {/* Accent gradient bar */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${accentGradient} rounded-t-xl`} />

      <div className="p-3 space-y-2">
        {/* Title and Badge */}
        <div>
          <div className="flex items-center justify-between gap-1 mb-0.5">
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold tracking-wider ${badgeColor}`}>
              {typeLabel}
            </span>
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
              <Compass className="w-3 h-3 text-slate-400" />
              {gridCoordLabel} ({obstacle.x}ft, {obstacle.y}ft)
            </span>
          </div>
          <h4 className="text-sm font-bold text-slate-100 tracking-wide mt-1">
            {obstacle.name}
          </h4>
        </div>

        {/* Mechanical Effects & Rules */}
        <div className="bg-slate-950/70 p-2 rounded-lg border border-slate-800 space-y-1.5 text-[11px]">
          {/* Cover / AC Bonus */}
          {coverInfo.cover !== 'none' && (
            <div className="flex items-center gap-1.5 text-sky-300 font-medium">
              <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>
                <strong>{coverInfo.badgeText}</strong> na CA e Salvaguardas de DES
              </span>
            </div>
          )}

          {/* Mechanical effect text */}
          {obstacle.mechanical_effect && (
            <div className="flex items-start gap-1.5 text-amber-200">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span className="leading-tight">{obstacle.mechanical_effect}</span>
            </div>
          )}

          {/* Difficult terrain info */}
          {isDifficultTerrain && (
            <div className="flex items-center gap-1.5 text-amber-300">
              <Footprints className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Custo de deslocamento dobrado (10ft por quadrado)</span>
            </div>
          )}

          {/* Movement & Vision blocking status */}
          <div className="flex items-center gap-3 pt-1 border-t border-slate-800/80 text-[10px] text-slate-400">
            <div className="flex items-center gap-1">
              {blocksMovement ? (
                <>
                  <XCircle className="w-3 h-3 text-rose-400" />
                  <span className="text-rose-300 font-semibold">Impassável</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-300">Passável</span>
                </>
              )}
            </div>

            {blocksSight && (
              <div className="flex items-center gap-1">
                <EyeOff className="w-3 h-3 text-indigo-400" />
                <span className="text-indigo-300">Bloqueia Visão</span>
              </div>
            )}

            <div className="text-slate-400 ml-auto">
              Raio: <strong className="text-slate-200">{obstacle.radius_ft}ft</strong>
            </div>
          </div>
        </div>

        {/* Tip / D&D 5e guidance */}
        <p className="text-[10px] text-slate-400 italic leading-snug">
          {coverInfo.cover === 'three_quarters'
            ? 'Fornece três quartos de cobertura contra ataques e magias originadas do outro lado.'
            : coverInfo.cover === 'half'
            ? 'Fornece meia cobertura contra ataques e projéteis à distância.'
            : isHazard
            ? 'Área de perigo mecânico: criaturas que entram ou terminam o turno aqui ativam este efeito.'
            : isDifficultTerrain
            ? 'Terreno acidentado que retarda a progressão tática de combate.'
            : 'Elemento físico do cenário tático.'}
        </p>
      </div>
    </div>
  );
};
