/**
 * scene.ts
 * Authoritative TypeScript Type Contracts for Tactical RPG Scenes.
 * Directly aligned with Rust backend (src/narrative/living_scene.rs & src/map/grid.rs).
 */

import type { TurnParticipant } from './token';

/**
 * Tactical Scene Modes (R1):
 * - 'descriptive': Tokens are locked (non-draggable). Focus on ambient inspection & narrative.
 * - 'combat': Rapid tactical movement enabled only for active turn player, Dijkstra halos active.
 */
export type SceneMode = 'descriptive' | 'combat';

/**
 * 7 Supported Tactical Biomes (R4)
 */
export type Biome = 'village' | 'forest' | 'dungeon' | 'tavern' | 'swamp' | 'snow' | 'road';

/**
 * Tactical Obstacle Categories (SRD 5e / map engine)
 */
export type ObstacleType = 'cover' | 'hazard' | 'difficult_terrain' | 'chokepoint';

/**
 * Tactical Cover Degrees
 */
export type CoverType = 'none' | 'half' | 'three_quarters' | 'full';

/**
 * Tactical Scene Obstacle & Cover Object (src/narrative/living_scene.rs:165-174)
 */
export interface SceneObstacle {
  id: string;
  name: string;
  obstacle_type: ObstacleType;
  x: number; // Position in feet (0..60)
  y: number; // Position in feet (0..40)
  radius_ft: number; // e.g. 4 or 5 ft
  mechanical_effect: string; // e.g. "+2 CA (Cobertura Parcial)"
  // Tactical simulation attributes (R4 props catalog)
  blocks_movement?: boolean;
  blocks_sight?: boolean;
  cover?: CoverType;
  asset_id?: string;
  image_url?: string;
}

/**
 * Scene Objectives preventing narrative looping (src/narrative/living_scene.rs:4-9)
 */
export interface SceneObjective {
  id: string;
  description: string;
  completed: boolean;
  completion_trigger?: string | null;
}

/**
 * Scene Resolution Reasons (src/narrative/living_scene.rs:12-17)
 */
export type SceneResolutionReason =
  | 'ObjectivesCompleted'
  | 'PartyDeparted'
  | 'PartyDefeated'
  | 'ManualResolution';

/**
 * Rarity categories for Scene Loot
 */
export type ItemRarity = 'Common' | 'Uncommon' | 'Rare' | 'VeryRare' | 'Legendary' | 'Artifact';

/**
 * Discoverable tactical loot item (src/narrative/living_scene.rs:209-222)
 */
export interface SceneLootItem {
  id: string;
  name: string;
  item_type: string; // "Arma Mágica", "Armadura", "Poção", "Relíquia", etc.
  description: string;
  rarity: ItemRarity;
  mechanical_bonus?: string | null;
  location_hint: string;
  is_claimed: boolean;
  claimed_by?: string | null;
  is_hidden?: boolean;
}

/**
 * Three-Tier Action System (Três Vias) (src/narrative/living_scene.rs:98-106)
 */
export type ViaType = 'via1' | 'via2' | 'via3' | 'end_turn';

/**
 * Interaction turn recorded in scene history (src/narrative/living_scene.rs:197-207)
 */
export interface SceneInteractionTurn {
  turn_number: number;
  actor_id: string;
  actor_name: string;
  via_type: ViaType;
  player_input: string;
  mechanical_intent?: Record<string, unknown> | null;
  rules_result?: Record<string, unknown> | null;
  environment_reaction: string;
}

/**
 * AI-generated scenario interaction option
 */
export interface ScenarioOption {
  id: string;
  title?: string;
  text?: string;
  description?: string;
  skillCheckSuggested?: {
    skill: string;
    dcEstimate: number;
  };
  [key: string]: unknown;
}

/**
 * LivingScene: Master tactical scene representation from Rust backend.
 * src/narrative/living_scene.rs:228-262
 */
export interface LightSource {
  id: string;
  x: number;
  y: number;
  bright_ft: number;
  dim_ft: number;
  owner_id?: string | null;
  movable?: boolean;
}

export interface MapPathFeature {
  id: string;
  name: string;
  kind: string; // "street" | "road" | "river" | "bridge" | "wall"
  texture: string;
  width_ft: number;
  points: [number, number][];
  is_difficult_terrain?: boolean;
  blocks_movement?: boolean;
}

export interface MapZoneFeature {
  id: string;
  name: string;
  texture: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape?: string; // "rect" | "ellipse"
  is_difficult_terrain?: boolean;
}

export interface MapBuildingFeature {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  roof_texture: string;
  floor_texture?: string;
  ridge_axis?: string; // "horizontal" | "vertical"
  door_side?: string | null;
  blocks_movement?: boolean;
  blocks_sight?: boolean;
  show_interior?: boolean;
}

export interface MapPropFeature {
  id: string;
  name: string;
  kind: string; // "tree" | "bush" | "well" | "cart" | "crates" | "campfire" | "boulder"
  x: number;
  y: number;
  radius_ft?: number;
}

export interface MapBlueprint {
  base_terrain: string;
  spatial_summary?: string | null;
  paths: MapPathFeature[];
  zones: MapZoneFeature[];
  buildings: MapBuildingFeature[];
  canopy_props: MapPropFeature[];
}

export interface LivingScene {
  scene_id: string;
  campaign_id: string;
  title: string;
  location: string;
  chapter: number;
  is_active: boolean;
  objectives: SceneObjective[];
  participants: TurnParticipant[];
  current_participant_index: number;
  round_number: number;
  turn_history: SceneInteractionTurn[];
  resolution: SceneResolutionReason | null;
  summary: string | null;
  opening_narration?: string | null;
  active_npcs?: string[];
  scenario_options?: ScenarioOption[];
  scene_loot?: SceneLootItem[];
  consumed_scenario_options?: string[];
  world_prologue?: string | null;
  in_combat: boolean;
  obstacles: SceneObstacle[];
  xp_awarded?: boolean;
  total_xp_awarded?: number;
  biome?: Biome;
  grid_cols?: number;
  grid_rows?: number;
  light_sources?: LightSource[];
  cell_size?: number;
  map_blueprint?: MapBlueprint | null;
}

/**
 * Tactical Grid Geometry Constants (60ft x 40ft field = 12 x 8 grid of 5ft squares)
 */
export const FIELD_WIDTH_FT = 60;
export const FIELD_HEIGHT_FT = 40;
export const TILE_SIZE_FT = 5;
export const GRID_COLS = 12; // 60 / 5
export const GRID_ROWS = 8;  // 40 / 5

export interface FeetCoordinate {
  x: number; // 0..60
  y: number; // 0..40
}

export interface GridCoordinate {
  gx: number; // 0..11
  gy: number; // 0..7
}

export interface StageTransform {
  x: number;
  y: number;
  scale: number;
}
