/**
 * events.ts
 * Authoritative TypeScript Type Contracts for WebSocket and HTTP API communications.
 * Directly aligned with Rust backend (src/api/ws.rs, src/api/scene.rs, src/api/turn.rs, src/api/campaign.rs, src/state.rs).
 */

import type { LivingScene, SceneLootItem, SceneResolutionReason } from './scene';
import type { WorldEntitySheet } from './sheet';

/**
 * Multiplayer Player Slot in Campaign Manifest (src/state.rs:14-21)
 */
export interface PlayerSlot {
  player_number: number;
  player_id: string;
  player_name: string;
  class_name: string;
  player_code: string;
  is_host: boolean;
}

/**
 * Turn log entry for enemy/NPC turn resolution during end-turn
 * src/llm/environment_agent.rs:648-664
 */
export interface EnemyTurnLog {
  actor_id: string;
  actor: string;
  is_hostile: boolean;
  target_id: string;
  target: string;
  moved_to: [number, number];
  d20_roll: number;
  modifier: number;
  total_to_hit: number;
  target_ac: number;
  is_hit: boolean;
  is_critical: boolean;
  damage: number;
  target_hp_remaining: number;
  target_max_hp: number;
}

export type EnemyTurnSummary = EnemyTurnLog;

/**
 * Mechanical rules resolution results (src/llm/environment_agent.rs:1108-1198)
 */
export interface RulesAttackResult {
  status: 'success' | 'failure';
  action: 'attack';
  d20_roll: number;
  modifier: number;
  total_to_hit: number;
  target_ac: number;
  is_hit: boolean;
  is_critical: boolean;
  damage: number;
  target: string;
  target_hp_remaining: number;
  target_max_hp: number;
  target_killed: boolean;
}

export interface RulesSkillResult {
  status: 'success' | 'failure';
  action: 'skill_check' | 'flee';
  actor?: string;
  skill?: string;
  d20_roll: number;
  modifier: number;
  total: number;
  dc: number;
  is_success: boolean;
  combat_ended?: boolean;
}

export interface RulesHealResult {
  status: 'success' | 'failure';
  action: 'heal';
  heal_amount: number;
  target_hp_remaining: number;
  target_max_hp: number;
}

export type RulesResult =
  | RulesAttackResult
  | RulesSkillResult
  | RulesHealResult
  | Record<string, unknown>;

// =========================================================================
// WebSocket Inbound Events (Server -> Client)
// =========================================================================

export interface WorldBriefing {
  public_premise: string;
  world_setting: string;
  active_conflicts: string[];
}

export interface LobbyHeroSelection {
  hero_id: string;
  owner_player_id: string;
  name: string;
  race: string;
  class_name: string;
  avatar_url?: string | null;
  stats?: Record<string, unknown>;
}

/**
 * Unicast on initial connection: room metadata & active scene
 * src/api/ws.rs:50-74
 */
export interface WsInitialSyncEvent {
  type: 'INITIAL_SYNC';
  campaign_id: string;
  room_code: string;
  status?: string;
  world_briefing?: WorldBriefing | null;
  lobby_heroes?: LobbyHeroSelection[];
  player_slots: PlayerSlot[];
  active_scene: LivingScene | null;
}
export type InitialSyncPayload = WsInitialSyncEvent;

/**
 * Broadcast when a scene starts
 * src/api/scene.rs:197-204, src/api/campaign.rs:1884-1890
 */
export interface WsSceneStartedEvent {
  type: 'SCENE_STARTED';
  campaign_id?: string;
  room_code?: string;
  style?: string;
  scene: LivingScene;
  player_entities?: WorldEntitySheet[];
}
export type SceneStartedPayload = WsSceneStartedEvent;

/**
 * Broadcast when a participant moves or ends turn
 * src/api/scene.rs:318-326, 441-450
 */
export interface WsSceneUpdatedEvent {
  type: 'SCENE_UPDATED';
  active_scene: LivingScene;
  player_entities?: WorldEntitySheet[];
  enemy_turns?: EnemyTurnLog[];
  enemy_combat_log?: string[];
}
export type SceneUpdatedPayload = WsSceneUpdatedEvent;

/**
 * Broadcast when an action is processed (Three Vias)
 * src/api/turn.rs:277-291
 */
