use std::collections::HashSet;
use std::path::{Path, PathBuf};

use axum::{
    extract::Path as AxumPath,
    http::StatusCode,
    routing::{delete, get},
    Json, Router,
};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tokio::fs;
use uuid::Uuid;

use crate::api::error::{ApiError, ApiResult};
use crate::api::middleware::AuthUser;
use crate::api::state::ServerState;
use crate::rules::character::{
    alignment::Alignment,
    attributes::{Ability, AbilityScores},
    background::{create_acolyte, Background},
    class::{
        Barbarian, Bard, ClassVariant, Cleric, Druid, Fighter, Monk, Paladin, Ranger, Rogue,
        Sorcerer, Warlock, Wizard,
    },
    entity::Entity,
    race::{
        Dragonborn, Dwarf, Elf, Gnome, HalfElf, HalfOrc, Halfling, HighElf, HillDwarf, Human,
        LightfootHalfling, RaceVariant, RockGnome, Tiefling,
    },
    skills::Skill,
};

const CHARACTERS_BASE_DIR: &str = "data/characters";
const STANDARD_ARRAY: [u8; 6] = [15, 14, 13, 12, 10, 8];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AvatarSelection {
    pub sheet_url: String,
    pub row: u32,
    pub col: u32,
    #[serde(default)]
    pub token_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AbilityScoresInput {
    #[serde(alias = "str")]
    pub strength: u8,
    #[serde(alias = "dex")]
    pub dexterity: u8,
    #[serde(alias = "con")]
    pub constitution: u8,
    #[serde(alias = "int")]
    pub intelligence: u8,
    #[serde(alias = "wis")]
    pub wisdom: u8,
    #[serde(alias = "cha")]
    pub charisma: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AbilityModifiersOutput {
    pub strength: i8,
    pub dexterity: i8,
    pub constitution: i8,
    pub intelligence: i8,
    pub wisdom: i8,
    pub charisma: i8,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CreateCharacterRequest {
    pub name: String,
    pub race: String,
    pub class: String,
    pub background: String,
    #[serde(default)]
    pub alignment: Option<String>,
    pub ability_scores: AbilityScoresInput,
    #[serde(default)]
    pub generation_method: Option<String>,
    #[serde(default)]
    pub proficient_skills: Vec<String>,
    #[serde(default)]
    pub avatar: Option<AvatarSelection>,
    #[serde(default)]
    pub backstory: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedCharacter {
    pub id: String,
    pub user_id: String,
    pub name: String,
    pub race: String,
    pub class: String,
    pub background: String,
    pub alignment: String,
    pub level: u8,
    pub max_hp: i32,
    pub current_hp: i32,
    pub armor_class: i32,
    pub initiative: i8,
    pub proficiency_bonus: i32,
    pub passive_perception: i32,
    pub speed: u8,
    pub size: String,
    pub darkvision: bool,
    pub ability_scores: AbilityScoresInput,
    pub ability_modifiers: AbilityModifiersOutput,
    pub proficient_skills: Vec<String>,
    pub saving_throws: Vec<String>,
    pub racial_traits: Vec<String>,
    pub class_features: Vec<String>,
    pub avatar: Option<AvatarSelection>,
    pub backstory: Option<String>,
    pub entity: Entity,
    pub created_at: String,
}

pub fn character_router() -> Router<ServerState> {
    Router::new()
        .route("/api/srd/character-options", get(get_srd_character_options))
        .route(
            "/api/characters",
            get(list_characters).post(create_character),
        )
        .route("/api/characters/{id}", delete(delete_character))
}

fn ability_key(ability: Ability) -> &'static str {
    match ability {
        Ability::Strength => "strength",
        Ability::Dexterity => "dexterity",
        Ability::Constitution => "constitution",
        Ability::Intelligence => "intelligence",
        Ability::Wisdom => "wisdom",
        Ability::Charisma => "charisma",
    }
}

fn skill_id(skill: Skill) -> &'static str {
    match skill {
        Skill::Acrobatics => "acrobatics",
        Skill::AnimalHandling => "animal_handling",
        Skill::Arcana => "arcana",
        Skill::Athletics => "athletics",
        Skill::Deception => "deception",
        Skill::History => "history",
        Skill::Insight => "insight",
        Skill::Intimidation => "intimidation",
        Skill::Investigation => "investigation",
        Skill::Medicine => "medicine",
        Skill::Nature => "nature",
        Skill::Perception => "perception",
        Skill::Performance => "performance",
        Skill::Persuasion => "persuasion",
        Skill::Religion => "religion",
        Skill::SleightOfHand => "sleight_of_hand",
        Skill::Stealth => "stealth",
        Skill::Survival => "survival",
    }
}

fn skill_name(skill: Skill) -> &'static str {
    match skill {
        Skill::Acrobatics => "Acrobatics",
        Skill::AnimalHandling => "Animal Handling",
        Skill::Arcana => "Arcana",
        Skill::Athletics => "Athletics",
        Skill::Deception => "Deception",
        Skill::History => "History",
        Skill::Insight => "Insight",
        Skill::Intimidation => "Intimidation",
        Skill::Investigation => "Investigation",
        Skill::Medicine => "Medicine",
        Skill::Nature => "Nature",
        Skill::Perception => "Perception",
        Skill::Performance => "Performance",
        Skill::Persuasion => "Persuasion",
        Skill::Religion => "Religion",
        Skill::SleightOfHand => "Sleight of Hand",
        Skill::Stealth => "Stealth",
        Skill::Survival => "Survival",
    }
}

fn normalize_key(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len() + 4);
    for (idx, ch) in raw.trim().chars().enumerate() {
        if ch.is_ascii_uppercase() {
            if idx > 0 && !out.ends_with('_') {
                out.push('_');
            }
            out.push(ch.to_ascii_lowercase());
        } else if ch == '-' || ch == ' ' {
            if !out.ends_with('_') {
                out.push('_');
            }
        } else {
            out.push(ch.to_ascii_lowercase());
        }
    }
    out
}

