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
    hydrate_campaign_active_scene, is_group_multiplayer_manifest, validate_actor_turn_permission,
};
use crate::api::models::TurnActionRequest;
use crate::api::state::{get_turn_lock, ServerState};
use crate::llm::SceneCloser;
use crate::narrative::living_scene::SceneResolutionReason;

pub fn turn_router() -> Router<ServerState> {
    Router::new()
        // Rotas canônicas unificadas de ação de turno
        .route("/api/campaigns/{id}/turn", post(process_campaign_turn))
        .route("/api/campaigns/{id}/action/turn", post(process_campaign_turn))
        .route("/api/campaigns/{id}/reaction", post(process_campaign_reaction))
}

#[derive(serde::Deserialize, Debug)]
pub struct ReactionRequest {
    pub actor_id: String,
    pub reaction_type: String, // "shield" | "counterspell" | "uncanny_dodge"
    #[serde(default)]
    pub target_spell_level: Option<u8>,
    #[serde(default)]
    pub player_id: Option<String>,
    #[serde(default)]
    pub player_code: Option<String>,
    #[serde(default)]
    pub cast_slot_level: Option<u8>,
    #[serde(default)]
    pub incoming_damage: Option<i32>,
}

pub async fn process_campaign_reaction(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<ReactionRequest>,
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
                    "message": "O turno atual já está sendo processado. Aguarde a conclusão antes de reagir."
                })),
            );
        }
    };

    let mut camp = camp_arc.write().await;
    hydrate_campaign_active_scene(&mut camp);

    if let Err((status, err_json)) = validate_actor_turn_permission(
        camp.manifest.as_ref(),
        &req.actor_id,
        req.player_id.as_deref(),
        req.player_code.as_deref(),
    ) {
        return (status, Json(err_json));
    }

    let room_code = camp.room_code.clone();
    let entity_store = camp.get_entity_store().ok();

    let scene = match camp.active_scene.as_mut() {
        Some(s) => s,
        None => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": "Nenhuma cena ativa." })),
            )
        }
    };

    let Some(p_idx) = scene.participants.iter().position(|p| p.id == req.actor_id) else {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Participante não encontrado." })),
        );
    };

    if scene.participants[p_idx].is_dead || scene.participants[p_idx].current_hp <= 0 {
        return (
            StatusCode::CONFLICT,
            Json(json!({
                "status": "error",
                "code": "ACTOR_DOWNED",
                "message": format!("{} está caído (0 PV) e não pode usar reações.", scene.participants[p_idx].name)
            })),
        );
    }

    if scene.participants[p_idx].actions_budget.reaction_used {
        return (
            StatusCode::CONFLICT,
            Json(json!({
                "status": "error",
                "code": "REACTION_ALREADY_USED",
                "message": "Sua Reação desta rodada já foi utilizada."
            })),
        );
    }

    for cond in [
        "Surprised",
        "Paralyzed",
        "Stunned",
        "Unconscious",
        "Incapacitated",
        "Petrified",
    ] {
        if scene.participants[p_idx].has_condition(cond) {
            return (
                StatusCode::CONFLICT,
                Json(json!({
                    "status": "error",
                    "code": "REACTION_BLOCKED",
                    "message": format!("Você não pode usar reação sob '{}'.", cond)
                })),
            );
        }
    }

    let r_low = req.reaction_type.trim().to_lowercase();
    let actor_name = scene.participants[p_idx].name.clone();
    let is_raging = scene.participants[p_idx].has_condition("Raging");
    let is_wild_shaped = scene.participants[p_idx].get_wild_shape().is_some();

    let mut countered_opt: Option<bool> = None;
    let mut cast_slot_used: Option<u8> = None;
    let mut reduced_damage_opt: Option<i32> = None;

    let msg = match r_low.as_str() {
        "counterspell" => {
            if is_raging || is_wild_shaped {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "REACTION_BLOCKED",
                        "message": "Não é possível conjurar Contra-Magia em Fúria ou Forma Selvagem."
                    })),
                );
            }
            let cast_lvl = req.cast_slot_level.unwrap_or(3).max(3);
            if let Err(msg) = crate::rules::resolver::RulesResolver::consume_sheet_spell_slot(
                entity_store.as_ref(),
                Some(&req.actor_id),
                &actor_name,
                cast_lvl,
            ) {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({ "status": "error", "code": "NO_SPELL_SLOT", "message": msg })),
                );
            }
            let (caster_ent, _sheet_opt, class_low, lvl_u8) =
                crate::rules::resolver::RulesResolver::hydrate_entity(
                    &actor_name,
                    Some(&req.actor_id),
                    entity_store.as_ref(),
                    Some(scene),
                );
            let ability =
                crate::rules::resolver::spellcasting_ability_for_class(&class_low, &caster_ent);
            let ab_mod = caster_ent.attributes.get_modifier(ability) as i32;
            let joat = if (class_low == "bard" || class_low == "bardo") && lvl_u8 >= 2 {
                crate::rules::character::class::srd_proficiency_bonus(lvl_u8) / 2
            } else {
                0
            };
            let check_mod = ab_mod + joat;
            let target_lvl = req.target_spell_level.unwrap_or(3);
            let countered = if target_lvl <= cast_lvl {
                true
            } else {
                let roll = crate::dice::roll_die(20);
                (roll + check_mod) >= (10 + target_lvl as i32)
            };
            countered_opt = Some(countered);
            cast_slot_used = Some(cast_lvl);
            if countered {
                format!(
                    "⚡ [REAÇÃO] {} conjurou Contra-Magia ({}º círculo) e anulou a magia de {}º círculo!",
                    actor_name, cast_lvl, target_lvl
                )
            } else {
                format!(
                    "⚡ [REAÇÃO] {} tentou Contra-Magia ({}º círculo) contra {}º círculo (mod +{}), mas falhou no teste!",
                    actor_name, cast_lvl, target_lvl, check_mod
                )
            }
        }
        "shield" => {
            if is_raging || is_wild_shaped {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "REACTION_BLOCKED",
                        "message": "Não é possível conjurar Escudo Arcano em Fúria ou Forma Selvagem."
                    })),
                );
            }
            if let Err(msg) = crate::rules::resolver::RulesResolver::consume_sheet_spell_slot(
                entity_store.as_ref(),
                Some(&req.actor_id),
                &actor_name,
                1,
            ) {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({ "status": "error", "code": "NO_SPELL_SLOT", "message": msg })),
                );
            }
            cast_slot_used = Some(1);
            scene.participants[p_idx].add_condition("ShieldSpell");
            format!(
                "🔮 [REAÇÃO] {} conjurou Escudo Arcano (+5 CA até o próximo turno)!",
                actor_name
            )
        }
        "uncanny_dodge" | "uncanny dodge" | "esquiva_sobrenatural" => {
            let (ent, _sheet_opt, class_low, lvl_u8) =
                crate::rules::resolver::RulesResolver::hydrate_entity(
                    &actor_name,
                    Some(&req.actor_id),
                    entity_store.as_ref(),
                    Some(scene),
                );
            let rogue_lvl = ent.class_level("Rogue").max(if class_low == "rogue" || class_low == "ladino" {
                lvl_u8
            } else {
                0
            });
            if rogue_lvl < 5 {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "REACTION_BLOCKED",
                        "message": "Esquiva Sobrenatural (Uncanny Dodge) exige Ladino nível 5 ou superior."
                    })),
                );
            }
            if let Some(inc) = req.incoming_damage {
                let red = inc.max(0) / 2;
                reduced_damage_opt = Some(red);
                format!(
                    "🗡️ [REAÇÃO] {} usou Esquiva Sobrenatural e reduziu o dano recebido de {} para {}!",
                    actor_name, inc.max(0), red
                )
            } else {
                scene.participants[p_idx].add_condition("UncannyDodgeReady");
                format!(
                    "🗡️ [REAÇÃO] {} preparou Esquiva Sobrenatural (reduzirá pela metade o próximo ataque)!",
                    actor_name
                )
            }
        }
        _ => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "code": "INVALID_REACTION_TYPE",
                    "message": format!("Tipo de reação inválido: '{}'. Use 'shield', 'counterspell' ou 'uncanny_dodge'.", req.reaction_type)
                })),
            );
        }
    };

    scene.participants[p_idx].actions_budget.reaction_used = true;

    let scene_clone = scene.clone();
    let _ = camp.save_active_scene();
    let _ = camp.save_to_file(format!("data/campaigns/{}/state.json", campaign_id));
    drop(camp);

    let event_payload = json!({
        "type": "SCENE_UPDATED",
        "active_scene": scene_clone,
        "reaction_message": msg,
        "countered": countered_opt,
        "cast_slot_level": cast_slot_used,
        "reduced_damage": reduced_damage_opt,
    });
    crate::api::state::broadcast_room_event(&state, &room_code, &event_payload).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "message": msg,
            "countered": countered_opt,
            "cast_slot_level": cast_slot_used,
            "reduced_damage": reduced_damage_opt,
            "active_scene": scene_clone
        })),
    )
}

