import React, { useEffect, useMemo, useState } from 'react';
import {
  Sword,
  Flame,
  Heart,
  Shield,
  Footprints,
  Eye,
  Crosshair,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Loader2,
  Sparkles,
  Lock,
} from 'lucide-react';
import type { TurnParticipant } from '../../types';
import type { Locale } from '../../i18n/translations';
import {
  type ClassActionDefinition,
  formatClassActionPayload,
  getClassCockpitProfile,
  normalizeDndClassId,
} from '../../data/classActionsCatalog';
import { localizeSrdTerm } from '../../data/srdI18n';
import { AvatarSprite } from '../AvatarSprite';

export interface ClassActionCockpitProps {
  hero: TurnParticipant;
  heroClassName?: string | null;
  heroLevel?: number;
  hostiles: TurnParticipant[];
  selectedTokenId: string | null;
  onSelectTargetToken?: (tokenId: string) => void;
  onExecuteAction: (params: {
    via: 'via1' | 'via2' | 'via3';
    actionId: string;
    payload: string;
    targetName?: string;
  }) => void;
  disabled?: boolean;
  pendingActionId?: string | null;
  isMyTurn?: boolean;
  inCombat?: boolean;
  activeTurnActorName?: string;
  defaultCollapsed?: boolean;
  locale: Locale;
  jt: (key: any) => string;
}

function getActionIcon(action: ClassActionDefinition) {
  switch (action.category) {
    case 'attack':
      return action.id.includes('bow') ||
        action.id.includes('javelin') ||
        action.id.includes('bolt') ||
        action.id.includes('blast') ||
        action.id.includes('flame') ||
        action.id.includes('missile') ||
        action.id.includes('orb')
        ? Crosshair
        : Sword;
    case 'heal':
      return Heart;
    case 'movement':
      return Footprints;
    case 'skill':
      return Eye;
    case 'buff':
      return action.id.includes('rage') ? Flame : Shield;
    default:
      return Sparkles;
  }
}