fn parse_race(raw: &str) -> Result<(&'static str, RaceVariant), ApiError> {
    match normalize_key(raw).as_str() {
        "human" => Ok(("human", RaceVariant::Human(Human))),
        "dwarf" => Ok(("dwarf", RaceVariant::Dwarf(Dwarf))),
        "hill_dwarf" => Ok(("hill_dwarf", RaceVariant::HillDwarf(HillDwarf))),
        "elf" => Ok(("elf", RaceVariant::Elf(Elf))),
        "high_elf" => Ok(("high_elf", RaceVariant::HighElf(HighElf))),
        "halfling" => Ok(("halfling", RaceVariant::Halfling(Halfling))),
        "lightfoot_halfling" => Ok((
            "lightfoot_halfling",
            RaceVariant::LightfootHalfling(LightfootHalfling),
        )),
        "gnome" => Ok(("gnome", RaceVariant::Gnome(Gnome))),
        "rock_gnome" => Ok(("rock_gnome", RaceVariant::RockGnome(RockGnome))),
        "dragonborn" => Ok(("dragonborn", RaceVariant::Dragonborn(Dragonborn))),
        "half_elf" => Ok(("half_elf", RaceVariant::HalfElf(HalfElf))),
        "half_orc" => Ok(("half_orc", RaceVariant::HalfOrc(HalfOrc))),
        "tiefling" => Ok(("tiefling", RaceVariant::Tiefling(Tiefling))),
        _ => Err(ApiError::bad_request(format!("Raça inválida: {}", raw))),
    }
}

fn parse_class(raw: &str) -> Result<(&'static str, ClassVariant), ApiError> {
    match normalize_key(raw).as_str() {
        "barbarian" => Ok(("barbarian", ClassVariant::Barbarian(Barbarian))),
        "bard" => Ok(("bard", ClassVariant::Bard(Bard))),
        "cleric" => Ok(("cleric", ClassVariant::Cleric(Cleric))),
        "druid" => Ok(("druid", ClassVariant::Druid(Druid))),
        "fighter" => Ok(("fighter", ClassVariant::Fighter(Fighter))),
        "monk" => Ok(("monk", ClassVariant::Monk(Monk))),
        "paladin" => Ok(("paladin", ClassVariant::Paladin(Paladin))),
        "ranger" => Ok(("ranger", ClassVariant::Ranger(Ranger))),
        "rogue" => Ok(("rogue", ClassVariant::Rogue(Rogue))),
        "sorcerer" => Ok(("sorcerer", ClassVariant::Sorcerer(Sorcerer))),
        "warlock" => Ok(("warlock", ClassVariant::Warlock(Warlock))),
        "wizard" => Ok(("wizard", ClassVariant::Wizard(Wizard))),
        _ => Err(ApiError::bad_request(format!("Classe inválida: {}", raw))),
    }
}

fn srd_backgrounds() -> Vec<(&'static str, Background)> {
    vec![
        ("acolyte", create_acolyte()),
        (
            "criminal",
            Background::new("Criminal", vec![Skill::Deception, Skill::Stealth]),
        ),
        (
            "folk_hero",
            Background::new("Folk Hero", vec![Skill::AnimalHandling, Skill::Survival]),
        ),
        (
            "noble",
            Background::new("Noble", vec![Skill::History, Skill::Persuasion]),
        ),
        (
            "outlander",
            Background::new("Outlander", vec![Skill::Athletics, Skill::Survival]),
        ),
        (
            "sage",
            Background::new("Sage", vec![Skill::Arcana, Skill::History]),
        ),
        (
            "soldier",
            Background::new("Soldier", vec![Skill::Athletics, Skill::Intimidation]),
        ),
        (
            "urchin",
            Background::new("Urchin", vec![Skill::SleightOfHand, Skill::Stealth]),
        ),
    ]
}

