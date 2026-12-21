// Progressão determinística D&D 5e (SRD 5.1) por Raça, Classe e Nível (1 a 20)

export type AbilityKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';

export interface SrdRaceMeta {
  id: string;
  speed: number;
  darkvision: boolean;
  bonuses: Partial<Record<AbilityKey, number>>;
  hpPerLevelBonus?: number;
}

export interface SrdSubclassOption {
  id: string;
  name: string;
  description: string;
}

export interface SrdClassMeta {
  id: string;
  hitDie: 6 | 8 | 10 | 12;
  primaryOrder: AbilityKey[];
  savingThrows: AbilityKey[];
  subclassLevel: 1 | 2 | 3;
  subclassTitle: string;
  subclasses: SrdSubclassOption[];
  fightingStyleLevel?: 1 | 2;
  fightingStyles?: string[];
  asiLevels: number[];
  casterType: 'none' | 'full' | 'half' | 'pact';
  castingAbility?: AbilityKey;
  featuresByLevel: Record<number, string[]>;
  spellListByCircle?: Record<number, string[]>;
}

export interface AsiChoice {
  level: number;
  mode: 'plus2' | 'plus1_plus1';
  primary: AbilityKey;
  secondary?: AbilityKey;
}

export interface HeroProgressionConfig {
  raceId: string;
  classId: string;
  level: number;
  subclass: string;
  fightingStyle?: string;
  asiChoices: AsiChoice[];
  selectedSpells: string[];
  hpMethod: 'average' | 'max';
  hpPerLevelRolls?: Record<number, number>;
}

export const SRD_RACES: SrdRaceMeta[] = [
  { id: 'human', speed: 30, darkvision: false, bonuses: { STR: 1, DEX: 1, CON: 1, INT: 1, WIS: 1, CHA: 1 } },
  { id: 'dwarf', speed: 25, darkvision: true, bonuses: { CON: 2 } },
  { id: 'hill_dwarf', speed: 25, darkvision: true, bonuses: { CON: 2, WIS: 1 }, hpPerLevelBonus: 1 },
  { id: 'elf', speed: 30, darkvision: true, bonuses: { DEX: 2 } },
  { id: 'high_elf', speed: 30, darkvision: true, bonuses: { DEX: 2, INT: 1 } },
  { id: 'halfling', speed: 25, darkvision: false, bonuses: { DEX: 2 } },
  { id: 'lightfoot_halfling', speed: 25, darkvision: false, bonuses: { DEX: 2, CHA: 1 } },
  { id: 'gnome', speed: 25, darkvision: true, bonuses: { INT: 2 } },
  { id: 'rock_gnome', speed: 25, darkvision: true, bonuses: { INT: 2, CON: 1 } },
  { id: 'dragonborn', speed: 30, darkvision: false, bonuses: { STR: 2, CHA: 1 } },
  { id: 'half_elf', speed: 30, darkvision: true, bonuses: { CHA: 2, DEX: 1, CON: 1 } },
  { id: 'half_orc', speed: 30, darkvision: true, bonuses: { STR: 2, CON: 1 } },
  { id: 'tiefling', speed: 30, darkvision: true, bonuses: { CHA: 2, INT: 1 } },
];

const STANDARD_ASI_LEVELS = [4, 8, 12, 16, 19];
const FIGHTER_ASI_LEVELS = [4, 6, 8, 12, 14, 16, 19];
const ROGUE_ASI_LEVELS = [4, 8, 10, 12, 16, 19];

