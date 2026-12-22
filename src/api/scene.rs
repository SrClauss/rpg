use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::Json,
    routing::post,
    Router,
};
use serde_json::{json, Value};

use crate::api::campaign::get_or_load_campaign;
use crate::api::helpers::{
    build_player_participant, ensure_tactical_scene_hydrated_with_context,
    expand_and_build_npc_participants_with_options, extract_homebrew_player_conditions,
    hydrate_campaign_active_scene, is_group_multiplayer_manifest,
    validate_actor_turn_permission, validate_host_or_solo_permission,
};
use crate::api::models::{
    ClaimItemRequest, EndTurnRequest, NextSceneRequest, SceneMoveRequest, StartSceneRequest,
};
use crate::api::state::{broadcast_room_event, get_turn_lock, ServerState};
use crate::llm::{EnvironmentAgent, SceneCloser};
use crate::narrative::chronicle::{ChronicleEntry, ChronicleEntryType};
use crate::narrative::entity_store::{EntityDndStats, EntityType, WorldEntitySheet};
use crate::narrative::living_scene::{
    LivingScene, SceneObjective, SceneResolutionReason,
};
use crate::state::CampaignState;

pub fn scene_router() -> Router<ServerState> {
    Router::new()
        .route("/api/campaigns/{id}/scene/start", post(start_living_scene))
        .route("/api/campaigns/{id}/scene/next", post(advance_to_next_scene))
        .route("/api/campaigns/{id}/scene/move", post(move_scene_participant))
        .route("/api/campaigns/{id}/scene/end-turn", post(end_scene_turn))
        .route("/api/campaigns/{id}/scene/claim_item", post(claim_scene_item))
        .route("/api/campaigns/{id}/scene/resolve", post(resolve_scene))
}

/// Generates and hydrates a `LivingScene` for the current act in `camp_snapshot` without holding any RwLock.
pub async fn generate_and_hydrate_act_scene(
    state: &ServerState,
    camp_snapshot: &mut CampaignState,
    custom_title: Option<String>,
    custom_location: Option<String>,
    custom_objectives: Vec<String>,
) -> LivingScene {
    let campaign_id = camp_snapshot.campaign_id.clone();
    let existing_players = camp_snapshot
        .get_entity_store()
        .and_then(|s| s.list_player_entities())
        .unwrap_or_default();

    let mut participants = Vec::new();
    if let Some(ref m) = camp_snapshot.manifest {
        if !m.lobby_heroes.is_empty() {
            for (i, hero) in m.lobby_heroes.iter().enumerate() {
                participants.push(build_player_participant(
                    &hero.hero_id,
                    &hero.name,
                    &hero.class_name,
                    i,
                    &existing_players,
                ));
            }
        } else {
            for (i, p_id) in m.player_ids.iter().enumerate() {
                let slot_opt = m.player_slots.iter().find(|s| &s.player_id == p_id);
                let p_name = existing_players
                    .iter()
                    .find(|pe| &pe.id == p_id)
                    .map(|pe| pe.name.clone())
                    .or_else(|| slot_opt.map(|s| s.player_name.clone()))
                    .unwrap_or_else(|| format!("Jogador {}", i + 1));
                let p_class = slot_opt
                    .map(|s| s.class_name.as_str())
                    .unwrap_or("Fighter");

                participants.push(build_player_participant(
                    p_id,
                    &p_name,
                    p_class,
                    i,
                    &existing_players,
                ));
            }
        }

        // Injeta auras/maldições homebrew no status ativo do jogador quando o esqueleto as armazena em homebrew_bosses
        let player_conditions = extract_homebrew_player_conditions(m);
        if !player_conditions.is_empty() {
            for p in &mut participants {
                if p.is_player {
                    for cond in &player_conditions {
                        p.add_condition(cond);
                    }
                }
            }
        }
    }

    let premise = camp_snapshot
        .manifest
        .as_ref()
        .map(|m| m.premise.clone())
        .unwrap_or_default();
    let literary_style = camp_snapshot
        .manifest
        .as_ref()
        .map(|m| m.literary_style.clone())
        .unwrap_or_default();
    let style = camp_snapshot
        .manifest
        .as_ref()
        .and_then(|m| m.style.clone())
        .unwrap_or_else(|| "balanced".to_string());

    let (act_number, act_title, act_synopsis, key_milestones, boss_name, battle_intensity) =
        camp_snapshot
            .manifest
            .as_ref()
            .and_then(|m| m.hidden_skeleton.current_act())
            .map(|a| {
                (
                    a.act_number,
                    a.title.clone(),
                    a.synopsis.clone(),
                    a.expected_milestones.clone(),
                    a.boss_name.clone(),
                    a.battle_intensity.clone(),
                )
            })
            .unwrap_or_else(|| (1, "Ato I".to_string(), premise.clone(), Vec::new(), None, None));

    let style_directive = match style.as_str() {
        "roleplay" => "FOCO ROLEPLAY: Priorize diálogo, intriga social, pistas investigativas e tensão diplomática antes de qualquer combate.",
        "combat" => "FOCO COMBATE: Insira os heróis diretamente em um confronto tático imediato com inimigos hostis posicionados no mapa.",
        _ => "FOCO EQUILIBRADO: Combine apresentação atmosférica do conflito, NPCs interativos e ameaça tática iminente.",
    };

    let mut adapted_synopsis = format!("{}\n[{}]", act_synopsis, style_directive);
    if let Some(ref boss) = boss_name {
        adapted_synopsis.push_str(&format!("\n[CHEFE DO ATO]: {}", boss));
    }
    if let Some(ref intensity) = battle_intensity {
        adapted_synopsis.push_str(&format!("\n[INTENSIDADE]: {}", intensity));
    }

    let latest_chronicle_prose = camp_snapshot
        .get_chronicle_book()
        .and_then(|b| b.get_all_entries())
        .ok()
        .and_then(|entries| entries.last().map(|e| e.narrative_prose.clone()))
        .unwrap_or_else(|| act_synopsis.clone());

    let mut new_scene = state
        .environment_agent
        .generate_dynamic_scene(
            &campaign_id,
            &premise,
            &literary_style,
            act_number,
            &act_title,
            &adapted_synopsis,
            &key_milestones,
            &latest_chronicle_prose,
            participants,
        )
        .await;

    if style == "roleplay" {
        new_scene.in_combat = false;
    }

    if let Some(title_val) = custom_title.filter(|t| !t.trim().is_empty()) {
        new_scene.title = title_val;
    }
    if let Some(loc_val) = custom_location.filter(|l| !l.trim().is_empty()) {
        new_scene.location = loc_val;
    }
    if !custom_objectives.is_empty() {
        new_scene.objectives = custom_objectives
            .into_iter()
            .enumerate()
            .map(|(i, desc)| SceneObjective {
                id: format!("obj_{}", i + 1),
                description: desc,
                completed: false,
                completion_trigger: None,
            })
            .collect();
    }

    let custom_monsters = camp_snapshot
        .manifest
        .as_ref()
        .map(|m| m.custom_monsters.clone())
        .unwrap_or_default();
    let homebrew_bosses = camp_snapshot
        .manifest
        .as_ref()
        .map(|m| m.hidden_skeleton.homebrew_bosses.clone())
        .unwrap_or_default();
    let world_entities = camp_snapshot
        .get_entity_store()
        .and_then(|s| s.list_world_entities())
        .unwrap_or_default();

    let scene_tag: String = new_scene
        .scene_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .rev()
        .take(6)
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .collect();

    let npc_participants = expand_and_build_npc_participants_with_options(
        &new_scene.active_npcs,
        act_number,
        &custom_monsters,
        &homebrew_bosses,
        &world_entities,
        Some(style.as_str()),
        Some(scene_tag.as_str()),
    );

    if let Ok(store) = camp_snapshot.get_entity_store() {
        for np in &npc_participants {
            if store.get_world_entity(&np.id).ok().flatten().is_none() {
                let mut ai_sheet = crate::llm::environment_agent::take_ai_npc_sheet(&np.name);
                if ai_sheet.is_none() {
                    let prompt = format!(
                        "Crie a ficha D&D 5e JSON para o NPC '{}' na cena '{}' ({}). \
Responda APENAS JSON puro no formato: \
{{\"description\":\"papel e aparência\",\"max_hp\":18,\"armor_class\":12,\"ability_scores\":{{\"STR\":10,\"DEX\":10,\"CON\":12,\"INT\":12,\"WIS\":14,\"CHA\":11}}}}",
                        np.name, new_scene.title, new_scene.location
                    );
                    if let Ok(generated) = crate::llm::generate_json_resilient(
                        &state.environment_agent.gemini,
                        state.environment_agent.deepseek.as_ref(),
                        "Você é um mestre de D&D 5e. Responda apenas JSON válido.",
                        &prompt,
                    )
                    .await
                    {
                        if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(&generated) {
                            ai_sheet = Some(parsed);
                        }
                    }
                }
                let description = ai_sheet
                    .as_ref()
                    .and_then(|s| s["description"].as_str())
                    .map(|s| s.trim())
                    .filter(|s| !s.is_empty())
                    .map(|s| s.to_string())
                    .unwrap_or_else(|| {
                        format!("Entidade ativa na cena '{}' ({})", new_scene.title, new_scene.location)
                    });
                let mut sheet = WorldEntitySheet::new(
                    &np.id,
                    &np.name,
                    EntityType::Npc,
                    &description,
                );
                let mut dnd = EntityDndStats::default();
                dnd.max_hp = np.max_hp;
                dnd.current_hp = np.current_hp;
                dnd.armor_class = np.armor_class;
                if let Some(ai) = ai_sheet {
                    if let Some(hp) = ai["max_hp"].as_i64() {
                        let hp = hp.clamp(1, 500) as i32;
                        dnd.max_hp = hp;
                        dnd.current_hp = hp;
                    }
                    if let Some(ac) = ai["armor_class"].as_i64() {
                        dnd.armor_class = ac.clamp(6, 25) as i32;
                    }
                    if let Some(scores) = ai["ability_scores"].as_object() {
                        for key in ["STR", "DEX", "CON", "INT", "WIS", "CHA"] {
                            if let Some(v) = scores.get(key).and_then(|v| v.as_i64()) {
                                dnd.ability_scores.insert(key.to_string(), v.clamp(1, 30) as i32);
                            }
                        }
                    }
                }
                sheet.dnd_stats = Some(dnd);
                let _ = store.save_world_entity(&sheet);
            }
        }
    }

    new_scene.participants.extend(npc_participants);
    ensure_tactical_scene_hydrated_with_context(
        &mut new_scene,
        &existing_players,
        Some(style.as_str()),
        &custom_monsters,
        &homebrew_bosses,
    );

    camp_snapshot.active_scene = Some(new_scene);
    hydrate_campaign_active_scene(camp_snapshot);
    camp_snapshot.active_scene.clone().unwrap()
}

