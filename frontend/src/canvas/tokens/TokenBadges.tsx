/**
 * TokenBadges.tsx
 * Direct Konva visual badges for tactical RPG tokens.
 * Location: src/canvas/tokens/TokenBadges.tsx
 *
 * Renders:
 * 1. Dynamic circular HP ring / gauge (green -> yellow -> red smooth transition)
 * 2. Armor Class (AC) medieval shield badge (bottom-left)
 * 3. Level / Challenge Rating (CR) pill badge (top-right)
 * 4. Name tag banner with dark rounded background (bottom-center)
 * 5. Orbiting condition icons (top perimeter arc: poisoned, stunned, blinded, burning, prone, etc.)
 * 6. Defeated / Dead token skull overlay when current_hp <= 0 or is_dead
 */

import React, { useMemo } from 'react';
import { Group, Arc, Rect, Text, Path, Circle } from 'react-konva';
import type { TurnParticipant, Condition } from '../../types';

export interface TokenBadgesProps {
  participant: TurnParticipant;
  radius: number; // Token radius in canvas pixels (typically 26-28px for 64px cell, 13-15px for 32-36px cell)
  compact?: boolean; // When true (or auto-detected radius <= 20), suppresses name banner, AC shield, CR pill, and renders compact condition micro-pips
  showName?: boolean;
  showHpRing?: boolean;
  showAcBadge?: boolean;
  showCrBadge?: boolean;
  showConditions?: boolean;
}

/**
 * Normalizes Condition enum / union into a display object with symbol, color, and label.
 */
export interface NormalizedCondition {
  key: string;
  label: string;
  symbol: string;
  color: string;
}

const CONDITION_REGISTRY: Record<string, { symbol: string; color: string; label: string }> = {
  poisoned: { symbol: '☠', color: '#16a34a', label: 'Envenenado' },
  burning: { symbol: '🔥', color: '#dc2626', label: 'Em Chamas' },
  fire: { symbol: '🔥', color: '#dc2626', label: 'Em Chamas' },
  stunned: { symbol: '✦', color: '#f59e0b', label: 'Atordoado' },
  blinded: { symbol: '👁', color: '#475569', label: 'Cego' },
  prone: { symbol: '⤓', color: '#c2410c', label: 'Caído' },
  charmed: { symbol: '♥', color: '#db2777', label: 'Enfeitiçado' },
  frightened: { symbol: '👻', color: '#7c3aed', label: 'Amedrontado' },
  grappled: { symbol: '✊', color: '#b45309', label: 'Agarrado' },
  incapacitated: { symbol: '💫', color: '#e11d48', label: 'Incapacitado' },
  invisible: { symbol: '◌', color: '#0284c7', label: 'Invisível' },
  paralyzed: { symbol: '⚡', color: '#eab308', label: 'Paralisado' },
  petrified: { symbol: '🗿', color: '#78716c', label: 'Petrificado' },
  restrained: { symbol: '⛓', color: '#9a3412', label: 'Contido' },
  unconscious: { symbol: '💤', color: '#0f172a', label: 'Inconsciente' },
  exhaustion: { symbol: '⏳', color: '#be123c', label: 'Exaustão' },
  deafened: { symbol: '🔇', color: '#64748b', label: 'Surdo' },
  berserk: { symbol: '⚔', color: '#b91c1c', label: 'Fúria' },
  surprised: { symbol: '!', color: '#eab308', label: 'Surpreso' },
  diseased: { symbol: '☣', color: '#059669', label: 'Doente' },
  madness: { symbol: '🌀', color: '#9333ea', label: 'Loucura' },
};

export function normalizeCondition(cond: Condition): NormalizedCondition {
  if (typeof cond === 'string') {
    const lower = cond.toLowerCase().trim();
    const match = CONDITION_REGISTRY[lower];
    if (match) {
      return { key: lower, label: match.label, symbol: match.symbol, color: match.color };
    }
    return { key: lower, label: cond, symbol: '✦', color: '#64748b' };
  } else if (typeof cond === 'object' && cond !== null && 'Exhaustion' in cond) {
    const level = (cond as { Exhaustion: number }).Exhaustion;
    return {
      key: `exhaustion_${level}`,
      label: `Exaustão ${level}`,
      symbol: `${level}`,
      color: '#be123c',
    };
  }
  return { key: 'unknown', label: 'Condição', symbol: '✦', color: '#64748b' };
}

