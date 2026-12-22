use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::Json,
    routing::{get, post},
    Router,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::api::campaign::get_or_load_campaign;
use crate::api::state::{get_turn_lock, ServerState};
use crate::narrative::chronicle::{ChronicleEntry, ChronicleEntryType};
use crate::narrative::entity_store::{EntityDndStats, EntityType, WorldEntitySheet};
use crate::narrative::skeleton::{AutonomousWorldEvent, NarrativeSkeleton, SkeletonNode};

pub fn narrative_router() -> Router<ServerState> {
    Router::new()
        .route("/api/campaigns/{id}/generate-story", post(generate_story))
        .route("/api/campaigns/{id}/arc", get(get_story_arc))
        .route(
            "/api/campaigns/{id}/chapters/{act}/advance",
            post(advance_chapter),
        )
}

#[derive(Debug, Deserialize, Serialize, Default)]
pub struct GenerateStoryRequest {
    pub genre: Option<String>,
    pub tier: Option<String>,
    pub tone: Option<String>,
    pub focus: Option<String>,
    pub premise: Option<String>,
    pub regenerate: Option<bool>,
    #[serde(default)]
    pub locale: Option<String>,
}

#[derive(Debug, Deserialize, Serialize, Default)]
pub struct AdvanceChapterRequest {
    pub generate_epilogue_summary: Option<bool>,
    pub resolution_reason: Option<String>,
}

