export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export interface SrdSkillDef {
  id: string;
  label: string;
  ability: AbilityKey;
}

export interface SrdBackgroundDef {
  id: string;
  label: string;
  skills: string[];
  summary: string;
  extraLanguages: number;
}

export interface SrdClassProficiencies {
  savingThrows: AbilityKey[];
  skillCount: number;
  skillPool: string[]; // empty = any skill (Bard)
  armor: string;
  weapons: string;
}

export const ABILITY_LABELS: Record<AbilityKey, string> = {
  str: 'FOR',
  dex: 'DES',
  con: 'CON',
  int: 'INT',
  wis: 'SAB',
  cha: 'CAR',
};

export const SRD_SKILLS: SrdSkillDef[] = [
  { id: 'athletics', label: 'Atletismo', ability: 'str' },
  { id: 'acrobatics', label: 'Acrobacia', ability: 'dex' },
  { id: 'sleight_of_hand', label: 'Prestidigitação', ability: 'dex' },
  { id: 'stealth', label: 'Furtividade', ability: 'dex' },
  { id: 'arcana', label: 'Arcanismo', ability: 'int' },
  { id: 'history', label: 'História', ability: 'int' },
  { id: 'investigation', label: 'Investigação', ability: 'int' },
  { id: 'nature', label: 'Natureza', ability: 'int' },
  { id: 'religion', label: 'Religião', ability: 'int' },
  { id: 'animal_handling', label: 'Adestrar Animais', ability: 'wis' },
  { id: 'insight', label: 'Intuição', ability: 'wis' },
  { id: 'medicine', label: 'Medicina', ability: 'wis' },
  { id: 'perception', label: 'Percepção', ability: 'wis' },
  { id: 'survival', label: 'Sobrevivência', ability: 'wis' },
  { id: 'deception', label: 'Enganação', ability: 'cha' },
  { id: 'intimidation', label: 'Intimidação', ability: 'cha' },
  { id: 'performance', label: 'Atuação', ability: 'cha' },
  { id: 'persuasion', label: 'Persuasão', ability: 'cha' },
];

export const SRD_ALIGNMENTS: { id: string; label: string }[] = [
  { id: 'LG', label: 'Leal e Bom (LB)' },
  { id: 'NG', label: 'Neutro e Bom (NB)' },
  { id: 'CG', label: 'Caótico e Bom (CB)' },
  { id: 'LN', label: 'Leal e Neutro (LN)' },
  { id: 'TN', label: 'Neutro Verdadeiro (N)' },
  { id: 'CN', label: 'Caótico e Neutro (CN)' },
  { id: 'LE', label: 'Leal e Mau (LM)' },
  { id: 'NE', label: 'Neutro e Mau (NM)' },
  { id: 'CE', label: 'Caótico e Mau (CM)' },
];

export const SRD_BACKGROUNDS: SrdBackgroundDef[] = [
  { id: 'acolyte', label: 'Acólito', skills: ['insight', 'religion'], summary: 'Criado em um templo; domina ritos e leitura de intenções.', extraLanguages: 2 },
  { id: 'charlatan', label: 'Charlatão', skills: ['deception', 'sleight_of_hand'], summary: 'Mestre dos disfarces, golpes e documentos falsos.', extraLanguages: 0 },
  { id: 'criminal', label: 'Criminoso', skills: ['deception', 'stealth'], summary: 'Contatos no submundo e experiência em furtos.', extraLanguages: 0 },
  { id: 'entertainer', label: 'Artista', skills: ['acrobatics', 'performance'], summary: 'Vive da música, teatro ou acrobacias em tavernas e cortes.', extraLanguages: 0 },
  { id: 'folk_hero', label: 'Herói do Povo', skills: ['animal_handling', 'survival'], summary: 'Defensor humilde querido pelas aldeias.', extraLanguages: 0 },
  { id: 'guild_artisan', label: 'Artesão de Guilda', skills: ['insight', 'persuasion'], summary: 'Membro respeitado de uma guilda comercial.', extraLanguages: 1 },
  { id: 'hermit', label: 'Eremita', skills: ['medicine', 'religion'], summary: 'Anos de reclusão e contemplação espiritual.', extraLanguages: 1 },
  { id: 'noble', label: 'Nobre', skills: ['history', 'persuasion'], summary: 'Sangue aristocrático, etiquetas e influência política.', extraLanguages: 1 },
  { id: 'outlander', label: 'Forasteiro', skills: ['athletics', 'survival'], summary: 'Cresceu nas terras selvagens longe das cidades.', extraLanguages: 1 },
  { id: 'sage', label: 'Sábio', skills: ['arcana', 'history'], summary: 'Estudioso de tomos antigos, bibliotecas e mistérios.', extraLanguages: 2 },
  { id: 'sailor', label: 'Marinheiro', skills: ['athletics', 'perception'], summary: 'Sobrevivente dos mares e tempestades.', extraLanguages: 0 },
  { id: 'soldier', label: 'Soldado', skills: ['athletics', 'intimidation'], summary: 'Treinamento militar, disciplina e experiência em guerra.', extraLanguages: 0 },
];

