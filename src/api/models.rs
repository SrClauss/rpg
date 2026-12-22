use serde::{Deserialize, Serialize};
use serde_json::Value;
use utoipa::ToSchema;

// =========================================================================
// Health & Sistema
// =========================================================================

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct HealthResponse {
    #[schema(example = "online")]
    pub status: String,
    #[schema(example = "rpg-engine-rust")]
    pub engine: String,
    #[schema(example = "D&D 5e Deterministic")]
    pub rules: String,
    #[schema(example = "WebSockets Active")]
    pub multiplayer: String,
    #[schema(example = "0.2.0")]
    pub version: String,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct ApiResponse<T> {
    #[schema(example = "ok")]
    pub status: String,
    pub message: Option<String>,
    pub data: Option<T>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct ErrorResponse {
    #[schema(example = "error")]
    pub status: String,
    #[schema(example = "Descrição do erro ocorrido")]
    pub message: String,
}

// =========================================================================
// Campanhas
// =========================================================================

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct AnalyzePremiseRequest {
    #[schema(example = "Um culto sombrio despertou uma besta ancestral sob as catacumbas da cidade.")]
    pub premise: String,
    #[schema(example = "Fantasia Sombria")]
    pub literary_style: String,
    #[schema(example = "balanced")]
    pub ai_creative_freedom: String,
    #[schema(example = 10)]
    pub dramatic_focus_slider: Option<u32>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct AnalyzePremiseResponse {
    #[schema(example = "ok")]
    pub status: String,
    pub analysis: Value,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct CreateCampaignRequest {
    #[serde(default)]
    #[schema(example = "Nas profundezas do pântano de cinzas, o lich sussurra...")]
    pub premise: String,
    #[serde(default)]
    #[schema(example = "Fantasia Sombria")]
    pub literary_style: String,
    #[serde(default)]
    #[schema(example = "Theron de Valen")]
    pub host_player_name: String,
    #[serde(default)]
    #[schema(example = "Paladin")]
    pub host_class: String,
    #[serde(default)]
    #[schema(default)]
    pub custom_monsters: Vec<Value>,
    #[serde(default)]
    #[schema(example = "balanced")]
    pub ai_creative_freedom: String,
    #[serde(default)]
    #[schema(example = "d20")]
    pub story_focus: String,
    #[serde(default)]
    #[schema(example = 12)]
    pub dramatic_focus_slider: Option<u32>,
    #[serde(default)]
    pub party: Option<Vec<Value>>,
    #[serde(default)]
    #[schema(example = "A Coroa de Cinzas")]
    pub title: Option<String>,
    #[serde(default)]
    #[schema(example = "premise")]
    pub origin: Option<String>, // "ready_made" | "premise" | "skeleton"
    #[serde(default)]
    #[schema(example = "balanced")]
    pub style: Option<String>, // "roleplay" | "balanced" | "combat"
    #[serde(default)]
    #[schema(example = "solo")]
    pub mode: Option<String>, // "solo" | "group"
    #[serde(default)]
    pub ready_made_id: Option<String>,
    #[serde(default)]
    pub manual_skeleton: Option<Value>,
    #[serde(default)]
    #[schema(example = 1)]
    pub starting_level: Option<u8>,
    #[serde(default)]
    #[schema(example = "Clausemberg")]
    pub protagonist_name: Option<String>,
    #[serde(default)]
    #[schema(example = 3)]
    pub target_acts: Option<u32>,
    #[serde(default)]
    pub progress_job_id: Option<String>,
}

fn default_lobby_race() -> String {
    "Humano".to_string()
}

#[derive(Serialize, Deserialize, Debug, Clone, ToSchema)]
pub struct LobbyHeroInput {
    #[serde(default)]
    pub hero_id: Option<String>,
    #[serde(default)]
    pub player_id: Option<String>,
    pub name: String,
    #[serde(default = "default_lobby_race")]
    pub race: String,
    pub class_name: String,
    #[serde(default)]
    pub avatar_url: Option<String>,
    #[serde(default)]
    pub stats: Value,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct SelectLobbyHeroesRequest {
    #[serde(default)]
    pub player_id: Option<String>,
    pub heroes: Vec<LobbyHeroInput>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct LobbyChatRequest {
    pub sender_id: String,
    pub sender_name: String,
    pub text: String,
}

#[derive(Serialize, Deserialize, Debug, Default, ToSchema)]
pub struct StartFirstSceneRequest {
    #[serde(default)]
    pub title: Option<String>,
    #[serde(default)]
    pub location: Option<String>,
    #[serde(default)]
    pub player_id: Option<String>,
    #[serde(default)]
    pub player_code: Option<String>,
    #[serde(default)]
    pub progress_job_id: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Default, ToSchema)]
pub struct ConcludeCampaignRequest {
    #[serde(default)]
    pub final_notes: Option<String>,
    #[serde(default)]
    pub player_id: Option<String>,
    #[serde(default)]
    pub player_code: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct CreateCampaignResponse {
    #[schema(example = "ok")]
    pub status: String,
    #[schema(example = "b7a2d480-1234-4567-89ab-cdef01234567")]
    pub campaign_id: String,
    #[schema(example = "XK9P")]
    pub room_code: String,
    #[schema(example = "player_host_a1b2c3")]
    pub host_player_id: String,
    #[schema(example = "H4TK")]
    pub host_player_code: String,
    pub manifest: Value,
    pub initial_scene: Option<Value>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct JoinCampaignRequest {
    pub campaign_id: Option<String>,
    #[schema(example = "XK9P")]
    pub room_code: String,
    #[schema(example = "Aria das Sombras")]
    pub player_name: String,
    #[schema(example = "Rogue")]
    pub class_name: String,
    #[schema(example = "R2D2")]
    pub player_code: Option<String>,
    #[schema(example = false)]
    pub is_single_terminal: Option<bool>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct JoinCampaignResponse {
    #[schema(example = "ok")]
    pub status: String,
    #[schema(example = "b7a2d480-1234-4567-89ab-cdef01234567")]
    pub campaign_id: String,
    #[schema(example = "player_2_9f8e7d")]
    pub player_id: String,
    #[schema(example = "XK9P")]
    pub room_code: String,
    #[schema(example = "R2D2")]
    pub player_code: String,
    #[schema(example = 2)]
    pub player_number: usize,
    pub current_scene: Option<Value>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct AddLocalPlayerRequest {
    #[schema(example = "b7a2d480-1234-4567-89ab-cdef01234567")]
    pub campaign_id: String,
    #[schema(example = "Kaelen")]
    pub player_name: String,
    #[schema(example = "Wizard")]
    pub class_name: String,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct SyncPartyRequest {
    pub party: Vec<Value>,
}

// =========================================================================
// Cenas Vivas & Combate Tático
// =========================================================================

#[derive(Serialize, Deserialize, Debug, Default, ToSchema)]
pub struct StartSceneRequest {
    #[serde(default)]
    #[schema(example = "A Emboscada na Ponte Caída")]
    pub title: Option<String>,
    #[serde(default)]
    #[schema(example = "Desfiladeiro dos Lamentos")]
    pub location: Option<String>,
    #[serde(default)]
    #[schema(example = json!(["Sobreviver à emboscada dos goblins", "Proteger a carruagem mercante"]))]
    pub objectives: Vec<String>,
    #[serde(default)]
    pub player_id: Option<String>,
    #[serde(default)]
    pub player_code: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Default, ToSchema)]
pub struct NextSceneRequest {
    #[serde(default)]
    pub title: Option<String>,
    #[serde(default)]
    pub location: Option<String>,
    #[serde(default)]
    pub player_id: Option<String>,
    #[serde(default)]
    pub player_code: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, ToSchema)]
pub struct SceneMoveRequest {
    #[schema(example = "player_host_a1b2c3")]
    pub actor_id: String,
    #[schema(example = 17.5)]
    pub x: f64,
    #[schema(example = 22.5)]
    pub y: f64,
    pub player_id: Option<String>,
    pub player_code: Option<String>,
    /// Trajetória sequencial de passos calculados (waypoints) para validação passo a passo de armadilhas e testes
    #[serde(default)]
    pub trajectory: Option<Vec<(f64, f64)>>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct EndTurnRequest {
    pub actor_id: Option<String>,
    pub player_id: Option<String>,
    pub player_code: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct ClaimItemRequest {
    #[schema(example = "loot_espada_longa_1")]
    pub item_id: String,
    #[schema(example = "Theron de Valen")]
    pub player_name: String,
    #[serde(default)]
    pub actor_id: Option<String>,
    #[serde(default)]
    pub player_id: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Default, ToSchema)]
pub struct ResolveSceneRequest {
    #[serde(default)]
    #[schema(example = "manual")]
    pub reason: Option<String>,
    #[serde(default)]
    pub summary: Option<String>,
    #[serde(default)]
    pub force: Option<bool>,
    #[serde(default)]
    pub player_id: Option<String>,
    #[serde(default)]
    pub player_code: Option<String>,
}

// =========================================================================
// Ações de Turno (Três Vias)
// =========================================================================

fn default_turn_via_type() -> String {
    "via1".to_string()
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct TurnActionRequest {
    #[serde(default = "default_turn_via_type")]
    #[schema(example = "via1")]
    pub via_type: String,
    #[serde(default)]
    #[schema(example = "atk_espada_longa")]
    pub action_id: Option<String>,
    #[serde(default)]
    #[schema(example = "Avanço com meu escudo erguido e desfiro um golpe rápido na criatura.")]
    pub player_text: Option<String>,
    #[serde(default)]
    #[schema(example = "Theron")]
    pub character_name: String,
    #[serde(default)]
    #[schema(example = "Paladin")]
    pub class_name: String,
    #[serde(default)]
    pub actor_id: Option<String>,
    #[serde(default)]
    pub campaign_id: Option<String>,
    #[serde(default)]
    pub player_id: Option<String>,
    #[serde(default)]
    pub player_code: Option<String>,
    #[serde(default)]
    pub locale: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct TurnActionResponse {
    #[schema(example = "processed")]
    pub status: String,
    #[schema(example = true)]
    pub requires_mechanic: bool,
    #[schema(example = "Ataque corpo-a-corpo")]
    pub detected_intent: String,
    pub roll_result: Option<Value>,
    #[schema(example = "Sua lâmina resvala na carapaça da criatura, arrancando faíscas.")]
    pub narrative_feedback: String,
}

// =========================================================================
// Chat & Mensagens
// =========================================================================

fn default_chat_sender_id() -> String {
    "player_local".to_string()
}

fn default_chat_sender_name() -> String {
    "Aventureiro".to_string()
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct SendChatMessageRequest {
    #[serde(default = "default_chat_sender_id")]
    #[schema(example = "player_host_a1b2c3")]
    pub sender_id: String,
    #[serde(default = "default_chat_sender_name", alias = "sender")]
    #[schema(example = "Theron")]
    pub sender_name: String,
    #[serde(default, alias = "message")]
    #[schema(example = "Cuidado com os flancos!")]
    pub text: String,
    #[serde(default)]
    #[schema(example = false)]
    pub is_action: bool,
}

// =========================================================================
// Autenticação SaaS (Argon2id)
// =========================================================================

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct RegisterRequest {
    #[schema(example = "mestre@exemplo.com")]
    pub email: String,
    #[schema(example = "Mestre Supremo")]
    pub name: String,
    #[schema(example = "SenhaSegura123!")]
    pub password: String,
    #[serde(default)]
    pub preferred_locale: Option<String>,
    #[serde(default)]
    #[schema(example = "LOREIA-ABCD-1234")]
    pub invite_code: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct VerifyEmailRequest {
    pub token: String,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct FirebaseAuthRequest {
    pub id_token: String,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub preferred_locale: Option<String>,
    #[serde(default)]
    pub invite_code: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct ValidateInviteRequest {
    pub invite_code: String,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct ForgotPasswordRequest {
    pub email: String,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct ResetPasswordRequest {
    pub token: String,
    pub new_password: String,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct UpdateProfileRequest {
    pub name: Option<String>,
    pub preferred_locale: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct LoginRequest {
    #[schema(example = "mestre@exemplo.com")]
    pub email: String,
    #[schema(example = "SenhaSegura123!")]
    pub password: String,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct AuthResponse {
    #[schema(example = "success")]
    pub status: String,
    #[schema(example = "sess_a8b9c0d1e2f3...")]
    pub token: String,
    pub user: UserPublicSchema,
    #[schema(example = "Operação realizada com sucesso.")]
    pub message: String,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct UserPublicSchema {
    #[schema(example = "usr_1a2b3c")]
    pub id: String,
    #[schema(example = "mestre@exemplo.com")]
    pub email: String,
    #[schema(example = "Mestre Supremo")]
    pub name: String,
    #[schema(example = "host")]
    pub role: String,
    #[schema(example = "host_pro")]
    pub plan: String,
    #[schema(example = "2026-11-20T18:00:00Z")]
    pub created_at: String,
}

// =========================================================================
// Painel Administrativo SaaS
// =========================================================================

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct AdminMetricsResponse {
    #[schema(example = "ok")]
    pub status: String,
    #[schema(example = 42)]
    pub total_users: usize,
    #[schema(example = 5)]
    pub total_admins: usize,
    #[schema(example = 18)]
    pub total_hosts: usize,
    #[schema(example = 19)]
    pub total_players: usize,
    #[schema(example = 12)]
    pub host_pro_subscribers: usize,
    #[schema(example = 10)]
    pub active_campaigns_in_memory: usize,
}

#[derive(Serialize, Deserialize, Debug, ToSchema)]
pub struct AdminPremiseRequest {
    pub id: Option<String>,
    #[schema(example = "A Maldição de Sangue e Cinzas")]
    pub title: String,
    #[schema(example = "Uma névoa carmesim desce sobre o ducado nas noites sem lua...")]
    pub premise: String,
    #[schema(example = "Fantasia Sombria")]
    pub literary_style: Option<String>,
    #[schema(example = true)]
    pub auto_refine_ai: Option<bool>,
    pub custom_monsters: Option<Vec<Value>>,
    #[schema(example = json!(["vampiros", "horror", "investigacao"]))]
    pub tags: Option<Vec<String>>,
}

#[cfg(test)]
mod tests {
    use super::*;
    use utoipa::OpenApi;
    use crate::api::openapi::ApiDoc;

    #[test]
    fn test_scene_move_request_deserialize_continuous_floats() {
        let json_data = r#"{
            "actor_id": "hero_valeros",
            "x": 17.5,
            "y": 22.5
        }"#;
        let req: SceneMoveRequest = serde_json::from_str(json_data)
            .expect("Continuous floats must deserialize cleanly");
        assert_eq!(req.actor_id, "hero_valeros");
        assert!((req.x - 17.5).abs() < f64::EPSILON);
        assert!((req.y - 22.5).abs() < f64::EPSILON);
        assert!(req.player_id.is_none());
        assert!(req.player_code.is_none());
    }

    #[test]
    fn test_scene_move_request_deserialize_legacy_integers() {
        let json_data = r#"{
            "actor_id": "hero_valeros",
            "x": 15,
            "y": 20,
            "player_id": "p_host",
            "player_code": "c_code"
        }"#;
        let req: SceneMoveRequest = serde_json::from_str(json_data)
            .expect("Legacy integer coordinates must deserialize cleanly into f64");
        assert_eq!(req.actor_id, "hero_valeros");
        assert!((req.x - 15.0).abs() < f64::EPSILON);
        assert!((req.y - 20.0).abs() < f64::EPSILON);
        assert_eq!(req.player_id.as_deref(), Some("p_host"));
        assert_eq!(req.player_code.as_deref(), Some("c_code"));
    }

    #[test]
    fn test_scene_move_request_roundtrip_serialization() {
        let original = SceneMoveRequest {
            actor_id: "hero_valeros".to_string(),
            x: 17.5,
            y: 22.5,
            player_id: Some("p1".to_string()),
            player_code: None,
            trajectory: None,
        };
        let serialized = serde_json::to_string(&original).expect("Serialization failed");
        let parsed: SceneMoveRequest = serde_json::from_str(&serialized).expect("Deserialization failed");
        assert_eq!(parsed, original);
    }

    #[test]
    fn test_utoipa_openapi_schema_contains_double_type() {
        let openapi = ApiDoc::openapi();
        let schemas = openapi
            .components
            .expect("OpenAPI doc missing components")
            .schemas;
        let schema = schemas
            .get("SceneMoveRequest")
            .expect("SceneMoveRequest schema not registered in OpenAPI");
        let schema_value = serde_json::to_value(schema).expect("Failed to serialize schema");

        let x_prop = &schema_value["properties"]["x"];
        assert_eq!(x_prop["type"], "number");
        assert_eq!(x_prop["format"], "double");

        let y_prop = &schema_value["properties"]["y"];
        assert_eq!(y_prop["type"], "number");
        assert_eq!(y_prop["format"], "double");
    }
}
