/**
 * TokenHoverCard.tsx
 * Rich Floating DOM Token Hover Card with Screen-Space Projection, Smart Edge-Clamping,
 * and Full D&D 5e Stat Sheet Presentation.
 * Location: src/canvas/tokens/TokenHoverCard.tsx
 */

import React, { useRef, useState, useLayoutEffect, useEffect, useMemo } from 'react';
import {
  Shield,
  Heart,
  Footprints,
  Zap,
  Swords,
  Sparkles,
  ShieldAlert,
  Flame,
  Eye,
  Crown,
} from 'lucide-react';
import type {
  TurnParticipant,
  WorldEntitySheet,
  Monster,
  MonsterAction,
  Condition,
} from '../../types';
import { useTacticalStore, type HoveredTokenState } from '../../store/useTacticalStore';
import { computeClampedPosition, computeAbilityModifier, formatAbilityModifier, getHpColorStatus } from '../utils/clamping';
import { getDemoEntitySheet } from '../../scenarios/demoSheets';
import { getTokenImageSync } from '../utils/spritesheet';
import {
  getCachedSpriteDataUrl,
  getChromaKeyedSpriteDataUrl,
  getSpriteCacheKey,
  parseSpritesheetAvatar,
} from '../utils/spriteLoader';
import { localizeSrdTerm } from '../../data/srdI18n';
import { useI18nStore } from '../../stores/useI18nStore';

/**
 * Formats monster senses (Darkvision, Passive Perception, Blindsight, etc.) into localized readable text.
 */
function formatMonsterSense(sense: any): string {
  if (!sense) return '';
  if (typeof sense === 'string') return sense;
  if (sense.type === 'Darkvision') return `Visão no Escuro ${sense.range_feet}ft`;
  if (sense.type === 'PassivePerception') return `Percepção Passiva ${sense.value}`;
  if (sense.type === 'Blindsight') return `Visão às Cegas ${sense.range_feet}ft`;
  if (sense.type === 'Tremorsense') return `Sentido Sísmico ${sense.range_feet}ft`;
  if (sense.type === 'Truesight') return `Visão Verdadeira ${sense.range_feet}ft`;
  if (sense.Darkvision) return `Visão no Escuro ${sense.Darkvision.range_feet}ft`;
  if (sense.PassivePerception !== undefined) return `Percepção Passiva ${sense.PassivePerception}`;
  if (sense.Blindsight) return `Visão às Cegas ${sense.Blindsight.range_feet}ft`;
  if (sense.Tremorsense) return `Sentido Sísmico ${sense.Tremorsense.range_feet}ft`;
  if (sense.Truesight) return `Visão Verdadeira ${sense.Truesight.range_feet}ft`;
  return '';
}

/**
 * Detects whether an action is a Legendary Action.
 */
function isLegendaryAction(action: MonsterAction): boolean {
  if (action.action_type === 'LegendaryAction') return true;
  if (typeof action.action_type === 'object' && action.action_type !== null && 'LegendaryAction' in action.action_type) return true;
  return /ação lendária|legendary action/i.test(action.name) || Boolean((action as any).is_legendary);
}

/**
 * Extracts action point cost for Legendary Actions.
 */
function getLegendaryCost(action: MonsterAction): number {
  if (typeof action.action_type === 'object' && action.action_type !== null && 'LegendaryAction' in action.action_type) {
    return (action.action_type as any).LegendaryAction.cost ?? 1;
  }
  const match = action.name.match(/Custa (\d) A/i);
  if (match) return parseInt(match[1], 10);
  if ((action as any).action_cost) return (action as any).action_cost;
  return 1;
}

export interface TokenHoverCardProps {
  /** Optional override for controlled testing; defaults to useTacticalStore hoveredToken */
  hoveredToken?: HoveredTokenState | null;
  /** Optional viewport dimension overrides */
  containerBounds?: { width: number; height: number };
  className?: string;
}

/**
 * Extracts 6 Ability Scores from WorldEntitySheet or Monster model.
 */
interface AbilityBlock {
  key: string;
  label: string;
  score: number;
  modifier: number;
}