pub async fn start_living_scene(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<StartSceneRequest>,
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
    let _turn_guard = turn_lock.lock().await;

    let mut camp_snapshot = {
        let camp = camp_arc.read().await;
        if let Err((status, err_json)) = validate_host_or_solo_permission(
            camp.manifest.as_ref(),
            req.player_id.as_deref(),
            req.player_code.as_deref(),
        ) {
            return (status, Json(err_json));
        }
        camp.clone()
    };

    let new_scene = generate_and_hydrate_act_scene(
        &state,
        &mut camp_snapshot,
        req.title,
        req.location,
        req.objectives,
    )
    .await;

    let room_code = {
        let mut camp = camp_arc.write().await;
        camp.active_scene = Some(new_scene.clone());
        let _ = camp.save_active_scene();
        camp.room_code.clone()
    };

    let start_event = json!({
        "type": "SCENE_STARTED",
        "scene": new_scene
    });
    broadcast_room_event(&state, &room_code, &start_event).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "message": "Cena Viva dinâmica iniciada com sucesso a partir do Esqueleto Narrativo",
            "scene": new_scene
        })),
    )
}

pub async fn advance_to_next_scene(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    req_opt: Option<Json<NextSceneRequest>>,
) -> (StatusCode, Json<Value>) {
    let req = req_opt.map(|j| j.0).unwrap_or_default();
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
    let _turn_guard = turn_lock.lock().await;

    let mut camp_snapshot = {
        let camp = camp_arc.read().await;
        if let Err((status, err_json)) = validate_host_or_solo_permission(
            camp.manifest.as_ref(),
            req.player_id.as_deref(),
            req.player_code.as_deref(),
        ) {
            return (status, Json(err_json));
        }

        if let Some(ref m) = camp.manifest {
            if m.status == "concluded" || m.status == "completed" {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "CAMPAIGN_ALREADY_CONCLUDED",
                        "message": "Esta campanha já foi encerrada."
                    })),
                );
            }
            if m.status == "lobby" {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "CAMPAIGN_IN_LOBBY",
                        "message": "Inicie a primeira cena a partir do lobby antes de avançar atos."
                    })),
                );
            }
        }

        if let Some(ref existing_scene) = camp.active_scene {
            return (
                StatusCode::CONFLICT,
                Json(json!({
                    "status": "error",
                    "code": "ACTIVE_SCENE_EXISTS",
                    "message": "Já existe uma cena ativa em andamento.",
                    "active_scene": existing_scene
                })),
            );
        }

        if let Some(ref m) = camp.manifest {
            if m.hidden_skeleton.all_acts_completed() {
                return (
                    StatusCode::OK,
                    Json(json!({
                        "status": "campaign_ready_to_conclude",
                        "should_conclude": true,
                        "total_acts": m.hidden_skeleton.expected_acts.len(),
                        "progress_pct": m.hidden_skeleton.progress_pct(&m.status),
                    })),
                );
            }
        }

        camp.clone()
    };

    let new_scene = generate_and_hydrate_act_scene(
        &state,
        &mut camp_snapshot,
        req.title,
        req.location,
        Vec::new(),
    )
    .await;

    let (room_code, act_number, act_title, total_acts, progress_pct, player_entities) = {
        let mut camp = camp_arc.write().await;
        camp.active_scene = Some(new_scene.clone());
        let _ = camp.save_active_scene();

        let (act_num, act_ttl, tot, prog) = camp
            .manifest
            .as_ref()
            .map(|m| {
                let act = m.hidden_skeleton.current_act();
                (
                    act.map(|a| a.act_number).unwrap_or(new_scene.chapter),
                    act.map(|a| a.title.clone())
                        .unwrap_or_else(|| new_scene.title.clone()),
                    m.hidden_skeleton.expected_acts.len().max(1),
                    m.hidden_skeleton.progress_pct(&m.status),
                )
            })
            .unwrap_or((new_scene.chapter, new_scene.title.clone(), 1, 0));

        let entities = camp
            .get_entity_store()
            .and_then(|s| s.list_player_entities())
            .unwrap_or_default();

        (camp.room_code.clone(), act_num, act_ttl, tot, prog, entities)
    };

    let chapter_event = json!({
        "type": "CHAPTER_ADVANCED",
        "campaign_id": campaign_id,
        "current_act": act_number,
        "current_act_title": act_title,
        "total_acts": total_acts,
        "progress_pct": progress_pct,
    });
    broadcast_room_event(&state, &room_code, &chapter_event).await;
    let scene_event = json!({
        "type": "SCENE_STARTED",
        "campaign_id": campaign_id,
        "room_code": room_code,
        "scene": new_scene,
        "player_entities": player_entities,
    });
    broadcast_room_event(&state, &room_code, &scene_event).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "scene": new_scene,
            "current_act_number": act_number,
            "current_act_title": act_title,
            "total_acts": total_acts,
            "progress_pct": progress_pct,
            "player_entities": player_entities,
        })),
    )
}

