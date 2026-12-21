import type { Locale as JourneyLocale } from '../i18n/translations';

export type SrdAbilityKey =
  | 'strength'
  | 'dexterity'
  | 'constitution'
  | 'intelligence'
  | 'wisdom'
  | 'charisma';

const CLASS_SKILL_LIMITS: Record<string, number> = {
  bard: 3,
  ranger: 3,
  rogue: 4,
};

/** Returns how many class skill proficiencies a level-1 D&D 5e class may choose (excluding background skills). */
export function getClassSkillLimit(classId: string): number {
  return CLASS_SKILL_LIMITS[classId] ?? 2;
}

/** Calculates deterministic Level 1 AC matching the backend SRD character formula. */
export function computeLv1ArmorClass(
  classId: string,
  dexScore: number,
  conScore: number,
  wisScore: number
): number {
  const dexMod = Math.floor((dexScore - 10) / 2);
  const conMod = Math.floor((conScore - 10) / 2);
  const wisMod = Math.floor((wisScore - 10) / 2);
  if (classId === 'barbarian') return 10 + dexMod + conMod;
  if (classId === 'monk') return 10 + dexMod + wisMod;
  return 10 + dexMod;
}

const ABILITY_LABELS: Record<JourneyLocale, Record<SrdAbilityKey, { short: string; name: string }>> = {
  pt: {
    strength: { short: 'FOR', name: 'Força' },
    dexterity: { short: 'DES', name: 'Destreza' },
    constitution: { short: 'CON', name: 'Constituição' },
    intelligence: { short: 'INT', name: 'Inteligência' },
    wisdom: { short: 'SAB', name: 'Sabedoria' },
    charisma: { short: 'CAR', name: 'Carisma' },
  },
  en: {
    strength: { short: 'STR', name: 'Strength' },
    dexterity: { short: 'DEX', name: 'Dexterity' },
    constitution: { short: 'CON', name: 'Constitution' },
    intelligence: { short: 'INT', name: 'Intelligence' },
    wisdom: { short: 'WIS', name: 'Wisdom' },
    charisma: { short: 'CHA', name: 'Charisma' },
  },
  es: {
    strength: { short: 'FUE', name: 'Fuerza' },
    dexterity: { short: 'DES', name: 'Destreza' },
    constitution: { short: 'CON', name: 'Constitución' },
    intelligence: { short: 'INT', name: 'Inteligencia' },
    wisdom: { short: 'SAB', name: 'Sabiduría' },
    charisma: { short: 'CAR', name: 'Carisma' },
  },
};

const RACE_LABELS: Record<JourneyLocale, Record<string, string>> = {
  pt: {
    human: 'Humano',
    dwarf: 'Anão',
    hill_dwarf: 'Anão da Colina',
    elf: 'Elfo',
    high_elf: 'Alto Elfo',
    halfling: 'Halfling',
    lightfoot_halfling: 'Halfling Pés-Leves',
    gnome: 'Gnomo',
    rock_gnome: 'Gnomo das Rochas',
    dragonborn: 'Draconato',
    half_elf: 'Meio-Elfo',
    half_orc: 'Meio-Orc',
    tiefling: 'Tiefling',
  },
  en: {
    human: 'Human',
    dwarf: 'Dwarf',
    hill_dwarf: 'Hill Dwarf',
    elf: 'Elf',
    high_elf: 'High Elf',
    halfling: 'Halfling',
    lightfoot_halfling: 'Lightfoot Halfling',
    gnome: 'Gnome',
    rock_gnome: 'Rock Gnome',
    dragonborn: 'Dragonborn',
    half_elf: 'Half-Elf',
    half_orc: 'Half-Orc',
    tiefling: 'Tiefling',
  },
  es: {
    human: 'Humano',
    dwarf: 'Enano',
    hill_dwarf: 'Enano de las Colinas',
    elf: 'Elfo',
    high_elf: 'Alto Elfo',
    halfling: 'Mediano',
    lightfoot_halfling: 'Mediano Piesligeros',
    gnome: 'Gnomo',
    rock_gnome: 'Gnomo de las Rocas',
    dragonborn: 'Dracónido',
    half_elf: 'Semielfo',
    half_orc: 'Semiorco',
    tiefling: 'Tiefling',
  },
};

const CLASS_LABELS: Record<JourneyLocale, Record<string, string>> = {
  pt: {
    barbarian: 'Bárbaro',
    bard: 'Bardo',
    cleric: 'Clérigo',
    druid: 'Druida',
    fighter: 'Guerreiro',
    monk: 'Monge',
    paladin: 'Paladino',
    ranger: 'Patrulheiro',
    rogue: 'Ladino',
    sorcerer: 'Feiticeiro',
    warlock: 'Bruxo',
    wizard: 'Mago',
  },
  en: {
    barbarian: 'Barbarian',
    bard: 'Bard',
    cleric: 'Cleric',
    druid: 'Druid',
    fighter: 'Fighter',
    monk: 'Monk',
    paladin: 'Paladin',
    ranger: 'Ranger',
    rogue: 'Rogue',
    sorcerer: 'Sorcerer',
    warlock: 'Warlock',
    wizard: 'Wizard',
  },
  es: {
    barbarian: 'Bárbaro',
    bard: 'Bardo',
    cleric: 'Clérigo',
    druid: 'Druida',
    fighter: 'Guerrero',
    monk: 'Monje',
    paladin: 'Paladín',
    ranger: 'Explorador',
    rogue: 'Pícaro',
    sorcerer: 'Hechicero',
    warlock: 'Brujo',
    wizard: 'Mago',
  },
};

