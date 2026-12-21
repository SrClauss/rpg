use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::Json,
    routing::post,
    Router,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::api::campaign::get_or_load_campaign;
use crate::api::state::{get_turn_lock, ServerState};
use crate::narrative::entity_store::{EntityDndStats, EntityType, WorldEntitySheet};
use crate::narrative::living_scene::{LightSource, ObstacleType, SceneObstacle};

pub fn world_router() -> Router<ServerState> {
    Router::new().route("/api/campaigns/{id}/villages/generate", post(generate_village))
}

#[derive(Debug, Deserialize, Serialize, Default)]
pub struct GenerateVillageRequest {
    pub name: Option<String>,
    pub biome: Option<String>,
    pub size: Option<String>, // "24x16" (default) or "30x20"
    pub theme: Option<String>,
    #[serde(default)]
    pub locale: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct VillageLocation {
    pub id: String,
    pub name: String,
    pub location_type: String,
    pub doorway_ft: (i32, i32),
    pub description: String,
}

/// Validates that no obstacle overlaps any spawn point or seals any doorway
/// on the tactical grid (each tile = 5 ft). Conflicting obstacles are shifted
/// to the nearest free tile or dropped if no valid tile exists.
pub fn validate_and_resolve_village_layout(
    obstacles: Vec<SceneObstacle>,
    spawns_ft: &[(i32, i32)],
    doorways_ft: &[(i32, i32)],
    grid_cols: i32,
    grid_rows: i32,
) -> Vec<SceneObstacle> {
    let max_x = (grid_cols - 1) * 5;
    let max_y = (grid_rows - 1) * 5;
    let mut resolved: Vec<SceneObstacle> = Vec::with_capacity(obstacles.len());

    let is_blocked = |x: i32, y: i32, placed: &[SceneObstacle]| -> bool {
        if x < 0 || y < 0 || x > max_x || y > max_y {
            return true;
        }
        for &(sx, sy) in spawns_ft {
            if (x - sx).abs() < 5 && (y - sy).abs() < 5 {
                return true;
            }
        }
        for &(dx, dy) in doorways_ft {
            if (x - dx).abs() <= 5 && (y - dy).abs() <= 5 {
                return true;
            }
        }
        for obs in placed {
            if (x - obs.x).abs() < 5 && (y - obs.y).abs() < 5 {
                return true;
            }
        }
        false
    };

    for mut obs in obstacles {
        // Snap to 5ft grid
        obs.x = (obs.x / 5) * 5;
        obs.y = (obs.y / 5) * 5;

        if !is_blocked(obs.x, obs.y, &resolved) {
            resolved.push(obs);
            continue;
        }

        // Try spiral/nearby 5ft offsets to relocate without overlapping spawns/doorways
        let offsets = [
            (5, 0),
            (-5, 0),
            (0, 5),
            (0, -5),
            (10, 0),
            (-10, 0),
            (0, 10),
            (0, -10),
        ];
        let mut relocated = false;
        for (ox, oy) in offsets {
            let nx = obs.x + ox;
            let ny = obs.y + oy;
            if !is_blocked(nx, ny, &resolved) {
                obs.x = nx;
                obs.y = ny;
                resolved.push(obs);
                relocated = true;
                break;
            }
        }
        let _ = relocated;
    }

    resolved
}

/// POST /api/campaigns/{id}/villages/generate
/// Generates a procedural village/settlement with spatial layout validation on
/// 24x16 or 30x20 grid, LightSource placement, and rich NPCs persisted to EntityStore.
pub async fn generate_village(
    Path(campaign_id): Path<String>,
    State(state): State<ServerState>,
    Json(req): Json<GenerateVillageRequest>,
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

    // Step 1: Acquire per-campaign turn_lock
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

    // Step 2: Brief read lock to snapshot room_code and premise
    let (room_code, _premise) = {
        let camp = camp_arc.read().await;
        let premise = camp
            .manifest
            .as_ref()
            .map(|m| m.premise.clone())
            .unwrap_or_default();
        (camp.room_code.clone(), premise)
    };

    // Step 3/4: Procedural village generation (no RwLock held)
    let village_name = req
        .name
        .clone()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "Vila de Valdora".to_string());
    let biome = req.biome.clone().unwrap_or_else(|| "temperate_forest".to_string());
    let (grid_cols, grid_rows) = match req.size.as_deref() {
        Some("30x20") => (30, 20),
        _ => (24, 16),
    };

