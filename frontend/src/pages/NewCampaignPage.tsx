import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  Users,
  Sparkles,
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Compass,
  Swords,
  Drama,
  Scale,
  Plus,
  Trash2,
  Coins,
  Check,
  Sword,
  Skull,
  Wand2,
  Zap,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useBillingStore } from '../stores/useBillingStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';
import type { Locale } from '../i18n/translations';
import {
  SRD_CLASSES,
  SRD_RACES,
  computeHeroProgressionStats,
} from '../data/srdClassProgression';
import { localizeSrdTerm } from '../data/srdI18n';
import { ClassLevelUpModal } from '../components/ClassLevelUpModal';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

type CampaignOrigin = 'ready_made' | 'premise' | 'skeleton';
type CampaignStyle = 'roleplay' | 'balanced' | 'combat';
type CampaignMode = 'solo' | 'group';

interface CampaignHomebrewEntry {
  id: string;
  kind: 'villain' | 'item' | 'spell' | 'ability';
  name: string;
  description: string;
  hp: number;
  ac: number;
  cr: string;
  rarity: string;
  bonus: string;
  spellLevel: string;
  abilityCost: string;
}

interface ReadyMadeCampaign {
  id: string;
  title: string;
  style: CampaignStyle | string;
  literary_style: string;
  premise: string;
  recommended_party_size?: string;
  tags?: string[];
  world_briefing?: {
    public_premise?: string;
    world_setting?: string;
    active_conflicts?: string[];
  };
}

interface ManualActInput {
  id: string;
  title: string;
  synopsis: string;
  boss_name: string;
  battle_intensity: 'low' | 'medium' | 'high';
}

const STYLE_BADGE_COLORS: Record<string, string> = {
  roleplay: 'bg-purple-950/70 border-purple-700/60 text-purple-300',
  balanced: 'bg-sky-950/70 border-sky-700/60 text-sky-300',
  combat: 'bg-rose-950/70 border-rose-700/60 text-rose-300',
};

