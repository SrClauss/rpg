use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct SceneObjective {
    pub id: String,
    pub description: String,
    pub completed: bool,
    pub completion_trigger: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
pub enum SceneResolutionReason {
    ObjectivesCompleted,
    PartyDeparted,
    PartyDefeated,
    ManualResolution,
}

fn default_base_speed_ft() -> u32 {
    30
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ActionsBudget {
    pub action_used: bool,
    pub bonus_action_used: bool,
    pub reaction_used: bool,
    pub movement_remaining_ft: u32,
    #[serde(default = "default_base_speed_ft")]
    pub base_speed_ft: u32,
}

impl Default for ActionsBudget {
    fn default() -> Self {
        Self::with_speed(30)
    }
}

impl ActionsBudget {
    pub fn with_speed(speed_ft: u32) -> Self {
        let clamped = speed_ft.max(5);
        Self {
            action_used: false,
            bonus_action_used: false,
            reaction_used: false,
            movement_remaining_ft: clamped,
            base_speed_ft: clamped,
        }
    }

    pub fn reset_turn(&mut self) {
        self.action_used = false;
        self.bonus_action_used = false;
        self.reaction_used = false;
        self.movement_remaining_ft = self.base_speed_ft.max(5);
    }

    pub fn reset_turn_with_speed(&mut self, speed_ft: u32) {
        self.base_speed_ft = speed_ft.max(5);
        self.reset_turn();
    }
}

fn default_is_hostile() -> bool {
    false
}

fn default_hp() -> i32 {
    0
}

fn default_ac() -> i32 {
    13
}

fn default_true() -> bool {
    true
}

#[derive(Serialize, Deserialize, Debug, Clone, Copy, PartialEq, Eq)]
pub struct SpriteCoords {
    pub row: u32,
    pub col: u32,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct TurnParticipant {
    pub id: String,
    pub name: String,
    pub is_player: bool,
    #[serde(default = "default_is_hostile")]
    pub is_hostile: bool,
    pub initiative: i32,
    #[serde(default)]
    pub initiative_roll: i32,
    #[serde(default)]
    pub initiative_modifier: i32,
    #[serde(default = "default_hp")]
    pub current_hp: i32,
    #[serde(default = "default_hp")]
    pub max_hp: i32,
    #[serde(default = "default_ac")]
    pub armor_class: i32,
    #[serde(default)]
    pub is_dead: bool,
    pub actions_budget: ActionsBudget,
    #[serde(default)]
    pub position: Option<(f64, f64)>, // Coordenadas contínuas em pés no campo de batalha (sub-grade)
    #[serde(default)]
    pub token_role: Option<String>, // ex: "Fighter", "Ranger", "Inimigo", "Chefe", "Aliado"
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub token_image: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sprite_coords: Option<SpriteCoords>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub active_conditions: Vec<String>,
}

impl TurnParticipant {
    /// Converte a coordenada contínua em pés (passos de 5ft) em quadros inteiros no grid (gx, gy)
    pub fn grid_position(&self) -> Option<(i32, i32)> {
        self.position.map(|(px, py)| ((px / 5.0).floor() as i32, (py / 5.0).floor() as i32))
    }

    pub fn has_condition(&self, cond: &str) -> bool {
        self.active_conditions
            .iter()
            .any(|c| c.eq_ignore_ascii_case(cond))
    }

    pub fn add_condition(&mut self, cond: &str) {
        if !self.has_condition(cond) {
            self.active_conditions.push(cond.to_string());
        }
    }

    pub fn remove_condition(&mut self, cond: &str) {
        self.active_conditions
            .retain(|c| !c.eq_ignore_ascii_case(cond));
    }

    pub fn get_temp_hp(&self) -> i32 {
        self.active_conditions
            .iter()
            .find_map(|c| c.strip_prefix("TempHP:").and_then(|v| v.parse::<i32>().ok()))
            .unwrap_or(0)
            .max(0)
    }

    pub fn set_temp_hp(&mut self, amount: i32) {
        let cur = self.get_temp_hp();
        let next = cur.max(amount.max(0));
        self.active_conditions.retain(|c| !c.starts_with("TempHP:"));
        if next > 0 {
            self.active_conditions.push(format!("TempHP:{}", next));
        }
    }

    pub fn set_wild_shape(&mut self, form: &crate::rules::character::entity::WildShapeForm) {
        self.active_conditions
            .retain(|c| !c.to_lowercase().starts_with("wildshape:") && !c.to_lowercase().starts_with("wild_shape:"));
        self.active_conditions
            .push(format!("WildShape:{}", form.beast_name));
        self.active_conditions.push(format!(
            "WildShape:data:{}|{}|{}|{}|{}|{}|{}|{}|{}|{}",
            form.current_hp,
            form.max_hp,
            form.armor_class,
            form.str_score,
            form.dex_score,
            form.con_score,
            form.speed_ft,
            form.cr,
            form.has_swim_speed,
            form.has_fly_speed
        ));
    }

    pub fn get_wild_shape(&self) -> Option<crate::rules::character::entity::WildShapeForm> {
        let mut beast_name: Option<String> = None;
        let mut data_str: Option<&str> = None;

        for c in &self.active_conditions {
            let low = c.to_lowercase();
            if let Some(rest) = low.strip_prefix("wildshape:data:") {
                let _ = rest;
                data_str = c.split_once(':').and_then(|(_, r)| r.split_once(':').map(|(_, d)| d));
            } else if low.starts_with("wildshape:") || low.starts_with("wild_shape:") {
                if let Some((_, name)) = c.split_once(':') {
                    beast_name = Some(name.trim().to_string());
                }
            }
        }

        let name = beast_name?;
        if let Some(raw) = data_str {
            let parts: Vec<&str> = raw.split('|').collect();
            if parts.len() >= 10 {
                if let (
                    Ok(cur_hp),
                    Ok(max_hp),
                    Ok(ac),
                    Ok(str_s),
                    Ok(dex_s),
                    Ok(con_s),
                    Ok(spd),
                    Ok(cr),
                    Ok(swim),
                    Ok(fly),
                ) = (
                    parts[0].parse::<i32>(),
                    parts[1].parse::<i32>(),
                    parts[2].parse::<i32>(),
                    parts[3].parse::<u8>(),
                    parts[4].parse::<u8>(),
                    parts[5].parse::<u8>(),
                    parts[6].parse::<u32>(),
                    parts[7].parse::<f32>(),
                    parts[8].parse::<bool>(),
                    parts[9].parse::<bool>(),
                ) {
                    return Some(crate::rules::character::entity::WildShapeForm {
                        beast_name: name,
                        max_hp,
                        current_hp: cur_hp,
                        armor_class: ac,
                        str_score: str_s,
                        dex_score: dex_s,
                        con_score: con_s,
                        speed_ft: spd,
                        cr,
                        has_swim_speed: swim,
                        has_fly_speed: fly,
                    });
                }
            }
        }

        let low_name = name.to_lowercase().replace([' ', '_', '-'], "");
        let form = match low_name.as_str() {
            "brownbear" | "ursopardo" | "bear" | "urso" => crate::rules::character::entity::WildShapeForm {
                beast_name: name,
                max_hp: 34,
                current_hp: 34,
                armor_class: 11,
                str_score: 19,
                dex_score: 10,
                con_score: 16,
                speed_ft: 40,
                cr: 1.0,
                has_swim_speed: false,
                has_fly_speed: false,
            },
            "direwolf" | "loboatroz" => crate::rules::character::entity::WildShapeForm {
                beast_name: name,
                max_hp: 37,
                current_hp: 37,
                armor_class: 14,
                str_score: 17,
                dex_score: 15,
                con_score: 15,
                speed_ft: 50,
                cr: 1.0,
                has_swim_speed: false,
                has_fly_speed: false,
            },
            "wolf" | "lobo" => crate::rules::character::entity::WildShapeForm {
                beast_name: name,
                max_hp: 11,
                current_hp: 11,
                armor_class: 13,
                str_score: 12,
                dex_score: 15,
                con_score: 12,
                speed_ft: 40,
                cr: 0.25,
                has_swim_speed: false,
                has_fly_speed: false,
            },
            "giantspider" | "aranhagigante" => crate::rules::character::entity::WildShapeForm {
                beast_name: name,
                max_hp: 26,
                current_hp: 26,
                armor_class: 14,
                str_score: 14,
                dex_score: 16,
                con_score: 12,
                speed_ft: 30,
                cr: 1.0,
                has_swim_speed: false,
                has_fly_speed: false,
            },
            _ => crate::rules::character::entity::WildShapeForm {
                beast_name: name,
                max_hp: 15,
                current_hp: 15,
                armor_class: 12,
                str_score: 14,
                dex_score: 12,
                con_score: 13,
                speed_ft: 30,
                cr: 0.25,
                has_swim_speed: false,
                has_fly_speed: false,
            },
        };
        Some(form)
    }

    pub fn clear_wild_shape(&mut self) {
        self.active_conditions
            .retain(|c| !c.to_lowercase().starts_with("wildshape:") && !c.to_lowercase().starts_with("wild_shape:"));
    }

    pub fn effective_armor_class(&self) -> i32 {
        let base_ac = self
            .get_wild_shape()
            .map(|ws| ws.armor_class)
            .unwrap_or(self.armor_class);
        let shield_bonus = if self.has_condition("ShieldSpell") { 5 } else { 0 };
        let spell_bonus = self
            .active_conditions
            .iter()
            .filter_map(|c| c.strip_prefix("BonusAC:").and_then(|v| v.parse::<i32>().ok()))
            .sum::<i32>();
        base_ac + shield_bonus + spell_bonus
    }

    pub fn apply_damage_with_wild_shape(
        &mut self,
        dmg: i32,
    ) -> (i32, crate::rules::character::entity::WildShapeDamageResult) {
        if dmg <= 0 {
            return (
                0,
                crate::rules::character::entity::WildShapeDamageResult {
                    beast_damage: 0,
                    overflow_damage: 0,
                    reverted: false,
                },
            );
        }
        let cur_temp = self.get_temp_hp();
        let absorbed = cur_temp.min(dmg);
        let rem_temp = cur_temp - absorbed;
        self.active_conditions.retain(|c| !c.starts_with("TempHP:"));
        if rem_temp > 0 {
            self.active_conditions.push(format!("TempHP:{}", rem_temp));
        }

        let after_temp = dmg - absorbed;
        let mut ws_opt = self.get_wild_shape();
        let ws_res =
            crate::rules::character::entity::apply_wild_shape_damage(&mut ws_opt, after_temp);
        if ws_res.reverted {
            self.clear_wild_shape();
        } else if let Some(updated) = ws_opt {
            self.set_wild_shape(&updated);
        }

        self.current_hp = (self.current_hp - ws_res.overflow_damage).max(0);
        (absorbed, ws_res)
    }

    pub fn apply_damage_with_temp_hp(&mut self, dmg: i32) -> (i32, i32) {
        let (absorbed, ws_res) = self.apply_damage_with_wild_shape(dmg);
        (absorbed, ws_res.overflow_damage)
    }

    pub fn set_concentration(&mut self, spell_name: &str) {
        self.active_conditions
            .retain(|c| !c.starts_with("Concentrating:"));
        self.active_conditions
            .push(format!("Concentrating:{}", spell_name));
    }

    pub fn get_concentration(&self) -> Option<String> {
        self.active_conditions
            .iter()
            .find_map(|c| c.strip_prefix("Concentrating:").map(str::to_string))
    }

    pub fn clear_concentration(&mut self) {
        self.active_conditions
            .retain(|c| !c.starts_with("Concentrating:"));
    }

    pub fn death_save_counts(&self) -> (u8, u8) {
        let succ = self
            .active_conditions
            .iter()
            .find_map(|c| c.strip_prefix("DeathSuccess:").and_then(|v| v.parse::<u8>().ok()))
            .unwrap_or(0);
        let fail = self
            .active_conditions
            .iter()
            .find_map(|c| c.strip_prefix("DeathFailure:").and_then(|v| v.parse::<u8>().ok()))
            .unwrap_or(0);
        (succ, fail)
    }

    pub fn set_death_save_counts(&mut self, succ: u8, fail: u8) {
        self.active_conditions
            .retain(|c| !c.starts_with("DeathSuccess:") && !c.starts_with("DeathFailure:"));
        if succ > 0 {
            self.active_conditions.push(format!("DeathSuccess:{}", succ));
        }
        if fail > 0 {
            self.active_conditions.push(format!("DeathFailure:{}", fail));
        }
    }

    pub fn clear_death_saves(&mut self) {
        self.active_conditions.retain(|c| {
            !c.starts_with("DeathSuccess:")
                && !c.starts_with("DeathFailure:")
                && c != "Stabilized"
        });
    }

    pub fn reset_turn_state(&mut self) {
        self.actions_budget.reset_turn();
        self.remove_condition("SneakUsedThisTurn");
        self.remove_condition("Dodging");
        self.remove_condition("Disengaging");
        self.remove_condition("BonusSpellCast");
        self.remove_condition("ActionLeveledSpellCast");
        self.remove_condition("ShieldSpell");
        self.remove_condition("UncannyDodgeReady");
    }
}

#[derive(Serialize, Deserialize, Debug, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ViaType {
    #[serde(alias = "via1")]
    Via1,
    #[serde(alias = "via2")]
    Via2,
    #[serde(alias = "via3")]
    Via3,
    EndTurn,
}

impl ViaType {
    pub fn as_str(&self) -> &'static str {
        match self {
            ViaType::Via1 => "via1",
            ViaType::Via2 => "via2",
            ViaType::Via3 => "via3",
            ViaType::EndTurn => "end_turn",
        }
    }
}

impl std::fmt::Display for ViaType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.as_str())
    }
}