export interface WsTurnProcessedEvent {
  type: 'TURN_PROCESSED';
  actor_id: string;
  actor_name: string;
  via_type: string;
  narrative_reaction: string;
  rules_result?: RulesResult | null;
  active_scene?: LivingScene | null;
  player_entities?: WorldEntitySheet[];
  scene_closed?: SceneClosureResult | null;
}
export type TurnProcessedPayload = WsTurnProcessedEvent;

/**
 * Broadcast when tactical loot is claimed
 * src/api/scene.rs:552-561
 */
export interface WsItemClaimedEvent {
  type: 'ITEM_CLAIMED';
  item: SceneLootItem;
  player_name: string;
  active_scene: LivingScene;
}
export type ItemClaimedPayload = WsItemClaimedEvent;

export interface SceneClosureResult {
  chronicle_event_id: string;
  polished_chapter_text: string;
  scene_summary: string;
  resolution_reason: SceneResolutionReason;
  skeleton_was_corrupted: boolean;
  affected_entities: string[];
  completed_act_number?: number;
  next_act_number?: number | null;
  next_act_title?: string | null;
  campaign_ready_to_conclude?: boolean;
  total_acts?: number;
  progress_pct?: number;
}

/**
 * Broadcast when scene is resolved
 */
export interface WsSceneResolvedEvent {
  type: 'SCENE_RESOLVED';
  resolution: SceneClosureResult | string;
  active_scene: null;
  player_entities?: WorldEntitySheet[];
}
export type SceneResolvedPayload = WsSceneResolvedEvent;

export interface WsChapterAdvancedEvent {
  type: 'CHAPTER_ADVANCED';
  campaign_id: string;
  previous_act?: number;
  current_act: number;
  current_act_title?: string;
  total_acts?: number;
  progress_pct?: number;
  epilogue_summary?: string | null;
}
export type ChapterAdvancedPayload = WsChapterAdvancedEvent;

/**
 * Broadcast when party slots are synced
 * src/api/campaign.rs:1186-1194
 */
export interface WsPartySyncedEvent {
  type: 'PARTY_SYNCED';
  player_slots: PlayerSlot[];
  player_entities?: WorldEntitySheet[];
}
export type PartySyncedPayload = WsPartySyncedEvent;

/**
 * Client compatibility envelopes (relayed through WebSocket broadcast channel)
 */
export interface WsSceneMovedEvent {
  type: 'SCENE_MOVED';
  actor_id: string;
  from?: [number, number];
  to?: [number, number];
  x?: number;
  y?: number;
  active_scene?: LivingScene;
}
export type SceneMovedPayload = WsSceneMovedEvent;

export interface WsSceneTurnEndedEvent {
  type: 'SCENE_TURN_ENDED';
  actor_id: string;
  active_scene: LivingScene;
  next_actor_id?: string;
}

export interface WsChatMessageEvent {
  type: 'CHAT_MESSAGE';
  sender_id: string;
  sender_name: string;
  text: string;
  is_action: boolean;
}

export interface WsLobbyUpdatedEvent {
  type: 'LOBBY_UPDATED';
  campaign_id: string;
  room_code: string;
  mode: string;
  lobby_heroes: LobbyHeroSelection[];
  player_slots: PlayerSlot[];
}
export type LobbyUpdatedPayload = WsLobbyUpdatedEvent;

export interface WsLobbyChatEvent {
  type: 'LOBBY_CHAT';
  campaign_id: string;
  room_code: string;
  sender_id: string;
  sender_name: string;
  text: string;
  timestamp: string;
}
export type LobbyChatPayload = WsLobbyChatEvent;

export interface WsPlayerJoinedEvent {
  type: 'PLAYER_JOINED';
  player_id: string;
  player_number: number;
  player_name: string;
  class_name: string;
  total_players: number;
  player_slots: PlayerSlot[];
}
export type PlayerJoinedPayload = WsPlayerJoinedEvent;

export interface WsCampaignConcludedEvent {
  type: 'CAMPAIGN_CONCLUDED';
  campaign_id: string;
  room_code: string;
  epilogue: string;
}
export type CampaignConcludedPayload = WsCampaignConcludedEvent;

/**
 * Discriminated union of all incoming WebSocket messages
 */
export type WsServerEvent =
  | WsInitialSyncEvent
  | WsSceneStartedEvent
  | WsSceneUpdatedEvent
  | WsTurnProcessedEvent
  | WsItemClaimedEvent
  | WsSceneResolvedEvent
  | WsChapterAdvancedEvent
  | WsPartySyncedEvent
  | WsSceneMovedEvent
  | WsSceneTurnEndedEvent
  | WsChatMessageEvent
  | WsLobbyUpdatedEvent
  | WsLobbyChatEvent
  | WsPlayerJoinedEvent
  | WsCampaignConcludedEvent;

