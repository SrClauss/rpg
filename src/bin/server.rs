use dotenvy::dotenv;
use std::collections::HashMap;
use std::env;
use std::sync::Arc;
use tokio::sync::{broadcast, RwLock};

use rpg_engine::api::campaign::create_demo_campaign_state;
use rpg_engine::api::{app_router, ServerState};
use rpg_engine::auth::UserStore;
use rpg_engine::llm::{
    deepseek_client_from_env, DeepSeekClient, EnvironmentAgent, GeminiClient,
    NarrativeOrchestrator, SkeletonAgent,
};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenv().ok();

    println!("============================================================");
    println!("   RPG D&D 5E ENGINE — SERVIDOR MULTIPLAYER (AXUM + WS)    ");
    println!("============================================================");

    let gemini_key = env::var("GEMINI_API_KEY").unwrap_or_default();
    let deepseek_key = env::var("DEEPSEEK_API_KEY").unwrap_or_default();
    let deepseek_base_url = env::var("DEEPSEEK_BASE_URL")
        .ok()
        .map(|s| s.trim().trim_end_matches('/').to_string())
        .filter(|s| !s.is_empty());

    let skeleton_agent = Arc::new(SkeletonAgent::with_clients(
        GeminiClient::quality(gemini_key.clone()),
        Some(deepseek_client_from_env(Some(deepseek_key.clone()))),
    ));
    let environment_agent = Arc::new(EnvironmentAgent::with_clients(
        GeminiClient::new(gemini_key.clone()),
        Some(deepseek_client_from_env(Some(deepseek_key.clone()))),
    ));
    let orchestrator = Arc::new(NarrativeOrchestrator::with_clients(
        GeminiClient::quality(gemini_key),
        DeepSeekClient::new(deepseek_key, deepseek_base_url),
    ));
    let user_store = Arc::new(UserStore::new("data/users"));
    user_store.hydrate_from_firestore().await;
    let db_url = env::var("DATABASE_URL").unwrap_or_else(|_| "sqlite://data/rpg.db?mode=rwc".to_string());
    let db_pool = rpg_engine::db::init_sqlite_pool(&db_url).await?;
    rpg_engine::api::admin::hydrate_invites_from_firestore(&db_pool).await;
    rpg_engine::billing::ledger::hydrate_billing_from_firestore(&db_pool).await;
    rpg_engine::api::character::hydrate_characters_from_firestore().await;
    rpg_engine::state::hydrate_campaigns_from_firestore().await;
    rpg_engine::api::global_lobby::hydrate_global_lobby_from_rtdb().await;

    let server_state = ServerState {
        rooms: Arc::new(RwLock::new(HashMap::new())),
        campaigns: Arc::new(RwLock::new(HashMap::new())),
        channels: Arc::new(RwLock::new(HashMap::new())),
        turn_locks: Arc::new(RwLock::new(HashMap::new())),
        skeleton_agent,
        environment_agent,
        orchestrator,
        user_store,
        db: Some(db_pool),
    };

    // Cria salas de demonstração auto-inicializadas para testes e cenários frontend
    {
        // 1. default_campaign (sala "0000")
        let default_camp = create_demo_campaign_state("default_campaign", "0000");
        let arc_default = Arc::new(RwLock::new(default_camp));
        server_state.campaigns.write().await.insert("default_campaign".to_string(), arc_default.clone());
        server_state.rooms.write().await.insert("0000".to_string(), arc_default.clone());

        // 2. campaign_alpha (sala "0000" e alias "CAMP")
        let alpha_camp = create_demo_campaign_state("campaign_alpha", "0000");
        let arc_alpha = Arc::new(RwLock::new(alpha_camp));
        server_state.campaigns.write().await.insert("campaign_alpha".to_string(), arc_alpha.clone());
        server_state.rooms.write().await.insert("CAMP".to_string(), arc_alpha.clone());

        // Canais de broadcast WebSocket para as salas demo
        let (tx_0000, _) = broadcast::channel(100);
        server_state.channels.write().await.insert("0000".to_string(), tx_0000);
        let (tx_camp, _) = broadcast::channel(100);
        server_state.channels.write().await.insert("CAMP".to_string(), tx_camp);
    }

    println!(">>> [STARTUP] Servidor pronto em estado inicial limpo (sem restauração automática de campanhas passadas).");

    // Constrói a aplicação modularizada via rpg_engine::api
    let app = app_router(server_state);

    let port = std::env::var("PORT").unwrap_or_else(|_| "3001".to_string());
    let addr = format!("0.0.0.0:{}", port);
    println!("Servidor HTTP e WebSocket ouvindo em http://{}", addr);

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}

#[cfg(test)]
mod server_concurrency_and_permission_tests {
    use super::*;
    use axum::http::StatusCode;
    use rpg_engine::api::helpers::validate_actor_turn_permission;
    use rpg_engine::api::state::get_turn_lock;
    use rpg_engine::state::{CampaignManifest, PlayerSlot};