const BACKGROUND_LABELS: Record<JourneyLocale, Record<string, string>> = {
  pt: {
    acolyte: 'Acólito',
    charlatan: 'Charlatão',
    criminal: 'Criminoso',
    entertainer: 'Artista',
    folk_hero: 'Herói do Povo',
    guild_artisan: 'Artesão de Guilda',
    hermit: 'Eremita',
    noble: 'Nobre',
    outlander: 'Forasteiro',
    sage: 'Sábio',
    sailor: 'Marinheiro',
    soldier: 'Soldado',
    urchin: 'Órfão',
  },
  en: {
    acolyte: 'Acolyte',
    charlatan: 'Charlatan',
    criminal: 'Criminal',
    entertainer: 'Entertainer',
    folk_hero: 'Folk Hero',
    guild_artisan: 'Guild Artisan',
    hermit: 'Hermit',
    noble: 'Noble',
    outlander: 'Outlander',
    sage: 'Sage',
    sailor: 'Sailor',
    soldier: 'Soldier',
    urchin: 'Urchin',
  },
  es: {
    acolyte: 'Acólito',
    charlatan: 'Charlatán',
    criminal: 'Criminal',
    entertainer: 'Artista',
    folk_hero: 'Héroe del Pueblo',
    guild_artisan: 'Artesano Gremial',
    hermit: 'Ermitaño',
    noble: 'Noble',
    outlander: 'Forastero',
    sage: 'Sabio',
    sailor: 'Marinero',
    soldier: 'Soldado',
    urchin: 'Huérfano',
  },
};

const ALIGNMENT_LABELS: Record<JourneyLocale, Record<string, string>> = {
  pt: {
    lawful_good: 'Leal e Bom',
    neutral_good: 'Neutro e Bom',
    chaotic_good: 'Caótico e Bom',
    lawful_neutral: 'Leal e Neutro',
    true_neutral: 'Neutro Verdadeiro',
    chaotic_neutral: 'Caótico e Neutro',
    lawful_evil: 'Leal e Mau',
    neutral_evil: 'Neutro e Mau',
    chaotic_evil: 'Caótico e Mau',
  },
  en: {
    lawful_good: 'Lawful Good',
    neutral_good: 'Neutral Good',
    chaotic_good: 'Chaotic Good',
    lawful_neutral: 'Lawful Neutral',
    true_neutral: 'True Neutral',
    chaotic_neutral: 'Chaotic Neutral',
    lawful_evil: 'Lawful Evil',
    neutral_evil: 'Neutral Evil',
    chaotic_evil: 'Chaotic Evil',
  },
  es: {
    lawful_good: 'Legal Bueno',
    neutral_good: 'Neutral Bueno',
    chaotic_good: 'Caótico Bueno',
    lawful_neutral: 'Legal Neutral',
    true_neutral: 'Neutral Auténtico',
    chaotic_neutral: 'Caótico Neutral',
    lawful_evil: 'Legal Malvado',
    neutral_evil: 'Neutral Malvado',
    chaotic_evil: 'Caótico Malvado',
  },
};

const SKILL_LABELS: Record<JourneyLocale, Record<string, string>> = {
  pt: {
    acrobatics: 'Acrobacia',
    animal_handling: 'Lidar com Animais',
    arcana: 'Arcanismo',
    athletics: 'Atletismo',
    deception: 'Enganação',
    history: 'História',
    insight: 'Intuição',
    intimidation: 'Intimidação',
    investigation: 'Investigação',
    medicine: 'Medicina',
    nature: 'Natureza',
    perception: 'Percepção',
    performance: 'Atuação',
    persuasion: 'Persuasão',
    religion: 'Religião',
    sleight_of_hand: 'Prestidigitação',
    stealth: 'Furtividade',
    survival: 'Sobrevivência',
  },
  en: {
    acrobatics: 'Acrobatics',
    animal_handling: 'Animal Handling',
    arcana: 'Arcana',
    athletics: 'Athletics',
    deception: 'Deception',
    history: 'History',
    insight: 'Insight',
    intimidation: 'Intimidation',
    investigation: 'Investigation',
    medicine: 'Medicine',
    nature: 'Nature',
    perception: 'Perception',
    performance: 'Performance',
    persuasion: 'Persuasion',
    religion: 'Religion',
    sleight_of_hand: 'Sleight of Hand',
    stealth: 'Stealth',
    survival: 'Survival',
  },
  es: {
    acrobatics: 'Acrobacias',
    animal_handling: 'Trato con Animales',
    arcana: 'Arcanos',
    athletics: 'Atletismo',
    deception: 'Engaño',
    history: 'Historia',
    insight: 'Perspicacia',
    intimidation: 'Intimidación',
    investigation: 'Investigación',
    medicine: 'Medicina',
    nature: 'Naturaleza',
    perception: 'Percepción',
    performance: 'Interpretación',
    persuasion: 'Persuasión',
    religion: 'Religión',
    sleight_of_hand: 'Juego de Manos',
    stealth: 'Sigilo',
    survival: 'Supervivencia',
  },
};

function normalizeLookup(id: string): string {
  return id.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

export function localizeAbility(
  locale: JourneyLocale,
  key: SrdAbilityKey
): { short: string; name: string } {
  return ABILITY_LABELS[locale][key] ?? ABILITY_LABELS.en[key];
}

export function localizeSrdTerm(
  locale: JourneyLocale,
  category: 'race' | 'class' | 'background' | 'alignment' | 'skill',
  id: string,
  fallback?: string
): string {
  const norm = normalizeLookup(id);
  const table =
    category === 'race'
      ? RACE_LABELS
      : category === 'class'
        ? CLASS_LABELS
        : category === 'background'
          ? BACKGROUND_LABELS
          : category === 'alignment'
            ? ALIGNMENT_LABELS
            : SKILL_LABELS;
  return table[locale]?.[norm] ?? fallback ?? id.replace(/_/g, ' ');
}