fn parse_background(raw: &str) -> Result<(&'static str, Background), ApiError> {
    let key = normalize_key(raw);
    srd_backgrounds()
        .into_iter()
        .find(|(id, _)| *id == key)
        .ok_or_else(|| ApiError::bad_request(format!("Antecedente inválido: {}", raw)))
}

fn parse_alignment(raw: &str) -> Result<(&'static str, Alignment), ApiError> {
    match normalize_key(raw).as_str() {
        "lawful_good" => Ok(("lawful_good", Alignment::LawfulGood)),
        "neutral_good" => Ok(("neutral_good", Alignment::NeutralGood)),
        "chaotic_good" => Ok(("chaotic_good", Alignment::ChaoticGood)),
        "lawful_neutral" => Ok(("lawful_neutral", Alignment::LawfulNeutral)),
        "true_neutral" | "neutral" => Ok(("true_neutral", Alignment::TrueNeutral)),
        "chaotic_neutral" => Ok(("chaotic_neutral", Alignment::ChaoticNeutral)),
        "lawful_evil" => Ok(("lawful_evil", Alignment::LawfulEvil)),
        "neutral_evil" => Ok(("neutral_evil", Alignment::NeutralEvil)),
        "chaotic_evil" => Ok(("chaotic_evil", Alignment::ChaoticEvil)),
        "unaligned" => Ok(("unaligned", Alignment::Unaligned)),
        _ => Err(ApiError::bad_request(format!(
            "Alinhamento inválido: {}",
            raw
        ))),
    }
}

fn parse_skill(raw: &str) -> Result<Skill, ApiError> {
    match normalize_key(raw).as_str() {
        "acrobatics" => Ok(Skill::Acrobatics),
        "animal_handling" => Ok(Skill::AnimalHandling),
        "arcana" => Ok(Skill::Arcana),
        "athletics" => Ok(Skill::Athletics),
        "deception" => Ok(Skill::Deception),
        "history" => Ok(Skill::History),
        "insight" => Ok(Skill::Insight),
        "intimidation" => Ok(Skill::Intimidation),
        "investigation" => Ok(Skill::Investigation),
        "medicine" => Ok(Skill::Medicine),
        "nature" => Ok(Skill::Nature),
        "perception" => Ok(Skill::Perception),
        "performance" => Ok(Skill::Performance),
        "persuasion" => Ok(Skill::Persuasion),
        "religion" => Ok(Skill::Religion),
        "sleight_of_hand" => Ok(Skill::SleightOfHand),
        "stealth" => Ok(Skill::Stealth),
        "survival" => Ok(Skill::Survival),
        _ => Err(ApiError::bad_request(format!("Perícia inválida: {}", raw))),
    }
}

fn point_buy_cost(score: u8) -> Result<u8, ApiError> {
    match score {
        8 => Ok(0),
        9 => Ok(1),
        10 => Ok(2),
        11 => Ok(3),
        12 => Ok(4),
        13 => Ok(5),
        14 => Ok(7),
        15 => Ok(9),
        _ => Err(ApiError::bad_request(format!(
            "Atributo {} fora do intervalo de Point Buy (8..=15)",
            score
        ))),
    }
}

fn validate_ability_scores(
    scores: &AbilityScoresInput,
    generation_method: Option<&str>,
) -> Result<(), ApiError> {
    let arr = [
        scores.strength,
        scores.dexterity,
        scores.constitution,
        scores.intelligence,
        scores.wisdom,
        scores.charisma,
    ];

    for &val in &arr {
        if !(3..=18).contains(&val) {
            return Err(ApiError::bad_request(format!(
                "Atributo base {} fora do intervalo permitido (3..=18)",
                val
            )));
        }
    }

    if let Some(method) = generation_method {
        match normalize_key(method).as_str() {
            "standard_array" => {
                let mut sorted = arr;
                sorted.sort_unstable_by(|a, b| b.cmp(a));
                if sorted != STANDARD_ARRAY {
                    return Err(ApiError::bad_request(
                        "Atributos não correspondem ao Standard Array [15, 14, 13, 12, 10, 8]",
                    ));
                }
            }
            "point_buy" => {
                let total: u16 = arr
                    .iter()
                    .map(|&s| point_buy_cost(s).map(u16::from))
                    .collect::<Result<Vec<_>, _>>()?
                    .into_iter()
                    .sum();
                if total != 27 {
                    return Err(ApiError::bad_request(format!(
                        "Point Buy inválido: soma de pontos é {} (esperado: 27)",
                        total
                    )));
                }
            }
            "rolled" | "manual" | "free" => {}
            other => {
                return Err(ApiError::bad_request(format!(
                    "Método de geração de atributos inválido: {}",
                    other
                )));
            }
        }
    }

    Ok(())
}

/// Valida identificadores usados em caminhos de arquivo para impedir path traversal.
fn validate_safe_path_segment(segment: &str, label: &str) -> Result<(), ApiError> {
    if segment.is_empty()
        || segment.len() > 128
        || !segment
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err(ApiError::bad_request(format!(
            "{} contém caracteres inválidos",
            label
        )));
    }
    Ok(())
}

