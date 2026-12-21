import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  Trash2,
  ArrowLeft,
  Sparkles,
  Dices,
  Shield,
  Heart,
  Zap,
  Eye,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Check,
  Copy,
  X,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';
import { getAvatarsForRaceClass, type AvatarEntry } from '../data/avatarCatalog';
import { AvatarSprite } from '../components/AvatarSprite';
import {
  computeLv1ArmorClass,
  getClassSkillLimit,
  localizeAbility,
  localizeSrdTerm,
  type SrdAbilityKey,
} from '../data/srdI18n';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

type AbilityKey = SrdAbilityKey;

const ABILITY_KEYS: { key: AbilityKey }[] = [
  { key: 'strength' },
  { key: 'dexterity' },
  { key: 'constitution' },
  { key: 'intelligence' },
  { key: 'wisdom' },
  { key: 'charisma' },
];

const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;

const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

type GenerationMethod = 'standard_array' | 'point_buy' | 'rolled';

type AbilityScores = Record<AbilityKey, number>;

interface SrdRace {
  id: string;
  name: string;
  speed: number;
  size: string;
  darkvision: boolean;
  ability_bonuses: { ability: AbilityKey; bonus: number }[];
  traits: string[];
}

interface SrdClass {
  id: string;
  name: string;
  hit_die: number;
  primary_abilities: AbilityKey[];
  saving_throws: AbilityKey[];
  features: string[];
}

interface SrdBackground {
  id: string;
  name: string;
  skill_proficiencies: string[];
}

interface SrdAlignment {
  id: string;
  name: string;
}

interface SrdSkill {
  id: string;
  name: string;
  ability: AbilityKey;
}

interface SrdOptionsResponse {
  races: SrdRace[];
  classes: SrdClass[];
  backgrounds: SrdBackground[];
  alignments: SrdAlignment[];
  skills: SrdSkill[];
}

interface AvatarSelection {
  sheet_url: string;
  row: number;
  col: number;
  token_id?: string | null;
}

interface SavedCharacter {
  id: string;
  user_id: string;
  name: string;
  race: string;
  class: string;
  background: string;
  alignment: string;
  level: number;
  max_hp: number;
  current_hp: number;
  armor_class: number;
  initiative: number;
  proficiency_bonus: number;
  passive_perception: number;
  speed: number;
  size: string;
  darkvision: boolean;
  ability_scores: AbilityScores;
  ability_modifiers: AbilityScores;
  proficient_skills: string[];
  saving_throws: string[];
  racial_traits: string[];
  class_features: string[];
  avatar?: AvatarSelection | null;
  backstory?: string | null;
  created_at: string;
}

function calcModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