pub async fn process_campaign_turn(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<TurnActionRequest>,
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

    // 1. Validação de Concorrência: Trava de Turno por Campanha/Sala
    let turn_lock = get_turn_lock(&state, &campaign_id).await;
    let _turn_guard = match turn_lock.try_lock() {
        Ok(guard) => guard,
        Err(_) => {
            return (
                StatusCode::CONFLICT,
                Json(json!({
                    "status": "error",
                    "code": "TURN_IN_PROGRESS",
                    "message": "O turno atual já está sendo processado pela IA. Por favor, aguarde a conclusão."
                })),
            );
        }
    };

    let player_input = req
        .player_text
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .or_else(|| req.action_id.as_deref().map(str::trim).filter(|s| !s.is_empty()))
        .unwrap_or("Ação de turno")
        .to_string();

    // 2. Snapshot curto sob Write Lock -> valida status, cena ativa, permissão e orçamento; depois solta o lock antes de chamar LLMs
    let (
        room_code,
        actor_id,
        character_name,
        _class_name,
        mut active_scene,
        mut camp_snapshot,
        entity_store,
        is_bonus_spell,
        is_leveled_action_spell,
        in_combat_active,
        round_before,
    ) = {
        let mut camp = camp_arc.write().await;
        hydrate_campaign_active_scene(&mut camp);
        let room_code = camp.room_code.clone();

        if let Some(ref m) = camp.manifest {
            if m.status != "active" {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "CAMPAIGN_NOT_ACTIVE",
                        "message": format!("A campanha não está em andamento (status atual: '{}').", m.status)
                    })),
                );
            }
        }

        if camp.active_scene.is_none() {
            return (
                StatusCode::CONFLICT,
                Json(json!({
                    "status": "error",
                    "code": "NO_ACTIVE_SCENE_AWAITING_TRANSITION",
                    "message": "A cena atual já foi concluída e aguarda transição para o próximo ato."
                })),
            );
        }

        let req_actor_raw = req.actor_id.as_deref().map(str::trim).filter(|s| !s.is_empty());

        let resolved_hero = camp.manifest.as_ref().and_then(|m| {
            req.player_id
                .as_deref()
                .and_then(|pid| m.lobby_heroes.iter().find(|h| h.owner_player_id == pid))
                .or_else(|| m.lobby_heroes.first())
        });

        let scene_player_match = camp.active_scene.as_ref().and_then(|sc| {
            req_actor_raw
                .and_then(|aid| sc.participants.iter().find(|p| p.id == aid && p.is_player))
                .or_else(|| sc.participants.iter().find(|p| p.is_player && !p.is_dead))
                .or_else(|| sc.participants.iter().find(|p| p.is_player))
        });

        let actor_id = req_actor_raw
            .filter(|aid| {
                camp.active_scene
                    .as_ref()
                    .map(|sc| sc.participants.iter().any(|p| p.id == *aid && p.is_player))
                    .unwrap_or(true)
            })
            .map(str::to_string)
            .or_else(|| scene_player_match.map(|p| p.id.clone()))
            .or_else(|| resolved_hero.map(|h| h.hero_id.clone()))
            .unwrap_or_else(|| "player_1".to_string());

        let character_name = {
            let trimmed = req.character_name.trim();
            if !trimmed.is_empty() {
                trimmed.to_string()
            } else if let Some(sp) = camp
                .active_scene
                .as_ref()
                .and_then(|sc| sc.participants.iter().find(|p| p.id == actor_id))
                .or(scene_player_match)
            {
                sp.name.clone()
            } else if let Some(hero) = resolved_hero {
                hero.name.clone()
            } else {
                "Aventureiro".to_string()
            }
        };

        let class_name = {
            let trimmed = req.class_name.trim();
            if !trimmed.is_empty() {
                trimmed.to_string()
            } else if let Some(hero) = resolved_hero {
                hero.class_name.clone()
            } else if let Some(role) = scene_player_match.and_then(|p| p.token_role.as_deref()) {
                role.to_string()
            } else {
                "Fighter".to_string()
            }
        };

        if let Err((status, err_json)) = validate_actor_turn_permission(
            camp.manifest.as_ref(),
            &actor_id,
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

        let mut scene_clone = camp.active_scene.clone().unwrap();
        let in_combat_active = scene_clone.in_combat && scene_clone.has_live_hostiles();

        let entity_store = match camp.get_entity_store() {
            Ok(store) => store,
            Err(e) => {
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({
                        "status": "error",
                        "code": "ENTITY_STORE_ERROR",
                        "message": format!("Erro ao obter entity store da campanha: {}", e)
                    })),
                );
            }
        };

        let wants_bonus = crate::llm::EnvironmentAgent::is_bonus_action_intent(
            req.action_id.as_deref(),
            &player_input,
            &scene_clone,
        );

        let contains_word = |haystack: &str, word: &str| -> bool {
            haystack
                .split(|c: char| !c.is_alphanumeric())
                .any(|tok| tok.eq_ignore_ascii_case(word))
        };
        let act_low = req.action_id.as_deref().unwrap_or("").to_lowercase();
        let inp_low = player_input.to_lowercase();
        let explicit_attack = crate::llm::EnvironmentAgent::has_explicit_attack_intent(
            req.action_id.as_deref(),
            &player_input,
        );
        let is_reaction_intent = act_low.contains("shield_spell")
            || act_low == "shield"
            || (!explicit_attack && inp_low.contains("escudo arcano"));
        let is_bonus_spell = act_low.contains("healing_word")
            || inp_low.contains("palavra curativa")
            || act_low.contains("misty_step")
            || inp_low.contains("passo nebuloso")
            || act_low == "hex"
            || contains_word(&act_low, "hex")
            || contains_word(&inp_low, "hex")
            || act_low.contains("hunter_mark")
            || inp_low.contains("marca do caçador")
            || inp_low.contains("marca do cacador")
            || act_low.contains("shield_of_faith")
            || inp_low.contains("escudo da fé")
            || inp_low.contains("escudo da fe")
            || inp_low.contains("shield of faith")
            || act_low.contains("shillelagh")
            || inp_low.contains("shillelagh")
            || act_low.contains("sanctuary")
            || inp_low.contains("santuário")
            || inp_low.contains("santuario");
        let is_leveled_action_spell = !wants_bonus
            && !is_reaction_intent
            && (act_low.contains("cure_wounds")
                || act_low.contains("magic_missile")
                || act_low.contains("chromatic")
                || act_low.contains("burning_hands")
                || act_low.contains("thunderwave")
                || act_low.contains("scorching_ray")
                || act_low.contains("fireball")
                || act_low.contains("guiding_bolt")
                || act_low.contains("inflict_wounds")
                || act_low.contains("hold_person")
                || act_low.contains("shatter")
                || act_low.contains("sleep")
                || act_low.contains("bless")
                || act_low.contains("bane")
                || act_low.contains("mage_armor")
                || inp_low.contains("curar ferimentos")
                || inp_low.contains("mísseis mágicos")
                || inp_low.contains("misseis magicos")
                || inp_low.contains("bola de fogo")
                || inp_low.contains("mãos flamejantes")
                || inp_low.contains("maos flamejantes")
                || inp_low.contains("onda trovejante")
                || inp_low.contains("raio ardente")
                || inp_low.contains("esfera cromática")
                || inp_low.contains("esfera cromatica")
                || inp_low.contains("imobilizar pessoa")
                || inp_low.contains("despedaçar")
                || inp_low.contains("sono")
                || inp_low.contains("bênção")
                || inp_low.contains("bencao")
                || (!explicit_attack && contains_word(&inp_low, "bless"))
                || inp_low.contains("perdição")
                || inp_low.contains("perdicao")
                || inp_low.contains("armadura arcana"));
        let wants_rage =
            act_low.contains("rage") || inp_low.contains("fúria") || inp_low.contains("furia");

        if in_combat_active && is_multiplayer {
            if let Some(current) = scene_clone.current_participant() {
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

        if wants_rage {
            let (rage_ent, rage_sheet_opt, rage_class_low, _rage_lvl) =
                crate::rules::resolver::RulesResolver::hydrate_entity(
                    &character_name,
                    Some(&actor_id),
                    Some(&entity_store),
                    Some(&scene_clone),
                );
            let is_barb = rage_class_low == "barbarian"
                || rage_class_low == "barbaro"
                || rage_class_low == "bárbaro"
                || rage_ent.class_level("Barbarian") > 0;
            if !is_barb {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "RAGE_REQUIRES_BARBARIAN",
                        "message": "Apenas Bárbaros podem entrar em Fúria (Rage)."
                    })),
                );
            }
            if rage_ent.is_wearing_heavy_armor() {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "RAGE_BLOCKED_BY_HEAVY_ARMOR",
                        "message": "Não é possível entrar em Fúria vestindo armadura pesada."
                    })),
                );
            }
            if let Some(ref sh) = rage_sheet_opt {
                if let Some(ref dnd) = sh.dnd_stats {
                    if let Some(&uses) = dnd.class_resources.get("rage") {
                        if uses <= 0 {
                            return (
                                StatusCode::CONFLICT,
                                Json(json!({
                                    "status": "error",
                                    "code": "NO_RAGE_USES",
                                    "message": "Sem usos restantes de Fúria até o próximo descanso longo."
                                })),
                            );
                        }
                    }
                }
            }
        }

        if let Some(actor_p) = scene_clone
            .participants
            .iter_mut()
            .find(|p| p.id == actor_id || p.name.eq_ignore_ascii_case(&character_name))
        {
            if actor_p.token_role.is_none() && !class_name.trim().is_empty() {
                actor_p.token_role = Some(class_name.clone());
            }
            if actor_p.is_dead || actor_p.current_hp <= 0 {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "ACTOR_DOWNED",
                        "message": format!("{} está caído (0 PV) e não pode agir neste turno.", actor_p.name)
                    })),
                );
            }
            for cond in ["Paralyzed", "Stunned", "Unconscious", "Incapacitated", "Petrified"] {
                if actor_p.has_condition(cond) {
                    return (
                        StatusCode::CONFLICT,
                        Json(json!({
                            "status": "error",
                            "code": "INCAPACITATED_OR_SURPRISED",
                            "message": format!("Você está sob '{}' e não pode agir neste turno.", cond)
                        })),
                    );
                }
            }
            if in_combat_active && actor_p.has_condition("Surprised") {
                return (
                    StatusCode::CONFLICT,
                    Json(json!({
                        "status": "error",
                        "code": "INCAPACITATED_OR_SURPRISED",
                        "message": "Você está sob 'Surprised' e não pode agir neste turno. Clique em Passar Turno."
                    })),
                );
            }
            if in_combat_active {
                if wants_rage && actor_p.has_condition("Raging") {
                    return (
                        StatusCode::CONFLICT,
                        Json(json!({
                            "status": "error",
                            "code": "ALREADY_RAGING",
                            "message": "Você já está em Fúria Bárbara neste combate."
                        })),
                    );
                }
                if is_leveled_action_spell && actor_p.has_condition("BonusSpellCast") {
                    return (
                        StatusCode::CONFLICT,
                        Json(json!({
                            "status": "error",
                            "code": "BONUS_SPELL_RESTRICTION",
                            "message": "Regra SRD 5e: Após conjurar uma magia de Ação Bônus neste turno, você só pode conjurar um Truque com sua Ação Principal."
                        })),
                    );
                }
                if is_bonus_spell && actor_p.has_condition("ActionLeveledSpellCast") {
                    return (
                        StatusCode::CONFLICT,
                        Json(json!({
                            "status": "error",
                            "code": "BONUS_SPELL_RESTRICTION",
                            "message": "Regra SRD 5e: Após conjurar uma magia de nível 1+ como Ação Principal, você não pode conjurar outra magia de nível 1+ como Ação Bônus neste turno."
                        })),
                    );
                }
                if is_reaction_intent {
                    if actor_p.actions_budget.reaction_used {
                        return (
                            StatusCode::CONFLICT,
                            Json(json!({
                                "status": "error",
                                "code": "REACTION_ALREADY_USED",
                                "message": "Sua Reação desta rodada já foi utilizada."
                            })),
                        );
                    }
                } else if wants_bonus {
                    if actor_p.actions_budget.bonus_action_used {
                        return (
                            StatusCode::CONFLICT,
                            Json(json!({
                                "status": "error",
                                "code": "BONUS_ACTION_ALREADY_USED",
                                "message": "Sua Ação Bônus deste turno já foi utilizada. Use sua Ação Principal ou passe o turno."
                            })),
                        );
                    }
                } else if actor_p.actions_budget.action_used {
                    return (
                        StatusCode::CONFLICT,
                        Json(json!({
                            "status": "error",
                            "code": "ACTION_ALREADY_USED",
                            "message": "Sua Ação Principal deste turno já foi utilizada. Clique em Passar Turno para continuar."
                        })),
                    );
                }
            }
        }

        let round_before = scene_clone.round_number;
        let camp_snapshot = camp.clone();
        (
            room_code,
            actor_id,
            character_name,
            class_name,
            scene_clone,
            camp_snapshot,
            entity_store,
            is_bonus_spell,
            is_leveled_action_spell,
            in_combat_active,
            round_before,
        )
    };

    // 3. Execução assíncrona da IA / motor de regras fora do RwLock da campanha
    let turn_output = match state
        .environment_agent
        .process_turn_with_locale(
            &mut active_scene,
            &actor_id,
            &character_name,
            &req.via_type,
            &player_input,
            req.action_id.as_deref(),
            &mut camp_snapshot,
            &entity_store,
            req.locale.as_deref(),
        )
        .await
    {
        Ok(out) => out,
        Err(e) => {
            eprintln!("[TURN] Erro no processamento de turno: {}", e);
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "status": "error", "message": e.to_string() })),
            );
        }
    };

    let turn_failed = turn_output
        .rules_result
        .as_ref()
        .and_then(|r| r["status"].as_str())
        .map(|s| {
            s == "error"
                || s == "out_of_range"
                || s == "interrupted"
                || s == "blocked_by_cover"
        })
        .unwrap_or(false);

    if !turn_failed {
        if let Some(ref act_id) = req.action_id {
            if !active_scene.consumed_scenario_options.contains(act_id) {
                active_scene.consumed_scenario_options.push(act_id.clone());
            }
        }
        if in_combat_active && active_scene.in_combat && active_scene.has_live_hostiles() {
            let same_round = active_scene.round_number == round_before;
            let turn_still_on_actor = active_scene
                .current_participant()
                .map(|p| p.id == actor_id)
                .unwrap_or(false);
            if same_round && turn_still_on_actor {
                if let Some(actor_p) = active_scene
                    .participants
                    .iter_mut()
                    .find(|p| p.id == actor_id || p.name.eq_ignore_ascii_case(&character_name))
                {
                    let turn_not_reset = actor_p.actions_budget.action_used
                        || actor_p.actions_budget.bonus_action_used;
                    if turn_not_reset {
                        if is_bonus_spell {
                            actor_p.add_condition("BonusSpellCast");
                        } else if is_leveled_action_spell {
                            actor_p.add_condition("ActionLeveledSpellCast");
                        }
                    }
                }
            }
        }
    }

    // Revelação orgânica de loot oculto na exploração
    let player_text_lower = player_input.to_lowercase();
    let is_searching = player_text_lower.contains("investig")
        || player_text_lower.contains("procur")
        || player_text_lower.contains("examin")
        || player_text_lower.contains("vasculh")
        || player_text_lower.contains("saque")
        || player_text_lower.contains("baú")
        || player_text_lower.contains("bau")
        || player_text_lower.contains("corpo")
        || player_text_lower.contains("fenda")
        || player_text_lower.contains("abrir")
        || req
            .action_id
            .as_deref()
            .map(|s| s.contains("investig") || s.contains("procur"))
            .unwrap_or(false);

    let is_check_success = turn_output
        .rules_result
        .as_ref()
        .and_then(|r| r.get("is_success"))
        .and_then(|b| b.as_bool())
        .unwrap_or(true);

    let mut final_reaction = turn_output.narrative_reaction.clone();
    if is_searching && is_check_success {
        if let Some(hidden_item) = active_scene
            .scene_loot
            .iter_mut()
            .find(|item| item.is_hidden && !item.is_claimed)
        {
            hidden_item.is_hidden = false;
            let note = format!(
                "\n\n✨ [DESCOBERTA / ITEM ENCONTRADO]: Durante a investigação atenta do local, você descobriu: **{}**! ({})\n*(O item agora está visível nas descobertas da cena e pode ser coletado pelo grupo).* ",
                hidden_item.name, hidden_item.description
            );
            final_reaction.push_str(&note);
            println!(
                ">>> [CENA VIVA] Item oculto revelado por investigação: {}",
                hidden_item.name
            );
        }
    }

    // Atualiza opções situacionais fora de combate para a nova rodada
    let active_options_count = active_scene
        .scenario_options
        .iter()
        .filter(|o| {
            let id = o["id"].as_str().unwrap_or("");
            !active_scene.consumed_scenario_options.contains(&id.to_string())
        })
        .count();

    let act_boss = camp_snapshot
        .manifest
        .as_ref()
        .and_then(|m| m.hidden_skeleton.current_act())
        .and_then(|a| a.boss_name.as_deref())
        .unwrap_or("o Chefe da Região");

    let wants_advance = (!active_scene.in_combat || !active_scene.has_live_hostiles())
        && (req
            .action_id
            .as_deref()
            .map(|id| id == "advance_scene" || id == "conclude_scene")
            .unwrap_or(false)
            || player_text_lower.contains("avançar para o próximo ato")
            || player_text_lower.contains("concluir cena"));

    if active_options_count < 2 {
        let round_num = active_scene.turn_history.len() + 1;
        active_scene.scenario_options.push(json!({
            "id": format!("scen_opt_boss_confront_{}", round_num),
            "title": format!("Confrontar as Patrulhas e Buscar {}", act_boss),
            "description": format!("Seguir os rastros de destruição e energia deixados para trás, marchando diretamente em direção a {}.", act_boss),
            "actionCost": "action",
            "skillCheckSuggested": { "skill": "Athletics", "dcEstimate": 13 },
            "tacticalBenefit": "Inicia o confronto decisivo com iniciativa vantajosa."
        }));
        active_scene.scenario_options.push(json!({
            "id": format!("scen_opt_unlock_sector_{}", round_num),
            "title": "Forçar passagem mecânica para o próximo setor",
            "description": "Alavancar as engrenagens emperradas e romper o bloqueio para transpor o setor.",
            "actionCost": "action",
            "skillCheckSuggested": { "skill": "Athletics", "dcEstimate": 12 },
            "tacticalBenefit": "Destrava o avanço definitivo e escapa das patrulhas menores."
        }));
        active_scene.scenario_options.push(json!({
            "id": format!("scen_opt_fortify_{}", round_num),
            "title": "Organizar emboscada e atrair os guardas",
            "description": "Criar uma distração com reflexos e som para encurralar as patrulhas.",
            "actionCost": "bonus_action",
            "skillCheckSuggested": { "skill": "Stealth", "dcEstimate": 12 },
            "tacticalBenefit": "Surpreende o inimigo na primeira rodada de combate."
        }));
    }

    // Checa se a cena foi concluída ou solicitou avanço decisivo (respeitando a Trava de Batalha)
    let mut scene_closure_result = None;
    let mut scene_resolution_final = turn_output.scene_resolution.clone();
    if wants_advance && scene_resolution_final.is_none() {
        println!(">>> [CENA VIVA] Jogador acionou avanço após combate concluído. Concluindo cena...");
        scene_resolution_final = Some(SceneResolutionReason::ObjectivesCompleted);
    }

    if let Some(reason) = scene_resolution_final {
        println!(
            ">>> [CENA VIVA] Condição de término detectada: {:?}. Acionando SceneCloser...",
            reason
        );
        match SceneCloser::close_and_consolidate(
            &mut active_scene,
            reason,
            &mut camp_snapshot,
            &state.orchestrator,
            &state.skeleton_agent,
        )
        .await
        {
            Ok(res) => {
                scene_closure_result = Some(res);
            }
            Err(e) => {
                eprintln!("[SCENE_CLOSER] Erro no fechamento da cena: {}", e);
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({
                        "status": "error",
                        "code": "SCENE_CLOSURE_FAILED",
                        "message": format!("Falha ao consolidar encerramento da cena: {}", e)
                    })),
                );
            }
        }
    }

    // 4. Commit atômico sob Write Lock curto e persistência
    let final_active_scene = {
        let mut camp = camp_arc.write().await;
        if scene_closure_result.is_some() {
            camp.manifest = camp_snapshot.manifest;
            camp.active_scene = None;
            let _ = camp.save_manifest();
            let _ = camp.save_active_scene();
            None
        } else {
            camp.active_scene = Some(active_scene.clone());
            let _ = camp.save_active_scene();
            let _ = camp.append_combat_log(&json!({
                "timestamp": chrono::Utc::now().to_rfc3339(),
                "round": active_scene.round_number,
                "in_combat": active_scene.in_combat && active_scene.has_live_hostiles(),
                "actor_id": actor_id,
                "actor_name": character_name,
                "player_input": player_input,
                "rules_result": turn_output.rules_result,
                "reaction": final_reaction,
            }));
            camp.active_scene.clone()
        }
    };

    let updated_players = entity_store.list_player_entities().unwrap_or_default();

    // Broadcast da atualização para todos os jogadores na sala
    let turn_event_payload = json!({
        "type": "TURN_PROCESSED",
        "actor_id": actor_id,
        "actor_name": character_name,
        "via_type": req.via_type,
        "narrative_reaction": final_reaction,
        "rules_result": turn_output.rules_result,
        "active_scene": final_active_scene,
        "player_entities": updated_players,
        "scene_closed": scene_closure_result,
    });
    crate::api::state::broadcast_room_event(&state, &room_code, &turn_event_payload).await;
    if let Some(ref closure) = scene_closure_result {
        let resolved_payload = json!({
            "type": "SCENE_RESOLVED",
            "resolution": closure,
            "active_scene": null,
            "player_entities": updated_players,
        });
        crate::api::state::broadcast_room_event(&state, &room_code, &resolved_payload).await;
    }

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "narrative_reaction": final_reaction,
            "rules_result": turn_output.rules_result,
            "active_scene": final_active_scene,
            "player_entities": updated_players,
            "scene_closed": scene_closure_result,
        })),
    )
}