export const SRD_CLASS_PROFICIENCIES: Record<string, SrdClassProficiencies> = {
  barbarian: {
    savingThrows: ['str', 'con'],
    skillCount: 2,
    skillPool: ['animal_handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'],
    armor: 'Leve, Média, Escudos',
    weapons: 'Simples, Marciais',
  },
  bard: {
    savingThrows: ['dex', 'cha'],
    skillCount: 3,
    skillPool: [],
    armor: 'Leve',
    weapons: 'Simples, Besta de mão, Espada longa/curta, Rapieira',
  },
  cleric: {
    savingThrows: ['wis', 'cha'],
    skillCount: 2,
    skillPool: ['history', 'insight', 'medicine', 'persuasion', 'religion'],
    armor: 'Leve, Média, Escudos',
    weapons: 'Simples',
  },
  druid: {
    savingThrows: ['int', 'wis'],
    skillCount: 2,
    skillPool: ['arcana', 'animal_handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'],
    armor: 'Leve, Média, Escudos (não metálicos)',
    weapons: 'Clava, Adaga, Dardo, Azagaia, Maça, Bordão, Cimitarra, Foice, Funda, Lança',
  },
  fighter: {
    savingThrows: ['str', 'con'],
    skillCount: 2,
    skillPool: ['acrobatics', 'animal_handling', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'survival'],
    armor: 'Todas as armaduras, Escudos',
    weapons: 'Simples, Marciais',
  },
  monk: {
    savingThrows: ['str', 'dex'],
    skillCount: 2,
    skillPool: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'],
    armor: 'Nenhuma',
    weapons: 'Simples, Espada curta',
  },
  paladin: {
    savingThrows: ['wis', 'cha'],
    skillCount: 2,
    skillPool: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'],
    armor: 'Todas as armaduras, Escudos',
    weapons: 'Simples, Marciais',
  },
  ranger: {
    savingThrows: ['str', 'dex'],
    skillCount: 3,
    skillPool: ['animal_handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'],
    armor: 'Leve, Média, Escudos',
    weapons: 'Simples, Marciais',
  },
  rogue: {
    savingThrows: ['dex', 'int'],
    skillCount: 4,
    skillPool: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'performance', 'persuasion', 'sleight_of_hand', 'stealth'],
    armor: 'Leve',
    weapons: 'Simples, Besta de mão, Espada longa/curta, Rapieira',
  },
  sorcerer: {
    savingThrows: ['con', 'cha'],
    skillCount: 2,
    skillPool: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'],
    armor: 'Nenhuma',
    weapons: 'Adaga, Dardo, Funda, Bordão, Besta leve',
  },
  warlock: {
    savingThrows: ['wis', 'cha'],
    skillCount: 2,
    skillPool: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'],
    armor: 'Leve',
    weapons: 'Simples',
  },
  wizard: {
    savingThrows: ['int', 'wis'],
    skillCount: 2,
    skillPool: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'religion'],
    armor: 'Nenhuma',
    weapons: 'Adaga, Dardo, Funda, Bordão, Besta leve',
  },
};

export const SRD_LANGUAGES: string[] = [
  'Comum',
  'Élfico',
  'Anão',
  'Gigante',
  'Gnômico',
  'Goblin',
  'Halfling',
  'Orc',
  'Abissal',
  'Celestial',
  'Dracônico',
  'Infernal',
  'Primordial',
  'Silvestre',
];

export function getProficiencyBonus(level: number): number {
  return 2 + Math.floor((Math.max(1, level) - 1) / 4);
}
