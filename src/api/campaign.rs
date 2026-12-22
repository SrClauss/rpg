use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    response::Json,
    routing::{delete, get, post},
    Router,
};
use serde_json::{json, Value};
use std::sync::Arc;
use tokio::sync::{broadcast, RwLock};

use crate::api::helpers::{
    apply_starting_level_scaling, build_player_entity_from_sheet, build_player_participant,
    ensure_tactical_scene_hydrated, ensure_tactical_scene_hydrated_with_context,
    expand_and_build_npc_participants_with_options, extract_homebrew_player_conditions,
    hydrate_campaign_active_scene, resolve_racial_speed_ft, validate_host_or_solo_permission,
};
use crate::api::models::{
    AddLocalPlayerRequest, AnalyzePremiseRequest, ConcludeCampaignRequest, CreateCampaignRequest,
    JoinCampaignRequest, LobbyChatRequest, SelectLobbyHeroesRequest, SendChatMessageRequest,
    StartFirstSceneRequest, SyncPartyRequest,
};
use crate::api::scene::generate_and_hydrate_act_scene;
use crate::api::state::{broadcast_room_event, extract_bearer_token, get_turn_lock, ServerState};
use crate::llm::skeleton_agent::SkeletonAgent;
use crate::narrative::chronicle::{ChronicleEntry, ChronicleEntryType};
use crate::narrative::entity_store::{EntityDndStats, EntityType, WorldEntitySheet};
use crate::narrative::living_scene::{
    ActionsBudget, LivingScene, SceneObjective, TurnParticipant,
};
use crate::narrative::skeleton::{NarrativeSkeleton, SkeletonNode, StoryFocus};
use crate::state::{
    generate_4letter_player_code, generate_4letter_room_code, CampaignManifest, CampaignState,
    LobbyHeroSelection, PlayerSlot, WorldBriefing,
};

fn publish_campaign_progress(job_id: Option<&str>, pct: u8, stage: &str) {
    let Some(jid) = job_id.map(str::trim).filter(|s| !s.is_empty()) else {
        return;
    };
    let fb = crate::firebase::FirebaseClient::global();
    if !fb.config.is_rtdb_enabled() {
        return;
    }
    let clean_id: String = jid
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .take(64)
        .collect();
    if clean_id.is_empty() {
        return;
    }
    let payload = json!({
        "pct": pct.min(100),
        "stage": stage,
        "updated_at": chrono::Utc::now().timestamp_millis(),
    });
    let path = format!("campaign_jobs/{clean_id}");
    tokio::spawn(async move {
        let _ = fb.rtdb_put(&path, &payload).await;
    });
}

pub fn campaign_router() -> Router<ServerState> {
    Router::new()
        // Vitrine de Campanhas Prontas & Catálogo
        .route("/api/campaigns/ready-made", get(list_ready_made_campaigns))
        // Criação e Listagem RESTful + Legado
        .route(
            "/api/campaigns",
            get(list_saved_campaigns).post(create_campaign),
        )
        .route("/api/campaign/create", post(create_campaign))
        .route("/api/campaigns/create", post(create_campaign))
        .route("/api/campaign/analyze-premise", post(analyze_premise))
        .route("/api/campaigns/analyze-premise", post(analyze_premise))
        // Entrada na sala & Lobby
        .route("/api/campaign/join", post(join_campaign))
        .route("/api/campaigns/join", post(join_campaign))
        .route(
            "/api/campaigns/{id}/lobby/select-heroes",
            post(select_lobby_heroes),
        )
        .route(
            "/api/campaigns/{id}/evaluate-party",
            post(evaluate_party),
        )
        .route(
            "/api/campaigns/{id}/meta",
            get(get_campaign_meta).post(update_campaign_meta),
        )
        .route("/api/homebrew/parse-batch", post(parse_homebrew_batch))
        .route("/api/campaigns/{id}/lobby/chat", post(send_lobby_chat))
        .route(
            "/api/campaigns/{id}/start-first-scene",
            post(start_first_scene),
        )
        .route("/api/campaigns/{id}/conclude", post(conclude_campaign))
        // Estado, Crônica e Entidades
        .route("/api/campaigns/{id}/state", get(get_campaign_state))
        .route("/api/campaigns/{id}/chronicle", get(get_campaign_chronicle))
        .route("/api/campaigns/{id}/entities", get(get_campaign_entities))
        // Slots e gerenciamento presencial
        .route("/api/campaigns/{id}/slots", get(get_campaign_slots))
        .route("/api/campaign/add-local-player", post(add_local_player))
        .route("/api/campaigns/add-local-player", post(add_local_player))
        .route("/api/campaigns/{id}/sync-party", post(sync_campaign_party))
        .route("/api/campaigns/{id}", delete(delete_saved_campaign))
        // Persistência, Catálogo e Bundles
        .route("/api/campaigns/saved", get(list_saved_campaigns))
        .route("/api/campaigns/{id}/export", get(export_campaign_bundle))
        .route("/api/campaign/import", post(import_campaign_bundle))
        .route("/api/campaigns/import", post(import_campaign_bundle))
        .route("/api/premises/saved", get(list_saved_premises))
        // Chat da Party e Auditoria
        .route("/api/campaigns/{id}/chat", post(send_party_chat))
        .route("/api/campaigns/{id}/audit", get(get_campaign_audit))
}

/// Cria a cena viva de demonstração inicial contendo os heróis Valeros e Lyra e saqueadores goblins
pub fn create_demo_living_scene(campaign_id: &str) -> LivingScene {
    let objectives = vec![
        SceneObjective {
            id: "obj_ambush_1".to_string(),
            description: "Derrotar ou afugentar os saqueadores goblins.".to_string(),
            completed: false,
            completion_trigger: None,
        },
        SceneObjective {
            id: "obj_ambush_2".to_string(),
            description: "Proteger a carroça de suprimentos na trilha estreita.".to_string(),
            completed: false,
            completion_trigger: None,
        },
    ];

    let participants = vec![
        TurnParticipant {
            id: "hero_valeros".to_string(),
            name: "Valeros, o Guardião".to_string(),
            is_player: true,
            is_hostile: false,
            initiative: 18,
            initiative_roll: 16,
            initiative_modifier: 2,
            current_hp: 28,
            max_hp: 28,
            armor_class: 18,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((15.0, 20.0)),
            token_role: Some("Paladin".to_string()),
            token_image: Some("/assets/tokens/lotes/lote_01.webp#r2c2".to_string()),
            sprite_coords: None,
            active_conditions: Vec::new(),
        },
        TurnParticipant {
            id: "hero_lyra".to_string(),
            name: "Lyra Cantassol".to_string(),
            is_player: true,
            is_hostile: false,
            initiative: 15,
            initiative_roll: 12,
            initiative_modifier: 3,
            current_hp: 22,
            max_hp: 22,
            armor_class: 14,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((10.0, 25.0)),
            token_role: Some("Bard".to_string()),
            token_image: Some("/assets/tokens/lotes/lote_01.webp#r0c3".to_string()),
            sprite_coords: None,
            active_conditions: Vec::new(),
        },
        TurnParticipant {
            id: "enemy_goblin_1".to_string(),
            name: "Arqueiro Goblin".to_string(),
            is_player: false,
            is_hostile: true,
            initiative: 12,
            initiative_roll: 10,
            initiative_modifier: 2,
            current_hp: 7,
            max_hp: 7,
            armor_class: 15,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((45.0, 15.0)),
            token_role: Some("Inimigo".to_string()),
            token_image: None,
            sprite_coords: Some(crate::narrative::living_scene::SpriteCoords { row: 0, col: 0 }),
            active_conditions: Vec::new(),
        },
        TurnParticipant {
            id: "enemy_goblin_2".to_string(),
            name: "Goblin Espreitador".to_string(),
            is_player: false,
            is_hostile: true,
            initiative: 11,
            initiative_roll: 9,
            initiative_modifier: 2,
            current_hp: 9,
            max_hp: 9,
            armor_class: 13,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((50.0, 25.0)),
            token_role: Some("Inimigo".to_string()),
            token_image: None,
            sprite_coords: Some(crate::narrative::living_scene::SpriteCoords { row: 0, col: 1 }),
            active_conditions: Vec::new(),
        },
        TurnParticipant {
            id: "enemy_goblin_boss".to_string(),
            name: "Krag, Chefe Goblin".to_string(),
            is_player: false,
            is_hostile: true,
            initiative: 10,
            initiative_roll: 9,
            initiative_modifier: 1,
            current_hp: 21,
            max_hp: 21,
            armor_class: 15,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((55.0, 20.0)),
            token_role: Some("Chefe".to_string()),
            token_image: None,
            sprite_coords: Some(crate::narrative::living_scene::SpriteCoords { row: 0, col: 2 }),
            active_conditions: Vec::new(),
        },
    ];

    let mut scene = LivingScene::new(
        campaign_id,
        "Emboscada na Floresta Sussurrante",
        "Trilha das Sombras - Bosque dos Pinheiros",
        1,
        objectives,
        participants,
    );
    scene.scene_id = "scene_forest_ambush".to_string();
    scene.grid_cols = Some(24);
    scene.grid_rows = Some(16);
    scene.cell_size = Some(36);
    scene.opening_narration = Some(
        "Flechas negras sibilam através dos galhos densos! Criaturas hostis espreitam entre os arbustos espinhosos bloqueando a passagem.".to_string(),
    );
    scene
}

/// Constrói o estado completo da campanha de demonstração (`default_campaign` ou `campaign_alpha`)
pub fn create_demo_campaign_state(campaign_id: &str, room_code: &str) -> CampaignState {
    let mut camp = CampaignState::with_id_and_room(campaign_id, room_code);
    camp.manifest = Some(CampaignManifest {
        campaign_id: campaign_id.to_string(),
        room_code: room_code.to_string(),
        host_player_id: "hero_valeros".to_string(),
        player_ids: vec!["hero_valeros".to_string(), "hero_lyra".to_string()],
        player_slots: vec![
            PlayerSlot {
                player_number: 1,
                player_id: "hero_valeros".to_string(),
                player_name: "Valeros, o Guardião".to_string(),
                class_name: "Paladin".to_string(),
                player_code: "VALE".to_string(),
                is_host: true,
            },
            PlayerSlot {
                player_number: 2,
                player_id: "hero_lyra".to_string(),
                player_name: "Lyra Cantassol".to_string(),
                class_name: "Bard".to_string(),
                player_code: "LYRA".to_string(),
                is_host: false,
            },
        ],
        premise: "Emboscada na Floresta Sussurrante".to_string(),
        literary_style: "Fantasia Heroica".to_string(),
        hidden_skeleton: crate::narrative::skeleton::NarrativeSkeleton::new(
            "Emboscada na Floresta",
            "Fantasia Heroica",
        ),
        created_at: "2026-01-01T00:00:00Z".to_string(),
        status: "active".to_string(),
        custom_monsters: vec![],
        world_prologue: Some(
            "Flechas negras sibilam através dos galhos densos! Criaturas hostis espreitam entre os arbustos espinhosos bloqueando a passagem.".to_string(),
        ),
        title: Some("Emboscada na Floresta Sussurrante".to_string()),
        origin: Some("ready_made".to_string()),
        style: Some("balanced".to_string()),
        mode: Some("solo".to_string()),
        world_briefing: Some(WorldBriefing {
            public_premise: "Emboscada na Floresta Sussurrante".to_string(),
            world_setting: "Trilha das Sombras no Bosque dos Pinheiros, região fronteiriça tomada por saqueadores.".to_string(),
            active_conflicts: vec![
                "Saqueadores goblins bloqueiam as rotas de suprimentos".to_string(),
                "Caravanas mercantes desaparecem ao cair da noite".to_string(),
            ],
        }),
        lobby_heroes: vec![],
        epilogue: None,
        owner_user_id: None,
        member_user_ids: vec![],
        starting_level: 1,
    });
    camp.active_scene = Some(create_demo_living_scene(campaign_id));
    camp
}

fn normalize_origin(raw: Option<&str>, has_manual_skeleton: bool, has_ready_made_id: bool) -> Result<String, String> {
    let inferred = if has_ready_made_id {
        "ready_made"
    } else if has_manual_skeleton {
        "skeleton"
    } else {
        "premise"
    };
    let val = raw.unwrap_or(inferred).trim().to_lowercase();
    match val.as_str() {
        "ready_made" | "ready-made" | "readymade" => Ok("ready_made".to_string()),
        "premise" => Ok("premise".to_string()),
        "skeleton" => Ok("skeleton".to_string()),
        other => Err(format!("Origem inválida '{}'. Use 'ready_made', 'premise' ou 'skeleton'.", other)),
    }
}

fn normalize_style(raw: Option<&str>, story_focus: &str, dramatic_slider: Option<u32>) -> Result<String, String> {
    if let Some(s) = raw {
        match s.trim().to_lowercase().as_str() {
            "roleplay" | "rp" => return Ok("roleplay".to_string()),
            "balanced" | "equilibrada" | "equilibrado" => return Ok("balanced".to_string()),
            "combat" | "combate" => return Ok("combat".to_string()),
            other => return Err(format!("Estilo inválido '{}'. Use 'roleplay', 'balanced' ou 'combat'.", other)),
        }
    }
    if let Some(slider_val) = dramatic_slider {
        return Ok(if slider_val <= 6 {
            "roleplay".to_string()
        } else if slider_val >= 14 {
            "combat".to_string()
        } else {
            "balanced".to_string()
        });
    }
    match story_focus.trim().to_lowercase().as_str() {
        "roleplay" => Ok("roleplay".to_string()),
        "combat" => Ok("combat".to_string()),
        "d20" => {
            use rand::Rng;
            let secret_roll: u32 = rand::thread_rng().gen_range(1..=20);
            if secret_roll <= 10 {
                Ok("roleplay".to_string())
            } else {
                Ok("combat".to_string())
            }
        }
        _ => Ok("balanced".to_string()),
    }
}

fn normalize_mode(raw: Option<&str>, party_len: usize) -> Result<String, String> {
    let default_mode = if party_len > 1 { "group" } else { "solo" };
    let val = raw.unwrap_or(default_mode).trim().to_lowercase();
    match val.as_str() {
        "solo" => Ok("solo".to_string()),
        "group" | "grupo" | "multiplayer" => Ok("group".to_string()),
        other => Err(format!("Modo inválido '{}'. Use 'solo' ou 'group'.", other)),
    }
}