#[cfg(test)]
mod tests {
    use crate::api::models::{SendChatMessageRequest, TurnActionRequest};
    use crate::llm::EnvironmentAgent;
    use crate::narrative::living_scene::{ActionsBudget, LivingScene, TurnParticipant};

    #[test]
    fn test_partial_turn_action_request_deserializes_without_422() {
        let raw = r#"{"via_type":"via1","player_text":"Ataque ao atirador encapuzado"}"#;
        let parsed: TurnActionRequest =
            serde_json::from_str(raw).expect("Partial turn payload must deserialize cleanly");
        assert_eq!(parsed.via_type, "via1");
        assert_eq!(parsed.character_name, "");
        assert_eq!(parsed.class_name, "");
        assert_eq!(
            parsed.player_text.as_deref(),
            Some("Ataque ao atirador encapuzado")
        );
    }

    #[test]
    fn test_legacy_send_chat_message_request_deserializes_without_422() {
        let raw = r#"{"sender":"Clausemberg","message":"Vamos flanquear!"}"#;
        let parsed: SendChatMessageRequest =
            serde_json::from_str(raw).expect("Legacy chat payload must deserialize cleanly");
        assert_eq!(parsed.sender_name, "Clausemberg");
        assert_eq!(parsed.text, "Vamos flanquear!");
        assert!(!parsed.is_action);
    }