export const ClassActionCockpit: React.FC<ClassActionCockpitProps> = ({
  hero,
  heroClassName,
  heroLevel = 1,
  hostiles,
  selectedTokenId,
  onSelectTargetToken,
  onExecuteAction,
  disabled = false,
  pendingActionId = null,
  isMyTurn = true,
  inCombat = true,
  activeTurnActorName,
  defaultCollapsed,
  locale,
  jt,
}) => {
  const [collapsed, setCollapsed] = useState(() => {
    if (defaultCollapsed !== undefined) return defaultCollapsed;
    return typeof window !== 'undefined' && window.innerHeight < 680;
  });
  const [showTip, setShowTip] = useState(false);
  const [chosenTargetId, setChosenTargetId] = useState<string | null>(null);

  const liveHostiles = useMemo(
    () => hostiles.filter((h) => !h.is_dead && h.current_hp > 0),
    [hostiles]
  );

  // Sync target selection when player clicks an enemy token on canvas/initiative strip
  useEffect(() => {
    if (selectedTokenId && liveHostiles.some((h) => h.id === selectedTokenId)) {
      setChosenTargetId(selectedTokenId);
      return;
    }
    if (!chosenTargetId || !liveHostiles.some((h) => h.id === chosenTargetId)) {
      setChosenTargetId(liveHostiles[0]?.id ?? null);
    }
  }, [selectedTokenId, liveHostiles, chosenTargetId]);

  const activeTarget = useMemo(
    () => liveHostiles.find((h) => h.id === chosenTargetId) ?? liveHostiles[0] ?? null,
    [liveHostiles, chosenTargetId]
  );

  const rawClass = heroClassName || hero.token_role || 'adventurer';
  const classId = normalizeDndClassId(rawClass);
  const profile = useMemo(() => getClassCockpitProfile(classId, heroLevel), [classId, heroLevel]);
  const localizedClass =
    classId === 'adventurer'
      ? jt('lobbyDefaultAdventurer')
      : localizeSrdTerm(locale, 'class', classId, rawClass);

  const levelPrefix = locale === 'en' ? 'Lv' : 'Nv';
  const budget = hero.actions_budget;
  const actionUsed = Boolean(inCombat && budget?.action_used);
  const bonusUsed = Boolean(inCombat && budget?.bonus_action_used);
  const turnBlocked = Boolean(inCombat && !isMyTurn);

  const getCostLabel = (action: ClassActionDefinition) => {
    if (action.category === 'skill') return jt('tableCostSkill');
    if (action.cost === 'bonus') return jt('tableCostBonus');
    return jt('tableCostAction');
  };

  const getCostBadgeClass = (action: ClassActionDefinition, isSpent: boolean) => {
    if (isSpent) return 'bg-slate-900 text-slate-500 border-slate-800';
    if (action.cost === 'bonus') return 'bg-amber-950/90 text-amber-300 border-amber-700/60';
    if (action.category === 'skill') return 'bg-sky-950/90 text-sky-300 border-sky-700/60';
    return 'bg-emerald-950/90 text-emerald-300 border-emerald-700/60';
  };

  const handleActionClick = (action: ClassActionDefinition, isSpent: boolean) => {
    if (disabled || turnBlocked || isSpent) return;
    if (action.targetMode === 'hostile' && liveHostiles.length === 0) return;
    const targetName = action.targetMode === 'hostile' ? activeTarget?.name : undefined;
    const payload = formatClassActionPayload(action, locale, targetName);
    onExecuteAction({
      via: action.via,
      actionId: action.id,
      payload,
      targetName,
    });
  };

  return (
    <section
      aria-label={jt('tableCockpitTitle')}
      className="bg-slate-900/95 border-t border-slate-800 px-2.5 py-2 space-y-2 shrink-0"
    >
      {/* Top Row: Hero Class Identity + Target Selector + Collapse/Guide */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <div className="flex items-center gap-1.5 min-w-0">
            <AvatarSprite
              avatarUrl={hero.token_image}
              row={hero.sprite_coords?.row}
              col={hero.sprite_coords?.col}
              name={hero.name}
              size="xs"
            />
            <span className="font-bold text-slate-100 truncate max-w-[140px]">
              {hero.name}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-indigo-950/80 border border-indigo-700/60 text-indigo-200 font-bold text-[10px] shrink-0">
              {localizedClass} · {levelPrefix} {heroLevel}
            </span>
          </div>

          <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-emerald-300">
            HP {hero.current_hp}/{hero.max_hp}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-amber-200">
            <Shield className="w-3 h-3 text-amber-400" />
            <span>{hero.armor_class}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-sky-300">
            <Footprints className="w-3 h-3 text-sky-400" />
            <span>{budget?.movement_remaining_ft ?? 30}ft</span>
          </span>

          {turnBlocked && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/80 border border-amber-700/60 text-amber-200 text-[10px] font-semibold">
              <Lock className="w-3 h-3 text-amber-400" />
              <span>
                {jt('tableWaitingTurnPrefix')} {activeTurnActorName || '...'}
              </span>
            </span>
          )}
        </div>

        {/* Enemy Target Picker & Guide Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {liveHostiles.length > 0 ? (
            <div className="flex items-center gap-1 flex-wrap" role="group" aria-label={jt('tableTargetLabel')}>
              <span className="text-[10px] uppercase tracking-wider font-bold text-rose-300 flex items-center gap-1">
                <Crosshair className="w-3 h-3" />
                <span className="hidden sm:inline">{jt('tableTargetLabel')}:</span>
              </span>
              {liveHostiles.map((enemy) => {
                const isSelected = activeTarget?.id === enemy.id;
                return (
                  <button
                    key={enemy.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setChosenTargetId(enemy.id);
                      onSelectTargetToken?.(enemy.id);
                    }}
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors max-w-[165px] truncate ${
                      isSelected
                        ? 'bg-rose-950 text-rose-100 border-rose-500 shadow-sm shadow-rose-500/20'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-rose-700/70'
                    }`}
                    title={`${enemy.name} — HP ${enemy.current_hp}/${enemy.max_hp} · CA ${enemy.armor_class}`}
                  >
                    {enemy.name} ({enemy.current_hp}/{enemy.max_hp})
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-[10px] text-emerald-300 bg-emerald-950/50 border border-emerald-800/50 px-2 py-0.5 rounded">
              {jt('tableNoHostilesLeft')}
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowTip((v) => !v)}
            aria-expanded={showTip}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
              showTip
                ? 'bg-sky-950 text-sky-200 border-sky-600'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
            }`}
            title={profile.turnTip[locale] ?? profile.turnTip.pt}
          >
            <HelpCircle className="w-3 h-3 text-sky-400" />
            <span className="hidden sm:inline">{jt('tableTurnCoachLabel')}</span>
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? jt('tableExpandCockpit') : jt('tableCollapseCockpit')}
            title={collapsed ? jt('tableExpandCockpit') : jt('tableCollapseCockpit')}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
          >
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Novice Coach Banner (collapsible / quick help) */}
      {showTip && !collapsed && (
        <div className="px-2.5 py-1.5 rounded-lg bg-sky-950/60 border border-sky-800/60 text-[11px] text-sky-100 leading-snug">
          {profile.turnTip[locale] ?? profile.turnTip.pt}
        </div>
      )}

      {/* Action Cards Grid */}
      {!collapsed && (
        <div className="flex items-stretch gap-1.5 overflow-x-auto pb-0.5">
          {profile.actions.map((action) => {
            const Icon = getActionIcon(action);
            const isSpent =
              inCombat &&
              ((action.cost === 'action' && actionUsed) ||
                (action.cost === 'bonus' && bonusUsed));
            const noEnemyTarget = action.targetMode === 'hostile' && liveHostiles.length === 0;
            const isBtnDisabled = disabled || turnBlocked || isSpent || noEnemyTarget;
            const isCardPending = Boolean(disabled && pendingActionId === action.id);
            const label = action.label[locale] ?? action.label.pt;
            const diceHint = action.diceHint[locale] ?? action.diceHint.pt;
            const noviceHelp = action.noviceHelp[locale] ?? action.noviceHelp.pt;
            const costLabel = getCostLabel(action);

            return (
              <button
                key={action.id}
                type="button"
                disabled={isBtnDisabled}
                aria-disabled={isBtnDisabled}
                aria-label={`${label} (${costLabel} · ${diceHint})`}
                onClick={() => handleActionClick(action, isSpent)}
                title={`${label} — ${noviceHelp}`}
                className={`group flex flex-col justify-between min-w-[138px] max-w-[178px] px-2.5 py-1.5 rounded-xl border text-left transition-all shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  action.category === 'attack'
                    ? 'bg-rose-950/35 hover:bg-rose-900/50 border-rose-800/60 hover:border-rose-500/80'
                    : action.category === 'heal'
                    ? 'bg-emerald-950/35 hover:bg-emerald-900/50 border-emerald-800/60 hover:border-emerald-500/80'
                    : action.cost === 'bonus'
                    ? 'bg-amber-950/35 hover:bg-amber-900/50 border-amber-800/60 hover:border-amber-500/80'
                    : 'bg-slate-950/90 hover:bg-slate-800 border-slate-700/80 hover:border-sky-500/70'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 w-full">
                  <span className="inline-flex items-center gap-1 font-bold text-[11px] text-slate-100 truncate">
                    {isCardPending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400 shrink-0" />
                    ) : (
                      <Icon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    )}
                    <span className="truncate">{label}</span>
                  </span>
                  <span
                    className={`px-1 py-0.5 rounded border text-[9px] font-bold uppercase shrink-0 ${getCostBadgeClass(
                      action,
                      isSpent
                    )}`}
                  >
                    {isSpent ? jt('tableUsedBadge') : costLabel}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-1 text-[10px]">
                  <span className="font-mono text-sky-300 truncate">{diceHint}</span>
                </div>
                <div className="mt-0.5 text-[9px] text-slate-400 line-clamp-1">
                  {noviceHelp}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default ClassActionCockpit;