fn user_characters_dir(base_dir: &Path, user_id: &str) -> Result<PathBuf, ApiError> {
    validate_safe_path_segment(user_id, "user_id")?;
    Ok(base_dir.join(user_id))
}

fn character_file_path(base_dir: &Path, user_id: &str, char_id: &str) -> Result<PathBuf, ApiError> {
    validate_safe_path_segment(char_id, "character_id")?;
    Ok(user_characters_dir(base_dir, user_id)?.join(format!("{}.json", char_id)))
}

fn validate_avatar(avatar: &AvatarSelection) -> Result<(), ApiError> {
    let url = avatar.sheet_url.trim();
    if !url.starts_with("/assets/tokens/lotes/lote_")
        || !url.ends_with(".webp")
        || url.contains("..")
        || url.contains('?')
        || url.contains('#')
        || url.chars().any(|c| c.is_whitespace())
    {
        return Err(ApiError::bad_request(
            "URL de spritesheet de avatar inválida",
        ));
    }
    if avatar.row >= 16 || avatar.col >= 16 {
        return Err(ApiError::bad_request(
            "Coordenadas de sprite do avatar fora dos limites",
        ));
    }
    if let Some(ref tid) = avatar.token_id {
        validate_safe_path_segment(tid, "token_id")?;
    }
    Ok(())
}

fn build_saved_character(user_id: &str, req: CreateCharacterRequest) -> ApiResult<SavedCharacter> {
    let trimmed_name = req.name.trim();
    if trimmed_name.is_empty() || trimmed_name.len() > 80 {
        return Err(ApiError::bad_request(
            "Nome do personagem deve ter entre 1 e 80 caracteres",
        ));
    }

    if req.proficient_skills.len() > 18 {
        return Err(ApiError::bad_request(
            "Quantidade de perícias excede o máximo permitido (18)",
        ));
    }

    if let Some(ref story) = req.backstory {
        if story.len() > 4000 {
            return Err(ApiError::bad_request(
                "História do personagem deve ter no máximo 4000 caracteres",
            ));
        }
    }

    if let Some(ref avatar) = req.avatar {
        validate_avatar(avatar)?;
    }

    validate_ability_scores(&req.ability_scores, req.generation_method.as_deref())?;

    let (race_id, race_variant) = parse_race(&req.race)?;
    let (class_id, class_variant) = parse_class(&req.class)?;
    let (background_id, background_obj) = parse_background(&req.background)?;
    let (alignment_id, alignment) = match req.alignment.as_deref() {
        Some(raw) if !raw.trim().is_empty() => parse_alignment(raw)?,
        _ => ("true_neutral", Alignment::TrueNeutral),
    };

    let mut skill_set: HashSet<Skill> = HashSet::new();
    for bg_skill in &background_obj.skill_proficiencies {
        skill_set.insert(*bg_skill);
    }
    for raw_skill in &req.proficient_skills {
        skill_set.insert(parse_skill(raw_skill)?);
    }

    let base_scores = AbilityScores::new(
        req.ability_scores.strength,
        req.ability_scores.dexterity,
        req.ability_scores.constitution,
        req.ability_scores.intelligence,
        req.ability_scores.wisdom,
        req.ability_scores.charisma,
    );

    let mut entity = Entity::new(
        trimmed_name,
        base_scores,
        class_variant.clone(),
        race_variant.clone(),
        background_obj,
    );
    entity.alignment = alignment;

    let max_hp = entity.get_max_hp();
    let wis_mod = entity.attributes.wisdom.modifier() as i32;
    let armor_class = entity.get_armor_class();
    let proficiency_bonus = entity.proficiency_bonus();
    let initiative = entity.attributes.dexterity.modifier();
    let passive_perception =
        10 + wis_mod + if skill_set.contains(&Skill::Perception) { proficiency_bonus } else { 0 };

    let mut proficient_skills: Vec<String> = skill_set
        .iter()
        .map(|s| skill_id(*s).to_string())
        .collect();
    proficient_skills.sort();

    let saving_throws: Vec<String> = class_variant
        .as_trait()
        .get_saving_throw_proficiencies()
        .into_iter()
        .map(|a| ability_key(a).to_string())
        .collect();

    let final_scores = AbilityScoresInput {
        strength: entity.attributes.strength.0,
        dexterity: entity.attributes.dexterity.0,
        constitution: entity.attributes.constitution.0,
        intelligence: entity.attributes.intelligence.0,
        wisdom: entity.attributes.wisdom.0,
        charisma: entity.attributes.charisma.0,
    };

    let ability_modifiers = AbilityModifiersOutput {
        strength: entity.attributes.strength.modifier(),
        dexterity: entity.attributes.dexterity.modifier(),
        constitution: entity.attributes.constitution.modifier(),
        intelligence: entity.attributes.intelligence.modifier(),
        wisdom: entity.attributes.wisdom.modifier(),
        charisma: entity.attributes.charisma.modifier(),
    };

    let racial_traits = entity.get_racial_traits_summary();
    let class_features = class_variant.as_trait().get_class_features_summary(1);
    let speed = entity.speed();
    let size = format!("{:?}", entity.size());
    let darkvision = entity.has_darkvision();

    Ok(SavedCharacter {
        id: Uuid::new_v4().to_string(),
        user_id: user_id.to_string(),
        name: trimmed_name.to_string(),
        race: race_id.to_string(),
        class: class_id.to_string(),
        background: background_id.to_string(),
        alignment: alignment_id.to_string(),
        level: entity.level,
        max_hp,
        current_hp: entity.current_hp,
        armor_class,
        initiative,
        proficiency_bonus,
        passive_perception,
        speed,
        size,
        darkvision,
        ability_scores: final_scores,
        ability_modifiers,
        proficient_skills,
        saving_throws,
        racial_traits,
        class_features,
        avatar: req.avatar,
        backstory: req
            .backstory
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty()),
        entity,
        created_at: Utc::now().to_rfc3339(),
    })
}