fn build_world_briefing(
    title: &str,
    premise: &str,
    literary_style: &str,
    style: &str,
    existing: Option<WorldBriefing>,
    skeleton: Option<&NarrativeSkeleton>,
) -> WorldBriefing {
    if let Some(b) = existing {
        return b;
    }
    let clean_premise = premise
        .lines()
        .map(|l| l.trim())
        .filter(|l| !l.is_empty())
        .take(3)
        .collect::<Vec<_>>()
        .join(" ");
    let public_premise = if clean_premise.is_empty() {
        format!("Uma nova jornada épica em '{}'.", title)
    } else {
        clean_premise
    };

    let tone_desc = skeleton
        .and_then(|s| s.current_act())
        .map(|a| {
            let first = a.synopsis.split('.').next().unwrap_or(&a.synopsis).trim();
            if first.is_empty() {
                a.title.clone()
            } else {
                format!("{}.", first.trim_end_matches('.'))
            }
        })
        .unwrap_or_else(|| match style {
            "roleplay" => "Diplomacia, segredos de corte e escolhas morais moldam o destino do reino.".to_string(),
            "combat" => "Fronteiras sitiadas e masmorras hostis exigem aço, tática e bravura.".to_string(),
            _ => "Alianças frágeis, mistérios antigos e combates decisivos dividem as facções locais.".to_string(),
        });

    let world_setting = format!(
        "Cenário de {} ({}). {}",
        if literary_style.trim().is_empty() { "Fantasia" } else { literary_style },
        title,
        tone_desc
    );

    let derived_conflicts: Vec<String> = skeleton
        .map(|s| {
            s.expected_acts
                .iter()
                .take(3)
                .filter_map(|a| {
                    let t = a.title.trim();
                    if t.is_empty() {
                        None
                    } else if let Some(first_ms) = a.expected_milestones.first().filter(|m| !m.trim().is_empty()) {
                        Some(format!("{} — {}", t, first_ms.trim()))
                    } else {
                        Some(t.to_string())
                    }
                })
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();

    let active_conflicts = if !derived_conflicts.is_empty() {
        derived_conflicts
    } else {
        match style {
            "roleplay" => vec![
                "Disputa velada entre casas nobres e guildas de informação".to_string(),
                "Rumores de traição ameaçam o tratado de paz local".to_string(),
            ],
            "combat" => vec![
                "Forças hostis avançam sobre os postos avançados da fronteira".to_string(),
                "Relíquias de guerra despertam nas ruínas subterrâneas".to_string(),
            ],
            _ => vec![
                "Equilíbrio instável entre facções rivais e ameaças emergentes".to_string(),
                "Estradas e santuários antigos guardam segredos disputados".to_string(),
            ],
        }
    };

    WorldBriefing {
        public_premise,
        world_setting,
        active_conflicts,
    }
}

fn build_deterministic_skeleton(title: &str, premise: &str, literary_style: &str, style: &str) -> NarrativeSkeleton {
    let mut skel = NarrativeSkeleton::new(premise, literary_style);
    skel.story_focus = match style {
        "combat" => Some(StoryFocus::Combat),
        "roleplay" => Some(StoryFocus::Roleplay),
        _ => Some(StoryFocus::D20),
    };
    let battle_label = match style {
        "roleplay" => "Roleplay Primário",
        "combat" => "Masmorra & Combate",
        _ => "Equilibrado",
    };
    skel.expected_acts = vec![
        SkeletonNode {
            id: "act_1".to_string(),
            act_number: 1,
            title: format!("Ato I: O Chamado de {}", title),
            synopsis: format!("Os heróis são inseridos no conflito inicial: {}", premise),
            expected_milestones: vec![
                "Reunir pistas ou aliados iniciais".to_string(),
                "Sobreviver ao primeiro obstáculo da jornada".to_string(),
            ],
            completed: false,
            arc_name: Some("Despertar".to_string()),
            arc_number: Some(1),
            boss_name: None,
            battle_intensity: Some(battle_label.to_string()),
        },
        SkeletonNode {
            id: "act_2".to_string(),
            act_number: 2,
            title: "Ato II: A Trama nas Sombras".to_string(),
            synopsis: "As forças ocultas revelam seu verdadeiro alcance e testam a coesão do grupo.".to_string(),
            expected_milestones: vec![
                "Confrontar o núcleo da conspiração ou fortaleza".to_string(),
                "Superar uma reviravolta crítica".to_string(),
            ],
            completed: false,
            arc_name: Some("Escalada".to_string()),
            arc_number: Some(2),
            boss_name: None,
            battle_intensity: Some(battle_label.to_string()),
        },
        SkeletonNode {
            id: "act_3".to_string(),
            act_number: 3,
            title: "Ato III: O Clímax Inevitável".to_string(),
            synopsis: "O confronto final decide o destino do mundo e o legado dos heróis.".to_string(),
            expected_milestones: vec![
                "Derrotar ou neutralizar a ameaça central".to_string(),
                "Selar o desfecho da campanha".to_string(),
            ],
            completed: false,
            arc_name: Some("Clímax".to_string()),
            arc_number: Some(3),
            boss_name: None,
            battle_intensity: Some(battle_label.to_string()),
        },
    ];
    skel
}

fn parse_manual_skeleton(val: &Value, fallback_premise: &str, fallback_style: &str) -> Result<NarrativeSkeleton, String> {
    if let Ok(full) = serde_json::from_value::<NarrativeSkeleton>(val.clone()) {
        if !full.expected_acts.is_empty() {
            return Ok(full);
        }
    }
    let premise = val["premise"].as_str().unwrap_or(fallback_premise);
    let literary_style = val["literary_style"].as_str().unwrap_or(fallback_style);
    let acts_val = val
        .get("expected_acts")
        .or_else(|| val.get("acts"))
        .and_then(|v| v.as_array())
        .ok_or_else(|| "manual_skeleton deve conter 'expected_acts' ou 'acts'.".to_string())?;

    if acts_val.is_empty() {
        return Err("manual_skeleton deve conter ao menos 1 ato.".to_string());
    }

    let mut skel = NarrativeSkeleton::new(premise, literary_style);
    for (idx, a) in acts_val.iter().enumerate() {
        let act_num = a["act_number"].as_u64().unwrap_or((idx + 1) as u64) as u32;
        let title = a["title"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or("Ato sem título")
            .to_string();
        let synopsis = a["synopsis"].as_str().unwrap_or(premise).to_string();
        let milestones = a
            .get("expected_milestones")
            .and_then(|m| m.as_array())
            .map(|arr| {
                arr.iter()
                    .filter_map(|x| x.as_str().map(|s| s.to_string()))
                    .collect()
            })
            .unwrap_or_default();

        skel.expected_acts.push(SkeletonNode {
            id: a["id"].as_str().map(|s| s.to_string()).unwrap_or_else(|| format!("act_{}", act_num)),
            act_number: act_num,
            title,
            synopsis,
            expected_milestones: milestones,
            completed: a["completed"].as_bool().unwrap_or(false),
            arc_name: a["arc_name"].as_str().map(|s| s.to_string()),
            arc_number: a["arc_number"].as_u64().map(|n| n as u32),
            boss_name: a["boss_name"].as_str().map(|s| s.to_string()),
            battle_intensity: a["battle_intensity"].as_str().map(|s| s.to_string()),
        });
    }
    Ok(skel)
}

/// Extrai blocos `[HOMEBREW: <Nome>] <descrição>` da premissa, classifica usando
/// `HomebrewCategory::infer_from_text` e registra na ficha do protagonista.
/// Se for `Condition` (maldição/aura persistente), adiciona também em `dnd_stats.conditions`.
fn apply_premise_homebrews_to_sheet(sheet: &mut WorldEntitySheet, premise: &str) {
    let mut entries = Vec::new();
    let mut rest = premise;
    while let Some(start) = rest.find("[HOMEBREW:") {
        let after = &rest[start + "[HOMEBREW:".len()..];
        let Some(end_bracket) = after.find(']') else {
            break;
        };
        let name = after[..end_bracket].trim().to_string();
        let after_bracket = &after[end_bracket + 1..];
        let desc_end = after_bracket.find("[HOMEBREW:").unwrap_or(after_bracket.len());
        let description = after_bracket[..desc_end].trim().to_string();
        let full_text = format!("{name} {description}");
        let category = crate::rules::homebrew_category::HomebrewCategory::infer_from_text(&full_text);

        if category == crate::rules::homebrew_category::HomebrewCategory::Condition {
            if let Some(ref mut dnd) = sheet.dnd_stats {
                if !dnd.conditions.iter().any(|c| c.eq_ignore_ascii_case(&name)) {
                    dnd.conditions.push(name.clone());
                }
            }
        }

        entries.push(json!({
            "name": name,
            "category": format!("{category:?}"),
            "description": description,
        }));

        rest = &after_bracket[desc_end..];
    }

    if !entries.is_empty() {
        sheet
            .custom_flags
            .insert("active_homebrews".to_string(), json!(entries));
    }
}

fn build_ready_made_catalog() -> Vec<Value> {
    let mut catalog = vec![
        json!({
            "id": "preset_roleplay_shagrila",
            "title": "A Maldição de Shagrilá",
            "style": "roleplay",
            "literary_style": "Fantasia Sombria em Estilo Saramago",
            "premise": "O protagonista beija sua esposa e sai de casa com uma missão: achar a fonte do conhecimento infinito, o pomo de Shagrilá. Por meses ele se vê em uma exaustiva investigação para saber as coordenadas exatas da árvore, que de 500 em 500 anos floresce e gera um fruto que, quando comido, dá ao portador a bênção do conhecimento eterno. Depois de vasculhar bibliotecas e consultar astros, ele descobre que o fruto já está maturando, sai em busca, encontra a árvore e come o fruto — de sabor desagradável — mas não sente nada.\n\nVolta para casa para sua família e, no caminho, estranha que o estalajadeiro, sem ser perguntado, diz que tinha um caso amoroso com o padeiro da vila. Em outra parada, ao se aproximar de um guardador de cavalos, ele confessa que rouba constantemente os pertences de seus clientes. Estranhando este surto de sinceridade, o protagonista não leva muito a sério e chega em casa. Quando vai abraçar a esposa, ela confessa que, durante suas viagens, se deitou com vários homens. Atordoado, ele sai de casa e vai ao septo, onde o septão confessa um assassinato quando ainda era jovem, ao estrangular o tio por causa de 3 vacas. As pessoas entregam o que tentam esquecer, voltam ao normal e não lembram de uma palavra. A cada segredo arrancado, uma marca se grava no peito/torso do protagonista.\n\nEsta é a premissa da história e deve fazer parte integral do prólogo da campanha.\n\n[HOMEBREW: Maldição de Shagrilá] Aura persistente (passiva, fora de batalha, sem concentração), alcance de 3 metros ao redor do protagonista. Qualquer personagem que chegue a menos de 3 metros sofre um teste único com 3 dados (SAB, CAR e INT). Se falhar em 2 dos 3, é atingido pela maldição e confessa imediatamente (se tiver) o segredo mais vergonhoso e escondido da sua vida, voltando ao normal sem lembrar do que disse. A rolagem só acontece uma vez por personagem.",
            "world_briefing": {
                "public_premise": "Após comer o fruto da árvore de Shagrilá que floresce a cada 500 anos, o protagonista passa a carregar uma aura involuntária que arranca confissões profundas de qualquer pessoa a menos de 3 metros.",
                "world_setting": "Estradas poeirentas, vilas sustentadas por pequenas mentiras sociais e capelas sombrias.",
                "active_conflicts": [
                    "A Maldição de Shagrilá transforma cada encontro em uma confissão involuntária",
                    "As marcas gravadas no peito/torso aumentam a cada segredo arrancado"
                ]
            },
            "recommended_party_size": "1-4",
            "tags": ["roleplay", "misterio", "saramago", "homebrew"],
            "published": true,
            "source": "firestore_fallback"
        }),
    ];

    let dir = "data/premises";
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                if let Ok(content) = std::fs::read_to_string(&path) {
                    if let Ok(val) = serde_json::from_str::<Value>(&content) {
                        if val.get("published").and_then(|v| v.as_bool()) == Some(true) {
                            let id = val["id"]
                                .as_str()
                                .map(|s| s.to_string())
                                .unwrap_or_else(|| {
                                    path.file_stem()
                                        .and_then(|s| s.to_str())
                                        .unwrap_or("custom_premise")
                                        .to_string()
                                });
                            if catalog.iter().any(|item| item["id"].as_str() == Some(id.as_str())) {
                                continue;
                            }
                            let title = val["title"]
                                .as_str()
                                .unwrap_or("Campanha Publicada")
                                .trim_start_matches('#')
                                .trim()
                                .to_string();
                            let premise = val["premise"].as_str().unwrap_or("").to_string();
                            let literary_style = val["literary_style"]
                                .as_str()
                                .unwrap_or("Fantasia")
                                .to_string();
                            let style = val["style"]
                                .as_str()
                                .unwrap_or("balanced")
                                .to_string();
                            let existing_briefing = val
                                .get("world_briefing")
                                .and_then(|wb| serde_json::from_value::<WorldBriefing>(wb.clone()).ok());
                            let briefing = build_world_briefing(
                                &title,
                                &premise,
                                &literary_style,
                                &style,
                                existing_briefing,
                                None,
                            );

                            catalog.push(json!({
                                "id": id,
                                "title": title,
                                "style": style,
                                "literary_style": literary_style,
                                "premise": premise,
                                "world_briefing": briefing,
                                "tags": val.get("tags").cloned().unwrap_or_else(|| json!([])),
                                "custom_monsters": val.get("custom_monsters").cloned().unwrap_or_else(|| json!([])),
                                "published": true,
                                "source": "data_premises"
                            }));
                        }
                    }
                }
            }
        }
    }

    catalog
}

fn find_ready_made_campaign(id: &str) -> Option<Value> {
    build_ready_made_catalog()
        .into_iter()
        .find(|item| item["id"].as_str() == Some(id))
}

pub async fn list_ready_made_campaigns() -> (StatusCode, Json<Value>) {
    let campaigns = build_ready_made_catalog();
    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "campaigns": campaigns
        })),
    )
}

pub async fn get_or_load_campaign(
    state: &ServerState,
    campaign_id: &str,
) -> Option<Arc<RwLock<CampaignState>>> {
    {
        let campaigns = state.campaigns.read().await;
        if let Some(c) = campaigns.get(campaign_id) {
            return Some(c.clone());
        }
    }

    let dir = format!("data/campaigns/{}", campaign_id);
    let manifest_path = format!("{}/manifest.json", dir);
    if std::path::Path::new(&manifest_path).exists() {
        if let Ok(content) = std::fs::read_to_string(&manifest_path) {
            if let Ok(manifest_val) = serde_json::from_str::<Value>(&content) {
                let fallback_code: String = campaign_id.chars().take(4).collect();
                let room_code = manifest_val["room_code"]
                    .as_str()
                    .filter(|s| !s.trim().is_empty())
                    .map(str::to_string)
                    .unwrap_or(fallback_code)
                    .to_uppercase();

                let mut loaded_camp = CampaignState::with_id_and_room(campaign_id, &room_code);
                let _ = loaded_camp.load_manifest();
                loaded_camp.world_prologue = loaded_camp
                    .manifest
                    .as_ref()
                    .and_then(|m| m.world_prologue.clone());
                let _ = loaded_camp.load_active_scene();
                hydrate_campaign_active_scene(&mut loaded_camp);
                let arc_c = Arc::new(RwLock::new(loaded_camp));

                state
                    .rooms
                    .write()
                    .await
                    .insert(room_code.clone(), arc_c.clone());
                state
                    .campaigns
                    .write()
                    .await
                    .insert(campaign_id.to_string(), arc_c.clone());

                let mut channels = state.channels.write().await;
                channels
                    .entry(room_code.clone())
                    .or_insert_with(|| broadcast::channel(100).0);

                println!(
                    ">>> [CAMPAIGN] Campanha restaurada e hidratada sob demanda do disco: ID={}, Sala=#{}",
                    campaign_id, room_code
                );
                return Some(arc_c);
            }
        }
    }

    // Auto-bootstrap demo campaigns if requested by frontend or tests
    if campaign_id == "default_campaign" || campaign_id == "campaign_alpha" {
        let room_code = "0000";
        let demo_camp = create_demo_campaign_state(campaign_id, room_code);
        let arc_c = Arc::new(RwLock::new(demo_camp));

        state
            .campaigns
            .write()
            .await
            .insert(campaign_id.to_string(), arc_c.clone());
        state
            .rooms
            .write()
            .await
            .insert(room_code.to_string(), arc_c.clone());
        if campaign_id == "campaign_alpha" {
            state
                .rooms
                .write()
                .await
                .entry("CAMP".to_string())
                .or_insert_with(|| arc_c.clone());
        }

        let mut channels = state.channels.write().await;
        channels
            .entry(room_code.to_string())
            .or_insert_with(|| broadcast::channel(100).0);
        channels
            .entry("CAMP".to_string())
            .or_insert_with(|| broadcast::channel(100).0);

        println!(
            ">>> [CAMPAIGN] Campanha demo criada dinamicamente sob demanda: ID={}, Sala=#{}",
            campaign_id, room_code
        );
        return Some(arc_c);
    }

    None
}

pub async fn get_or_load_campaign_by_room(
    state: &ServerState,
    room_code: &str,
) -> Option<Arc<RwLock<CampaignState>>> {
    {
        let rooms = state.rooms.read().await;
        if let Some(c) = rooms.get(room_code) {
            return Some(c.clone());
        }
    }

    if let Ok(entries) = std::fs::read_dir("data/campaigns") {
        for entry in entries.flatten() {
            let manifest_path = entry.path().join("manifest.json");
            if manifest_path.exists() {
                if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                    if let Ok(manifest_val) = serde_json::from_str::<Value>(&content) {
                        if manifest_val["room_code"]
                            .as_str()
                            .map(|r| r.eq_ignore_ascii_case(room_code))
                            .unwrap_or(false)
                        {
                            if let Some(cid) = entry.file_name().to_str() {
                                return get_or_load_campaign(state, cid).await;
                            }
                        }
                    }
                }
            }
        }
    }

    // Fallback para salas de demonstração
    if room_code == "0000" {
        return get_or_load_campaign(state, "default_campaign").await;
    } else if room_code.eq_ignore_ascii_case("CAMP") {
        return get_or_load_campaign(state, "campaign_alpha").await;
    }

    None
}

pub async fn analyze_premise(
    State(state): State<ServerState>,
    Json(req): Json<AnalyzePremiseRequest>,
) -> (StatusCode, Json<Value>) {
    println!(">>> [PREMISE] Analisando premissa para requisitos e composição do grupo...");
    let slider = req.dramatic_focus_slider.unwrap_or(10);
    match state
        .skeleton_agent
        .analyze_premise_requirements(&req.premise, &req.literary_style, slider)
        .await
    {
        Ok(analysis) => {
            println!(">>> [PREMISE] Análise estruturada concluída via IA com sucesso!");
            (StatusCode::OK, Json(json!({ "status": "ok", "analysis": analysis })))
        }
        Err(e) => {
            println!(">>> [PREMISE] Fallback para gerador determinístico: {}", e);
            let fallback = SkeletonAgent::deterministic_premise_analysis(&req.premise, slider);
            (
                StatusCode::OK,
                Json(json!({
                    "status": "ok",
                    "fallback_mode": true,
                    "analysis": fallback
                })),
            )
        }
    }
}

pub async fn evaluate_party(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    let (premise, requirements, party_heroes) = {
        let campaigns = state.campaigns.read().await;
        let Some(camp_arc) = campaigns.get(&campaign_id) else {
            return (
                StatusCode::NOT_FOUND,
                Json(json!({ "status": "error", "message": "Campanha não encontrada" })),
            );
        };
        let camp = camp_arc.read().await;
        let premise = camp
            .manifest
            .as_ref()
            .map(|m| m.premise.clone())
            .unwrap_or_default();
        let requirements: Vec<String> = Vec::new();

        let party_heroes: Vec<Value> = camp
            .manifest
            .as_ref()
            .map(|m| {
                m.player_slots
                    .iter()
                    .map(|slot| {
                        json!({
                            "player_name": slot.player_name,
                            "class": slot.class_name,
                            "is_host": slot.is_host,
                        })
                    })
                    .collect()
            })
            .unwrap_or_default();

        (premise, requirements, party_heroes)
    };

    match state
        .skeleton_agent
        .evaluate_party_requirements(&premise, &requirements, &party_heroes)
        .await
    {
        Ok(evaluation) => (
            StatusCode::OK,
            Json(json!({ "status": "ok", "evaluation": evaluation })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": format!("Erro ao avaliar grupo: {}", e) })),
        ),
    }
}

pub async fn get_campaign_meta(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    let campaigns = state.campaigns.read().await;
    let Some(camp_arc) = campaigns.get(&campaign_id) else {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Campanha não encontrada" })),
        );
    };
    let camp = camp_arc.read().await;
    (
        StatusCode::OK,
        Json(json!({ "status": "ok", "meta_state": camp.meta_state })),
    )
}

pub async fn update_campaign_meta(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(meta): Json<crate::state::CampaignMetaState>,
) -> (StatusCode, Json<Value>) {
    let campaigns = state.campaigns.read().await;
    let Some(camp_arc) = campaigns.get(&campaign_id) else {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Campanha não encontrada" })),
        );
    };
    let mut camp = camp_arc.write().await;
    camp.meta_state = meta.clone();
    (
        StatusCode::OK,
        Json(json!({ "status": "ok", "meta_state": camp.meta_state })),
    )
}

pub async fn parse_homebrew_batch(
    State(state): State<ServerState>,
    Json(body): Json<Value>,
) -> (StatusCode, Json<Value>) {
    let raw_text = body
        .get("raw_text")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim();

    if raw_text.is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "Campo 'raw_text' é obrigatório." })),
        );
    }

    match state
        .skeleton_agent
        .parse_and_review_homebrew_batch(raw_text)
        .await
    {
        Ok(homebrew) => (
            StatusCode::OK,
            Json(json!({ "status": "ok", "homebrew": homebrew })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "status": "error", "message": format!("Erro ao revisar homebrews: {}", e) })),
        ),
    }
}