impl std::str::FromStr for ViaType {
    type Err = String;
    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s.to_lowercase().trim() {
            "via1" | "via_1" => Ok(ViaType::Via1),
            "via2" | "via_2" => Ok(ViaType::Via2),
            "via3" | "via_3" => Ok(ViaType::Via3),
            "end_turn" | "endturn" => Ok(ViaType::EndTurn),
            other => Err(format!("ViaType inválido: {}", other)),
        }
    }
}

#[derive(Serialize, Deserialize, Debug, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ObstacleType {
    Cover,
    Hazard,
    DifficultTerrain,
    Chokepoint,
}

impl ObstacleType {
    pub fn as_str(&self) -> &'static str {
        match self {
            ObstacleType::Cover => "cover",
            ObstacleType::Hazard => "hazard",
            ObstacleType::DifficultTerrain => "difficult_terrain",
            ObstacleType::Chokepoint => "chokepoint",
        }
    }
}

impl std::fmt::Display for ObstacleType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.as_str())
    }
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct SceneObstacle {
    pub id: String,
    pub name: String,
    pub obstacle_type: ObstacleType,
    pub x: i32, // 0..60 ft
    pub y: i32, // 0..40 ft
    pub radius_ft: i32, // ex: 4 ou 5
    pub mechanical_effect: String, // ex: "+2 CA (Cobertura Parcial)", "Armadilha: 1d6 perfurante"
    #[serde(default)]
    pub blocks_movement: bool,
    #[serde(default)]
    pub blocks_sight: bool,
    #[serde(default)]
    pub cover: Option<String>,
    #[serde(default)]
    pub asset_id: Option<String>,
}