export const SRD_CLASSES: Record<string, SrdClassMeta> = {
  barbarian: {
    id: 'barbarian',
    hitDie: 12,
    primaryOrder: ['STR', 'CON', 'DEX', 'WIS', 'CHA', 'INT'],
    savingThrows: ['STR', 'CON'],
    subclassLevel: 3,
    subclassTitle: 'Caminho Primitivo',
    subclasses: [
      { id: 'berserker', name: 'Caminho do Furioso (Berserker)', description: 'Frenesi com ataque bônus corpo a corpo e imunidade a amedrontado/enfeitiçado em fúria.' },
      { id: 'totem_warrior', name: 'Caminho do Guerreiro Totêmico', description: 'Resistência a quase todos os danos (Urso) ou mobilidade/vantagem em equipe.' },
    ],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'none',
    featuresByLevel: {
      1: ['Fúria (Rage)', 'Defesa sem Armadura (10 + DES + CON)'],
      2: ['Ataque Descuidado (Reckless Attack)', 'Sentido de Perigo'],
      3: ['Caminho Primitivo'],
      5: ['Ataque Extra', 'Movimento Rápido (+10 ft)'],
      7: ['Instinto Feral'],
      9: ['Crítico Brutal (+1 dado)'],
      11: ['Fúria Implacável'],
      15: ['Fúria Persistente'],
      20: ['Campeão Primitivo (+4 FOR e +4 CON)'],
    },
  },
  bard: {
    id: 'bard',
    hitDie: 8,
    primaryOrder: ['CHA', 'DEX', 'CON', 'WIS', 'INT', 'STR'],
    savingThrows: ['DEX', 'CHA'],
    subclassLevel: 3,
    subclassTitle: 'Colégio de Bardo',
    subclasses: [
      { id: 'lore', name: 'Colégio do Conhecimento (Lore)', description: '3 perícias extras, Palavras Cortantes e Segredos Mágicos adicionais no nv 6.' },
      { id: 'valor', name: 'Colégio da Bravura (Valor)', description: 'Armaduras médias, escudos, armas marciais e Ataque Extra no nv 6.' },
    ],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'full',
    castingAbility: 'CHA',
    featuresByLevel: {
      1: ['Conjuração', 'Inspiração Bárdica (d6)'],
      2: ['Versatilidade (Jack of All Trades)', 'Canção de Descanso'],
      3: ['Colégio de Bardo', 'Especialização (Expertise)'],
      5: ['Fonte de Inspiração (Descanso Curto)', 'Inspiração d8'],
      6: ['Contracanto', 'Característica do Colégio'],
      10: ['Segredos Mágicos', 'Inspiração d10'],
      14: ['Segredos Mágicos (nv 14)'],
      20: ['Inspiração Superior'],
    },
    spellListByCircle: {
      0: ['Zombaria Viciosa', 'Mãos Mágicas', 'Ilusão Menor', 'Luz'],
      1: ['Palavra Curativa', 'Fogo das Fadas', 'Onda Trovejante', 'Enfeitiçar Pessoa'],
      2: ['Despedaçar', 'Invisibilidade', 'Imobilizar Pessoa', 'Sugestão'],
      3: ['Dissipar Magia', 'Padrão Hipnótico', 'Rogação'],
      4: ['Invisibilidade Maior', 'Porta Dimensional', 'Polimorfia'],
      5: ['Animar Objetos', 'Restauração Maior', 'Imobilizar Monstro'],
      6: ['Dança Irresistível de Otto', 'Sugestão em Massa', 'Visão da Verdade'],
      7: ['Símbolo', 'Teletransporte', 'Miragem Arcana'],
      8: ['Dominar Monstro', 'Palavra de Poder: Atordoar', 'Limpar a Mente'],
      9: ['Palavra de Poder: Matar', 'Metamorfose Verdadeira', 'Previsão'],
    },
  },
  cleric: {
    id: 'cleric',
    hitDie: 8,
    primaryOrder: ['WIS', 'CON', 'STR', 'DEX', 'CHA', 'INT'],
    savingThrows: ['WIS', 'CHA'],
    subclassLevel: 1,
    subclassTitle: 'Domínio Divino',
    subclasses: [
      { id: 'life', name: 'Domínio da Vida', description: 'Armaduras pesadas e bônus de cura (+2 + círculo da magia).' },
      { id: 'light', name: 'Domínio da Luz', description: 'Truque Luz, Clarão Protetor e magias de fogo radiante.' },
      { id: 'war', name: 'Domínio da Guerra', description: 'Armaduras pesadas, armas marciais e ataque extra com ação bônus.' },
      { id: 'trickery', name: 'Domínio da Enganação', description: 'Bênção do Trapaceiro e ilusões duplicadas.' },
    ],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'full',
    castingAbility: 'WIS',
    featuresByLevel: {
      1: ['Conjuração Divina', 'Domínio Divino'],
      2: ['Canalizar Divindade (1/descanso)', 'Expulsar Mortos-Vivos'],
      5: ['Destruir Mortos-Vivos (ND 1/2)'],
      6: ['Canalizar Divindade (2/descanso)'],
      8: ['Golpe Divino / Conjuração Potente'],
      10: ['Intervenção Divina'],
      17: ['Destruir Mortos-Vivos (ND 4)'],
    },
    spellListByCircle: {
      0: ['Chama Sagrada', 'Orientação', 'Taumaturgia', 'Poupar os Moribundos'],
      1: ['Curar Ferimentos', 'Palavra Curativa', 'Raio Guiador', 'Bênção', 'Escudo da Fé'],
      2: ['Arma Espiritual', 'Restauração Menor', 'Imobilizar Pessoa', 'Ajuda'],
      3: ['Guardiões Espirituais', 'Revivificar', 'Dissipar Magia'],
      4: ['Banimento', 'Guardião da Fé', 'Movimentação Livre'],
      5: ['Coluna de Chamas', 'Curar Ferimentos em Massa', 'Restauração Maior'],
      6: ['Cura Completa', 'Barreira de Lâminas', 'Banquete de Heróis'],
      7: ['Tempestade de Fogo', 'Regeneração', 'Ressurreição'],
      8: ['Terremoto', 'Aura Sagrada', 'Controlar o Clima'],
      9: ['Cura em Massa', 'Ressurreição Verdadeira', 'Portal'],
    },
  },
  druid: {
    id: 'druid',
    hitDie: 8,
    primaryOrder: ['WIS', 'CON', 'DEX', 'INT', 'CHA', 'STR'],
    savingThrows: ['INT', 'WIS'],
    subclassLevel: 2,
    subclassTitle: 'Círculo Druídico',
    subclasses: [
      { id: 'land', name: 'Círculo da Terra', description: 'Recuperação Natural de espaços de magia e magias de bioma.' },
      { id: 'moon', name: 'Círculo da Lua', description: 'Forma Selvagem de Combate (ação bônus) com ND maior.' },
    ],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'full',
    castingAbility: 'WIS',
    featuresByLevel: {
      1: ['Druídico', 'Conjuração'],
      2: ['Forma Selvagem', 'Círculo Druídico'],
      6: ['Aprimoramento do Círculo'],
      18: ['Corpo Atemporal', 'Magia Bestial'],
      20: ['Arquidruida'],
    },
    spellListByCircle: {
      0: ['Chicote de Espinhos', 'Produzir Chamas', 'Bordão Místico', 'Orientação'],
      1: ['Constrição', 'Palavra Curativa', 'Onda Trovejante', 'Fogo das Fadas'],
      2: ['Esfera Flamejante', 'Pele de Árvore', 'Passos Sem Pegadas', 'Raio Lunar'],
      3: ['Convocar Relâmpagos', 'Conjurar Animais', 'Dissipar Magia'],
      4: ['Muralha de Fogo', 'Polimorfia', 'Dominar Besta'],
      5: ['Muralha de Pedra', 'Curar Ferimentos em Massa'],
      6: ['Raio Solar', 'Cura Completa', 'Transporte por Plantas'],
      7: ['Tempestade de Fogo', 'Regeneração', 'Miragem Arcana'],
      8: ['Explosão Solar', 'Terremoto', 'Controlar o Clima'],
      9: ['Alterar Forma', 'Tempestade da Vingança', 'Ressurreição Verdadeira'],
    },
  },
  fighter: {
    id: 'fighter',
    hitDie: 10,
    primaryOrder: ['STR', 'CON', 'DEX', 'WIS', 'CHA', 'INT'],
    savingThrows: ['STR', 'CON'],
    subclassLevel: 3,
    subclassTitle: 'Arquétipo Marcial',
    subclasses: [
      { id: 'champion', name: 'Campeão', description: 'Crítico Aprimorado (19–20 no d20) e Atletismo Notável.' },
      { id: 'battle_master', name: 'Mestre de Batalha', description: 'Dados de Superioridade (d8) e manobras táticas de combate.' },
      { id: 'eldritch_knight', name: 'Cavaleiro Arcano', description: 'Conjuração de Abjuração/Evocação e Vínculo com Arma.' },
    ],
    fightingStyleLevel: 1,
    fightingStyles: ['Defesa (+1 CA)', 'Duelismo (+2 dano 1 mão)', 'Combate com Armas Grandes', 'Arquearia (+2 acerto à distância)', 'Proteção'],
    asiLevels: FIGHTER_ASI_LEVELS,
    casterType: 'none',
    featuresByLevel: {
      1: ['Estilo de Luta', 'Retomar o Fôlego (Second Wind)'],
      2: ['Surto de Ação (Action Surge)'],
      3: ['Arquétipo Marcial'],
      5: ['Ataque Extra (2 ataques)'],
      9: ['Indomável (1/descanso)'],
      11: ['Ataque Extra (3 ataques)'],
      20: ['Ataque Extra (4 ataques)'],
    },
  },
  monk: {
    id: 'monk',
    hitDie: 8,
    primaryOrder: ['DEX', 'WIS', 'CON', 'STR', 'INT', 'CHA'],
    savingThrows: ['STR', 'DEX'],
    subclassLevel: 3,
    subclassTitle: 'Tradição Monástica',
    subclasses: [
      { id: 'open_hand', name: 'Caminho da Mão Aberta', description: 'Técnica da Mão Aberta derruba, empurra ou remove reações na Rajada de Golpes.' },
      { id: 'shadow', name: 'Caminho das Sombras', description: 'Artes das Sombras e Teleporte Sombrio na penumbra.' },
    ],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'none',
    featuresByLevel: {
      1: ['Defesa sem Armadura (10 + DES + SAB)', 'Artes Marciais (1d4)'],
      2: ['Ki (nível pontos)', 'Movimento sem Armadura (+10 ft)'],
      3: ['Tradição Monástica', 'Desviar Projéteis'],
      4: ['Queda Lenta'],
      5: ['Ataque Extra', 'Golpe Atordoante (Stunning Strike)'],
      6: ['Golpes Empoderados por Ki'],
      7: ['Evasão', 'Mente Tranquila'],
      14: ['Alma de Diamante (Proficiência em todas as salvaguardas)'],
    },
  },
  paladin: {
    id: 'paladin',
    hitDie: 10,
    primaryOrder: ['STR', 'CHA', 'CON', 'WIS', 'DEX', 'INT'],
    savingThrows: ['WIS', 'CHA'],
    subclassLevel: 3,
    subclassTitle: 'Juramento Sagrado',
    subclasses: [
      { id: 'devotion', name: 'Juramento da Devoção', description: 'Arma Sagrada (+CAR no acerto) e imunidade a encantamento.' },
      { id: 'vengeance', name: 'Juramento da Vingança', description: 'Voto de Inimizade (vantagem contra o alvo) e mobilidade implacável.' },
      { id: 'ancients', name: 'Juramento dos Anciões', description: 'Aura de Proteção contra dano de magias.' },
    ],
    fightingStyleLevel: 2,
    fightingStyles: ['Defesa (+1 CA)', 'Duelismo (+2 dano)', 'Combate com Armas Grandes', 'Proteção'],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'half',
    castingAbility: 'CHA',
    featuresByLevel: {
      1: ['Sentido Divino', 'Cura pelas Mãos (5 × nível PV)'],
      2: ['Estilo de Luta', 'Conjuração', 'Destruição Divina (Divine Smite +2d8 radiante)'],
      3: ['Saúde Divina', 'Juramento Sagrado'],
      5: ['Ataque Extra'],
      6: ['Aura de Proteção (+mod CAR nas salvaguardas)'],
      10: ['Aura de Coragem'],
      11: ['Destruição Divina Aprimorada (+1d8 radiante)'],
    },
    spellListByCircle: {
      1: ['Bênção', 'Escudo da Fé', 'Destruição Trovejante', 'Curar Ferimentos'],
      2: ['Convocar Montaria', 'Restauração Menor', 'Ajuda'],
      3: ['Revivificar', 'Aura de Vitalidade', 'Dissipar Magia'],
      4: ['Banimento', 'Escudo da Fé Aprimorado'],
      5: ['Arma Sagrada', 'Onda Destrutiva'],
    },
  },
  ranger: {
    id: 'ranger',
    hitDie: 10,
    primaryOrder: ['DEX', 'WIS', 'CON', 'STR', 'INT', 'CHA'],
    savingThrows: ['STR', 'DEX'],
    subclassLevel: 3,
    subclassTitle: 'Arquétipo de Patrulheiro',
    subclasses: [
      { id: 'hunter', name: 'Caçador', description: 'Matador de Colossos (+1d8 dano em alvo ferido) e Defesa Multiataque.' },
      { id: 'beast_master', name: 'Mestre das Feras', description: 'Companheiro animal vinculado em combate.' },
    ],
    fightingStyleLevel: 2,
    fightingStyles: ['Arquearia (+2 acerto à distância)', 'Combate com Duas Armas', 'Defesa (+1 CA)', 'Duelismo'],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'half',
    castingAbility: 'WIS',
    featuresByLevel: {
      1: ['Inimigo Favorito', 'Explorador Natural'],
      2: ['Estilo de Luta', 'Conjuração'],
      3: ['Arquétipo de Patrulheiro', 'Consciência Primitiva'],
      5: ['Ataque Extra'],
      8: ['Passo Firme'],
      14: ['Sumir (Vanish — Esconder como ação bônus)'],
    },
    spellListByCircle: {
      1: ['Marca do Caçador', 'Bom Fruto', 'Curar Ferimentos', 'Salto'],
      2: ['Passos Sem Pegadas', 'Crescimento de Espinhos', 'Restauração Menor'],
      3: ['Saraivada de Espinhos', 'Conjurar Animais'],
      4: ['Movimentação Livre', 'Localizar Criatura'],
      5: ['Aljava Veloz', 'Comunhão com a Natureza'],
    },
  },
  rogue: {
    id: 'rogue',
    hitDie: 8,
    primaryOrder: ['DEX', 'CON', 'INT', 'CHA', 'WIS', 'STR'],
    savingThrows: ['DEX', 'INT'],
    subclassLevel: 3,
    subclassTitle: 'Arquétipo de Ladino',
    subclasses: [
      { id: 'thief', name: 'Ladrão', description: 'Mãos Rápidas (ação bônus) e Segunda História (escalada).' },
      { id: 'assassin', name: 'Assassino', description: 'Crítico automático contra criaturas surpreendidas.' },
      { id: 'arcane_trickster', name: 'Trapaceiro Arcano', description: 'Truques de ilusão/encantamento e Mãos Mágicas invisíveis.' },
    ],
    asiLevels: ROGUE_ASI_LEVELS,
    casterType: 'none',
    featuresByLevel: {
      1: ['Especialização (Expertise)', 'Ataque Furtivo (1d6)', 'Gíria de Ladrão'],
      2: ['Ação Ardilosa (Cunning Action: Dash/Disengage/Hide bônus)'],
      3: ['Arquétipo de Ladino', 'Ataque Furtivo 2d6'],
      5: ['Esquiva Sobrenatural (Uncanny Dodge)', 'Ataque Furtivo 3d6'],
      7: ['Evasão', 'Ataque Furtivo 4d6'],
      11: ['Talento Confiável (mínimo 10 no d20)', 'Ataque Furtivo 6d6'],
      15: ['Mente Escorregadia (Prof. SAB)'],
    },
  },
  sorcerer: {
    id: 'sorcerer',
    hitDie: 6,
    primaryOrder: ['CHA', 'CON', 'DEX', 'WIS', 'INT', 'STR'],
    savingThrows: ['CON', 'CHA'],
    subclassLevel: 1,
    subclassTitle: 'Origem de Feitiçaria',
    subclasses: [
      { id: 'draconic', name: 'Linhagem Dracônica', description: '+1 PV/nível e CA base 13 + DES.' },
      { id: 'wild_magic', name: 'Magia Selvagem', description: 'Marés do Caos e surtos arcanos imprevisíveis.' },
    ],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'full',
    castingAbility: 'CHA',
    featuresByLevel: {
      1: ['Conjuração', 'Origem de Feitiçaria'],
      2: ['Fonte de Magia (Pontos de Feitiçaria)'],
      3: ['Metamagia (Magia Acelerada / Duplicada / Sutil)'],
      10: ['Metamagia Adicional'],
      20: ['Restauração Feiticeira'],
    },
    spellListByCircle: {
      0: ['Raio de Fogo', 'Raio de Gelo', 'Mãos Mágicas', 'Prestidigitação'],
      1: ['Mísseis Mágicos', 'Escudo Arcano', 'Mãos Flamejantes', 'Orbe Cromático'],
      2: ['Passo Nebuloso', 'Imagem Espelhada', 'Despedaçar', 'Teia'],
      3: ['Bola de Fogo', 'Contramágica', 'Velocidade', 'Relâmpago'],
      4: ['Invisibilidade Maior', 'Polimorfia', 'Muralha de Fogo'],
      5: ['Cone de Frio', 'Telecinese', 'Animar Objetos'],
      6: ['Corrente de Relâmpagos', 'Desintegrar', 'Raio Solar'],
      7: ['Bola de Fogo Controlável', 'Dedo da Morte', 'Teletransporte'],
      8: ['Explosão Solar', 'Dominar Monstro', 'Terremoto'],
      9: ['Chuva de Meteoros', 'Desejo', 'Palavra de Poder: Matar'],
    },
  },
  warlock: {
    id: 'warlock',
    hitDie: 8,
    primaryOrder: ['CHA', 'CON', 'DEX', 'WIS', 'INT', 'STR'],
    savingThrows: ['WIS', 'CHA'],
    subclassLevel: 1,
    subclassTitle: 'Patrono Transcendental',
    subclasses: [
      { id: 'fiend', name: 'O Corruptor (The Fiend)', description: 'Bênção do Obscuro (PV temporários ao abater inimigo) e magias de fogo.' },
      { id: 'great_old_one', name: 'O Grande Antigo (The Great Old One)', description: 'Mente Desperta (telepatia 30 ft) e poderes psíquicos.' },
      { id: 'archfey', name: 'A Arquifada (The Archfey)', description: 'Presença Feérica (enfeitiçar/amedrontar em área).' },
    ],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'pact',
    castingAbility: 'CHA',
    featuresByLevel: {
      1: ['Patrono Transcendental', 'Magia de Pacto (Pact Magic)'],
      2: ['Invocações Místicas (Explosão Agonizante +CAR no dano)'],
      3: ['Dádiva do Pacto (Tomo / Lâmina / Corrente)'],
      5: ['Rajada Mística (2 raios) + 3ª Invocação'],
      11: ['Arcanum Místico (6º círculo)'],
      20: ['Mestre Místico'],
    },
    spellListByCircle: {
      0: ['Rajada Mística', 'Toque Macabro', 'Ilusão Menor', 'Mãos Mágicas'],
      1: ['Bruxaria (Hex)', 'Repreensão Infernal', 'Armadura de Agathys', 'Enfeitiçar Pessoa'],
      2: ['Passo Nebuloso', 'Escuridão', 'Despedaçar', 'Imagem Espelhada'],
      3: ['Contramágica', 'Fome de Hadar', 'Dissipar Magia', 'Voo'],
      4: ['Porta Dimensional', 'Banimento', 'Terreno Alucinógeno'],
      5: ['Imobilizar Monstro', 'Contato Extraplanar'],
    },
  },
  wizard: {
    id: 'wizard',
    hitDie: 6,
    primaryOrder: ['INT', 'CON', 'DEX', 'WIS', 'CHA', 'STR'],
    savingThrows: ['INT', 'WIS'],
    subclassLevel: 2,
    subclassTitle: 'Tradição Arcana',
    subclasses: [
      { id: 'evocation', name: 'Escola de Evocação', description: 'Esculpir Magias protege aliados dentro de magias de área (Bola de Fogo).' },
      { id: 'abjuration', name: 'Escola de Abjuração', description: 'Égide Arcana absorve dano com barreira recarregável.' },
      { id: 'divination', name: 'Escola de Adivinhação', description: 'Presságio (Portent): substitui rolagens de d20 pré-roladas.' },
    ],
    asiLevels: STANDARD_ASI_LEVELS,
    casterType: 'full',
    castingAbility: 'INT',
    featuresByLevel: {
      1: ['Conjuração Arcana', 'Recuperação Arcana'],
      2: ['Tradição Arcana'],
      6: ['Característica da Tradição (nv 6)'],
      10: ['Característica da Tradição (nv 10)'],
      18: ['Maestria em Magia'],
      20: ['Magia Assinatura'],
    },
    spellListByCircle: {
      0: ['Raio de Fogo', 'Mãos Mágicas', 'Prestidigitação', 'Toque Chocante'],
      1: ['Mísseis Mágicos', 'Escudo Arcano', 'Armadura Arcana', 'Mãos Flamejantes', 'Detectar Magia'],
      2: ['Passo Nebuloso', 'Teia', 'Imagem Espelhada', 'Invisibilidade'],
      3: ['Bola de Fogo', 'Contramágica', 'Voo', 'Dissipar Magia'],
      4: ['Muralha de Fogo', 'Porta Dimensional', 'Polimorfia', 'Invisibilidade Maior'],
      5: ['Cone de Frio', 'Muralha de Energia', 'Animar Objetos'],
      6: ['Corrente de Relâmpagos', 'Desintegrar', 'Globo de Invulnerabilidade'],
      7: ['Bola de Fogo Controlável', 'Dedo da Morte', 'Teletransporte'],
      8: ['Explosão Solar', 'Dominar Monstro', 'Labirinto'],
      9: ['Chuva de Meteoros', 'Desejo', 'Parar o Tempo'],
    },
  },
};