pub async fn create_campaign(
    headers: HeaderMap,
    State(state): State<ServerState>,
    Json(req): Json<CreateCampaignRequest>,
) -> (StatusCode, Json<Value>) {
    let auth_user_opt = if let Some(token) = extract_bearer_token(&headers) {
        state.user_store.get_user_by_token(&token).await
    } else {
        None
    };

    if let Some(ref auth_user) = auth_user_opt {
        println!(
            ">>> [CAMPAIGN] Host autenticado '{}' ({}, plano: {}) criando nova sessão...",
            auth_user.name, auth_user.email, auth_user.plan
        );
    } else {
        println!(">>> [CAMPAIGN] Host anônimo criando sessão com UUID de convite...");
    }

    let origin = match normalize_origin(
        req.origin.as_deref(),
        req.manual_skeleton.is_some(),
        req.ready_made_id.is_some(),
    ) {
        Ok(o) => o,
        Err(msg) => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": msg })),
            )
        }
    };

    // Se origin == "ready_made" e ready_made_id foi informado, carrega do catálogo
    let ready_made_item = if origin == "ready_made" {
        if let Some(ref rid) = req.ready_made_id {
            match find_ready_made_campaign(rid) {
                Some(item) => Some(item),
                None => {
                    return (
                        StatusCode::NOT_FOUND,
                        Json(json!({
                            "status": "error",
                            "message": format!("Campanha pronta '{}' não encontrada no catálogo.", rid)
                        })),
                    )
                }
            }
        } else if req.premise.trim().is_empty() {
            build_ready_made_catalog().into_iter().next()
        } else {
            None
        }
    } else {
        None
    };

    let effective_title = req
        .title
        .clone()
        .filter(|s| !s.trim().is_empty())
        .or_else(|| {
            ready_made_item
                .as_ref()
                .and_then(|i| i["title"].as_str().map(|s| s.to_string()))
        })
        .unwrap_or_else(|| "Crônica sem Título".to_string());

    let effective_premise = if !req.premise.trim().is_empty() {
        req.premise.clone()
    } else if let Some(ref item) = ready_made_item {
        item["premise"].as_str().unwrap_or("").to_string()
    } else {
        String::new()
    };

    if effective_premise.trim().is_empty() && origin != "skeleton" {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "status": "error",
                "message": "A premissa da campanha não pode estar vazia."
            })),
        );
    }

    let effective_literary_style = if !req.literary_style.trim().is_empty() {
        req.literary_style.clone()
    } else if let Some(ref item) = ready_made_item {
        item["literary_style"]
            .as_str()
            .unwrap_or("Fantasia Épica")
            .to_string()
    } else {
        "Fantasia Épica".to_string()
    };

    let effective_style = match normalize_style(
        req.style.as_deref().or_else(|| {
            ready_made_item
                .as_ref()
                .and_then(|i| i["style"].as_str())
        }),
        &req.story_focus,
        req.dramatic_focus_slider,
    ) {
        Ok(s) => s,
        Err(msg) => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": msg })),
            )
        }
    };

    let party_len = req.party.as_ref().map(|p| p.len()).unwrap_or(0);
    let effective_mode = match normalize_mode(req.mode.as_deref(), party_len) {
        Ok(m) => m,
        Err(msg) => {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": msg })),
            )
        }
    };

    const BASE_ACTS: u32 = 3;
    const MAX_ACTS: u32 = 50;
    const BASE_CAMPAIGN_COST_TOKENS: i64 = 15;
    const EXTRA_ACT_COST_TOKENS: i64 = 5;

    let manual_acts_count = if origin == "skeleton" {
        req.manual_skeleton
            .as_ref()
            .and_then(|v| v.get("expected_acts"))
            .and_then(|a| a.as_array())
            .map(|a| a.len() as u32)
            .unwrap_or(BASE_ACTS)
    } else {
        BASE_ACTS
    };
    let target_acts: u32 = req
        .target_acts
        .unwrap_or(manual_acts_count)
        .max(if origin == "skeleton" {
            manual_acts_count
        } else {
            BASE_ACTS
        })
        .clamp(BASE_ACTS, MAX_ACTS);
    let campaign_cost_tokens: i64 =
        BASE_CAMPAIGN_COST_TOKENS + ((target_acts as i64) - (BASE_ACTS as i64)) * EXTRA_ACT_COST_TOKENS;

    let token_reservation_id: Option<String> = if let (Some(ref auth_user), Some(ref pool)) =
        (&auth_user_opt, &state.db)
    {
        match crate::billing::reserve_tokens(
            pool,
            &auth_user.id,
            campaign_cost_tokens,
            &format!("create_campaign_{}_acts", target_acts),
        )
        .await
        {
            Ok(reservation) => Some(reservation.reservation_id),
            Err(crate::billing::ledger::LedgerError::InsufficientTokens {
                required,
                available,
            }) => {
                return (
                    StatusCode::PAYMENT_REQUIRED,
                    Json(json!({
                        "status": "error",
                        "code": "insufficient_tokens",
                        "target_acts": target_acts,
                        "required": required,
                        "available": available,
                        "message": format!(
                            "Saldo insuficiente: uma campanha de {} atos custa {} Mission Tokens (você possui {}).",
                            target_acts, required, available
                        )
                    })),
                );
            }
            Err(e) => {
                eprintln!(">>> [BILLING] Erro ao reservar tokens para campanha: {:?}", e);
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({
                        "status": "error",
                        "message": "Erro interno ao validar saldo de Mission Tokens."
                    })),
                );
            }
        }
    } else {
        None
    };

    let campaign_id = uuid::Uuid::new_v4().to_string();
    let room_code = generate_4letter_room_code();
    let host_id = format!("player_host_{}", &uuid::Uuid::new_v4().to_string()[..6]);
    let host_code = generate_4letter_player_code();

    // 1. Determina composição inicial de slots (e lobby_heroes se party explícita foi enviada)
    let mut player_slots = Vec::new();
    let mut player_ids = Vec::new();
    let mut initial_lobby_heroes = Vec::new();

    if let Some(ref party) = req.party.as_ref().filter(|p| !p.is_empty()) {
        for (i, hero) in party.iter().enumerate() {
            let p_num = i + 1;
            let hero_name = hero["name"]
                .as_str()
                .filter(|s| !s.trim().is_empty())
                .unwrap_or(if i == 0 && !req.host_player_name.trim().is_empty() {
                    &req.host_player_name
                } else {
                    "Herói"
                })
                .to_string();
            let hero_class = hero["class"]
                .as_str()
                .or_else(|| hero["className"].as_str())
                .or_else(|| hero["class_name"].as_str())
                .or_else(|| hero["character_class"].as_str())
                .filter(|s| !s.trim().is_empty())
                .unwrap_or(if i == 0 && !req.host_class.trim().is_empty() {
                    &req.host_class
                } else {
                    "Fighter"
                })
                .to_string();
            let hero_race = hero["race"].as_str().unwrap_or("Humano").to_string();
            let p_id = if i == 0 {
                host_id.clone()
            } else {
                format!(
                    "player_{}_{}",
                    p_num,
                    &uuid::Uuid::new_v4().to_string()[..6]
                )
            };
            let p_code = if i == 0 {
                host_code.clone()
            } else {
                generate_4letter_player_code()
            };

            let slot = PlayerSlot {
                player_number: p_num,
                player_id: p_id.clone(),
                player_name: hero_name.clone(),
                class_name: hero_class.clone(),
                player_code: p_code,
                is_host: i == 0,
            };

            initial_lobby_heroes.push(LobbyHeroSelection {
                hero_id: p_id.clone(),
                owner_player_id: if effective_mode == "solo" {
                    host_id.clone()
                } else {
                    p_id.clone()
                },
                name: hero_name,
                race: hero_race,
                class_name: hero_class,
                avatar_url: hero["avatar_url"].as_str().map(|s| s.to_string()),
                stats: hero.get("stats").cloned().unwrap_or_else(|| json!({})),
            });

            player_slots.push(slot);
            player_ids.push(p_id);
        }
    } else {
        let host_name = if req.host_player_name.trim().is_empty() {
            "Anfitrião".to_string()
        } else {
            req.host_player_name.clone()
        };
        let host_class = if req.host_class.trim().is_empty() {
            "Adventurer".to_string()
        } else {
            req.host_class.clone()
        };
        let host_slot = PlayerSlot {
            player_number: 1,
            player_id: host_id.clone(),
            player_name: host_name,
            class_name: host_class,
            player_code: host_code.clone(),
            is_host: true,
        };
        player_slots.push(host_slot);
        player_ids.push(host_id.clone());
    }

    // 2. Monstros customizados (do request, da campanha pronta ou análise determinística)
    let mut effective_monsters = req.custom_monsters.clone();
    if effective_monsters.is_empty() {
        if let Some(ref item) = ready_made_item {
            if let Some(monsters) = item.get("custom_monsters").and_then(|m| m.as_array()) {
                effective_monsters = monsters.clone();
            }
        }
    }
    if effective_monsters.is_empty() && state.skeleton_agent.has_llm() {
        let analysis = state
            .skeleton_agent
            .analyze_premise_requirements(
                &effective_premise,
                &effective_literary_style,
                req.dramatic_focus_slider.unwrap_or(10),
            )
            .await
            .unwrap_or_else(|_| {
                SkeletonAgent::deterministic_premise_analysis(
                    &effective_premise,
                    req.dramatic_focus_slider.unwrap_or(10),
                )
            });
        if let Some(monsters) = analysis.get("custom_monsters").and_then(|m| m.as_array()) {
            effective_monsters = monsters.clone();
        }
    }

    let mut enriched_premise = effective_premise.clone();
    // Designação explícita (ou criador da party por padrão) do protagonista para a IA
    let explicit_protagonist = req
        .protagonist_name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.to_string())
        .or_else(|| {
            req.party.as_ref().and_then(|party| {
                party.iter().find_map(|hero| {
                    let is_prot = hero["is_protagonist"].as_bool().unwrap_or(false)
                        || hero["isProtagonist"].as_bool().unwrap_or(false);
                    if is_prot {
                        hero["name"].as_str().map(|s| s.trim().to_string())
                    } else {
                        None
                    }
                })
            })
        });

    let protagonist_slot = explicit_protagonist
        .as_deref()
        .and_then(|name| {
            player_slots
                .iter()
                .find(|s| s.player_name.eq_ignore_ascii_case(name))
        })
        .or_else(|| player_slots.iter().find(|s| s.is_host))
        .or_else(|| player_slots.first());

    if let Some(slot) = protagonist_slot {
        enriched_premise.push_str(&format!(
            "\n\n[PROTAGONISTA DESIGNADO]: {} (classe: {}). Sempre que a premissa mencionar 'o protagonista' ou 'um protagonista', refira-se diretamente a {}.\n",
            slot.player_name, slot.class_name, slot.player_name
        ));
    }

    if !effective_monsters.is_empty() {
        enriched_premise.push_str("\n\n[MONSTROS / ANTAGONISTAS HOMEBREW REGISTRADOS NA PREMISSA]:\n");
        for (i, m) in effective_monsters.iter().enumerate() {
            let m_name = m["name"].as_str().unwrap_or("Monstro Homebrew");
            let m_cr = m["challenge_rating"]
                .as_str()
                .or_else(|| m["cr"].as_str())
                .unwrap_or("?");
            let m_desc = m["description"].as_str().unwrap_or("");
            enriched_premise.push_str(&format!(
                "- Monstro #{}: {} (ND: {}). Detalhes / Poderes: {}\n",
                i + 1,
                m_name,
                m_cr,
                m_desc
            ));
        }
    }

    // 3. Gera ou carrega o Esqueleto Narrativo Oculto
    let hidden_skeleton = if origin == "skeleton" {
        let Some(ref manual_val) = req.manual_skeleton else {
            if let (Some(res_id), Some(ref pool)) = (token_reservation_id.as_deref(), &state.db) {
                let _ = crate::billing::refund_reservation(pool, res_id).await;
            }
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "message": "Quando origin == 'skeleton', o campo 'manual_skeleton' é obrigatório."
                })),
            );
        };
        match parse_manual_skeleton(manual_val, &effective_premise, &effective_literary_style) {
            Ok(s) => s,
            Err(msg) => {
                if let (Some(res_id), Some(ref pool)) = (token_reservation_id.as_deref(), &state.db) {
                    let _ = crate::billing::refund_reservation(pool, res_id).await;
                }
                return (
                    StatusCode::BAD_REQUEST,
                    Json(json!({ "status": "error", "message": msg })),
                )
            }
        }
    } else if state.skeleton_agent.has_llm() {
        publish_campaign_progress(
            req.progress_job_id.as_deref(),
            25,
            &format!(
                "Gemini Helium arquitetando {} atos e DeepSeek revisando o esqueleto...",
                target_acts
            ),
        );
        let skel = state
            .skeleton_agent
            .generate_skeleton_with_acts(
                &enriched_premise,
                &effective_literary_style,
                &req.ai_creative_freedom,
                &effective_style,
                target_acts,
            )
            .await
            .unwrap_or_else(|_| {
                build_deterministic_skeleton(
                    &effective_title,
                    &enriched_premise,
                    &effective_literary_style,
                    &effective_style,
                )
            });
        publish_campaign_progress(
            req.progress_job_id.as_deref(),
            90,
            "Esqueleto aprovado! Preparando o Lobby da Campanha...",
        );
        skel
    } else {
        build_deterministic_skeleton(
            &effective_title,
            &enriched_premise,
            &effective_literary_style,
            &effective_style,
        )
    };

    // 4. Constrói Briefing do Mundo (público para o lobby, sem vazar o esqueleto secreto)
    let existing_briefing = ready_made_item.as_ref().and_then(|item| {
        item.get("world_briefing")
            .and_then(|wb| serde_json::from_value::<WorldBriefing>(wb.clone()).ok())
    });
    let world_briefing = build_world_briefing(
        &effective_title,
        &effective_premise,
        &effective_literary_style,
        &effective_style,
        existing_briefing,
        Some(&hidden_skeleton),
    );

    let current_act_number = hidden_skeleton
        .current_act()
        .map(|a| a.act_number)
        .unwrap_or(1);
    let current_act_title = hidden_skeleton
        .current_act()
        .map(|a| a.title.clone())
        .unwrap_or_else(|| "Ato I: O Despertar".to_string());

    let effective_starting_level = req.starting_level.unwrap_or(1).clamp(1, 20);

    let manifest = CampaignManifest {
        campaign_id: campaign_id.clone(),
        room_code: room_code.clone(),
        host_player_id: host_id.clone(),
        player_ids: player_ids.clone(),
        player_slots: player_slots.clone(),
        premise: effective_premise.clone(),
        literary_style: effective_literary_style.clone(),
        hidden_skeleton: hidden_skeleton.clone(),
        created_at: chrono::Utc::now().to_rfc3339(),
        status: "lobby".to_string(),
        custom_monsters: effective_monsters.clone(),
        world_prologue: None,
        title: Some(effective_title.clone()),
        origin: Some(origin.clone()),
        style: Some(effective_style.clone()),
        mode: Some(effective_mode.clone()),
        world_briefing: Some(world_briefing.clone()),
        lobby_heroes: initial_lobby_heroes.clone(),
        epilogue: None,
        owner_user_id: auth_user_opt.as_ref().map(|u| u.id.clone()),
        member_user_ids: auth_user_opt.iter().map(|u| u.id.clone()).collect(),
        starting_level: effective_starting_level,
    };

    let mut campaign = CampaignState::with_id_and_room(&campaign_id, &room_code);
    campaign.manifest = Some(manifest);
    let _ = campaign.save_manifest();

    // 5. Persiste fichas iniciais se party explícita foi enviada + monstros homebrew
    if let Ok(entity_store) = campaign.get_entity_store() {
        if let Some(ref party) = req.party.as_ref().filter(|p| !p.is_empty()) {
            for (i, hero) in party.iter().enumerate() {
                let slot = &player_slots[i];
                if hero.get("vitals").is_some() {
                    let mut sheet = build_player_entity_from_sheet(&slot.player_id, slot.player_number, hero);
                    sheet.custom_flags.insert("owner_player_id".to_string(), json!(host_id));
                    if let Some(features) = hero.get("features") {
                        sheet.custom_flags.insert("features".to_string(), features.clone());
                    }
                    if let Some(spells) = hero.get("spells") {
                        sheet.custom_flags.insert("spells".to_string(), spells.clone());
                    }
                    if let Some(fs) = hero.get("fightingStyle") {
                        sheet.custom_flags.insert("fighting_style".to_string(), fs.clone());
                    }
                    let has_explicit_hp = hero["vitals"]
                        .get("hpMax")
                        .and_then(|v| v.as_i64())
                        .map(|v| v > 0)
                        .unwrap_or(false);
                    let hero_lvl = hero["level"]
                        .as_u64()
                        .map(|v| (v as u8).clamp(1, 20))
                        .unwrap_or(effective_starting_level);
                    apply_starting_level_scaling(&mut sheet, &slot.class_name, hero_lvl, !has_explicit_hp);
                    if slot.is_host {
                        apply_premise_homebrews_to_sheet(&mut sheet, &effective_premise);
                    }
                    let _ = entity_store.save_player_entity(&sheet);
                } else {
                    let hero_race = hero["race"].as_str().unwrap_or("Humano").to_string();
                    let mut hero_sheet = WorldEntitySheet::new(
                        &slot.player_id,
                        &slot.player_name,
                        EntityType::Player,
                        &format!(
                            "Herói {} ({}), jogador {}",
                            slot.class_name, hero_race, slot.player_number
                        ),
                    );
                    let mut dnd_stats = EntityDndStats::default();
                    let direct_hp = hero["hp"].as_i64().or_else(|| hero["max_hp"].as_i64());
                    if let Some(hp) = direct_hp {
                        dnd_stats.max_hp = hp as i32;
                        dnd_stats.current_hp = hp as i32;
                    }
                    hero_sheet.dnd_stats = Some(dnd_stats);
                    hero_sheet
                        .custom_flags
                        .insert("class_name".to_string(), json!(slot.class_name));
                    hero_sheet
                        .custom_flags
                        .insert("race".to_string(), json!(hero_race));
                    hero_sheet
                        .custom_flags
                        .insert("level".to_string(), json!(effective_starting_level));
                    hero_sheet
                        .custom_flags
                        .insert("full_sheet".to_string(), hero.clone());
                    apply_starting_level_scaling(
                        &mut hero_sheet,
                        &slot.class_name,
                        effective_starting_level,
                        direct_hp.is_none(),
                    );
                    if slot.is_host {
                        apply_premise_homebrews_to_sheet(&mut hero_sheet, &effective_premise);
                    }
                    let _ = entity_store.save_player_entity(&hero_sheet);
                }
            }
        }

        for (idx, m) in effective_monsters.iter().enumerate() {
            let m_name = m["name"].as_str().unwrap_or("Monstro Homebrew");
            let m_id = format!(
                "custom_boss_{}_{}",
                idx + 1,
                m_name.to_lowercase().replace(' ', "_")
            );
            let m_desc = m["description"]
                .as_str()
                .unwrap_or("Monstro Homebrew da Campanha");
            let mut monster_sheet =
                WorldEntitySheet::new(&m_id, m_name, EntityType::Npc, m_desc);
            let m_hp = m["hp"].as_i64().unwrap_or(100) as i32;
            let m_ac = m["ac"].as_i64().unwrap_or(15) as i32;
            let dnd_stats = EntityDndStats::inferred_for_npc(m_name, m_desc, m_hp, m_ac);
            monster_sheet.dnd_stats = Some(dnd_stats);
            monster_sheet
                .custom_flags
                .insert("is_homebrew_boss".to_string(), json!(true));
            monster_sheet
                .custom_flags
                .insert("homebrew_raw".to_string(), m.clone());
            let _ = entity_store.save_world_entity(&monster_sheet);
        }
    }

    let arc_camp = Arc::new(RwLock::new(campaign));
    state
        .rooms
        .write()
        .await
        .insert(room_code.clone(), arc_camp.clone());
    state
        .campaigns
        .write()
        .await
        .insert(campaign_id.clone(), arc_camp);

    let (tx, _) = broadcast::channel(100);
    state
        .channels
        .write()
        .await
        .insert(room_code.clone(), tx);

    let tokens_charged: i64 = if let (Some(res_id), Some(ref pool)) =
        (token_reservation_id.as_deref(), &state.db)
    {
        if let Err(e) = crate::billing::commit_reservation(pool, res_id).await {
            eprintln!(">>> [BILLING] Aviso ao confirmar reserva {}: {:?}", res_id, e);
        }
        campaign_cost_tokens
    } else {
        0
    };

    println!(
        ">>> [CAMPAIGN] Campanha criada em modo LOBBY! ID: {}, Sala: #{}, Origem: {}, Estilo: {}, Modo: {}, Atos: {}, Tokens: {}",
        campaign_id, room_code, origin, effective_style, effective_mode, target_acts, tokens_charged
    );

    // Importante: nunca expor hidden_skeleton quando origin == "premise" (mantém oculto dos jogadores)
    (
        StatusCode::CREATED,
        Json(json!({
            "status": "lobby",
            "campaign_id": campaign_id,
            "room_code": room_code,
            "title": effective_title,
            "origin": origin,
            "style": effective_style,
            "mode": effective_mode,
            "starting_level": effective_starting_level,
            "target_acts": target_acts,
            "tokens_charged": tokens_charged,
            "world_briefing": world_briefing,
            "player_id": host_id,
            "player_number": 1,
            "player_code": host_code,
            "player_slots": player_slots,
            "lobby_heroes": initial_lobby_heroes,
            "is_host": true,
            "current_act_number": current_act_number,
            "current_act_title": current_act_title,
            "message": "Campanha criada no lobby com Briefing do Mundo pronto."
        })),
    )
}