async fn save_character_to_dir(base_dir: &Path, char_data: &SavedCharacter) -> ApiResult<()> {
    let dir = user_characters_dir(base_dir, &char_data.user_id)?;
    fs::create_dir_all(&dir)
        .await
        .map_err(|e| ApiError::internal(format!("Erro ao criar diretório de personagens: {}", e)))?;

    let path = character_file_path(base_dir, &char_data.user_id, &char_data.id)?;
    let json_bytes = serde_json::to_vec_pretty(char_data)
        .map_err(|e| ApiError::internal(format!("Erro ao serializar personagem: {}", e)))?;

    fs::write(&path, json_bytes)
        .await
        .map_err(|e| ApiError::internal(format!("Erro ao salvar personagem: {}", e)))?;

    let fb = crate::firebase::FirebaseClient::global();
    if fb.config.is_firestore_enabled() {
        if let Ok(val) = serde_json::to_value(char_data) {
            if let Err(err) = fb.firestore_set_json("characters", &char_data.id, &val).await {
                eprintln!(">>> [CHARACTERS:FIRESTORE] Falha ao sincronizar ficha {}: {err}", char_data.id);
            }
        }
    }

    Ok(())
}

/// Restaura todas as fichas de personagens do Firestore para `data/characters/` no boot.
pub async fn hydrate_characters_from_firestore() {
    let fb = crate::firebase::FirebaseClient::global();
    if !fb.config.is_firestore_enabled() {
        return;
    }
    match fb.firestore_list_json("characters").await {
        Ok(docs) => {
            let base_dir = Path::new(CHARACTERS_BASE_DIR);
            let mut loaded = 0usize;
            for (_doc_id, val) in docs {
                if let Ok(ch) = serde_json::from_value::<SavedCharacter>(val) {
                    if let Ok(dir) = user_characters_dir(base_dir, &ch.user_id) {
                        let _ = fs::create_dir_all(&dir).await;
                        if let Ok(path) = character_file_path(base_dir, &ch.user_id, &ch.id) {
                            if let Ok(bytes) = serde_json::to_vec_pretty(&ch) {
                                if fs::write(&path, bytes).await.is_ok() {
                                    loaded += 1;
                                }
                            }
                        }
                    }
                }
            }
            println!(">>> [CHARACTERS:FIRESTORE] {loaded} ficha(s) de personagem restaurada(s) do Firestore.");
        }
        Err(err) => {
            eprintln!(">>> [CHARACTERS:FIRESTORE] Erro ao hidratar fichas: {err}");
        }
    }
}

async fn list_characters_in_dir(base_dir: &Path, user_id: &str) -> ApiResult<Vec<SavedCharacter>> {
    let dir = user_characters_dir(base_dir, user_id)?;
    if !dir.exists() {
        return Ok(Vec::new());
    }

    let mut entries = fs::read_dir(&dir)
        .await
        .map_err(|e| ApiError::internal(format!("Erro ao listar personagens: {}", e)))?;

    let mut list = Vec::new();
    while let Some(entry) = entries
        .next_entry()
        .await
        .map_err(|e| ApiError::internal(format!("Erro ao ler diretório de personagens: {}", e)))?
    {
        let path = entry.path();
        if path.extension().and_then(|s| s.to_str()) != Some("json") {
            continue;
        }
        let content = fs::read_to_string(&path)
            .await
            .map_err(|e| ApiError::internal(format!("Erro ao ler personagem: {}", e)))?;
        if let Ok(parsed) = serde_json::from_str::<SavedCharacter>(&content) {
            if parsed.user_id == user_id {
                list.push(parsed);
            }
        }
    }

    list.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    Ok(list)
}