impl SceneObstacle {
    /// Converte coordenada do obstáculo em pés para posição no grid
    pub fn grid_position(&self) -> crate::map::grid::GridPosition {
        crate::map::grid::GridPosition::new(self.x / 5, self.y / 5)
    }

    /// Converte ObstacleType para TerrainType do motor de mapa
    pub fn to_terrain_type(&self) -> crate::map::grid::TerrainType {
        match self.obstacle_type {
            ObstacleType::Cover => crate::map::grid::TerrainType::CoverHalf,
            ObstacleType::Chokepoint => crate::map::grid::TerrainType::CoverThreeQuarters,
            ObstacleType::DifficultTerrain => crate::map::grid::TerrainType::Difficult,
            ObstacleType::Hazard => crate::map::grid::TerrainType::Hazard {
                save_dc: 12,
                damage_dice: "1d6".to_string(),
                condition: None,
            },
        }
    }
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct SceneInteractionTurn {
    pub turn_number: u32,
    pub actor_id: String,
    pub actor_name: String,
    pub via_type: ViaType,
    pub player_input: String,
    pub mechanical_intent: Option<serde_json::Value>,
    pub rules_result: Option<serde_json::Value>,
    pub environment_reaction: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct SceneLootItem {
    pub id: String,
    pub name: String,
    pub item_type: String, // "Arma Mágica", "Armadura", "Poção", "Relíquia", "Pergaminho", "Minério"
    pub description: String,
    pub rarity: crate::rules::equipment::magic_items::Rarity,
    pub mechanical_bonus: Option<String>,
    pub location_hint: String,
    pub is_claimed: bool,
    pub claimed_by: Option<String>,
    #[serde(default = "default_is_hidden")]
    pub is_hidden: bool,
}

fn default_is_hidden() -> bool {
    true
}

/// Fonte de luz ativa na cena (ex: magias `Light`, `Dancing Lights`, tochas)
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct LightSource {
    pub id: String,
    pub x: f64,
    pub y: f64,
    pub bright_ft: u32,
    pub dim_ft: u32,
    #[serde(default)]
    pub owner_id: Option<String>,
    #[serde(default)]
    pub movable: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct MapPathFeature {
    pub id: String,
    pub name: String,
    /// "street" | "road" | "river" | "bridge" | "wall"
    pub kind: String,
    pub texture: String,
    pub width_ft: f64,
    /// Sequência de pontos (x, y) em pés (ex: 0..120, 0..80)
    pub points: Vec<(f64, f64)>,
    #[serde(default)]
    pub is_difficult_terrain: bool,
    #[serde(default)]
    pub blocks_movement: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct MapZoneFeature {
    pub id: String,
    pub name: String,
    pub texture: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    /// "rect" | "ellipse"
    #[serde(default = "default_zone_shape")]
    pub shape: String,
    #[serde(default)]
    pub is_difficult_terrain: bool,
}

fn default_zone_shape() -> String {
    "rect".to_string()
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct MapBuildingFeature {
    pub id: String,
    pub name: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub roof_texture: String,
    #[serde(default = "default_floor_texture")]
    pub floor_texture: String,
    /// "horizontal" | "vertical"
    #[serde(default = "default_ridge_axis")]
    pub ridge_axis: String,
    #[serde(default)]
    pub door_side: Option<String>,
    #[serde(default = "default_true")]
    pub blocks_movement: bool,
    #[serde(default = "default_true")]
    pub blocks_sight: bool,
    #[serde(default)]
    pub show_interior: bool,
}

fn default_floor_texture() -> String {
    "wood_planks".to_string()
}

fn default_ridge_axis() -> String {
    "horizontal".to_string()
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct MapPropFeature {
    pub id: String,
    pub name: String,
    /// "tree" | "bush" | "well" | "cart" | "crates" | "campfire" | "boulder"
    pub kind: String,
    pub x: f64,
    pub y: f64,
    #[serde(default = "default_prop_radius")]
    pub radius_ft: f64,
}

fn default_prop_radius() -> f64 {
    5.0
}

/// Planta baixa tática em camadas produzida pelo Agente Cartógrafo (Agente 2)
#[derive(Serialize, Deserialize, Debug, Clone, Default, PartialEq)]
pub struct MapBlueprint {
    pub base_terrain: String,
    #[serde(default)]
    pub spatial_summary: Option<String>,
    #[serde(default)]
    pub paths: Vec<MapPathFeature>,
    #[serde(default)]
    pub zones: Vec<MapZoneFeature>,
    #[serde(default)]
    pub buildings: Vec<MapBuildingFeature>,
    #[serde(default)]
    pub canopy_props: Vec<MapPropFeature>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct LivingScene {
    pub scene_id: String,
    pub campaign_id: String,
    pub title: String,
    pub location: String,
    pub chapter: u32,
    pub is_active: bool,
    pub objectives: Vec<SceneObjective>,
    pub participants: Vec<TurnParticipant>,
    pub current_participant_index: usize,
    pub round_number: u32,
    pub turn_history: Vec<SceneInteractionTurn>,
    pub resolution: Option<SceneResolutionReason>,
    pub summary: Option<String>,
    #[serde(default)]
    pub opening_narration: Option<String>,
    #[serde(default)]
    pub active_npcs: Vec<String>,
    #[serde(default)]
    pub scenario_options: Vec<serde_json::Value>,
    #[serde(default)]
    pub scene_loot: Vec<SceneLootItem>,
    #[serde(default)]
    pub consumed_scenario_options: Vec<String>,
    #[serde(default)]
    pub world_prologue: Option<String>,
    #[serde(default = "default_true")]
    pub in_combat: bool,
    #[serde(default)]
    pub obstacles: Vec<SceneObstacle>,
    #[serde(default)]
    pub xp_awarded: bool,
    #[serde(default)]
    pub total_xp_awarded: u32,
    #[serde(default)]
    pub grid_cols: Option<u32>,
    #[serde(default)]
    pub grid_rows: Option<u32>,
    #[serde(default)]
    pub light_sources: Vec<LightSource>,
    #[serde(default)]
    pub cell_size: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub map_blueprint: Option<MapBlueprint>,
}

impl LivingScene {
    pub fn generate_default_obstacles(location: &str, title: &str) -> Vec<SceneObstacle> {
        let context = format!("{} {}", location, title).to_lowercase();
        let is_indoor = context.contains("salão")
            || context.contains("salao")
            || context.contains("baile")
            || context.contains("palácio")
            || context.contains("palacio")
            || context.contains("corte")
            || context.contains("castelo")
            || context.contains("mansão")
            || context.contains("mansao")
            || context.contains("taverna")
            || context.contains("templo")
            || context.contains("espelhos");

        let (
            cover1_name, cover1_asset,
            cover2_name, cover2_asset,
            hazard_name, hazard_asset, hazard_effect,
            terrain_name, terrain_asset,
            choke_name, choke_asset,
        ) = if context.contains("caverna") || context.contains("cova") || context.contains("mina") || context.contains("subterr") {
            (
                "Estalagmite Maciça Norte", "granite_boulder",
                "Rocha Fendida Sul", "granite_boulder",
                "Fosso de Estacas Goblins", "magma_chasm", "Armadilha: 1d6 perfurante (CD 12 DES)",
                "Escombros Úmidos e Ossadas", "thorny_bushes",
                "Garganta Rochosa Estreita", "stone_wall",
            )
        } else if context.contains("floresta") || context.contains("bosque") || context.contains("mata") {
            (
                "Tronco Ancestral Caído", "granite_boulder",
                "Pedra Musgosa Elevada", "granite_boulder",
                "Armadilha de Laço e Espinhos", "campfire", "Armadilha: 1d6 perfurante (CD 12 DES)",
                "Raízes Retorcidas e Lama", "thorny_bushes",
                "Carvalho Ancestral", "oak_tree",
            )
        } else if is_indoor {
            (
                "Pilar de Mármore Norte", "runic_pillar",
                "Mesa de Banquete Virada", "tavern_table",
                "Runa de Confinamento Oculta", "campfire", "Runa Arcana: 1d6 força (CD 12 DES)",
                "Cacos de Cristal e Estilhaços", "thorny_bushes",
                "Coluna Central com Cortinados", "runic_pillar",
            )
        } else {
            (
                "Pilar de Pedra Norte", "runic_pillar",
                "Barricada de Rocha Sul", "granite_boulder",
                "Armadilha de Estacas Oculta", "campfire", "Armadilha: 1d6 perfurante (CD 12 DES)",
                "Escombros e Terreno Irregular", "thorny_bushes",
                "Muralha Tática Lateral", "stone_wall",
            )
        };

        vec![
            SceneObstacle {
                id: "obs_cover_1".to_string(),
                name: cover1_name.to_string(),
                obstacle_type: ObstacleType::Cover,
                x: 30,
                y: 15,
                radius_ft: 5,
                mechanical_effect: "+2 CA (Cobertura Parcial)".to_string(),
                blocks_movement: true,
                blocks_sight: false,
                cover: Some("half".to_string()),
                asset_id: Some(cover1_asset.to_string()),
            },
            SceneObstacle {
                id: "obs_cover_2".to_string(),
                name: cover2_name.to_string(),
                obstacle_type: ObstacleType::Cover,
                x: 30,
                y: 45,
                radius_ft: 5,
                mechanical_effect: "+2 CA (Cobertura Parcial)".to_string(),
                blocks_movement: true,
                blocks_sight: false,
                cover: Some("half".to_string()),
                asset_id: Some(cover2_asset.to_string()),
            },
            SceneObstacle {
                id: "obs_hazard_1".to_string(),
                name: hazard_name.to_string(),
                obstacle_type: ObstacleType::Hazard,
                x: 40,
                y: 30,
                radius_ft: 5,
                mechanical_effect: hazard_effect.to_string(),
                blocks_movement: false,
                blocks_sight: false,
                cover: Some("none".to_string()),
                asset_id: Some(hazard_asset.to_string()),
            },
            SceneObstacle {
                id: "obs_terrain_1".to_string(),
                name: terrain_name.to_string(),
                obstacle_type: ObstacleType::DifficultTerrain,
                x: 25,
                y: 25,
                radius_ft: 10,
                mechanical_effect: "Terreno Difícil (Custo dobrado de movimento)".to_string(),
                blocks_movement: false,
                blocks_sight: false,
                cover: Some("none".to_string()),
                asset_id: Some(terrain_asset.to_string()),
            },
            SceneObstacle {
                id: "obs_choke_1".to_string(),
                name: choke_name.to_string(),
                obstacle_type: ObstacleType::Chokepoint,
                x: 35,
                y: 20,
                radius_ft: 5,
                mechanical_effect: "+5 CA (Cobertura Três-Quartos)".to_string(),
                blocks_movement: true,
                blocks_sight: false,
                cover: Some("three_quarters".to_string()),
                asset_id: Some(choke_asset.to_string()),
            },
        ]
    }

    pub fn new(
        campaign_id: &str,
        title: &str,
        location: &str,
        chapter: u32,
        objectives: Vec<SceneObjective>,
        mut participants: Vec<TurnParticipant>,
    ) -> Self {
        // Ordena participantes por iniciativa decrescente
        participants.sort_by(|a, b| b.initiative.cmp(&a.initiative));
        let first_player_idx = participants
            .iter()
            .position(|p| p.is_player && !p.is_dead)
            .unwrap_or(0);
        let obstacles = Self::generate_default_obstacles(location, title);

        Self {
            scene_id: uuid::Uuid::new_v4().to_string(),
            campaign_id: campaign_id.to_string(),
            title: title.to_string(),
            location: location.to_string(),
            chapter,
            is_active: true,
            objectives,
            participants,
            current_participant_index: first_player_idx,
            round_number: 1,
            turn_history: Vec::new(),
            resolution: None,
            summary: None,
            opening_narration: None,
            active_npcs: Vec::new(),
            scenario_options: Vec::new(),
            scene_loot: Vec::new(),
            consumed_scenario_options: Vec::new(),
            world_prologue: None,
            in_combat: true,
            obstacles,
            xp_awarded: false,
            total_xp_awarded: 0,
            grid_cols: Some(24),
            grid_rows: Some(16),
            light_sources: Vec::new(),
            cell_size: Some(36),
            map_blueprint: None,
        }
    }

    pub fn has_live_hostiles(&self) -> bool {
        self.participants
            .iter()
            .any(|p| !p.is_player && p.is_hostile && !p.is_dead && p.current_hp > 0)
    }

    pub fn current_participant(&self) -> Option<&TurnParticipant> {
        self.participants.get(self.current_participant_index)
    }

    pub fn current_participant_mut(&mut self) -> Option<&mut TurnParticipant> {
        self.participants.get_mut(self.current_participant_index)
    }

    pub fn advance_turn(&mut self) {
        if self.participants.is_empty() {
            return;
        }

        let prev_idx = self.current_participant_index;
        if let Some(prev) = self.participants.get_mut(prev_idx) {
            prev.remove_condition("Surprised");
        }

        let len = self.participants.len();
        for _ in 0..len {
            self.current_participant_index += 1;
            if self.current_participant_index >= len {
                self.current_participant_index = 0;
                self.round_number += 1;
            }
            if let Some(p) = self.participants.get_mut(self.current_participant_index) {
                if !p.is_dead && (p.is_player || p.current_hp > 0) {
                    p.reset_turn_state();
                    break;
                }
            }
        }
    }

    pub fn mark_objective_completed(&mut self, objective_id: &str) {
        let needle = objective_id.trim();
        if needle.is_empty() {
            return;
        }
        let needle_lower = needle.to_lowercase();
        let mut matched_any = false;
        for (idx, obj) in self.objectives.iter_mut().enumerate() {
            let idx_str = (idx + 1).to_string();
            let obj_prefixed = format!("obj_{}", idx + 1);
            if obj.id == needle
                || obj.id.eq_ignore_ascii_case(needle)
                || needle == idx_str
                || needle_lower == obj_prefixed
                || (!needle_lower.is_empty() && obj.description.to_lowercase().contains(&needle_lower))
            {
                obj.completed = true;
                matched_any = true;
                break;
            }
        }
        if !matched_any {
            if let Some(first_incomplete) = self.objectives.iter_mut().find(|o| !o.completed) {
                if needle_lower.contains("all") || needle_lower.contains("complet") {
                    first_incomplete.completed = true;
                }
            }
        }
    }

    pub fn check_completion(&self) -> Option<SceneResolutionReason> {
        if !self.is_active {
            return self.resolution.clone();
        }

        // Enquanto houver inimigos hostis vivos em combate, a cena não pode encerrar por objetivos automáticos
        if self.in_combat && self.has_live_hostiles() {
            return None;
        }

        let all_completed = !self.objectives.is_empty() && self.objectives.iter().all(|o| o.completed);
        if all_completed {
            return Some(SceneResolutionReason::ObjectivesCompleted);
        }

        None
    }

    pub fn record_turn(&mut self, turn: SceneInteractionTurn) {
        self.turn_history.push(turn);
    }

    pub fn close_scene(&mut self, reason: SceneResolutionReason, summary: &str) {
        self.is_active = false;
        self.in_combat = false;
        self.resolution = Some(reason);
        self.summary = Some(summary.to_string());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_turn_participant_legacy_integer_fixture_deserialization() {
        let json_str = r#"{
            "id": "player_paladin",
            "name": "Paladino Arthur",
            "is_player": true,
            "initiative": 14,
            "actions_budget": {
                "action_used": false,
                "bonus_action_used": false,
                "reaction_used": false,
                "movement_remaining_ft": 30
            },
            "position": [10, 20]
        }"#;

        let participant: TurnParticipant = serde_json::from_str(json_str)
            .expect("Legacy integer array [10, 20] must deserialize to Option<(f64, f64)>");
        assert_eq!(participant.position, Some((10.0, 20.0)));
        assert_eq!(participant.grid_position(), Some((2, 4)));
    }

    #[test]
    fn test_turn_participant_continuous_float_deserialization() {
        let json_str = r#"{
            "id": "hero_valeros",
            "name": "Valeros",
            "is_player": true,
            "initiative": 18,
            "actions_budget": {
                "action_used": false,
                "bonus_action_used": false,
                "reaction_used": false,
                "movement_remaining_ft": 30
            },
            "position": [17.5, 22.5]
        }"#;

        let participant: TurnParticipant = serde_json::from_str(json_str)
            .expect("Continuous float array [17.5, 22.5] must deserialize to Option<(f64, f64)>");
        assert_eq!(participant.position, Some((17.5, 22.5)));
        // (17.5 / 5.0).floor() = 3, (22.5 / 5.0).floor() = 4
        assert_eq!(participant.grid_position(), Some((3, 4)));
    }

    #[test]
    fn test_turn_participant_position_null_and_omitted_defaults() {
        let json_null = r#"{
            "id": "ghost",
            "name": "Espectro",
            "is_player": false,
            "initiative": 10,
            "actions_budget": {
                "action_used": false,
                "bonus_action_used": false,
                "reaction_used": false,
                "movement_remaining_ft": 30
            },
            "position": null
        }"#;
        let p_null: TurnParticipant = serde_json::from_str(json_null).unwrap();
        assert_eq!(p_null.position, None);
        assert_eq!(p_null.grid_position(), None);

        let json_omitted = r#"{
            "id": "shadow",
            "name": "Sombra",
            "is_player": false,
            "initiative": 10,
            "actions_budget": {
                "action_used": false,
                "bonus_action_used": false,
                "reaction_used": false,
                "movement_remaining_ft": 30
            }
        }"#;
        let p_omitted: TurnParticipant = serde_json::from_str(json_omitted).unwrap();
        assert_eq!(p_omitted.position, None);
        assert_eq!(p_omitted.grid_position(), None);
    }

    #[test]
    fn test_grid_position_continuous_boundaries() {
        let mut p = TurnParticipant {
            id: "tester".to_string(),
            name: "Tester".to_string(),
            is_player: true,
            is_hostile: false,
            initiative: 10,
            initiative_roll: 10,
            initiative_modifier: 0,
            current_hp: 20,
            max_hp: 20,
            armor_class: 15,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: None,
            token_role: None,
            token_image: None,
            sprite_coords: None,
            active_conditions: Vec::new(),
        };

        p.position = Some((0.0, 0.0));
        assert_eq!(p.grid_position(), Some((0, 0)));

        p.position = Some((4.99, 4.99));
        assert_eq!(p.grid_position(), Some((0, 0)));

        p.position = Some((5.0, 5.0));
        assert_eq!(p.grid_position(), Some((1, 1)));

        p.position = Some((14.99, 19.99));
        assert_eq!(p.grid_position(), Some((2, 3)));

        p.position = Some((15.0, 20.0));
        assert_eq!(p.grid_position(), Some((3, 4)));

        p.position = Some((17.5, 22.5));
        assert_eq!(p.grid_position(), Some((3, 4)));

        p.position = Some((-0.5, -5.0));
        assert_eq!(p.grid_position(), Some((-1, -1)));
    }
}