pub async fn select_lobby_heroes(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<SelectLobbyHeroesRequest>,
) -> (StatusCode, Json<Value>) {
    if req.heroes.is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "status": "error",
                "message": "É necessário selecionar ao menos 1 herói."
            })),
        );
    }

    for h in &req.heroes {
        if h.name.trim().is_empty() || h.class_name.trim().is_empty() {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "message": "Cada herói deve possuir 'name' e 'class_name' não vazios."
                })),
            );
        }
    }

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

    let (mode, updated_heroes, updated_slots, starting_level) = {
        let Some(ref mut manifest) = camp.manifest else {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "status": "error", "message": "Manifesto da campanha ausente" })),
            );
        };

        if manifest.status != "lobby" {
            return (
                StatusCode::CONFLICT,
                Json(json!({
                    "status": "error",
                    "message": format!("Seleção de heróis só é permitida no lobby (status atual: '{}').", manifest.status)
                })),
            );
        }

        let mode = manifest
            .mode
            .clone()
            .unwrap_or_else(|| "solo".to_string());
        let default_owner = req
            .player_id
            .clone()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| manifest.host_player_id.clone());

        let mut next_heroes: Vec<LobbyHeroSelection> = if mode == "solo" {
            if req.heroes.len() > 6 {
                return (
                    StatusCode::BAD_REQUEST,
                    Json(json!({
                        "status": "error",
                        "message": "Limite máximo de 6 heróis no grupo."
                    })),
                );
            }
            req.heroes
                .iter()
                .enumerate()
                .map(|(idx, h)| {
                    let hero_id = h
                        .hero_id
                        .clone()
                        .filter(|s| !s.trim().is_empty())
                        .unwrap_or_else(|| {
                            format!(
                                "hero_{}_{}",
                                idx + 1,
                                &uuid::Uuid::new_v4().to_string()[..6]
                            )
                        });
                    LobbyHeroSelection {
                        hero_id,
                        owner_player_id: default_owner.clone(),
                        name: h.name.clone(),
                        race: h.race.clone(),
                        class_name: h.class_name.clone(),
                        avatar_url: h.avatar_url.clone(),
                        stats: h.stats.clone(),
                    }
                })
                .collect()
        } else {
            // Modo grupo: prepara próxima lista sem mutar manifest antes da validação de limite
            let mut owners_being_updated = std::collections::HashSet::new();
            for h in &req.heroes {
                let owner = h
                    .player_id
                    .clone()
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or_else(|| default_owner.clone());
                owners_being_updated.insert(owner);
            }

            let mut staged: Vec<LobbyHeroSelection> = manifest
                .lobby_heroes
                .iter()
                .filter(|existing| !owners_being_updated.contains(&existing.owner_player_id))
                .cloned()
                .collect();

            let single_hero_per_owner = req.heroes.len() == 1;
            for (idx, h) in req.heroes.iter().enumerate() {
                let owner = h
                    .player_id
                    .clone()
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or_else(|| default_owner.clone());
                let hero_id = h
                    .hero_id
                    .clone()
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or_else(|| {
                        if single_hero_per_owner && !staged.iter().any(|e| e.hero_id == owner) {
                            owner.clone()
                        } else {
                            format!(
                                "hero_{}_{}",
                                idx + 1,
                                &uuid::Uuid::new_v4().to_string()[..6]
                            )
                        }
                    });
                staged.push(LobbyHeroSelection {
                    hero_id,
                    owner_player_id: owner,
                    name: h.name.clone(),
                    race: h.race.clone(),
                    class_name: h.class_name.clone(),
                    avatar_url: h.avatar_url.clone(),
                    stats: h.stats.clone(),
                });
            }

            if staged.len() > 6 {
                return (
                    StatusCode::BAD_REQUEST,
                    Json(json!({
                        "status": "error",
                        "message": "Limite máximo de 6 heróis na sala atingido."
                    })),
                );
            }
            staged
        };

        manifest.lobby_heroes = std::mem::take(&mut next_heroes);

        // Sincroniza player_slots e player_ids preservando player_code existente por hero_id ou owner_player_id
        let existing_codes: std::collections::HashMap<String, String> = manifest
            .player_slots
            .iter()
            .map(|s| (s.player_id.clone(), s.player_code.clone()))
            .collect();

        let mut new_slots = Vec::new();
        let mut new_ids = Vec::new();
        for (idx, hero) in manifest.lobby_heroes.iter().enumerate() {
            let p_code = existing_codes
                .get(&hero.hero_id)
                .or_else(|| existing_codes.get(&hero.owner_player_id))
                .cloned()
                .unwrap_or_else(generate_4letter_player_code);
            new_slots.push(PlayerSlot {
                player_number: idx + 1,
                player_id: hero.hero_id.clone(),
                player_name: hero.name.clone(),
                class_name: hero.class_name.clone(),
                player_code: p_code,
                is_host: hero.owner_player_id == manifest.host_player_id && idx == 0,
            });
            new_ids.push(hero.hero_id.clone());
        }
        manifest.player_slots = new_slots.clone();
        manifest.player_ids = new_ids;

        let starting_level = manifest.starting_level;
        (mode, manifest.lobby_heroes.clone(), new_slots, starting_level)
    };

    let _ = camp.save_manifest();

    // Persiste fichas dos heróis selecionados no EntityStore
    if let Ok(store) = camp.get_entity_store() {
        let _ = store.clear_player_entities();
        for (idx, hero) in updated_heroes.iter().enumerate() {
            let hero_speed = hero
                .stats
                .get("speed")
                .or_else(|| hero.stats.get("speed_ft"))
                .and_then(|v| v.as_u64())
                .filter(|&v| v >= 5 && v <= 120)
                .unwrap_or_else(|| resolve_racial_speed_ft(&hero.race) as u64);
            let hero_level = hero
                .stats
                .get("level")
                .and_then(|v| v.as_u64())
                .map(|v| (v as u8).clamp(1, 20))
                .unwrap_or(starting_level.clamp(1, 20));
            let explicit_hp = hero
                .stats
                .get("hp")
                .or_else(|| hero.stats.get("max_hp"))
                .or_else(|| hero.stats.get("hpMax"))
                .or_else(|| hero.stats.get("vitals").and_then(|v| v.get("hpMax")))
                .and_then(|v| v.as_i64())
                .filter(|&v| v > 0);
            let has_explicit_hp = explicit_hp.is_some();
            let hero_subclass = hero
                .stats
                .get("subclass")
                .and_then(|v| v.as_str())
                .unwrap_or("");
            let mut payload = json!({
                "name": hero.name,
                "race": hero.race,
                "className": hero.class_name,
                "level": hero_level,
                "subclass": hero_subclass,
                "vitals": {
                    "hpMax": explicit_hp.unwrap_or(10),
                    "hpCurrent": explicit_hp.unwrap_or(10),
                    "armorClass": hero.stats.get("ac").or_else(|| hero.stats.get("armor_class")).and_then(|v| v.as_i64()).unwrap_or(14),
                    "speed": hero_speed,
                },
                "abilities": {
                    "strength": hero.stats.get("str").or_else(|| hero.stats.get("STR")).or_else(|| hero.stats.get("strength")).or_else(|| hero.stats.get("ability_scores").and_then(|a| a.get("strength"))).and_then(|v| v.as_i64()).unwrap_or(12),
                    "dexterity": hero.stats.get("dex").or_else(|| hero.stats.get("DEX")).or_else(|| hero.stats.get("dexterity")).or_else(|| hero.stats.get("ability_scores").and_then(|a| a.get("dexterity"))).and_then(|v| v.as_i64()).unwrap_or(12),
                    "constitution": hero.stats.get("con").or_else(|| hero.stats.get("CON")).or_else(|| hero.stats.get("constitution")).or_else(|| hero.stats.get("ability_scores").and_then(|a| a.get("constitution"))).and_then(|v| v.as_i64()).unwrap_or(12),
                    "intelligence": hero.stats.get("int").or_else(|| hero.stats.get("INT")).or_else(|| hero.stats.get("intelligence")).or_else(|| hero.stats.get("ability_scores").and_then(|a| a.get("intelligence"))).and_then(|v| v.as_i64()).unwrap_or(10),
                    "wisdom": hero.stats.get("wis").or_else(|| hero.stats.get("WIS")).or_else(|| hero.stats.get("wisdom")).or_else(|| hero.stats.get("ability_scores").and_then(|a| a.get("wisdom"))).and_then(|v| v.as_i64()).unwrap_or(10),
                    "charisma": hero.stats.get("cha").or_else(|| hero.stats.get("CHA")).or_else(|| hero.stats.get("charisma")).or_else(|| hero.stats.get("ability_scores").and_then(|a| a.get("charisma"))).and_then(|v| v.as_i64()).unwrap_or(10),
                }
            });
            if let Some(slots) = hero.stats.get("spellSlots") {
                payload["spellSlots"] = slots.clone();
            }
            if let Some(skills) = hero.stats.get("skillProficiencies").or_else(|| hero.stats.get("proficient_skills")) {
                payload["skillProficiencies"] = skills.clone();
            }
            if let Some(saves) = hero.stats.get("savingThrowProficiencies") {
                payload["savingThrowProficiencies"] = saves.clone();
            }
            let mut sheet = build_player_entity_from_sheet(&hero.hero_id, idx + 1, &payload);
            if let Some(ref url) = hero.avatar_url {
                sheet
                    .custom_flags
                    .insert("avatar_url".to_string(), json!(url));
            }
            sheet
                .custom_flags
                .insert("owner_player_id".to_string(), json!(hero.owner_player_id));
            sheet
                .custom_flags
                .insert("race".to_string(), json!(hero.race));
            if let Some(features) = hero.stats.get("features") {
                sheet
                    .custom_flags
                    .insert("features".to_string(), features.clone());
            }
            if let Some(spells) = hero.stats.get("spells") {
                sheet
                    .custom_flags
                    .insert("spells".to_string(), spells.clone());
            }
            if let Some(fs) = hero.stats.get("fightingStyle") {
                sheet
                    .custom_flags
                    .insert("fighting_style".to_string(), fs.clone());
            }
            apply_starting_level_scaling(&mut sheet, &hero.class_name, hero_level, !has_explicit_hp);
            let _ = store.save_player_entity(&sheet);
        }
    }

    let lobby_event = json!({
        "type": "LOBBY_UPDATED",
        "campaign_id": campaign_id,
        "room_code": room_code,
        "mode": mode,
        "lobby_heroes": updated_heroes,
        "player_slots": updated_slots,
    });
    broadcast_room_event(&state, &room_code, &lobby_event).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "campaign_id": campaign_id,
            "room_code": room_code,
            "mode": mode,
            "lobby_heroes": updated_heroes,
            "player_slots": updated_slots
        })),
    )
}

pub async fn send_lobby_chat(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<LobbyChatRequest>,
) -> (StatusCode, Json<Value>) {
    if req.text.trim().is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "status": "error", "message": "Mensagem de chat não pode ser vazia." })),
        );
    }

    let camp_arc = match get_or_load_campaign(&state, &campaign_id).await {
        Some(c) => c,
        None => {
            return (
                StatusCode::NOT_FOUND,
                Json(json!({ "status": "error", "message": "Campanha não encontrada" })),
            )
        }
    };
    let room_code = camp_arc.read().await.room_code.clone();

    let chat_msg = json!({
        "type": "LOBBY_CHAT",
        "campaign_id": campaign_id,
        "room_code": room_code,
        "sender_id": req.sender_id,
        "sender_name": req.sender_name,
        "text": req.text,
        "timestamp": chrono::Utc::now().to_rfc3339()
    });

    broadcast_room_event(&state, &room_code, &chat_msg).await;

    (
        StatusCode::OK,
        Json(json!({ "status": "sent", "event": "LOBBY_CHAT" })),
    )
}

pub async fn start_first_scene(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    req_opt: Option<Json<StartFirstSceneRequest>>,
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

    let (
        mut camp_snapshot,
        room_code,
        premise,
        literary_style,
        style,
        title,
        current_act_number,
        current_act_title,
        current_act_synopsis,
        effective_monsters,
        homebrew_bosses,
        lobby_heroes,
        player_ids,
    ) = {
        let camp = camp_arc.read().await;
        if let Err((status, err_json)) = validate_host_or_solo_permission(
            camp.manifest.as_ref(),
            req.player_id.as_deref(),
            req.player_code.as_deref(),
        ) {
            return (status, Json(err_json));
        }

        let room_code = camp.room_code.clone();
        let Some(ref manifest) = camp.manifest else {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "status": "error", "message": "Manifesto da campanha ausente" })),
            );
        };

        if manifest.status != "lobby" {
            return (
                StatusCode::CONFLICT,
                Json(json!({
                    "status": "error",
                    "message": format!("A campanha já foi iniciada ou encerrada (status: '{}').", manifest.status)
                })),
            );
        }

        if manifest.lobby_heroes.is_empty() {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "message": "Selecione ao menos 1 herói no lobby antes de iniciar a primeira cena."
                })),
            );
        }

        let act = manifest.hidden_skeleton.current_act();
        (
            camp.clone(),
            room_code,
            manifest.premise.clone(),
            manifest.literary_style.clone(),
            manifest
                .style
                .clone()
                .unwrap_or_else(|| "balanced".to_string()),
            manifest
                .title
                .clone()
                .unwrap_or_else(|| "A Jornada".to_string()),
            act.map(|a| a.act_number).unwrap_or(1),
            act.map(|a| a.title.clone())
                .unwrap_or_else(|| "Ato I: O Despertar".to_string()),
            act.map(|a| a.synopsis.clone())
                .unwrap_or_else(|| manifest.premise.clone()),
            manifest.custom_monsters.clone(),
            manifest.hidden_skeleton.homebrew_bosses.clone(),
            manifest.lobby_heroes.clone(),
            manifest.player_ids.clone(),
        )
    };

    let localize_class_pt = |c: &str| -> String {
        match c.trim().to_lowercase().as_str() {
            "warlock" => "Bruxo",
            "fighter" => "Guerreiro",
            "wizard" => "Mago",
            "rogue" => "Ladino",
            "cleric" => "Clérigo",
            "barbarian" => "Bárbaro",
            "paladin" => "Paladino",
            "ranger" => "Patrulheiro",
            "bard" => "Bardo",
            "druid" => "Druida",
            "monk" => "Monge",
            "sorcerer" => "Feiticeiro",
            _ => c.trim(),
        }
        .to_string()
    };

    let localize_race_pt = |r: &str| -> String {
        match r.trim().to_lowercase().as_str() {
            "human" => "Humano",
            "elf" => "Elfo",
            "dwarf" => "Anão",
            "halfling" => "Halfling",
            "dragonborn" => "Draconato",
            "gnome" => "Gnomo",
            "half-elf" | "half_elf" => "Meio-Elfo",
            "half-orc" | "half_orc" => "Meio-Orc",
            "tiefling" => "Tiefling",
            _ => r.trim(),
        }
        .to_string()
    };

    let localize_bg_pt = |bg: &str| -> String {
        match bg.trim().to_lowercase().as_str() {
            "acolyte" => "Acólito",
            "charlatan" => "Charlatão",
            "criminal" => "Criminoso",
            "entertainer" => "Artista",
            "folk_hero" | "folk hero" => "Herói do Povo",
            "guild_artisan" | "guild artisan" => "Artesão de Guilda",
            "hermit" => "Eremita",
            "noble" => "Nobre",
            "outlander" => "Forasteiro",
            "sage" => "Sábio",
            "sailor" => "Marinheiro",
            "soldier" => "Soldado",
            "urchin" => "Órfão",
            _ => bg.trim(),
        }
        .to_string()
    };

    let party_names = lobby_heroes
        .iter()
        .map(|h| {
            let race_pt = localize_race_pt(&h.race);
            let class_pt = localize_class_pt(&h.class_name);
            let bg_opt = h
                .stats
                .get("background")
                .and_then(|v| v.as_str())
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(localize_bg_pt);
            let backstory_opt = h
                .stats
                .get("backstory")
                .and_then(|v| v.as_str())
                .map(str::trim)
                .filter(|s| !s.is_empty());
            let mut desc = format!("{} ({} {}", h.name, race_pt, class_pt);
            if let Some(bg) = bg_opt {
                desc.push_str(&format!(", Antecedente: {}", bg));
            }
            if let Some(bs) = backstory_opt {
                let snippet: String = bs.chars().take(240).collect();
                desc.push_str(&format!(" — História: {}", snippet));
            }
            desc.push(')');
            desc
        })
        .collect::<Vec<_>>()
        .join("; ");

    let style_directive = match style.as_str() {
        "roleplay" => "FOCO ROLEPLAY: Priorize diálogo, intriga social, pistas investigativas e tensão diplomática antes de qualquer combate.",
        "combat" => "FOCO COMBATE: Insira os heróis diretamente em um confronto tático imediato com inimigos hostis posicionados no mapa.",
        _ => "FOCO EQUILIBRADO: Combine apresentação atmosférica do conflito, NPCs interativos e ameaça tática iminente.",
    };

    let voice_instruction = crate::llm::build_literary_voice_directive(&literary_style);

    let prologue_system_prompt = format!(
        "Você é um romancista e Mestre de RPG D&D 5e escrevendo o prólogo de abertura de uma campanha. \
Escreva 100% em Português do Brasil (pt-BR), NUNCA misturando palavras em inglês (ex: use 'bruxo' e não 'warlock'). \
{} \
{}",
        voice_instruction, style_directive
    );

    publish_campaign_progress(
        req.progress_job_id.as_deref(),
        25,
        "Helium + DeepSeek escrevendo o prólogo e Cartógrafo montando o mapa em paralelo...",
    );

    let prologue_future = async {
        if state.skeleton_agent.has_llm() {
            let scene_ctx = format!(
                "Campanha: {}\nPremissa (ENREDOS E CENAS-CHAVE OBRIGATÓRIOS — dramatize os acontecimentos centrais diretamente no prólogo quando a premissa pedir, NÃO pule como passado já encerrado): {}\nEstilo literário obrigatório: {} ({})\nFicha dos heróis (considere naturalmente raça, classe, antecedente e história pessoal na ambientação e ritmo quando fizer sentido): {}\nAto 1: {} — {}",
                title, premise, literary_style, style_directive, party_names, current_act_title, current_act_synopsis
            );
            let action_prompt = "Escreva o prólogo de abertura dramatizando os momentos-chave da premissa em cena real (com diálogos e consequências) e inserindo estes heróis no conflito, respeitando rigorosamente o estilo literário pedido e levando em conta quem os personagens são (raça, classe e antecedente).";
            match state
                .orchestrator
                .generate_refined_narrative_with_style(
                    &scene_ctx,
                    action_prompt,
                    None,
                    Some(&literary_style),
                )
                .await
            {
                Ok(polished) if !polished.trim().is_empty() => polished,
                _ => {
                    let prompt = format!("{}\n{}", scene_ctx, action_prompt);
                    crate::llm::generate_text_resilient(
                        &state.skeleton_agent.gemini,
                        state.skeleton_agent.deepseek.as_ref(),
                        &prompt,
                        &prologue_system_prompt,
                    )
                    .await
                    .unwrap_or_else(|_| {
                        format!(
                            "Sob o peso de '{}', os heróis {} cruzam o limiar de '{}' ({}): {}.",
                            title, party_names, current_act_title, premise, current_act_synopsis
                        )
                    })
                }
            }
        } else {
            format!(
                "Sob o peso de '{}', os heróis {} cruzam o limiar de '{}' para enfrentar o conflito que ameaça o reino: {}.",
                title, party_names, current_act_title, premise
            )
        }
    };

    let scene_future = async {
        if state.environment_agent.has_llm() {
            Some(
                generate_and_hydrate_act_scene(
                    &state,
                    &mut camp_snapshot,
                    req.title.clone(),
                    req.location.clone(),
                    Vec::new(),
                )
                .await,
            )
        } else {
            None
        }
    };

    let (dense_prologue, generated_scene_opt) = tokio::join!(prologue_future, scene_future);

    publish_campaign_progress(
        req.progress_job_id.as_deref(),
        90,
        "Prólogo polido e mapa tático prontos! Salvando campanha...",
    );

    camp_snapshot.world_prologue = Some(dense_prologue.clone());
    if let Some(ref mut m) = camp_snapshot.manifest {
        m.world_prologue = Some(dense_prologue.clone());
    }

    if let Ok(mut chronicle) = camp_snapshot.get_chronicle_book() {
        let mut initial_entry = ChronicleEntry::new(
            current_act_number,
            &format!("Prólogo — Ato {}: {}", current_act_number, current_act_title),
            ChronicleEntryType::LiteraryChapter,
            &dense_prologue,
            Vec::new(),
            player_ids,
        );
        let _ = chronicle.append_entry(&mut initial_entry);
    }

    let first_scene = if let Some(sc) = generated_scene_opt {
        sc
    } else {
        let existing_players = camp_snapshot
            .get_entity_store()
            .and_then(|s| s.list_player_entities())
            .unwrap_or_default();

        let mut initial_participants = Vec::new();
        for (i, hero) in lobby_heroes.iter().enumerate() {
            initial_participants.push(build_player_participant(
                &hero.hero_id,
                &hero.name,
                &hero.class_name,
                i,
                &existing_players,
            ));
        }
        if let Some(ref m) = camp_snapshot.manifest {
            let player_conditions = extract_homebrew_player_conditions(m);
            if !player_conditions.is_empty() {
                for p in &mut initial_participants {
                    for cond in &player_conditions {
                        p.add_condition(cond);
                    }
                }
            }
        }

        let scene_title = req.title.clone().unwrap_or_else(|| match style.as_str() {
            "roleplay" => format!("Audiência Sob Suspeita — {}", title),
            "combat" => format!("Vanguarda Sob Fogo — {}", title),
            _ => format!("O Primeiro Limiar — {}", title),
        });
        let scene_location = req.location.clone().unwrap_or_else(|| match style.as_str() {
            "roleplay" => "Salão dos Sussurros".to_string(),
            "combat" => "Ponte de Ferro da Fronteira".to_string(),
            _ => "Encruzilhada das Cinzas".to_string(),
        });
        let objectives = match style.as_str() {
            "roleplay" => vec![
                SceneObjective {
                    id: "obj_rp_1".to_string(),
                    description: "Interrogar os representantes locais e descobrir quem oculta a verdade.".to_string(),
                    completed: false,
                    completion_trigger: None,
                },
                SceneObjective {
                    id: "obj_rp_2".to_string(),
                    description: "Forjar uma aliança antes que o conselho se dissolva.".to_string(),
                    completed: false,
                    completion_trigger: None,
                },
            ],
            "combat" => vec![
                SceneObjective {
                    id: "obj_cmb_1".to_string(),
                    description: "Derrotar os batedores hostis que bloqueiam o avanço do grupo.".to_string(),
                    completed: false,
                    completion_trigger: None,
                },
                SceneObjective {
                    id: "obj_cmb_2".to_string(),
                    description: "Garantir a posição estratégica na linha de frente.".to_string(),
                    completed: false,
                    completion_trigger: None,
                },
            ],
            _ => vec![
                SceneObjective {
                    id: "obj_bal_1".to_string(),
                    description: "Investigar o foco do conflito e proteger os aliados presentes.".to_string(),
                    completed: false,
                    completion_trigger: None,
                },
                SceneObjective {
                    id: "obj_bal_2".to_string(),
                    description: "Neutralizar a ameaça imediata ou negociar uma saída.".to_string(),
                    completed: false,
                    completion_trigger: None,
                },
            ],
        };
        let mut s = LivingScene::new(
            &campaign_id,
            &scene_title,
            &scene_location,
            current_act_number,
            objectives,
            initial_participants,
        );
        if style == "roleplay" {
            s.in_combat = false;
        }
        s.active_npcs = match style.as_str() {
            "roleplay" => vec!["Emissário da Corte".to_string(), "Informante Encapuzado".to_string()],
            "combat" => vec!["Sentinela Hostil".to_string(), "Capitão Invasor".to_string()],
            _ => vec!["Batedor da Fronteira".to_string(), "Mercenário Sombrio".to_string()],
        };
        s.opening_narration = Some(match style.as_str() {
            "roleplay" => format!(
                "{} adentram o {} sob olhares atentos. Conversas cessam subitamente enquanto segredos e alianças aguardam a primeira palavra.",
                party_names, scene_location
            ),
            "combat" => format!(
                "{} avançam sobre {} quando o aço ecoa à frente! Inimigos posicionados preparam o primeiro ataque.",
                party_names, scene_location
            ),
            _ => format!(
                "{} chegam a {} diante dos sinais claros do conflito. Aliados incertos e perigos ocultos aguardam o próximo passo.",
                party_names, scene_location
            ),
        });

        let world_entities = camp_snapshot
            .get_entity_store()
            .and_then(|st| st.list_world_entities())
            .unwrap_or_default();

        let scene_tag: String = s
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
            &s.active_npcs,
            current_act_number,
            &effective_monsters,
            &homebrew_bosses,
            &world_entities,
            Some(style.as_str()),
            Some(scene_tag.as_str()),
        );
        s.participants.extend(npc_participants);
        ensure_tactical_scene_hydrated_with_context(
            &mut s,
            &existing_players,
            Some(style.as_str()),
            &effective_monsters,
            &homebrew_bosses,
        );
        camp_snapshot.active_scene = Some(s);
        hydrate_campaign_active_scene(&mut camp_snapshot);
        camp_snapshot.active_scene.clone().unwrap()
    };

    let committed_scene = {
        let mut camp = camp_arc.write().await;
        camp.world_prologue = Some(dense_prologue.clone());
        if let Some(ref mut m) = camp.manifest {
            m.world_prologue = Some(dense_prologue.clone());
            m.status = "active".to_string();
        }
        camp.active_scene = Some(first_scene.clone());
        hydrate_campaign_active_scene(&mut camp);
        let committed = camp.active_scene.clone().unwrap();
        let _ = camp.save_manifest();
        let _ = camp.save_active_scene();
        committed
    };

    let start_event = json!({
        "type": "SCENE_STARTED",
        "campaign_id": campaign_id,
        "room_code": room_code,
        "style": style,
        "scene": committed_scene,
    });
    broadcast_room_event(&state, &room_code, &start_event).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "active",
            "campaign_id": campaign_id,
            "room_code": room_code,
            "style": style,
            "world_prologue": dense_prologue,
            "scene": committed_scene
        })),
    )
}