export const NewCampaignPage: React.FC = () => {
  const { user, token } = useAuthStore();
  const { totalBalance, fetchBalance } = useBillingStore();
  const { locale, jt } = useJourneyI18n();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Origin state
  const [origin, setOrigin] = useState<CampaignOrigin>('premise');
  const [readyMadeList, setReadyMadeList] = useState<ReadyMadeCampaign[]>([]);
  const [readyMadeLoading, setReadyMadeLoading] = useState(false);
  const [readyMadeError, setReadyMadeError] = useState<string | null>(null);
  const [selectedReadyMadeId, setSelectedReadyMadeId] = useState<string | null>(null);

  // Campaign config
  const [style, setStyle] = useState<CampaignStyle>('balanced');
  const [mode, setMode] = useState<CampaignMode>(
    searchParams.get('mode') === 'group' ? 'group' : 'solo'
  );
  const [title, setTitle] = useState('');
  const [literaryStyle, setLiteraryStyle] = useState('Fantasia Épica');
  const [premise, setPremise] = useState('');
  const [narrativeLocale, setNarrativeLocale] = useState<Locale>(locale);
  const [startingLevel, setStartingLevel] = useState<number>(1);
  const [hostHeroName, setHostHeroName] = useState<string>(user?.name || 'Aventureiro');
  const [hostRace, setHostRace] = useState<string>('human');
  const [hostClass, setHostClass] = useState<string>('fighter');
  const [protagonistName, setProtagonistName] = useState<string>('');
  const SRD_POINT_BUY_COSTS: Record<number, number> = {
    8: 0,
    9: 1,
    10: 2,
    11: 3,
    12: 4,
    13: 5,
    14: 7,
    15: 9,
  };
  const SRD_CLASS_RECOMMENDED_SCORES: Record<string, Record<'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha', number>> = {
    barbarian: { str: 15, con: 14, dex: 13, wis: 12, cha: 10, int: 8 },
    bard:      { cha: 15, dex: 14, con: 13, wis: 12, int: 10, str: 8 },
    cleric:    { wis: 15, con: 14, str: 13, cha: 12, int: 10, dex: 8 },
    druid:     { wis: 15, con: 14, dex: 13, int: 12, cha: 10, str: 8 },
    fighter:   { str: 15, con: 14, dex: 13, wis: 12, int: 10, cha: 8 },
    monk:      { dex: 15, wis: 14, con: 13, str: 12, int: 10, cha: 8 },
    paladin:   { str: 15, cha: 14, con: 13, wis: 12, dex: 10, int: 8 },
    ranger:    { dex: 15, wis: 14, con: 13, str: 12, int: 10, cha: 8 },
    rogue:     { dex: 15, int: 14, cha: 13, con: 12, wis: 10, str: 8 },
    sorcerer:  { cha: 15, con: 14, dex: 13, wis: 12, int: 10, str: 8 },
    warlock:   { cha: 15, con: 14, dex: 13, wis: 12, int: 10, str: 8 },
    wizard:    { int: 15, con: 14, dex: 13, wis: 12, cha: 10, str: 8 },
  };
  const [customScores, setCustomScores] = useState<Record<'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha', number>>(
    SRD_CLASS_RECOMMENDED_SCORES.fighter
  );
  const pointBuySpent = Object.values(customScores).reduce(
    (sum, v) => sum + (SRD_POINT_BUY_COSTS[v] ?? 0),
    0
  );
  const pointBuyRemaining = 27 - pointBuySpent;
  const adjustSrdScore = (key: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha', delta: -1 | 1) => {
    setCustomScores((prev) => {
      const curr = prev[key];
      const next = curr + delta;
      if (next < 8 || next > 15) return prev;
      const diff = (SRD_POINT_BUY_COSTS[next] ?? 0) - (SRD_POINT_BUY_COSTS[curr] ?? 0);
      if (pointBuyRemaining - diff < 0) return prev;
      return { ...prev, [key]: next };
    });
  };
  const [hostProgression, setHostProgression] = useState<
    ReturnType<typeof computeHeroProgressionStats> | null
  >(null);
  const [showHostLevelUp, setShowHostLevelUp] = useState(false);

  // Manual skeleton acts
  const [acts, setActs] = useState<ManualActInput[]>([
    {
      id: 'act_1',
      title: '',
      synopsis: '',
      boss_name: '',
      battle_intensity: 'medium',
    },
  ]);

  // Inline campaign homebrews (villains, items, spells & abilities)
  const [homebrews, setHomebrews] = useState<CampaignHomebrewEntry[]>([]);
  const [hbKind, setHbKind] = useState<'villain' | 'item' | 'spell' | 'ability'>('villain');
  const [hbName, setHbName] = useState('');
  const [hbDesc, setHbDesc] = useState('');
  const [hbHp, setHbHp] = useState<number>(45);
  const [hbAc, setHbAc] = useState<number>(15);
  const [hbCr, setHbCr] = useState('4');
  const [hbRarity, setHbRarity] = useState('Lendário');
  const [hbBonus, setHbBonus] = useState('');
  const [hbSpellLevel, setHbSpellLevel] = useState('3º Círculo');
  const [hbAbilityCost, setHbAbilityCost] = useState('Ação Bônus');

  const handleAddHomebrew = () => {
    const cleanName = hbName.trim();
    if (!cleanName) return;
    setHomebrews((prev) => [
      ...prev,
      {
        id: `hb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: hbKind,
        name: cleanName,
        description: hbDesc.trim(),
        hp: hbHp,
        ac: hbAc,
        cr: hbCr.trim() || '3',
        rarity: hbRarity,
        bonus: hbBonus.trim(),
        spellLevel: hbSpellLevel,
        abilityCost: hbAbilityCost.trim() || 'Ação',
      },
    ]);
    setHbName('');
    setHbDesc('');
    setHbBonus('');
  };

  const handleRemoveHomebrew = (id: string) => {
    setHomebrews((prev) => prev.filter((h) => h.id !== id));
  };

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReadyMade = useCallback(async () => {
    setReadyMadeLoading(true);
    setReadyMadeError(null);
    try {
      const res = await fetch(`${API_BASE}/api/campaigns/ready-made`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReadyMadeError(data.message || '__DEFAULT__');
        setReadyMadeLoading(false);
        return;
      }
      const list = Array.isArray(data.campaigns) ? (data.campaigns as ReadyMadeCampaign[]) : [];
      setReadyMadeList(list);
      if (list.length > 0) {
        setSelectedReadyMadeId((prev) => prev ?? list[0].id);
      }
    } catch {
      setReadyMadeError('__DEFAULT__');
    } finally {
      setReadyMadeLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReadyMade();
  }, [loadReadyMade]);

  const selectedReadyMade = useMemo(
    () => readyMadeList.find((c) => c.id === selectedReadyMadeId) ?? null,
    [readyMadeList, selectedReadyMadeId]
  );

  const handleSelectReadyMade = useCallback((item: ReadyMadeCampaign) => {
    setSelectedReadyMadeId(item.id);
    setTitle(item.title);
    setLiteraryStyle(item.literary_style || 'Fantasia Épica');
    setPremise(item.premise);
    if (item.style === 'roleplay' || item.style === 'balanced' || item.style === 'combat') {
      setStyle(item.style);
    }
  }, []);

  useEffect(() => {
    if (origin === 'ready_made' && selectedReadyMade) {
      handleSelectReadyMade(selectedReadyMade);
    }
  }, [origin, selectedReadyMade, handleSelectReadyMade]);

  const handleAddAct = () => {
    const nextNum = acts.length + 1;
    setActs((prev) => [
      ...prev,
      {
        id: `act_${nextNum}_${Date.now()}`,
        title: '',
        synopsis: '',
        boss_name: '',
        battle_intensity: 'medium',
      },
    ]);
  };

  const handleRemoveAct = (id: string) => {
    if (acts.length <= 1) return;
    setActs((prev) => prev.filter((a) => a.id !== id));
  };

  const handleActChange = <K extends keyof ManualActInput>(
    id: string,
    field: K,
    value: ManualActInput[K]
  ) => {
    setActs((prev) => prev.map((a) => (a.id === id ? { ...a, [field]: value } : a)));
  };

  const styleLabel = (s: string): string => {
    if (s === 'roleplay') return jt('hubStyleRoleplay');
    if (s === 'combat') return jt('hubStyleCombat');
    return jt('hubStyleBalanced');
  };

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (origin === 'ready_made' && !selectedReadyMade) {
      setError(jt('wizardSelectReadyMadeError'));
      return;
    }
    if (origin === 'premise' && !premise.trim()) {
      setError(jt('wizardPremiseRequiredError'));
      return;
    }
    if (origin === 'skeleton') {
      const validActs = acts.filter((a) => a.title.trim() && a.synopsis.trim());
      if (validActs.length === 0) {
        setError(jt('wizardActRequiredError'));
        return;
      }
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const effectiveTitle =
        title.trim() ||
        (origin === 'ready_made' ? selectedReadyMade?.title : '') ||
        'Nova Aventura';
      const effectivePremise =
        origin === 'ready_made'
          ? selectedReadyMade?.premise || premise.trim()
          : premise.trim() || acts.map((a) => `${a.title}: ${a.synopsis}`).join(' | ');

      const itemHomebrews = homebrews.filter((h) => h.kind === 'item');
      const spellAbilityHomebrews = homebrews.filter(
        (h) => h.kind === 'spell' || h.kind === 'ability'
      );
      const villainHomebrews = homebrews.filter((h) => h.kind === 'villain');
      const itemsBlock =
        itemHomebrews.length > 0
          ? `\n\n[ITENS / RELÍQUIAS HOMEBREW REGISTRADOS NA CAMPANHA]:\n${itemHomebrews
              .map(
                (it, idx) =>
                  `- Item #${idx + 1}: ${it.name} (${it.rarity}${
                    it.bonus ? `, ${it.bonus}` : ''
                  }). ${it.description}`.trim()
              )
              .join('\n')}`
          : '';
      const spellsBlock =
        spellAbilityHomebrews.length > 0
          ? `\n\n[MAGIAS E HABILIDADES HOMEBREW REGISTRADAS NA CAMPANHA]:\n${spellAbilityHomebrews
              .map(
                (sp, idx) =>
                  `- ${sp.kind === 'spell' ? 'Magia' : 'Habilidade'} #${idx + 1}: ${sp.name} (${
                    sp.kind === 'spell' ? sp.spellLevel : sp.abilityCost
                  }${sp.bonus ? `, ${sp.bonus}` : ''}). ${sp.description}`.trim()
              )
              .join('\n')}`
          : '';

      const effectiveHostStats =
        hostProgression &&
        hostProgression.level === startingLevel
          ? hostProgression
          : computeHeroProgressionStats({
              raceId: hostRace,
              classId: hostClass,
              level: startingLevel,
              subclass: '',
              asiChoices: [],
              selectedSpells: [],
              hpMethod: 'average',
            });

      const payload: Record<string, unknown> = {
        title: effectiveTitle,
        premise: `${effectivePremise}${itemsBlock}${spellsBlock}`,
        literary_style: literaryStyle.trim() || 'Fantasia Épica',
        origin,
        style,
        mode,
        starting_level: startingLevel,
        locale: narrativeLocale,
        host_player_name: hostHeroName.trim() || user?.name || 'Aventureiro',
        host_class: hostClass,
        ...(protagonistName.trim() ? { protagonist_name: protagonistName.trim() } : {}),
        party: [
          {
            name: hostHeroName.trim() || user?.name || 'Aventureiro',
            race: hostRace,
            class_name: hostClass,
            level: effectiveHostStats.level,
            subclass: effectiveHostStats.subclass,
            vitals: {
              hpMax: effectiveHostStats.hp,
              hpCurrent: effectiveHostStats.hp,
              armorClass: effectiveHostStats.ac,
              speed: effectiveHostStats.speed,
            },
            abilities: {
              ...effectiveHostStats.scores,
              ...customScores,
            },
            spellSlots: effectiveHostStats.spellSlots,
            features: effectiveHostStats.features,
            spells: effectiveHostStats.spells,
            fightingStyle: effectiveHostStats.fightingStyle,
            stats: {
              hp: effectiveHostStats.hp,
              ac: effectiveHostStats.ac,
              speed: effectiveHostStats.speed,
              level: effectiveHostStats.level,
              subclass: effectiveHostStats.subclass,
              fightingStyle: effectiveHostStats.fightingStyle,
              spellSlots: effectiveHostStats.spellSlots,
              features: effectiveHostStats.features,
              spells: effectiveHostStats.spells,
              ...effectiveHostStats.scores,
              ...customScores,
            },
          },
        ],
      };

      if (villainHomebrews.length > 0) {
        payload.custom_monsters = villainHomebrews.map((v) => ({
          name: v.name,
          challenge_rating: v.cr || '3',
          hp: v.hp,
          ac: v.ac,
          description: v.description || 'Antagonista homebrew criado pelo anfitrião.',
        }));
      }

      if (origin === 'ready_made' && selectedReadyMade) {
        payload.ready_made_id = selectedReadyMade.id;
      }

      if (origin === 'skeleton') {
        payload.manual_skeleton = {
          premise: effectivePremise,
          literary_style: literaryStyle.trim() || 'Fantasia Épica',
          expected_acts: acts
            .filter((a) => a.title.trim() || a.synopsis.trim())
            .map((a, idx) => ({
              id: `act_${idx + 1}`,
              act_number: idx + 1,
              title: a.title.trim() || `Ato ${idx + 1}`,
              synopsis: a.synopsis.trim() || effectivePremise,
              boss_name: a.boss_name.trim() || null,
              battle_intensity: a.battle_intensity,
              expected_milestones: [],
              completed: false,
            })),
        };
      }

      const res = await fetch(`${API_BASE}/api/campaigns`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        setSubmitting(false);
        return;
      }

      const campaignId = data.campaign_id || data.id || data.campaign?.id;
      if (campaignId && (data.host_player_id || data.host_player_code)) {
        try {
          sessionStorage.setItem(
            `rpg_player_${campaignId}`,
            JSON.stringify({
              player_id: data.host_player_id,
              player_code: data.host_player_code,
              player_name: user?.name || undefined,
              is_host: true,
            })
          );
        } catch {
          // ignore storage quota errors
        }
      }
      if (user?.id) {
        void fetchBalance(user.id);
      }
      if (campaignId) {
        navigate(`/app/campaign/${encodeURIComponent(campaignId)}/lobby`, { replace: true });
      } else {
        navigate('/app', { replace: true });
      }
    } catch {
      setError('Erro de conexão com o servidor.');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{jt('wizardTitle')}</h1>
        <p className="text-sm text-slate-400 mt-1">{jt('wizardSubtitle')}</p>
      </div>

      <form onSubmit={handleLaunch} className="space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Step 1 — Origin */}
        <section className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <h2 className="text-sm font-bold text-sky-400">{jt('wizardStep1')}</h2>

          {/* Origin Selector Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setOrigin('ready_made')}
              className={`p-4 rounded-xl border text-left flex flex-col gap-2 cursor-pointer transition-all ${
                origin === 'ready_made'
                  ? 'bg-sky-950/50 border-sky-500 text-white shadow-lg shadow-sky-950/40'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <BookOpen className="w-5 h-5 text-sky-400" />
              <div className="font-bold text-sm">{jt('wizardOriginReadyMade')}</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {jt('wizardOriginReadyMadeDesc')}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setOrigin('premise')}
              className={`p-4 rounded-xl border text-left flex flex-col gap-2 cursor-pointer transition-all ${
                origin === 'premise'
                  ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-lg shadow-emerald-950/40'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <div className="font-bold text-sm">{jt('wizardOriginPremise')}</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {jt('wizardOriginPremiseDesc')}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setOrigin('skeleton')}
              className={`p-4 rounded-xl border text-left flex flex-col gap-2 cursor-pointer transition-all ${
                origin === 'skeleton'
                  ? 'bg-amber-950/40 border-amber-500 text-white shadow-lg shadow-amber-950/40'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Compass className="w-5 h-5 text-amber-400" />
              <div className="font-bold text-sm">{jt('wizardOriginSkeleton')}</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {jt('wizardOriginSkeletonDesc')}
              </p>
            </button>
          </div>

          {/* Ready-Made Catalog */}
          {origin === 'ready_made' && (
            <div className="space-y-3 pt-2">
              {readyMadeLoading ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
                  {jt('wizardReadyMadeLoading')}
                </div>
              ) : readyMadeError ? (
                <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-700/60 text-rose-200 text-xs flex items-center justify-between gap-2">
                  <span>{readyMadeError}</span>
                  <button
                    type="button"
                    onClick={() => void loadReadyMade()}
                    className="px-3 py-1 rounded-lg bg-rose-900/70 font-bold cursor-pointer"
                  >
                    {jt('hubRetry')}
                  </button>
                </div>
              ) : readyMadeList.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
                  {jt('wizardReadyMadeEmpty')}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {readyMadeList.map((item) => {
                    const isSelected = selectedReadyMadeId === item.id;
                    const badgeClass =
                      STYLE_BADGE_COLORS[item.style] || STYLE_BADGE_COLORS.balanced;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectReadyMade(item)}
                        className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-sky-950/40 border-sky-400 ring-1 ring-sky-500/40'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-bold text-sm text-white">{item.title}</h3>
                            {isSelected && <Check className="w-4 h-4 text-sky-400 shrink-0" />}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold ${badgeClass}`}
                            >
                              {styleLabel(item.style)}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                              {item.literary_style}
                            </span>
                            {item.recommended_party_size && (
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                                {jt('wizardPartySize')}: {item.recommended_party_size}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 line-clamp-3">
                            {item.world_briefing?.public_premise || item.premise}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Premise or Skeleton Common Fields */}
          {origin !== 'ready_made' && (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wizard-campaign-name" className="block text-xs text-slate-300 mb-1">
                    {jt('wizardCampaignName')}
                  </label>
                  <input
                    id="wizard-campaign-name"
                    name="campaignName"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="A Cripta da Lua Carmesim"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label htmlFor="wizard-literary-style" className="block text-xs text-slate-300 mb-1">
                    {jt('wizardLiteraryStyle')}
                  </label>
                  <input
                    id="wizard-literary-style"
                    name="literaryStyle"
                    type="text"
                    value={literaryStyle}
                    onChange={(e) => setLiteraryStyle(e.target.value)}
                    placeholder="Fantasia Épica, Dark Fantasy, Mistério..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs text-slate-300 mb-1">
                  {jt('wizardNarrativeLocale')}
                </span>
                <div className="flex gap-2" role="group" aria-label={jt('wizardNarrativeLocale')}>
                  {(['pt', 'en', 'es'] as Locale[]).map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setNarrativeLocale(loc)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer border ${
                        narrativeLocale === loc
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="wizard-premise" className="block text-xs text-slate-300 mb-1">
                  {jt('wizardPremiseLabel')} {origin === 'premise' ? '*' : ''}
                </label>
                <textarea
                  id="wizard-premise"
                  name="campaignPremise"
                  rows={3}
                  required={origin === 'premise'}
                  value={premise}
                  onChange={(e) => setPremise(e.target.value)}
                  placeholder={jt('wizardPremisePlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          )}

          {/* Manual Skeleton Warning & Dynamic Acts */}
          {origin === 'skeleton' && (
            <div className="space-y-4 pt-2">
              <div className="p-4 rounded-xl bg-amber-950/60 border-2 border-amber-500/70 text-amber-100 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    {jt('wizardSkeletonWarningTitle')}
                  </div>
                  <p className="text-xs leading-relaxed text-amber-100/90">
                    {jt('wizardSkeletonWarningBody')}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  {jt('wizardActsTitle')}
                </h3>
                <button
                  type="button"
                  onClick={handleAddAct}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600/80 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{jt('wizardAddAct')}</span>
                </button>
              </div>

              <div className="space-y-3">
                {acts.map((act, idx) => (
                  <div
                    key={act.id}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-300">
                        {jt('wizardActLabel')} {idx + 1}
                      </span>
                      {acts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAct(act.id)}
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-900/60 text-slate-400 hover:text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <input
                      id={`act-title-${act.id}`}
                      name={`actTitle-${act.id}`}
                      aria-label={`${jt('wizardActLabel')} ${idx + 1}`}
                      type="text"
                      value={act.title}
                      onChange={(e) => handleActChange(act.id, 'title', e.target.value)}
                      placeholder={jt('wizardActTitlePlaceholder')}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                    />

                    <textarea
                      id={`act-synopsis-${act.id}`}
                      name={`actSynopsis-${act.id}`}
                      aria-label={jt('wizardActSynopsisPlaceholder')}
                      rows={2}
                      value={act.synopsis}
                      onChange={(e) => handleActChange(act.id, 'synopsis', e.target.value)}
                      placeholder={jt('wizardActSynopsisPlaceholder')}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        id={`act-boss-${act.id}`}
                        name={`actBoss-${act.id}`}
                        aria-label={jt('wizardActBossPlaceholder')}
                        type="text"
                        value={act.boss_name}
                        onChange={(e) => handleActChange(act.id, 'boss_name', e.target.value)}
                        placeholder={jt('wizardActBossPlaceholder')}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                      <select
                        id={`act-intensity-${act.id}`}
                        name={`actIntensity-${act.id}`}
                        value={act.battle_intensity}
                        onChange={(e) =>
                          handleActChange(
                            act.id,
                            'battle_intensity',
                            e.target.value as 'low' | 'medium' | 'high'
                          )
                        }
                        aria-label={jt('wizardActIntensity')}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value="low">
                          {jt('wizardActIntensity')}: {jt('wizardIntensityLow')}
                        </option>
                        <option value="medium">
                          {jt('wizardActIntensity')}: {jt('wizardIntensityMedium')}
                        </option>
                        <option value="high">
                          {jt('wizardActIntensity')}: {jt('wizardIntensityHigh')}
                        </option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Homebrews da Campanha (Vilões & Itens / Relíquias) */}
        <section
          data-testid="campaign-homebrew-section"
          className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-purple-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>Homebrews da Campanha (Opcional)</span>
              </h2>
              <p className="text-xs text-slate-400">
                Crie vilões (ex.: Mumm-Ra) ou itens lendários (ex.: Espada Excalibur) para a IA incluir na história e nos encontros.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-purple-950/60 border border-purple-700/50 text-purple-200 text-[11px] font-bold">
              {homebrews.length} adicionado(s)
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setHbKind('villain')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  hbKind === 'villain'
                    ? 'bg-rose-950/60 border-rose-500 text-rose-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                <Skull className="w-3.5 h-3.5" />
                <span>Vilão / Monstro</span>
              </button>
              <button
                type="button"
                onClick={() => setHbKind('item')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  hbKind === 'item'
                    ? 'bg-amber-950/60 border-amber-500 text-amber-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                <Sword className="w-3.5 h-3.5" />
                <span>Item / Relíquia</span>
              </button>
              <button
                type="button"
                onClick={() => setHbKind('spell')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  hbKind === 'spell'
                    ? 'bg-indigo-950/60 border-indigo-500 text-indigo-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Magia</span>
              </button>
              <button
                type="button"
                onClick={() => setHbKind('ability')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  hbKind === 'ability'
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Habilidade / Poder</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={hbName}
                onChange={(e) => setHbName(e.target.value)}
                placeholder={
                  hbKind === 'villain'
                    ? 'Nome do Vilão (ex.: Mumm-Ra, o Eterno)'
                    : hbKind === 'item'
                    ? 'Nome do Item (ex.: Espada Excalibur)'
                    : hbKind === 'spell'
                    ? 'Nome da Magia (ex.: Chuva de Meteoros Arcanos)'
                    : 'Nome da Habilidade (ex.: Olhar Petrificante)'
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-purple-500"
              />
              {hbKind === 'villain' ? (
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={1}
                    value={hbHp}
                    onChange={(e) => setHbHp(Number(e.target.value) || 45)}
                    placeholder="HP"
                    aria-label="HP do Vilão"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                  <input
                    type="number"
                    min={5}
                    value={hbAc}
                    onChange={(e) => setHbAc(Number(e.target.value) || 15)}
                    placeholder="CA"
                    aria-label="CA do Vilão"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                  <input
                    type="text"
                    value={hbCr}
                    onChange={(e) => setHbCr(e.target.value)}
                    placeholder="ND (ex.: 5)"
                    aria-label="ND do Vilão"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              ) : hbKind === 'item' ? (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={hbRarity}
                    onChange={(e) => setHbRarity(e.target.value)}
                    aria-label="Raridade do Item"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="Incomum">Incomum</option>
                    <option value="Raro">Raro</option>
                    <option value="Muito Raro">Muito Raro</option>
                    <option value="Lendário">Lendário</option>
                  </select>
                  <input
                    type="text"
                    value={hbBonus}
                    onChange={(e) => setHbBonus(e.target.value)}
                    placeholder="Bônus (ex.: +2 ataque, +1d6 radiante)"
                    aria-label="Bônus do Item"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              ) : hbKind === 'spell' ? (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={hbSpellLevel}
                    onChange={(e) => setHbSpellLevel(e.target.value)}
                    aria-label="Círculo da Magia"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="Truque">Truque (Nível 0)</option>
                    <option value="1º Círculo">1º Círculo</option>
                    <option value="2º Círculo">2º Círculo</option>
                    <option value="3º Círculo">3º Círculo</option>
                    <option value="4º Círculo">4º Círculo</option>
                    <option value="5º+ Círculo">5º+ Círculo</option>
                  </select>
                  <input
                    type="text"
                    value={hbBonus}
                    onChange={(e) => setHbBonus(e.target.value)}
                    placeholder="Dano / Efeito (ex.: 8d6 fogo, CD 15 DES)"
                    aria-label="Efeito da Magia"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={hbAbilityCost}
                    onChange={(e) => setHbAbilityCost(e.target.value)}
                    placeholder="Custo (ex.: Ação Bônus · 1/descanso)"
                    aria-label="Custo da Habilidade"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                  <input
                    type="text"
                    value={hbBonus}
                    onChange={(e) => setHbBonus(e.target.value)}
                    placeholder="Efeito (ex.: +2d6 dano ou vantagem)"
                    aria-label="Efeito da Habilidade"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              )}
            </div>

            <textarea
              rows={2}
              value={hbDesc}
              onChange={(e) => setHbDesc(e.target.value)}
              placeholder={
                hbKind === 'villain'
                  ? 'Poderes, aparência e papel na trama (ex.: Feiticeiro imortal que busca o Olho de Thundera)...'
                  : hbKind === 'item'
                  ? 'Poderes e lore do item (ex.: Lâmina sagrada que brilha na presença do mal)...'
                  : hbKind === 'spell'
                  ? 'Descrição da magia, alcance e efeitos narrativos...'
                  : 'Descrição da habilidade/poder especial e quando pode ser usado...'
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
            />

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="add-homebrew-btn"
                disabled={!hbName.trim()}
                onClick={handleAddHomebrew}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar Homebrew à Campanha</span>
              </button>
            </div>
          </div>

          {homebrews.length > 0 && (
            <div className="space-y-2">
              {homebrews.map((hb) => (
                <div
                  key={hb.id}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-950/90 border border-slate-800"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          hb.kind === 'villain'
                            ? 'bg-rose-950/70 text-rose-300 border border-rose-700/50'
                            : hb.kind === 'item'
                            ? 'bg-amber-950/70 text-amber-300 border border-amber-700/50'
                            : hb.kind === 'spell'
                            ? 'bg-indigo-950/70 text-indigo-300 border border-indigo-700/50'
                            : 'bg-emerald-950/70 text-emerald-300 border border-emerald-700/50'
                        }`}
                      >
                        {hb.kind === 'villain'
                          ? 'Vilão'
                          : hb.kind === 'item'
                          ? 'Item'
                          : hb.kind === 'spell'
                          ? 'Magia'
                          : 'Habilidade'}
                      </span>
                      <span className="text-xs font-bold text-white">{hb.name}</span>
                      {hb.kind === 'villain' ? (
                        <span className="text-[11px] font-mono text-slate-400">
                          HP {hb.hp} · CA {hb.ac} · ND {hb.cr}
                        </span>
                      ) : hb.kind === 'item' ? (
                        <span className="text-[11px] text-amber-200/80">
                          {hb.rarity}
                          {hb.bonus ? ` · ${hb.bonus}` : ''}
                        </span>
                      ) : hb.kind === 'spell' ? (
                        <span className="text-[11px] text-indigo-200/80">
                          {hb.spellLevel}
                          {hb.bonus ? ` · ${hb.bonus}` : ''}
                        </span>
                      ) : (
                        <span className="text-[11px] text-emerald-200/80">
                          {hb.abilityCost}
                          {hb.bonus ? ` · ${hb.bonus}` : ''}
                        </span>
                      )}
                    </div>
                    {hb.description && (
                      <p className="text-xs text-slate-400">{hb.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveHomebrew(hb.id)}
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-900/60 text-slate-400 hover:text-rose-200 cursor-pointer shrink-0"
                    aria-label="Remover homebrew"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Step 2 — Style & Mode */}
        <section className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <h2 className="text-sm font-bold text-sky-400">{jt('wizardStep2')}</h2>

          {/* Style */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              {jt('wizardStyleLabel')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  {
                    id: 'roleplay',
                    icon: Drama,
                    title: jt('wizardStyleRoleplay'),
                    desc: jt('wizardStyleRoleplayDesc'),
                    activeCls: 'bg-purple-950/50 border-purple-500 text-white',
                    iconCls: 'text-purple-400',
                  },
                  {
                    id: 'balanced',
                    icon: Scale,
                    title: jt('wizardStyleBalanced'),
                    desc: jt('wizardStyleBalancedDesc'),
                    activeCls: 'bg-sky-950/50 border-sky-500 text-white',
                    iconCls: 'text-sky-400',
                  },
                  {
                    id: 'combat',
                    icon: Swords,
                    title: jt('wizardStyleCombat'),
                    desc: jt('wizardStyleCombatDesc'),
                    activeCls: 'bg-rose-950/50 border-rose-500 text-white',
                    iconCls: 'text-rose-400',
                  },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = style === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStyle(item.id)}
                    className={`p-4 rounded-xl border text-left space-y-1.5 cursor-pointer transition-all ${
                      active
                        ? item.activeCls
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <Icon className={`w-4 h-4 ${item.iconCls}`} />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-xs text-slate-400">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              {jt('wizardModeLabel')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('solo')}
                className={`p-4 rounded-xl border text-left flex items-start gap-3 cursor-pointer transition-all ${
                  mode === 'solo'
                    ? 'bg-sky-950/50 border-sky-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <User className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm">{jt('wizardSolo')}</div>
                  <p className="text-xs text-slate-400 mt-0.5">{jt('wizardSoloDesc')}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('group')}
                className={`p-4 rounded-xl border text-left flex items-start gap-3 cursor-pointer transition-all ${
                  mode === 'group'
                    ? 'bg-purple-950/50 border-purple-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Users className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm">{jt('wizardGroup')}</div>
                  <p className="text-xs text-slate-400 mt-0.5">{jt('wizardGroupDesc')}</p>
                </div>
              </button>
            </div>
          </div>

          {/* Starting Level & Initial Host Hero (Race & Class Selects) */}
          <div className="pt-2 border-t border-slate-800 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label
                  htmlFor="wizard-starting-level"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Nível Inicial da Campanha
                </label>
                <select
                  id="wizard-starting-level"
                  value={startingLevel}
                  onChange={(e) => {
                    const lv = Number(e.target.value) || 1;
                    setStartingLevel(lv);
                    setHostProgression(null);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                >
                  {Array.from({ length: 20 }, (_, i) => i + 1).map((lv) => (
                    <option key={lv} value={lv}>
                      Nível {lv}{' '}
                      {lv === 1
                        ? '(Iniciante)'
                        : lv === 3
                        ? '(Subclasses)'
                        : lv === 5
                        ? '(Tier 2)'
                        : lv === 11
                        ? '(Tier 3)'
                        : lv === 17
                        ? '(Tier 4)'
                        : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wizard-host-name"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Nome do Herói Principal
                </label>
                <input
                  id="wizard-host-name"
                  type="text"
                  value={hostHeroName}
                  onChange={(e) => setHostHeroName(e.target.value)}
                  placeholder="Nome do personagem"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label
                  htmlFor="wizard-protagonist-name"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Designar Protagonista <span className="text-slate-500 font-normal">(opcional)</span>
                </label>
                <input
                  id="wizard-protagonist-name"
                  type="text"
                  value={protagonistName}
                  onChange={(e) => setProtagonistName(e.target.value)}
                  placeholder={`Padrão: ${hostHeroName.trim() || user?.name || 'Criador da party'}`}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-slate-300">
                    Atributos Iniciais do Herói (FOR / DES / CON / INT / SAB / CAR)
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-slate-500">SRD 5.1 · Base 8–15</span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-full border ${
                        pointBuyRemaining === 0
                          ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                          : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                      }`}
                    >
                      {pointBuyRemaining} / 27 pts restantes
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {(
                    [
                      ['str', 'FOR'],
                      ['dex', 'DES'],
                      ['con', 'CON'],
                      ['int', 'INT'],
                      ['wis', 'SAB'],
                      ['cha', 'CAR'],
                    ] as const
                  ).map(([key, label]) => {
                    const val = customScores[key];
                    const mod = Math.floor((val - 10) / 2);
                    const canDec = val > 8;
                    const incCost =
                      val < 15
                        ? (SRD_POINT_BUY_COSTS[val + 1] ?? 99) - (SRD_POINT_BUY_COSTS[val] ?? 0)
                        : 99;
                    const canInc = val < 15 && pointBuyRemaining >= incCost;
                    return (
                      <div
                        key={key}
                        className="rounded-xl bg-slate-950 border border-slate-700 px-2 py-2 text-center"
                      >
                        <label
                          htmlFor={`wizard-attr-${key}`}
                          className="block text-[10px] font-bold tracking-wider text-slate-400 mb-1"
                        >
                          {label}
                        </label>
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            disabled={!canDec}
                            onClick={() => adjustSrdScore(key, -1)}
                            className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-bold text-white"
                          >
                            -
                          </button>
                          <span
                            id={`wizard-attr-${key}`}
                            className="text-sm font-bold text-white min-w-[1.5rem] text-center"
                          >
                            {val}
                          </span>
                          <button
                            type="button"
                            disabled={!canInc}
                            onClick={() => adjustSrdScore(key, 1)}
                            className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-bold text-white"
                          >
                            +
                          </button>
                        </div>
                        <div className="text-[10px] text-sky-400 font-semibold mt-1">
                          {mod >= 0 ? `+${mod}` : mod}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="wizard-host-race"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Raça do Herói
                </label>
                <select
                  id="wizard-host-race"
                  value={hostRace}
                  onChange={(e) => {
                    setHostRace(e.target.value);
                    setHostProgression(null);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                >
                  {SRD_RACES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {localizeSrdTerm(locale, 'race', r.id)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wizard-host-class"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Classe do Herói
                </label>
                <select
                  id="wizard-host-class"
                  value={hostClass}
                  onChange={(e) => {
                    const nextClass = e.target.value;
                    setHostClass(nextClass);
                    setHostProgression(null);
                    const preset = SRD_CLASS_RECOMMENDED_SCORES[nextClass.toLowerCase()];
                    if (preset) {
                      setCustomScores({ ...preset });
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                >
                  {Object.keys(SRD_CLASSES).map((cls) => (
                    <option key={cls} value={cls}>
                      {localizeSrdTerm(locale, 'class', cls)} (d{SRD_CLASSES[cls].hitDie})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {startingLevel > 1 && (
              <div className="p-3.5 rounded-xl bg-amber-950/35 border border-amber-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-amber-100 space-y-0.5">
                  <div className="font-bold">
                    Upagem de Classe Necessária — {localizeSrdTerm(locale, 'class', hostClass)} Nível {startingLevel}
                  </div>
                  <div className="text-[11px] text-amber-200/80">
                    {hostProgression && hostProgression.level === startingLevel
                      ? `Configurado: PV ${hostProgression.hp} · CA ${hostProgression.ac}${
                          hostProgression.subclass ? ` · ${hostProgression.subclass}` : ''
                        }`
                      : 'Configure subclasse, aumentos de atributo (ASI), estilo de luta e magias para este nível.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHostLevelUp(true)}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
                >
                  {hostProgression && hostProgression.level === startingLevel
                    ? 'Editar Upagem da Classe'
                    : `Configurar Upagem (Nv. ${startingLevel})`}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Step 3 — Review & Launch */}
        <section className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-amber-700/50 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              {jt('wizardStep3')}
            </h2>
            <span className="text-xs font-mono text-amber-200">
              {totalBalance} {jt('tokensUnit')}
            </span>
          </div>
          <p className="text-xs text-slate-300">{jt('wizardCostNotice')}</p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{submitting ? jt('wizardLaunching') : jt('wizardLaunchBtn')}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </section>
      </form>

      <ClassLevelUpModal
        key={`lvlup_${hostRace}_${hostClass}_${startingLevel}`}
        open={showHostLevelUp}
        heroName={hostHeroName}
        raceId={hostRace}
        classId={hostClass}
        targetLevel={startingLevel}
        locale={locale}
        onClose={() => setShowHostLevelUp(false)}
        onConfirm={(res) => {
          setHostProgression(res);
          setShowHostLevelUp(false);
        }}
      />
    </div>
  );
};
