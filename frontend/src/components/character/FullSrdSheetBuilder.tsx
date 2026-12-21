import React, { useEffect, useMemo, useState } from 'react';

export interface SrdSheetBuilderValue {
  ability_scores: Record<'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma', number>;
  alignment: string;
  background: string;
  proficient_skills: string[];
  languages: string[];
}

const ABILITIES: Array<{
  key: keyof SrdSheetBuilderValue['ability_scores'];
  label: string;
}> = [
  { key: 'strength', label: 'FOR' },
  { key: 'dexterity', label: 'DES' },
  { key: 'constitution', label: 'CON' },
  { key: 'intelligence', label: 'INT' },
  { key: 'wisdom', label: 'SAB' },
  { key: 'charisma', label: 'CAR' },
];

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

const ALIGNMENTS = [
  { id: 'lawful_good', label: 'Leal e Bom (LB)' },
  { id: 'neutral_good', label: 'Neutro e Bom (NB)' },
  { id: 'chaotic_good', label: 'Caótico e Bom (CB)' },
  { id: 'lawful_neutral', label: 'Leal e Neutro (LN)' },
  { id: 'true_neutral', label: 'Neutro Verdadeiro (N)' },
  { id: 'chaotic_neutral', label: 'Caótico e Neutro (CN)' },
  { id: 'lawful_evil', label: 'Leal e Mau (LM)' },
  { id: 'neutral_evil', label: 'Neutro e Mau (NM)' },
  { id: 'chaotic_evil', label: 'Caótico e Mau (CM)' },
];

const BACKGROUNDS: Array<{ id: string; label: string; skills: string[] }> = [
  { id: 'acolyte', label: 'Acólito', skills: ['insight', 'religion'] },
  { id: 'criminal', label: 'Criminoso', skills: ['deception', 'stealth'] },
  { id: 'folk_hero', label: 'Herói do Povo', skills: ['animal_handling', 'survival'] },
  { id: 'noble', label: 'Nobre', skills: ['history', 'persuasion'] },
  { id: 'outlander', label: 'Forasteiro', skills: ['athletics', 'survival'] },
  { id: 'sage', label: 'Sábio', skills: ['arcana', 'history'] },
  { id: 'soldier', label: 'Soldado', skills: ['athletics', 'intimidation'] },
  { id: 'urchin', label: 'Órfão', skills: ['sleight_of_hand', 'stealth'] },
];

const SKILLS: Array<{ id: string; label: string; ability: string }> = [
  { id: 'athletics', label: 'Atletismo', ability: 'FOR' },
  { id: 'acrobatics', label: 'Acrobacia', ability: 'DES' },
  { id: 'sleight_of_hand', label: 'Prestidigitação', ability: 'DES' },
  { id: 'stealth', label: 'Furtividade', ability: 'DES' },
  { id: 'arcana', label: 'Arcanismo', ability: 'INT' },
  { id: 'history', label: 'História', ability: 'INT' },
  { id: 'investigation', label: 'Investigação', ability: 'INT' },
  { id: 'nature', label: 'Natureza', ability: 'INT' },
  { id: 'religion', label: 'Religião', ability: 'INT' },
  { id: 'animal_handling', label: 'Adestrar Animais', ability: 'SAB' },
  { id: 'insight', label: 'Intuição', ability: 'SAB' },
  { id: 'medicine', label: 'Medicina', ability: 'SAB' },
  { id: 'perception', label: 'Percepção', ability: 'SAB' },
  { id: 'survival', label: 'Sobrevivência', ability: 'SAB' },
  { id: 'deception', label: 'Enganação', ability: 'CAR' },
  { id: 'intimidation', label: 'Intimidação', ability: 'CAR' },
  { id: 'performance', label: 'Atuação', ability: 'CAR' },
  { id: 'persuasion', label: 'Persuasão', ability: 'CAR' },
];

const LANGUAGES = ['Comum', 'Élfico', 'Anão', 'Gigante', 'Gnômico', 'Goblin', 'Halfling', 'Orc', 'Dracônico', 'Infernal'];

function mod(score: number): string {
  const m = Math.floor((score - 10) / 2);
  return m >= 0 ? `+${m}` : `${m}`;
}

interface FullSrdSheetBuilderProps {
  onChange: (value: SrdSheetBuilderValue) => void;
  idPrefix?: string;
}