function formatMod(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

function roll4d6DropLowest(): number {
  const rolls = [
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1,
  ];
  rolls.sort((a, b) => a - b);
  return rolls[1] + rolls[2] + rolls[3];
}

function generateRolledSet(): AbilityScores {
  return {
    strength: roll4d6DropLowest(),
    dexterity: roll4d6DropLowest(),
    constitution: roll4d6DropLowest(),
    intelligence: roll4d6DropLowest(),
    wisdom: roll4d6DropLowest(),
    charisma: roll4d6DropLowest(),
  };
}

const DEFAULT_STANDARD_SCORES: AbilityScores = {
  strength: 15,
  dexterity: 14,
  constitution: 13,
  intelligence: 12,
  wisdom: 10,
  charisma: 8,
};

const DEFAULT_POINT_BUY_SCORES: AbilityScores = {
  strength: 8,
  dexterity: 8,
  constitution: 8,
  intelligence: 8,
  wisdom: 8,
  charisma: 8,
};


export const CharactersPage: React.FC = () => {
  const { token } = useAuthStore();
  const { locale, jt } = useJourneyI18n();

  const [view, setView] = useState<'list' | 'create' | 'summary'>('list');

  // List state
  const [characters, setCharacters] = useState<SavedCharacter[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [inspectedChar, setInspectedChar] = useState<SavedCharacter | null>(null);

  // SRD options state
  const [srd, setSrd] = useState<SrdOptionsResponse | null>(null);
  const [srdLoading, setSrdLoading] = useState(true);
  const [srdError, setSrdError] = useState<string | null>(null);

  // Creator form state
  const [name, setName] = useState('');
  const [raceId, setRaceId] = useState('human');
  const [classId, setClassId] = useState('fighter');
  const [backgroundId, setBackgroundId] = useState('acolyte');
  const [alignmentId, setAlignmentId] = useState('neutral_good');
  const [method, setMethod] = useState<GenerationMethod>('standard_array');
  const [baseScores, setBaseScores] = useState<AbilityScores>({ ...DEFAULT_STANDARD_SCORES });
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [backstory, setBackstory] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarEntry | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdCharacter, setCreatedCharacter] = useState<SavedCharacter | null>(null);

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }, [token]);

  const loadCharacters = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const res = await fetch(`${API_BASE}/api/characters`, { headers: authHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setListError(data.message || `HTTP ${res.status}`);
        setListLoading(false);
        return;
      }
      setCharacters(Array.isArray(data.characters) ? data.characters : []);
    } catch {
      setListError('Erro de conexão ao carregar personagens.');
    } finally {
      setListLoading(false);
    }
  }, [authHeaders]);

  const loadSrdOptions = useCallback(async () => {
    setSrdLoading(true);
    setSrdError(null);
    try {
      const res = await fetch(`${API_BASE}/api/srd/character-options`, {
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !Array.isArray(data.races)) {
        setSrdError('Não foi possível carregar opções do SRD 5e.');
        setSrdLoading(false);
        return;
      }
      setSrd(data as SrdOptionsResponse);
      if (data.races.length > 0) setRaceId(data.races[0].id);
      if (data.classes.length > 0) setClassId(data.classes[0].id);
      if (data.backgrounds.length > 0) setBackgroundId(data.backgrounds[0].id);
      if (data.alignments.length > 0) setAlignmentId(data.alignments[0].id);
    } catch {
      setSrdError('Erro de conexão ao carregar SRD 5e.');
    } finally {
      setSrdLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void loadCharacters();
    void loadSrdOptions();
  }, [loadCharacters, loadSrdOptions]);

  const selectedRace = useMemo(
    () => srd?.races.find((r) => r.id === raceId) ?? null,
    [srd, raceId]
  );

  const selectedClass = useMemo(
    () => srd?.classes.find((c) => c.id === classId) ?? null,
    [srd, classId]
  );

  const selectedBackground = useMemo(
    () => srd?.backgrounds.find((b) => b.id === backgroundId) ?? null,
    [srd, backgroundId]
  );

  const backgroundSkills = useMemo(
    () => selectedBackground?.skill_proficiencies ?? [],
    [selectedBackground]
  );

  const matchingAvatars = useMemo(
    () => getAvatarsForRaceClass(raceId, classId),
    [raceId, classId]
  );

  useEffect(() => {
    if (matchingAvatars.length === 0) return;
    setSelectedAvatar((prev) => {
      if (prev && matchingAvatars.some((a) => a.id === prev.id)) return prev;
      return matchingAvatars[0];
    });
  }, [matchingAvatars]);

  const racialBonusMap = useMemo(() => {
    const map: AbilityScores = {
      strength: 0,
      dexterity: 0,
      constitution: 0,
      intelligence: 0,
      wisdom: 0,
      charisma: 0,
    };
    if (selectedRace) {
      for (const b of selectedRace.ability_bonuses) {
        map[b.ability] = (map[b.ability] || 0) + b.bonus;
      }
    }
    return map;
  }, [selectedRace]);

  const maxClassSkills = useMemo(() => getClassSkillLimit(classId), [classId]);

  useEffect(() => {
    setSelectedSkills((prev) =>
      prev.filter((s) => !backgroundSkills.includes(s)).slice(0, maxClassSkills)
    );
  }, [maxClassSkills, backgroundSkills]);

  const finalScores = useMemo(() => {
    const out = { ...baseScores };
    for (const { key } of ABILITY_KEYS) {
      out[key] = baseScores[key] + (racialBonusMap[key] || 0);
    }
    return out;
  }, [baseScores, racialBonusMap]);

  const pointBuySpent = useMemo(() => {
    return ABILITY_KEYS.reduce(
      (sum, { key }) => sum + (POINT_BUY_COSTS[baseScores[key]] ?? 0),
      0
    );
  }, [baseScores]);

  const pointBuyRemaining = 27 - pointBuySpent;

  const handleMethodChange = (next: GenerationMethod) => {
    setMethod(next);
    setSubmitError(null);
    if (next === 'standard_array') {
      setBaseScores({ ...DEFAULT_STANDARD_SCORES });
    } else if (next === 'point_buy') {
      setBaseScores({ ...DEFAULT_POINT_BUY_SCORES });
    } else {
      setBaseScores(generateRolledSet());
    }
  };

  const handleStandardArraySwap = (targetKey: AbilityKey, newValue: number) => {
    setBaseScores((prev) => {
      const currentVal = prev[targetKey];
      if (currentVal === newValue) return prev;
      const donorKey = ABILITY_KEYS.find(
        ({ key }) => key !== targetKey && prev[key] === newValue
      )?.key;
      if (!donorKey) return { ...prev, [targetKey]: newValue };
      return {
        ...prev,
        [targetKey]: newValue,
        [donorKey]: currentVal,
      };
    });
  };

  const handlePointBuyDelta = (key: AbilityKey, delta: -1 | 1) => {
    setBaseScores((prev) => {
      const curr = prev[key];
      const next = curr + delta;
      if (next < 8 || next > 15) return prev;
      const diff = POINT_BUY_COSTS[next] - POINT_BUY_COSTS[curr];
      if (pointBuyRemaining - diff < 0) return prev;
      return { ...prev, [key]: next };
    });
  };

  const handleToggleSkill = (skillId: string) => {
    if (backgroundSkills.includes(skillId)) return;
    setSelectedSkills((prev) => {
      if (prev.includes(skillId)) return prev.filter((s) => s !== skillId);
      if (prev.length >= maxClassSkills) return prev;
      return [...prev, skillId];
    });
  };

  const handleCloneCharacter = (char: SavedCharacter) => {
    const targetRace = srd?.races.find((r) => r.id === char.race);
    const raceBonuses: AbilityScores = {
      strength: 0,
      dexterity: 0,
      constitution: 0,
      intelligence: 0,
      wisdom: 0,
      charisma: 0,
    };
    if (targetRace) {
      for (const b of targetRace.ability_bonuses) {
        raceBonuses[b.ability] = (raceBonuses[b.ability] || 0) + b.bonus;
      }
    }
    const bgSkills =
      srd?.backgrounds.find((b) => b.id === char.background)?.skill_proficiencies ?? [];
    const limit = getClassSkillLimit(char.class);
    setInspectedChar(null);
    setName(`${char.name} (${jt('charsCloneBtn')})`);
    setRaceId(char.race);
    setClassId(char.class);
    setBackgroundId(char.background);
    setAlignmentId(char.alignment);
    setMethod('rolled');
    setBaseScores({
      strength: Math.max(3, char.ability_scores.strength - raceBonuses.strength),
      dexterity: Math.max(3, char.ability_scores.dexterity - raceBonuses.dexterity),
      constitution: Math.max(3, char.ability_scores.constitution - raceBonuses.constitution),
      intelligence: Math.max(3, char.ability_scores.intelligence - raceBonuses.intelligence),
      wisdom: Math.max(3, char.ability_scores.wisdom - raceBonuses.wisdom),
      charisma: Math.max(3, char.ability_scores.charisma - raceBonuses.charisma),
    });
    setSelectedSkills(char.proficient_skills.filter((s) => !bgSkills.includes(s)).slice(0, limit));
    setBackstory(char.backstory ?? '');
    setSubmitError(null);
    setView('create');
  };

  const handleDeleteCharacter = async (id: string) => {
    setDeletingId(id);
    setListError(null);
    try {
      const res = await fetch(`${API_BASE}/api/characters/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) {
        setCharacters((prev) => prev.filter((c) => c.id !== id));
      } else {
        const data = await res.json().catch(() => ({}));
        setListError(data.message || `HTTP ${res.status}`);
      }
    } catch {
      setListError(jt('charsDeleteConnError'));
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const resetCreatorForm = () => {
    setName('');
    setBackstory('');
    setSelectedSkills([]);
    setMethod('standard_array');
    setBaseScores({ ...DEFAULT_STANDARD_SCORES });
    setSubmitError(null);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setSubmitError(jt('charsNameRequiredError'));
      return;
    }
    if (method === 'point_buy' && pointBuyRemaining !== 0) {
      setSubmitError(jt('charsPointBuyRemainingError'));
      return;
    }

    setSubmitting(true);
    try {
      const mergedSkills = Array.from(new Set([...backgroundSkills, ...selectedSkills]));
      const payload = {
        name: trimmedName,
        race: raceId,
        class: classId,
        background: backgroundId,
        alignment: alignmentId,
        ability_scores: baseScores,
        generation_method: method,
        proficient_skills: mergedSkills,
        avatar: selectedAvatar
          ? {
              sheet_url: selectedAvatar.sheetUrl,
              row: selectedAvatar.row,
              col: selectedAvatar.col,
              token_id: selectedAvatar.id,
            }
          : null,
        backstory: backstory.trim() || null,
      };

      const res = await fetch(`${API_BASE}/api/characters`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.message || `HTTP ${res.status}`);
        setSubmitting(false);
        return;
      }

      const saved = data as SavedCharacter;
      setCreatedCharacter(saved);
      setCharacters((prev) => [saved, ...prev]);
      setView('summary');
    } catch {
      setSubmitError(jt('charsSaveConnError'));
    } finally {
      setSubmitting(false);
    }
  };

  const previewMaxHp = useMemo(() => {
    const hitDie = selectedClass?.hit_die ?? 10;
    const conMod = calcModifier(finalScores.constitution);
    return Math.max(1, hitDie + conMod);
  }, [selectedClass, finalScores.constitution]);

  const previewAc = useMemo(
    () =>
      computeLv1ArmorClass(
        classId,
        finalScores.dexterity,
        finalScores.constitution,
        finalScores.wisdom
      ),
    [classId, finalScores.dexterity, finalScores.constitution, finalScores.wisdom]
  );

  const previewInitiative = calcModifier(finalScores.dexterity);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{jt('charsTitle')}</h1>
          <p className="text-sm text-slate-400 mt-1">{jt('charsSubtitle')}</p>
        </div>
        {view === 'list' ? (
          <button
            type="button"
            onClick={() => {
              resetCreatorForm();
              setView('create');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm shadow-lg shadow-sky-900/30 cursor-pointer transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            <span>{jt('charsCreateBtn')}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setView('list')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{jt('charsBackToList')}</span>
          </button>
        )}
      </div>

      {/* LIST VIEW */}
      {view === 'list' && (
        <>
          {listError && (
            <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{listError}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadCharacters()}
                className="px-3 py-1 rounded-lg bg-rose-900/60 hover:bg-rose-800/60 text-xs font-semibold cursor-pointer"
              >
                {jt('hubRetry')}
              </button>
            </div>
          )}

          {listLoading ? (
            <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
              {jt('charsLoading')}
            </div>
          ) : characters.length === 0 ? (
            <div className="p-12 rounded-2xl bg-slate-900 border border-dashed border-slate-700 text-center space-y-4">
              <p className="text-sm text-slate-400">{jt('charsEmpty')}</p>
              <button
                type="button"
                onClick={() => {
                  resetCreatorForm();
                  setView('create');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>{jt('charsCreateBtn')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {characters.map((char) => (
                <div
                  key={char.id}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-3.5">
                      <AvatarSprite
                        sheetUrl={char.avatar?.sheet_url}
                        row={char.avatar?.row}
                        col={char.avatar?.col}
                        size="lg"
                        className="rounded-xl"
                        name={char.name}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-white text-base truncate">{char.name}</h3>
                          <span className="px-2 py-0.5 rounded bg-sky-950/70 border border-sky-700/50 text-sky-300 font-mono text-[10px] shrink-0">
                            {jt('charsLevelAbbr')} {char.level}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {localizeSrdTerm(locale, 'race', char.race)} ·{' '}
                          {localizeSrdTerm(locale, 'class', char.class)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {localizeSrdTerm(locale, 'background', char.background)} ·{' '}
                          {localizeSrdTerm(locale, 'alignment', char.alignment)}
                        </p>
                      </div>
                    </div>

                    {/* Combat Vitals */}
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                        <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                          <Heart className="w-3 h-3 text-rose-400" /> HP
                        </div>
                        <div className="text-sm font-bold text-white font-mono">{char.max_hp}</div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                        <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                          <Shield className="w-3 h-3 text-sky-400" /> {jt('charsAcLabel')}
                        </div>
                        <div className="text-sm font-bold text-white font-mono">
                          {char.armor_class}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                        <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                          <Zap className="w-3 h-3 text-amber-400" /> {jt('charsInitLabel')}
                        </div>
                        <div className="text-sm font-bold text-white font-mono">
                          {formatMod(char.initiative)}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                        <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                          <Eye className="w-3 h-3 text-emerald-400" /> PP
                        </div>
                        <div className="text-sm font-bold text-white font-mono">
                          {char.passive_perception}
                        </div>
                      </div>
                    </div>

                    {/* Ability Scores Mini Grid */}
                    <div className="grid grid-cols-6 gap-1.5 text-center">
                      {ABILITY_KEYS.map(({ key }) => (
                        <div
                          key={key}
                          className="py-1.5 px-1 rounded-lg bg-slate-950/80 border border-slate-800/80"
                        >
                          <div className="text-[9px] text-slate-500 font-bold">
                            {localizeAbility(locale, key).short}
                          </div>
                          <div className="text-xs font-bold text-white font-mono">
                            {char.ability_scores[key]}
                          </div>
                          <div className="text-[10px] text-sky-400 font-mono">
                            {formatMod(char.ability_modifiers[key])}
                          </div>
                        </div>
                      ))}
                    </div>

                    {char.proficient_skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {char.proficient_skills.slice(0, 5).map((sk) => (
                          <span
                            key={sk}
                            className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]"
                          >
                            {localizeSrdTerm(locale, 'skill', sk)}
                          </span>
                        ))}
                        {char.proficient_skills.length > 5 && (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                            +{char.proficient_skills.length - 5}
                          </span>
                        )}
                      </div>
                    )}

                    {char.backstory && (
                      <p className="text-xs text-slate-400 line-clamp-2 italic">
                        “{char.backstory}”
                      </p>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] text-slate-500">
                      {jt('charsSpeed')}: {char.speed}ft{' '}
                      {char.darkvision ? `· ${jt('charsDarkvision')}` : ''}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInspectedChar(char)}
                        className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        title={jt('charsInspectBtn')}
                      >
                        <Eye className="w-3.5 h-3.5 text-sky-400" />
                        <span>{jt('charsInspectBtn')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCloneCharacter(char)}
                        className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        title={jt('charsCloneBtn')}
                      >
                        <Copy className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{jt('charsCloneBtn')}</span>
                      </button>
                      {confirmDeleteId === char.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deletingId === char.id}
                            onClick={() => void handleDeleteCharacter(char.id)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                          >
                            {deletingId === char.id ? '...' : jt('charsDeleteBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                          >
                            {jt('cancel')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(char.id)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-200 cursor-pointer transition-colors"
                          title={jt('charsDeleteBtn')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* CREATE VIEW */}
      {view === 'create' && (
        <>
          {srdLoading ? (
            <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
              {jt('loading')}
            </div>
          ) : srdError || !srd ? (
            <div className="p-6 rounded-2xl bg-rose-950/50 border border-rose-700/60 text-rose-200 text-sm flex items-center justify-between gap-3">
              <span>{srdError || 'SRD unavailable'}</span>
              <button
                type="button"
                onClick={() => void loadSrdOptions()}
                className="px-3 py-1.5 rounded-lg bg-rose-900/70 hover:bg-rose-800 text-xs font-bold cursor-pointer"
              >
                {jt('hubRetry')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleCreateSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Columns: Builder Steps */}
              <div className="lg:col-span-2 space-y-6">
                {submitError && (
                  <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Identity & Lineage */}
                <section className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                  <h2 className="text-sm font-bold text-sky-400">{jt('charsStepIdentity')}</h2>

                  <div>
                    <label htmlFor="char-name-input" className="block text-xs text-slate-300 mb-1">
                      {jt('charsNameLabel')} *
                    </label>
                    <input
                      id="char-name-input"
                      name="characterName"
                      type="text"
                      required
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={jt('charsNamePlaceholder')}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="char-race-select" className="block text-xs text-slate-300 mb-1">
                        {jt('charsRaceLabel')}
                      </label>
                      <select
                        id="char-race-select"
                        name="race"
                        value={raceId}
                        onChange={(e) => setRaceId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                      >
                        {srd.races.map((r) => (
                          <option key={r.id} value={r.id}>
                            {localizeSrdTerm(locale, 'race', r.id, r.name)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="char-class-select" className="block text-xs text-slate-300 mb-1">
                        {jt('charsClassLabel')}
                      </label>
                      <select
                        id="char-class-select"
                        name="characterClass"
                        value={classId}
                        onChange={(e) => setClassId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                      >
                        {srd.classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {localizeSrdTerm(locale, 'class', c.id, c.name)} (d{c.hit_die})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="char-bg-select" className="block text-xs text-slate-300 mb-1">
                        {jt('charsBackgroundLabel')}
                      </label>
                      <select
                        id="char-bg-select"
                        name="background"
                        value={backgroundId}
                        onChange={(e) => setBackgroundId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                      >
                        {srd.backgrounds.map((b) => (
                          <option key={b.id} value={b.id}>
                            {localizeSrdTerm(locale, 'background', b.id, b.name)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="char-align-select" className="block text-xs text-slate-300 mb-1">
                        {jt('charsAlignmentLabel')}
                      </label>
                      <select
                        id="char-align-select"
                        name="alignment"
                        value={alignmentId}
                        onChange={(e) => setAlignmentId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                      >
                        {srd.alignments.map((a) => (
                          <option key={a.id} value={a.id}>
                            {localizeSrdTerm(locale, 'alignment', a.id, a.name)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>

                {/* Ability Scores Distribution */}
                <section className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-bold text-sky-400">{jt('charsAttributesTitle')}</h2>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'standard_array', label: jt('charsMethodStandard') },
                          { id: 'point_buy', label: jt('charsMethodPointBuy') },
                          { id: 'rolled', label: jt('charsMethodRolled') },
                        ] as { id: GenerationMethod; label: string }[]
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleMethodChange(m.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border transition-colors ${
                            method === m.id
                              ? 'bg-sky-600 border-sky-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {method === 'point_buy' && (
                    <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                      <span className="text-slate-300">{jt('charsPointsRemaining')}:</span>
                      <span
                        className={`font-mono font-bold ${
                          pointBuyRemaining === 0 ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {pointBuyRemaining} / 27
                      </span>
                    </div>
                  )}

                  {method === 'rolled' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setBaseScores(generateRolledSet())}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-950/70 hover:bg-purple-900/70 border border-purple-700/60 text-purple-200 text-xs font-bold cursor-pointer"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>{jt('charsRollAgain')}</span>
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ABILITY_KEYS.map(({ key }) => {
                      const abilityMeta = localizeAbility(locale, key);
                      const base = baseScores[key];
                      const bonus = racialBonusMap[key] || 0;
                      const finalVal = base + bonus;
                      const mod = calcModifier(finalVal);
                      return (
                        <div
                          key={key}
                          className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-xs font-bold text-white">
                              {abilityMeta.short}{' '}
                              <span className="text-slate-400 font-normal text-[11px]">
                                · {abilityMeta.name}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2 font-mono">
                              <span>
                                {jt('charsBaseLabel')}: {base}
                              </span>
                              {bonus > 0 && (
                                <span className="text-emerald-400 font-bold">+{bonus}</span>
                              )}
                              <span className="text-sky-300 font-bold">
                                → {finalVal} ({formatMod(mod)})
                              </span>
                            </div>
                          </div>

                          {method === 'standard_array' ? (
                            <select
                              value={base}
                              onChange={(e) =>
                                handleStandardArraySwap(key, Number(e.target.value))
                              }
                              aria-label={abilityMeta.short}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono font-bold text-white"
                            >
                              {STANDARD_ARRAY.map((val) => (
                                <option key={val} value={val}>
                                  {val}
                                </option>
                              ))}
                            </select>
                          ) : method === 'point_buy' ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={base <= 8}
                                onClick={() => handlePointBuyDelta(key, -1)}
                                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-bold cursor-pointer"
                              >
                                -
                              </button>
                              <span className="w-7 text-center font-mono font-bold text-sm text-white">
                                {base}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  base >= 15 ||
                                  pointBuyRemaining <
                                    (POINT_BUY_COSTS[base + 1] ?? 99) -
                                      (POINT_BUY_COSTS[base] ?? 0)
                                }
                                onClick={() => handlePointBuyDelta(key, 1)}
                                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setBaseScores((prev) => ({
                                    ...prev,
                                    [key]: roll4d6DropLowest(),
                                  }))
                                }
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                                title={jt('charsRollAgain')}
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-8 text-center font-mono font-bold text-sm text-white">
                                {base}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Visual Avatar Selector */}
                <section className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div>
                    <h2 className="text-sm font-bold text-sky-400">{jt('charsAvatarTitle')}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">{jt('charsAvatarHint')}</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {matchingAvatars.map((av) => {
                      const isSelected = selectedAvatar?.id === av.id;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setSelectedAvatar(av)}
                          className={`p-2 rounded-xl border text-center flex flex-col items-center gap-2 cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-sky-950/60 border-sky-400 ring-2 ring-sky-500/40'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <AvatarSprite
                            sheetUrl={av.sheetUrl}
                            row={av.row}
                            col={av.col}
                            size="lg"
                            className="rounded-xl"
                            name={av.name}
                          />
                          <span className="text-[10px] text-slate-300 leading-tight line-clamp-2">
                            {av.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Skills */}
                <section className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-sky-400">{jt('charsSkillsTitle')}</h2>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                          selectedSkills.length >= maxClassSkills
                            ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                            : 'bg-sky-950/60 border-sky-700/60 text-sky-300'
                        }`}
                      >
                        {jt('charsSkillsLimitLabel')}: {selectedSkills.length}/{maxClassSkills}
                      </span>
                    </div>
                    <span className="text-[11px] text-emerald-400">
                      {jt('charsSkillsBackgroundNote')}:{' '}
                      {backgroundSkills.map((s) => localizeSrdTerm(locale, 'skill', s)).join(', ') || '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {srd.skills.map((sk) => {
                      const fromBg = backgroundSkills.includes(sk.id);
                      const checked = fromBg || selectedSkills.includes(sk.id);
                      const atLimit = !fromBg && !checked && selectedSkills.length >= maxClassSkills;
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          disabled={fromBg || atLimit}
                          onClick={() => handleToggleSkill(sk.id)}
                          className={`px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                            fromBg
                              ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200 cursor-default'
                              : checked
                                ? 'bg-sky-950/50 border-sky-500 text-white cursor-pointer'
                                : atLimit
                                  ? 'bg-slate-950/50 border-slate-800/60 text-slate-600 opacity-50 cursor-not-allowed'
                                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 cursor-pointer'
                          }`}
                        >
                          <span className="truncate">
                            {localizeSrdTerm(locale, 'skill', sk.id, sk.name)}{' '}
                            <span className="text-[10px] opacity-60 uppercase">
                              ({localizeAbility(locale, sk.ability).short})
                            </span>
                          </span>
                          {checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Backstory */}
                <section className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="char-backstory-input" className="text-sm font-bold text-sky-400">
                      {jt('charsBackstoryTitle')}
                    </label>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {backstory.length}/4000
                    </span>
                  </div>
                  <textarea
                    id="char-backstory-input"
                    name="backstory"
                    rows={4}
                    maxLength={4000}
                    value={backstory}
                    onChange={(e) => setBackstory(e.target.value)}
                    placeholder={jt('charsBackstoryPlaceholder')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </section>
              </div>

              {/* Right Column: Live Deterministic Preview + Save */}
              <aside className="space-y-4">
                <div className="p-5 rounded-2xl bg-slate-900 border border-sky-700/50 space-y-4 lg:sticky lg:top-6">
                  <div className="flex items-center gap-3">
                    <AvatarSprite
                      sheetUrl={selectedAvatar?.sheetUrl}
                      row={selectedAvatar?.row}
                      col={selectedAvatar?.col}
                      size="lg"
                      className="rounded-xl"
                      name={name || 'Hero'}
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                        {jt('charsDerivedPreview')}
                      </div>
                      <h3 className="font-bold text-white text-base truncate">
                        {name.trim() || jt('charsUnnamedHero')}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {selectedRace ? localizeSrdTerm(locale, 'race', selectedRace.id, selectedRace.name) : ''} ·{' '}
                        {selectedClass ? localizeSrdTerm(locale, 'class', selectedClass.id, selectedClass.name) : ''}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">HP</div>
                      <div className="text-base font-bold text-rose-400 font-mono">
                        {previewMaxHp}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">{jt('charsAcLabel')}</div>
                      <div className="text-base font-bold text-sky-400 font-mono">
                        {previewAc}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">{jt('charsHitDie')}</div>
                      <div className="text-base font-bold text-white font-mono">
                        d{selectedClass?.hit_die ?? 10}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">{jt('charsInitLabel')}</div>
                      <div className="text-base font-bold text-amber-300 font-mono">
                        {formatMod(previewInitiative)}
                      </div>
                    </div>
                  </div>

                  {selectedRace && (
                    <div className="text-xs space-y-1.5 pt-2 border-t border-slate-800">
                      <div className="flex justify-between text-slate-300">
                        <span>{jt('charsSpeed')}:</span>
                        <span className="font-mono">{selectedRace.speed} ft</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>{jt('charsDarkvision')}:</span>
                        <span className="font-mono">{selectedRace.darkvision ? '60 ft' : '—'}</span>
                      </div>
                      {selectedRace.traits.length > 0 && (
                        <div>
                          <div className="text-[11px] font-bold text-slate-400 mt-2 mb-1">
                            {jt('charsRacialTraits')}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {selectedRace.traits.map((t) => (
                              <span
                                key={t}
                                className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {selectedClass && (
                    <div className="text-xs space-y-1.5 pt-2 border-t border-slate-800">
                      <div className="text-[11px] font-bold text-slate-400">
                        {jt('charsSavingThrows')}:{' '}
                        <span className="text-sky-300 uppercase">
                          {selectedClass.saving_throws
                            .map((s) => localizeAbility(locale, s).short)
                            .join(', ')}
                        </span>
                      </div>
                      {selectedClass.features.length > 0 && (
                        <div>
                          <div className="text-[11px] font-bold text-slate-400 mt-2 mb-1">
                            {jt('charsClassFeatures')}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {selectedClass.features.map((f) => (
                              <span
                                key={f}
                                className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || (method === 'point_buy' && pointBuyRemaining !== 0)}
                    className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{submitting ? jt('charsSaving') : jt('charsSaveBtn')}</span>
                  </button>
                </div>
              </aside>
            </form>
          )}
        </>
      )}

      {/* DETERMINISTIC SUMMARY VIEW */}
      {view === 'summary' && createdCharacter && (
        <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl bg-slate-900 border border-emerald-600/60 space-y-6 shadow-2xl">
          <div className="flex items-center gap-3 text-emerald-400">
            <CheckCircle2 className="w-6 h-6 shrink-0" />
            <h2 className="text-xl font-extrabold text-white">{jt('charsSavedSuccessTitle')}</h2>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
            <AvatarSprite
              sheetUrl={createdCharacter.avatar?.sheet_url}
              row={createdCharacter.avatar?.row}
              col={createdCharacter.avatar?.col}
              size="lg"
              className="rounded-xl w-20 h-20"
              name={createdCharacter.name}
            />
            <div>
              <h3 className="text-lg font-bold text-white">{createdCharacter.name}</h3>
              <p className="text-sm text-slate-400">
                {localizeSrdTerm(locale, 'race', createdCharacter.race)} ·{' '}
                {localizeSrdTerm(locale, 'class', createdCharacter.class)} ({jt('charsLevelAbbr')}{' '}
                {createdCharacter.level})
              </p>
              <p className="text-xs text-slate-500">
                {localizeSrdTerm(locale, 'background', createdCharacter.background)} ·{' '}
                {localizeSrdTerm(locale, 'alignment', createdCharacter.alignment)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">HP</div>
              <div className="text-lg font-bold text-rose-400 font-mono">
                {createdCharacter.max_hp}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">{jt('charsAcLabel')}</div>
              <div className="text-lg font-bold text-sky-400 font-mono">
                {createdCharacter.armor_class}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">{jt('charsInitLabel')}</div>
              <div className="text-lg font-bold text-amber-300 font-mono">
                {formatMod(createdCharacter.initiative)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">{jt('charsPassivePercLabel')}</div>
              <div className="text-lg font-bold text-emerald-400 font-mono">
                {createdCharacter.passive_perception}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
            {ABILITY_KEYS.map(({ key }) => (
              <div key={key} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-500 font-bold">
                  {localizeAbility(locale, key).short}
                </div>
                <div className="text-base font-bold text-white font-mono">
                  {createdCharacter.ability_scores[key]}
                </div>
                <div className="text-xs text-sky-400 font-mono">
                  {formatMod(createdCharacter.ability_modifiers[key])}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setView('list')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm cursor-pointer"
            >
              {jt('charsBackToList')}
            </button>
            <button
              type="button"
              onClick={() => {
                resetCreatorForm();
                setView('create');
              }}
              className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
            >
              {jt('charsCreateAnother')}
            </button>
          </div>
        </div>
      )}

      {/* INSPECT SHEET MODAL */}
      {inspectedChar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={inspectedChar.name}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-slate-900 border border-sky-700/60 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <AvatarSprite
                  sheetUrl={inspectedChar.avatar?.sheet_url}
                  row={inspectedChar.avatar?.row}
                  col={inspectedChar.avatar?.col}
                  size="lg"
                  className="rounded-xl"
                  name={inspectedChar.name}
                />
                <div className="min-w-0">
                  <h2 className="text-xl font-extrabold text-white truncate">
                    {inspectedChar.name}
                  </h2>
                  <p className="text-xs text-slate-300">
                    {localizeSrdTerm(locale, 'race', inspectedChar.race)} ·{' '}
                    {localizeSrdTerm(locale, 'class', inspectedChar.class)} ({jt('charsLevelAbbr')}{' '}
                    {inspectedChar.level})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {localizeSrdTerm(locale, 'background', inspectedChar.background)} ·{' '}
                    {localizeSrdTerm(locale, 'alignment', inspectedChar.alignment)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedChar(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label={jt('charsInspectCloseBtn')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">HP</div>
                <div className="text-base font-bold text-rose-400 font-mono">
                  {inspectedChar.current_hp}/{inspectedChar.max_hp}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">{jt('charsAcLabel')}</div>
                <div className="text-base font-bold text-sky-400 font-mono">
                  {inspectedChar.armor_class}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">{jt('charsInitLabel')}</div>
                <div className="text-base font-bold text-amber-300 font-mono">
                  {formatMod(inspectedChar.initiative)}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">{jt('charsPassivePercLabel')}</div>
                <div className="text-base font-bold text-emerald-400 font-mono">
                  {inspectedChar.passive_perception}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
              {ABILITY_KEYS.map(({ key }) => (
                <div key={key} className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 font-bold">
                    {localizeAbility(locale, key).short}
                  </div>
                  <div className="text-sm font-bold text-white font-mono">
                    {inspectedChar.ability_scores[key]}
                  </div>
                  <div className="text-[11px] text-sky-400 font-mono">
                    {formatMod(inspectedChar.ability_modifiers[key])}
                  </div>
                </div>
              ))}
            </div>

            {inspectedChar.proficient_skills.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-400">{jt('charsSkillsTitle')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {inspectedChar.proficient_skills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs"
                    >
                      {localizeSrdTerm(locale, 'skill', sk)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(inspectedChar.racial_traits.length > 0 || inspectedChar.class_features.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {inspectedChar.racial_traits.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-slate-400">{jt('charsRacialTraits')}</div>
                    <div className="flex flex-wrap gap-1">
                      {inspectedChar.racial_traits.map((t) => (
                        <span key={t} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {inspectedChar.class_features.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-slate-400">{jt('charsClassFeatures')}</div>
                    <div className="flex flex-wrap gap-1">
                      {inspectedChar.class_features.map((f) => (
                        <span key={f} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {inspectedChar.backstory && (
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-xs font-bold text-slate-400">{jt('charsBackstoryTitle')}</div>
                <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                  {inspectedChar.backstory}
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => handleCloneCharacter(inspectedChar)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{jt('charsCloneBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => setInspectedChar(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                {jt('charsInspectCloseBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