pub async fn conclude_campaign(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    req_opt: Option<Json<ConcludeCampaignRequest>>,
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

    let (room_code, title, premise, skeleton_summary, player_ids, chronicle_entries, chronicle_digest) = {
        let camp = camp_arc.read().await;
        if let Err((status, err_json)) = validate_host_or_solo_permission(
            camp.manifest.as_ref(),
            req.player_id.as_deref(),
            req.player_code.as_deref(),
        ) {
            return (status, Json(err_json));
        }

        let room_code = camp.room_code.clone();
        let Some(ref manifest) = camp.manifest else {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "status": "error", "message": "Manifesto da campanha ausente" })),
            );
        };

        if manifest.status == "concluded" {
            return (
                StatusCode::CONFLICT,
                Json(json!({
                    "status": "error",
                    "message": "Esta campanha já foi concluída."
                })),
            );
        }

        let acts_summary = manifest
            .hidden_skeleton
            .expected_acts
            .iter()
            .map(|a| format!("Ato {}: {} ({})", a.act_number, a.title, if a.completed { "concluído" } else { "em aberto" }))
            .collect::<Vec<_>>()
            .join("; ");

        let entries = camp
            .get_chronicle_book()
            .and_then(|b| b.get_all_entries())
            .unwrap_or_default();
        let digest = entries
            .iter()
            .map(|e| format!("- {}: {}", e.scene_title, e.narrative_prose.chars().take(180).collect::<String>()))
            .collect::<Vec<_>>()
            .join("\n");

        (
            room_code,
            manifest
                .title
                .clone()
                .unwrap_or_else(|| "Crônica".to_string()),
            manifest.premise.clone(),
            acts_summary,
            manifest.player_ids.clone(),
            entries,
            digest,
        )
    };

    let notes_text = req.final_notes.unwrap_or_default();
    let has_any_llm = state.skeleton_agent.has_llm()
        || crate::llm::is_configured_api_key(&state.orchestrator.deepseek.api_key);
    let epilogue = if has_any_llm {
        let context = format!(
            "Campanha: {}\nPremissa: {}\nAtos do Esqueleto: {}\nCrônica:\n{}\nNotas finais: {}",
            title, premise, skeleton_summary, chronicle_digest, notes_text
        );
        state
            .orchestrator
            .generate_refined_narrative(
                &context,
                "Escreva o epílogo definitivo e emocionante desta campanha de RPG D&D 5e.",
            )
            .await
            .unwrap_or_else(|_| {
                format!(
                    "Epílogo de '{}': Após atravessarem os desafios de {} ({}), os feitos registrados na crônica ecoam pelas eras. {}",
                    title, premise, skeleton_summary, notes_text
                )
            })
    } else {
        format!(
            "Epílogo de '{}': Após atravessarem os desafios de {} ({}), os feitos registrados ao longo de {} capítulo(s) na crônica selam o destino do reino. {}",
            title,
            premise,
            skeleton_summary,
            chronicle_entries.len(),
            notes_text
        )
    };

    let total_entries = {
        let mut camp = camp_arc.write().await;
        let mut count = chronicle_entries.len();
        if let Ok(mut chronicle) = camp.get_chronicle_book() {
            let mut epilogue_entry = ChronicleEntry::new(
                999,
                "Epílogo — O Desfecho da Jornada",
                ChronicleEntryType::LiteraryChapter,
                &epilogue,
                Vec::new(),
                player_ids,
            );
            if chronicle.append_entry(&mut epilogue_entry).is_ok() {
                count += 1;
            }
        }

        if let Some(ref mut manifest) = camp.manifest {
            manifest.status = "concluded".to_string();
            manifest.epilogue = Some(epilogue.clone());
        }
        camp.active_scene = None;
        let _ = camp.save_manifest();
        let _ = camp.save_active_scene();
        count
    };

    let conclude_event = json!({
        "type": "CAMPAIGN_CONCLUDED",
        "campaign_id": campaign_id,
        "room_code": room_code,
        "epilogue": epilogue,
    });
    broadcast_room_event(&state, &room_code, &conclude_event).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "concluded",
            "campaign_id": campaign_id,
            "room_code": room_code,
            "epilogue": epilogue,
            "chronicle_entries_count": total_entries
        })),
    )
}

pub async fn join_campaign(
    State(state): State<ServerState>,
    Json(req): Json<JoinCampaignRequest>,
) -> (StatusCode, Json<Value>) {
    let req_room_code = req.room_code.trim().to_uppercase();

    let mut campaign_arc = if let Some(ref req_camp_id) = req.campaign_id {
        get_or_load_campaign(&state, req_camp_id).await
    } else {
        None
    };

    if campaign_arc.is_none() {
        campaign_arc = get_or_load_campaign_by_room(&state, &req_room_code).await;
    }

    let campaign_arc = match campaign_arc {
        Some(c) => c,
        None => {
            return (
                StatusCode::NOT_FOUND,
                Json(json!({
                    "status": "error",
                    "message": format!("Campanha ou código de sala '{}' não encontrado", req_room_code)
                })),
            )
        }
    };

    let mut camp = campaign_arc.write().await;

    if let Some(ref req_camp_id) = req.campaign_id {
        if camp.campaign_id != *req_camp_id {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "status": "error",
                    "message": "O UUID da campanha informado não confere com o código da sala."
                })),
            );
        }
    }

    let campaign_id = camp.campaign_id.clone();
    let room_code = camp.room_code.clone();

    if let Some(ref code) = req.player_code {
        let clean_code = code.trim().to_uppercase();
        let existing_slot = camp.manifest.as_ref().and_then(|m| {
            m.player_slots.iter().find(|s| s.player_code.to_uppercase() == clean_code).cloned()
        });
        if let Some(slot_clone) = existing_slot {
            let all_slots = camp.manifest.as_ref().map(|m| m.player_slots.clone()).unwrap_or_default();
            return (
                StatusCode::OK,
                Json(json!({
                    "status": "rejoined",
                    "campaign_id": campaign_id,
                    "room_code": room_code,
                    "player_id": slot_clone.player_id,
                    "player_number": slot_clone.player_number,
                    "player_code": slot_clone.player_code,
                    "player_slots": all_slots,
                    "is_host": slot_clone.is_host,
                    "message": format!("Reconexão bem-sucedida como Jogador #{} ({}).", slot_clone.player_number, slot_clone.player_name)
                })),
            );
        }
    }

    let is_single_term = req.is_single_terminal.unwrap_or(false);
    if let Some(ref m) = camp.manifest {
        if !m.player_slots.is_empty() && (is_single_term || m.player_slots.len() >= 6) {
            let first_slot = m.player_slots[0].clone();
            let all_slots = m.player_slots.clone();
            return (
                StatusCode::OK,
                Json(json!({
                    "status": "rejoined",
                    "campaign_id": campaign_id,
                    "room_code": room_code,
                    "player_id": first_slot.player_id,
                    "player_number": first_slot.player_number,
                    "player_code": first_slot.player_code,
                    "player_slots": all_slots,
                    "is_host": first_slot.is_host,
                    "message": format!("Retomando sessão na sala #{} como Jogador #{} ({}).", room_code, first_slot.player_number, first_slot.player_name)
                })),
            );
        }
    }

    let (next_player_number, new_player_id, new_player_code, all_slots, starting_level) = {
        let m = match camp.manifest.as_mut() {
            Some(m) => m,
            None => {
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({ "status": "error", "message": "Manifesto da campanha não encontrado" })),
                )
            }
        };

        if m.player_slots.len() >= 6 {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": "Sala cheia (capacidade máxima de 6 jogadores atingida)" })),
            );
        }

        let next_player_number = m.player_slots.len() + 1;
        let new_player_id = format!("player_guest_{}_{}", next_player_number, uuid::Uuid::new_v4().to_string()[..6].to_string());
        let new_player_code = generate_4letter_player_code();

        let new_slot = PlayerSlot {
            player_number: next_player_number,
            player_id: new_player_id.clone(),
            player_name: req.player_name.clone(),
            class_name: req.class_name.clone(),
            player_code: new_player_code.clone(),
            is_host: false,
        };

        m.player_slots.push(new_slot);
        m.player_ids.push(new_player_id.clone());
        (next_player_number, new_player_id, new_player_code, m.player_slots.clone(), m.starting_level.clamp(1, 20))
    };

    let _ = camp.save_manifest();

    if let Ok(store) = camp.get_entity_store() {
        let mut player_sheet = WorldEntitySheet::new(
            &new_player_id,
            &req.player_name,
            EntityType::Player,
            &format!("Jogador #{} ({})", next_player_number, req.class_name),
        );
        player_sheet.dnd_stats = Some(EntityDndStats::default());
        player_sheet
            .custom_flags
            .insert("class_name".to_string(), json!(req.class_name));
        apply_starting_level_scaling(&mut player_sheet, &req.class_name, starting_level, true);
        let _ = store.save_player_entity(&player_sheet);
    }

    let total_players = all_slots.len();

    let joined_event = json!({
        "type": "PLAYER_JOINED",
        "player_id": new_player_id,
        "player_number": next_player_number,
        "player_name": req.player_name,
        "class_name": req.class_name,
        "total_players": total_players,
        "player_slots": all_slots
    });
    broadcast_room_event(&state, &room_code, &joined_event).await;

    (
        StatusCode::OK,
        Json(json!({
            "status": "joined",
            "campaign_id": campaign_id,
            "room_code": room_code,
            "player_id": new_player_id,
            "player_number": next_player_number,
            "player_code": new_player_code,
            "player_slots": all_slots,
            "is_host": false,
            "message": format!("Bem-vindo à sala! Você é o Jogador #{} ({}) com código de acesso: {}.", next_player_number, req.player_name, new_player_code)
        })),
    )
}

pub async fn get_campaign_slots(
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
    let slots = camp.manifest.as_ref().map(|m| m.player_slots.clone()).unwrap_or_default();
    (
        StatusCode::OK,
        Json(json!({
            "campaign_id": camp.campaign_id,
            "room_code": camp.room_code,
            "player_slots": slots
        })),
    )
}

pub async fn add_local_player(
    State(state): State<ServerState>,
    Json(req): Json<AddLocalPlayerRequest>,
) -> (StatusCode, Json<Value>) {
    let camp_arc = match get_or_load_campaign(&state, &req.campaign_id).await {
        Some(c) => c,
        None => {
            return (
                StatusCode::NOT_FOUND,
                Json(json!({ "status": "error", "message": "Campanha não encontrada" })),
            )
        }
    };

    let mut camp = camp_arc.write().await;
    let campaign_id = camp.campaign_id.clone();
    let room_code = camp.room_code.clone();

    let (player_num, new_id, new_code, all_slots, starting_level) = {
        let m = match camp.manifest.as_mut() {
            Some(m) => m,
            None => {
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({ "status": "error", "message": "Manifesto ausente" })),
                )
            }
        };

        if m.player_slots.len() >= 6 {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "status": "error", "message": "Limite de 6 jogadores no terminal atingido" })),
            );
        }

        let player_num = m.player_slots.len() + 1;
        let new_id = format!("player_local_{}_{}", player_num, uuid::Uuid::new_v4().to_string()[..6].to_string());
        let new_code = generate_4letter_player_code();

        let slot = PlayerSlot {
            player_number: player_num,
            player_id: new_id.clone(),
            player_name: req.player_name.clone(),
            class_name: req.class_name.clone(),
            player_code: new_code.clone(),
            is_host: false,
        };

        m.player_slots.push(slot);
        m.player_ids.push(new_id.clone());
        (player_num, new_id, new_code, m.player_slots.clone(), m.starting_level.clamp(1, 20))
    };

    let _ = camp.save_manifest();

    if let Ok(store) = camp.get_entity_store() {
        let mut player_sheet = WorldEntitySheet::new(
            &new_id,
            &req.player_name,
            EntityType::Player,
            &format!("Jogador local #{}: {}", player_num, req.class_name),
        );
        player_sheet.dnd_stats = Some(EntityDndStats::default());
        player_sheet
            .custom_flags
            .insert("class_name".to_string(), json!(req.class_name));
        apply_starting_level_scaling(&mut player_sheet, &req.class_name, starting_level, true);
        let _ = store.save_player_entity(&player_sheet);
    }

    (
        StatusCode::CREATED,
        Json(json!({
            "status": "created",
            "campaign_id": campaign_id,
            "room_code": room_code,
            "player_id": new_id,
            "player_number": player_num,
            "player_code": new_code,
            "player_slots": all_slots
        })),
    )
}