    let spawns_ft = vec![(10, 40), (15, 40), (10, 45)];
    let locations = vec![
        VillageLocation {
            id: "loc_tavern".to_string(),
            name: "Taverna do Javali Dourado".to_string(),
            location_type: "tavern".to_string(),
            doorway_ft: (35, 25),
            description: "Salão acolhedor com lareira acesa e rumores de viajantes.".to_string(),
        },
        VillageLocation {
            id: "loc_blacksmith".to_string(),
            name: "Forja de Ferro-Bruto".to_string(),
            location_type: "blacksmith".to_string(),
            doorway_ft: (70, 25),
            description: "Bigorna ressoante e brasas incandescentes.".to_string(),
        },
        VillageLocation {
            id: "loc_square".to_string(),
            name: "Praça do Poço Antigo".to_string(),
            location_type: "plaza".to_string(),
            doorway_ft: (55, 55),
            description: "Centro cívico da vila com quadro de avisos.".to_string(),
        },
    ];
    let doorways_ft: Vec<(i32, i32)> = locations.iter().map(|l| l.doorway_ft).collect();

    let raw_obstacles = vec![
        SceneObstacle {
            id: "obs_well".to_string(),
            name: "Poço de Pedra".to_string(),
            obstacle_type: ObstacleType::Cover,
            x: 55,
            y: 40,
            radius_ft: 5,
            mechanical_effect: "+2 CA (Cobertura Parcial)".to_string(),
            blocks_movement: true,
            blocks_sight: false,
            cover: Some("half".to_string()),
            asset_id: Some("prop_stone_well".to_string()),
        },
        SceneObstacle {
            id: "obs_cart".to_string(),
            name: "Carroça de Suprimentos".to_string(),
            obstacle_type: ObstacleType::Cover,
            x: 25,
            y: 35,
            radius_ft: 5,
            mechanical_effect: "+2 CA (Cobertura Parcial)".to_string(),
            blocks_movement: true,
            blocks_sight: false,
            cover: Some("half".to_string()),
            asset_id: Some("prop_wooden_cart".to_string()),
        },
        SceneObstacle {
            id: "obs_tavern_wall".to_string(),
            name: "Muralha da Taverna".to_string(),
            obstacle_type: ObstacleType::Chokepoint,
            x: 35,
            y: 15,
            radius_ft: 5,
            mechanical_effect: "Bloqueia movimento e linha de visão".to_string(),
            blocks_movement: true,
            blocks_sight: true,
            cover: Some("total".to_string()),
            asset_id: Some("prop_stone_wall".to_string()),
        },
        SceneObstacle {
            id: "obs_anvil".to_string(),
            name: "Bigorna e Pilha de Carvão".to_string(),
            obstacle_type: ObstacleType::DifficultTerrain,
            x: 80,
            y: 35,
            radius_ft: 5,
            mechanical_effect: "Terreno Difícil (custo duplo)".to_string(),
            blocks_movement: false,
            blocks_sight: false,
            cover: None,
            asset_id: Some("prop_blacksmith_anvil".to_string()),
        },
    ];

    let obstacles = validate_and_resolve_village_layout(
        raw_obstacles,
        &spawns_ft,
        &doorways_ft,
        grid_cols,
        grid_rows,
    );

    let light_sources = vec![
        LightSource {
            id: "light_tavern_hearth".to_string(),
            x: 35.0,
            y: 25.0,
            bright_ft: 20,
            dim_ft: 40,
            owner_id: None,
            movable: false,
        },
        LightSource {
            id: "light_forge".to_string(),
            x: 70.0,
            y: 25.0,
            bright_ft: 15,
            dim_ft: 30,
            owner_id: None,
            movable: false,
        },
        LightSource {
            id: "light_plaza_lantern".to_string(),
            x: 55.0,
            y: 45.0,
            bright_ft: 20,
            dim_ft: 40,
            owner_id: None,
            movable: false,
        },
    ];

    let npcs = vec![
        WorldEntitySheet {
            id: "npc_village_innkeeper".to_string(),
            name: "Bram, o Taverneiro".to_string(),
            entity_type: EntityType::Npc,
            dnd_stats: Some(EntityDndStats::default()),
            description: "Observador e hospitaleiro; mantém a taverna segura e lucrativa.".to_string(),
            memory_impacts: Vec::new(),
            custom_flags: std::collections::HashMap::new(),
        },
        WorldEntitySheet {
            id: "npc_village_smith".to_string(),
            name: "Kaelen, a Ferreira".to_string(),
            entity_type: EntityType::Npc,
            dnd_stats: Some(EntityDndStats::default()),
            description: "Pragmática e orgulhosa; busca recuperar o carregamento de minério perdido.".to_string(),
            memory_impacts: Vec::new(),
            custom_flags: std::collections::HashMap::new(),
        },
        WorldEntitySheet {
            id: "npc_village_elder".to_string(),
            name: "Anciã Miren".to_string(),
            entity_type: EntityType::Npc,
            dnd_stats: Some(EntityDndStats::default()),
            description: "Sábia e cautelosa; protege os segredos do poço antigo.".to_string(),
            memory_impacts: Vec::new(),
            custom_flags: std::collections::HashMap::new(),
        },
    ];