export type TacticalServerEvent = WsServerEvent;

// =========================================================================
// HTTP REST Request & Response Contracts (src/api/models.rs)
// =========================================================================

export interface HealthResponse {
  status: string;
  engine: string;
  rules: string;
  multiplayer: string;
  version: string;
}

export interface StartSceneRequest {
  title?: string;
  location?: string;
  objectives: string[];
  player_id?: string;
  player_code?: string;
}

export interface StartSceneResponse {
  status: 'success' | 'error';
  message: string;
  scene: LivingScene;
}

export interface NextSceneRequest {
  title?: string;
  location?: string;
  player_id?: string;
  player_code?: string;
}

export interface NextSceneResponse {
  status: 'success' | 'campaign_ready_to_conclude' | 'error';
  should_conclude?: boolean;
  scene?: LivingScene;
  current_act_number?: number;
  current_act_title?: string;
  total_acts?: number;
  progress_pct?: number;
  player_entities?: WorldEntitySheet[];
  message?: string;
}

export interface SceneMoveRequest {
  actor_id: string;
  x: number; // 0..60 ft
  y: number; // 0..40 ft
  player_id?: string;
  player_code?: string;
  trajectory?: [number, number][];
}

export interface HazardTriggerInfo {
  hazard_id: string;
  hazard_name: string;
  effect: string;
  save_dc: number;
  roll: number;
  success: boolean;
  rooted: boolean;
  interrupted_at: [number, number];
  message: string;
}

export interface SceneMoveResponse {
  status: 'success' | 'error';
  active_scene: LivingScene;
  moved_actor?: string;
  from?: [number, number];
  to?: [number, number];
  distance_ft?: number;
  movement_remaining_ft?: number;
  trigger_interrupted?: HazardTriggerInfo | null;
  message?: string;
}

export interface EndTurnRequest {
  actor_id?: string;
  player_id?: string;
  player_code?: string;
}

export interface EndTurnResponse {
  status: 'success' | 'error';
  active_scene: LivingScene;
  player_entities: WorldEntitySheet[];
  enemy_turns: EnemyTurnLog[];
  enemy_combat_log: string[];
  message?: string;
}

export interface ClaimItemRequest {
  item_id: string;
  player_name: string;
  actor_id?: string;
  player_id?: string;
}

export interface ClaimItemResponse {
  status: 'success' | 'error';
  item: SceneLootItem;
  active_scene: LivingScene;
  message?: string;
}

export interface ResolveSceneRequest {
  reason?: string;
  summary?: string;
  force?: boolean;
  player_id?: string;
  player_code?: string;
}

export interface ResolveSceneResponse {
  status: 'success' | 'error';
  resolution: SceneClosureResult | string;
  player_entities?: WorldEntitySheet[];
  message?: string;
}

export interface TurnActionRequest {
  via_type: string; // "via1" | "via2" | "via3" | "end_turn"
  action_id?: string;
  player_text?: string;
  character_name?: string;
  class_name?: string;
  actor_id?: string;
  campaign_id?: string;
  player_id?: string;
  player_code?: string;
  locale?: string;
}

export interface TurnActionResponse {
  status: 'success' | 'error';
  narrative_reaction: string;
  rules_result?: RulesResult | null;
  active_scene?: LivingScene | null;
  player_entities?: WorldEntitySheet[];
  scene_closed?: SceneClosureResult | null;
  message?: string;
}

export interface LastChronicleChapter {
  event_id?: string;
  chapter: number;
  scene_title: string;
  narrative_prose: string;
}

export interface GetCampaignResponse {
  campaign_id: string;
  room_code: string;
  title?: string;
  origin?: string;
  style?: string;
  mode?: string;
  status?: string;
  premise: string;
  literary_style: string;
  host_player_id: string;
  player_ids: string[];
  current_act_number: number;
  current_act_title: string;
  total_acts?: number;
  completed_acts_count?: number;
  all_acts_completed?: boolean;
  progress_pct?: number;
  awaiting_next_scene?: boolean;
  last_chronicle_chapter?: LastChronicleChapter | null;
  world_prologue: string | null;
  active_scene: LivingScene | null;
  player_entities: WorldEntitySheet[];
}

export interface GetCampaignEntitiesResponse {
  world_entities: WorldEntitySheet[];
  player_entities: WorldEntitySheet[];
}