async fn delete_character_in_dir(base_dir: &Path, user_id: &str, char_id: &str) -> ApiResult<()> {
    let path = character_file_path(base_dir, user_id, char_id)?;
    if !path.exists() {
        return Err(ApiError::NotFound);
    }
    fs::remove_file(&path)
        .await
        .map_err(|e| ApiError::internal(format!("Erro ao remover personagem: {}", e)))?;

    let fb = crate::firebase::FirebaseClient::global();
    if fb.config.is_firestore_enabled() {
        if let Err(err) = fb.firestore_delete("characters", char_id).await {
            eprintln!(">>> [CHARACTERS:FIRESTORE] Falha ao remover ficha {char_id}: {err}");
        }
    }

    Ok(())
}

pub async fn get_srd_character_options() -> Json<Value> {
    let races_def: Vec<(&str, &str, RaceVariant)> = vec![
        ("human", "Humano", RaceVariant::Human(Human)),
        ("dwarf", "Anão", RaceVariant::Dwarf(Dwarf)),
        ("hill_dwarf", "Anão da Colina", RaceVariant::HillDwarf(HillDwarf)),
        ("elf", "Elfo", RaceVariant::Elf(Elf)),
        ("high_elf", "Alto Elfo", RaceVariant::HighElf(HighElf)),
        ("halfling", "Halfling", RaceVariant::Halfling(Halfling)),
        (
            "lightfoot_halfling",
            "Halfling Pés-Leves",
            RaceVariant::LightfootHalfling(LightfootHalfling),
        ),
        ("gnome", "Gnomo", RaceVariant::Gnome(Gnome)),
        ("rock_gnome", "Gnomo das Rochas", RaceVariant::RockGnome(RockGnome)),
        ("dragonborn", "Draconato", RaceVariant::Dragonborn(Dragonborn)),
        ("half_elf", "Meio-Elfo", RaceVariant::HalfElf(HalfElf)),
        ("half_orc", "Meio-Orc", RaceVariant::HalfOrc(HalfOrc)),
        ("tiefling", "Tiefling", RaceVariant::Tiefling(Tiefling)),
    ];

    let races: Vec<Value> = races_def
        .into_iter()
        .map(|(id, label, variant)| {
            let t = variant.as_trait();
            let bonuses: Vec<Value> = t
                .get_ability_score_increases()
                .into_iter()
                .map(|(ability, bonus)| json!({ "ability": ability_key(ability), "bonus": bonus }))
                .collect();
            json!({
                "id": id,
                "name": label,
                "speed": t.get_speed(),
                "size": format!("{:?}", t.get_size()),
                "darkvision": t.has_darkvision(),
                "ability_bonuses": bonuses,
                "traits": t.get_traits_summary(),
            })
        })
        .collect();

    let classes_def: Vec<(&str, ClassVariant)> = vec![
        ("barbarian", ClassVariant::Barbarian(Barbarian)),
        ("bard", ClassVariant::Bard(Bard)),
        ("cleric", ClassVariant::Cleric(Cleric)),
        ("druid", ClassVariant::Druid(Druid)),
        ("fighter", ClassVariant::Fighter(Fighter)),
        ("monk", ClassVariant::Monk(Monk)),
        ("paladin", ClassVariant::Paladin(Paladin)),
        ("ranger", ClassVariant::Ranger(Ranger)),
        ("rogue", ClassVariant::Rogue(Rogue)),
        ("sorcerer", ClassVariant::Sorcerer(Sorcerer)),
        ("warlock", ClassVariant::Warlock(Warlock)),
        ("wizard", ClassVariant::Wizard(Wizard)),
    ];

    let classes: Vec<Value> = classes_def
        .into_iter()
        .map(|(id, variant)| {
            let t = variant.as_trait();
            let primary: Vec<&str> = t
                .get_primary_abilities()
                .into_iter()
                .map(ability_key)
                .collect();
            let saves: Vec<&str> = t
                .get_saving_throw_proficiencies()
                .into_iter()
                .map(ability_key)
                .collect();
            json!({
                "id": id,
                "name": t.get_name(),
                "hit_die": t.get_hit_dice() as u8,
                "primary_abilities": primary,
                "saving_throws": saves,
                "features": t.get_class_features_summary(1),
            })
        })
        .collect();

    let backgrounds: Vec<Value> = srd_backgrounds()
        .into_iter()
        .map(|(id, bg)| {
            let skills: Vec<&str> = bg
                .skill_proficiencies
                .into_iter()
                .map(skill_id)
                .collect();
            json!({
                "id": id,
                "name": bg.name,
                "skill_proficiencies": skills,
            })
        })
        .collect();

    let alignments: Vec<Value> = vec![
        ("lawful_good", Alignment::LawfulGood),
        ("neutral_good", Alignment::NeutralGood),
        ("chaotic_good", Alignment::ChaoticGood),
        ("lawful_neutral", Alignment::LawfulNeutral),
        ("true_neutral", Alignment::TrueNeutral),
        ("chaotic_neutral", Alignment::ChaoticNeutral),
        ("lawful_evil", Alignment::LawfulEvil),
        ("neutral_evil", Alignment::NeutralEvil),
        ("chaotic_evil", Alignment::ChaoticEvil),
        ("unaligned", Alignment::Unaligned),
    ]
    .into_iter()
    .map(|(id, al)| json!({ "id": id, "name": al.name() }))
    .collect();

    let skills: Vec<Value> = [
        Skill::Acrobatics,
        Skill::AnimalHandling,
        Skill::Arcana,
        Skill::Athletics,
        Skill::Deception,
        Skill::History,
        Skill::Insight,
        Skill::Intimidation,
        Skill::Investigation,
        Skill::Medicine,
        Skill::Nature,
        Skill::Perception,
        Skill::Performance,
        Skill::Persuasion,
        Skill::Religion,
        Skill::SleightOfHand,
        Skill::Stealth,
        Skill::Survival,
    ]
    .into_iter()
    .map(|s| {
        json!({
            "id": skill_id(s),
            "name": skill_name(s),
            "ability": ability_key(s.base_ability()),
        })
    })
    .collect();

    Json(json!({
        "races": races,
        "classes": classes,
        "backgrounds": backgrounds,
        "alignments": alignments,
        "skills": skills,
        "ability_generation": {
            "standard_array": STANDARD_ARRAY,
            "point_buy": {
                "total_points": 27,
                "min_score": 8,
                "max_score": 15,
                "costs": {
                    "8": 0,
                    "9": 1,
                    "10": 2,
                    "11": 3,
                    "12": 4,
                    "13": 5,
                    "14": 7,
                    "15": 9
                }
            }
        }
    }))
}