function extractAbilityScores(
  sheet?: WorldEntitySheet | null
): AbilityBlock[] {
  const dndScores = sheet?.dnd_stats?.ability_scores || {};

  const getScore = (pt: string, en: string): number => {
    return (
      dndScores[pt] ??
      dndScores[en] ??
      dndScores[pt.toLowerCase()] ??
      dndScores[en.toLowerCase()] ??
      10
    );
  };

  const definitions: [string, string, string][] = [
    ['FOR', 'FOR', 'STR'],
    ['DES', 'DES', 'DEX'],
    ['CON', 'CON', 'CON'],
    ['INT', 'INT', 'INT'],
    ['SAB', 'SAB', 'WIS'],
    ['CAR', 'CAR', 'CHA'],
  ];

  return definitions.map(([key, pt, en]) => {
    const score = getScore(pt, en);
    const modifier = computeAbilityModifier(score);
    return { key, label: key, score, modifier };
  });
}

/**
 * Detects recharge mechanisms on monster actions (e.g. Recharge 5-6).
 */
function getActionRechargeBadge(action: MonsterAction): string | null {
  if (action.usage && typeof action.usage === 'object') {
    if ('Recharge' in action.usage && action.usage.Recharge) {
      const min = action.usage.Recharge.min_roll ?? 5;
      return `Recarga ${min}-6`;
    }
    if ('type' in action.usage && action.usage.type === 'recharge') {
      const min = (action.usage as any).min_roll ?? 5;
      return `Recarga ${min}-6`;
    }
  }
  const text = `${action.name} ${action.description || ''}`;
  const match = text.match(/(?:recharge|recarga)\s*(\d)-6/i);
  if (match) {
    return `Recarga ${match[1]}-6`;
  }
  return null;
}

