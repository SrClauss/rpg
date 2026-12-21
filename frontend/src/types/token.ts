/**
 * token.ts
 * Authoritative TypeScript Type Contracts for Tactical Tokens and Turn Participants.
 * Directly aligned with Rust backend (src/narrative/living_scene.rs:20-87).
 */

import type { WorldEntitySheet, Monster } from './sheet';

/**
 * Standard D&D 5e Conditions (SRD 5.1 & src/rules/conditions.rs:37-57)
 */
export type StandardCondition =
  | 'Blinded'
  | 'Charmed'
  | 'Deafened'
  | 'Frightened'
  | 'Grappled'
  | 'Incapacitated'
  | 'Invisible'
  | 'Paralyzed'
  | 'Petrified'
  | 'Poisoned'
  | 'Prone'
  | 'Restrained'
  | 'Stunned'
  | 'Unconscious'
  | 'Diseased'
  | 'Madness'
  | 'Berserk'
  | 'Surprised';

export type Condition = StandardCondition | { Exhaustion: number } | string;

/**
 * Per-turn Tactical Actions Budget (SRD 5e Action Economy)
 * src/narrative/living_scene.rs:20-25
 */
export interface ActionsBudget {
  action_used: boolean;
  bonus_action_used: boolean;
  reaction_used: boolean;
  movement_remaining_ft: number; // Starts at base_speed_ft (e.g. 25ft or 30ft), decrements as token moves
  base_speed_ft?: number;
}

/**
 * Token Role classification for badges and styling
 */
export type TokenRole =
  | 'Fighter'
  | 'Paladin'
  | 'Rogue'
  | 'Wizard'
  | 'Ranger'
  | 'Cleric'
  | 'Barbarian'
  | 'Druid'
  | 'Bard'
  | 'Monk'
  | 'Sorcerer'
  | 'Warlock'
  | 'Inimigo'
  | 'Chefe'
  | 'Aliado'
  | string;

/**
 * Tactical Turn Participant (Token on Canvas)
 * src/narrative/living_scene.rs:64-87
 */
export interface TurnParticipant {
  id: string; // e.g. "player_host", "npc_act1_1"
  name: string;
  is_player: boolean;
  is_hostile: boolean;
  initiative: number;
  initiative_roll?: number;
  initiative_modifier?: number;
  current_hp: number;
  max_hp: number;
  armor_class: number;
  is_dead: boolean;
  actions_budget: ActionsBudget;
  position: [number, number] | null; // Coordinate in feet: [X (0..60), Y (0..40)]
  token_role?: TokenRole | null;
  // Visual / Spritesheet rendering metadata
  sprite_coords?: { row: number; col: number }; // 0..4 for 5x5 sheet
  token_image?: string; // Direct path to individual sliced token webp (e.g. /assets/tokens/lotes/...)
  active_conditions?: Condition[];
  level_or_cr?: string | number;
}

/**
 * Direct Token Badges display attributes (R2)
 */
export interface TokenBadges {
  name: string;
  currentHp: number;
  maxHp: number;
  armorClass: number;
  levelOrCr: string | number;
  hpPercent: number; // 0..100
  hpColorStatus: 'green' | 'yellow' | 'red'; // green > 50%, yellow 20-50%, red < 20%
  conditions: Condition[];
  isDead: boolean;
  isCurrentTurn: boolean;
}

/**
 * Movement halos computed via Dijkstra/BFS (R1, R5)
 */
export interface MovementHalo {
  normalCells: Set<string>; // Set of "gx,gy" strings reachable with standard speed (30ft)
  dashCells: Set<string>;   // Set of "gx,gy" strings reachable with dash (60ft)
  distances: Map<string, number>; // "gx,gy" -> cost in feet
}

/**
 * Hover card anchor payload (R3)
 */
export interface HoveredTokenInfo {
  token: TurnParticipant;
  sheet?: WorldEntitySheet | Monster | null;
  screenPos: { x: number; y: number };
}