pub async fn list_characters(auth: AuthUser) -> ApiResult<Json<Value>> {
    let characters = list_characters_in_dir(Path::new(CHARACTERS_BASE_DIR), &auth.user_id).await?;
    Ok(Json(json!({ "characters": characters })))
}

pub async fn create_character(
    auth: AuthUser,
    Json(req): Json<CreateCharacterRequest>,
) -> ApiResult<(StatusCode, Json<SavedCharacter>)> {
    let saved = build_saved_character(&auth.user_id, req)?;
    save_character_to_dir(Path::new(CHARACTERS_BASE_DIR), &saved).await?;
    Ok((StatusCode::CREATED, Json(saved)))
}

pub async fn delete_character(
    auth: AuthUser,
    AxumPath(id): AxumPath<String>,
) -> ApiResult<Json<Value>> {
    delete_character_in_dir(Path::new(CHARACTERS_BASE_DIR), &auth.user_id, &id).await?;
    Ok(Json(json!({ "deleted": true, "id": id })))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_request(race: &str, class: &str) -> CreateCharacterRequest {
        CreateCharacterRequest {
            name: "Arannis".to_string(),
            race: race.to_string(),
            class: class.to_string(),
            background: "acolyte".to_string(),
            alignment: Some("chaotic_good".to_string()),
            ability_scores: AbilityScoresInput {
                strength: 15,
                dexterity: 14,
                constitution: 13,
                intelligence: 12,
                wisdom: 10,
                charisma: 8,
            },
            generation_method: Some("standard_array".to_string()),
            proficient_skills: vec!["perception".to_string()],
            avatar: Some(AvatarSelection {
                sheet_url: "/assets/tokens/lotes/lote_01.webp".to_string(),
                row: 0,
                col: 0,
                token_id: Some("human_male_fighter".to_string()),
            }),
            backstory: Some("Veterano das fronteiras".to_string()),
        }
    }

    #[test]
    fn test_deterministic_character_creation_human_fighter() {
        let char_data = build_saved_character("user_1", sample_request("human", "fighter"))
            .expect("should build human fighter");

        // Human adds +1 to all abilities: STR 16 (+3), DEX 15 (+2), CON 14 (+2), INT 13 (+1), WIS 11 (+0), CHA 9 (-1)
        assert_eq!(char_data.ability_scores.strength, 16);
        assert_eq!(char_data.ability_scores.dexterity, 15);
        assert_eq!(char_data.ability_scores.constitution, 14);
        assert_eq!(char_data.ability_modifiers.strength, 3);
        assert_eq!(char_data.ability_modifiers.dexterity, 2);
        assert_eq!(char_data.ability_modifiers.constitution, 2);

        // Fighter d10 (10) + CON mod (+2) = 12 HP
        assert_eq!(char_data.max_hp, 12);
        assert_eq!(char_data.current_hp, 12);
        // Base AC without armor = 10 + DEX mod (2) = 12
        assert_eq!(char_data.armor_class, 12);
        assert_eq!(char_data.initiative, 2);
        assert_eq!(char_data.proficiency_bonus, 2);
        // Passive perception = 10 + WIS mod (0) + proficiency (2) = 12
        assert_eq!(char_data.passive_perception, 12);
        assert_eq!(char_data.speed, 30);
    }

    #[test]
    fn test_deterministic_character_creation_high_elf_wizard() {
        let mut req = sample_request("high_elf", "wizard");
        req.ability_scores = AbilityScoresInput {
            strength: 8,
            dexterity: 14,
            constitution: 13,
            intelligence: 15,
            wisdom: 12,
            charisma: 10,
        };
        req.proficient_skills = vec![]; // Acolyte gives insight & religion (not perception)

        let char_data =
            build_saved_character("user_2", req).expect("should build high elf wizard");

        // High Elf: +2 DEX (16 -> +3), +1 INT (16 -> +3); CON 13 (+1), WIS 12 (+1)
        assert_eq!(char_data.ability_scores.dexterity, 16);
        assert_eq!(char_data.ability_scores.intelligence, 16);
        // Wizard d6 (6) + CON mod (+1) = 7 HP
        assert_eq!(char_data.max_hp, 7);
        assert_eq!(char_data.armor_class, 13);
        assert_eq!(char_data.initiative, 3);
        assert_eq!(char_data.proficiency_bonus, 2);
        // Passive perception = 10 + WIS mod (1) + 0 = 11
        assert_eq!(char_data.passive_perception, 11);
        assert!(char_data.darkvision);
    }

    #[test]
    fn test_validation_rejects_invalid_inputs_and_point_buy() {
        let mut req = sample_request("human", "fighter");
        req.generation_method = Some("point_buy".to_string());
        // Standard array [15,14,13,12,10,8] costs 9+7+5+4+2+0 = 27 -> valid
        assert!(build_saved_character("user_1", req.clone()).is_ok());

        // Invalid point buy sum
        req.ability_scores.charisma = 10; // +2 pts => 29
        assert!(build_saved_character("user_1", req.clone()).is_err());

        // Invalid race
        let mut bad_race = sample_request("alien", "fighter");
        bad_race.generation_method = None;
        assert!(build_saved_character("user_1", bad_race).is_err());

        // Path traversal ID rejection
        assert!(validate_safe_path_segment("../etc/passwd", "character_id").is_err());
        assert!(validate_safe_path_segment("abc/def", "character_id").is_err());
        assert!(validate_safe_path_segment("valid-uuid_123", "character_id").is_ok());
    }

    #[tokio::test]
    async fn test_user_isolation_and_crud_persistence() {
        let tmp_dir = std::env::temp_dir().join(format!("rpg_char_test_{}", Uuid::new_v4()));
        let char_a = build_saved_character("user_alpha", sample_request("human", "fighter"))
            .expect("build A");
        let char_b = build_saved_character("user_beta", sample_request("dwarf", "cleric"))
            .expect("build B");

        save_character_to_dir(&tmp_dir, &char_a)
            .await
            .expect("save A");
        save_character_to_dir(&tmp_dir, &char_b)
            .await
            .expect("save B");

        let list_a = list_characters_in_dir(&tmp_dir, "user_alpha")
            .await
            .expect("list A");
        assert_eq!(list_a.len(), 1);
        assert_eq!(list_a[0].id, char_a.id);

        // User Alpha cannot delete User Beta's character
        let cross_delete = delete_character_in_dir(&tmp_dir, "user_alpha", &char_b.id).await;
        assert_eq!(cross_delete, Err(ApiError::NotFound));

        // User Alpha can delete own character
        delete_character_in_dir(&tmp_dir, "user_alpha", &char_a.id)
            .await
            .expect("delete A");
        let list_a_after = list_characters_in_dir(&tmp_dir, "user_alpha")
            .await
            .expect("list A after");
        assert!(list_a_after.is_empty());

        let _ = fs::remove_dir_all(&tmp_dir).await;
    }

    #[tokio::test]
    async fn test_srd_options_completeness() {
        let Json(val) = get_srd_character_options().await;
        assert_eq!(val["races"].as_array().unwrap().len(), 13);
        assert_eq!(val["classes"].as_array().unwrap().len(), 12);
        assert_eq!(val["backgrounds"].as_array().unwrap().len(), 8);
        assert_eq!(val["alignments"].as_array().unwrap().len(), 10);
        assert_eq!(val["skills"].as_array().unwrap().len(), 18);
    }

    #[test]
    fn test_avatar_backstory_and_unarmored_defense() {
        let mut barb_req = sample_request("human", "barbarian");
        // Human +1 all => DEX 15 (+2), CON 14 (+2) => Unarmored AC = 10 + 2 + 2 = 14
        let barb = build_saved_character("user_1", barb_req.clone()).expect("barbarian");
        assert_eq!(barb.armor_class, 14);
        assert_eq!(barb.max_hp, 14); // d12 (12) + CON (+2)

        // Reject malicious avatar URL
        barb_req.avatar = Some(AvatarSelection {
            sheet_url: "javascript:alert(1)".to_string(),
            row: 0,
            col: 0,
            token_id: None,
        });
        assert!(build_saved_character("user_1", barb_req.clone()).is_err());

        // Reject oversized backstory
        barb_req.avatar = None;
        barb_req.backstory = Some("a".repeat(4001));
        assert!(build_saved_character("user_1", barb_req).is_err());
    }
}