export function normalizeRaceId(raw: string): string {
  const key = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const found = SRD_RACES.find((r) => r.id === key);
  if (found) return found.id;
  if (key.includes('alto_elfo') || key.includes('high_elf')) return 'high_elf';
  if (key.includes('elf')) return 'elf';
  if (key.includes('colina') || key.includes('hill')) return 'hill_dwarf';
  if (key.includes('anao') || key.includes('anão') || key.includes('dwarf')) return 'dwarf';
  if (key.includes('pés_leves') || key.includes('pes_leves') || key.includes('lightfoot')) return 'lightfoot_halfling';
  if (key.includes('halfling')) return 'halfling';
  if (key.includes('rochas') || key.includes('rock_gnome')) return 'rock_gnome';
  if (key.includes('gnom')) return 'gnome';
  if (key.includes('dracon') || key.includes('dragon')) return 'dragonborn';
  if (key.includes('meio_elf') || key.includes('half_elf')) return 'half_elf';
  if (key.includes('meio_orc') || key.includes('half_orc')) return 'half_orc';
  if (key.includes('tiefling')) return 'tiefling';
  return 'human';
}

export function normalizeClassId(raw: string): string {
  const key = raw.trim().toLowerCase();
  if (SRD_CLASSES[key]) return key;
  if (key.includes('barb') || key.includes('bárb')) return 'barbarian';
  if (key.includes('bard')) return 'bard';
  if (key.includes('cler') || key.includes('clér')) return 'cleric';
  if (key.includes('druid')) return 'druid';
  if (key.includes('fight') || key.includes('guerr')) return 'fighter';
  if (key.includes('monk') || key.includes('mong')) return 'monk';
  if (key.includes('palad')) return 'paladin';
  if (key.includes('rang') || key.includes('patrulh')) return 'ranger';
  if (key.includes('rogu') || key.includes('ladin')) return 'rogue';
  if (key.includes('sorc') || key.includes('feitic')) return 'sorcerer';
  if (key.includes('warl') || key.includes('brux')) return 'warlock';
  if (key.includes('wiz') || key.includes('mag')) return 'wizard';
  return 'fighter';
}