pub async fn get_campaign_state(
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

    {
        let mut camp_w = camp_arc.write().await;
        hydrate_campaign_active_scene(&mut camp_w);
    }

    let camp = camp_arc.read().await;
    let manifest = camp.manifest.as_ref();

    let current_act_title = manifest
        .and_then(|m| m.hidden_skeleton.current_act())
        .map(|a| a.title.clone())
        .unwrap_or_else(|| "Ato Inicial".to_string());

    let act_number = manifest
        .and_then(|m| m.hidden_skeleton.current_act())
        .map(|a| a.act_number)
        .unwrap_or(1);

    let world_prologue = camp
        .world_prologue
        .clone()
        .or_else(|| manifest.and_then(|m| m.world_prologue.clone()))
        .or_else(|| {
            camp.get_chronicle_book()
                .ok()
                .and_then(|book| book.get_all_entries().ok())
                .and_then(|entries| {
                    entries
                        .into_iter()
                        .find(|e| e.scene_title.to_lowercase().contains("prólogo"))
                        .map(|e| e.narrative_prose)
                })
        });

    let player_entities = camp
        .get_entity_store()
        .and_then(|s| s.list_player_entities())
        .unwrap_or_default();

    let status_str = manifest
        .map(|m| m.status.as_str())
        .unwrap_or("lobby");
    let total_acts = manifest
        .map(|m| m.hidden_skeleton.expected_acts.len())
        .unwrap_or(0);
    let completed_acts_count = manifest
        .map(|m| m.hidden_skeleton.completed_acts_count())
        .unwrap_or(0);
    let all_acts_completed = manifest
        .map(|m| m.hidden_skeleton.all_acts_completed())
        .unwrap_or(false);
    let progress_pct = manifest
        .map(|m| m.hidden_skeleton.progress_pct(status_str))
        .unwrap_or(0);
    let awaiting_next_scene = status_str == "active" && camp.active_scene.is_none();

    let last_chronicle_chapter = if awaiting_next_scene {
        camp.get_chronicle_book()
            .ok()
            .and_then(|book| book.get_all_entries().ok())
            .and_then(|entries| {
                entries
                    .into_iter()
                    .rev()
                    .find(|e| {
                        matches!(
                            e.entry_type,
                            ChronicleEntryType::LiteraryChapter
                                | ChronicleEntryType::LivingSceneSummary
                        )
                    })
                    .map(|e| {
                        json!({
                            "event_id": e.event_id,
                            "chapter": e.chapter,
                            "scene_title": e.scene_title,
                            "narrative_prose": e.narrative_prose,
                        })
                    })
            })
    } else {
        None
    };

    (
        StatusCode::OK,
        Json(json!({
            "campaign_id": camp.campaign_id,
            "room_code": camp.room_code,
            "title": manifest.and_then(|m| m.title.clone()).unwrap_or_else(|| "Crônica sem Título".to_string()),
            "origin": manifest.and_then(|m| m.origin.clone()).unwrap_or_else(|| "premise".to_string()),
            "style": manifest.and_then(|m| m.style.clone()).unwrap_or_else(|| "balanced".to_string()),
            "mode": manifest.and_then(|m| m.mode.clone()).unwrap_or_else(|| "solo".to_string()),
            "starting_level": manifest.map(|m| m.starting_level).unwrap_or(1),
            "subclass_overrides": manifest.map(|m| crate::llm::campaign_presets::CampaignPresets::get_subclass_overrides(&m.premise.to_lowercase())).unwrap_or_default(),
            "status": status_str,
            "world_briefing": manifest.and_then(|m| m.world_briefing.clone()),
            "lobby_heroes": manifest.map(|m| m.lobby_heroes.clone()).unwrap_or_default(),
            "epilogue": manifest.and_then(|m| m.epilogue.clone()),
            "premise": manifest.map(|m| m.premise.clone()).unwrap_or_default(),
            "literary_style": manifest.map(|m| m.literary_style.clone()).unwrap_or_default(),
            "host_player_id": manifest.map(|m| m.host_player_id.clone()).unwrap_or_default(),
            "player_ids": manifest.map(|m| m.player_ids.clone()).unwrap_or_default(),
            "current_act_number": act_number,
            "current_act_title": current_act_title,
            "total_acts": total_acts,
            "completed_acts_count": completed_acts_count,
            "all_acts_completed": all_acts_completed,
            "progress_pct": progress_pct,
            "awaiting_next_scene": awaiting_next_scene,
            "last_chronicle_chapter": last_chronicle_chapter,
            "world_prologue": world_prologue,
            "active_scene": camp.active_scene,
            "player_entities": player_entities,
        })),
    )
}

pub async fn get_campaign_chronicle(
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
    let entries = match camp.get_chronicle_book() {
        Ok(book) => book.get_all_entries().unwrap_or_default(),
        Err(_) => Vec::new(),
    };

    (StatusCode::OK, Json(json!({ "entries": entries })))
}

pub async fn get_campaign_entities(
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
    let world_entities = camp.get_entity_store().and_then(|s| s.list_world_entities()).unwrap_or_default();
    let player_entities = camp.get_entity_store().and_then(|s| s.list_player_entities()).unwrap_or_default();

    (
        StatusCode::OK,
        Json(json!({
            "world_entities": world_entities,
            "player_entities": player_entities
        })),
    )
}

pub async fn sync_campaign_party(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<SyncPartyRequest>,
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

    let mut updated_slots = Vec::new();
    let mut updated_ids = Vec::new();
    let existing_slots = camp
        .manifest
        .as_ref()
        .map(|m| m.player_slots.clone())
        .unwrap_or_default();

    for (idx, hero) in req.party.iter().enumerate() {
        let player_num = idx + 1;
        let hero_name = hero["name"].as_str().unwrap_or("Aventureiro").to_string();
        let hero_class = hero["class"]
            .as_str()
            .or_else(|| hero["className"].as_str())
            .or_else(|| hero["class_name"].as_str())
            .or_else(|| hero["character_class"].as_str())
            .filter(|s| !s.trim().is_empty())
            .or_else(|| {
                existing_slots
                    .get(idx)
                    .map(|s| s.class_name.as_str())
                    .filter(|s| !s.trim().is_empty())
            })
            .unwrap_or("Fighter")
            .to_string();

        let (player_id, player_code, is_host) = if let Some(existing) = existing_slots.get(idx) {
            (
                existing.player_id.clone(),
                existing.player_code.clone(),
                existing.is_host,
            )
        } else {
            let new_id = format!(
                "player_{}_{}",
                player_num,
                uuid::Uuid::new_v4().to_string()[..6].to_string()
            );
            let new_code = generate_4letter_player_code();
            (new_id, new_code, idx == 0)
        };

        updated_slots.push(PlayerSlot {
            player_number: player_num,
            player_id: player_id.clone(),
            player_name: hero_name,
            class_name: hero_class,
            player_code,
            is_host,
        });
        updated_ids.push(player_id);
    }

    let starting_level = if let Some(ref mut m) = camp.manifest {
        if !updated_ids.is_empty() {
            m.host_player_id = updated_ids[0].clone();
            m.player_ids = updated_ids.clone();
            m.player_slots = updated_slots.clone();
        }
        m.starting_level.clamp(1, 20)
    } else {
        1
    };
    let _ = camp.save_manifest();

    let mut saved_entities = Vec::new();
    if let Ok(store) = camp.get_entity_store() {
        let _ = store.clear_player_entities();
        for (idx, hero) in req.party.iter().enumerate() {
            let slot = &updated_slots[idx];
            let mut sheet = build_player_entity_from_sheet(&slot.player_id, slot.player_number, hero);
            let has_explicit_hp = hero["vitals"]
                .get("hpMax")
                .and_then(|v| v.as_i64())
                .map(|v| v > 0)
                .unwrap_or(false);
            let hero_lvl = hero["level"]
                .as_u64()
                .map(|v| (v as u8).clamp(1, 20))
                .unwrap_or(starting_level);
            apply_starting_level_scaling(&mut sheet, &slot.class_name, hero_lvl, !has_explicit_hp);
            let _ = store.save_player_entity(&sheet);
            saved_entities.push(sheet);
        }
    }

    if let Some(ref mut scene) = camp.active_scene {
        let mut player_participants: Vec<crate::narrative::living_scene::TurnParticipant> = Vec::new();
        for (idx, slot) in updated_slots.iter().enumerate() {
            let mut built = build_player_participant(
                &slot.player_id,
                &slot.player_name,
                &slot.class_name,
                idx,
                &saved_entities,
            );
            if let Some(prev) = scene.participants.iter().find(|p| p.id == slot.player_id) {
                if prev.initiative_roll > 0 {
                    built.initiative_roll = prev.initiative_roll;
                    built.initiative = built.initiative_roll + built.initiative_modifier;
                }
                if let Some((px, py)) = prev.position {
                    if px >= 5.0 && py >= 4.0 {
                        built.position = Some((px, py));
                    }
                }
            }
            player_participants.push(built);
        }
        let non_players: Vec<crate::narrative::living_scene::TurnParticipant> = scene
            .participants
            .iter()
            .filter(|p| !p.is_player)
            .cloned()
            .collect();
        let mut combined = player_participants;
        combined.extend(non_players);
        combined.sort_by(|a, b| b.initiative.cmp(&a.initiative));
        scene.participants = combined;
        ensure_tactical_scene_hydrated(scene, &saved_entities);
        let _ = camp.save_active_scene();
    }
    drop(camp);

    let sync_event = json!({
        "type": "PARTY_SYNCED",
        "player_slots": updated_slots,
        "player_entities": saved_entities
    });
    broadcast_room_event(&state, &room_code, &sync_event).await;

    println!(
        ">>> [BACKEND] Party sincronizada na campanha {}: {} herói(s)",
        campaign_id,
        updated_slots.len()
    );

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "campaign_id": campaign_id,
            "player_slots": updated_slots,
            "player_entities": saved_entities
        })),
    )
}

pub async fn delete_saved_campaign(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    let dir = format!("data/campaigns/{}", campaign_id);
    let path = std::path::Path::new(&dir);

    let room_code = {
        let mut campaigns = state.campaigns.write().await;
        if let Some(camp_arc) = campaigns.remove(&campaign_id) {
            let camp = camp_arc.read().await;
            Some(camp.room_code.clone())
        } else {
            None
        }
    };

    if let Some(ref r_code) = room_code {
        state.rooms.write().await.remove(r_code);
        state.channels.write().await.remove(r_code);
    }

    if path.exists() {
        if let Err(e) = std::fs::remove_dir_all(&dir) {
            eprintln!("[CAMPAIGN_DELETE] Erro ao remover diretório {}: {}", dir, e);
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "status": "error", "message": format!("Erro ao excluir pasta da campanha: {}", e) })),
            );
        }
    } else if room_code.is_none() {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({ "status": "error", "message": "Campanha não encontrada" })),
        );
    }

    let fb = crate::firebase::FirebaseClient::global();
    if fb.config.is_firestore_enabled() {
        if let Err(err) = fb.firestore_delete("campaigns", &campaign_id).await {
            eprintln!(">>> [CAMPAIGNS:FIRESTORE] Falha ao remover campanha {campaign_id}: {err}");
        }
    }

    println!(">>> [CAMPAIGN] Campanha excluída permanentemente: ID={}", campaign_id);

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "campaign_id": campaign_id,
            "message": "Campanha excluída permanentemente com sucesso."
        })),
    )
}

pub async fn list_saved_campaigns(
    headers: HeaderMap,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    let auth_user_opt = if let Some(token) = extract_bearer_token(&headers) {
        state.user_store.get_user_by_token(&token).await
    } else {
        None
    };

    let dir = "data/campaigns";
    let _ = std::fs::create_dir_all(dir);

    let mut list = Vec::new();
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            if entry.path().is_dir() {
                let camp_id = entry.file_name().to_string_lossy().to_string();
                let manifest_path = format!("{}/{}/manifest.json", dir, camp_id);
                if let Ok(content) = std::fs::read_to_string(&manifest_path) {
                    if let Ok(manifest) = serde_json::from_str::<CampaignManifest>(&content) {
                        let visible_to_caller = match auth_user_opt.as_ref() {
                            Some(user) => {
                                manifest.owner_user_id.as_deref() == Some(user.id.as_str())
                                    || manifest.member_user_ids.iter().any(|id| id == &user.id)
                            }
                            None => manifest.owner_user_id.is_none(),
                        };
                        if !visible_to_caller {
                            continue;
                        }

                        let active_scene_path = format!("{}/{}/active_scene.json", dir, camp_id);
                        let has_active_scene = std::path::Path::new(&active_scene_path).exists();
                        let progress_pct = manifest.hidden_skeleton.progress_pct(&manifest.status);
                        let act_number = manifest
                            .hidden_skeleton
                            .current_act()
                            .map(|a| a.act_number)
                            .unwrap_or(1);
                        let act_title = manifest
                            .hidden_skeleton
                            .current_act()
                            .map(|a| a.title.clone())
                            .unwrap_or_else(|| "Ato I".to_string());
                        let title = manifest
                            .title
                            .clone()
                            .filter(|s| !s.trim().is_empty())
                            .unwrap_or_else(|| {
                                manifest
                                    .premise
                                    .lines()
                                    .next()
                                    .unwrap_or("Crônica sem Título")
                                    .chars()
                                    .take(60)
                                    .collect()
                            });
                        let style = manifest
                            .style
                            .clone()
                            .unwrap_or_else(|| "balanced".to_string());
                        let mode = manifest
                            .mode
                            .clone()
                            .unwrap_or_else(|| {
                                if manifest.player_ids.len() > 1 {
                                    "group".to_string()
                                } else {
                                    "solo".to_string()
                                }
                            });
                        let briefing = manifest.world_briefing.clone().unwrap_or_else(|| {
                            build_world_briefing(
                                &title,
                                &manifest.premise,
                                &manifest.literary_style,
                                &style,
                                None,
                                None,
                            )
                        });

                        list.push(json!({
                            "id": manifest.campaign_id,
                            "campaign_id": manifest.campaign_id,
                            "title": title,
                            "style": style,
                            "mode": mode,
                            "status": manifest.status,
                            "room_code": manifest.room_code,
                            "world_briefing": briefing,
                            "progress_pct": progress_pct,
                            "current_act": {
                                "act_number": act_number,
                                "title": act_title,
                            },
                            "premise": manifest.premise,
                            "literary_style": manifest.literary_style,
                            "current_act_number": act_number,
                            "current_act_title": act_title,
                            "owner_user_id": manifest.owner_user_id,
                            "player_ids": manifest.player_ids,
                            "created_at": manifest.created_at,
                            "has_active_scene": has_active_scene
                        }));
                    }
                }
            }
        }
    }

    (StatusCode::OK, Json(json!({ "campaigns": list })))
}

pub async fn export_campaign_bundle(
    Path(campaign_id): Path<String>,
    State(_state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    let dir = format!("data/campaigns/{}", campaign_id);
    let manifest_path = format!("{}/manifest.json", dir);

    let manifest = match std::fs::read_to_string(&manifest_path) {
        Ok(c) => match serde_json::from_str::<Value>(&c) {
            Ok(v) => v,
            Err(_) => return (StatusCode::NOT_FOUND, Json(json!({ "status": "error", "message": "Manifesto inválido" }))),
        },
        Err(_) => return (StatusCode::NOT_FOUND, Json(json!({ "status": "error", "message": "Campanha não encontrada" }))),
    };

    let active_scene = std::fs::read_to_string(format!("{}/active_scene.json", dir))
        .ok()
        .and_then(|c| serde_json::from_str::<Value>(&c).ok());

    let mut chronicle_entries = Vec::new();
    if let Ok(c) = std::fs::read_to_string(format!("{}/chronicle_log.jsonl", dir)) {
        for line in c.lines() {
            if let Ok(entry) = serde_json::from_str::<Value>(line) {
                chronicle_entries.push(entry);
            }
        }
    }

    let mut players = Vec::new();
    let players_dir = format!("{}/entities/players", dir);
    if let Ok(entries) = std::fs::read_dir(&players_dir) {
        for entry in entries.flatten() {
            if let Ok(c) = std::fs::read_to_string(entry.path()) {
                if let Ok(val) = serde_json::from_str::<Value>(&c) {
                    players.push(val);
                }
            }
        }
    }

    let mut world_entities = Vec::new();
    let world_dir = format!("{}/entities/world", dir);
    if let Ok(entries) = std::fs::read_dir(&world_dir) {
        for entry in entries.flatten() {
            if let Ok(c) = std::fs::read_to_string(entry.path()) {
                if let Ok(val) = serde_json::from_str::<Value>(&c) {
                    world_entities.push(val);
                }
            }
        }
    }

    let bundle = json!({
        "format": "rpg_engine_campaign_backup_v1",
        "exported_at": chrono::Utc::now().to_rfc3339(),
        "campaign_id": campaign_id,
        "manifest": manifest,
        "active_scene": active_scene,
        "chronicle_entries": chronicle_entries,
        "players": players,
        "world_entities": world_entities
    });

    (StatusCode::OK, Json(bundle))
}

pub async fn import_campaign_bundle(
    State(state): State<ServerState>,
    Json(bundle): Json<Value>,
) -> (StatusCode, Json<Value>) {
    let manifest_val = if bundle.get("manifest").is_some() {
        &bundle["manifest"]
    } else if bundle.get("campaign_id").is_some() || bundle.get("premise").is_some() {
        &bundle
    } else {
        return (StatusCode::BAD_REQUEST, Json(json!({ "status": "error", "message": "Arquivo de backup inválido: falta manifesto ou identificador da campanha" })));
    };

    let campaign_id = manifest_val["campaign_id"]
        .as_str()
        .map(|s| s.to_string())
        .unwrap_or_else(|| uuid::Uuid::new_v4().to_string());

    let room_code = manifest_val["room_code"]
        .as_str()
        .map(|s| s.to_string())
        .unwrap_or_else(|| {
            use rand::Rng;
            let mut rng = rand::thread_rng();
            format!("{:04}", rng.gen_range(1000..9999))
        });

    let base_dir = format!("data/campaigns/{}", campaign_id);
    let players_dir = format!("{}/entities/players", base_dir);
    let world_dir = format!("{}/entities/world", base_dir);

    if let Err(e) = std::fs::create_dir_all(&players_dir) {
        return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "status": "error", "message": e.to_string() })));
    }
    if let Err(e) = std::fs::create_dir_all(&world_dir) {
        return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "status": "error", "message": e.to_string() })));
    }

    let _ = std::fs::write(
        format!("{}/manifest.json", base_dir),
        serde_json::to_string_pretty(manifest_val).unwrap_or_default(),
    );

    if let Some(scene) = bundle.get("active_scene").filter(|s| !s.is_null()) {
        let _ = std::fs::write(
            format!("{}/active_scene.json", base_dir),
            serde_json::to_string_pretty(scene).unwrap_or_default(),
        );
    }

    if let Some(entries) = bundle["chronicle_entries"].as_array() {
        let mut log_content = String::new();
        for entry in entries {
            if let Ok(line) = serde_json::to_string(entry) {
                log_content.push_str(&line);
                log_content.push('\n');
            }
        }
        let _ = std::fs::write(format!("{}/chronicle_log.jsonl", base_dir), log_content);
    }

    if let Some(players) = bundle["players"].as_array() {
        for p in players {
            if let Some(pid) = p["id"].as_str() {
                let _ = std::fs::write(
                    format!("{}/{}.json", players_dir, pid),
                    serde_json::to_string_pretty(p).unwrap_or_default(),
                );
            }
        }
    }

    if let Some(entities) = bundle["world_entities"].as_array() {
        for e in entities {
            if let Some(eid) = e["id"].as_str() {
                let _ = std::fs::write(
                    format!("{}/{}.json", world_dir, eid),
                    serde_json::to_string_pretty(e).unwrap_or_default(),
                );
            }
        }
    }

    let mut camp = CampaignState::with_id_and_room(&campaign_id, &room_code);
    let _ = camp.load_manifest();
    let _ = camp.load_active_scene();
    let arc_camp = Arc::new(RwLock::new(camp));

    state.rooms.write().await.insert(room_code.clone(), arc_camp.clone());
    state.campaigns.write().await.insert(campaign_id.clone(), arc_camp);

    let mut channels = state.channels.write().await;
    channels.entry(room_code.clone()).or_insert_with(|| broadcast::channel(100).0);

    println!(
        ">>> [CAMPAIGN] Campanha importada com sucesso: ID={}, Sala=#{}",
        campaign_id, room_code
    );

    (
        StatusCode::OK,
        Json(json!({
            "status": "success",
            "campaign_id": campaign_id,
            "room_code": room_code,
            "message": "Campanha restaurada e sala aberta com sucesso."
        })),
    )
}

pub async fn list_saved_premises() -> (StatusCode, Json<Value>) {
    let dir = "data/premises";
    let _ = std::fs::create_dir_all(dir);

    let mut list = Vec::new();
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                if let Ok(content) = std::fs::read_to_string(&path) {
                    if let Ok(val) = serde_json::from_str::<Value>(&content) {
                        list.push(val);
                    }
                }
            }
        }
    }

    (StatusCode::OK, Json(json!({ "premises": list })))
}

pub async fn send_party_chat(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<SendChatMessageRequest>,
) -> (StatusCode, Json<Value>) {
    let camp_arc = match get_or_load_campaign(&state, &campaign_id).await {
        Some(c) => c,
        None => return (StatusCode::NOT_FOUND, Json(json!({ "status": "error", "message": "Campanha não encontrada" }))),
    };
    let room_code = camp_arc.read().await.room_code.clone();

    let chat_msg = json!({
        "type": "CHAT_MESSAGE",
        "sender_id": req.sender_id,
        "sender_name": req.sender_name,
        "text": req.text,
        "is_action": req.is_action,
        "timestamp": chrono::Utc::now().to_rfc3339()
    });

    broadcast_room_event(&state, &room_code, &chat_msg).await;

    (StatusCode::OK, Json(json!({ "status": "sent" })))
}

