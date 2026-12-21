import React, { useMemo, useState } from 'react';
import {
  X,
  Shield,
  Heart,
  Sparkles,
  Swords,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Dices,
} from 'lucide-react';
import {
  SRD_CLASSES,
  computeHeroProgressionStats,
  computeSpellSlotsForLevel,
  normalizeClassId,
  normalizeRaceId,
  type AbilityKey,
  type AsiChoice,
  type HeroProgressionConfig,
} from '../data/srdClassProgression';
import { localizeSrdTerm } from '../data/srdI18n';
import type { Locale } from '../i18n/translations';

export interface SubclassOverride {
  parent_class?: string;
  replaces?: string | null;
  name: string;
  description?: string;
  special_ability?: string;
}

interface ClassLevelUpModalProps {
  open: boolean;
  heroName: string;
  raceId: string;
  classId: string;
  targetLevel: number;
  locale: Locale;
  initialConfig?: Partial<HeroProgressionConfig>;
  subclassOverrides?: SubclassOverride[];
  onClose: () => void;
  onConfirm: (result: ReturnType<typeof computeHeroProgressionStats>) => void;
}

const ABILITY_KEYS: AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

export const ClassLevelUpModal: React.FC<ClassLevelUpModalProps> = ({
  open,
  heroName,
  raceId,
  classId,
  targetLevel,
  locale,
  initialConfig,
  subclassOverrides = [],
  onClose,
  onConfirm,
}) => {
  const normClass = normalizeClassId(classId);
  const normRace = normalizeRaceId(raceId);
  const classMeta = SRD_CLASSES[normClass] ?? SRD_CLASSES.fighter;
  const effectiveLevel = Math.max(1, Math.min(20, targetLevel));

  const [stepLevel, setStepLevel] = useState<number>(1);
  const [hpPerLevelRolls, setHpPerLevelRolls] = useState<Record<number, number>>(
    () => initialConfig?.hpPerLevelRolls ?? {}
  );

  const mergedSubclasses = useMemo(() => {
    const base = [...classMeta.subclasses];
    const matchingOverrides = subclassOverrides.filter(
      (ov) => ov.parent_class && normalizeClassId(ov.parent_class) === normClass
    );
    for (const ov of matchingOverrides) {
      const entry = {
        id: `override_${ov.name.toLowerCase().replace(/\s+/g, '_')}`,
        name: `${ov.name} (Campanha)`,
        description:
          ov.description ||
          ov.special_ability ||
          'Subclasse/patrono especial integrado à premissa da campanha.',
      };
      if (ov.replaces) {
        const idx = base.findIndex((s) =>
          s.name.toLowerCase().includes(ov.replaces!.toLowerCase())
        );
        if (idx >= 0) {
          base[idx] = entry;
          continue;
        }
      }
      base.unshift(entry);
    }
    return base;
  }, [classMeta.subclasses, normClass, subclassOverrides]);

  const unlockedAsiLevels = useMemo(
    () => classMeta.asiLevels.filter((lv) => lv <= effectiveLevel),
    [classMeta.asiLevels, effectiveLevel]
  );

  const [subclass, setSubclass] = useState<string>(
    initialConfig?.subclass || mergedSubclasses[0]?.name || ''
  );
  const [fightingStyle, setFightingStyle] = useState<string>(
    initialConfig?.fightingStyle || classMeta.fightingStyles?.[0] || ''
  );
  const [asiChoices, setAsiChoices] = useState<AsiChoice[]>(() =>
    unlockedAsiLevels.map((lv) => {
      const existing = initialConfig?.asiChoices?.find((a) => a.level === lv);
      return (
        existing ?? {
          level: lv,
          mode: 'plus2',
          primary: classMeta.primaryOrder[0],
          secondary: classMeta.primaryOrder[1],
        }
      );
    })
  );
  const [selectedSpells, setSelectedSpells] = useState<string[]>(() => {
    if (initialConfig?.selectedSpells?.length) return initialConfig.selectedSpells;
    if (!classMeta.spellListByCircle) return [];
    const maxCircle = Math.max(
      0,
      ...Object.keys(computeSpellSlotsForLevel(classMeta.casterType, effectiveLevel)).map(Number)
    );
    const defaults: string[] = [];
    for (let c = 0; c <= Math.min(5, maxCircle); c++) {
      const list = classMeta.spellListByCircle[c] ?? [];
      defaults.push(...list.slice(0, 2));
    }
    return defaults;
  });

  // Cumulative stats at the currently inspected stepLevel
  const stepStats = useMemo(
    () =>
      computeHeroProgressionStats({
        raceId: normRace,
        classId: normClass,
        level: stepLevel,
        subclass,
        fightingStyle,
        asiChoices,
        selectedSpells,
        hpMethod: 'average',
        hpPerLevelRolls,
      }),
    [
      normRace,
      normClass,
      stepLevel,
      subclass,
      fightingStyle,
      asiChoices,
      selectedSpells,
      hpPerLevelRolls,
    ]
  );

  // Final stats at targetLevel (to submit on confirm)
  const finalStats = useMemo(
    () =>
      computeHeroProgressionStats({
        raceId: normRace,
        classId: normClass,
        level: effectiveLevel,
        subclass,
        fightingStyle,
        asiChoices,
        selectedSpells,
        hpMethod: 'average',
        hpPerLevelRolls,
      }),
    [
      normRace,
      normClass,
      effectiveLevel,
      subclass,
      fightingStyle,
      asiChoices,
      selectedSpells,
      hpPerLevelRolls,
    ]
  );

  if (!open) return null;

  const conModAtStep = Math.floor((stepStats.scores.CON - 10) / 2);
  const stepAverageDie = classMeta.hitDie / 2 + 1;
  const stepCustomRoll = hpPerLevelRolls[stepLevel];
  const stepHpGain =
    stepLevel === 1
      ? Math.max(1, classMeta.hitDie + conModAtStep)
      : Math.max(1, (stepCustomRoll ?? stepAverageDie) + conModAtStep);

  const stepFeatures = classMeta.featuresByLevel[stepLevel] ?? [];
  const isSubclassStep = stepLevel === classMeta.subclassLevel;
  const isFightingStyleStep =
    Boolean(classMeta.fightingStyleLevel) && stepLevel === classMeta.fightingStyleLevel;
  const currentAsi = asiChoices.find((a) => a.level === stepLevel);

  const currStepSlots = computeSpellSlotsForLevel(classMeta.casterType, stepLevel);
  const currMaxCircle = Math.max(0, ...Object.keys(currStepSlots).map(Number));

  const rollHitDieForStep = () => {
    const rolled = Math.floor(Math.random() * classMeta.hitDie) + 1;
    setHpPerLevelRolls((prev) => ({ ...prev, [stepLevel]: rolled }));
  };

  const resetHitDieToAverage = () => {
    setHpPerLevelRolls((prev) => {
      const next = { ...prev };
      delete next[stepLevel];
      return next;
    });
  };

  const updateAsi = (level: number, patch: Partial<AsiChoice>) => {
    setAsiChoices((prev) =>
      prev.map((item) => (item.level === level ? { ...item, ...patch } : item))
    );
  };

  const toggleSpell = (spellName: string) => {
    setSelectedSpells((prev) =>
      prev.includes(spellName)
        ? prev.filter((s) => s !== spellName)
        : [...prev, spellName]
    );
  };

  const hasDecisionAtLevel = (lv: number) =>
    lv === classMeta.subclassLevel ||
    lv === classMeta.fightingStyleLevel ||
    classMeta.asiLevels.includes(lv);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Evolução Nível por Nível"
    >
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-5 py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold">
                  Passo {stepLevel} de {effectiveLevel}
                </span>
                <h2 className="text-base font-extrabold text-white">
                  Evolução Nível por Nível — {heroName || 'Herói'}
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {localizeSrdTerm(locale, 'race', normRace)} ·{' '}
                {localizeSrdTerm(locale, 'class', normClass)} (d{classMeta.hitDie} · Proficiência +
                {stepStats.proficiencyBonus})
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Stepper Pills: Nv 1 .. Nv N */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {Array.from({ length: effectiveLevel }, (_, i) => i + 1).map((lv) => {
              const active = lv === stepLevel;
              const visited = lv < stepLevel;
              const hasChoice = hasDecisionAtLevel(lv);
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setStepLevel(lv)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0 cursor-pointer transition-colors flex items-center gap-1 ${
                    active
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : visited
                      ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-300'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <span>Nv.{lv}</span>
                  {hasChoice && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        active ? 'bg-slate-950' : 'bg-amber-400'
                      }`}
                      title="Escolha de classe neste nível"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5 space-y-4 flex-1">
          {/* Cumulative Snapshot at stepLevel */}
          <section className="grid grid-cols-3 sm:grid-cols-9 gap-2">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 col-span-1">
              <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
                <Heart className="w-3 h-3 text-rose-400" /> PV
              </div>
              <div className="text-base font-extrabold text-white">{stepStats.hp}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 col-span-1">
              <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
                <Shield className="w-3 h-3 text-sky-400" /> CA
              </div>
              <div className="text-base font-extrabold text-white">{stepStats.ac}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 col-span-1">
              <div className="text-[10px] uppercase text-slate-400">Prof.</div>
              <div className="text-base font-extrabold text-amber-300">
                +{stepStats.proficiencyBonus}
              </div>
            </div>
            {ABILITY_KEYS.map((ab) => {
              const val = stepStats.scores[ab];
              const mod = Math.floor((val - 10) / 2);
              return (
                <div
                  key={ab}
                  className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center"
                >
                  <div className="text-[9px] font-bold text-slate-400">
                    {locale.startsWith('pt')
                      ? ({ STR: 'FOR', DEX: 'DES', CON: 'CON', INT: 'INT', WIS: 'SAB', CHA: 'CAR' }[ab] ?? ab)
                      : ab}
                  </div>
                  <div className="text-xs font-extrabold text-white">{val}</div>
                  <div className="text-[10px] font-mono text-sky-400">
                    {mod >= 0 ? `+${mod}` : mod}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Current Level Card */}
          <section className="p-4 rounded-2xl bg-slate-950 border border-amber-500/40 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-amber-300">
                  Nível {stepLevel} — {localizeSrdTerm(locale, 'class', normClass)}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {stepLevel === 1
                    ? 'Nível inicial: dado de vida máximo + bônus iniciais da classe.'
                    : `Evolução ao atingir o Nível ${stepLevel}.`}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-rose-950/60 border border-rose-700/50 text-rose-200 text-xs font-bold">
                +{stepHpGain} PV neste nível
              </span>
            </div>

            {/* HP Choice for this exact level */}
            {stepLevel === 1 ? (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
                <strong>Pontos de Vida no Nível 1:</strong> Dado cheio (d{classMeta.hitDie} ={' '}
                {classMeta.hitDie}) + Mod. CON ({conModAtStep >= 0 ? `+${conModAtStep}` : conModAtStep}) ={' '}
                <strong className="text-white">{stepHpGain} PV</strong>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-200 space-y-0.5">
                  <div className="font-bold">Pontos de Vida no Nível {stepLevel}</div>
                  <div className="text-[11px] text-slate-400">
                    {stepCustomRoll !== undefined
                      ? `Dado rolado (1d${classMeta.hitDie}): ${stepCustomRoll} + CON (${
                          conModAtStep >= 0 ? `+${conModAtStep}` : conModAtStep
                        }) = +${stepHpGain} PV`
                      : `Média SRD (${stepAverageDie}) + CON (${
                          conModAtStep >= 0 ? `+${conModAtStep}` : conModAtStep
                        }) = +${stepHpGain} PV`}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={resetHitDieToAverage}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      stepCustomRoll === undefined
                        ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                        : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    Média ({stepAverageDie})
                  </button>
                  <button
                    type="button"
                    onClick={rollHitDieForStep}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer inline-flex items-center gap-1.5 ${
                      stepCustomRoll !== undefined
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Dices className="w-3.5 h-3.5" />
                    <span>
                      {stepCustomRoll !== undefined
                        ? `Rolado: ${stepCustomRoll} (Rolar d${classMeta.hitDie})`
                        : `Rolar 1d${classMeta.hitDie}`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Features unlocked at THIS exact level */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Habilidades Ganhas no Nível {stepLevel}
              </div>
              {stepFeatures.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {stepFeatures.map((feat) => (
                    <span
                      key={feat}
                      className="px-2.5 py-1 rounded-lg bg-emerald-950/50 border border-emerald-700/50 text-emerald-200 text-xs font-semibold"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  Progressão de PV, espaços de magia e bônus de nível.
                </p>
              )}
            </div>

            {/* Subclass Choice at exact unlock level */}
            {isSubclassStep && (
              <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-700/50 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Escolha de {classMeta.subclassTitle} (Nível {stepLevel})
                </h4>
                <select
                  value={subclass}
                  onChange={(e) => setSubclass(e.target.value)}
                  aria-label={classMeta.subclassTitle}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  {mergedSubclasses.map((sc) => (
                    <option key={sc.id} value={sc.name}>
                      {sc.name}
                    </option>
                  ))}
                </select>
                {mergedSubclasses.find((s) => s.name === subclass)?.description && (
                  <p className="text-xs text-purple-100/80">
                    {mergedSubclasses.find((s) => s.name === subclass)?.description}
                  </p>
                )}
              </div>
            )}

            {/* Fighting Style at exact unlock level */}
            {isFightingStyleStep && classMeta.fightingStyles && (
              <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-700/50 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Swords className="w-3.5 h-3.5" />
                  Estilo de Luta (Nível {stepLevel})
                </h4>
                <select
                  value={fightingStyle}
                  onChange={(e) => setFightingStyle(e.target.value)}
                  aria-label="Estilo de Luta"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  {classMeta.fightingStyles.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* ASI at exact milestone level */}
            {currentAsi && (
              <div className="p-3.5 rounded-xl bg-emerald-950/25 border border-emerald-700/50 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Aumento no Valor de Atributo — Marco Nível {stepLevel} (Máx. 20)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={currentAsi.mode}
                    onChange={(e) =>
                      updateAsi(stepLevel, {
                        mode: e.target.value as 'plus2' | 'plus1_plus1',
                      })
                    }
                    className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="plus2">+2 em 1 Atributo</option>
                    <option value="plus1_plus1">+1 e +1 em 2 Atributos</option>
                  </select>
                  <select
                    value={currentAsi.primary}
                    onChange={(e) =>
                      updateAsi(stepLevel, { primary: e.target.value as AbilityKey })
                    }
                    className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    {ABILITY_KEYS.map((ab) => (
                      <option key={ab} value={ab}>
                        {currentAsi.mode === 'plus2' ? `+2 ${ab}` : `+1 ${ab}`}
                      </option>
                    ))}
                  </select>
                  {currentAsi.mode === 'plus1_plus1' && (
                    <select
                      value={currentAsi.secondary || ABILITY_KEYS[1]}
                      onChange={(e) =>
                        updateAsi(stepLevel, { secondary: e.target.value as AbilityKey })
                      }
                      className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      {ABILITY_KEYS.map((ab) => (
                        <option key={ab} value={ab}>
                          +1 {ab}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            )}

            {/* Spells unlocked at or before this level */}
            {classMeta.spellListByCircle && (
              <div className="p-3.5 rounded-xl bg-sky-950/25 border border-sky-700/50 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    Magias Disponíveis até o Nível {stepLevel}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(currStepSlots).map(([circle, slot]) => (
                      <span
                        key={circle}
                        className="px-2 py-0.5 rounded bg-sky-950/70 border border-sky-700/50 text-sky-200 text-[10px] font-mono"
                      >
                        {circle}º Círculo: {slot.total} espaço(s)
                      </span>
                    ))}
                  </div>
                </div>

                {Object.entries(classMeta.spellListByCircle)
                  .filter(([circle]) => Number(circle) <= currMaxCircle)
                  .map(([circle, spells]) => (
                    <div key={circle} className="space-y-1">
                      <div className="text-[11px] font-semibold text-slate-300">
                        {Number(circle) === 0 ? 'Truques (Nível 0)' : `${circle}º Círculo`}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {spells.map((sp) => {
                          const active = selectedSpells.includes(sp);
                          return (
                            <button
                              key={sp}
                              type="button"
                              onClick={() => toggleSpell(sp)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer inline-flex items-center gap-1 ${
                                active
                                  ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                              }`}
                            >
                              {active && <Check className="w-3 h-3" />}
                              <span>{sp}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer: Level-by-Level Navigation */}
        <div className="sticky bottom-0 bg-slate-900/95 backdrop-blur border-t border-slate-800 px-5 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={stepLevel <= 1}
            onClick={() => setStepLevel((s) => Math.max(1, s - 1))}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 cursor-pointer inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Nível Anterior</span>
          </button>

          <div className="flex items-center gap-2">
            {stepLevel < effectiveLevel ? (
              <button
                type="button"
                onClick={() => setStepLevel((s) => Math.min(effectiveLevel, s + 1))}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer inline-flex items-center gap-1"
              >
                <span>Próximo: Nível {stepLevel + 1}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onConfirm(finalStats)}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white cursor-pointer inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Finalizar Upagem (Nível {effectiveLevel})</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