// SRD 5.1 Full Caster Spell Slots [level 1..20] -> circle 1..5+
const FULL_CASTER_SLOTS: Record<number, Record<number, number>> = {
  1: { 1: 2 },
  2: { 1: 3 },
  3: { 1: 4, 2: 2 },
  4: { 1: 4, 2: 3 },
  5: { 1: 4, 2: 3, 3: 2 },
  6: { 1: 4, 2: 3, 3: 3 },
  7: { 1: 4, 2: 3, 3: 3, 4: 1 },
  8: { 1: 4, 2: 3, 3: 3, 4: 2 },
  9: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 1 },
  10: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 },
  11: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1 },
  12: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1 },
  13: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1 },
  14: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1 },
  15: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1 },
  16: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1 },
  17: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1, 7: 1, 8: 1, 9: 1 },
  18: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 1, 7: 1, 8: 1, 9: 1 },
  19: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 1, 8: 1, 9: 1 },
  20: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 2, 8: 1, 9: 1 },
};

export function computeSpellSlotsForLevel(
  casterType: SrdClassMeta['casterType'],
  level: number
): Record<number, { total: number; used: number }> {
  const lvl = Math.max(1, Math.min(20, level));
  if (casterType === 'none') return {};
  if (casterType === 'pact') {
    const slotCount = lvl === 1 ? 1 : lvl <= 10 ? 2 : lvl <= 16 ? 3 : 4;
    const slotLevel = Math.min(5, Math.ceil(lvl / 2));
    return { [slotLevel]: { total: slotCount, used: 0 } };
  }
  const effectiveLevel =
    casterType === 'full' ? lvl : lvl < 2 ? 0 : Math.ceil(lvl / 2);
  if (effectiveLevel <= 0) return {};
  const row = FULL_CASTER_SLOTS[effectiveLevel] ?? {};
  const out: Record<number, { total: number; used: number }> = {};
  for (const [circle, total] of Object.entries(row)) {
    out[Number(circle)] = { total, used: 0 };
  }
  return out;
}

