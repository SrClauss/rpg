import type { AbilityKey } from './srdClassProgression';

export interface WildShapeBeastForm {
  id: string;
  name: string;
  cr: number;
  hp: number;
  ac: number;
  speedFt: number;
  physicalScores: Pick<Record<AbilityKey, number>, 'STR' | 'DEX' | 'CON'>;
  attacks: string[];
}

export interface DruidSheetSnapshot {
  hp: number;
  maxHp: number;
  ac: number;
  speedFt: number;
  scores: Record<AbilityKey, number>;
  activeForm?: WildShapeBeastForm | null;
  savedOriginalSheet?: {
    hp: number;
    maxHp: number;
    ac: number;
    speedFt: number;
    STR: number;
    DEX: number;
    CON: number;
  } | null;
}

export const WILD_SHAPE_BEASTS: WildShapeBeastForm[] = [
  {
    id: 'wolf',
    name: 'Lobo',
    cr: 0.25,
    hp: 11,
    ac: 13,
    speedFt: 40,
    physicalScores: { STR: 12, DEX: 15, CON: 12 },
    attacks: ['Mordida (+4, 2d4+2 perfurante, derruba)'],
  },
  {
    id: 'panther',
    name: 'Pantera',
    cr: 0.25,
    hp: 13,
    ac: 12,
    speedFt: 50,
    physicalScores: { STR: 14, DEX: 15, CON: 10 },
    attacks: ['Mordida (+4, 1d6+2)', 'Garras (+4, 1d4+2)'],
  },
  {
    id: 'brown_bear',
    name: 'Urso Pardo',
    cr: 1,
    hp: 34,
    ac: 11,
    speedFt: 40,
    physicalScores: { STR: 19, DEX: 10, CON: 16 },
    attacks: ['Mordida (+6, 1d8+4)', 'Garras (+6, 2d6+4)'],
  },
  {
    id: 'giant_eagle',
    name: 'Águia Gigante',
    cr: 1,
    hp: 26,
    ac: 13,
    speedFt: 80,
    physicalScores: { STR: 16, DEX: 17, CON: 13 },
    attacks: ['Bico (+5, 1d6+3)', 'Garras (+5, 2d6+3)'],
  },
  {
    id: 'mammoth',
    name: 'Mamute',
    cr: 6,
    hp: 126,
    ac: 13,
    speedFt: 40,
    physicalScores: { STR: 24, DEX: 9, CON: 21 },
    attacks: ['Presas (+10, 4d8+7)', 'Pisotear (+10, 4d10+7)'],
  },
];

/**
 * Transforma a ficha do Druida para a forma de besta (D&D 5e SRD Wild Shape):
 * - Substitui HP/maxHP, CA, deslocamento e atributos físicos (FOR, DES, CON).
 * - Preserva atributos mentais (INT, SAB, CAR) e salva a ficha original para reversão.
 */
export function applyWildShapeToSheet(
  sheet: DruidSheetSnapshot,
  beast: WildShapeBeastForm
): DruidSheetSnapshot {
  const original = sheet.savedOriginalSheet ?? {
    hp: sheet.hp,
    maxHp: sheet.maxHp,
    ac: sheet.ac,
    speedFt: sheet.speedFt,
    STR: sheet.scores.STR,
    DEX: sheet.scores.DEX,
    CON: sheet.scores.CON,
  };

  return {
    hp: beast.hp,
    maxHp: beast.hp,
    ac: beast.ac,
    speedFt: beast.speedFt,
    scores: {
      ...sheet.scores,
      STR: beast.physicalScores.STR,
      DEX: beast.physicalScores.DEX,
      CON: beast.physicalScores.CON,
    },
    activeForm: beast,
    savedOriginalSheet: original,
  };
}

/**
 * Reverte o Druida à ficha original, aplicando dano excedente (overflow) se a forma caiu a 0 PV.
 */
export function revertWildShapeOnSheet(
  sheet: DruidSheetSnapshot,
  overflowDamage = 0
): DruidSheetSnapshot {
  if (!sheet.savedOriginalSheet) return sheet;
  const orig = sheet.savedOriginalSheet;
  return {
    hp: Math.max(0, orig.hp - Math.max(0, overflowDamage)),
    maxHp: orig.maxHp,
    ac: orig.ac,
    speedFt: orig.speedFt,
    scores: {
      ...sheet.scores,
      STR: orig.STR,
      DEX: orig.DEX,
      CON: orig.CON,
    },
    activeForm: null,
    savedOriginalSheet: null,
  };
}