export const FullSrdSheetBuilder: React.FC<FullSrdSheetBuilderProps> = ({
  onChange,
  idPrefix = 'srd',
}) => {
  const [scores, setScores] = useState<SrdSheetBuilderValue['ability_scores']>({
    strength: 15,
    dexterity: 13,
    constitution: 14,
    intelligence: 10,
    wisdom: 12,
    charisma: 8,
  });
  const [alignment, setAlignment] = useState('true_neutral');
  const [background, setBackground] = useState('sage');
  const [classSkills, setClassSkills] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>(['Comum']);

  const activeBg = useMemo(
    () => BACKGROUNDS.find((b) => b.id === background) ?? BACKGROUNDS[0],
    [background]
  );

  const proficientSkills = useMemo(
    () => Array.from(new Set([...activeBg.skills, ...classSkills])),
    [activeBg, classSkills]
  );

  const pointsSpent = useMemo(
    () => Object.values(scores).reduce((acc, v) => acc + (POINT_BUY_COSTS[v] ?? 0), 0),
    [scores]
  );
  const pointsRemaining = 27 - pointsSpent;

  useEffect(() => {
    onChange({
      ability_scores: scores,
      alignment,
      background,
      proficient_skills: proficientSkills,
      languages,
    });
  }, [scores, alignment, background, proficientSkills, languages, onChange]);

  const adjustScore = (key: keyof SrdSheetBuilderValue['ability_scores'], delta: number) => {
    setScores((prev) => {
      const cur = prev[key];
      const next = cur + delta;
      if (next < 8 || next > 15) return prev;
      const diff = (POINT_BUY_COSTS[next] ?? 0) - (POINT_BUY_COSTS[cur] ?? 0);
      if (pointsRemaining - diff < 0) return prev;
      return { ...prev, [key]: next };
    });
  };

  const toggleSkill = (skillId: string) => {
    if (activeBg.skills.includes(skillId)) return;
    setClassSkills((prev) =>
      prev.includes(skillId)
        ? prev.filter((s) => s !== skillId)
        : prev.length < 2
        ? [...prev, skillId]
        : prev
    );
  };

  const toggleLanguage = (lang: string) => {
    if (lang === 'Comum') return;
    setLanguages((prev) => (prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]));
  };

  return (
    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-slate-200 uppercase tracking-wider text-[10px]">
          Ficha Completa D&amp;D 5e (SRD 5.1)
        </span>
        <span
          className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
            pointsRemaining === 0
              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-700/60'
              : 'bg-sky-950/70 text-sky-300 border border-sky-700/60'
          }`}
        >
          {pointsRemaining} / 27 pts
        </span>
      </div>

      {/* Point Buy */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {ABILITIES.map(({ key, label }) => {
          const val = scores[key];
          return (
            <div key={key} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-center">
              <div className="text-[10px] font-bold text-slate-400">{label}</div>
              <div className="flex items-center justify-center gap-1 my-0.5">
                <button
                  type="button"
                  onClick={() => adjustScore(key, -1)}
                  disabled={val <= 8}
                  className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-white leading-none"
                >
                  -
                </button>
                <span className="font-mono font-bold text-white w-5">{val}</span>
                <button
                  type="button"
                  onClick={() => adjustScore(key, 1)}
                  disabled={val >= 15 || pointsRemaining < (POINT_BUY_COSTS[val + 1] ?? 99) - (POINT_BUY_COSTS[val] ?? 0)}
                  className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-white leading-none"
                >
                  +
                </button>
              </div>
              <div className="text-[10px] font-mono text-sky-300">{mod(val)}</div>
            </div>
          );
        })}
      </div>

      {/* Alignment & Background */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label htmlFor={`${idPrefix}-alignment`} className="block text-[10px] font-semibold text-slate-300 mb-1">
            Alinhamento
          </label>
          <select
            id={`${idPrefix}-alignment`}
            value={alignment}
            onChange={(e) => setAlignment(e.target.value)}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-xs"
          >
            {ALIGNMENTS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-background`} className="block text-[10px] font-semibold text-slate-300 mb-1">
            Antecedente
          </label>
          <select
            id={`${idPrefix}-background`}
            value={background}
            onChange={(e) => {
              const nextId = e.target.value;
              const nextBg = BACKGROUNDS.find((b) => b.id === nextId);
              setBackground(nextId);
              if (nextBg) {
                setClassSkills((prev) => prev.filter((id) => !nextBg.skills.includes(id)));
              }
            }}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-xs"
          >
            {BACKGROUNDS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Skills */}
      <div>
        <div className="text-[10px] font-semibold text-slate-300 mb-1">
          Perícias — {classSkills.length}/2 da classe (+2 do antecedente)
        </div>
        <div className="flex flex-wrap gap-1">
          {SKILLS.map((sk) => {
            const fromBg = activeBg.skills.includes(sk.id);
            const selected = classSkills.includes(sk.id);
            return (
              <button
                key={sk.id}
                type="button"
                onClick={() => toggleSkill(sk.id)}
                className={`px-2 py-0.5 rounded border text-[10px] transition-colors ${
                  fromBg
                    ? 'bg-emerald-950/70 border-emerald-600/70 text-emerald-200 cursor-default'
                    : selected
                    ? 'bg-sky-950/70 border-sky-500/70 text-sky-200 cursor-pointer'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-sky-500/50 cursor-pointer'
                }`}
              >
                {sk.label} ({sk.ability})
              </button>
            );
          })}
        </div>
      </div>

      {/* Languages */}
      <div>
        <div className="text-[10px] font-semibold text-slate-300 mb-1">Idiomas</div>
        <div className="flex flex-wrap gap-1">
          {LANGUAGES.map((lang) => {
            const active = languages.includes(lang);
            return (
              <button
                key={lang}
                type="button"
                onClick={() => toggleLanguage(lang)}
                className={`px-2 py-0.5 rounded border text-[10px] ${
                  active
                    ? 'bg-amber-950/70 border-amber-500/70 text-amber-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-amber-500/50'
                } ${lang === 'Comum' ? 'cursor-default' : 'cursor-pointer'}`}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