/**
 * Calculates smooth dynamic HP color transitioning:
 * Green (#22c55e) -> Yellow (#eab308) -> Red (#ef4444)
 */
export function getHpColor(currentHp: number, maxHp: number): string {
  if (maxHp <= 0 || currentHp <= 0) return '#ef4444';
  const ratio = Math.max(0, Math.min(1, currentHp / maxHp));

  if (ratio > 0.5) {
    // Interpolate between Yellow (#eab308 / 234, 179, 8) and Green (#22c55e / 34, 197, 94)
    const t = (ratio - 0.5) * 2; // 0..1
    const r = Math.round(234 + (34 - 234) * t);
    const g = Math.round(179 + (197 - 179) * t);
    const b = Math.round(8 + (94 - 8) * t);
    return `rgb(${r},${g},${b})`;
  } else {
    // Interpolate between Red (#ef4444 / 239, 68, 68) and Yellow (#eab308 / 234, 179, 8)
    const t = ratio * 2; // 0..1
    const r = Math.round(239 + (234 - 239) * t);
    const g = Math.round(68 + (179 - 68) * t);
    const b = Math.round(68 + (8 - 68) * t);
    return `rgb(${r},${g},${b})`;
  }
}

/**
 * Categorizes HP percentage into 3 discrete status levels matching TokenBadges type.
 */
export function getHpColorStatus(currentHp: number, maxHp: number): 'green' | 'yellow' | 'red' {
  if (maxHp <= 0 || currentHp <= 0) return 'red';
  const percent = (currentHp / maxHp) * 100;
  if (percent > 50) return 'green';
  if (percent >= 20) return 'yellow';
  return 'red';
}

/**
 * Formats Level or CR string for compact badge display.
 * e.g. "Nível 3" -> "N3", "CR 1/4" -> "1/4", "CR 3" -> "CR3", 5 -> "CR5"
 */
export function formatCrBadge(val?: string | number | null): string {
  if (val === undefined || val === null) return '';
  const s = String(val).trim();

  // Match Portuguese "Nível X" -> "N{X}"
  const nivMatch = s.match(/^n[íi]vel\s*(\d+)/i);
  if (nivMatch) return `N${nivMatch[1]}`;

  // Match English "Level X" -> "L{X}"
  const lvlMatch = s.match(/^level\s*(\d+)/i);
  if (lvlMatch) return `L${lvlMatch[1]}`;

  // Match "CR X" -> "CR{X}" or "{fraction}"
  const crMatch = s.match(/^cr\s*([0-9/]+)/i);
  if (crMatch) {
    const num = crMatch[1];
    return num.includes('/') ? num : `CR${num}`;
  }

  // Pure number
  if (/^\d+$/.test(s)) return `CR${s}`;

  return s.length > 5 ? s.substring(0, 4) : s;
}

/**
 * Computes angular positions along an orbital perimeter arc for condition badges.
 */
export function getOrbitPositions(
  count: number,
  orbitRadius: number
): Array<{ x: number; y: number }> {
  if (count <= 0) return [];
  if (count === 1) {
    // Top dead center (-90 deg)
    return [{ x: 0, y: -orbitRadius }];
  }

  const positions: Array<{ x: number; y: number }> = [];
  // Spread across upper perimeter arc: -145 deg (top-left) to -35 deg (top-right)
  const startAngleDeg = -145;
  const endAngleDeg = -35;
  const step = (endAngleDeg - startAngleDeg) / (count - 1);

  for (let i = 0; i < count; i++) {
    const angleDeg = startAngleDeg + i * step;
    const rad = (angleDeg * Math.PI) / 180;
    positions.push({
      x: orbitRadius * Math.cos(rad),
      y: orbitRadius * Math.sin(rad),
    });
  }

  return positions;
}

/**
 * Computes angular positions along an upper inner arc for compact condition pips (2.2px dots).
 * Placed at (radius - 2.5px) so pips remain 100% inside the token diameter without neighbor cell bleed.
 */
export function getCompactPipPositions(
  count: number,
  radius: number
): Array<{ x: number; y: number }> {
  if (count <= 0) return [];
  const pipOrbit = Math.max(7, radius - 2.5);
  if (count === 1) {
    return [{ x: 0, y: -pipOrbit }];
  }

  const positions: Array<{ x: number; y: number }> = [];
  const startAngleDeg = -135;
  const endAngleDeg = -45;
  const step = (endAngleDeg - startAngleDeg) / (count - 1);

  for (let i = 0; i < count; i++) {
    const angleDeg = startAngleDeg + i * step;
    const rad = (angleDeg * Math.PI) / 180;
    positions.push({
      x: Math.round(pipOrbit * Math.cos(rad) * 10) / 10,
      y: Math.round(pipOrbit * Math.sin(rad) * 10) / 10,
    });
  }
  return positions;
}

