/**
 * sheet.ts
 * Authoritative TypeScript Type Contracts for D&D 5e Character and Monster Sheets.
 * Directly aligned with Rust backend (src/narrative/entity_store.rs, src/rules/monsters/monster.rs, src/rules/character/attributes.rs).
 */

import type { Condition } from './token';

/**
 * 6 D&D 5e Core Ability Scores (with English and Portuguese aliases)
 */
export type AbilityKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';
export type AbilityKeyPt = 'STR' | 'DEX' | 'CON' | 'INT' | 'SAB' | 'CAR';

export interface AbilityScoreValue {
  score: number;
  modifier: number;
}

/**
 * Ability scores mapping structure
 */
export type AbilityScoresMap = Record<AbilityKey, number> | Record<string, number>;

/**
 * Helper to compute standard D&D 5e modifier: floor((score - 10) / 2)
 */
export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/**
 * Standard D&D 5e Damage Types (src/rules/equipment/weapons.rs:6-20)
 */
export type DamageType =
  | 'Slashing'
  | 'Piercing'
  | 'Bludgeoning'
  | 'Acid'
  | 'Cold'
  | 'Fire'
  | 'Force'
  | 'Lightning'
  | 'Necrotic'
  | 'Poison'
  | 'Psychic'
  | 'Radiant'
  | 'Thunder';

/**
 * Creature Size categories (SRD 5.1 & src/rules/monsters/monster.rs:8-15)
 */
export type CreatureSize =
  | 'Tiny'
  | 'Small'
  | 'Medium'
  | 'Large'
  | 'Huge'
  | 'Gargantuan';

/**
 * Creature Types (src/rules/monsters/monster.rs:45-61)
 */
export type CreatureType =
  | 'Aberration'
  | 'Beast'
  | 'Celestial'
  | 'Construct'
  | 'Dragon'
  | 'Elemental'
  | 'Fey'
  | 'Fiend'
  | 'Giant'
  | 'Humanoid'
  | 'Monstrosity'
  | 'Ooze'
  | 'Plant'
  | 'Undead'
  | { Humanoid?: string | null }
  | { Custom: string }
  | string;

/**
 * Special Monster Senses (src/rules/monsters/monster.rs:65-71)
 */
export type MonsterSense =
  | { type: 'Blindsight'; range_feet: number; blind_beyond?: boolean }
  | { type: 'Darkvision'; range_feet: number }
  | { type: 'Tremorsense'; range_feet: number }
  | { type: 'Truesight'; range_feet: number }
  | { type: 'PassivePerception'; value: number }
  | { Blindsight: { range_feet: number; blind_beyond: boolean } }
  | { Darkvision: { range_feet: number } }
  | { Tremorsense: { range_feet: number } }
  | { Truesight: { range_feet: number } }
  | { PassivePerception: number };

/**
 * Defenses and Resistances (src/rules/monsters/monster.rs:75-82)
 */
export interface Defenses {
  damage_vulnerabilities: DamageType[];
  damage_resistances: DamageType[];
  damage_immunities: DamageType[];
  condition_immunities: Condition[];
  nonmagical_physical_resistance?: boolean;
  nonmagical_physical_immunity?: boolean;
}

export type MonsterResistances = Defenses;

/**
 * Recharge Mechanism (e.g. Recharge 5-6) (src/rules/monsters/monster.rs:86-90)
 */
export interface RechargeMechanism {
  min_roll: number; // e.g. 5 for Recharge 5-6, 6 for Recharge 6
  is_charged: boolean;
}

/**
 * Usage limit for actions and traits (src/rules/monsters/monster.rs:110-114)
 */
export type UsageLimit =
  | 'AtWill'
  | { PerDay: number }
  | { Recharge: RechargeMechanism }
  | { type: 'at_will' }
  | { type: 'per_day'; count: number }
  | { type: 'recharge'; min_roll: number; is_charged: boolean };

/**
 * Combat Action Category (src/rules/monsters/monster.rs:128-134)
 */
export type ActionType =
  | 'Action'
  | 'BonusAction'
  | 'Reaction'
  | { LegendaryAction: { cost: number } }
  | 'LegendaryAction'
  | 'LairAction';

/**
 * Passive Trait (src/rules/monsters/monster.rs:138-142)
 */
export interface MonsterTrait {
  name: string;
  description: string;
}

/**
 * Active Combat Action (src/rules/monsters/monster.rs:154-160)
 */
export interface MonsterAction {
  name: string;
  action_type: ActionType;
  description: string;
  usage: UsageLimit;
  weapon?: unknown;
  attack_bonus?: number;
  damage?: string;
  save_dc?: number;
}

/**
 * Legendary & Lair Actions (src/rules/monsters/monster.rs:190-195)
 */
export interface LegendaryDetails {
  max_legendary_actions: number;
  current_legendary_actions: number;
  lair_description?: string | null;
  regional_effects?: string[];
}

/**
 * Innate Spellcasting (src/rules/monsters/monster.rs:118-124)
 */
export interface InnateSpellcasting {
  spellcasting_ability: string;
  dc: number;
  spell_attack_bonus: number;
  is_psionics: boolean;
  spells: [string, UsageLimit][];
}

/**
 * Monster Complete Model (src/rules/monsters/monster.rs:199-212)
 */
export interface Monster {
  id: string;
  name?: string;
  entity?: unknown;
  creature_type: CreatureType;
  size: CreatureSize;
  challenge_rating: number; // e.g. 0.125, 0.25, 0.5, 1.0, 10.0
  xp_reward: number;
  senses: MonsterSense[];
  resistances: Defenses;
  innate_spellcasting?: InnateSpellcasting | null;
  traits: MonsterTrait[];
  actions: MonsterAction[];
  legendary?: LegendaryDetails | null;
}

/**
 * Entity Types in World Store (src/narrative/entity_store.rs:9-14)
 */
export type EntityType = 'Npc' | 'Player' | 'Location' | 'Object';

/**
 * D&D 5e Mechanics Block in Entity Store (src/narrative/entity_store.rs:17-28)
 */
export interface EntityDndStats {
  armor_class: number;
  max_hp: number;
  current_hp: number;
  temporary_hp: number;
  ability_scores: Record<string, number>; // "STR", "DEX", "CON", "INT", "WIS", "CHA"
  proficiencies: string[];
  spell_slots_total: Record<number, number>;
  spell_slots_used: Record<number, number>;
  conditions: string[];
  class_resources?: Record<string, number>;
}

/**
 * Dynamic Memory & Reaction Modifiers (src/narrative/entity_store.rs:56-61)
 */
export interface TargetSpecificModifier {
  target_actor_id: string;
  dc_adjustment: number;
  dice_mode?: 'Advantage' | 'Disadvantage' | 'Normal' | null;
  reason: string;
}

/**
 * Psychological memory impact record (src/narrative/entity_store.rs:64-71)
 */
export interface MemoryImpactRecord {
  id: string;
  source_event_id: string;
  timestamp: string;
  description: string;
  psychological_impact: string;
  target_modifiers: TargetSpecificModifier[];
}

/**
 * WorldEntitySheet: Authoritative Entity Sheet stored in backend.
 * src/narrative/entity_store.rs:74-82
 */
export interface WorldEntitySheet {
  id: string;
  name: string;
  entity_type: EntityType;
  description: string;
  dnd_stats?: EntityDndStats | null;
  memory_impacts: MemoryImpactRecord[];
  custom_flags: Record<string, unknown>;
  // Optional hydrated monster data for rich hover cards
  monster_data?: Monster;
}