pub async fn move_scene_participant(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<SceneMoveRequest>,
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
                    "message": "O turno atual já está sendo processado. Aguarde a conclusão antes de mover."
                })),
            );
        }
    };

    let mut camp = camp_arc.write().await;
    hydrate_campaign_active_scene(&mut camp);
    let room_code = camp.room_code.clone();

    if let Err((status, err_json)) = validate_actor_turn_permission(
        camp.manifest.as_ref(),
        &req.actor_id,
        req.player_id.as_deref(),
        req.player_code.as_deref(),
    ) {
        return (status, Json(err_json));
    }

    let is_multiplayer = camp
        .manifest
        .as_ref()
        .map(is_group_multiplayer_manifest)
        .unwrap_or(false);
    let entity_store_opt = camp.get_entity_store().ok();

    let scene = match camp.active_scene.as_mut() {
        Some(s) => s,
        None => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": "Nenhuma cena ativa para movimentação" })),
            )
        }
    };

    let in_combat = scene.in_combat && scene.has_live_hostiles();
    let p_idx_opt = scene
        .participants
        .iter()
        .position(|p| p.id == req.actor_id || p.name.eq_ignore_ascii_case(&req.actor_id))
        .or_else(|| {
            let cur = scene.current_participant_index;
            if scene.participants.get(cur).map(|p| p.is_player).unwrap_or(false) {
                Some(cur)
            } else {
                scene.participants.iter().position(|p| p.is_player && !p.is_dead)
            }
        });

    let p_idx = match p_idx_opt {
        Some(idx) => idx,
        None => {
            return (
                StatusCode::NOT_FOUND,
                Json(json!({ "status": "error", "message": "Participante não encontrado na cena" })),
            )
        }
    };

    let actor_id = scene.participants[p_idx].id.clone();

    if in_combat && is_multiplayer {
        if let Some(current) = scene.current_participant() {
            if current.is_player && current.id != actor_id {
                let current_name = current.name.clone();
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "NOT_ACTIVE_TURN",
                        "message": format!("Aguardando o turno de {}.", current_name)
                    })),
                );
            }
        }
    }

    if scene.participants[p_idx].is_dead || scene.participants[p_idx].current_hp <= 0 {
        let scene_clone = scene.clone();
        return (
            StatusCode::CONFLICT,
            Json(json!({
                "status": "error",
                "code": "ACTOR_DOWNED",
                "message": format!("{} está caído (0 PV) e não pode se mover.", scene.participants[p_idx].name),
                "active_scene": scene_clone
            })),
        );
    }

    for cond in ["Paralyzed", "Stunned", "Unconscious", "Incapacitated", "Petrified"] {
        if scene.participants[p_idx].has_condition(cond) {
            let scene_clone = scene.clone();
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "code": "MOVEMENT_BLOCKED_BY_CONDITION",
                    "message": format!("Você não pode se mover enquanto estiver sob a condição '{}'.", cond),
                    "active_scene": scene_clone
                })),
            );
        }
    }

    if in_combat {
        for cond in ["Grappled", "Restrained", "Surprised"] {
            if scene.participants[p_idx].has_condition(cond) {
                let scene_clone = scene.clone();
                return (
                    StatusCode::BAD_REQUEST,
                    Json(json!({
                        "status": "error",
                        "code": "MOVEMENT_BLOCKED_BY_CONDITION",
                        "message": format!("Você não pode se mover enquanto estiver sob a condição '{}'.", cond),
                        "active_scene": scene_clone
                    })),
                );
            }
        }
    }

    // 1. Clamping bounds expandidos para suportar mapas grandes (até 500ft) e sanitização contra NaN
    let req_x = if req.x.is_nan() { 0.0 } else { req.x };
    let req_y = if req.y.is_nan() { 0.0 } else { req.y };
    let target_x = req_x.clamp(0.0, 500.0);
    let target_y = req_y.clamp(0.0, 500.0);

    // Posição contínua atual em ponto flutuante (sub-grade)
    let (cur_x, cur_y) = scene.participants[p_idx].position.unwrap_or((10.0, 20.0));
    let dx = target_x - cur_x;
    let dy = target_y - cur_y;

    // Regra SRD 5e: criatura Amedrontada (FrightenedOf:<origem>) não pode se aproximar voluntariamente da fonte do medo
    if in_combat {
        let frightened_sources: Vec<String> = scene.participants[p_idx]
            .active_conditions
            .iter()
            .filter_map(|c| {
                let rest = c
                    .get(..13)
                    .filter(|p| p.eq_ignore_ascii_case("FrightenedOf:"))
                    .and_then(|_| c.get(13..))
                    .or_else(|| {
                        c.get(..14)
                            .filter(|p| p.eq_ignore_ascii_case("frightened_of:"))
                            .and_then(|_| c.get(14..))
                    })?;
                let trimmed = rest.trim();
                if trimmed.is_empty() {
                    None
                } else {
                    Some(trimmed.to_string())
                }
            })
            .collect();
        for src_ref in &frightened_sources {
            if let Some(src_p) = scene.participants.iter().find(|p| {
                !p.is_dead
                    && p.current_hp > 0
                    && (p.id == *src_ref || p.name.eq_ignore_ascii_case(src_ref))
            }) {
                if let Some((sx, sy)) = src_p.position {
                    let cur_dist_to_src = ((cur_x - sx).powi(2) + (cur_y - sy).powi(2)).sqrt();
                    let new_dist_to_src = ((target_x - sx).powi(2) + (target_y - sy).powi(2)).sqrt();
                    if new_dist_to_src < cur_dist_to_src - 0.1 {
                        let scene_clone = scene.clone();
                        return (
                            StatusCode::BAD_REQUEST,
                            Json(json!({
                                "status": "error",
                                "code": "MOVEMENT_BLOCKED_BY_CONDITION",
                                "message": format!("Amedrontado por '{}': você não pode se aproximar voluntariamente da fonte do seu medo.", src_p.name),
                                "active_scene": scene_clone
                            })),
                        );
                    }
                }
            }
        }
    }

    if in_combat && scene.participants[p_idx].has_condition("Prone") {
        let stand_cost = scene.participants[p_idx].actions_budget.base_speed_ft.max(5) / 2;
        let rem = scene.participants[p_idx].actions_budget.movement_remaining_ft;
        if rem < stand_cost {
            let scene_clone = scene.clone();
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "code": "PRONE_INSUFFICIENT_SPEED",
                    "message": format!("Levantar de Caído (Prone) custa {} ft, mas resta apenas {} ft.", stand_cost, rem),
                    "active_scene": scene_clone
                })),
            );
        }
        scene.participants[p_idx].actions_budget.movement_remaining_ft -= stand_cost;
        scene.participants[p_idx].remove_condition("Prone");
    }

    // 1.1 Validação de obstáculo sólido intransponível no destino
    let target_gx = (target_x / 5.0).floor() as i32;
    let target_gy = (target_y / 5.0).floor() as i32;
    if let Some(solid_obs) = scene.obstacles.iter().find(|o| {
        if !o.blocks_movement {
            return false;
        }
        let o_gx = o.x / 5;
        let o_gy = o.y / 5;
        let o_span = ((o.radius_ft as f64 / 5.0).round() as i32).max(1);
        target_gx >= o_gx && target_gx < o_gx + o_span && target_gy >= o_gy && target_gy < o_gy + o_span
    }) {
        let scene_clone = scene.clone();
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "status": "error",
                "message": format!("Célula bloqueada por obstáculo sólido: {}", solid_obs.name),
                "active_scene": scene_clone
            })),
        );
    }

    // 2. Distância euclidiana ou trajetória passo a passo
    let _dist_ft = (dx * dx + dy * dy).sqrt();

    // 2.1 Verificação de Armadilhas/Gatilhos ao longo da trajetória
    let mut trigger_interrupted = None;
    let trajectory_steps: Vec<(f64, f64)> = if let Some(ref traj) = req.trajectory {
        if traj.len() >= 2 {
            traj.clone()
        } else {
            vec![(cur_x, cur_y), (target_x, target_y)]
        }
    } else {
        vec![(cur_x, cur_y), (target_x, target_y)]
    };

    // Percorre cada passo da trajetória para detectar gatilhos/armadilhas (hazards)
    let hazards: Vec<_> = scene.obstacles.iter().filter(|obs| {
        obs.obstacle_type == crate::narrative::living_scene::ObstacleType::Hazard ||
        obs.mechanical_effect.to_lowercase().contains("armadilha") ||
        obs.mechanical_effect.to_lowercase().contains("dano") ||
        obs.mechanical_effect.to_lowercase().contains("enraiza") ||
        obs.name.to_lowercase().contains("fenda") ||
        obs.name.to_lowercase().contains("graxa")
    }).cloned().collect();

    let mut safe_target_x = target_x;
    let mut safe_target_y = target_y;
    let mut reached_step_idx = trajectory_steps.len().saturating_sub(1);

    if !hazards.is_empty() {
        for (s_idx, &(step_x, step_y)) in trajectory_steps.iter().enumerate().skip(1) {
            let step_gx = (step_x / 5.0).floor() as i32;
            let step_gy = (step_y / 5.0).floor() as i32;

            if let Some(hazard) = hazards.iter().find(|h| {
                let h_gx = h.x / 5;
                let h_gy = h.y / 5;
                let h_span = ((h.radius_ft as f64 / 5.0).round() as i32).max(1);
                step_gx >= h_gx && step_gx < h_gx + h_span && step_gy >= h_gy && step_gy < h_gy + h_span
            }) {
                // GATILHO ATIVADO: Interrompe o movimento imediatamente no ponto de entrada do hazard!
                safe_target_x = step_x;
                safe_target_y = step_y;
                reached_step_idx = s_idx;
                let save_dc = 13;
                let roll = (safe_target_x.abs() as u32 % 20) + 1;
                let success = roll >= save_dc;
                let is_rooted = !success;

                let base_damage = if hazard.mechanical_effect.contains("2d6") {
                    let d1 = ((safe_target_x.abs() as u32 * 3) % 6) + 1;
                    let d2 = ((safe_target_y.abs() as u32 * 7) % 6) + 1;
                    d1 + d2
                } else if hazard.mechanical_effect.contains("1d6") {
                    ((safe_target_x.abs() as u32 * 3) % 6) + 1
                } else {
                    7
                };

                let raw_damage = if success {
                    (base_damage / 2).max(1) as i32
                } else {
                    base_damage as i32
                };
                let damage_taken = if scene.participants[p_idx].has_condition("Petrified") {
                    raw_damage / 2
                } else {
                    raw_damage
                };

                let prev_hp = scene.participants[p_idx].current_hp;
                let (_abs, ws_res) = scene.participants[p_idx].apply_damage_with_wild_shape(damage_taken);
                let new_hp = scene.participants[p_idx].current_hp.max(0);
                scene.participants[p_idx].current_hp = new_hp;
                if new_hp == 0 {
                    scene.participants[p_idx].clear_concentration();
                    scene.participants[p_idx].remove_condition("Raging");
                    if scene.participants[p_idx].is_player {
                        if ws_res.overflow_damage - prev_hp >= scene.participants[p_idx].max_hp.max(1) {
                            scene.participants[p_idx].is_dead = true;
                        } else {
                            scene.participants[p_idx].add_condition("Unconscious");
                        }
                    } else {
                        scene.participants[p_idx].is_dead = true;
                    }
                } else if damage_taken > 0 {
                    if let Some(conc_spell) = scene.participants[p_idx].get_concentration() {
                        let p_name = scene.participants[p_idx].name.clone();
                        let (mut ent, _, _, _) = crate::rules::resolver::RulesResolver::hydrate_entity(
                            &p_name,
                            Some(&actor_id),
                            entity_store_opt.as_ref(),
                            Some(scene),
                        );
                        ent.active_concentration = Some(crate::rules::spells::spellcaster::ActiveConcentration {
                            spell_name: conc_spell,
                            spell_level: 1,
                        });
                        ent.current_hp = new_hp.max(1);
                        let aura = crate::rules::resolver::RulesResolver::paladin_aura_bonus(
                            Some(scene),
                            Some((safe_target_x, safe_target_y)),
                            scene.participants[p_idx].is_hostile,
                            entity_store_opt.as_ref(),
                        );
                        if let Some(res) = ent.check_concentration_on_damage(damage_taken, false) {
                            if res.roll_result.total + aura < res.dc.unwrap_or(10) {
                                scene.participants[p_idx].clear_concentration();
                            }
                        }
                    }
                }

                let msg = if is_rooted {
                    format!(
                        "⚠️ [GATILHO ATIVADO]: {}! Falha na salvaguarda de DES ({} vs CD {}). Sofreu {} de dano! HP: {}/{} e movimento enraizado!",
                        hazard.name, roll, save_dc, damage_taken, new_hp, scene.participants[p_idx].max_hp
                    )
                } else {
                    format!(
                        "⚠️ [GATILHO ATIVADO]: {}! Sucesso na salvaguarda de DES ({} vs CD {}). Sofreu metade do dano ({}). HP: {}/{} e movimento contido.",
                        hazard.name, roll, save_dc, damage_taken, new_hp, scene.participants[p_idx].max_hp
                    )
                };

                let turn_num = scene.turn_history.len() as u32 + 1;
                scene.turn_history.push(crate::narrative::living_scene::SceneInteractionTurn {
                    turn_number: turn_num,
                    actor_id: actor_id.clone(),
                    actor_name: scene.participants[p_idx].name.clone(),
                    via_type: crate::narrative::living_scene::ViaType::Via1,
                    player_input: format!("Movimento interceptado por {}", hazard.name),
                    mechanical_intent: Some(json!({
                        "hazard": hazard.name,
                        "save_dc": save_dc,
                        "damage": damage_taken,
                    })),
                    rules_result: Some(json!({
                        "roll": roll,
                        "success": success,
                        "damage_applied": damage_taken,
                        "remaining_hp": new_hp,
                    })),
                    environment_reaction: msg.clone(),
                });

                trigger_interrupted = Some(json!({
                    "hazard_id": hazard.id,
                    "hazard_name": hazard.name,
                    "effect": hazard.mechanical_effect,
                    "save_dc": save_dc,
                    "roll": roll,
                    "success": success,
                    "rooted": is_rooted,
                    "damage_taken": damage_taken,
                    "remaining_hp": new_hp,
                    "interrupted_at": [safe_target_x, safe_target_y],
                    "message": msg
                }));
                break;
            }
        }
    }

    let final_target_x = safe_target_x;
    let final_target_y = safe_target_y;
    let final_dx = final_target_x - cur_x;
    let final_dy = final_target_y - cur_y;
    let actual_dist_ft = (final_dx * final_dx + final_dy * final_dy).sqrt();

    // Cálculo ponderado considerando Terreno Difícil (custo 2x) ao longo da trajetória
    let difficult_obstacles: Vec<_> = scene
        .obstacles
        .iter()
        .filter(|o| o.obstacle_type == crate::narrative::living_scene::ObstacleType::DifficultTerrain)
        .collect();
    let is_difficult_point = |px: f64, py: f64| -> bool {
        if difficult_obstacles.is_empty() {
            return false;
        }
        let gx = (px / 5.0).floor() as i32;
        let gy = (py / 5.0).floor() as i32;
        difficult_obstacles.iter().any(|o| {
            let o_gx = o.x / 5;
            let o_gy = o.y / 5;
            let o_span = ((o.radius_ft as f64 / 5.0).round() as i32).max(1);
            gx >= o_gx && gx < o_gx + o_span && gy >= o_gy && gy < o_gy + o_span
        })
    };

    let active_segments: Vec<(f64, f64)> = if trajectory_steps.len() >= 2 && reached_step_idx >= 1 {
        let mut pts = trajectory_steps[..=reached_step_idx.min(trajectory_steps.len() - 1)].to_vec();
        if let Some(last) = pts.last_mut() {
            *last = (final_target_x, final_target_y);
        }
        pts
    } else {
        vec![(cur_x, cur_y), (final_target_x, final_target_y)]
    };

    let mut weighted_substeps: Vec<(f64, f64, f64, f64, f64)> = Vec::new();
    let mut total_effective_cost_ft = 0.0_f64;
    for win in active_segments.windows(2) {
        let (x0, y0) = win[0];
        let (x1, y1) = win[1];
        let seg_len = ((x1 - x0).powi(2) + (y1 - y0).powi(2)).sqrt();
        if seg_len <= 1e-6 {
            continue;
        }
        let n_sub = ((seg_len / 2.5).ceil() as usize).max(1);
        for k in 0..n_sub {
            let t0 = k as f64 / n_sub as f64;
            let t1 = (k + 1) as f64 / n_sub as f64;
            let sx0 = x0 + (x1 - x0) * t0;
            let sy0 = y0 + (y1 - y0) * t0;
            let sx1 = x0 + (x1 - x0) * t1;
            let sy1 = y0 + (y1 - y0) * t1;
            let ds = seg_len / n_sub as f64;
            let mult = if is_difficult_point((sx0 + sx1) * 0.5, (sy0 + sy1) * 0.5) {
                2.0
            } else {
                1.0
            };
            let cost = ds * mult;
            total_effective_cost_ft += cost;
            weighted_substeps.push((sx0, sy0, sx1, sy1, cost));
        }
    }

    // 3. Atualização de posição e orçamento de movimento
    let (final_x, final_y, walked_segments): (f64, f64, Vec<((f64, f64), (f64, f64))>) = if !in_combat {
        scene.participants[p_idx].position = Some((final_target_x, final_target_y));
        let spd = scene.participants[p_idx].actions_budget.base_speed_ft.max(5);
        scene.participants[p_idx].actions_budget.movement_remaining_ft = spd;
        let segs = active_segments.windows(2).map(|w| (w[0], w[1])).collect();
        (final_target_x, final_target_y, segs)
    } else {
        let rem = scene.participants[p_idx].actions_budget.movement_remaining_ft;
        let remaining_ft = rem as f64;

        if rem == 0 && actual_dist_ft > 0.001 {
            let scene_clone = scene.clone();
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "message": "Sem deslocamento restante neste turno (0 ft). Use Disparada (Dash) ou encerre seu turno.",
                    "active_scene": scene_clone
                })),
            );
        }

        if total_effective_cost_ft <= remaining_ft + 1e-6 {
            scene.participants[p_idx].position = Some((final_target_x, final_target_y));
            let deducted_ft = if total_effective_cost_ft <= 0.001 {
                0
            } else {
                ((total_effective_cost_ft - 1e-6).max(0.0).ceil() as u32).min(rem)
            };
            let mut new_budget = rem.saturating_sub(deducted_ft);
            if let Some(ref trg) = trigger_interrupted {
                if trg.get("rooted").and_then(|r| r.as_bool()).unwrap_or(false) {
                    new_budget = 0;
                }
            }
            scene.participants[p_idx].actions_budget.movement_remaining_ft = new_budget;
            let segs = active_segments.windows(2).map(|w| (w[0], w[1])).collect();
            (final_target_x, final_target_y, segs)
        } else if !weighted_substeps.is_empty() && remaining_ft > 0.0 {
            // 4. Movimento parcial contínuo considerando custo de terreno difícil
            let mut accum_cost = 0.0_f64;
            let mut px = cur_x;
            let mut py = cur_y;
            let mut segs: Vec<((f64, f64), (f64, f64))> = Vec::new();
            for (sx0, sy0, sx1, sy1, step_cost) in &weighted_substeps {
                if accum_cost + step_cost <= remaining_ft + 1e-9 {
                    accum_cost += step_cost;
                    px = *sx1;
                    py = *sy1;
                    segs.push(((*sx0, *sy0), (*sx1, *sy1)));
                } else {
                    let frac = ((remaining_ft - accum_cost) / step_cost).clamp(0.0, 1.0);
                    px = sx0 + (sx1 - sx0) * frac;
                    py = sy0 + (sy1 - sy0) * frac;
                    if frac > 1e-9 {
                        segs.push(((*sx0, *sy0), (px, py)));
                    }
                    break;
                }
            }
            let partial_x = px.clamp(0.0, 500.0);
            let partial_y = py.clamp(0.0, 500.0);
            scene.participants[p_idx].position = Some((partial_x, partial_y));
            scene.participants[p_idx].actions_budget.movement_remaining_ft = 0;
            (partial_x, partial_y, segs)
        } else {
            (cur_x, cur_y, Vec::new())
        }
    };

    let actual_dx = final_x - cur_x;
    let actual_dy = final_y - cur_y;
    let moved_dist_ft = (actual_dx * actual_dx + actual_dy * actual_dy).sqrt();

    // 4.5 Ataque de Oportunidade (D&D 5e): sair do alcance corpo a corpo (<= 6.5ft -> > 6.5ft) sem Desengajar
    let mut opportunity_attacks: Vec<Value> = Vec::new();
    let mover_is_disengaging = scene.participants[p_idx].has_condition("Disengaging");
    let mover_is_raging = scene.participants[p_idx].has_condition("Raging");
    let mover_is_petrified = scene.participants[p_idx].has_condition("Petrified");
    let mover_is_hostile = scene.participants[p_idx].is_hostile;
    let mover_name = scene.participants[p_idx].name.clone();
    let mover_ac = scene.participants[p_idx].effective_armor_class().max(10);

    if in_combat
        && moved_dist_ft > 0.5
        && !mover_is_disengaging
        && !scene.participants[p_idx].is_dead
        && scene.participants[p_idx].current_hp > 0
    {
        let buildings = scene
            .map_blueprint
            .as_ref()
            .map(|bp| bp.buildings.as_slice())
            .unwrap_or(&[]);
        let cover_obstacles =
            crate::map::visibility::scene_to_cover_obstacles(&scene.obstacles, buildings);

        let segment_reach_exit_point =
            |a: (f64, f64), b: (f64, f64), center: (f64, f64), reach_ft: f64| -> Option<(f64, f64)> {
                let vx = b.0 - a.0;
                let vy = b.1 - a.1;
                let len_sq = vx * vx + vy * vy;
                if len_sq <= 1e-12 {
                    let d = ((a.0 - center.0).powi(2) + (a.1 - center.1).powi(2)).sqrt();
                    return if d <= reach_ft { Some(a) } else { None };
                }
                let t_closest =
                    (((center.0 - a.0) * vx + (center.1 - a.1) * vy) / len_sq).clamp(0.0, 1.0);
                let cx = a.0 + t_closest * vx;
                let cy = a.1 + t_closest * vy;
                let min_dist = ((cx - center.0).powi(2) + (cy - center.1).powi(2)).sqrt();
                if min_dist > reach_ft {
                    return None;
                }
                let ox = a.0 - center.0;
                let oy = a.1 - center.1;
                let coeff_b = 2.0 * (ox * vx + oy * vy);
                let coeff_c = ox * ox + oy * oy - reach_ft * reach_ft;
                let disc = (coeff_b * coeff_b - 4.0 * len_sq * coeff_c).max(0.0);
                let t_exit = ((-coeff_b + disc.sqrt()) / (2.0 * len_sq)).clamp(0.0, 1.0);
                Some((a.0 + t_exit * vx, a.1 + t_exit * vy))
            };

        let oa_indices: Vec<usize> = scene
            .participants
            .iter()
            .enumerate()
            .filter(|(i, e)| {
                *i != p_idx
                    && e.is_hostile != mover_is_hostile
                    && !e.is_dead
                    && e.current_hp > 0
                    && !e.actions_budget.reaction_used
                    && !e.has_condition("Paralyzed")
                    && !e.has_condition("Stunned")
                    && !e.has_condition("Unconscious")
                    && !e.has_condition("Incapacitated")
                    && !e.has_condition("Petrified")
                    && !e.has_condition("Surprised")
                    && !e.has_condition("Blinded")
            })
            .filter(|(_, e)| {
                let (ex, ey) = e.position.unwrap_or((45.0, 20.0));
                let start_dist = ((cur_x - ex).powi(2) + (cur_y - ey).powi(2)).sqrt();
                let reach_exit_opt = walked_segments
                    .iter()
                    .filter_map(|&(a, b)| segment_reach_exit_point(a, b, (ex, ey), 6.5))
                    .last()
                    .or_else(|| if start_dist <= 6.5 { Some((cur_x, cur_y)) } else { None });
                let end_dist = ((final_x - ex).powi(2) + (final_y - ey).powi(2)).sqrt();
                let has_los = reach_exit_opt
                    .map(|exit_pt| {
                        crate::rules::combat::cover::has_line_of_sight_obstacles(
                            (ex, ey),
                            exit_pt,
                            &cover_obstacles,
                        )
                    })
                    .unwrap_or(false);
                reach_exit_opt.is_some() && end_dist > 6.5 && has_los
            })
            .map(|(i, _)| i)
            .collect();

        for e_idx in oa_indices {
            if scene.participants[p_idx].is_dead || scene.participants[p_idx].current_hp <= 0 {
                break;
            }
            scene.participants[e_idx].actions_budget.reaction_used = true;
            let e_name = scene.participants[e_idx].name.clone();
            let e_id = scene.participants[e_idx].id.clone();
            let e_is_player = scene.participants[e_idx].is_player;
            let e_is_raging = scene.participants[e_idx].has_condition("Raging");

            let (mod_hit, dmg_stat, die_sides, rage_bonus) = if e_is_player {
                let (r_ent, _, r_class, r_lvl) =
                    crate::rules::resolver::RulesResolver::hydrate_entity(
                        &e_name,
                        Some(&e_id),
                        entity_store_opt.as_ref(),
                        Some(scene),
                    );
                let str_m = r_ent
                    .effective_ability_score(crate::rules::character::attributes::Ability::Strength)
                    .modifier() as i32;
                let dex_m = r_ent
                    .effective_ability_score(crate::rules::character::attributes::Ability::Dexterity)
                    .modifier() as i32;
                let use_dex = (r_class == "rogue"
                    || r_class == "ladino"
                    || r_class == "monk"
                    || r_class == "monge")
                    && dex_m > str_m;
                let stat_m = if use_dex { dex_m } else { str_m };
                let die = match r_class.as_str() {
                    "barbarian" | "barbaro" => 12,
                    "rogue" | "ladino" => 6,
                    "monk" | "monge" => {
                        crate::rules::character::class::srd_martial_arts_die(r_lvl) as i32
                    }
                    "wizard" | "mago" | "sorcerer" | "feiticeiro" => 4,
                    _ => 8,
                };
                let rb = if e_is_raging && !use_dex && !r_ent.is_wearing_heavy_armor() {
                    crate::rules::character::class::srd_rage_bonus(r_lvl)
                } else {
                    0
                };
                (stat_m + r_ent.proficiency_bonus(), stat_m, die, rb)
            } else {
                (4, 2, 6, 0)
            };

            let d20: i32 = crate::dice::roll_die(20);
            let total = d20 + mod_hit;
            let is_crit = d20 == 20;
            let is_hit = d20 != 1 && (is_crit || total >= mover_ac);
            let dmg = if is_hit {
                let dice = if is_crit {
                    crate::dice::roll_die(die_sides) + crate::dice::roll_die(die_sides)
                } else {
                    crate::dice::roll_die(die_sides)
                };
                let raw = (dice + dmg_stat + rage_bonus).max(1);
                let mut effective = if mover_is_raging || mover_is_petrified {
                    raw / 2
                } else {
                    raw
                };
                if scene.participants[p_idx].has_condition("UncannyDodgeReady") {
                    effective /= 2;
                    scene.participants[p_idx].remove_condition("UncannyDodgeReady");
                }
                effective
            } else {
                0
            };

            if is_hit {
                let prev_hp = scene.participants[p_idx].current_hp;
                let (abs, ws_res) = scene.participants[p_idx].apply_damage_with_wild_shape(dmg);
                let conc_dmg = (dmg - abs).max(0);
                let new_hp = scene.participants[p_idx].current_hp.max(0);
                scene.participants[p_idx].current_hp = new_hp;
                if new_hp == 0 {
                    scene.participants[p_idx].clear_concentration();
                    scene.participants[p_idx].remove_condition("Raging");
                    if scene.participants[p_idx].is_player {
                        if ws_res.overflow_damage - prev_hp >= scene.participants[p_idx].max_hp.max(1) {
                            scene.participants[p_idx].is_dead = true;
                        } else {
                            scene.participants[p_idx].add_condition("Unconscious");
                        }
                    } else {
                        scene.participants[p_idx].is_dead = true;
                    }
                } else if conc_dmg > 0 {
                    if let Some(conc_spell) = scene.participants[p_idx].get_concentration() {
                        let (mut ent, _, _, _) = crate::rules::resolver::RulesResolver::hydrate_entity(
                            &mover_name,
                            Some(&actor_id),
                            entity_store_opt.as_ref(),
                            Some(scene),
                        );
                        ent.active_concentration = Some(crate::rules::spells::spellcaster::ActiveConcentration {
                            spell_name: conc_spell,
                            spell_level: 1,
                        });
                        ent.current_hp = new_hp.max(1);
                        let aura = crate::rules::resolver::RulesResolver::paladin_aura_bonus(
                            Some(scene),
                            Some((final_x, final_y)),
                            mover_is_hostile,
                            entity_store_opt.as_ref(),
                        );
                        if let Some(res) = ent.check_concentration_on_damage(conc_dmg, false) {
                            if res.roll_result.total + aura < res.dc.unwrap_or(10) {
                                scene.participants[p_idx].clear_concentration();
                            }
                        }
                    }
                }
            }

            let oa_msg = if is_hit {
                format!(
                    "⚡ [ATAQUE DE OPORTUNIDADE] {} atingiu {} ao sair do alcance corpo a corpo: d20={}+{} ({}) vs CA {} => ACERTO (-{} PV, restam {}/{} PV)",
                    e_name, mover_name, d20, mod_hit, total, mover_ac, dmg, scene.participants[p_idx].current_hp, scene.participants[p_idx].max_hp
                )
            } else {
                format!(
                    "⚡ [ATAQUE DE OPORTUNIDADE] {} tentou atingir {} ao recuar: d20={}+{} ({}) vs CA {} => ERROU!",
                    e_name, mover_name, d20, mod_hit, total, mover_ac
                )
            };

            let oa_entry = json!({
                "attacker": e_name,
                "target": mover_name,
                "d20": d20,
                "modifier": mod_hit,
                "total": total,
                "target_ac": mover_ac,
                "is_hit": is_hit,
                "is_crit": is_crit,
                "damage": dmg,
                "target_hp_remaining": scene.participants[p_idx].current_hp,
                "message": oa_msg
            });
            opportunity_attacks.push(oa_entry);

            let turn_num = scene.turn_history.len() as u32 + 1;
            scene.turn_history.push(crate::narrative::living_scene::SceneInteractionTurn {
                turn_number: turn_num,
                actor_id: actor_id.clone(),
                actor_name: mover_name.clone(),
                via_type: crate::narrative::living_scene::ViaType::Via1,
                player_input: "Movimento em alcance corpo a corpo".to_string(),
                mechanical_intent: Some(json!({ "action": "opportunity_attack" })),
                rules_result: Some(opportunity_attacks.last().cloned().unwrap_or_default()),
                environment_reaction: oa_msg,
            });
        }
    }

    let scene_clone = scene.clone();
    let _ = camp.save_active_scene();
    if (trigger_interrupted.is_some() || !opportunity_attacks.is_empty()) && scene_clone.participants[p_idx].is_player {
        if let Some(ref store) = entity_store_opt {
            let p = &scene_clone.participants[p_idx];
            EnvironmentAgent::sync_player_hp_to_store(store, &p.id, &p.name, p.current_hp);
        }
    }
    if !opportunity_attacks.is_empty() {
        let _ = camp.append_combat_log(&json!({
            "timestamp": chrono::Utc::now().to_rfc3339(),
            "event": "opportunity_attack",
            "actor_id": actor_id,
            "opportunity_attacks": opportunity_attacks,
        }));
    }
    drop(camp);

    let remaining_budget = scene_clone.participants[p_idx].actions_budget.movement_remaining_ft;

    // 5. Transmissão WebSocket de ambos os eventos: SCENE_MOVED e SCENE_UPDATED
    let moved_payload = json!({
        "type": "SCENE_MOVED",
        "actor_id": actor_id,
        "x": final_x,
        "y": final_y,
        "from": [cur_x, cur_y],
        "to": [final_x, final_y],
        "opportunity_attacks": opportunity_attacks,
        "active_scene": scene_clone
    });
    broadcast_room_event(&state, &room_code, &moved_payload).await;

    let updated_payload = json!({
        "type": "SCENE_UPDATED",
        "actor_id": actor_id,
        "x": final_x,
        "y": final_y,
        "from": [cur_x, cur_y],
        "to": [final_x, final_y],
        "opportunity_attacks": opportunity_attacks,
        "active_scene": scene_clone
    });
    broadcast_room_event(&state, &room_code, &updated_payload).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "moved_actor": actor_id,
            "from": [cur_x, cur_y],
            "to": [final_x, final_y],
            "distance_ft": (moved_dist_ft * 10.0).round() / 10.0,
            "movement_remaining_ft": remaining_budget,
            "trigger_interrupted": trigger_interrupted,
            "opportunity_attacks": opportunity_attacks,
            "active_scene": scene_clone
        })),
    )
}