export const TokenHoverCard: React.FC<TokenHoverCardProps> = ({
  hoveredToken: hoveredTokenProp,
  containerBounds,
  className = '',
}) => {
  const storeHoveredToken = useTacticalStore((state) => state.hoveredToken);
  const playerEntities = useTacticalStore((state) => state.playerEntities);
  const scene = useTacticalStore((state) => state.scene);
  const locale = useI18nStore((state) => state.locale);

  const currentHoveredToken =
    storeHoveredToken ?? (typeof window === 'undefined' ? useTacticalStore.getState().hoveredToken : null);
  const activeHover = hoveredTokenProp !== undefined ? hoveredTokenProp : currentHoveredToken;
  const cardRef = useRef<HTMLDivElement>(null);

  const [measuredSize, setMeasuredSize] = useState<{ width: number; height: number }>({
    width: 340,
    height: 380,
  });

  // Dynamically measure actual rendered card dimensions to guarantee perfect clamping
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

  // Resolve sheet: passed in hoveredToken -> playerEntities in store -> demoEntitySheets fallback
  const resolvedSheet: WorldEntitySheet | undefined = useMemo(() => {
    if (!activeHover) return undefined;
    if (activeHover.sheet) return activeHover.sheet;
    const storeEntities =
      Object.keys(playerEntities).length > 0
        ? playerEntities
        : typeof window === 'undefined'
        ? useTacticalStore.getState().playerEntities
        : playerEntities;
    const storeSheet = storeEntities[activeHover.token.id];
    if (storeSheet) return storeSheet;
    return getDemoEntitySheet(activeHover.token.id);
  }, [activeHover, playerEntities]);

  // Spritesheet avatar extraction or direct token_image (if available)
  const directTokenUrl =
    activeHover?.token.token_image ||
    (resolvedSheet?.custom_flags as any)?.avatar_url ||
    (resolvedSheet?.custom_flags as any)?.token_image ||
    null;

  const parsedSheet = useMemo(
    () => parseSpritesheetAvatar(directTokenUrl),
    [directTokenUrl]
  );

  const [resolvedHashSpriteUrl, setResolvedHashSpriteUrl] = useState<string | null>(() => {
    if (!parsedSheet) return null;
    return getCachedSpriteDataUrl(getSpriteCacheKey(parsedSheet.url, parsedSheet.row, parsedSheet.col)) ?? null;
  });

  useEffect(() => {
    if (!parsedSheet) {
      setResolvedHashSpriteUrl(null);
      return;
    }
    const key = getSpriteCacheKey(parsedSheet.url, parsedSheet.row, parsedSheet.col);
    const cached = getCachedSpriteDataUrl(key);
    if (cached) {
      setResolvedHashSpriteUrl(cached);
      return;
    }
    let cancelled = false;
    getChromaKeyedSpriteDataUrl(parsedSheet.url, parsedSheet.row, parsedSheet.col)
      .then((dataUrl) => {
        if (!cancelled) setResolvedHashSpriteUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setResolvedHashSpriteUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [parsedSheet]);

  const spriteCanvas = useMemo(() => {
    if (!activeHover || directTokenUrl) return null;
    const coords = activeHover.token.sprite_coords || (resolvedSheet?.custom_flags as any)?.sprite_coords;
    if (!coords) return null;
    return getTokenImageSync(coords.row, coords.col);
  }, [activeHover, directTokenUrl, resolvedSheet]);

  const spriteDataUrl = useMemo(() => {
    if (parsedSheet) return resolvedHashSpriteUrl;
    if (directTokenUrl) return directTokenUrl;
    if (!spriteCanvas) return null;
    try {
      return spriteCanvas.toDataURL();
    } catch {
      return null;
    }
  }, [parsedSheet, resolvedHashSpriteUrl, directTokenUrl, spriteCanvas]);

  if (!activeHover) {
    return null;
  }

  const liveParticipant = scene?.participants.find((p) => p.id === activeHover.token.id);
  const token: TurnParticipant = liveParticipant ?? activeHover.token;
  const monster: Monster | undefined = resolvedSheet?.monster_data;
  const dndStats = resolvedSheet?.dnd_stats;

  // Viewport bounds
  const viewportW = containerBounds?.width ?? (typeof window !== 'undefined' ? window.innerWidth : 1920);
  const viewportH = containerBounds?.height ?? (typeof window !== 'undefined' ? window.innerHeight : 1080);

  // Position calculation with smart clamping & flipping
  const placement = computeClampedPosition(
    activeHover.screenPos.x,
    activeHover.screenPos.y,
    measuredSize.width,
    measuredSize.height,
    viewportW,
    viewportH,
    28, // Token screen radius
    12, // Gap
    16  // Screen edge margin
  );

  // Combat Stats: If explicit sheet override provided in activeHover (test mock), respect it; otherwise live scene participant HP rules
  const currentHp = activeHover.sheet?.dnd_stats?.current_hp ?? token.current_hp ?? dndStats?.current_hp ?? 10;
  const maxHp = activeHover.sheet?.dnd_stats?.max_hp ?? token.max_hp ?? dndStats?.max_hp ?? 10;
  const tempHp = dndStats?.temporary_hp ?? 0;
  const armorClass = activeHover.sheet?.dnd_stats?.armor_class ?? token.armor_class ?? dndStats?.armor_class ?? 10;
  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((currentHp / maxHp) * 100))) : 0;
  const hpColor = getHpColorStatus(currentHp, maxHp);
  const speedFt = token.actions_budget?.movement_remaining_ft ?? 30;

  // 6 Ability Scores
  const abilityScores = extractAbilityScores(resolvedSheet);

  // Defenses
  const defenses = monster?.resistances;
  const hasDefenses =
    defenses &&
    (defenses.damage_resistances.length > 0 ||
      defenses.damage_immunities.length > 0 ||
      defenses.damage_vulnerabilities.length > 0 ||
      defenses.condition_immunities.length > 0 ||
      defenses.nonmagical_physical_resistance);

  // Faction Styling Accent
  const isHostile = token.is_hostile;
  const isPlayer = token.is_player;
  const factionBorderColor = isHostile
    ? 'border-rose-500/40 shadow-rose-950/30'
    : isPlayer
    ? 'border-sky-500/40 shadow-sky-950/30'
    : 'border-slate-600/40 shadow-black/40';

  const headerGradient = isHostile
    ? 'from-rose-600 via-amber-500 to-rose-600'
    : isPlayer
    ? 'from-sky-500 via-cyan-400 to-sky-500'
    : 'from-slate-500 via-slate-400 to-slate-500';

  // Actions & Traits
  const actions = monster?.actions || [];
  const traits = monster?.traits || [];
  const standardActions = actions.filter((a) => !isLegendaryAction(a));
  const legendaryActions = actions.filter((a) => isLegendaryAction(a));
  const hasLegendary = Boolean(monster?.legendary || legendaryActions.length > 0);

  // Alignment & Creature Subtitle
  const alignment =
    (monster as any)?.alignment ||
    (resolvedSheet as any)?.alignment ||
    (resolvedSheet?.custom_flags as any)?.alignment ||
    (isHostile ? 'Leal e Mau' : isPlayer ? 'Leal e Bom' : 'Neutro');

  const rawRole = String(resolvedSheet?.custom_flags?.class || token.token_role || (isHostile ? 'Inimigo' : 'Aliado'));
  const localizedRole = ['Inimigo', 'Aliado', 'Chefe', 'Herói'].includes(rawRole)
    ? rawRole
    : localizeSrdTerm(locale, 'class', rawRole, rawRole);

  const creatureSubtitle = monster?.size && monster?.creature_type
    ? `${monster.size} ${typeof monster.creature_type === 'string' ? monster.creature_type : 'Monstro'} • ${alignment}`
    : `${localizedRole} • ${alignment}`;


  return (
    <div
      ref={cardRef}
      role="tooltip"
      aria-label={`Ficha de combate: ${token.name}`}
      style={{
        position: 'fixed',
        left: `${placement.x}px`,
        top: `${placement.y}px`,
      }}
      onMouseEnter={() => {
        useTacticalStore.getState().setIsHoverCardInteracting(true);
      }}
      onMouseLeave={() => {
        useTacticalStore.getState().setIsHoverCardInteracting(false);
        useTacticalStore.getState().setHoveredToken(null);
      }}
      className={`z-50 pointer-events-auto select-text w-84 max-w-[360px] rounded-xl bg-slate-900/95 backdrop-blur-md border ${factionBorderColor} shadow-2xl text-slate-100 font-sans text-xs transition-opacity duration-150 ${className}`}
    >
      {/* Top Accent Gradient Bar */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${headerGradient} rounded-t-xl`} />

      <div className="p-3 space-y-2.5 max-h-[80vh] overflow-y-auto overscroll-contain">
        {/* 1. Header: Avatar/Initial, Name, Subtitle, CR/Level Pill */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Initial Circle Avatar or Spritesheet Portrait */}
            {spriteDataUrl ? (
              <img
                src={spriteDataUrl}
                alt={token.name}
                className={`w-9 h-9 rounded-full object-cover shrink-0 border-2 shadow-inner ${
                  isHostile
                    ? 'border-rose-500 bg-rose-950/80'
                    : isPlayer
                    ? 'border-sky-400 bg-sky-950/80'
                    : 'border-slate-600 bg-slate-800'
                }`}
              />
            ) : (
              <div
                className={`flex items-center justify-center w-9 h-9 rounded-full font-bold text-sm shrink-0 border-2 shadow-inner ${
                  isHostile
                    ? 'bg-rose-950/80 border-rose-500 text-rose-200'
                    : isPlayer
                    ? 'bg-sky-950/80 border-sky-400 text-sky-200'
                    : 'bg-slate-800 border-slate-600 text-slate-300'
                }`}
              >
                <span>{token.name ? token.name[0].toUpperCase() : '?'}</span>
              </div>
            )}

            <div className="min-w-0">
              <h3 className="font-bold text-sm text-slate-100 truncate leading-snug">
                {token.name}
              </h3>
              <p className="text-[10px] text-slate-400 truncate">
                {creatureSubtitle}
              </p>
              {resolvedSheet?.description && (
                <p className="text-[10px] text-slate-400 italic leading-snug line-clamp-2 mt-0.5">
                  {resolvedSheet.description}
                </p>
              )}
            </div>
          </div>

          {/* Level / CR Badge */}
          <div className="shrink-0">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
              {token.level_or_cr || (monster?.challenge_rating !== undefined ? `CR ${monster.challenge_rating}` : '5e')}
            </span>
          </div>
        </div>

        {/* 2. Core Defenses: HP Bar, AC Shield, Speed, Senses */}
        <div className="space-y-1 bg-slate-950/60 p-2 rounded-lg border border-slate-800/80">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400 flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              <span>Pontos de Vida</span>
            </span>
            <span className="font-mono font-semibold">
              <span
                className={
                  hpColor === 'green'
                    ? 'text-emerald-400'
                    : hpColor === 'yellow'
                    ? 'text-amber-400'
                    : 'text-rose-400 animate-pulse'
                }
              >
                {currentHp}
              </span>
              <span className="text-slate-500">/{maxHp}</span>
              {tempHp > 0 && <span className="text-sky-400 ml-1">(+{tempHp})</span>}
            </span>
          </div>

          {/* Dynamic Progress Bar */}
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60">
            <div
              className={`h-full transition-all duration-300 ${
                hpColor === 'green'
                  ? 'bg-emerald-500'
                  : hpColor === 'yellow'
                  ? 'bg-amber-500'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>

          {/* AC, Speed & Initiative Pills */}
          <div className="flex items-center justify-between pt-1 text-[10px] text-slate-300">
            <div className="flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>CA <strong className="text-slate-100 font-mono">{armorClass}</strong></span>
            </div>
            <div className="flex items-center gap-1">
              <Footprints className="w-3.5 h-3.5 text-sky-400" />
              <span>Desl. <strong className="text-slate-100 font-mono">{speedFt}ft</strong></span>
            </div>
            <div className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>
                Inic. <strong className="text-slate-100 font-mono">{token.initiative}</strong>
                {(token as any).initiative_modifier !== undefined && (
                  <span className="text-slate-400 font-mono">
                    {' '}({(token as any).initiative_modifier >= 0 ? `+${(token as any).initiative_modifier}` : (token as any).initiative_modifier})
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Senses Row */}
          {monster?.senses && monster.senses.length > 0 && (
            <div className="flex items-center gap-1.5 pt-1 text-[10px] text-slate-400 border-t border-slate-800/60">
              <Eye className="w-3 h-3 text-sky-400 shrink-0" />
              <span className="truncate">
                Sentidos: <strong className="text-slate-300 font-normal">{monster.senses.map(formatMonsterSense).filter(Boolean).join(', ')}</strong>
              </span>
            </div>
          )}
        </div>

        {/* 3. Six Ability Scores Grid */}
        <div>
          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Atributos
          </div>
          <div className="grid grid-cols-6 gap-1 bg-slate-950/60 p-1.5 rounded-lg border border-slate-800/80 text-center">
            {abilityScores.map(({ key, label, score, modifier }) => (
              <div key={key} className="flex flex-col items-center bg-slate-900/80 rounded py-1 border border-slate-800">
                <span className="text-[8px] font-bold text-slate-400">{label}</span>
                <span className="text-[11px] font-bold text-slate-200 leading-tight">{score}</span>
                <span className="text-[9px] font-semibold text-sky-400 leading-tight">
                  {formatAbilityModifier(modifier)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Defenses & Resistances (if present) */}
        {hasDefenses && (
          <div className="space-y-1">
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-amber-400" />
              <span>Defesas & Resistências</span>
            </div>
            <div className="flex flex-wrap gap-1 text-[9px]">
              {defenses.damage_resistances.map((r) => (
                <span key={r} className="px-1.5 py-0.5 rounded bg-sky-950/60 text-sky-300 border border-sky-800/50">
                  Res: {r}
                </span>
              ))}
              {defenses.damage_immunities.map((im) => (
                <span key={im} className="px-1.5 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-800/50">
                  Imun: {im}
                </span>
              ))}
              {defenses.damage_vulnerabilities.map((v) => (
                <span key={v} className="px-1.5 py-0.5 rounded bg-rose-950/60 text-rose-300 border border-rose-800/50">
                  Vuln: {v}
                </span>
              ))}
              {defenses.condition_immunities.map((ci) => (
                <span key={typeof ci === 'string' ? ci : 'cond'} className="px-1.5 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-800/50">
                  Imun Cond: {String(ci)}
                </span>
              ))}
              {defenses.nonmagical_physical_resistance && (
                <span className="px-1.5 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-800/50">
                  Res Não-Mágica
                </span>
              )}
            </div>
          </div>
        )}

        {/* 5. Traits & Passive Abilities */}
        {traits.length > 0 && (
          <div className="space-y-1">
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Flame className="w-3 h-3 text-amber-400" />
              <span>Traços & Habilidades</span>
            </div>
            <div className="space-y-1">
              {traits.map((trait) => (
                <div key={trait.name} className="text-[10px] bg-slate-950/40 p-1.5 rounded border border-slate-800/60 leading-tight">
                  <strong className="text-amber-300">{trait.name}: </strong>
                  <span className="text-slate-300">{trait.description}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. Combat Actions & Recharge Badges */}
        {standardActions.length > 0 && (
          <div className="space-y-1">
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Swords className="w-3 h-3 text-sky-400" />
              <span>Ações de Combate</span>
            </div>
            <div className="space-y-1.5">
              {standardActions.map((action) => {
                const rechargeBadge = getActionRechargeBadge(action);
                return (
                  <div
                    key={action.name}
                    className="p-1.5 rounded bg-slate-950/50 border border-slate-800/80 leading-tight space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-slate-200 text-[10px]">
                        {action.name}
                      </span>
                      {rechargeBadge && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/25 text-amber-300 border border-amber-500/60 shadow-sm animate-pulse">
                          <Zap className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                          {rechargeBadge}
                        </span>
                      )}
                    </div>
                    {action.attack_bonus !== undefined && (
                      <div className="text-[9px] text-sky-400 font-mono">
                        +{action.attack_bonus} para acertar &bull; {action.damage || 'dano'}
                      </div>
                    )}
                    <p className="text-[10px] text-slate-300 leading-snug">
                      {action.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 7. Legendary Actions & Lair Details */}
        {hasLegendary && (
          <div className="space-y-1.5 bg-amber-950/20 p-2 rounded-lg border border-amber-800/40">
            <div className="flex items-center justify-between">
              <div className="text-[9px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                <Crown className="w-3 h-3 text-amber-400" />
                <span>Ações Lendárias</span>
              </div>
              <span className="text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                {monster?.legendary?.current_legendary_actions ?? 3}/{monster?.legendary?.max_legendary_actions ?? 3} / rodada
              </span>
            </div>

            {legendaryActions.length > 0 && (
              <div className="space-y-1.5 pt-0.5">
                {legendaryActions.map((action) => {
                  const cost = getLegendaryCost(action);
                  return (
                    <div
                      key={action.name}
                      className="p-1.5 rounded bg-slate-950/60 border border-amber-900/40 leading-tight space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-200 text-[10px]">
                          {action.name}
                        </span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                          <Crown className="w-2.5 h-2.5 text-amber-400" />
                          {cost} {cost === 1 ? 'ação' : 'ações'}
                        </span>
                      </div>
                      {action.attack_bonus !== undefined && (
                        <div className="text-[9px] text-sky-400 font-mono">
                          +{action.attack_bonus} para acertar &bull; {action.damage || 'dano'}
                        </div>
                      )}
                      <p className="text-[10px] text-slate-300 leading-snug">
                        {action.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Lair Description & Regional Effects */}
            {monster?.legendary?.lair_description && (
              <div className="pt-1 mt-1 border-t border-amber-900/40 space-y-1">
                <div className="text-[9px] font-bold text-amber-300 uppercase tracking-wider">
                  Covil & Efeitos Regionais
                </div>
                <p className="text-[10px] text-slate-300 italic leading-snug">
                  {monster.legendary.lair_description}
                </p>
                {monster.legendary.regional_effects && monster.legendary.regional_effects.length > 0 && (
                  <div className="space-y-0.5 pt-0.5">
                    {monster.legendary.regional_effects.map((effect, idx) => (
                      <div key={idx} className="text-[9px] text-slate-400 flex items-start gap-1">
                        <span className="text-amber-400 leading-tight">&bull;</span>
                        <span className="leading-tight">{effect}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 8. Active Conditions (if present) */}
        {token.active_conditions && token.active_conditions.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap pt-0.5">
            <span className="text-[9px] text-slate-400 font-semibold">Condições:</span>
            {token.active_conditions.map((cond: Condition, idx: number) => {
              const condName = typeof cond === 'string' ? cond : 'Exaustão';
              return (
                <span
                  key={idx}
                  className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40"
                >
                  {condName}
                </span>
              );
            })}
          </div>
        )}

        {/* 9. Fallback Note (when no detailed actions or traits are present) */}
        {actions.length === 0 && traits.length === 0 && !hasLegendary && (
          <div className="p-1.5 rounded bg-slate-950/30 border border-slate-800/50 text-[9px] text-slate-400 text-center italic">
            Ficha tática resumida. Use os controles do turno ou a aba Narrativa para agir.
          </div>
        )}
      </div>
    </div>
  );
};

export default TokenHoverCard;