/// POST /api/campaigns/{id}/generate-story
/// Generates a multi-chapter NarrativeSkeleton using lock-free LLM execution
/// (never holding `camp_arc` RwLock across `.await`), pre-seeds recurring NPCs
/// into EntityStore, and broadcasts `STORY_ARC_GENERATED` post-commit.
pub async fn generate_story(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<GenerateStoryRequest>,
) -> (StatusCode, Json<Value>) {
    let camp_arc = match get_or_load_campaign(&state, &campaign_id).await {
        Some(c) => c,
        None => {
            return (
                StatusCode::NOT_FOUND,
                Json(json!({ "status": "error", "message": "Campanha não encontrada" })),
            )
        }
    };

    // Step 1: Acquire per-campaign turn_lock before any RwLock or LLM call
    let turn_lock = get_turn_lock(&state, &campaign_id).await;
    let _turn_guard = match turn_lock.try_lock() {
        Ok(guard) => guard,
        Err(_) => {
            return (
                StatusCode::CONFLICT,
                Json(json!({
                    "status": "error",
                    "code": "TURN_IN_PROGRESS",
                    "message": "Operação em andamento para esta campanha. Aguarde a conclusão."
                })),
            );
        }
    };

    // Step 2: Brief read lock to snapshot state, then drop immediately
    let (has_skeleton, room_code, existing_premise, title) = {
        let camp = camp_arc.read().await;
        let has_skeleton = camp
            .manifest
            .as_ref()
            .map(|m| !m.hidden_skeleton.expected_acts.is_empty())
            .unwrap_or(false);
        let existing_premise = camp
            .manifest
            .as_ref()
            .map(|m| m.hidden_skeleton.premise.clone())
            .unwrap_or_default();
        let title = camp
            .manifest
            .as_ref()
            .map(|m| m.campaign_id.clone())
            .unwrap_or_else(|| "Crônica sem Título".to_string());
        (has_skeleton, camp.room_code.clone(), existing_premise, title)
    };

    if has_skeleton && !req.regenerate.unwrap_or(false) {
        return (
            StatusCode::CONFLICT,
            Json(json!({
                "status": "error",
                "code": "ARC_ALREADY_GENERATED",
                "message": "Esta campanha já possui um arco narrativo gerado. Envie regenerate=true para recriar."
            })),
        );
    }

    let premise = req
        .premise
        .clone()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| {
            if existing_premise.is_empty() {
                format!("Uma jornada épica em {}", title)
            } else {
                existing_premise
            }
        });
    let literary_style = req.tone.clone().unwrap_or_else(|| "epic".to_string());
    let creative_freedom = req.tier.clone().unwrap_or_else(|| "balanced".to_string());
    let story_focus = req.focus.clone().unwrap_or_else(|| "d20".to_string());

    // Step 3/4: Run LLM with ZERO RwLock held
    let skeleton = match state
        .skeleton_agent
        .generate_skeleton_with_locale(
            &premise,
            &literary_style,
            &creative_freedom,
            &story_focus,
            req.locale.as_deref(),
        )
        .await
        .map_err(|e| e.to_string())
    {
        Ok(skel) => skel,
        Err(_err) => {
            // Deterministic fallback if LLM is unavailable (e.g. offline/test)
            build_deterministic_fallback_skeleton(&title, &premise)
        }
    };

    let total_acts = skeleton.expected_acts.len() as u32;
    let world_prologue = format!(
        "Prólogo — {}: {}",
        title, skeleton.premise
    );

    // Step 5: Brief write lock to mutate state, pre-seed world_entities & chronicle, then drop
    {
        let mut camp = camp_arc.write().await;
        camp.world_prologue = Some(world_prologue.clone());
        if let Some(ref mut manifest) = camp.manifest {
            manifest.hidden_skeleton = skeleton.clone();
            manifest.hidden_skeleton.current_act_index = 0;
        } else {
            camp.manifest = Some(crate::state::CampaignManifest {
                campaign_id: campaign_id.clone(),
                room_code: room_code.clone(),
                host_player_id: "host".to_string(),
                player_ids: vec![],
                player_slots: vec![],
                premise: premise.clone(),
                literary_style: literary_style.clone(),
                status: "active".to_string(),
                hidden_skeleton: skeleton.clone(),
                created_at: chrono::Utc::now().to_rfc3339(),
                custom_monsters: vec![],
                world_prologue: Some(world_prologue.clone()),
                title: None,
                origin: None,
                style: None,
                mode: None,
                world_briefing: None,
                lobby_heroes: vec![],
                epilogue: None,
                owner_user_id: None,
                member_user_ids: vec![],
                starting_level: 1,
            });
        }

        // Pre-seed recurring NPCs/antagonists from Act 1 / expected_acts into EntityStore
        if let Ok(store) = camp.get_entity_store() {
            if let Some(boss_name) = skeleton.expected_acts.first().and_then(|a| a.boss_name.clone()) {
                let npc_id = format!(
                    "npc_arc1_{}",
                    boss_name
                        .to_lowercase()
                        .replace(|c: char| !c.is_alphanumeric(), "_")
                );
                if matches!(store.get_world_entity(&npc_id), Ok(None)) {
                    let description = format!("Antagonista/NPC do Ato 1: {}", skeleton.premise);
                    let sheet = WorldEntitySheet {
                        id: npc_id,
                        name: boss_name.clone(),
                        entity_type: EntityType::Npc,
                        dnd_stats: Some(EntityDndStats::inferred_for_npc(
                            &boss_name,
                            &description,
                            30,
                            12,
                        )),
                        description,
                        memory_impacts: Vec::new(),
                        custom_flags: std::collections::HashMap::new(),
                    };
                    let _ = store.save_world_entity(&sheet);
                }
            }
        }

        if let Ok(mut chronicle) = camp.get_chronicle_book() {
            let mut entry = ChronicleEntry {
                event_id: uuid::Uuid::new_v4().to_string(),
                chapter: 1,
                timestamp: chrono::Utc::now().to_rfc3339(),
                entry_type: ChronicleEntryType::AutonomousEvent,
                scene_title: title.clone(),
                narrative_prose: world_prologue.clone(),
                rules_resolutions: vec![],
                involved_entities: vec![],
            };
            let _ = chronicle.append_entry(&mut entry);
        }

        let _ = camp.save_manifest();
    }

    // Step 6: Post-commit WebSocket broadcast
    let channels = state.channels.read().await;
    if let Some(tx) = channels.get(&room_code) {
        let _ = tx.send(
            json!({
                "type": "STORY_ARC_GENERATED",
                "campaign_id": campaign_id,
                "current_act": 1,
                "total_acts": total_acts,
                "world_prologue": world_prologue
            })
            .to_string(),
        );
    }

    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "campaign_id": campaign_id,
            "current_act": 1,
            "total_acts": total_acts,
            "world_prologue": world_prologue,
            "skeleton": {
                "title": title,
                "premise": skeleton.premise,
                "total_acts": total_acts,
                "autonomous_world_events": skeleton.autonomous_world_events.len()
            }
        })),
    )
}