export function computeHeroProgressionStats(config: HeroProgressionConfig) {
  const raceMeta = SRD_RACES.find((r) => r.id === normalizeRaceId(config.raceId)) ?? SRD_RACES[0];
  const classMeta = SRD_CLASSES[normalizeClassId(config.classId)] ?? SRD_CLASSES.fighter;
  const level = Math.max(1, Math.min(20, config.level));

  // Base standard array [15, 14, 13, 12, 10, 8] distributed by class priority
  const standardArray = [15, 14, 13, 12, 10, 8];
  const scores: Record<AbilityKey, number> = {
    STR: 10,
    DEX: 10,
    CON: 10,
    INT: 10,
    WIS: 10,
    CHA: 10,
  };
  classMeta.primaryOrder.forEach((ab, idx) => {
    scores[ab] = standardArray[idx] ?? 10;
  });

  // Apply racial bonuses
  for (const [ab, bonus] of Object.entries(raceMeta.bonuses)) {
    scores[ab as AbilityKey] += bonus ?? 0;
  }

  // Apply ASI choices up to level
  for (const asi of config.asiChoices) {
    if (asi.level > level) continue;
    if (asi.mode === 'plus2') {
      scores[asi.primary] = Math.min(20, scores[asi.primary] + 2);
    } else {
      scores[asi.primary] = Math.min(20, scores[asi.primary] + 1);
      if (asi.secondary) {
        scores[asi.secondary] = Math.min(20, scores[asi.secondary] + 1);
      }
    }
  }

  const conMod = Math.floor((scores.CON - 10) / 2);
  const dexMod = Math.floor((scores.DEX - 10) / 2);
  const wisMod = Math.floor((scores.WIS - 10) / 2);

  // Level 1 HP = hitDie + conMod; each subsequent level uses per-level roll (if set) or average/max + conMod
  const lv1Hp = Math.max(1, classMeta.hitDie + conMod);
  let totalHp = lv1Hp;
  const defaultDieGain =
    config.hpMethod === 'max' ? classMeta.hitDie : classMeta.hitDie / 2 + 1;
  for (let lv = 2; lv <= level; lv++) {
    const roll = config.hpPerLevelRolls?.[lv];
    const baseDie =
      typeof roll === 'number' && roll >= 1 && roll <= classMeta.hitDie
        ? roll
        : defaultDieGain;
    totalHp += Math.max(1, baseDie + conMod);
  }
  const racialHp = (raceMeta.hpPerLevelBonus ?? 0) * level;
  const draconicBonus =
    classMeta.id === 'sorcerer' && config.subclass.toLowerCase().includes('drac') ? level : 0;
  const maxHp = Math.max(level, totalHp + racialHp + draconicBonus);

  // Base AC considering class & fighting style
  let ac = 10 + dexMod;
  if (classMeta.id === 'barbarian') ac = 10 + dexMod + conMod;
  else if (classMeta.id === 'monk') ac = 10 + dexMod + wisMod;
  else if (classMeta.id === 'fighter' || classMeta.id === 'paladin') ac = 16;
  else if (classMeta.id === 'cleric' || classMeta.id === 'ranger') ac = 14 + Math.min(2, dexMod);
  else if (classMeta.id === 'sorcerer' && config.subclass.toLowerCase().includes('drac')) {
    ac = 13 + dexMod;
  }
  if (config.fightingStyle?.includes('Defesa')) {
    ac += 1;
  }

  const proficiencyBonus = 2 + Math.floor((level - 1) / 4);
  const spellSlotsLevels = computeSpellSlotsForLevel(classMeta.casterType, level);

  const unlockedFeatures: string[] = [];
  for (let lv = 1; lv <= level; lv++) {
    const feats = classMeta.featuresByLevel[lv];
    if (feats) {
      for (const f of feats) {
        unlockedFeatures.push(`Nv.${lv}: ${f}`);
      }
    }
  }

  return {
    level,
    proficiencyBonus,
    hp: maxHp,
    ac,
    speed: raceMeta.speed + (classMeta.id === 'barbarian' && level >= 5 ? 10 : 0) + (classMeta.id === 'monk' && level >= 2 ? 10 : 0),
    scores,
    savingThrowProficiencies: classMeta.savingThrows,
    spellSlots: { levels: spellSlotsLevels },
    features: unlockedFeatures,
    subclass: level >= classMeta.subclassLevel ? config.subclass : '',
    fightingStyle:
      classMeta.fightingStyleLevel && level >= classMeta.fightingStyleLevel
        ? config.fightingStyle || ''
        : '',
    spells: config.selectedSpells,
    asiChoices: config.asiChoices.filter((a) => a.level <= level),
  };
}