pub async fn end_scene_turn(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<EndTurnRequest>,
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
                    "message": "O turno atual já está sendo processado. Aguarde antes de passar o turno."
                })),
            );
        }
    };

    let mut camp = camp_arc.write().await;
    hydrate_campaign_active_scene(&mut camp);
    let room_code = camp.room_code.clone();

    let entity_store = match camp.get_entity_store() {
        Ok(s) => s,
        Err(e) => {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "status": "error", "message": e.to_string() })),
            )
        }
    };

    let mut enemy_logs = Vec::new();
    let mut enemy_turns = Vec::new();

    let manifest_clone = camp.manifest.clone();

    let is_multiplayer = manifest_clone
        .as_ref()
        .map(is_group_multiplayer_manifest)
        .unwrap_or(false);

    if let Some(ref mut scene) = camp.active_scene {
        if !is_multiplayer {
            if let Some(ref aid) = req.actor_id {
                if let Some(idx) = scene
                    .participants
                    .iter()
                    .position(|p| p.is_player && (&p.id == aid || p.name.eq_ignore_ascii_case(aid)))
                {
                    scene.current_participant_index = idx;
                }
            }
        }

        let prev_actor_name = scene
            .current_participant()
            .map(|p| p.name.clone())
            .unwrap_or_else(|| "Herói".to_string());
        let prev_actor_id = scene
            .current_participant()
            .map(|p| p.id.clone())
            .unwrap_or_else(|| "player_1".to_string());

        if let Err((status, err_json)) = validate_actor_turn_permission(
            manifest_clone.as_ref(),
            &prev_actor_id,
            req.player_id.as_deref(),
            req.player_code.as_deref(),
        ) {
            return (status, Json(err_json));
        }

        let (logs, turns, victory_achieved) =
            EnvironmentAgent::advance_to_next_player_and_run_npcs(scene, &entity_store);
        enemy_logs = logs;
        enemy_turns = turns;

        if !enemy_logs.is_empty() || victory_achieved {
            let mut reaction = String::from("⏭️ **Turno encerrado pelo jogador.**\n\n🎲 **[ROLAGENS TÁTICAS DOS INIMIGOS E ALIADOS]:**\n");
            for l in &enemy_logs {
                reaction.push_str(&format!("- {}\n", l));
            }
            if victory_achieved {
                let (tot_xp, hero_xp) = EnvironmentAgent::award_combat_xp(scene, &entity_store);
                reaction.push_str(&format!(
                    "\n🏆 **[VITÓRIA TÁTICA! Todos os inimigos hostis foram abatidos!]**\n⭐ **[RECOMPENSA D&D 5e]: +{} XP concedidos para cada herói (Total do combate: {} XP)!**\n🎒 *O campo de batalha está seguro para exploração e saque.*",
                    hero_xp, tot_xp
                ));
            }
            let turn_rec = crate::narrative::living_scene::SceneInteractionTurn {
                turn_number: scene.turn_history.len() as u32 + 1,
                actor_id: prev_actor_id,
                actor_name: prev_actor_name,
                via_type: crate::narrative::living_scene::ViaType::EndTurn,
                player_input: "Encerrar Turno".to_string(),
                mechanical_intent: None,
                rules_result: Some(json!({
                    "status": "success",
                    "action": "end_turn",
                    "enemy_turns": enemy_turns
                })),
                environment_reaction: reaction,
            };
            scene.record_turn(turn_rec);
        }
    }

    let _ = camp.save_active_scene();
    if !enemy_turns.is_empty() || !enemy_logs.is_empty() {
        let _ = camp.append_combat_log(&json!({
            "timestamp": chrono::Utc::now().to_rfc3339(),
            "event": "end_turn",
            "enemy_turns": enemy_turns,
            "enemy_combat_log": enemy_logs,
        }));
    }
    let updated_players = entity_store.list_player_entities().unwrap_or_default();
    let scene_clone = camp.active_scene.clone();
    drop(camp);

    let event_payload = json!({
        "type": "SCENE_UPDATED",
        "active_scene": scene_clone,
        "player_entities": updated_players,
        "enemy_turns": enemy_turns,
        "enemy_combat_log": enemy_logs,
    });
    broadcast_room_event(&state, &room_code, &event_payload).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "active_scene": scene_clone,
            "player_entities": updated_players,
            "enemy_turns": enemy_turns,
            "enemy_combat_log": enemy_logs,
        })),
    )
}