/// GET /api/campaigns/{id}/arc
pub async fn get_story_arc(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    let camp_arc = match get_or_load_campaign(&state, &campaign_id).await {
        Some(c) => c,
        None => {
            return (
                StatusCode::NOT_FOUND,
                Json(json!({ "status": "error", "message": "Campanha não encontrada" })),
            )
        }
    };

    let camp = camp_arc.read().await;
    let current_act = camp
        .manifest
        .as_ref()
        .map(|m| m.hidden_skeleton.current_act_index as u32 + 1)
        .unwrap_or(1);
    let skeleton = camp
        .manifest
        .as_ref()
        .map(|m| m.hidden_skeleton.clone());
    let world_entities_count = camp
        .get_entity_store()
        .ok()
        .and_then(|s| s.list_world_entities().ok())
        .map(|v| v.len())
        .unwrap_or(0);

    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "campaign_id": campaign_id,
            "current_act": current_act,
            "world_prologue": camp.world_prologue,
            "world_entities_count": world_entities_count,
            "has_skeleton": skeleton.is_some(),
            "skeleton": skeleton
        })),
    )
}

/// POST /api/campaigns/{id}/chapters/{act}/advance
/// Advances `current_act` deterministically, executes due `autonomous_world_events`
/// (marking them executed so they never re-fire), and broadcasts post-commit WS events.
pub async fn advance_chapter(
    Path((campaign_id, act)): Path<(String, u32)>,
    State(state): State<ServerState>,
    Json(req): Json<AdvanceChapterRequest>,
) -> (StatusCode, Json<Value>) {
    let camp_arc = match get_or_load_campaign(&state, &campaign_id).await {
        Some(c) => c,
        None => {
            return (
                StatusCode::NOT_FOUND,
                Json(json!({ "status": "error", "message": "Campanha não encontrada" })),
            )
        }
    };

    let turn_lock = get_turn_lock(&state, &campaign_id).await;
    let _turn_guard = match turn_lock.try_lock() {
        Ok(guard) => guard,
        Err(_) => {
            return (
                StatusCode::CONFLICT,
                Json(json!({
                    "status": "error",
                    "code": "TURN_IN_PROGRESS",
                    "message": "Operação em andamento para esta campanha."
                })),
            );
        }
    };

    // Brief read lock to snapshot
    let (current_act, room_code, title) = {
        let camp = camp_arc.read().await;
        let current_act = camp
            .manifest
            .as_ref()
            .map(|m| m.hidden_skeleton.current_act_index as u32 + 1)
            .unwrap_or(1);
        let title = camp
            .manifest
            .as_ref()
            .map(|m| m.campaign_id.clone())
            .unwrap_or_else(|| "Campanha".to_string());
        (current_act, camp.room_code.clone(), title)
    };

    if act != current_act {
        return (
            StatusCode::CONFLICT,
            Json(json!({
                "status": "error",
                "code": "ACT_MISMATCH",
                "message": format!("Ato atual é {}, mas foi solicitado avanço do ato {}.", current_act, act)
            })),
        );
    }

    let next_act = current_act + 1;
    let epilogue_summary = if req.generate_epilogue_summary.unwrap_or(false) {
        Some(format!(
            "Epílogo do Ato {} de {}: Os eventos se consolidam e o mundo avança para o Ato {}.",
            current_act, title, next_act
        ))
    } else {
        None
    };

    // Brief write lock to advance act and execute due autonomous_world_events
    let mut triggered_events: Vec<AutonomousWorldEvent> = Vec::new();
    {
        let mut camp = camp_arc.write().await;
        if let Some(ref mut manifest) = camp.manifest {
            manifest.hidden_skeleton.current_act_index = (next_act - 1) as usize;
            triggered_events = manifest.hidden_skeleton.trigger_due_world_events(next_act);
        }

        if let Ok(mut chronicle) = camp.get_chronicle_book() {
            let reason = req
                .resolution_reason
                .clone()
                .unwrap_or_else(|| "StoryMilestoneReached".to_string());
            let mut entry = ChronicleEntry {
                event_id: uuid::Uuid::new_v4().to_string(),
                chapter: next_act,
                timestamp: chrono::Utc::now().to_rfc3339(),
                entry_type: ChronicleEntryType::AutonomousEvent,
                scene_title: format!("Ato {} ({})", next_act, reason),
                narrative_prose: epilogue_summary
                    .clone()
                    .unwrap_or_else(|| format!("Ato {} concluído.", current_act)),
                rules_resolutions: vec![],
                involved_entities: vec![],
            };
            let _ = chronicle.append_entry(&mut entry);

            for ev in &triggered_events {
                let mut ev_entry = ChronicleEntry {
                    event_id: uuid::Uuid::new_v4().to_string(),
                    chapter: next_act,
                    timestamp: chrono::Utc::now().to_rfc3339(),
                    entry_type: ChronicleEntryType::AutonomousEvent,
                    scene_title: format!("Evento Autônomo: {}", ev.description),
                    narrative_prose: ev.impact_summary.clone().unwrap_or_default(),
                    rules_resolutions: vec![],
                    involved_entities: vec![],
                };
                let _ = chronicle.append_entry(&mut ev_entry);
            }
        }

        let _ = camp.save_manifest();
    }

    // Post-commit WS broadcasts
    let channels = state.channels.read().await;
    if let Some(tx) = channels.get(&room_code) {
        let _ = tx.send(
            json!({
                "type": "CHAPTER_ADVANCED",
                "campaign_id": campaign_id,
                "previous_act": current_act,
                "current_act": next_act,
                "epilogue_summary": epilogue_summary
            })
            .to_string(),
        );
        for ev in &triggered_events {
            let _ = tx.send(
                json!({
                    "type": "WORLD_EVENT_TRIGGERED",
                    "campaign_id": campaign_id,
                    "event_id": ev.id,
                    "description": ev.description,
                    "impact": ev.impact_summary
                })
                .to_string(),
            );
        }
    }

    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "campaign_id": campaign_id,
            "previous_act": current_act,
            "current_act": next_act,
            "epilogue_summary": epilogue_summary,
            "triggered_world_events": triggered_events
        })),
    )
}