    #[test]
    fn test_attack_with_furia_wording_does_not_misfire_as_bonus_rage() {
        let scene = LivingScene::new(
            "camp_1",
            "Arena",
            "Salão",
            1,
            vec![],
            vec![TurnParticipant {
                id: "hero_1".to_string(),
                name: "Clausemberg".to_string(),
                is_player: true,
                is_hostile: false,
                initiative: 12,
                initiative_roll: 10,
                initiative_modifier: 2,
                current_hp: 14,
                max_hp: 14,
                armor_class: 14,
                is_dead: false,
                actions_budget: ActionsBudget::default(),
                position: Some((10.0, 10.0)),
                token_role: Some("barbarian".to_string()),
                token_image: None,
                sprite_coords: None,
                active_conditions: vec![],
            }],
        );

        assert!(!EnvironmentAgent::is_bonus_action_intent(
            None,
            "Ataco o atirador com toda minha fúria!",
            &scene
        ));
        assert!(EnvironmentAgent::has_explicit_attack_intent(
            None,
            "Ataco o atirador com toda minha fúria!"
        ));
        assert!(EnvironmentAgent::is_bonus_action_intent(
            Some("barbarian_rage_bonus"),
            "Entro em Fúria Bárbara como ação bônus!",
            &scene
        ));
    }
}