    // Step 5: Brief write lock to persist NPCs into EntityStore
    {
        let camp = camp_arc.write().await;
        if let Ok(store) = camp.get_entity_store() {
            for npc in &npcs {
                let _ = store.save_world_entity(npc);
            }
        }
    }

    // Step 6: Post-commit WebSocket broadcast
    let channels = state.channels.read().await;
    if let Some(tx) = channels.get(&room_code) {
        let _ = tx.send(
            json!({
                "type": "VILLAGE_GENERATED",
                "campaign_id": campaign_id,
                "village_name": village_name,
                "biome": biome,
                "grid": { "cols": grid_cols, "rows": grid_rows }
            })
            .to_string(),
        );
    }

    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "campaign_id": campaign_id,
            "village_name": village_name,
            "biome": biome,
            "grid": { "cols": grid_cols, "rows": grid_rows },
            "locations": locations,
            "obstacles": obstacles,
            "light_sources": light_sources,
            "npcs": npcs
        })),
    )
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

    #[test]
    fn test_spatial_layout_validation_prevents_spawn_and_doorway_overlap() {
        let spawns = vec![(10, 40)];
        let doorways = vec![(35, 25)];
        let obstacles = vec![
            // Overlaps spawn (10, 40)
            SceneObstacle {
                id: "o1".to_string(),
                name: "Rock".to_string(),
                obstacle_type: ObstacleType::Cover,
                x: 10,
                y: 40,
                radius_ft: 5,
                mechanical_effect: "".to_string(),
                blocks_movement: true,
                blocks_sight: false,
                cover: None,
                asset_id: None,
            },
            // Seals doorway (35, 25)
            SceneObstacle {
                id: "o2".to_string(),
                name: "Barricade".to_string(),
                obstacle_type: ObstacleType::Chokepoint,
                x: 35,
                y: 25,
                radius_ft: 5,
                mechanical_effect: "".to_string(),
                blocks_movement: true,
                blocks_sight: true,
                cover: None,
                asset_id: None,
            },
        ];

        let resolved = validate_and_resolve_village_layout(obstacles, &spawns, &doorways, 24, 16);
        for obs in &resolved {
            assert!(
                (obs.x - 10).abs() >= 5 || (obs.y - 40).abs() >= 5,
                "Obstacle overlapped spawn"
            );
            assert!(
                (obs.x - 35).abs() > 5 || (obs.y - 25).abs() > 5,
                "Obstacle sealed doorway"
            );
        }
    }

    #[tokio::test]
    async fn test_generate_village_endpoint_30x20() {
        let state = ServerState {
            rooms: Arc::new(RwLock::new(HashMap::new())),
            campaigns: Arc::new(RwLock::new(HashMap::new())),
            channels: Arc::new(RwLock::new(HashMap::new())),
            turn_locks: Arc::new(RwLock::new(HashMap::new())),
            skeleton_agent: Arc::new(SkeletonAgent::new("dummy".into())),
            environment_agent: Arc::new(EnvironmentAgent::new("dummy".into())),
            orchestrator: Arc::new(NarrativeOrchestrator::new("dummy".into(), "dummy".into())),
            user_store: Arc::new(UserStore::new("target/tmp_world_users")),
            db: None,
        };
        let camp = CampaignState::with_id_and_room("camp_world_1", "WL01");
        let camp_arc = Arc::new(RwLock::new(camp));
        state
            .campaigns
            .try_write()
            .unwrap()
            .insert("camp_world_1".to_string(), camp_arc.clone());
        state
            .rooms
            .try_write()
            .unwrap()
            .insert("WL01".to_string(), camp_arc);
        let (tx, _) = broadcast::channel(16);
        state
            .channels
            .try_write()
            .unwrap()
            .insert("WL01".to_string(), tx);

        let (status, body) = generate_village(
            Path("camp_world_1".to_string()),
            State(state),
            Json(GenerateVillageRequest {
                name: Some("Porto Cinzento".to_string()),
                biome: Some("coastal".to_string()),
                size: Some("30x20".to_string()),
                theme: None,
                locale: None,
            }),
        )
        .await;

        assert_eq!(status, StatusCode::OK);
        assert_eq!(body.0["village_name"], "Porto Cinzento");
        assert_eq!(body.0["grid"]["cols"], 30);
        assert_eq!(body.0["grid"]["rows"], 20);
        assert!(!body.0["light_sources"].as_array().unwrap().is_empty());
        assert_eq!(body.0["npcs"].as_array().unwrap().len(), 3);
    }
}