pub async fn get_campaign_audit(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
) -> (StatusCode, Json<Value>) {
    let camp_arc = match get_or_load_campaign(&state, &campaign_id).await {
        Some(c) => c,
        None => return (StatusCode::NOT_FOUND, Json(json!({ "status": "error", "message": "Campanha não encontrada" }))),
    };

    let camp = camp_arc.read().await;
    let manifest = camp.manifest.clone();
    let active_scene = camp.active_scene.clone();

    let chronicle_entries = match camp.get_chronicle_book() {
        Ok(book) => book.get_all_entries().unwrap_or_default(),
        Err(_) => Vec::new(),
    };

    let world_entities = camp.get_entity_store().and_then(|s| s.list_world_entities()).unwrap_or_default();
    let player_entities = camp.get_entity_store().and_then(|s| s.list_player_entities()).unwrap_or_default();

    (
        StatusCode::OK,
        Json(json!({
            "campaign_id": camp.campaign_id,
            "room_code": camp.room_code,
            "manifest": manifest,
            "active_scene": active_scene,
            "chronicle_entries": chronicle_entries,
            "world_entities": world_entities,
            "player_entities": player_entities,
        })),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::auth::UserStore;
    use crate::llm::{EnvironmentAgent, NarrativeOrchestrator, SkeletonAgent};
    use std::collections::HashMap;

    struct TempDirGuard(std::path::PathBuf);

    impl Drop for TempDirGuard {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }

    fn test_server_state() -> (ServerState, TempDirGuard) {
        let users_dir = std::env::temp_dir()
            .join(format!("rpg_campaign_test_users_{}", uuid::Uuid::new_v4()));
        let guard = TempDirGuard(users_dir.clone());
        let state = ServerState {
            rooms: Arc::new(RwLock::new(HashMap::new())),
            campaigns: Arc::new(RwLock::new(HashMap::new())),
            channels: Arc::new(RwLock::new(HashMap::new())),
            turn_locks: Arc::new(RwLock::new(HashMap::new())),
            skeleton_agent: Arc::new(SkeletonAgent::new(String::new())),
            environment_agent: Arc::new(EnvironmentAgent::new(String::new())),
            orchestrator: Arc::new(NarrativeOrchestrator::new(String::new(), String::new())),
            user_store: Arc::new(UserStore::new(&users_dir.to_string_lossy())),
            db: None,
        };
        (state, guard)
    }

    fn cleanup_campaign(campaign_id: &str) {
        let _ = std::fs::remove_dir_all(format!("data/campaigns/{}", campaign_id));
    }

    fn base_create_req() -> CreateCampaignRequest {
        CreateCampaignRequest {
            premise: String::new(),
            literary_style: String::new(),
            host_player_name: String::new(),
            host_class: String::new(),
            custom_monsters: vec![],
            ai_creative_freedom: "balanced".to_string(),
            story_focus: "d20".to_string(),
            dramatic_focus_slider: None,
            party: None,
            title: None,
            origin: None,
            style: None,
            mode: None,
            ready_made_id: None,
            manual_skeleton: None,
            starting_level: None,
            protagonist_name: None,
            progress_job_id: None,
            target_acts: None,
        }
    }

    #[tokio::test]
    async fn test_ready_made_catalog_styles_and_published_premises() {
        let _ = std::fs::create_dir_all("data/premises");
        let pub_id = format!("test_pub_{}", uuid::Uuid::new_v4());
        let unpub_id = format!("test_unpub_{}", uuid::Uuid::new_v4());
        let pub_path = format!("data/premises/{}.json", pub_id);
        let unpub_path = format!("data/premises/{}.json", unpub_id);

        std::fs::write(
            &pub_path,
            json!({
                "id": pub_id,
                "title": "Aventura Publicada Teste",
                "premise": "Uma torre antiga surge no horizonte.",
                "literary_style": "Fantasia Clássica",
                "style": "balanced",
                "published": true
            })
            .to_string(),
        )
        .unwrap();
        std::fs::write(
            &unpub_path,
            json!({
                "id": unpub_id,
                "title": "Rascunho Privado",
                "premise": "Não deve aparecer na vitrine.",
                "published": false
            })
            .to_string(),
        )
        .unwrap();

        let (status, Json(body)) = list_ready_made_campaigns().await;
        let _ = std::fs::remove_file(&pub_path);
        let _ = std::fs::remove_file(&unpub_path);

        assert_eq!(status, StatusCode::OK);
        let list = body["campaigns"].as_array().unwrap();
        assert!(list.iter().any(|c| c["id"] == "preset_roleplay_shagrila"));
        assert!(list.iter().any(|c| c["style"] == "roleplay"));
        assert!(list.iter().any(|c| c["id"] == pub_id));
        assert!(!list.iter().any(|c| c["id"] == unpub_id));
    }

    #[tokio::test]
    async fn test_create_campaign_premise_lobby_and_skeleton_hidden() {
        let (state, _users_guard) = test_server_state();
        let mut req = base_create_req();
        req.title = Some("Sombras em Valen".to_string());
        req.origin = Some("premise".to_string());
        req.style = Some("roleplay".to_string());
        req.mode = Some("solo".to_string());
        req.premise = "O conselho da cidade desapareceu durante o eclipse.".to_string();
        req.literary_style = "Fantasia Sombria".to_string();

        let (status, Json(created)) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(req)).await;

        assert_eq!(status, StatusCode::CREATED);
        let cid = created["campaign_id"].as_str().unwrap().to_string();

        assert_eq!(created["status"], "lobby");
        assert_eq!(created["origin"], "premise");
        assert_eq!(created["style"], "roleplay");
        assert_eq!(created["mode"], "solo");
        assert!(created.get("hidden_skeleton").is_none());
        assert!(created.get("skeleton").is_none());
        assert!(created["world_briefing"]["public_premise"].as_str().is_some());
        assert!(created["world_briefing"]["world_setting"].as_str().is_some());
        assert!(!created["world_briefing"]["active_conflicts"]
            .as_array()
            .unwrap()
            .is_empty());

        let (state_status, Json(state_body)) =
            get_campaign_state(Path(cid.clone()), State(state.clone())).await;
        assert_eq!(state_status, StatusCode::OK);
        assert_eq!(state_body["status"], "lobby");
        assert!(state_body.get("hidden_skeleton").is_none());

        let (list_status, Json(list_body)) =
            list_saved_campaigns(HeaderMap::new(), State(state)).await;
        assert_eq!(list_status, StatusCode::OK);
        let item = list_body["campaigns"]
            .as_array()
            .unwrap()
            .iter()
            .find(|c| c["id"] == cid)
            .expect("Campanha deve aparecer em GET /api/campaigns");
        assert_eq!(item["title"], "Sombras em Valen");
        assert_eq!(item["style"], "roleplay");
        assert_eq!(item["mode"], "solo");
        assert_eq!(item["status"], "lobby");
        assert!(item["progress_pct"].is_number());
        assert!(item["current_act"]["act_number"].is_number());
        assert!(item.get("hidden_skeleton").is_none());

        cleanup_campaign(&cid);
    }

    #[tokio::test]
    async fn test_create_campaign_manual_skeleton_validation() {
        let (state, _users_guard) = test_server_state();

        let mut bad_req = base_create_req();
        bad_req.origin = Some("skeleton".to_string());
        bad_req.premise = "Teste".to_string();
        let (bad_status, _) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(bad_req)).await;
        assert_eq!(bad_status, StatusCode::BAD_REQUEST);

        let mut ok_req = base_create_req();
        ok_req.title = Some("A Saga Manual".to_string());
        ok_req.origin = Some("skeleton".to_string());
        ok_req.style = Some("combat".to_string());
        ok_req.mode = Some("group".to_string());
        ok_req.premise = "Invasão da cidadela".to_string();
        ok_req.manual_skeleton = Some(json!({
            "acts": [
                { "act_number": 1, "title": "Ato I: A Brecha", "synopsis": "Romper o portão" },
                { "act_number": 2, "title": "Ato II: O Trono", "synopsis": "Enfrentar o general" }
            ]
        }));
        let (ok_status, Json(body)) =
            create_campaign(HeaderMap::new(), State(state), Json(ok_req)).await;
        assert_eq!(ok_status, StatusCode::CREATED);
        let cid = body["campaign_id"].as_str().unwrap().to_string();
        assert_eq!(body["current_act_title"], "Ato I: A Brecha");
        assert_eq!(body["status"], "lobby");
        cleanup_campaign(&cid);
    }

    #[tokio::test]
    async fn test_group_lobby_concurrent_hero_selection() {
        let (state, _users_guard) = test_server_state();
        let mut req = base_create_req();
        req.origin = Some("ready_made".to_string());
        req.ready_made_id = Some("preset_balanced_ash_crown".to_string());
        req.mode = Some("group".to_string());

        let (_, Json(created)) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(req)).await;
        let cid = created["campaign_id"].as_str().unwrap().to_string();

        let sel_a = SelectLobbyHeroesRequest {
            player_id: Some("player_a".to_string()),
            heroes: vec![crate::api::models::LobbyHeroInput {
                hero_id: Some("hero_a".to_string()),
                player_id: Some("player_a".to_string()),
                name: "Aldric".to_string(),
                race: "Anão".to_string(),
                class_name: "Fighter".to_string(),
                avatar_url: Some("/avatars/aldric.png".to_string()),
                stats: json!({ "hp": 32, "ac": 18 }),
            }],
        };
        let sel_b = SelectLobbyHeroesRequest {
            player_id: Some("player_b".to_string()),
            heroes: vec![crate::api::models::LobbyHeroInput {
                hero_id: Some("hero_b".to_string()),
                player_id: Some("player_b".to_string()),
                name: "Lyra".to_string(),
                race: "Elfa".to_string(),
                class_name: "Bard".to_string(),
                avatar_url: Some("/avatars/lyra.png".to_string()),
                stats: json!({ "hp": 22, "ac": 14 }),
            }],
        };

        let (res_a, res_b) = tokio::join!(
            select_lobby_heroes(Path(cid.clone()), State(state.clone()), Json(sel_a)),
            select_lobby_heroes(Path(cid.clone()), State(state.clone()), Json(sel_b))
        );
        assert_eq!(res_a.0, StatusCode::OK);
        assert_eq!(res_b.0, StatusCode::OK);

        let (_, Json(camp_state)) = get_campaign_state(Path(cid.clone()), State(state)).await;
        let heroes = camp_state["lobby_heroes"].as_array().unwrap();
        assert_eq!(heroes.len(), 2);
        assert!(heroes.iter().any(|h| h["name"] == "Aldric"));
        assert!(heroes.iter().any(|h| h["name"] == "Lyra"));

        cleanup_campaign(&cid);
    }

    #[tokio::test]
    async fn test_full_lobby_ws_first_scene_and_conclude_flow() {
        let (state, _users_guard) = test_server_state();

        let mut req = base_create_req();
        req.origin = Some("ready_made".to_string());
        req.ready_made_id = Some("preset_combat_iron_citadel".to_string());
        req.mode = Some("solo".to_string());

        let (create_status, Json(created)) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(req)).await;
        assert_eq!(create_status, StatusCode::CREATED);
        let cid = created["campaign_id"].as_str().unwrap().to_string();
        let room_code = created["room_code"].as_str().unwrap().to_string();

        let mut ws_rx = {
            let channels = state.channels.read().await;
            channels.get(&room_code).unwrap().subscribe()
        };

        // 2. Tentar start-first-scene sem heróis selecionados deve retornar 400
        let (early_status, _) =
            start_first_scene(Path(cid.clone()), State(state.clone()), None).await;
        assert_eq!(early_status, StatusCode::BAD_REQUEST);

        // 3. Seleciona 2 heróis no lobby (modo solo)
        let select_req = SelectLobbyHeroesRequest {
            player_id: None,
            heroes: vec![
                crate::api::models::LobbyHeroInput {
                    hero_id: None,
                    player_id: None,
                    name: "Kael".to_string(),
                    race: "Humano".to_string(),
                    class_name: "Paladin".to_string(),
                    avatar_url: Some("/avatars/kael.png".to_string()),
                    stats: json!({ "hp": 30, "ac": 18, "str": 16 }),
                },
                crate::api::models::LobbyHeroInput {
                    hero_id: None,
                    player_id: None,
                    name: "Mira".to_string(),
                    race: "Elfa".to_string(),
                    class_name: "Wizard".to_string(),
                    avatar_url: Some("/avatars/mira.png".to_string()),
                    stats: json!({ "hp": 18, "ac": 13, "int": 17 }),
                },
            ],
        };
        let (sel_status, _) =
            select_lobby_heroes(Path(cid.clone()), State(state.clone()), Json(select_req)).await;
        assert_eq!(sel_status, StatusCode::OK);
        let ws_lobby_msg: Value = serde_json::from_str(&ws_rx.try_recv().unwrap()).unwrap();
        assert_eq!(ws_lobby_msg["type"], "LOBBY_UPDATED");
        assert_eq!(ws_lobby_msg["lobby_heroes"].as_array().unwrap().len(), 2);

        // 4. Envia chat no lobby (0 tokens)
        let chat_req = LobbyChatRequest {
            sender_id: "player_1".to_string(),
            sender_name: "Kael".to_string(),
            text: "Prontos para o cerco!".to_string(),
        };
        let (chat_status, _) =
            send_lobby_chat(Path(cid.clone()), State(state.clone()), Json(chat_req)).await;
        assert_eq!(chat_status, StatusCode::OK);
        let ws_chat_msg: Value = serde_json::from_str(&ws_rx.try_recv().unwrap()).unwrap();
        assert_eq!(ws_chat_msg["type"], "LOBBY_CHAT");
        assert_eq!(ws_chat_msg["text"], "Prontos para o cerco!");

        // 5. Inicia a 1ª cena
        let (start_status, Json(started)) =
            start_first_scene(Path(cid.clone()), State(state.clone()), None).await;
        assert_eq!(start_status, StatusCode::OK);
        assert_eq!(started["status"], "active");
        assert_eq!(started["style"], "combat");
        let participants = started["scene"]["participants"].as_array().unwrap();
        assert!(participants.iter().any(|p| p["name"] == "Kael"));
        assert!(participants.iter().any(|p| p["name"] == "Mira"));

        let ws_scene_msg: Value = serde_json::from_str(&ws_rx.try_recv().unwrap()).unwrap();
        assert_eq!(ws_scene_msg["type"], "SCENE_STARTED");

        // Chamada duplicada de start-first-scene deve falhar com 409 CONFLICT
        let (dup_start_status, _) =
            start_first_scene(Path(cid.clone()), State(state.clone()), None).await;
        assert_eq!(dup_start_status, StatusCode::CONFLICT);

        // 6. Conclui a campanha
        let (conc_status, Json(concluded)) =
            conclude_campaign(Path(cid.clone()), State(state.clone()), None).await;
        assert_eq!(conc_status, StatusCode::OK);
        assert_eq!(concluded["status"], "concluded");
        assert!(!concluded["epilogue"].as_str().unwrap().is_empty());

        let ws_conc_msg: Value = serde_json::from_str(&ws_rx.try_recv().unwrap()).unwrap();
        assert_eq!(ws_conc_msg["type"], "CAMPAIGN_CONCLUDED");

        // Chamada duplicada de conclude deve retornar 409 CONFLICT
        let (dup_conc_status, _) =
            conclude_campaign(Path(cid.clone()), State(state), Json(ConcludeCampaignRequest::default()).into())
                .await;
        assert_eq!(dup_conc_status, StatusCode::CONFLICT);

        cleanup_campaign(&cid);
    }

    #[tokio::test]
    async fn test_multi_act_scene_transitions_turn_guard_and_defeat_floor() {
        let (state, _users_guard) = test_server_state();

        let mut req = base_create_req();
        req.origin = Some("ready_made".to_string());
        req.ready_made_id = Some("preset_combat_iron_citadel".to_string());
        req.mode = Some("solo".to_string());

        let (create_status, Json(created)) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(req)).await;
        assert_eq!(create_status, StatusCode::CREATED);
        let cid = created["campaign_id"].as_str().unwrap().to_string();

        let sel_req = SelectLobbyHeroesRequest {
            player_id: None,
            heroes: vec![crate::api::models::LobbyHeroInput {
                hero_id: Some("hero_kael".to_string()),
                player_id: None,
                name: "Kael".to_string(),
                race: "Humano".to_string(),
                class_name: "Paladin".to_string(),
                avatar_url: None,
                stats: json!({ "hp": 25, "ac": 17, "str": 16 }),
            }],
        };
        let (sel_status, _) =
            select_lobby_heroes(Path(cid.clone()), State(state.clone()), Json(sel_req)).await;
        assert_eq!(sel_status, StatusCode::OK);

        // Start Scene 1 (Act 1)
        let (s1_status, Json(s1)) =
            start_first_scene(Path(cid.clone()), State(state.clone()), None).await;
        assert_eq!(s1_status, StatusCode::OK);
        let act1_scene_id = s1["scene"]["scene_id"].as_str().unwrap().to_string();

        // Simulate Kael dropping to 0 HP before PartyDefeated resolution
        {
            let arc = state.campaigns.read().await.get(&cid).unwrap().clone();
            let mut camp = arc.write().await;
            if let Some(sc) = camp.active_scene.as_mut() {
                if let Some(hero) = sc.participants.iter_mut().find(|p| p.id == "hero_kael") {
                    hero.current_hp = 0;
                    hero.active_conditions.push("Incapacitado".to_string());
                }
            }
        }

        // Resolve Act 1 via PartyDefeated -> clears active_scene & applies 1 HP recovery floor
        let (def_status, Json(def_body)) = crate::api::scene::resolve_scene(
            Path(cid.clone()),
            State(state.clone()),
            Json(json!({ "reason": "PartyDefeated" })),
        )
        .await;
        assert_eq!(def_status, StatusCode::OK);
        assert_eq!(def_body["resolution"]["resolution_reason"], "PartyDefeated");

        // Verify Kael recovered to 1 HP floor in EntityStore
        let (_, Json(mid_state)) = get_campaign_state(Path(cid.clone()), State(state.clone())).await;
        assert!(mid_state["active_scene"].is_null());
        assert_eq!(mid_state["awaiting_next_scene"], true);
        let kael_sheet = mid_state["player_entities"]
            .as_array()
            .unwrap()
            .iter()
            .find(|e| e["id"] == "hero_kael")
            .unwrap();
        assert_eq!(kael_sheet["dnd_stats"]["current_hp"], 1);

        // Calling /turn without an active_scene MUST return 409 CONFLICT (no demo tavern fallback!)
        let (turn_status, Json(turn_err)) = crate::api::turn::process_campaign_turn(
            Path(cid.clone()),
            State(state.clone()),
            Json(crate::api::models::TurnActionRequest {
                via_type: "via1".to_string(),
                action_id: None,
                player_text: Some("Tentar agir sem cena".to_string()),
                character_name: "Kael".to_string(),
                class_name: "Paladin".to_string(),
                actor_id: Some("hero_kael".to_string()),
                campaign_id: None,
                player_id: None,
                player_code: None,
                locale: None,
            }),
        )
        .await;
        assert_eq!(turn_status, StatusCode::CONFLICT);
        assert_eq!(turn_err["code"], "NO_ACTIVE_SCENE_AWAITING_TRANSITION");

        // Retry Act 1 via /scene/next -> fresh scene spawned (with Kael >= 1 HP)
        let (retry_status, Json(retry_body)) = crate::api::scene::advance_to_next_scene(
            Path(cid.clone()),
            State(state.clone()),
            None,
        )
        .await;
        assert_eq!(retry_status, StatusCode::OK);
        let retry_scene_id = retry_body["scene"]["scene_id"].as_str().unwrap().to_string();
        assert_ne!(retry_scene_id, act1_scene_id);
        let retry_kael = retry_body["scene"]["participants"]
            .as_array()
            .unwrap()
            .iter()
            .find(|p| p["id"] == "hero_kael")
            .unwrap();
        assert!(retry_kael["current_hp"].as_i64().unwrap() >= 1);

        // Resolve via ManualResolution -> advances Act 1 -> Act 2 & increments progress_pct
        let (res_ok, Json(res_body)) = crate::api::scene::resolve_scene(
            Path(cid.clone()),
            State(state.clone()),
            Json(json!({ "reason": "ManualResolution", "force": true })),
        )
        .await;
        assert_eq!(res_ok, StatusCode::OK);
        assert_eq!(res_body["resolution"]["next_act_number"], 2);
        assert!(res_body["resolution"]["progress_pct"].as_u64().unwrap() > 0);

        // Start Act 2 scene via /scene/next
        let (next_status, Json(next_body)) = crate::api::scene::advance_to_next_scene(
            Path(cid.clone()),
            State(state.clone()),
            None,
        )
        .await;
        assert_eq!(next_status, StatusCode::OK);
        assert_eq!(next_body["current_act_number"], 2);
        assert!(next_body["scene"]["scene_id"].is_string());

        cleanup_campaign(&cid);
    }

    #[tokio::test]
    async fn test_roleplay_style_non_hostile_social_npcs_and_full_campaign_completion() {
        let (state, _users_guard) = test_server_state();

        let mut req = base_create_req();
        req.origin = Some("ready_made".to_string());
        req.ready_made_id = Some("preset_roleplay_masquerade".to_string());
        req.mode = Some("solo".to_string());
        req.style = Some("roleplay".to_string());

        let (create_status, Json(created)) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(req)).await;
        assert_eq!(create_status, StatusCode::CREATED);
        let cid = created["campaign_id"].as_str().unwrap().to_string();

        let sel_req = SelectLobbyHeroesRequest {
            player_id: None,
            heroes: vec![crate::api::models::LobbyHeroInput {
                hero_id: Some("hero_lyra".to_string()),
                player_id: None,
                name: "Lyra".to_string(),
                race: "Meio-Elfa".to_string(),
                class_name: "Bard".to_string(),
                avatar_url: None,
                stats: json!({ "hp": 20, "ac": 14, "cha": 18 }),
            }],
        };
        let (sel_status, _) =
            select_lobby_heroes(Path(cid.clone()), State(state.clone()), Json(sel_req)).await;
        assert_eq!(sel_status, StatusCode::OK);

        let (start_status, Json(started)) =
            start_first_scene(Path(cid.clone()), State(state.clone()), None).await;
        assert_eq!(start_status, StatusCode::OK);
        let scene = &started["scene"];
        assert_eq!(scene["in_combat"], false);
        // Roleplay scenes should keep social/neutral NPCs non-hostile
        let npcs: Vec<&Value> = scene["participants"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|p| p["is_player"] == false)
            .collect();
        if !npcs.is_empty() {
            assert!(
                npcs.iter().any(|npc| npc["is_hostile"] == false),
                "Roleplay campaign should spawn non-hostile social NPCs"
            );
        }

        // Complete all remaining acts using ManualResolution -> /scene/next until campaign_ready_to_conclude
        let total_acts = started["scene"]["participants"]
            .as_array()
            .map(|_| {
                created["total_acts"].as_u64().unwrap_or(3)
            })
            .unwrap_or(3);
        let mut reached_ready = false;
        for step in 0..=total_acts {
            let (rs, Json(rbody)) = crate::api::scene::resolve_scene(
                Path(cid.clone()),
                State(state.clone()),
                Json(json!({ "reason": "ManualResolution", "force": true })),
            )
            .await;
            assert_eq!(rs, StatusCode::OK, "resolve failed at step {}", step);
            if rbody["resolution"]["campaign_ready_to_conclude"] == true {
                reached_ready = true;
                break;
            }
            let (ns, _) = crate::api::scene::advance_to_next_scene(
                Path(cid.clone()),
                State(state.clone()),
                None,
            )
            .await;
            assert_eq!(ns, StatusCode::OK);
        }
        assert!(reached_ready, "Should reach all_acts_completed == true");

        // Conclude campaign cleanly at 100%
        let (conc_status, Json(conc)) =
            conclude_campaign(Path(cid.clone()), State(state.clone()), None).await;
        assert_eq!(conc_status, StatusCode::OK);
        assert_eq!(conc["status"], "concluded");
        assert!(!conc["epilogue"].as_str().unwrap().is_empty());

        cleanup_campaign(&cid);
    }

    #[tokio::test]
    async fn test_group_multiplayer_host_rbac_on_scene_next_and_conclude() {
        let (state, _users_guard) = test_server_state();

        let mut req = base_create_req();
        req.origin = Some("ready_made".to_string());
        req.ready_made_id = Some("preset_balanced_ash_crown".to_string());
        req.mode = Some("group".to_string());
        req.host_player_name = "HostAldric".to_string();
        req.host_class = "Fighter".to_string();

        let (create_status, Json(created)) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(req)).await;
        assert_eq!(create_status, StatusCode::CREATED);
        let cid = created["campaign_id"].as_str().unwrap().to_string();
        let room_code = created["room_code"].as_str().unwrap().to_string();
        let host_id = created["player_id"].as_str().unwrap().to_string();
        let host_code = created["player_code"].as_str().unwrap().to_string();

        // Guest joins group campaign
        let join_req = JoinCampaignRequest {
            campaign_id: Some(cid.clone()),
            room_code,
            player_name: "GuestAria".to_string(),
            class_name: "Rogue".to_string(),
            player_code: Some("G42".to_string()),
            is_single_terminal: None,
        };
        let (join_status, Json(joined)) =
            join_campaign(State(state.clone()), Json(join_req)).await;
        assert_eq!(join_status, StatusCode::OK);
        let guest_id = joined["player_id"].as_str().unwrap().to_string();

        // Select heroes for both host and guest
        let sel_host = SelectLobbyHeroesRequest {
            player_id: Some(host_id.clone()),
            heroes: vec![crate::api::models::LobbyHeroInput {
                hero_id: Some("hero_host".to_string()),
                player_id: Some(host_id.clone()),
                name: "Aldric".to_string(),
                race: "Humano".to_string(),
                class_name: "Fighter".to_string(),
                avatar_url: None,
                stats: json!({ "hp": 28, "ac": 17 }),
            }],
        };
        let sel_guest = SelectLobbyHeroesRequest {
            player_id: Some(guest_id.clone()),
            heroes: vec![crate::api::models::LobbyHeroInput {
                hero_id: Some("hero_guest".to_string()),
                player_id: Some(guest_id.clone()),
                name: "Aria".to_string(),
                race: "Elfa".to_string(),
                class_name: "Rogue".to_string(),
                avatar_url: None,
                stats: json!({ "hp": 21, "ac": 15 }),
            }],
        };
        assert_eq!(
            select_lobby_heroes(Path(cid.clone()), State(state.clone()), Json(sel_host))
                .await
                .0,
            StatusCode::OK
        );
        assert_eq!(
            select_lobby_heroes(Path(cid.clone()), State(state.clone()), Json(sel_guest))
                .await
                .0,
            StatusCode::OK
        );

        // Host starts first scene
        let (s_status, _) = start_first_scene(
            Path(cid.clone()),
            State(state.clone()),
            Some(Json(crate::api::models::StartFirstSceneRequest {
                title: None,
                location: None,
                player_id: Some(host_id.clone()),
                player_code: Some(host_code.clone()),
                progress_job_id: None,
            })),
        )
        .await;
        assert_eq!(s_status, StatusCode::OK);

        // Guest CANNOT resolve scene
        let (guest_res_status, Json(guest_res_err)) = crate::api::scene::resolve_scene(
            Path(cid.clone()),
            State(state.clone()),
            Json(json!({ "reason": "ManualResolution", "force": true, "player_id": guest_id, "player_code": "G42" })),
        )
        .await;
        assert_eq!(guest_res_status, StatusCode::FORBIDDEN);
        assert_eq!(guest_res_err["code"], "HOST_PERMISSION_REQUIRED");

        // Host resolves scene
        let (host_res_status, _) = crate::api::scene::resolve_scene(
            Path(cid.clone()),
            State(state.clone()),
            Json(json!({ "reason": "ManualResolution", "force": true, "player_id": host_id, "player_code": host_code })),
        )
        .await;
        assert_eq!(host_res_status, StatusCode::OK);

        // Guest CANNOT advance to next scene
        let (guest_next_status, Json(guest_next_err)) = crate::api::scene::advance_to_next_scene(
            Path(cid.clone()),
            State(state.clone()),
            Some(Json(crate::api::models::NextSceneRequest {
                title: None,
                location: None,
                player_id: Some(guest_id.clone()),
                player_code: Some("G42".to_string()),
            })),
        )
        .await;
        assert_eq!(guest_next_status, StatusCode::FORBIDDEN);
        assert_eq!(guest_next_err["code"], "HOST_PERMISSION_REQUIRED");

        // Guest CANNOT conclude campaign
        let (guest_conc_status, Json(guest_conc_err)) = conclude_campaign(
            Path(cid.clone()),
            State(state.clone()),
            Some(Json(ConcludeCampaignRequest {
                final_notes: None,
                player_id: Some(guest_id.clone()),
                player_code: Some("G42".to_string()),
            })),
        )
        .await;
        assert_eq!(guest_conc_status, StatusCode::FORBIDDEN);
        assert_eq!(guest_conc_err["code"], "HOST_PERMISSION_REQUIRED");

        // Host CAN advance to next scene and conclude campaign
        let (host_next_status, _) = crate::api::scene::advance_to_next_scene(
            Path(cid.clone()),
            State(state.clone()),
            Some(Json(crate::api::models::NextSceneRequest {
                title: None,
                location: None,
                player_id: Some(host_id.clone()),
                player_code: Some(host_code.clone()),
            })),
        )
        .await;
        assert_eq!(host_next_status, StatusCode::OK);

        let (host_conc_status, _) = conclude_campaign(
            Path(cid.clone()),
            State(state.clone()),
            Some(Json(ConcludeCampaignRequest {
                final_notes: None,
                player_id: Some(host_id),
                player_code: Some(host_code),
            })),
        )
        .await;
        assert_eq!(host_conc_status, StatusCode::OK);

        cleanup_campaign(&cid);
    }

    #[tokio::test]
    async fn test_list_saved_campaigns_isolated_by_user() {
        let (state, _users_guard) = test_server_state();
        let (user_a, _, _) = state
            .user_store
            .register("alpha_iso_2026@gmail.com", "User Alpha", "StrongPass1!", None)
            .await
            .unwrap();
        let (_, token_a) = state
            .user_store
            .login("alpha_iso_2026@gmail.com", "StrongPass1!")
            .await
            .unwrap();
        let (_, _, _) = state
            .user_store
            .register("beta_iso_2026@gmail.com", "User Beta", "StrongPass1!", None)
            .await
            .unwrap();
        let (_, token_b) = state
            .user_store
            .login("beta_iso_2026@gmail.com", "StrongPass1!")
            .await
            .unwrap();

        let mut headers_a = HeaderMap::new();
        headers_a.insert("authorization", format!("Bearer {}", token_a).parse().unwrap());
        let mut headers_b = HeaderMap::new();
        headers_b.insert("authorization", format!("Bearer {}", token_b).parse().unwrap());

        let mut req = base_create_req();
        req.origin = Some("ready_made".to_string());
        req.ready_made_id = Some("preset_balanced_ash_crown".to_string());
        req.mode = Some("solo".to_string());

        let (create_status, Json(created)) =
            create_campaign(headers_a.clone(), State(state.clone()), Json(req)).await;
        assert_eq!(create_status, StatusCode::CREATED);
        let cid = created["campaign_id"].as_str().unwrap().to_string();

        // User A MUST see their campaign
        let (st_a, Json(list_a)) = list_saved_campaigns(headers_a, State(state.clone())).await;
        assert_eq!(st_a, StatusCode::OK);
        let arr_a = list_a["campaigns"].as_array().unwrap();
        assert_eq!(arr_a.len(), 1);
        assert_eq!(arr_a[0]["id"], cid);
        assert_eq!(arr_a[0]["owner_user_id"], user_a.id);

        // Brand-new User B MUST see 0 campaigns (not A's campaigns!)
        let (st_b, Json(list_b)) = list_saved_campaigns(headers_b, State(state.clone())).await;
        assert_eq!(st_b, StatusCode::OK);
        let arr_b = list_b["campaigns"].as_array().unwrap();
        assert!(!arr_b.iter().any(|c| c["id"] == cid));

        cleanup_campaign(&cid);
    }

    #[tokio::test]
    async fn test_dwarf_speed_neutral_anciano_and_ally_xp() {
        let (state, _users_guard) = test_server_state();

        let mut req = base_create_req();
        req.origin = Some("ready_made".to_string());
        req.ready_made_id = Some("preset_balanced_ash_crown".to_string());
        req.mode = Some("solo".to_string());

        let (create_status, Json(created)) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(req)).await;
        assert_eq!(create_status, StatusCode::CREATED);
        let cid = created["campaign_id"].as_str().unwrap().to_string();

        let sel_req = SelectLobbyHeroesRequest {
            player_id: None,
            heroes: vec![crate::api::models::LobbyHeroInput {
                hero_id: Some("hero_kragor".to_string()),
                player_id: None,
                name: "Kragor".to_string(),
                race: "Anão".to_string(),
                class_name: "Barbarian".to_string(),
                avatar_url: None,
                stats: json!({ "hp": 14, "ac": 14, "speed": 25 }),
            }],
        };
        assert_eq!(
            select_lobby_heroes(Path(cid.clone()), State(state.clone()), Json(sel_req))
                .await
                .0,
            StatusCode::OK
        );

        let (s_status, Json(started)) =
            start_first_scene(Path(cid.clone()), State(state.clone()), None).await;
        assert_eq!(s_status, StatusCode::OK);

        let participants = started["scene"]["participants"].as_array().unwrap();
        let kragor = participants
            .iter()
            .find(|p| p["id"] == "hero_kragor")
            .unwrap();
        assert_eq!(kragor["actions_budget"]["base_speed_ft"], 25);
        assert_eq!(kragor["actions_budget"]["movement_remaining_ft"], 25);

        // Ancião do Clã da Borda must be neutral non-hostile (is_hostile: false), NOT an enemy!
        if let Some(anciao) = participants
            .iter()
            .find(|p| p["name"].as_str().unwrap_or("").contains("Ancião"))
        {
            assert_eq!(anciao["is_hostile"], false);
        }

        // Simulate victory triggered inside advance_to_next_player_and_run_npcs -> caller awards real non-zero XP
        {
            let arc = state.campaigns.read().await.get(&cid).unwrap().clone();
            let mut camp = arc.write().await;
            let store = camp.get_entity_store().unwrap();
            let scene = camp.active_scene.as_mut().unwrap();
            for p in scene.participants.iter_mut() {
                if !p.is_player && p.is_hostile {
                    p.current_hp = 0;
                    p.is_dead = true;
                }
            }
            let (total_xp, per_hero) =
                crate::llm::EnvironmentAgent::award_combat_xp(scene, &store);
            assert!(total_xp > 0);
            assert_eq!(per_hero, total_xp);
        }

        cleanup_campaign(&cid);
    }

    #[tokio::test]
    async fn test_select_lobby_heroes_starting_level_hp_scaling() {
        let (state, _users_guard) = test_server_state();

        // 1) Starting level 3 campaign: Wizard without hp -> 17; Wizard with explicit hp=20 -> 20
        let mut req3 = base_create_req();
        req3.origin = Some("ready_made".to_string());
        req3.ready_made_id = Some("preset_balanced_ash_crown".to_string());
        req3.mode = Some("solo".to_string());
        req3.starting_level = Some(3);

        let (st3, Json(cr3)) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(req3)).await;
        assert_eq!(st3, StatusCode::CREATED);
        let cid3 = cr3["campaign_id"].as_str().unwrap().to_string();

        let sel3 = SelectLobbyHeroesRequest {
            player_id: None,
            heroes: vec![
                crate::api::models::LobbyHeroInput {
                    hero_id: Some("wiz_def_3".to_string()),
                    player_id: None,
                    name: "Elminster".to_string(),
                    race: "Humano".to_string(),
                    class_name: "Wizard".to_string(),
                    avatar_url: None,
                    stats: json!({ "ac": 12 }),
                },
                crate::api::models::LobbyHeroInput {
                    hero_id: Some("wiz_exp_3".to_string()),
                    player_id: None,
                    name: "Khelben".to_string(),
                    race: "Humano".to_string(),
                    class_name: "Wizard".to_string(),
                    avatar_url: None,
                    stats: json!({ "hp": 20, "ac": 12 }),
                },
            ],
        };
        assert_eq!(
            select_lobby_heroes(Path(cid3.clone()), State(state.clone()), Json(sel3))
                .await
                .0,
            StatusCode::OK
        );

        {
            let arc = state.campaigns.read().await.get(&cid3).unwrap().clone();
            let camp = arc.read().await;
            let store = camp.get_entity_store().unwrap();
            let w_def = store.get_player_entity("wiz_def_3").unwrap().unwrap();
            assert_eq!(w_def.dnd_stats.as_ref().unwrap().max_hp, 17);
            assert_eq!(w_def.dnd_stats.as_ref().unwrap().current_hp, 17);

            let w_exp = store.get_player_entity("wiz_exp_3").unwrap().unwrap();
            assert_eq!(w_exp.dnd_stats.as_ref().unwrap().max_hp, 20);
            assert_eq!(w_exp.dnd_stats.as_ref().unwrap().current_hp, 20);
        }

        // 2) Starting level 1 campaign: Wizard without hp -> 7; join_campaign Barbarian -> 12
        let mut req1 = base_create_req();
        req1.origin = Some("ready_made".to_string());
        req1.ready_made_id = Some("preset_balanced_ash_crown".to_string());
        req1.mode = Some("group".to_string());
        req1.starting_level = Some(1);

        let (st1, Json(cr1)) =
            create_campaign(HeaderMap::new(), State(state.clone()), Json(req1)).await;
        assert_eq!(st1, StatusCode::CREATED);
        let cid1 = cr1["campaign_id"].as_str().unwrap().to_string();
        let room1 = cr1["room_code"].as_str().unwrap().to_string();

        let sel1 = SelectLobbyHeroesRequest {
            player_id: None,
            heroes: vec![crate::api::models::LobbyHeroInput {
                hero_id: Some("wiz_def_1".to_string()),
                player_id: None,
                name: "Aprendiz".to_string(),
                race: "Humano".to_string(),
                class_name: "Wizard".to_string(),
                avatar_url: None,
                stats: json!({ "ac": 12 }),
            }],
        };
        assert_eq!(
            select_lobby_heroes(Path(cid1.clone()), State(state.clone()), Json(sel1))
                .await
                .0,
            StatusCode::OK
        );

        let (st_join, Json(joined)) = join_campaign(
            State(state.clone()),
            Json(crate::api::models::JoinCampaignRequest {
                campaign_id: Some(cid1.clone()),
                room_code: room1,
                player_name: "Conan".to_string(),
                class_name: "Barbarian".to_string(),
                player_code: None,
                is_single_terminal: None,
            }),
        )
        .await;
        assert_eq!(st_join, StatusCode::OK);
        let barb_id = joined["player_id"].as_str().unwrap().to_string();

        {
            let arc = state.campaigns.read().await.get(&cid1).unwrap().clone();
            let camp = arc.read().await;
            let store = camp.get_entity_store().unwrap();
            let w_1 = store.get_player_entity("wiz_def_1").unwrap().unwrap();
            assert_eq!(w_1.dnd_stats.as_ref().unwrap().max_hp, 7);
            assert_eq!(w_1.dnd_stats.as_ref().unwrap().current_hp, 7);

            let b_1 = store.get_player_entity(&barb_id).unwrap().unwrap();
            assert_eq!(b_1.dnd_stats.as_ref().unwrap().max_hp, 12);
            assert_eq!(b_1.dnd_stats.as_ref().unwrap().current_hp, 12);
        }

        cleanup_campaign(&cid3);
        cleanup_campaign(&cid1);
    }
}