fn build_deterministic_fallback_skeleton(_title: &str, premise: &str) -> NarrativeSkeleton {
    NarrativeSkeleton {
        id: uuid::Uuid::new_v4().to_string(),
        premise: premise.to_string(),
        literary_style: "epic".to_string(),
        expected_acts: vec![
            SkeletonNode {
                id: "act_1".to_string(),
                act_number: 1,
                title: "Ato I: O Chamado".to_string(),
                synopsis: "Investigar os primeiros sinais da crise".to_string(),
                expected_milestones: vec!["Encontrar pistas iniciais".to_string()],
                completed: false,
                arc_name: Some("Arco Inicial".to_string()),
                arc_number: Some(1),
                boss_name: Some("Ancião Vance".to_string()),
                battle_intensity: Some("Equilibrado".to_string()),
            },
            SkeletonNode {
                id: "act_2".to_string(),
                act_number: 2,
                title: "Ato II: A Escalada".to_string(),
                synopsis: "Infiltrar o bastião inimigo".to_string(),
                expected_milestones: vec!["Superar a guarda externa".to_string()],
                completed: false,
                arc_name: Some("Arco Central".to_string()),
                arc_number: Some(2),
                boss_name: Some("Inquisidor Malakor".to_string()),
                battle_intensity: Some("Masmorra & Combate".to_string()),
            },
            SkeletonNode {
                id: "act_3".to_string(),
                act_number: 3,
                title: "Ato III: O Clímax".to_string(),
                synopsis: "Confrontar o antagonista no altar".to_string(),
                expected_milestones: vec!["Selar ou destruir o artefato".to_string()],
                completed: false,
                arc_name: Some("Arco Final".to_string()),
                arc_number: Some(3),
                boss_name: Some("Arquimago Solis".to_string()),
                battle_intensity: Some("Masmorra & Combate".to_string()),
            },
        ],
        autonomous_world_events: vec![AutonomousWorldEvent {
            id: "ev_act2_omen".to_string(),
            trigger_chapter: 2,
            description: "Um eclipse vermelho surge sobre o horizonte".to_string(),
            executed: false,
            impact_summary: Some("As criaturas sombrias tornam-se mais ousadas".to_string()),
        }],
        is_corrupted: false,
        corruption_history: vec![],
        current_act_index: 0,
        story_focus: Some(crate::narrative::skeleton::StoryFocus::D20),
        homebrew_bosses: vec![],
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::api::state::ServerState;
    use crate::auth::UserStore;
    use crate::llm::{EnvironmentAgent, NarrativeOrchestrator, SkeletonAgent};
    use crate::state::CampaignState;
    use std::collections::HashMap;
    use std::sync::Arc;
    use tokio::sync::{broadcast, RwLock};

    fn make_test_state(campaign_id: &str, room_code: &str) -> ServerState {
        let state = ServerState {
            rooms: Arc::new(RwLock::new(HashMap::new())),
            campaigns: Arc::new(RwLock::new(HashMap::new())),
            channels: Arc::new(RwLock::new(HashMap::new())),
            turn_locks: Arc::new(RwLock::new(HashMap::new())),
            skeleton_agent: Arc::new(SkeletonAgent::new("dummy".into())),
            environment_agent: Arc::new(EnvironmentAgent::new("dummy".into())),
            orchestrator: Arc::new(NarrativeOrchestrator::new("dummy".into(), "dummy".into())),
            user_store: Arc::new(UserStore::new("target/tmp_narrative_users")),
            db: None,
        };
        let camp = CampaignState::with_id_and_room(campaign_id, room_code);
        let camp_arc = Arc::new(RwLock::new(camp));
        // Insert synchronously using try_write in test setup
        state
            .campaigns
            .try_write()
            .unwrap()
            .insert(campaign_id.to_string(), camp_arc.clone());
        state
            .rooms
            .try_write()
            .unwrap()
            .insert(room_code.to_string(), camp_arc);
        let (tx, _) = broadcast::channel(16);
        state
            .channels
            .try_write()
            .unwrap()
            .insert(room_code.to_string(), tx);
        state
    }

    #[tokio::test]
    async fn test_generate_story_and_conflict_on_duplicate() {
        let state = make_test_state("camp_narr_1", "NR01");

        let (status, body) = generate_story(
            Path("camp_narr_1".to_string()),
            State(state.clone()),
            Json(GenerateStoryRequest {
                premise: Some("Uma praga sombria assola o vale".to_string()),
                ..Default::default()
            }),
        )
        .await;

        assert_eq!(status, StatusCode::OK);
        assert_eq!(body.0["current_act"], 1);
        assert_eq!(body.0["total_acts"], 3);

        // Second call without regenerate=true must return 409 Conflict
        let (status2, body2) = generate_story(
            Path("camp_narr_1".to_string()),
            State(state.clone()),
            Json(GenerateStoryRequest::default()),
        )
        .await;
        assert_eq!(status2, StatusCode::CONFLICT);
        assert_eq!(body2.0["code"], "ARC_ALREADY_GENERATED");
    }

    #[tokio::test]
    async fn test_advance_chapter_triggers_autonomous_event_once() {
        let state = make_test_state("camp_narr_2", "NR02");

        let (s1, _) = generate_story(
            Path("camp_narr_2".to_string()),
            State(state.clone()),
            Json(GenerateStoryRequest::default()),
        )
        .await;
        assert_eq!(s1, StatusCode::OK);

        // Ensure an autonomous_world_event is scheduled for chapter 2
        {
            let camps = state.campaigns.read().await;
            let camp_arc = camps.get("camp_narr_2").unwrap();
            let mut camp = camp_arc.write().await;
            if let Some(ref mut m) = camp.manifest {
                m.hidden_skeleton.autonomous_world_events.push(AutonomousWorldEvent {
                    id: "ev_act2_omen".to_string(),
                    trigger_chapter: 2,
                    description: "Eclipse vermelho".to_string(),
                    executed: false,
                    impact_summary: Some("Criaturas sombrias fortalecidas".to_string()),
                });
            }
        }

        // Advance Act 1 -> Act 2 (should trigger ev_act2_omen)
        let (s2, b2) = advance_chapter(
            Path(("camp_narr_2".to_string(), 1)),
            State(state.clone()),
            Json(AdvanceChapterRequest {
                generate_epilogue_summary: Some(true),
                resolution_reason: Some("ObjectivesCompleted".to_string()),
            }),
        )
        .await;
        assert_eq!(s2, StatusCode::OK);
        assert_eq!(b2.0["current_act"], 2);
        assert!(!b2.0["triggered_world_events"].as_array().unwrap().is_empty());

        // Advance Act 2 -> Act 3 (ev_act2_omen must NOT re-fire)
        let (s3, b3) = advance_chapter(
            Path(("camp_narr_2".to_string(), 2)),
            State(state.clone()),
            Json(AdvanceChapterRequest::default()),
        )
        .await;
        assert_eq!(s3, StatusCode::OK);
        assert_eq!(b3.0["current_act"], 3);
        let act3_events = b3.0["triggered_world_events"].as_array().unwrap();
        assert!(
            !act3_events.iter().any(|e| e["id"] == "ev_act2_omen"),
            "ev_act2_omen must not re-fire on Act 3"
        );
    }

    #[tokio::test]
    async fn test_get_story_arc_and_regenerate_story() {
        let state = make_test_state("camp_narr_3", "NR03");

        // Initial GET /arc before story generation
        let (s0, b0) = get_story_arc(
            Path("camp_narr_3".to_string()),
            State(state.clone()),
        )
        .await;
        assert_eq!(s0, StatusCode::OK);
        assert_eq!(b0.0["current_act"], 1);
        assert_eq!(b0.0["has_skeleton"], false);

        // Generate story
        let (s1, _) = generate_story(
            Path("camp_narr_3".to_string()),
            State(state.clone()),
            Json(GenerateStoryRequest {
                premise: Some("Premissa inicial".to_string()),
                ..Default::default()
            }),
        )
        .await;
        assert_eq!(s1, StatusCode::OK);

        // GET /arc after generation
        let (s2, b2) = get_story_arc(
            Path("camp_narr_3".to_string()),
            State(state.clone()),
        )
        .await;
        assert_eq!(s2, StatusCode::OK);
        assert_eq!(b2.0["has_skeleton"], true);
        assert_eq!(b2.0["current_act"], 1);
        assert!(b2.0["world_prologue"].as_str().is_some());

        // Regenerate with regenerate: true should succeed (not 409)
        let (s3, b3) = generate_story(
            Path("camp_narr_3".to_string()),
            State(state.clone()),
            Json(GenerateStoryRequest {
                premise: Some("Premissa regenerada".to_string()),
                regenerate: Some(true),
                ..Default::default()
            }),
        )
        .await;
        assert_eq!(s3, StatusCode::OK);
        assert_eq!(b3.0["skeleton"]["premise"], "Premissa regenerada");
    }
}
