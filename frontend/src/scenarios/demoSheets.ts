/**
 * demoSheets.ts
 * Authoritative 5e sheets registry for all 3 tactical demo scenarios:
 * - Peaceful Village: hero_valeros, hero_lyra, npc_elder_aldous, npc_blacksmith_brokk, npc_guard_roderic
 * - Forest Ambush: hero_valeros, hero_lyra, enemy_goblin_1, enemy_goblin_2, enemy_goblin_boss
 * - Boss Lair: boss_malakor (Karthus, o Devorador), hero_valeros, hero_lyra
 * Location: src/scenarios/demoSheets.ts
 */

import type { WorldEntitySheet } from '../types';
import { villageEntities } from './village';
import { ambushEntities } from './ambush';
import { bossLairEntities } from './bossLair';
import { lote01Sheets } from '../sheets/lote01Sheets';

import { lote02Sheets } from '../sheets/lote02Sheets';

import { lote03Sheets } from '../sheets/lote03Sheets';

import { lote04Sheets } from '../sheets/lote04Sheets';

import { lote05Sheets } from '../sheets/lote05Sheets';

import { lote06Sheets } from '../sheets/lote06Sheets';

import { lote07Sheets } from '../sheets/lote07Sheets';

import { lote08Sheets } from '../sheets/lote08Sheets';

import { lote09Sheets } from '../sheets/lote09Sheets';

import { lote10Sheets } from '../sheets/lote10Sheets';

import { lote11Sheets } from '../sheets/lote11Sheets';

import { lote12Sheets } from '../sheets/lote12Sheets';

import { lote13Sheets } from '../sheets/lote13Sheets';

import { lote14Sheets } from '../sheets/lote14Sheets';

import { lote15Sheets } from '../sheets/lote15Sheets';

import { lote16Sheets } from '../sheets/lote16Sheets';

import { lote17Sheets } from '../sheets/lote17Sheets';

import { lote18Sheets } from '../sheets/lote18Sheets';

import { lote19Sheets } from '../sheets/lote19Sheets';

import { lote20Sheets } from '../sheets/lote20Sheets';

import { lote21Sheets } from '../sheets/lote21Sheets';

import { lote22Sheets } from '../sheets/lote22Sheets';

import { lote23Sheets } from '../sheets/lote23Sheets';

import { lote24Sheets } from '../sheets/lote24Sheets';

import { lote25Sheets } from '../sheets/lote25Sheets';

import { lote26Sheets } from '../sheets/lote26Sheets';

import { lote27Sheets } from '../sheets/lote27Sheets';

import { lote28Sheets } from '../sheets/lote28Sheets';

import { lote29Sheets } from '../sheets/lote29Sheets';

import { lote30Sheets } from '../sheets/lote30Sheets';

import { lote31Sheets } from '../sheets/lote31Sheets';

import { lote32Sheets } from '../sheets/lote32Sheets';

import { lote33Sheets } from '../sheets/lote33Sheets';

import { lote34Sheets } from '../sheets/lote34Sheets';

import { lote35Sheets } from '../sheets/lote35Sheets';

import { lote36Sheets } from '../sheets/lote36Sheets';

import { lote37Sheets } from '../sheets/lote37Sheets';

import { lote38Sheets } from '../sheets/lote38Sheets';

import { lote39Sheets } from '../sheets/lote39Sheets';

import { lote40Sheets } from '../sheets/lote40Sheets';

import { lote41Sheets } from '../sheets/lote41Sheets';

import { lote42Sheets } from '../sheets/lote42Sheets';

import { lote43Sheets } from '../sheets/lote43Sheets';

import { lote44Sheets } from '../sheets/lote44Sheets';

import { lote45Sheets } from '../sheets/lote45Sheets';

import { lote46Sheets } from '../sheets/lote46Sheets';

import { lote47Sheets } from '../sheets/lote47Sheets';

import { lote48Sheets } from '../sheets/lote48Sheets';

import { lote49Sheets } from '../sheets/lote49Sheets';