pub async fn claim_scene_item(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<ClaimItemRequest>,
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

    let mut camp = camp_arc.write().await;
    let room_code = camp.room_code.clone();

    let mut claimed_item_clone = None;
    let mut scene_chapter = 1;
    let mut scene_title = String::new();

    if let Some(ref mut scene) = camp.active_scene {
        if let Some(item) = scene.scene_loot.iter_mut().find(|i| i.id == req.item_id) {
            if item.is_claimed {
                return (
                    StatusCode::BAD_REQUEST,
                    Json(json!({ "status": "error", "message": "Item já foi reivindicado anteriormente." })),
                );
            }

            item.is_claimed = true;
            item.claimed_by = Some(req.player_name.clone());

            claimed_item_clone = Some(item.clone());
            scene_chapter = scene.chapter;
            scene_title = scene.title.clone();
        }
    }

    if let Some(claimed_item) = claimed_item_clone {
        let _ = camp.save_active_scene();

        if let Ok(store) = camp.get_entity_store() {
            if let Ok(mut players) = store.list_player_entities() {
                let target_sheet = players.iter_mut().find(|p| {
                    req.actor_id
                        .as_deref()
                        .map(|aid| !aid.trim().is_empty() && p.id == aid)
                        .unwrap_or(false)
                        || req
                            .player_id
                            .as_deref()
                            .map(|pid| !pid.trim().is_empty() && p.id == pid)
                            .unwrap_or(false)
                        || p.name.eq_ignore_ascii_case(req.player_name.trim())
                });
                if let Some(p_sheet) = target_sheet {
                    let item_json = json!({
                        "name": claimed_item.name,
                        "quantity": 1,
                        "weightLbs": 1,
                        "isEquipped": false,
                        "rarity": claimed_item.rarity,
                        "description": claimed_item.description
                    });
                    let mut inv = p_sheet
                        .custom_flags
                        .get("inventory")
                        .and_then(|v| v.as_array().cloned())
                        .unwrap_or_default();
                    inv.push(item_json.clone());
                    p_sheet.custom_flags.insert("inventory".to_string(), json!(inv));

                    if let Some(fs) = p_sheet
                        .custom_flags
                        .get_mut("full_sheet")
                        .and_then(|v| v.as_object_mut())
                    {
                        let mut fs_inv = fs
                            .get("inventory")
                            .and_then(|v| v.as_array().cloned())
                            .unwrap_or_default();
                        fs_inv.push(item_json);
                        fs.insert("inventory".to_string(), json!(fs_inv));
                    }
                    let _ = store.save_player_entity(p_sheet);
                }
            }
        }

        if let Ok(mut book) = camp.get_chronicle_book() {
            let note = format!(
                "🎒 O herói {} encontrou e coletou o item: '{}' ({}) - {}!",
                req.player_name,
                claimed_item.name,
                claimed_item.rarity,
                claimed_item.description
            );
            let mut entry = ChronicleEntry::new(
                scene_chapter,
                &scene_title,
                ChronicleEntryType::MechanicalAction,
                &note,
                vec![],
                vec![req.player_name.clone()],
            );
            let _ = book.append_entry(&mut entry);
        }

        let active_scene_clone = camp.active_scene.clone();
        drop(camp);

        let claim_event = json!({
            "type": "ITEM_CLAIMED",
            "item": claimed_item,
            "player_name": req.player_name,
            "active_scene": active_scene_clone
        });
        broadcast_room_event(&state, &room_code, &claim_event).await;

        return (
            StatusCode::OK,
            Json(json!({
                "status": "success",
                "message": format!("Item '{}' coletado com sucesso por {}!", claimed_item.name, req.player_name),
                "item": claimed_item,
                "active_scene": active_scene_clone
            })),
        );
    }

    (
        StatusCode::NOT_FOUND,
        Json(json!({ "status": "error", "message": "Item ou cena ativa não encontrados" })),
    )
}