// SVG medieval shield path scaled around origin (0, 0)
// Width: 18px (-9 to +9), Height: 20px (-9 to +11)
const SHIELD_PATH = 'M -9 -9 L 9 -9 C 9 -1, 6 6, 0 11 C -6 6, -9 -1, -9 -9 Z';

export const TokenBadges: React.FC<TokenBadgesProps> = ({
  participant,
  radius,
  compact,
  showName,
  showHpRing = true,
  showAcBadge,
  showCrBadge,
  showConditions = true,
}) => {
  const {
    name,
    current_hp,
    max_hp,
    armor_class,
    level_or_cr,
    active_conditions = [],
    is_dead,
    is_hostile,
  } = participant;

  const isDead = is_dead || current_hp <= 0;

  // Auto-detect compact mode when radius <= 20px (typical for 32px-36px cells) unless explicitly overridden
  const isCompact = compact !== undefined ? compact : radius <= 20;

  // In compact mode, default showName, showAcBadge, and showCrBadge to false to suppress board overlap
  const effectiveShowName = showName !== undefined ? showName : !isCompact;
  const effectiveShowAc = showAcBadge !== undefined ? showAcBadge : !isCompact;
  const effectiveShowCr = showCrBadge !== undefined ? showCrBadge : !isCompact;
  const effectiveShowHp = showHpRing;
  const effectiveShowConditions = showConditions;

  // HP Calculation
  const hpRatio = max_hp > 0 ? Math.max(0, Math.min(1, current_hp / max_hp)) : 0;
  // Angle for Konva Arc (359.99 for 100% to avoid full-circle disappearance)
  const hpAngle = hpRatio >= 1 ? 359.99 : Math.max(0, hpRatio * 360);
  const hpColor = getHpColor(current_hp, max_hp);

  // CR Formatting
  const crFormatted = useMemo(() => formatCrBadge(level_or_cr), [level_or_cr]);

  // Orbiting Conditions
  const normalizedConditions = useMemo(() => {
    return active_conditions.map(normalizeCondition);
  }, [active_conditions]);

  const visibleConditions = useMemo(() => {
    return normalizedConditions.slice(0, isCompact ? 4 : 5);
  }, [normalizedConditions, isCompact]);

  // Orbital positions for standard 64px view
  const orbitRadius = radius + 7.5;
  const conditionPositions = useMemo(() => {
    return getOrbitPositions(visibleConditions.length, orbitRadius);
  }, [visibleConditions.length, orbitRadius]);

  // Inner-arc micro-pip positions for compact view
  const compactPipPositions = useMemo(() => {
    return getCompactPipPositions(visibleConditions.length, radius);
  }, [visibleConditions.length, radius]);

  // HP Ring geometry: scaled to 2px thickness with zero neighbor bleed in compact mode
  const ringInnerRadius = isCompact ? radius + 0.5 : radius + 1.5;
  const ringOuterRadius = isCompact ? radius + 2.5 : radius + 4.5;

  // Name Tag geometry
  const displayName = name.length > 14 ? `${name.substring(0, 13)}…` : name;
  const nameWidth = Math.max(46, Math.min(84, displayName.length * 6 + 12));
  const nameHeight = 14;
  const nameY = radius + 8;

  // Shield Badge Position (Bottom-Left quadrant)
  const acX = -radius * 0.68;
  const acY = radius * 0.68;

  // CR Badge Position (Top-Right quadrant)
  const crX = radius * 0.70;
  const crY = -radius * 0.70;

  return (
    <Group listening={false}>
      {/* 1. Dynamic Circular HP Ring */}
      {effectiveShowHp && !isDead && (
        <Group>
          {/* Background Track */}
          <Arc
            innerRadius={ringInnerRadius}
            outerRadius={ringOuterRadius}
            angle={359.99}
            rotation={-90}
            fill="rgba(15, 23, 42, 0.75)"
          />
          {/* Active HP Fill Arc */}
          {hpAngle > 0 && (
            <Arc
              innerRadius={ringInnerRadius}
              outerRadius={ringOuterRadius}
              angle={hpAngle}
              rotation={-90}
              fill={is_hostile && hpRatio > 0.5 ? '#ef4444' : hpColor}
            />
          )}
        </Group>
      )}

      {/* 2. Armor Class (AC) Medieval Shield Badge */}
      {effectiveShowAc && !isDead && (
        <Group x={acX} y={acY}>
          <Path
            data={SHIELD_PATH}
            fill="#0f172a"
            stroke="#94a3b8"
            strokeWidth={1.5}
            shadowColor="rgba(0,0,0,0.6)"
            shadowBlur={3}
            shadowOffsetY={1}
          />
          <Text
            text={String(armor_class)}
            fontSize={9.5}
            fontStyle="bold"
            fill="#f8fafc"
            align="center"
            verticalAlign="middle"
            width={18}
            height={18}
            offsetX={9}
            offsetY={8}
          />
        </Group>
      )}

      {/* 3. Level / CR Pill Badge */}
      {effectiveShowCr && !isDead && crFormatted ? (
        <Group x={crX} y={crY}>
          <Rect
            width={24}
            height={14}
            cornerRadius={4}
            offsetX={12}
            offsetY={7}
            fill={is_hostile ? '#3b0764' : '#0369a1'}
            stroke={is_hostile ? '#c084fc' : '#7dd3fc'}
            strokeWidth={1.2}
            shadowColor="rgba(0,0,0,0.6)"
            shadowBlur={3}
            shadowOffsetY={1}
          />
          <Text
            text={crFormatted}
            fontSize={8.5}
            fontStyle="bold"
            fill="#ffffff"
            align="center"
            verticalAlign="middle"
            width={24}
            height={14}
            offsetX={12}
            offsetY={7}
          />
        </Group>
      ) : null}

      {/* 4. Name Tag Banner */}
      {effectiveShowName && (
        <Group x={-nameWidth / 2} y={nameY}>
          <Rect
            width={nameWidth}
            height={nameHeight}
            cornerRadius={4}
            fill="rgba(15, 23, 42, 0.88)"
            stroke="rgba(148, 163, 184, 0.35)"
            strokeWidth={1}
            shadowColor="rgba(0,0,0,0.5)"
            shadowBlur={3}
            shadowOffsetY={1}
          />
          <Text
            width={nameWidth}
            height={nameHeight}
            text={displayName}
            fontSize={9}
            fontStyle="bold"
            fill="#f1f5f9"
            align="center"
            verticalAlign="middle"
          />
        </Group>
      )}

      {/* 5. Condition Badges */}
      {effectiveShowConditions &&
        !isDead &&
        (isCompact ? (
          visibleConditions.map((cond, idx) => {
            const pos = compactPipPositions[idx];
            if (!pos) return null;
            return (
              <Circle
                key={`pip-${cond.key}-${idx}`}
                x={pos.x}
                y={pos.y}
                radius={2.2}
                fill={cond.color}
                stroke="#ffffff"
                strokeWidth={0.75}
                shadowColor="rgba(0,0,0,0.6)"
                shadowBlur={1}
              />
            );
          })
        ) : (
          visibleConditions.map((cond, idx) => {
            const pos = conditionPositions[idx];
            if (!pos) return null;
            return (
              <Group key={`cond-${cond.key}-${idx}`} x={pos.x} y={pos.y}>
                <Circle
                  radius={7}
                  fill={cond.color}
                  stroke="#ffffff"
                  strokeWidth={1}
                  shadowColor="rgba(0,0,0,0.5)"
                  shadowBlur={2}
                />
                <Text
                  text={cond.symbol}
                  fontSize={8}
                  fill="#ffffff"
                  fontStyle="bold"
                  align="center"
                  verticalAlign="middle"
                  width={14}
                  height={14}
                  offsetX={7}
                  offsetY={7}
                />
              </Group>
            );
          })
        ))}

      {/* 6. Defeated / Dead Token Overlay */}
      {isDead && (
        <Group listening={false}>
          <Circle
            radius={radius}
            fill="rgba(15, 23, 42, 0.70)"
            listening={false}
          />
          <Text
            text="☠"
            fontSize={radius * 1.0}
            fill="#ef4444"
            fontStyle="bold"
            align="center"
            verticalAlign="middle"
            width={radius * 2}
            height={radius * 2}
            offsetX={radius}
            offsetY={radius}
            shadowColor="rgba(0,0,0,0.8)"
            shadowBlur={4}
            listening={false}
          />
        </Group>
      )}
    </Group>
  );
};