#[cfg(test)]
mod headless_api_tests {
    use std::collections::HashMap;
    use std::sync::Arc;
    use axum::extract::{Path, State};
    use axum::http::StatusCode;
    use axum::response::Json;
    use serde_json::json;
    use tokio::sync::RwLock;

    use crate::api::models::{SceneMoveRequest, TurnActionRequest};
    use crate::api::scene::move_scene_participant;
    use crate::api::turn::process_campaign_turn;
    use crate::api::ServerState;
    use crate::auth::UserStore;
    use crate::llm::{EnvironmentAgent, NarrativeOrchestrator, SkeletonAgent};
    use crate::narrative::living_scene::{ActionsBudget, LivingScene, TurnParticipant};
    use crate::rules::resolver::RulesResolver;
    use crate::state::CampaignState;

    fn test_state(user_dir: &str) -> ServerState {
        ServerState {
            rooms: Arc::new(RwLock::new(HashMap::new())),
            campaigns: Arc::new(RwLock::new(HashMap::new())),
            channels: Arc::new(RwLock::new(HashMap::new())),
            turn_locks: Arc::new(RwLock::new(HashMap::new())),
            skeleton_agent: Arc::new(SkeletonAgent::new(String::new())),
            environment_agent: Arc::new(EnvironmentAgent::new(String::new())),
            orchestrator: Arc::new(NarrativeOrchestrator::new(String::new(), String::new())),
            user_store: Arc::new(UserStore::new(user_dir)),
            db: None,
        }
    }