pub async fn resolve_scene(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(payload): Json<Value>,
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
    let _turn_guard = turn_lock.lock().await;

    let reason_str = payload["reason"].as_str().unwrap_or("objectives_completed");
    let force_close = payload["force"].as_bool().unwrap_or(false);
    let req_player_id = payload["player_id"].as_str().map(str::to_string);
    let req_player_code = payload["player_code"].as_str().map(str::to_string);

    let reason = match reason_str {
        "party_departed" | "PartyDeparted" | "flee" => SceneResolutionReason::PartyDeparted,
        "party_defeated" | "PartyDefeated" => SceneResolutionReason::PartyDefeated,
        "manual" | "ManualResolution" => SceneResolutionReason::ManualResolution,
        _ => SceneResolutionReason::ObjectivesCompleted,
    };

    let (mut active_scene, mut camp_snapshot, room_code) = {
        let mut camp = camp_arc.write().await;
        hydrate_campaign_active_scene(&mut camp);

        if let Err((status, err_json)) = validate_host_or_solo_permission(
            camp.manifest.as_ref(),
            req_player_id.as_deref(),
            req_player_code.as_deref(),
        ) {
            return (status, Json(err_json));
        }

        let Some(ref sc) = camp.active_scene else {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "code": "NO_ACTIVE_SCENE",
                    "message": "Nenhuma cena ativa para concluir"
                })),
            );
        };

        if sc.in_combat
            && sc.has_live_hostiles()
            && reason != SceneResolutionReason::PartyDefeated
            && !force_close
        {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "message": "Combate ativo em andamento! Derrote todos os inimigos hostis ou realize uma ação mecânica de Fuga / Retirada Tática (CD 12) antes de sair da cena.",
                    "active_scene": sc
                })),
            );
        }

        (sc.clone(), camp.clone(), camp.room_code.clone())
    };

    let resolution = match SceneCloser::close_and_consolidate(
        &mut active_scene,
        reason,
        &mut camp_snapshot,
        &state.orchestrator,
        &state.skeleton_agent,
    )
    .await
    {
        Ok(res) => res,
        Err(e) => {
            eprintln!("[SCENE_RESOLVE] Erro ao consolidar cena: {}", e);
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "status": "error", "message": e.to_string() })),
            );
        }
    };

    let updated_players = {
        let mut camp = camp_arc.write().await;
        camp.manifest = camp_snapshot.manifest;
        camp.active_scene = None;
        let _ = camp.save_manifest();
        let _ = camp.save_active_scene();
        camp.get_entity_store()
            .and_then(|s| s.list_player_entities())
            .unwrap_or_default()
    };

    let resolve_event = json!({
        "type": "SCENE_RESOLVED",
        "resolution": resolution,
        "active_scene": null,
        "player_entities": updated_players,
    });
    broadcast_room_event(&state, &room_code, &resolve_event).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "message": "Cena concluída e consolidada na Crônica!",
            "resolution": resolution,
            "player_entities": updated_players,
        })),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;
    use std::sync::Arc;
    use tokio::sync::{broadcast, RwLock};
    use crate::api::state::ServerState;
    use crate::auth::UserStore;
    use crate::llm::{EnvironmentAgent, NarrativeOrchestrator, SkeletonAgent};
    use crate::narrative::living_scene::{ActionsBudget, LivingScene, TurnParticipant};
    use crate::state::CampaignState;

    async fn create_test_state_with_scene(
        campaign_id: &str,
        room_code: &str,
        in_combat: bool,
        initial_pos: (f64, f64),
        remaining_budget: u32,
    ) -> (ServerState, broadcast::Receiver<String>) {
        let skeleton_agent = Arc::new(SkeletonAgent::new("dummy".into()));
        let environment_agent = Arc::new(EnvironmentAgent::new("dummy".into()));
        let orchestrator = Arc::new(NarrativeOrchestrator::new("dummy".into(), "dummy".into()));
        let user_store = Arc::new(UserStore::new("target/tmp_test_users"));

        let server_state = ServerState {
            rooms: Arc::new(RwLock::new(HashMap::new())),
            campaigns: Arc::new(RwLock::new(HashMap::new())),
            channels: Arc::new(RwLock::new(HashMap::new())),
            turn_locks: Arc::new(RwLock::new(HashMap::new())),
            skeleton_agent,
            environment_agent,
            orchestrator,
            user_store,
            db: None,
        };

        let mut camp = CampaignState::with_id_and_room(campaign_id, room_code);

        let player = TurnParticipant {
            id: "hero_valeros".to_string(),
            name: "Valeros".to_string(),
            is_player: true,
            is_hostile: false,
            initiative: 15,
            initiative_roll: 12,
            initiative_modifier: 3,
            current_hp: 20,
            max_hp: 20,
            armor_class: 16,
            is_dead: false,
            actions_budget: ActionsBudget {
                action_used: false,
                bonus_action_used: false,
                reaction_used: false,
                movement_remaining_ft: remaining_budget,
                base_speed_ft: 30,
            },
            position: Some(initial_pos),
            token_role: Some("Fighter".to_string()),
            token_image: None,
            sprite_coords: None,
            active_conditions: Vec::new(),
        };

        let mut participants = vec![player];

        if in_combat {
            let hostile = TurnParticipant {
                id: "goblin_1".to_string(),
                name: "Goblin".to_string(),
                is_player: false,
                is_hostile: true,
                initiative: 10,
                initiative_roll: 8,
                initiative_modifier: 2,
                current_hp: 7,
                max_hp: 7,
                armor_class: 12,
                is_dead: false,
                actions_budget: ActionsBudget::default(),
                position: Some((40.0, 20.0)),
                token_role: Some("Inimigo".to_string()),
                token_image: None,
                sprite_coords: None,
                active_conditions: Vec::new(),
            };
            participants.push(hostile);
        }

        let mut scene = LivingScene::new(
            campaign_id,
            "Cena de Teste",
            "Floresta",
            1,
            vec![],
            participants,
        );
        scene.in_combat = in_combat;

        camp.active_scene = Some(scene);
        let arc_camp = Arc::new(RwLock::new(camp));
        server_state.campaigns.write().await.insert(campaign_id.to_string(), arc_camp.clone());
        server_state.rooms.write().await.insert(room_code.to_string(), arc_camp);

        let (tx, rx) = broadcast::channel(100);
        server_state.channels.write().await.insert(room_code.to_string(), tx);

        (server_state, rx)
    }

    #[tokio::test]
    async fn test_move_participant_continuous_subgrid_precision() {
        let (state, mut rx) = create_test_state_with_scene(
            "camp_move_1",
            "room_1",
            true,
            (10.0, 20.0),
            30,
        )
        .await;

        let req = SceneMoveRequest {
            actor_id: "hero_valeros".to_string(),
            x: 17.5,
            y: 22.5,
            player_id: None,
            player_code: None,
            trajectory: None,
        };

        let (status, Json(res)) = move_scene_participant(
            Path("camp_move_1".to_string()),
            State(state),
            Json(req),
        )
        .await;

        assert_eq!(status, StatusCode::OK);
        assert_eq!(res["status"], "success");
        assert_eq!(res["moved_actor"], "hero_valeros");
        assert_eq!(res["from"], json!([10.0, 20.0]));
        assert_eq!(res["to"], json!([17.5, 22.5]));
        // dist = sqrt(7.5^2 + 2.5^2) = sqrt(62.5) ≈ 7.9057 -> 7.9ft
        assert_eq!(res["distance_ft"], 7.9);
        // 30 - round(7.9057) = 30 - 8 = 22
        assert_eq!(res["movement_remaining_ft"], 22);

        // Verify WebSocket events emitted
        let msg_moved_str = rx.recv().await.expect("SCENE_MOVED message expected");
        let msg_moved: Value = serde_json::from_str(&msg_moved_str).unwrap();
        assert_eq!(msg_moved["type"], "SCENE_MOVED");
        assert_eq!(msg_moved["actor_id"], "hero_valeros");
        assert_eq!(msg_moved["x"], 17.5);
        assert_eq!(msg_moved["y"], 22.5);
        assert_eq!(msg_moved["from"], json!([10.0, 20.0]));
        assert_eq!(msg_moved["to"], json!([17.5, 22.5]));
        assert!(msg_moved["active_scene"].is_object());

        let msg_updated_str = rx.recv().await.expect("SCENE_UPDATED message expected");
        let msg_updated: Value = serde_json::from_str(&msg_updated_str).unwrap();
        assert_eq!(msg_updated["type"], "SCENE_UPDATED");
        assert_eq!(msg_updated["actor_id"], "hero_valeros");
        assert!(msg_updated["active_scene"].is_object());
    }

    #[tokio::test]
    async fn test_move_participant_expanded_large_map_bounds() {
        let (state, _rx) = create_test_state_with_scene(
            "camp_large_map",
            "room_large",
            false,
            (10.0, 20.0),
            30,
        )
        .await;

        let req = SceneMoveRequest {
            actor_id: "hero_valeros".to_string(),
            x: 150.5,
            y: 120.25,
            player_id: None,
            player_code: None,
            trajectory: None,
        };

        let (status, Json(res)) = move_scene_participant(
            Path("camp_large_map".to_string()),
            State(state),
            Json(req),
        )
        .await;

        assert_eq!(status, StatusCode::OK);
        assert_eq!(res["to"], json!([150.5, 120.25]));

        let p_pos = res["active_scene"]["participants"][0]["position"].clone();
        assert_eq!(p_pos, json!([150.5, 120.25]));
    }

    #[tokio::test]
    async fn test_move_participant_partial_move_with_float_ratio() {
        let (state, mut rx) = create_test_state_with_scene(
            "camp_partial",
            "room_part",
            true,
            (10.0, 20.0),
            10,
        )
        .await;

        let req = SceneMoveRequest {
            actor_id: "hero_valeros".to_string(),
            x: 30.0,
            y: 20.0,
            player_id: None,
            player_code: None,
            trajectory: None,
        };

        let (status, Json(res)) = move_scene_participant(
            Path("camp_partial".to_string()),
            State(state),
            Json(req),
        )
        .await;

        assert_eq!(status, StatusCode::OK);
        assert_eq!(res["to"], json!([20.0, 20.0]));
        assert_eq!(res["movement_remaining_ft"], 0);

        let msg_str = rx.recv().await.expect("SCENE_MOVED message");
        let msg: Value = serde_json::from_str(&msg_str).unwrap();
        assert_eq!(msg["x"], 20.0);
        assert_eq!(msg["y"], 20.0);
    }

    #[tokio::test]
    async fn test_move_participant_exhausted_movement_budget_fails() {
        let (state, _rx) = create_test_state_with_scene(
            "camp_exhausted",
            "room_exh",
            true,
            (10.0, 20.0),
            0,
        )
        .await;

        let req = SceneMoveRequest {
            actor_id: "hero_valeros".to_string(),
            x: 15.0,
            y: 20.0,
            player_id: None,
            player_code: None,
            trajectory: None,
        };

        let (status, Json(res)) = move_scene_participant(
            Path("camp_exhausted".to_string()),
            State(state),
            Json(req),
        )
        .await;

        assert_eq!(status, StatusCode::BAD_REQUEST);
        assert_eq!(res["status"], "error");
        assert!(res["message"]
            .as_str()
            .unwrap()
            .contains("Sem deslocamento restante neste turno"));
    }

    #[tokio::test]
    async fn test_move_participant_clamp_extremes_and_nan() {
        let (state, _rx) = create_test_state_with_scene(
            "camp_clamping",
            "room_clamp",
            false,
            (10.0, 20.0),
            30,
        )
        .await;

        let req = SceneMoveRequest {
            actor_id: "hero_valeros".to_string(),
            x: -25.0,
            y: 999.0,
            player_id: None,
            player_code: None,
            trajectory: None,
        };

        let (status, Json(res)) = move_scene_participant(
            Path("camp_clamping".to_string()),
            State(state),
            Json(req),
        )
        .await;

        assert_eq!(status, StatusCode::OK);
        assert_eq!(res["to"], json!([0.0, 500.0]));
    }

    #[tokio::test]
    async fn test_m2_difficult_terrain_frightened_and_oa_los() {
        let (state, _rx) = create_test_state_with_scene(
            "camp_m2_move",
            "room_m2_move",
            true,
            (10.0, 20.0),
            30,
        )
        .await;

        {
            let arc = state.campaigns.read().await.get("camp_m2_move").unwrap().clone();
            let mut camp = arc.write().await;
            let sc = camp.active_scene.as_mut().unwrap();
            sc.obstacles.push(crate::narrative::living_scene::SceneObstacle {
                id: "mud_1".into(),
                name: "Lama Densa".into(),
                x: 15,
                y: 20,
                radius_ft: 5,
                obstacle_type: crate::narrative::living_scene::ObstacleType::DifficultTerrain,
                blocks_movement: false,
                blocks_sight: false,
                cover: None,
                mechanical_effect: "Terreno difícil (custo 2x)".into(),
                asset_id: None,
            });
            sc.participants[0].add_condition("FrightenedOf:goblin_1");
            // goblin_1 is at (40.0, 20.0)
        }

        // Moving closer to goblin_1 while FrightenedOf:goblin_1 -> blocked!
        let (st_fr, Json(b_fr)) = move_scene_participant(
            Path("camp_m2_move".to_string()),
            State(state.clone()),
            Json(SceneMoveRequest {
                actor_id: "hero_valeros".into(),
                x: 20.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(st_fr, StatusCode::BAD_REQUEST);
        assert_eq!(b_fr["code"], "MOVEMENT_BLOCKED_BY_CONDITION");

        // Remove FrightenedOf and move across 5ft difficult terrain (10->20 = 5ft normal + 5ft difficult -> 15ft effective cost!)
        {
            let arc = state.campaigns.read().await.get("camp_m2_move").unwrap().clone();
            let mut camp = arc.write().await;
            let sc = camp.active_scene.as_mut().unwrap();
            sc.participants[0].remove_condition("FrightenedOf:goblin_1");
            sc.participants[0].position = Some((10.0, 20.0));
        }

        let (st_dt, Json(b_dt)) = move_scene_participant(
            Path("camp_m2_move".to_string()),
            State(state.clone()),
            Json(SceneMoveRequest {
                actor_id: "hero_valeros".into(),
                x: 25.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(st_dt, StatusCode::OK);
        // 15 ft total distance: 5ft in difficult (15..20 -> 10ft) + 10ft normal (10..15, 20..25) = 20ft spent -> 10ft remaining!
        assert_eq!(b_dt["movement_remaining_ft"], 10);
    }

    #[tokio::test]
    async fn test_m2_r2_utf8_condition_no_panic_on_move() {
        let cid = format!("camp_m2_r2_utf8_{}", uuid::Uuid::new_v4());
        let (state, _rx) = create_test_state_with_scene(
            &cid,
            "room_m2_utf8",
            true,
            (10.0, 20.0),
            30,
        )
        .await;

        {
            let arc = state.campaigns.read().await.get(&cid).unwrap().clone();
            let mut camp = arc.write().await;
            let sc = camp.active_scene.as_mut().unwrap();
            sc.obstacles.clear();
            sc.participants[0].add_condition("Visão do Caçador");
            sc.participants[0].add_condition("frightened_of:goblin_1");
        }

        // Moving closer to goblin_1 at (40,20) blocked by lowercase frightened_of: without UTF-8 panic on "Visão do Caçador"
        let (st_blk, Json(b_blk)) = move_scene_participant(
            Path(cid.clone()),
            State(state.clone()),
            Json(SceneMoveRequest {
                actor_id: "hero_valeros".into(),
                x: 15.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(st_blk, StatusCode::BAD_REQUEST);
        assert_eq!(b_blk["code"], "MOVEMENT_BLOCKED_BY_CONDITION");

        // Moving away from goblin_1 succeeds (no panic on multi-byte condition)
        let (st_ok, Json(_)) = move_scene_participant(
            Path(cid.clone()),
            State(state),
            Json(SceneMoveRequest {
                actor_id: "hero_valeros".into(),
                x: 5.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(st_ok, StatusCode::OK);
        let _ = std::fs::remove_dir_all(format!("data/campaigns/{}", cid));
    }

    #[tokio::test]
    async fn test_m2_r2_oa_straight_line_real_damage_concentration_and_uncanny_dodge() {
        crate::dice::clear_test_rolls();
        let cid = format!("camp_m2_r2_oa_{}", uuid::Uuid::new_v4());
        let (state, _rx) = create_test_state_with_scene(
            &cid,
            "room_m2_oa",
            true,
            (0.0, 20.0),
            60,
        )
        .await;

        {
            let arc = state.campaigns.read().await.get(&cid).unwrap().clone();
            let mut camp = arc.write().await;
            let sc = camp.active_scene.as_mut().unwrap();
            sc.obstacles.clear();
            sc.participants[0].current_hp = 30;
            sc.participants[0].max_hp = 30;
            sc.participants[0].actions_budget.movement_remaining_ft = 60;
            sc.participants[0].actions_budget.base_speed_ft = 60;
            sc.participants[0].add_condition("UncannyDodgeReady");
            sc.participants[0].set_concentration("Bless");
            sc.participants[1].position = Some((15.0, 20.0));
        }

        // 1) Straight-line (0,20) -> (30,20) past Goblin at (15,20) with trajectory: None
        // Goblin OA: d20=18 (+4=22 >= 16), 1d6=6 (+2=8), halved by UncannyDodgeReady -> 4; CON save=15 (+0>=10) keeps Bless
        crate::dice::push_test_rolls(&[18, 6, 15]);
        let (st_oa1, Json(b_oa1)) = move_scene_participant(
            Path(cid.clone()),
            State(state.clone()),
            Json(SceneMoveRequest {
                actor_id: "hero_valeros".into(),
                x: 30.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(st_oa1, StatusCode::OK);
        let oas1 = b_oa1["opportunity_attacks"].as_array().unwrap();
        assert_eq!(oas1.len(), 1);
        assert_eq!(oas1[0]["is_hit"], true);
        assert_eq!(oas1[0]["damage"], 4);
        assert_eq!(oas1[0]["target_hp_remaining"], 26);

        {
            let arc = state.campaigns.read().await.get(&cid).unwrap().clone();
            let camp = arc.read().await;
            let p0 = &camp.active_scene.as_ref().unwrap().participants[0];
            assert!(!p0.has_condition("UncannyDodgeReady"));
            assert_eq!(p0.get_concentration().as_deref(), Some("Bless"));
        }

        // 2) Second straight-line OA without UncannyDodgeReady: deals full 8 dmg and CON save=2 fails -> breaks Bless
        {
            let arc = state.campaigns.read().await.get(&cid).unwrap().clone();
            let mut camp = arc.write().await;
            let sc = camp.active_scene.as_mut().unwrap();
            sc.participants[0].position = Some((0.0, 20.0));
            sc.participants[0].actions_budget.movement_remaining_ft = 60;
            sc.participants[1].actions_budget.reaction_used = false;
        }
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[18, 6, 2]);
        let (st_oa2, Json(b_oa2)) = move_scene_participant(
            Path(cid.clone()),
            State(state.clone()),
            Json(SceneMoveRequest {
                actor_id: "hero_valeros".into(),
                x: 30.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(st_oa2, StatusCode::OK);
        let oas2 = b_oa2["opportunity_attacks"].as_array().unwrap();
        assert_eq!(oas2.len(), 1);
        assert_eq!(oas2[0]["damage"], 8);
        assert_eq!(oas2[0]["target_hp_remaining"], 18);
        {
            let arc = state.campaigns.read().await.get(&cid).unwrap().clone();
            let camp = arc.read().await;
            assert_eq!(camp.active_scene.as_ref().unwrap().participants[0].get_concentration(), None);
        }

        // 3) Partial move stopping at (10,20) before reaching (15,20) -> 0 OAs
        {
            let arc = state.campaigns.read().await.get(&cid).unwrap().clone();
            let mut camp = arc.write().await;
            let sc = camp.active_scene.as_mut().unwrap();
            sc.participants[0].position = Some((0.0, 20.0));
            sc.participants[0].actions_budget.movement_remaining_ft = 10;
            sc.participants[1].actions_budget.reaction_used = false;
        }
        let (st_part, Json(b_part)) = move_scene_participant(
            Path(cid.clone()),
            State(state.clone()),
            Json(SceneMoveRequest {
                actor_id: "hero_valeros".into(),
                x: 30.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(st_part, StatusCode::OK);
        assert_eq!(b_part["opportunity_attacks"].as_array().unwrap().len(), 0);

        // 4) LoS wall blocking reach-exit suppresses OA
        {
            let arc = state.campaigns.read().await.get(&cid).unwrap().clone();
            let mut camp = arc.write().await;
            let sc = camp.active_scene.as_mut().unwrap();
            sc.participants[0].position = Some((0.0, 20.0));
            sc.participants[0].actions_budget.movement_remaining_ft = 60;
            sc.participants[1].actions_budget.reaction_used = false;
            sc.obstacles.push(crate::narrative::living_scene::SceneObstacle {
                id: "los_wall".into(),
                name: "Pilar Sólido".into(),
                x: 18,
                y: 18,
                radius_ft: 5,
                obstacle_type: crate::narrative::living_scene::ObstacleType::Cover,
                blocks_movement: false,
                blocks_sight: true,
                cover: Some("total".into()),
                mechanical_effect: "Cobertura Total".into(),
                asset_id: None,
            });
        }
        let (st_wall, Json(b_wall)) = move_scene_participant(
            Path(cid.clone()),
            State(state),
            Json(SceneMoveRequest {
                actor_id: "hero_valeros".into(),
                x: 30.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(st_wall, StatusCode::OK);
        assert_eq!(b_wall["opportunity_attacks"].as_array().unwrap().len(), 0);

        crate::dice::clear_test_rolls();
        let _ = std::fs::remove_dir_all(format!("data/campaigns/{}", cid));
    }
}