    #[tokio::test]
    async fn test_turn_lock_concurrency_mutex() {
        let server_state = ServerState {
            rooms: Arc::new(RwLock::new(HashMap::new())),
            campaigns: Arc::new(RwLock::new(HashMap::new())),
            channels: Arc::new(RwLock::new(HashMap::new())),
            turn_locks: Arc::new(RwLock::new(HashMap::new())),
            skeleton_agent: Arc::new(SkeletonAgent::new("dummy".to_string())),
            environment_agent: Arc::new(EnvironmentAgent::new("dummy".to_string())),
            orchestrator: Arc::new(NarrativeOrchestrator::new("dummy".to_string(), "dummy".to_string())),
            user_store: Arc::new(UserStore::new("data/users")),
            db: None,
        };

        let lock1 = get_turn_lock(&server_state, "camp_1").await;
        let lock2 = get_turn_lock(&server_state, "camp_1").await;

        // Adquire a trava simulando processamento da IA
        let guard = lock1.try_lock();
        assert!(guard.is_ok(), "Primeira requisição deve adquirir o turn lock com sucesso");

        // Segunda requisição concorrente na mesma campanha tenta adquirir enquanto a primeira está ocupada
        let guard2 = lock2.try_lock();
        assert!(guard2.is_err(), "Segunda requisição concorrente deve ser bloqueada (CONFLICT)");

        // Libera a trava da primeira requisição
        drop(guard);

        // Agora a trava fica disponível novamente
        let guard3 = lock2.try_lock();
        assert!(guard3.is_ok(), "Após liberação, a trava deve poder ser adquirida");
    }

    #[test]
    fn test_solo_mode_allows_any_actor_command() {
        let manifest = CampaignManifest {
            campaign_id: "camp_solo".to_string(),
            room_code: "ROOM1".to_string(),
            host_player_id: "player_host".to_string(),
            player_ids: vec!["player_host".to_string()],
            player_slots: vec![PlayerSlot {
                player_number: 1,
                player_id: "player_host".to_string(),
                player_name: "Guerreiro Solo".to_string(),
                class_name: "Fighter".to_string(),
                player_code: "SOLO".to_string(),
                is_host: true,
            }],
            premise: "Premissa Solo".to_string(),
            literary_style: "Fantasia".to_string(),
            hidden_skeleton: rpg_engine::narrative::skeleton::NarrativeSkeleton::new("Premissa", "Fantasia"),
            created_at: "2026-01-01T00:00:00Z".to_string(),
            status: "active".to_string(),
            custom_monsters: vec![],
            world_prologue: None,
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
        };

        let res = validate_actor_turn_permission(
            Some(&manifest),
            "ally_companion",
            Some("player_host"),
            Some("SOLO"),
        );
        assert!(res.is_ok(), "Modo solo deve permitir comandar qualquer personagem da party");
    }

    #[test]
    fn test_multiplayer_mode_validates_turn_ownership() {
        let manifest = CampaignManifest {
            campaign_id: "camp_multi".to_string(),
            room_code: "MULT".to_string(),
            host_player_id: "host_id".to_string(),
            player_ids: vec!["host_id".to_string(), "guest_id".to_string()],
            player_slots: vec![
                PlayerSlot {
                    player_number: 1,
                    player_id: "host_id".to_string(),
                    player_name: "Host Hero".to_string(),
                    class_name: "Paladin".to_string(),
                    player_code: "HOST".to_string(),
                    is_host: true,
                },
                PlayerSlot {
                    player_number: 2,
                    player_id: "guest_id".to_string(),
                    player_name: "Guest Rogue".to_string(),
                    class_name: "Rogue".to_string(),
                    player_code: "GUES".to_string(),
                    is_host: false,
                },
            ],
            premise: "Premissa Multi".to_string(),
            literary_style: "Fantasia".to_string(),
            hidden_skeleton: rpg_engine::narrative::skeleton::NarrativeSkeleton::new("Premissa", "Fantasia"),
            created_at: "2026-01-01T00:00:00Z".to_string(),
            status: "active".to_string(),
            custom_monsters: vec![],
            world_prologue: None,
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
        };

        // 1. Guest comandando seu próprio personagem -> Permitido
        let ok_res = validate_actor_turn_permission(
            Some(&manifest),
            "guest_id",
            Some("guest_id"),
            Some("GUES"),
        );
        assert!(ok_res.is_ok(), "Guest deve conseguir comandar seu próprio personagem");

        // 2. Guest tentando comandar o personagem do Host -> Rejeitado (403 Forbidden)
        let forbidden_res = validate_actor_turn_permission(
            Some(&manifest),
            "host_id",
            Some("guest_id"),
            Some("GUES"),
        );
        assert!(forbidden_res.is_err(), "Guest não pode comandar personagem de outro jogador");
        let (status, val) = forbidden_res.unwrap_err();
        assert_eq!(status, StatusCode::FORBIDDEN);
        assert_eq!(val["code"], "NOT_YOUR_TURN_OR_ACTOR");

        // 3. Host comandando personagem de outro jogador -> Permitido
        let host_override = validate_actor_turn_permission(
            Some(&manifest),
            "guest_id",
            Some("host_id"),
            Some("HOST"),
        );
        assert!(host_override.is_ok(), "Host mestre deve ter permissão administrativa");
    }
}