    fn build_test_campaign(camp_id: &str, player_pos: (f64, f64), enemy_pos: (f64, f64)) -> CampaignState {
        let mut camp = CampaignState::with_id_and_room(camp_id, "HDLS");
        camp.active_scene = Some(LivingScene::new(
            camp_id,
            "Arena Headless",
            "Combate Tático",
            1,
            vec![],
            vec![
                TurnParticipant {
                    id: "hero_1".to_string(),
                    name: "Althair".to_string(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 18,
                    initiative_roll: 16,
                    initiative_modifier: 2,
                    current_hp: 24,
                    max_hp: 24,
                    armor_class: 16,
                    is_dead: false,
                    actions_budget: ActionsBudget::with_speed(30),
                    position: Some(player_pos),
                    token_role: Some("Cleric".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
                TurnParticipant {
                    id: "goblin_1".to_string(),
                    name: "Goblin Batedor".to_string(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 10,
                    initiative_roll: 10,
                    initiative_modifier: 0,
                    current_hp: 15,
                    max_hp: 15,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::with_speed(30),
                    position: Some(enemy_pos),
                    token_role: Some("Inimigo".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
            ],
        ));
        if let Some(sc) = camp.active_scene.as_mut() {
            sc.in_combat = true;
        }
        camp
    }

    #[tokio::test]
    async fn test_46_62_63_headless_split_movement_disengage_and_dash() {
        let dir = std::env::temp_dir().join(format!("rpg_headless_{}", std::process::id()));
        let state = test_state(dir.to_string_lossy().as_ref());
        let camp = build_test_campaign("camp_hdls_move", (10.0, 20.0), (14.0, 20.0));
        {
            let mut map = state.campaigns.write().await;
            map.insert(camp.campaign_id.clone(), Arc::new(RwLock::new(camp)));
        }

        // #46 Dividir movimento: 15 ft de 30 ft restantes (e #63 Disengage bloqueando OA ao sair do alcance!)
        {
            let map = state.campaigns.read().await;
            let c_arc = map.get("camp_hdls_move").unwrap();
            let mut c = c_arc.write().await;
            c.active_scene.as_mut().unwrap().participants[0].add_condition("Disengaging");
        }

        let (status1, Json(body1)) = move_scene_participant(
            Path("camp_hdls_move".to_string()),
            State(state.clone()),
            Json(SceneMoveRequest {
                actor_id: "hero_1".to_string(),
                x: 25.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(status1, StatusCode::OK);
        assert_eq!(
            body1["active_scene"]["participants"][0]["actions_budget"]["movement_remaining_ft"]
                .as_u64(),
            Some(15)
        );
        // Com Disengaging, Goblin NÃO gastou reação para Ataque de Oportunidade
        assert_eq!(
            body1["active_scene"]["participants"][1]["actions_budget"]["reaction_used"].as_bool(),
            Some(false)
        );

        // #62 Disparada (Dash) dobra o deslocamento restante (+30 ft = 45 ft restantes)
        {
            let map = state.campaigns.read().await;
            let c_arc = map.get("camp_hdls_move").unwrap();
            let mut c = c_arc.write().await;
            let sc = c.active_scene.as_mut().unwrap();
            let bonus = sc.participants[0].actions_budget.base_speed_ft;
            sc.participants[0].actions_budget.movement_remaining_ft += bonus;
            sc.participants[0].actions_budget.action_used = true;
        }
        let (status2, Json(body2)) = move_scene_participant(
            Path("camp_hdls_move".to_string()),
            State(state.clone()),
            Json(SceneMoveRequest {
                actor_id: "hero_1".to_string(),
                x: 45.0,
                y: 20.0,
                player_id: None,
                player_code: None,
                trajectory: None,
            }),
        )
        .await;
        assert_eq!(status2, StatusCode::OK);
        assert_eq!(
            body2["active_scene"]["participants"][0]["actions_budget"]["movement_remaining_ft"]
                .as_u64(),
            Some(25) // 45 - 20 = 25 ft restantes após Dash!
        );
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_91_bonus_spell_restriction_and_65_help_advantage() {
        let dir = std::env::temp_dir().join(format!("rpg_headless_turn_{}", std::process::id()));
        let state = test_state(dir.to_string_lossy().as_ref());
        let mut camp = build_test_campaign("camp_hdls_turn", (10.0, 20.0), (14.0, 20.0));
        // Simula Ação Bônus (Palavra Curativa) recém-conjurada no turno
        {
            let sc = camp.active_scene.as_mut().unwrap();
            sc.participants[0].add_condition("BonusSpellCast");
            sc.participants[0].actions_budget.bonus_action_used = true;
            // #65 Ação Ajudar aplica "Helped" ao alvo e gera Vantagem (2d20 -> maior) no próximo ataque
            sc.participants[1].add_condition("Helped");
        }

        // Testa #65 Help via RulesResolver com rolagens determinísticas [3, 19] -> escolhe 19!
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[3, 19, 4]);
        let res_help = {
            let mut sc_clone = camp.active_scene.clone().unwrap();
            let r = RulesResolver::resolve_with_scene(
                &json!({
                    "action": "attack",
                    "actor": "Althair",
                    "actor_id": "hero_1",
                    "action_id": "cleric_mace_attack",
                    "target": "Goblin Batedor",
                    "is_spell": false
                }),
                &mut camp,
                Some(&mut sc_clone),
                None,
            );
            assert_eq!(r["d20_roll"].as_i64(), Some(19));
            assert!(!sc_clone.participants[1].has_condition("Helped"));
            r
        };
        crate::dice::clear_test_rolls();
        assert_eq!(res_help["is_hit"].as_bool(), Some(true));

        // Testa #91 via process_campaign_turn: magia de círculo após Ação Bônus retorna 409 BONUS_SPELL_RESTRICTION
        {
            let mut map = state.campaigns.write().await;
            map.insert(camp.campaign_id.clone(), Arc::new(RwLock::new(camp)));
        }
        let (status, Json(body)) = process_campaign_turn(
            Path("camp_hdls_turn".to_string()),
            State(state.clone()),
            Json(TurnActionRequest {
                via_type: "via1".to_string(),
                action_id: Some("cleric_cure_wounds".to_string()),
                player_text: Some("Conjuro Curar Ferimentos!".to_string()),
                character_name: "Althair".to_string(),
                class_name: "Cleric".to_string(),
                actor_id: Some("hero_1".to_string()),
                campaign_id: None,
                player_id: None,
                player_code: None,
                locale: None,
            }),
        )
        .await;
        assert_eq!(status, StatusCode::CONFLICT);
        assert_eq!(body["code"].as_str(), Some("BONUS_SPELL_RESTRICTION"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_m2_reaction_counterspell_uncanny_dodge_downed_and_reverse_bonus_spell() {
        use super::{process_campaign_reaction, ReactionRequest};
        use crate::api::state::ServerState;
        use crate::auth::UserStore;
        use crate::llm::{NarrativeOrchestrator, SkeletonAgent};
        use crate::narrative::entity_store::{EntityDndStats, EntityType, WorldEntitySheet};
        use crate::state::CampaignState;
        use std::collections::HashMap;
        use std::sync::Arc;
        use tokio::sync::RwLock;

        let dir = std::env::temp_dir().join(format!("test_rpg_m2_turn_{}", uuid::Uuid::new_v4()));
        let dir_str = dir.to_string_lossy().to_string();
        let camp_id = format!("camp_m2_turn_{}", uuid::Uuid::new_v4());
        let state = ServerState {
            rooms: Arc::new(RwLock::new(HashMap::new())),
            campaigns: Arc::new(RwLock::new(HashMap::new())),
            channels: Arc::new(RwLock::new(HashMap::new())),
            turn_locks: Arc::new(RwLock::new(HashMap::new())),
            skeleton_agent: Arc::new(SkeletonAgent::new(String::new())),
            environment_agent: Arc::new(EnvironmentAgent::new(String::new())),
            orchestrator: Arc::new(NarrativeOrchestrator::new(String::new(), String::new())),
            user_store: Arc::new(UserStore::new(&dir_str)),
            db: None,
        };

        let mut camp = CampaignState::with_id_and_room(&camp_id, "ROOMM2");
        camp.manifest = Some(crate::state::CampaignManifest {
            campaign_id: camp_id.clone(),
            room_code: "ROOMM2".to_string(),
            host_player_id: "wiz_1".to_string(),
            player_ids: vec!["wiz_1".into(), "rog_1".into(), "down_1".into()],
            player_slots: vec![],
            premise: "Teste".into(),
            literary_style: "Fantasia".into(),
            hidden_skeleton: crate::narrative::skeleton::NarrativeSkeleton::new("T", "F"),
            created_at: "2026-01-01".into(),
            status: "active".into(),
            custom_monsters: vec![],
            world_prologue: None,
            title: None,
            origin: None,
            style: None,
            mode: Some("solo".into()),
            world_briefing: None,
            lobby_heroes: vec![],
            epilogue: None,
            owner_user_id: None,
            member_user_ids: vec![],
            starting_level: 5,
        });

        let store = camp.get_entity_store().unwrap();
        let mut wiz = WorldEntitySheet::new("wiz_1", "Elminster", EntityType::Player, "Mago");
        let mut wd = EntityDndStats::default();
        wd.ability_scores.insert("INT".into(), 18);
        wd.spell_slots_total.insert(4, 1);
        wiz.dnd_stats = Some(wd);
        wiz.custom_flags.insert("class_name".into(), serde_json::json!("Wizard"));
        wiz.custom_flags.insert("level".into(), serde_json::json!(7));
        store.save_player_entity(&wiz).unwrap();

        let mut rog = WorldEntitySheet::new("rog_1", "Vex", EntityType::Player, "Ladina");
        rog.dnd_stats = Some(EntityDndStats::default());
        rog.custom_flags.insert("class_name".into(), serde_json::json!("Rogue"));
        rog.custom_flags.insert("level".into(), serde_json::json!(5));
        store.save_player_entity(&rog).unwrap();

        let mut p_wiz = TurnParticipant {
            id: "wiz_1".into(),
            name: "Elminster".into(),
            is_player: true,
            is_hostile: false,
            initiative: 18,
            initiative_roll: 16,
            initiative_modifier: 2,
            current_hp: 30,
            max_hp: 30,
            armor_class: 12,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((10.0, 10.0)),
            token_role: Some("Wizard".into()),
            token_image: None,
            sprite_coords: None,
            active_conditions: vec!["ActionLeveledSpellCast".into()],
        };
        let p_rog = TurnParticipant {
            id: "rog_1".into(),
            name: "Vex".into(),
            is_player: true,
            is_hostile: false,
            initiative: 16,
            ..p_wiz.clone()
        };
        let mut p_down = p_rog.clone();
        p_down.id = "down_1".into();
        p_down.name = "Caido".into();
        p_down.current_hp = 0;

        let mut p_orc = TurnParticipant {
            id: "orc_1".into(),
            name: "Orc".into(),
            is_player: false,
            is_hostile: true,
            initiative: 8,
            current_hp: 15,
            max_hp: 15,
            active_conditions: vec![],
            ..p_wiz.clone()
        };
        p_orc.is_player = false;
        p_wiz.active_conditions = vec!["ActionLeveledSpellCast".into()];
        let mut p_rog_clean = p_rog;
        p_rog_clean.active_conditions.clear();
        p_down.active_conditions.clear();

        let mut sc = LivingScene::new(
            &camp_id,
            "Torre",
            "Sala",
            1,
            vec![],
            vec![p_wiz, p_rog_clean, p_down, p_orc],
        );
        sc.in_combat = true;
        camp.active_scene = Some(sc);

        state
            .campaigns
            .write()
            .await
            .insert(camp_id.clone(), Arc::new(RwLock::new(camp)));

        // 1) Downed actor cannot react -> 409 ACTOR_DOWNED
        let (st_down, Json(b_down)) = process_campaign_reaction(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(ReactionRequest {
                actor_id: "down_1".into(),
                reaction_type: "shield".into(),
                target_spell_level: None,
                player_id: None,
                player_code: None,
                cast_slot_level: None,
                incoming_damage: None,
            }),
        )
        .await;
        assert_eq!(st_down, StatusCode::CONFLICT);
        assert_eq!(b_down["code"], "ACTOR_DOWNED");

        // 2) Unknown reaction -> 400 INVALID_REACTION_TYPE
        let (st_bad, Json(b_bad)) = process_campaign_reaction(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(ReactionRequest {
                actor_id: "rog_1".into(),
                reaction_type: "telepathy_blast".into(),
                target_spell_level: None,
                player_id: None,
                player_code: None,
                cast_slot_level: None,
                incoming_damage: None,
            }),
        )
        .await;
        assert_eq!(st_bad, StatusCode::BAD_REQUEST);
        assert_eq!(b_bad["code"], "INVALID_REACTION_TYPE");

        // 3) Rogue level 5 uses uncanny_dodge -> 200 OK, reduced_damage = 9
        let (st_ud, Json(b_ud)) = process_campaign_reaction(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(ReactionRequest {
                actor_id: "rog_1".into(),
                reaction_type: "uncanny_dodge".into(),
                target_spell_level: None,
                player_id: None,
                player_code: None,
                cast_slot_level: None,
                incoming_damage: Some(18),
            }),
        )
        .await;
        assert_eq!(st_ud, StatusCode::OK);
        assert_eq!(b_ud["reduced_damage"], 9);

        // 4) Wizard uses Counterspell with cast_slot_level 4 against 4th-level spell -> auto-counters & consumes 4th slot
        let (st_cs, Json(b_cs)) = process_campaign_reaction(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(ReactionRequest {
                actor_id: "wiz_1".into(),
                reaction_type: "counterspell".into(),
                target_spell_level: Some(4),
                player_id: None,
                player_code: None,
                cast_slot_level: Some(4),
                incoming_damage: None,
            }),
        )
        .await;
        assert_eq!(st_cs, StatusCode::OK);
        assert_eq!(b_cs["countered"], true);
        assert_eq!(b_cs["cast_slot_level"], 4);

        // 5) Reverse bonus spell rule: Wiz with ActionLeveledSpellCast cannot cast Healing Word bonus action
        let (st_rev, Json(b_rev)) = process_campaign_turn(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(TurnActionRequest {
                via_type: "via2".into(),
                action_id: Some("healing_word".into()),
                player_text: Some("Conjuro Palavra Curativa".into()),
                character_name: "Elminster".into(),
                class_name: "Wizard".into(),
                actor_id: Some("wiz_1".into()),
                campaign_id: None,
                player_id: None,
                player_code: None,
                locale: None,
            }),
        )
        .await;
        assert_eq!(st_rev, StatusCode::CONFLICT);
        assert_eq!(b_rev["code"], "BONUS_SPELL_RESTRICTION");

        let _ = std::fs::remove_dir_all(format!("data/campaigns/{}", camp_id));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn test_m2_r2_solo_round2_spell_hex_word_boundary_and_turn_reaction() {
        use super::{process_campaign_reaction, ReactionRequest};
        use crate::api::state::ServerState;
        use crate::auth::UserStore;
        use crate::llm::{NarrativeOrchestrator, SkeletonAgent};
        use crate::narrative::entity_store::{EntityDndStats, EntityType, WorldEntitySheet};
        use crate::state::CampaignState;
        use std::collections::HashMap;
        use std::sync::Arc;
        use tokio::sync::RwLock;

        let dir = std::env::temp_dir().join(format!("test_rpg_m2_r2_turn_{}", uuid::Uuid::new_v4()));
        let dir_str = dir.to_string_lossy().to_string();
        let camp_id = format!("camp_m2_r2_turn_{}", uuid::Uuid::new_v4());
        let state = ServerState {
            rooms: Arc::new(RwLock::new(HashMap::new())),
            campaigns: Arc::new(RwLock::new(HashMap::new())),
            channels: Arc::new(RwLock::new(HashMap::new())),
            turn_locks: Arc::new(RwLock::new(HashMap::new())),
            skeleton_agent: Arc::new(SkeletonAgent::new(String::new())),
            environment_agent: Arc::new(EnvironmentAgent::new(String::new())),
            orchestrator: Arc::new(NarrativeOrchestrator::new(String::new(), String::new())),
            user_store: Arc::new(UserStore::new(&dir_str)),
            db: None,
        };

        let mut camp = CampaignState::with_id_and_room(&camp_id, "ROOMR2");
        camp.manifest = Some(crate::state::CampaignManifest {
            campaign_id: camp_id.clone(),
            room_code: "ROOMR2".to_string(),
            host_player_id: "wiz_1".to_string(),
            player_ids: vec!["wiz_1".into(), "rog_1".into()],
            player_slots: vec![],
            premise: "Torre".into(),
            literary_style: "Fantasia".into(),
            hidden_skeleton: crate::narrative::skeleton::NarrativeSkeleton::new("T", "F"),
            created_at: "2026-01-01".into(),
            status: "active".into(),
            custom_monsters: vec![],
            world_prologue: None,
            title: None,
            origin: None,
            style: None,
            mode: Some("solo".into()),
            world_briefing: None,
            lobby_heroes: vec![],
            epilogue: None,
            owner_user_id: None,
            member_user_ids: vec![],
            starting_level: 5,
        });

        let store = camp.get_entity_store().unwrap();
        let mut wiz = WorldEntitySheet::new("wiz_1", "Elminster", EntityType::Player, "Mago");
        let mut wd = EntityDndStats::default();
        wd.max_hp = 50;
        wd.current_hp = 50;
        wd.ability_scores.insert("INT".into(), 18);
        wd.spell_slots_total.insert(1, 4);
        wd.spell_slots_total.insert(2, 2);
        wiz.dnd_stats = Some(wd);
        wiz.custom_flags.insert("class_name".into(), serde_json::json!("Wizard"));
        wiz.custom_flags.insert("level".into(), serde_json::json!(5));
        store.save_player_entity(&wiz).unwrap();

        let mut rog = WorldEntitySheet::new("rog_1", "Vex", EntityType::Player, "Ladina");
        rog.dnd_stats = Some(EntityDndStats {
            max_hp: 40,
            current_hp: 40,
            ..Default::default()
        });
        rog.custom_flags.insert("class_name".into(), serde_json::json!("Rogue"));
        rog.custom_flags.insert("level".into(), serde_json::json!(5));
        store.save_player_entity(&rog).unwrap();

        let p_wiz = TurnParticipant {
            id: "wiz_1".into(),
            name: "Elminster".into(),
            is_player: true,
            is_hostile: false,
            initiative: 20,
            initiative_roll: 18,
            initiative_modifier: 2,
            current_hp: 50,
            max_hp: 50,
            armor_class: 18,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((10.0, 10.0)),
            token_role: Some("Wizard".into()),
            token_image: None,
            sprite_coords: None,
            active_conditions: vec![],
        };
        let p_orc = TurnParticipant {
            id: "orc_1".into(),
            name: "Orc Chefe".into(),
            is_player: false,
            is_hostile: true,
            initiative: 8,
            initiative_roll: 8,
            initiative_modifier: 0,
            current_hp: 100,
            max_hp: 100,
            armor_class: 13,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((30.0, 10.0)),
            token_role: Some("Inimigo".into()),
            token_image: None,
            sprite_coords: None,
            active_conditions: vec![],
        };

        let mut sc = LivingScene::new(
            &camp_id,
            "Torre",
            "Sala",
            1,
            vec![],
            vec![p_wiz.clone(), p_orc.clone()],
        );
        sc.in_combat = true;
        camp.active_scene = Some(sc);

        state
            .campaigns
            .write()
            .await
            .insert(camp_id.clone(), Arc::new(RwLock::new(camp)));

        // 1) Solo Round 1 magic_missile wraps via NPC turn into Round 2 WITHOUT leaking ActionLeveledSpellCast
        let (st_mm, Json(b_mm)) = process_campaign_turn(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(TurnActionRequest {
                via_type: "via1".into(),
                action_id: Some("magic_missile".into()),
                player_text: Some("Conjuro Mísseis Mágicos no Orc".into()),
                character_name: "Elminster".into(),
                class_name: "Wizard".into(),
                actor_id: Some("wiz_1".into()),
                campaign_id: None,
                player_id: None,
                player_code: None,
                locale: None,
            }),
        )
        .await;
        assert_eq!(st_mm, StatusCode::OK);
        assert_eq!(b_mm["active_scene"]["round_number"], 2);
        let has_action_leveled = b_mm["active_scene"]["participants"][0]
            .get("active_conditions")
            .and_then(|v| v.as_array())
            .map(|arr| arr.iter().any(|c| c == "ActionLeveledSpellCast"))
            .unwrap_or(false);
        assert!(!has_action_leveled);

        // Round 2 misty_step succeeds (NOT 409 BONUS_SPELL_RESTRICTION)
        let (st_ms, Json(b_ms)) = process_campaign_turn(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(TurnActionRequest {
                via_type: "via2".into(),
                action_id: Some("misty_step".into()),
                player_text: Some("Conjuro Passo Nebuloso".into()),
                character_name: "Elminster".into(),
                class_name: "Wizard".into(),
                actor_id: Some("wiz_1".into()),
                campaign_id: None,
                player_id: None,
                player_code: None,
                locale: None,
            }),
        )
        .await;
        assert_eq!(st_ms, StatusCode::OK);
        assert_eq!(b_ms["active_scene"]["participants"][0]["actions_budget"]["bonus_action_used"], true);

        // 2) "hexagonal" must NOT match "hex" when ActionLeveledSpellCast is active
        {
            let arc = state.campaigns.read().await.get(&camp_id).unwrap().clone();
            let mut camp_w = arc.write().await;
            let sc_w = camp_w.active_scene.as_mut().unwrap();
            sc_w.participants[0].actions_budget.reset_turn();
            sc_w.participants[0].add_condition("ActionLeveledSpellCast");
        }
        let (st_hex_fp, Json(_)) = process_campaign_turn(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(TurnActionRequest {
                via_type: "via1".into(),
                action_id: None,
                player_text: Some("Examino o padrão hexagonal na parede".into()),
                character_name: "Elminster".into(),
                class_name: "Wizard".into(),
                actor_id: Some("wiz_1".into()),
                campaign_id: None,
                player_id: None,
                player_code: None,
                locale: None,
            }),
        )
        .await;
        assert_eq!(st_hex_fp, StatusCode::OK);

        // 3) Shield via /turn succeeds even when action_used == true, sets reaction_used & ShieldSpell; 2nd call -> 409 REACTION_ALREADY_USED
        {
            let arc = state.campaigns.read().await.get(&camp_id).unwrap().clone();
            let mut camp_w = arc.write().await;
            let sc_w = camp_w.active_scene.as_mut().unwrap();
            sc_w.participants[0].actions_budget.reset_turn();
            sc_w.participants[0].actions_budget.action_used = true;
            sc_w.participants[0].actions_budget.reaction_used = false;
        }
        let (st_sh1, Json(b_sh1)) = process_campaign_turn(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(TurnActionRequest {
                via_type: "via2".into(),
                action_id: Some("shield".into()),
                player_text: Some("Conjuro Escudo Arcano".into()),
                character_name: "Elminster".into(),
                class_name: "Wizard".into(),
                actor_id: Some("wiz_1".into()),
                campaign_id: None,
                player_id: None,
                player_code: None,
                locale: None,
            }),
        )
        .await;
        assert_eq!(st_sh1, StatusCode::OK);
        assert_eq!(b_sh1["active_scene"]["participants"][0]["actions_budget"]["reaction_used"], true);
        let sh_conds = b_sh1["active_scene"]["participants"][0]["active_conditions"]
            .as_array()
            .unwrap();
        assert!(sh_conds.iter().any(|c| c == "ShieldSpell"));

        let (st_sh2, Json(b_sh2)) = process_campaign_turn(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(TurnActionRequest {
                via_type: "via2".into(),
                action_id: Some("shield".into()),
                player_text: Some("Conjuro Escudo Arcano".into()),
                character_name: "Elminster".into(),
                class_name: "Wizard".into(),
                actor_id: Some("wiz_1".into()),
                campaign_id: None,
                player_id: None,
                player_code: None,
                locale: None,
            }),
        )
        .await;
        assert_eq!(st_sh2, StatusCode::CONFLICT);
        assert_eq!(b_sh2["code"], "REACTION_ALREADY_USED");

        // 4) UncannyDodgeReady arming: incoming_damage: Some(18) does NOT arm UncannyDodgeReady; None DOES arm it
        {
            let arc = state.campaigns.read().await.get(&camp_id).unwrap().clone();
            let mut camp_w = arc.write().await;
            let sc_w = camp_w.active_scene.as_mut().unwrap();
            sc_w.participants.push(TurnParticipant {
                id: "rog_1".into(),
                name: "Vex".into(),
                is_player: true,
                is_hostile: false,
                initiative: 15,
                ..p_wiz.clone()
            });
            sc_w.participants.last_mut().unwrap().actions_budget = ActionsBudget::default();
            sc_w.participants.last_mut().unwrap().active_conditions.clear();
        }
        let (st_ud_inc, Json(b_ud_inc)) = process_campaign_reaction(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(ReactionRequest {
                actor_id: "rog_1".into(),
                reaction_type: "uncanny_dodge".into(),
                target_spell_level: None,
                player_id: None,
                player_code: None,
                cast_slot_level: None,
                incoming_damage: Some(18),
            }),
        )
        .await;
        assert_eq!(st_ud_inc, StatusCode::OK);
        assert_eq!(b_ud_inc["reduced_damage"], 9);
        {
            let arc = state.campaigns.read().await.get(&camp_id).unwrap().clone();
            let mut camp_w = arc.write().await;
            let sc_w = camp_w.active_scene.as_mut().unwrap();
            let r_p = sc_w.participants.iter_mut().find(|p| p.id == "rog_1").unwrap();
            assert!(!r_p.has_condition("UncannyDodgeReady"));
            r_p.actions_budget.reaction_used = false;
        }
        let (st_ud_arm, Json(b_ud_arm)) = process_campaign_reaction(
            Path(camp_id.clone()),
            State(state.clone()),
            Json(ReactionRequest {
                actor_id: "rog_1".into(),
                reaction_type: "uncanny_dodge".into(),
                target_spell_level: None,
                player_id: None,
                player_code: None,
                cast_slot_level: None,
                incoming_damage: None,
            }),
        )
        .await;
        assert_eq!(st_ud_arm, StatusCode::OK);
        assert!(b_ud_arm["reduced_damage"].is_null());
        {
            let arc = state.campaigns.read().await.get(&camp_id).unwrap().clone();
            let camp_w = arc.read().await;
            let r_p = camp_w.active_scene.as_ref().unwrap().participants.iter().find(|p| p.id == "rog_1").unwrap();
            assert!(r_p.has_condition("UncannyDodgeReady"));
        }

        let _ = std::fs::remove_dir_all(format!("data/campaigns/{}", camp_id));
        let _ = std::fs::remove_dir_all(&dir);
    }
}