import { lote50Sheets } from '../sheets/lote50Sheets';

import { lote51Sheets } from '../sheets/lote51Sheets';

import { lote52Sheets } from '../sheets/lote52Sheets';

import { lote53Sheets } from '../sheets/lote53Sheets';

import { lote54Sheets } from '../sheets/lote54Sheets';

import { lote55Sheets } from '../sheets/lote55Sheets';

import { lote56Sheets } from '../sheets/lote56Sheets';

import { lote57Sheets } from '../sheets/lote57Sheets';

import { lote58Sheets } from '../sheets/lote58Sheets';

import { lote59Sheets } from '../sheets/lote59Sheets';

import { lote60Sheets } from '../sheets/lote60Sheets';

import { lote61Sheets } from '../sheets/lote61Sheets';

import { lote62Sheets } from '../sheets/lote62Sheets';

import { lote63Sheets } from '../sheets/lote63Sheets';

import { lote64Sheets } from '../sheets/lote64Sheets';

import { lote65Sheets } from '../sheets/lote65Sheets';

import { lote66Sheets } from '../sheets/lote66Sheets';

import { lote67Sheets } from '../sheets/lote67Sheets';

import { lote68Sheets } from '../sheets/lote68Sheets';

import { lote69Sheets } from '../sheets/lote69Sheets';

import { lote70Sheets } from '../sheets/lote70Sheets';

import { lote71Sheets } from '../sheets/lote71Sheets';

export const demoEntitySheets: Record<string, WorldEntitySheet> = {
  ...villageEntities,
  ...ambushEntities,
  ...bossLairEntities,
  ...lote01Sheets,
  ...lote02Sheets,
  ...lote03Sheets,
  ...lote04Sheets,
  ...lote05Sheets,
  ...lote06Sheets,
  ...lote07Sheets,
  ...lote08Sheets,
  ...lote09Sheets,
  ...lote10Sheets,
  ...lote11Sheets,
  ...lote12Sheets,
  ...lote13Sheets,
  ...lote14Sheets,
  ...lote15Sheets,
  ...lote16Sheets,
  ...lote17Sheets,
  ...lote18Sheets,
  ...lote19Sheets,
  ...lote20Sheets,
  ...lote21Sheets,
  ...lote22Sheets,
  ...lote23Sheets,
  ...lote24Sheets,
  ...lote25Sheets,
  ...lote26Sheets,
  ...lote27Sheets,
  ...lote28Sheets,
  ...lote29Sheets,
  ...lote30Sheets,
  ...lote31Sheets,
  ...lote32Sheets,
  ...lote33Sheets,
  ...lote34Sheets,
  ...lote35Sheets,
  ...lote36Sheets,
  ...lote37Sheets,
  ...lote38Sheets,
  ...lote39Sheets,
  ...lote40Sheets,
  ...lote41Sheets,
  ...lote42Sheets,
  ...lote43Sheets,
  ...lote44Sheets,
  ...lote45Sheets,
  ...lote46Sheets,
  ...lote47Sheets,
  ...lote48Sheets,
  ...lote49Sheets,
  ...lote50Sheets,
  ...lote51Sheets,
  ...lote52Sheets,
  ...lote53Sheets,
  ...lote54Sheets,
  ...lote55Sheets,
  ...lote56Sheets,
  ...lote57Sheets,
  ...lote58Sheets,
  ...lote59Sheets,
  ...lote60Sheets,
  ...lote61Sheets,
  ...lote62Sheets,
  ...lote63Sheets,
  ...lote64Sheets,
  ...lote65Sheets,
  ...lote66Sheets,
  ...lote67Sheets,
  ...lote68Sheets,
  ...lote69Sheets,
  ...lote70Sheets,
  ...lote71Sheets,
  // Alias for Boss Karthus / Malakor lookup
  boss_karthus: bossLairEntities.boss_malakor,
};

export function getDemoEntitySheet(id: string): WorldEntitySheet | undefined {
  return demoEntitySheets[id];
}
