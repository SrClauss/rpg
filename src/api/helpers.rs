use std::collections::HashMap;
use serde_json::{json, Value};
use crate::narrative::entity_store::{EntityDndStats, EntityType, WorldEntitySheet};
use crate::narrative::living_scene::{
    ActionsBudget, LivingScene, SpriteCoords, TurnParticipant,
};
use crate::state::{CampaignManifest, CampaignState};
use axum::http::StatusCode;

pub fn default_literary_style() -> String {
    "Fantasia Sombria".to_string()
}

pub fn default_player_name() -> String {
    "Aventureiro".to_string()
}

pub fn default_class_name() -> String {
    "Fighter".to_string()
}

pub fn default_creative_freedom() -> String {
    "balanced".to_string()
}

pub fn default_story_focus() -> String {
    "d20".to_string()
}

/// Resolves a default humanoid spritesheet `#rXcY` URL by class name when no custom avatar was persisted.
pub fn default_class_avatar_url(class_name: &str) -> &'static str {
    let lower = class_name.to_lowercase();
    if lower.contains("barb") {
        "/assets/tokens/lotes/lote_01.webp#r0c0"
    } else if lower.contains("bard") {
        "/assets/tokens/lotes/lote_01.webp#r0c2"
    } else if lower.contains("cleric") || lower.contains("clérig") {
        "/assets/tokens/lotes/lote_01.webp#r0c4"
    } else if lower.contains("druid") {
        "/assets/tokens/lotes/lote_01.webp#r1c1"
    } else if lower.contains("palad") {
        "/assets/tokens/lotes/lote_01.webp#r2c2"
    } else if lower.contains("rang") || lower.contains("patrul") {
        "/assets/tokens/lotes/lote_01.webp#r2c4"
    } else if lower.contains("rogu") || lower.contains("ladin") {
        "/assets/tokens/lotes/lote_01.webp#r3c1"
    } else if lower.contains("sorc") || lower.contains("feitic") {
        "/assets/tokens/lotes/lote_01.webp#r3c3"
    } else if lower.contains("warl") || lower.contains("brux") {
        "/assets/tokens/lotes/lote_01.webp#r4c0"
    } else if lower.contains("wiz") || lower.contains("mag") {
        "/assets/tokens/lotes/lote_01.webp#r4c2"
    } else {
        "/assets/tokens/lotes/lote_01.webp#r1c3"
    }
}

/// Picks a deterministic avatar (`token_image` or `SpriteCoords` on the monster sheet) for an NPC.
pub fn resolve_npc_visuals(
    name: &str,
    role: &str,
    is_hostile: bool,
    idx: usize,
) -> (Option<String>, Option<SpriteCoords>) {
    let lower = name.to_lowercase();
    let role_lower = role.to_lowercase();

    // 1) Consulta o índice taggeado com as 1.773 fichas reais (data/npc_sheet_index.json) a custo ZERO de LLM!
    if let Some(sheet) = crate::llm::npc_catalog::find_best_npc_sheet(name, role, is_hostile, idx) {
        return (Some(sheet.token_image.clone()), None);
    }

    // 2) Fallback: monstros clássicos no spritesheet 5x5
    if lower.contains("goblin") || lower.contains("kobold") {
        return (None, Some(SpriteCoords { row: 0, col: (idx % 4) as u32 }));
    }
    if lower.contains("orc") || lower.contains("hobgoblin") || lower.contains("bugbear") {
        return (None, Some(SpriteCoords { row: 1, col: (idx % 4) as u32 }));
    }
    if lower.contains("esqueleto") || lower.contains("skeleton") || lower.contains("zumbi") || lower.contains("zombie") {
        return (None, Some(SpriteCoords { row: 2, col: (idx % 4) as u32 }));
    }
    if lower.contains("lobo") || lower.contains("wolf") || lower.contains("aranha") || lower.contains("drag") {
        return (None, Some(SpriteCoords { row: 3, col: (idx % 4) as u32 }));
    }

    // Humanoid allies and enemies map to `/assets/tokens/lotes/lote_01.webp#rXcY`
    let url = if !is_hostile {
        if lower.contains("capitã")
            || lower.contains("paladina")
            || lower.contains("guerreira")
            || lower.contains("sacerdotisa")
            || lower.contains("arqueira")
            || lower.contains("emissária")
        {
            "/assets/tokens/lotes/lote_01.webp#r2c3"
        } else if lower.contains("emissário") || lower.contains("bardo") || lower.contains("nobre") {
            "/assets/tokens/lotes/lote_01.webp#r0c2"
        } else if lower.contains("guarda") || lower.contains("capitão") || lower.contains("aliad") {
            "/assets/tokens/lotes/lote_01.webp#r2c2"
        } else {
            // Rotaciona sprites distintos para NPCs neutros/aliados (nunca todos iguais)
            let neutral_pool = [
                "/assets/tokens/lotes/lote_01.webp#r1c4",
                "/assets/tokens/lotes/lote_01.webp#r0c1",
                "/assets/tokens/lotes/lote_01.webp#r1c0",
                "/assets/tokens/lotes/lote_01.webp#r2c0",
                "/assets/tokens/lotes/lote_01.webp#r3c0",
                "/assets/tokens/lotes/lote_01.webp#r4c1",
            ];
            neutral_pool[idx % neutral_pool.len()]
        }
    } else if role_lower.contains("chefe") || lower.contains("chefe") || lower.contains("líder") || lower.contains("lider") {
        "/assets/tokens/lotes/lote_01.webp#r3c3"
    } else if lower.contains("atirador") || lower.contains("arqueir") || lower.contains("besteiro") || lower.contains("batedor") {
        "/assets/tokens/lotes/lote_01.webp#r2c4"
    } else if lower.contains("assass") || lower.contains("encapuz") || lower.contains("ladin") || lower.contains("informante") {
        "/assets/tokens/lotes/lote_01.webp#r3c1"
    } else if lower.contains("cultist") || lower.contains("brux") || lower.contains("feitic") || lower.contains("mago") || lower.contains("xam") {
        "/assets/tokens/lotes/lote_01.webp#r4c0"
    } else if lower.contains("irmão") || lower.contains("irmao") || lower.contains("septão") || lower.contains("septao") || lower.contains("padre") || lower.contains("clérig") || lower.contains("clerig") || lower.contains("monge") {
        "/assets/tokens/lotes/lote_01.webp#r0c4"
    } else if lower.contains("ferreiro") || lower.contains("bruto") || lower.contains("capanga") || lower.contains("lenhador") {
        "/assets/tokens/lotes/lote_01.webp#r0c0"
    } else if lower.contains("conde") || lower.contains("barão") || lower.contains("barao") || lower.contains("nobre") || lower.contains("juiz") || lower.contains("magistr") {
        "/assets/tokens/lotes/lote_01.webp#r0c2"
    } else {
        // Pool variado que evita repetir o sprite padrão de Guerreiro (#r1c3)
        let pool = [
            "/assets/tokens/lotes/lote_01.webp#r3c2",
            "/assets/tokens/lotes/lote_01.webp#r3c0",
            "/assets/tokens/lotes/lote_01.webp#r2c1",
            "/assets/tokens/lotes/lote_01.webp#r1c0",
            "/assets/tokens/lotes/lote_01.webp#r4c1",
            "/assets/tokens/lotes/lote_01.webp#r1c2",
        ];
        pool[idx % pool.len()]
    };

    (Some(url.to_string()), None)
}

pub fn resolve_racial_speed_ft(race: &str) -> u32 {
    let lower = race.trim().to_lowercase();
    if lower.contains("anão")
        || lower.contains("anao")
        || lower.contains("dwarf")
        || lower.contains("halfling")
        || lower.contains("pequen")
        || lower.contains("gnome")
        || lower.contains("gnomo")
    {
        25
    } else if lower.contains("elfo da floresta") || lower.contains("wood elf") || lower.contains("wood_elf") {
        35
    } else {
        30
    }
}

pub fn resolve_player_speed_from_sheet(sheet: &WorldEntitySheet) -> u32 {
    if let Some(fs) = sheet.custom_flags.get("full_sheet") {
        if let Some(sp) = fs["vitals"]["speed"]
            .as_u64()
            .or_else(|| fs["vitals"]["speed_ft"].as_u64())
            .filter(|&v| v >= 5 && v <= 120)
        {
            return sp as u32;
        }
    }
    if let Some(sp) = sheet
        .custom_flags
        .get("speed_ft")
        .or_else(|| sheet.custom_flags.get("speed"))
        .and_then(|v| v.as_u64())
        .filter(|&v| v >= 5 && v <= 120)
    {
        return sp as u32;
    }
    if let Some(race) = sheet
        .custom_flags
        .get("race")
        .and_then(|v| v.as_str())
        .filter(|s| !s.trim().is_empty())
    {
        return resolve_racial_speed_ft(race);
    }
    30
}

pub fn build_player_participant(
    player_id: &str,
    player_name: &str,
    default_class: &str,
    idx: usize,
    player_entities: &[WorldEntitySheet],
) -> TurnParticipant {
    use rand::Rng;
    let mut rng = rand::thread_rng();

    let sheet_opt = player_entities
        .iter()
        .find(|pe| pe.id == player_id || pe.name.eq_ignore_ascii_case(player_name));

    let mut max_hp = 12;
    let mut current_hp = 12;
    let mut armor_class = 14;
    let mut dex_mod = 2;
    let mut role_class = default_class.to_string();
    let mut resolved_avatar: Option<String> = None;
    let mut base_speed_ft: u32 = 30;

    let mut active_conditions: Vec<String> = Vec::new();
    if let Some(sheet) = sheet_opt {
        base_speed_ft = resolve_player_speed_from_sheet(sheet);
        if let Some(ref dnd) = sheet.dnd_stats {
            if dnd.max_hp > 0 {
                max_hp = dnd.max_hp;
                current_hp = dnd.current_hp.clamp(1, max_hp);
            }
            if dnd.armor_class > 0 {
                armor_class = dnd.armor_class;
            }
            if let Some(&dex) = dnd.ability_scores.get("DEX") {
                dex_mod = (dex - 10).div_euclid(2);
            }
        }
        if let Some(conds) = sheet.custom_flags.get("active_conditions").and_then(|v| v.as_array()) {
            active_conditions = conds
                .iter()
                .filter_map(|c| c.as_str().map(str::to_string))
                .collect();
        }
        if let Some(av) = sheet
            .custom_flags
            .get("avatar_url")
            .or_else(|| sheet.custom_flags.get("token_image"))
            .and_then(|v| v.as_str())
            .filter(|s| !s.is_empty())
        {
            resolved_avatar = Some(av.to_string());
        }
        if let Some(fs) = sheet.custom_flags.get("full_sheet") {
            if let Some(ac) = fs["vitals"]["armorClass"].as_i64().filter(|&a| a > 0) {
                armor_class = ac as i32;
            }
            if let Some(hp) = fs["vitals"]["hpMax"].as_i64().filter(|&h| h > 0) {
                max_hp = hp as i32;
                current_hp = current_hp.clamp(1, max_hp);
            }
            if let Some(hp_cur) = fs["vitals"]["hpCurrent"].as_i64().filter(|_| sheet.dnd_stats.is_none()) {
                current_hp = (hp_cur as i32).clamp(1, max_hp);
            }
            if let Some(init_m) = fs["vitals"]["initiativeModifier"].as_i64() {
                dex_mod = init_m as i32;
            }
            let fs_cls = fs["className"]
                .as_str()
                .or_else(|| fs["class_name"].as_str())
                .filter(|s| !s.is_empty());
            if let Some(cls) = fs_cls {
                role_class = cls.to_string();
            }
        }
        if role_class.is_empty() || role_class.eq_ignore_ascii_case("Aventureiro") {
            if let Some(cls) = sheet
                .custom_flags
                .get("class_name")
                .or_else(|| sheet.custom_flags.get("class"))
                .and_then(|v| v.as_str())
                .filter(|s| !s.is_empty())
            {
                role_class = cls.to_string();
            }
        }

        if armor_class <= 12 {
            let cls_lower = role_class.to_lowercase();
            if cls_lower.contains("guerreiro") || cls_lower.contains("fighter") || cls_lower.contains("palad") {
                armor_class = 18;
            } else if cls_lower.contains("clérig") || cls_lower.contains("cleric") {
                armor_class = 18;
            } else if cls_lower.contains("ranger") || cls_lower.contains("ladino") || cls_lower.contains("rogue") || cls_lower.contains("monk") {
                armor_class = 15;
            } else if cls_lower.contains("barb") {
                armor_class = 15;
            } else if cls_lower.contains("druid") || cls_lower.contains("bardo") || cls_lower.contains("bard") || cls_lower.contains("bruxo") || cls_lower.contains("warlock") {
                armor_class = 14;
            }
        }
    }

    let d20: i32 = rng.gen_range(1..=20);
    let initiative = d20 + dex_mod;
    let y_pos = (6 + (idx as i32 * 7)).min(36);
    let token_image = resolved_avatar.or_else(|| Some(default_class_avatar_url(&role_class).to_string()));

    TurnParticipant {
        id: player_id.to_string(),
        name: player_name.to_string(),
        is_player: true,
        is_hostile: false,
        initiative,
        initiative_roll: d20,
        initiative_modifier: dex_mod,
        current_hp,
        max_hp,
        armor_class,
        is_dead: current_hp <= 0,
        actions_budget: ActionsBudget::with_speed(base_speed_ft),
        position: Some((10.0, y_pos as f64)),
        token_role: Some(role_class),
        token_image,
        sprite_coords: None,
        active_conditions,
    }
}

pub fn parse_npc_multiplier_and_singularize(raw_name: &str) -> (String, usize) {
    let mut name = raw_name.trim().to_string();
    let mut count = 1usize;

    // Detecta padrões como "(3x)", "(2x)", "(4x)", "(x3)", "(x2)"
    for mult in 2..=6 {
        let pat1 = format!("({}x)", mult);
        let pat2 = format!("(x{})", mult);
        let pat3 = format!("({}X)", mult);
        if name.contains(&pat1) {
            count = mult;
            name = name.replace(&pat1, "").trim().to_string();
            break;
        } else if name.contains(&pat2) {
            count = mult;
            name = name.replace(&pat2, "").trim().to_string();
            break;
        } else if name.contains(&pat3) {
            count = mult;
            name = name.replace(&pat3, "").trim().to_string();
            break;
        }
    }

    let lower = name.to_lowercase();
    if count == 1 && !lower.contains('#') {
        if lower.starts_with("batedores ")
            || lower.starts_with("goblins ")
            || lower == "goblins"
            || lower == "batedores goblins"
        {
            count = 3;
        }
    }

    if count > 1 {
        name = name
            .replace("Batedores Goblins", "Batedor Goblin")
            .replace("batedores goblins", "Batedor Goblin")
            .replace("Batedores", "Batedor")
            .replace("Goblins", "Goblin")
            .replace("Guardas", "Guarda")
            .replace("Lobos", "Lobo")
            .replace("Esqueletos", "Esqueleto")
            .replace("Bandidos", "Bandido")
            .replace("Cultistas", "Cultista")
            .replace("Orcs", "Orc");
    }

    (name.trim().to_string(), count)
}

pub fn is_ally_npc_name(name: &str) -> bool {
    let lower = name.to_lowercase();
    let has_hostile_marker = lower.contains("invasor")
        || lower.contains("hostil")
        || lower.contains("inimig")
        || lower.contains("sanguin")
        || lower.contains("corrupt")
        || lower.contains("traidor")
        || lower.contains("assass")
        || lower.contains("capanga")
        || lower.contains("atirador")
        || lower.contains("bandid")
        || lower.contains("mercen")
        || lower.contains("cultist");
    if has_hostile_marker {
        return false;
    }

    lower.contains("aliado")
        || lower.contains("aliad")
        || lower.contains("amig")
        || lower.contains("mentora")
        || lower.contains("mentor")
        || lower.contains("guardião")
        || lower.contains("guardiao")
        || lower.contains("guarda real")
        || lower.contains("capitã")
        || lower.contains("oficial")
        || lower.contains("companheiro")
        || lower.contains("companheira")
        || lower.contains("protetor")
        || lower.contains("protetora")
        || lower.contains("defensor")
        || lower.contains("refém")
        || lower.contains("refem")
        || lower.contains("prisioneiro")
        || lower.contains("prisioneira")
        || lower.contains("caçador de goblins")
        || lower.contains("cacador de goblins")
        || lower.contains("goblin slayer")
        || lower.contains("sacerdotisa")
        || lower.contains("arqueira elfa")
        || lower.contains("xamã anão")
        || lower.contains("xama anao")
        || lower.contains("sacerdote lagarto")
        || lower.contains("emissário")
        || lower.contains("emissária")
        || lower.contains("conselheiro")
}

/// Evaluates ally status using both NPC name and scene objectives/narration context
/// (e.g., "Proteger a Capitã Vesper" explicitly marks her as an ally to protect).
pub fn is_ally_npc_in_context(name: &str, scene_context: &str) -> bool {
    if is_ally_npc_name(name) {
        return true;
    }
    let ctx_lower = scene_context.to_lowercase();
    if ctx_lower.contains("proteger") || ctx_lower.contains("defender") || ctx_lower.contains("escoltar") || ctx_lower.contains("salvar") {
        let name_lower = name.to_lowercase();
        let significant_tokens: Vec<&str> = name_lower
            .split_whitespace()
            .filter(|w| w.chars().count() >= 5)
            .collect();
        if !significant_tokens.is_empty()
            && significant_tokens.iter().any(|tok| ctx_lower.contains(tok))
            && !name_lower.contains("capanga")
            && !name_lower.contains("assass")
            && !name_lower.contains("atirador")
        {
            return true;
        }
    }
    false
}

pub fn calculate_dnd_monster_stats(name: &str, act_number: u32) -> (i32, i32, i32) {
    let lower = name.to_lowercase();
    if lower.contains("goblin") || lower.contains("kobold") || lower.contains("batedor") || lower.contains("scout") || lower.contains("lacaio") || lower.contains("minion") {
        (7, 14, 2)
    } else if lower.contains("esqueleto") || lower.contains("skeleton") {
        (13, 13, 2)
    } else if lower.contains("zumbi") || lower.contains("zombie") {
        (22, 8, -1)
    } else if lower.contains("lobo") || lower.contains("wolf") || lower.contains("cão") || lower.contains("cao") || lower.contains("hound") {
        (11, 13, 2)
    } else if lower.contains("orc") || lower.contains("hobgoblin") || lower.contains("bugbear") || lower.contains("bandido") {
        (15, 14, 1)
    } else {
        let base_hp = if act_number <= 1 { 8 } else { 12 };
        (base_hp, 13, 2)
    }
}

pub fn is_explicit_hostile_npc_name(name: &str) -> bool {
    let lower = name.to_lowercase();
    lower.contains("invasor")
        || lower.contains("hostil")
        || lower.contains("inimig")
        || lower.contains("sanguin")
        || lower.contains("corrupt")
        || lower.contains("traidor")
        || lower.contains("assass")
        || lower.contains("capanga")
        || lower.contains("atirador")
        || lower.contains("bandid")
        || lower.contains("mercen")
        || lower.contains("cultist")
        || lower.contains("goblin")
        || lower.contains("kobold")
        || lower.contains("orc")
        || lower.contains("hobgoblin")
        || lower.contains("bugbear")
        || lower.contains("esqueleto")
        || lower.contains("skeleton")
        || lower.contains("zumbi")
        || lower.contains("zombie")
        || lower.contains("lobo")
        || lower.contains("drag")
        || lower.contains("chefe")
        || lower.contains("boss")
        || lower.contains("sentinela hostil")
}

pub fn is_neutral_social_npc_name(name: &str) -> bool {
    if is_explicit_hostile_npc_name(name) {
        return false;
    }
    let lower = name.to_lowercase();
    lower.contains("ancião")
        || lower.contains("anciã")
        || lower.contains("anciao")
        || lower.contains("ancia")
        || lower.contains("elder")
        || lower.contains("taverneir")
        || lower.contains("taberneir")
        || lower.contains("estalajadeir")
        || lower.contains("mercador")
        || lower.contains("comerciante")
        || lower.contains("aldeã")
        || lower.contains("aldeao")
        || lower.contains("civil")
        || lower.contains("campon")
        || lower.contains("mensageir")
        || lower.contains("ferreiro")
        || lower.contains("sábio")
        || lower.contains("sabio")
        || lower.contains("erudito")
        || lower.contains("bibliotec")
        || lower.contains("prefeito")
        || lower.contains("burgomestre")
        || lower.contains("curandeir")
        || lower.contains("sacerdote")
        || lower.contains("clérigo")
        || lower.contains("monge")
        || lower.contains("refugiad")
        || lower.contains("sobrevivente")
        || lower.contains("morador")
        || lower.contains("habitante")
        || lower.contains("nobre")
        || lower.contains("lorde")
        || lower.contains("lady")
        || lower.contains("barão")
        || lower.contains("duque")
}

pub fn expand_and_build_npc_participants(
    active_npcs: &[String],
    act_number: u32,
    custom_monsters: &[Value],
    homebrew_bosses: &[Value],
    world_entities: &[WorldEntitySheet],
) -> Vec<TurnParticipant> {
    expand_and_build_npc_participants_with_options(
        active_npcs,
        act_number,
        custom_monsters,
        homebrew_bosses,
        world_entities,
        None,
        None,
    )
}

pub fn expand_and_build_npc_participants_with_options(
    active_npcs: &[String],
    act_number: u32,
    custom_monsters: &[Value],
    homebrew_bosses: &[Value],
    world_entities: &[WorldEntitySheet],
    style: Option<&str>,
    scene_tag: Option<&str>,
) -> Vec<TurnParticipant> {
    use rand::Rng;
    let mut rng = rand::thread_rng();
    let mut result = Vec::new();
    let mut hostile_k = 0usize;
    let is_roleplay_mode = style
        .map(|s| s.eq_ignore_ascii_case("roleplay"))
        .unwrap_or(false);
    let is_combat_style = style
        .map(|s| s.eq_ignore_ascii_case("combat"))
        .unwrap_or(false);
    let id_prefix = scene_tag
        .map(|t| format!("npc_s{}_", t))
        .unwrap_or_else(|| format!("npc_act{}_", act_number));

    for (idx, npc_raw) in active_npcs.iter().enumerate() {
        let is_ally = is_ally_npc_name(npc_raw);
        let is_non_hostile_roleplay =
            is_roleplay_mode && !is_explicit_hostile_npc_name(npc_raw);
        let is_neutral_social = !is_combat_style && is_neutral_social_npc_name(npc_raw);
        if is_ally || is_non_hostile_roleplay || is_neutral_social {
            let d20: i32 = rng.gen_range(1..=20);
            let init_mod = 2;
            let role_label = if is_ally { "Aliado" } else { "NPC" };
            let (token_image, sprite_coords) =
                resolve_npc_visuals(npc_raw, role_label, false, idx);
            let lower_npc = npc_raw.to_lowercase();
            let (npc_hp, npc_ac, npc_init_mod) = if lower_npc.contains("padre")
                || lower_npc.contains("sept")
                || lower_npc.contains("frade")
                || lower_npc.contains("clérigo")
                || lower_npc.contains("clerigo")
                || lower_npc.contains("sacerdote")
            {
                (18, 12, 1)
            } else if lower_npc.contains("ferreiro")
                || lower_npc.contains("guarda")
                || lower_npc.contains("soldado")
                || lower_npc.contains("capitão")
                || lower_npc.contains("capitao")
            {
                (26, 15, 1)
            } else if lower_npc.contains("nobre")
                || lower_npc.contains("magistrado")
                || lower_npc.contains("lorde")
                || lower_npc.contains("dama")
            {
                (16, 13, 2)
            } else if lower_npc.contains("estalajadeir")
                || lower_npc.contains("taverneir")
                || lower_npc.contains("mercador")
                || lower_npc.contains("comerciante")
            {
                (14, 11, 0)
            } else {
                (10, 10, 0)
            };
            result.push(TurnParticipant {
                id: format!("{}{}", id_prefix, idx + 1),
                name: npc_raw.clone(),
                is_player: false,
                is_hostile: false,
                initiative: d20 + npc_init_mod,
                initiative_roll: d20,
                initiative_modifier: npc_init_mod,
                current_hp: npc_hp,
                max_hp: npc_hp,
                armor_class: npc_ac,
                is_dead: false,
                actions_budget: ActionsBudget::default(),
                position: Some((
                    35.0 + ((idx % 3) as f64 * 10.0),
                    15.0 + ((idx / 3) as f64 * 10.0),
                )),
                token_role: Some(role_label.to_string()),
                token_image,
                sprite_coords,
                active_conditions: Vec::new(),
            });
            continue;
        }

        let (base_name, count) = parse_npc_multiplier_and_singularize(npc_raw);
        if count > 1 {
            let (m_hp, m_ac, m_init) = calculate_dnd_monster_stats(&base_name, act_number);
            for k in 0..count {
                let d20: i32 = rng.gen_range(1..=20);
                let x = (42 + ((hostile_k as i32 % 3) * 5)).min(56);
                let y = (8 + ((hostile_k as i32 * 10) % 28)).min(36);
                hostile_k += 1;
                let (token_image, sprite_coords) =
                    resolve_npc_visuals(&base_name, "Inimigo", true, idx + k);

                result.push(TurnParticipant {
                    id: format!("{}{}_{}", id_prefix, idx + 1, k + 1),
                    name: format!("{} #{}", base_name, k + 1),
                    is_player: false,
                    is_hostile: true,
                    initiative: d20 + m_init,
                    initiative_roll: d20,
                    initiative_modifier: m_init,
                    current_hp: m_hp,
                    max_hp: m_hp,
                    armor_class: m_ac,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((x as f64, y as f64)),
                    token_role: Some("Inimigo".to_string()),
                    token_image,
                    sprite_coords,
                    active_conditions: Vec::new(),
                });
            }
            continue;
        }

        // Verifica se corresponde a um monstro customizado ou Boss Homebrew
        let norm_lower = base_name.to_lowercase();
        let matched_custom = custom_monsters
            .iter()
            .chain(homebrew_bosses.iter())
            .find(|m| {
                m["name"]
                    .as_str()
                    .map(|n| {
                        let nl = n.to_lowercase();
                        nl == norm_lower || norm_lower.contains(&nl) || nl.contains(&norm_lower)
                    })
                    .unwrap_or(false)
            });

        let matched_world_boss = world_entities.iter().find(|we| {
            we.custom_flags.contains_key("is_homebrew_boss")
                && (we.name.to_lowercase() == norm_lower
                    || norm_lower.contains(&we.name.to_lowercase())
                    || we.name.to_lowercase().contains(&norm_lower))
        });

        let is_boss_keyword = norm_lower.contains("chefe")
            || norm_lower.contains("boss")
            || norm_lower.contains("líder")
            || norm_lower.contains("lider")
            || norm_lower.contains("xamã")
            || norm_lower.contains("xama")
            || norm_lower.contains("rei")
            || norm_lower.contains("dragão")
            || norm_lower.contains("dragao");

        let (hp, ac, role, init_mod) = if let Some(cm) = matched_custom {
            let hp_v = cm["hp"].as_i64().unwrap_or(45) as i32;
            let ac_v = cm["ac"].as_i64().unwrap_or(15) as i32;
            (hp_v.max(15), ac_v.max(13), "Chefe", 3)
        } else if let Some(wb) = matched_world_boss {
            let dnd = wb.dnd_stats.as_ref();
            let hp_v = dnd.map(|d| d.max_hp).unwrap_or(45);
            let ac_v = dnd.map(|d| d.armor_class).unwrap_or(15);
            (hp_v.max(15), ac_v.max(13), "Chefe", 3)
        } else if is_boss_keyword {
            let boss_hp = if act_number <= 1 { 21 } else { 36 };
            (boss_hp, 15, "Chefe", 3)
        } else {
            let (m_hp, m_ac, m_init) = calculate_dnd_monster_stats(&base_name, act_number);
            (m_hp, m_ac, "Inimigo", m_init)
        };

        let d20: i32 = rng.gen_range(1..=20);
        let x = if role == "Chefe" {
            50
        } else {
            (42 + ((hostile_k as i32 % 3) * 5)).min(56)
        };
        let y = if role == "Chefe" {
            20
        } else {
            (8 + ((hostile_k as i32 * 10) % 28)).min(36)
        };
        hostile_k += 1;
        let (token_image, sprite_coords) = resolve_npc_visuals(&base_name, role, true, idx);

        let npc_id = if let Some(wb) = matched_world_boss {
            wb.id.clone()
        } else {
            format!("{}{}", id_prefix, idx + 1)
        };

        result.push(TurnParticipant {
            id: npc_id,
            name: base_name,
            is_player: false,
            is_hostile: true,
            initiative: d20 + init_mod,
            initiative_roll: d20,
            initiative_modifier: init_mod,
            current_hp: hp,
            max_hp: hp,
            armor_class: ac,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((x as f64, y as f64)),
            token_role: Some(role.to_string()),
            token_image,
            sprite_coords,
            active_conditions: Vec::new(),
        });
    }

    result
}

pub fn ensure_tactical_scene_hydrated(
    scene: &mut LivingScene,
    player_entities: &[WorldEntitySheet],
) -> bool {
    ensure_tactical_scene_hydrated_with_context(scene, player_entities, None, &[], &[])
}

pub fn ensure_tactical_scene_hydrated_with_context(
    scene: &mut LivingScene,
    player_entities: &[WorldEntitySheet],
    style: Option<&str>,
    custom_monsters: &[Value],
    homebrew_bosses: &[Value],
) -> bool {
    let mut changed = false;
    let is_roleplay_mode = style
        .map(|s| s.eq_ignore_ascii_case("roleplay"))
        .unwrap_or(false);
    let scene_tag: String = scene
        .scene_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .rev()
        .take(6)
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .collect();
    let scene_tag_opt = if scene_tag.is_empty() {
        None
    } else {
        Some(scene_tag.as_str())
    };

    let ctx_lower = format!("{} {}", scene.location, scene.title).to_lowercase();
    let is_indoor = ctx_lower.contains("salão")
        || ctx_lower.contains("salao")
        || ctx_lower.contains("baile")
        || ctx_lower.contains("palácio")
        || ctx_lower.contains("palacio")
        || ctx_lower.contains("castelo")
        || ctx_lower.contains("corte")
        || ctx_lower.contains("taverna")
        || ctx_lower.contains("templo")
        || ctx_lower.contains("espelhos");
    let has_stale_outdoor_props = is_indoor
        && scene.obstacles.iter().any(|o| {
            matches!(o.asset_id.as_deref(), Some("oak_tree") | Some("magma_chasm"))
        });

    if scene.obstacles.is_empty() || has_stale_outdoor_props {
        scene.obstacles = LivingScene::generate_default_obstacles(&scene.location, &scene.title);
        changed = true;
    }

    let needs_full_hydration = scene.participants.iter().any(|p| {
        p.max_hp <= 0
            || p.initiative_roll <= 0
            || p.token_role.is_none()
            || (!p.is_player
                && (p.name.contains("(3x)")
                    || p.name.contains("(2x)")
                    || p.name.contains("(4x)")
                    || p.name.contains("(x3)")
                    || p.name.contains("(x2)")))
    });

    if needs_full_hydration {
        let mut new_participants = Vec::new();
        let existing_players: Vec<TurnParticipant> = scene
            .participants
            .iter()
            .filter(|p| p.is_player)
            .cloned()
            .collect();

        for (i, p) in existing_players.iter().enumerate() {
            let mut hydrated = build_player_participant(&p.id, &p.name, "Fighter", i, player_entities);
            if p.current_hp > 0 && p.max_hp > 0 {
                hydrated.current_hp = p.current_hp;
                hydrated.max_hp = p.max_hp;
                hydrated.is_dead = p.is_dead;
            }
            new_participants.push(hydrated);
        }

        let npc_source_names: Vec<String> = if !scene.active_npcs.is_empty() {
            scene.active_npcs.clone()
        } else {
            scene
                .participants
                .iter()
                .filter(|p| !p.is_player)
                .map(|p| p.name.clone())
                .collect()
        };

        let expanded_npcs = expand_and_build_npc_participants_with_options(
            &npc_source_names,
            scene.chapter.max(1),
            custom_monsters,
            homebrew_bosses,
            &[],
            style,
            scene_tag_opt,
        );
        new_participants.extend(expanded_npcs);

        // Ordena por iniciativa decrescente
        new_participants.sort_by(|a, b| b.initiative.cmp(&a.initiative));
        scene.participants = new_participants;
        scene.in_combat = if is_roleplay_mode {
            false
        } else {
            scene.has_live_hostiles()
        };

        if let Some(first_player_idx) = scene
            .participants
            .iter()
            .position(|p| p.is_player && !p.is_dead && p.current_hp > 0)
        {
            scene.current_participant_index = first_player_idx;
            scene.participants[first_player_idx].actions_budget.reset_turn();
        } else {
            scene.current_participant_index = 0;
        }

        changed = true;
    } else {
        // Mesmo em cena já hidratada, corrige aliados/NPCs pacíficos de roleplay,
        // preenche avatares ausentes e garante turno inicial válido.
        let objectives_context = scene
            .objectives
            .iter()
            .map(|o| o.description.as_str())
            .collect::<Vec<_>>()
            .join(" ");

        let is_combat_style = style
            .map(|s| s.eq_ignore_ascii_case("combat"))
            .unwrap_or(false);

        for (idx, p) in scene.participants.iter_mut().enumerate() {
            let roleplay_non_hostile =
                is_roleplay_mode && !is_explicit_hostile_npc_name(&p.name);
            let neutral_social_non_hostile =
                !is_combat_style && is_neutral_social_npc_name(&p.name);
            if !p.is_player
                && p.is_hostile
                && (is_ally_npc_in_context(&p.name, &objectives_context)
                    || roleplay_non_hostile
                    || neutral_social_non_hostile)
            {
                p.is_hostile = false;
                let role_label = if is_ally_npc_in_context(&p.name, &objectives_context) {
                    "Aliado"
                } else {
                    "NPC"
                };
                p.token_role = Some(role_label.to_string());
                if p.max_hp < 18 {
                    p.max_hp = 24;
                    p.current_hp = 24;
                }
                if p.armor_class < 16 {
                    p.armor_class = 16;
                }
                if let Some((px, _)) = p.position {
                    if px >= 35.0 {
                        p.position = Some((
                            35.0 + ((idx % 3) as f64 * 10.0),
                            15.0 + ((idx / 3) as f64 * 10.0),
                        ));
                    }
                }
                p.token_image = None;
                p.sprite_coords = None;
                changed = true;
            }

            if p.is_player {
                if let Some(pe) = player_entities
                    .iter()
                    .find(|pe| pe.id == p.id || pe.name.eq_ignore_ascii_case(&p.name))
                {
                    let resolved_speed = resolve_player_speed_from_sheet(pe);
                    if resolved_speed != p.actions_budget.base_speed_ft {
                        let was_unspent = p.actions_budget.movement_remaining_ft
                            == p.actions_budget.base_speed_ft
                            || p.actions_budget.movement_remaining_ft == 30;
                        p.actions_budget.base_speed_ft = resolved_speed;
                        if was_unspent {
                            p.actions_budget.movement_remaining_ft = resolved_speed;
                        }
                        changed = true;
                    }
                }
            }

            if p.token_image.is_none() && p.sprite_coords.is_none() {
                if p.is_player {
                    let sheet_avatar = player_entities
                        .iter()
                        .find(|pe| pe.id == p.id || pe.name.eq_ignore_ascii_case(&p.name))
                        .and_then(|pe| {
                            pe.custom_flags
                                .get("avatar_url")
                                .or_else(|| pe.custom_flags.get("token_image"))
                                .and_then(|v| v.as_str())
                                .filter(|s| !s.is_empty())
                                .map(str::to_string)
                        });
                    p.token_image = sheet_avatar.or_else(|| {
                        Some(default_class_avatar_url(p.token_role.as_deref().unwrap_or("fighter")).to_string())
                    });
                    changed = true;
                } else {
                    let role = p.token_role.as_deref().unwrap_or(if p.is_hostile { "Inimigo" } else { "Aliado" });
                    let (img, coords) = resolve_npc_visuals(&p.name, role, p.is_hostile, idx);
                    p.token_image = img;
                    p.sprite_coords = coords;
                    changed = true;
                }
            }
        }

        if is_roleplay_mode && !scene.has_live_hostiles() && scene.in_combat {
            scene.in_combat = false;
            changed = true;
        }

        let current_is_valid_player = scene
            .participants
            .get(scene.current_participant_index)
            .map(|p| p.is_player && !p.is_dead && p.current_hp > 0)
            .unwrap_or(false);

        if !current_is_valid_player {
            if let Some(first_player_idx) = scene
                .participants
                .iter()
                .position(|p| p.is_player && !p.is_dead && p.current_hp > 0)
            {
                scene.current_participant_index = first_player_idx;
                scene.participants[first_player_idx].actions_budget.reset_turn();
                changed = true;
            }
        }
    }

    changed
}

pub fn hydrate_campaign_active_scene(camp: &mut CampaignState) {
    let mut player_entities = camp
        .get_entity_store()
        .and_then(|s| s.list_player_entities())
        .unwrap_or_default();

    // Sync avatar URLs from manifest.lobby_heroes onto matching player_entities if missing
    if let Some(ref manifest) = camp.manifest {
        for hero in &manifest.lobby_heroes {
            if let Some(ref av) = hero.avatar_url {
                if !av.is_empty() {
                    if let Some(pe) = player_entities.iter_mut().find(|pe| {
                        pe.id == hero.hero_id || pe.name.eq_ignore_ascii_case(&hero.name)
                    }) {
                        if !pe.custom_flags.contains_key("avatar_url") {
                            pe.custom_flags.insert("avatar_url".to_string(), json!(av));
                        }
                    }
                }
            }
        }
    }

    let style_owned = camp.manifest.as_ref().and_then(|m| m.style.clone());
    let custom_monsters_owned = camp
        .manifest
        .as_ref()
        .map(|m| m.custom_monsters.clone())
        .unwrap_or_default();
    let homebrew_bosses_owned = camp
        .manifest
        .as_ref()
        .map(|m| m.hidden_skeleton.homebrew_bosses.clone())
        .unwrap_or_default();

    let mut did_change = false;
    if let Some(ref mut scene) = camp.active_scene {
        did_change = ensure_tactical_scene_hydrated_with_context(
            scene,
            &player_entities,
            style_owned.as_deref(),
            &custom_monsters_owned,
            &homebrew_bosses_owned,
        );

        // Balanceamento automático de inimigos/chefes para não esmagar grupos de nível baixo
        let avg_party_hp: i32 = if player_entities.is_empty() {
            12
        } else {
            let sum: i32 = player_entities
                .iter()
                .map(|e| e.dnd_stats.as_ref().map(|d| d.max_hp).unwrap_or(12))
                .sum();
            (sum / player_entities.len() as i32).max(1)
        };
        let (hp_floor, hp_cap, ac_floor, ac_cap) = match avg_party_hp {
            0..=16 => (6, 45, 11, 15),
            17..=26 => (14, 65, 12, 16),
            27..=44 => (24, 95, 13, 17),
            _ => (36, 250, 14, 20),
        };
        for p in scene.participants.iter_mut().filter(|p| p.is_hostile) {
            if p.max_hp < hp_floor {
                let ratio_full = p.current_hp == p.max_hp;
                p.max_hp = hp_floor;
                if ratio_full {
                    p.current_hp = hp_floor;
                }
                did_change = true;
            }
            if p.max_hp > hp_cap {
                p.max_hp = hp_cap;
                p.current_hp = p.current_hp.min(hp_cap);
                did_change = true;
            }
            if p.armor_class < ac_floor {
                p.armor_class = ac_floor;
                did_change = true;
            }
            if p.armor_class > ac_cap {
                p.armor_class = ac_cap;
                did_change = true;
            }
        }

        // Fallback match against manifest.lobby_heroes when player entity had no avatar_url
        if let Some(ref manifest) = camp.manifest {
            for p in scene.participants.iter_mut().filter(|p| p.is_player) {
                if let Some(hero) = manifest.lobby_heroes.iter().find(|h| {
                    h.hero_id == p.id || h.name.eq_ignore_ascii_case(&p.name)
                }) {
                    if let Some(ref av) = hero.avatar_url {
                        if !av.is_empty() && p.token_image.as_deref() != Some(av.as_str()) {
                            p.token_image = Some(av.clone());
                            did_change = true;
                        }
                    }
                }
            }
        }
    }

    if let (Ok(store), Some(ref scene)) = (camp.get_entity_store(), camp.active_scene.as_ref()) {
        for np in scene.participants.iter().filter(|p| !p.is_player) {
            let existing = store.get_world_entity(&np.id).ok().flatten();
            if existing.is_none() || did_change {
                let mut sheet = existing.unwrap_or_else(|| {
                    WorldEntitySheet::new(
                        &np.id,
                        &np.name,
                        EntityType::Npc,
                        &format!(
                            "{} · {} ({})",
                            np.token_role.as_deref().unwrap_or(if np.is_hostile { "Inimigo" } else { "Aliado" }),
                            scene.title,
                            scene.location
                        ),
                    )
                });
                let mut dnd = sheet.dnd_stats.unwrap_or_default();
                dnd.max_hp = np.max_hp;
                dnd.current_hp = np.current_hp;
                dnd.armor_class = np.armor_class;
                sheet.dnd_stats = Some(dnd);
                if let Some(ref img) = np.token_image {
                    sheet.custom_flags.insert("avatar_url".to_string(), json!(img));
                }
                sheet.custom_flags.insert("is_hostile".to_string(), json!(np.is_hostile));
                if let Some(ref role) = np.token_role {
                    sheet.custom_flags.insert("role".to_string(), json!(role));
                }
                let _ = store.save_world_entity(&sheet);
            }
        }
    }

    if did_change {
        let _ = camp.save_active_scene();
    }
}

pub fn is_group_multiplayer_manifest(manifest: &CampaignManifest) -> bool {
    if !manifest.lobby_heroes.is_empty() {
        let mut distinct_owners = std::collections::HashSet::new();
        for hero in &manifest.lobby_heroes {
            if !hero.owner_player_id.trim().is_empty() {
                distinct_owners.insert(hero.owner_player_id.as_str());
            }
        }
        if distinct_owners.len() > 1 {
            return true;
        }
        if manifest.mode.as_deref() == Some("solo") && distinct_owners.len() <= 1 {
            return false;
        }
    }
    if manifest.mode.as_deref() == Some("solo") {
        return false;
    }
    manifest.player_slots.len() > 1
}

fn requester_matches_host(
    manifest: &CampaignManifest,
    req_player_id: Option<&str>,
    req_player_code: Option<&str>,
) -> bool {
    let pid = req_player_id.map(str::trim).filter(|s| !s.is_empty());
    let pcode = req_player_code.map(str::trim).filter(|s| !s.is_empty());

    if let Some(id) = pid {
        if id == manifest.host_player_id {
            return true;
        }
    }

    manifest.player_slots.iter().any(|s| {
        s.is_host
            && (pid.map(|id| s.player_id == id).unwrap_or(false)
                || pcode
                    .map(|code| s.player_code.eq_ignore_ascii_case(code))
                    .unwrap_or(false))
    })
}

pub fn validate_host_or_solo_permission(
    manifest_opt: Option<&CampaignManifest>,
    req_player_id: Option<&str>,
    req_player_code: Option<&str>,
) -> Result<(), (StatusCode, Value)> {
    let manifest = match manifest_opt {
        Some(m) => m,
        None => return Ok(()),
    };

    if !is_group_multiplayer_manifest(manifest) {
        return Ok(());
    }

    let pid = req_player_id.map(str::trim).filter(|s| !s.is_empty());
    let pcode = req_player_code.map(str::trim).filter(|s| !s.is_empty());

    if pid.is_none() && pcode.is_none() {
        return Err((
            StatusCode::FORBIDDEN,
            json!({
                "status": "error",
                "code": "HOST_PERMISSION_REQUIRED",
                "message": "Apenas o anfitrião da mesa pode avançar cenas ou concluir uma campanha em grupo."
            }),
        ));
    }

    if requester_matches_host(manifest, pid, pcode) {
        return Ok(());
    }

    Err((
        StatusCode::FORBIDDEN,
        json!({
            "status": "error",
            "code": "HOST_PERMISSION_REQUIRED",
            "message": "Apenas o anfitrião da campanha possui permissão para esta ação de capítulo/conclusão."
        }),
    ))
}

pub fn validate_actor_turn_permission(
    manifest_opt: Option<&CampaignManifest>,
    actor_id: &str,
    req_player_id: Option<&str>,
    req_player_code: Option<&str>,
) -> Result<(), (StatusCode, Value)> {
    let manifest = match manifest_opt {
        Some(m) => m,
        None => return Ok(()),
    };

    if !is_group_multiplayer_manifest(manifest) {
        return Ok(());
    }

    let pid = req_player_id.map(str::trim).filter(|s| !s.is_empty());
    let pcode = req_player_code.map(str::trim).filter(|s| !s.is_empty());

    if pid.is_none() && pcode.is_none() {
        return Err((
            StatusCode::FORBIDDEN,
            json!({
                "status": "error",
                "code": "INVALID_PLAYER_CREDENTIALS",
                "message": "Credenciais de jogador obrigatórias em campanha multiplayer."
            }),
        ));
    }

    if requester_matches_host(manifest, pid, pcode) {
        return Ok(());
    }

    // Match against lobby_heroes owner_player_id / hero_id when lobby heroes exist
    if let Some(id) = pid {
        let owns_target_hero = manifest.lobby_heroes.iter().any(|h| {
            (h.hero_id == actor_id || h.name.eq_ignore_ascii_case(actor_id))
                && h.owner_player_id == id
        });
        if owns_target_hero {
            return Ok(());
        }
    }

    let requester_slot = manifest.player_slots.iter().find(|s| {
        if let Some(id) = pid {
            if s.player_id == id {
                return true;
            }
        }
        if let Some(code) = pcode {
            if s.player_code.eq_ignore_ascii_case(code) {
                return true;
            }
        }
        false
    });

    let requester_slot = match requester_slot {
        Some(s) => s,
        None => {
            let known_member = pid
                .map(|id| {
                    manifest.player_ids.iter().any(|p| p == id)
                        || manifest
                            .lobby_heroes
                            .iter()
                            .any(|h| h.owner_player_id == id)
                })
                .unwrap_or(false);
            if !known_member {
                return Err((
                    StatusCode::FORBIDDEN,
                    json!({
                        "status": "error",
                        "code": "INVALID_PLAYER_CREDENTIALS",
                        "message": "Credenciais de jogador inválidas ou não encontradas na campanha."
                    }),
                ));
            }
            return Err((
                StatusCode::FORBIDDEN,
                json!({
                    "status": "error",
                    "code": "NOT_YOUR_TURN_OR_ACTOR",
                    "message": "Não é a sua vez ou você não tem permissão para controlar este personagem."
                }),
            ));
        }
    };

    if requester_slot.is_host {
        return Ok(());
    }

    let is_owner = requester_slot.player_id == actor_id
        || requester_slot.player_name.eq_ignore_ascii_case(actor_id)
        || pid
            .map(|id| {
                manifest.lobby_heroes.iter().any(|h| {
                    (h.hero_id == actor_id || h.name.eq_ignore_ascii_case(actor_id))
                        && h.owner_player_id == id
                })
            })
            .unwrap_or(false);

    if !is_owner {
        let owner_slot = manifest.player_slots.iter().find(|s| {
            s.player_id == actor_id || s.player_name.eq_ignore_ascii_case(actor_id)
        });
        let owner_name = owner_slot.map(|s| s.player_name.as_str()).unwrap_or("outro jogador");

        return Err((
            StatusCode::FORBIDDEN,
            json!({
                "status": "error",
                "code": "NOT_YOUR_TURN_OR_ACTOR",
                "message": format!(
                    "Não é a sua vez ou você não tem permissão para controlar este personagem. Este herói é controlado por '{}'.",
                    owner_name
                )
            }),
        ));
    }

    Ok(())
}

pub fn build_player_entity_from_sheet(
    player_id: &str,
    player_number: usize,
    payload: &Value,
) -> WorldEntitySheet {
    let name = payload["name"].as_str().unwrap_or("Aventureiro");
    let class_name = payload["className"]
        .as_str()
        .or_else(|| payload["class_name"].as_str())
        .or_else(|| payload["class"].as_str())
        .unwrap_or("Fighter");
    let race = payload["race"].as_str().unwrap_or("Humano");
    let level = payload["level"].as_i64().unwrap_or(1);
    let background = payload["background"].as_str().unwrap_or("Aventureiro");
    let subclass = payload["subclass"].as_str().unwrap_or("");

    let desc = if !subclass.is_empty() {
        format!(
            "Jogador #{}: {} — {} ({}) Nível {} ({})",
            player_number, race, class_name, subclass, level, background
        )
    } else {
        format!(
            "Jogador #{}: {} — {} Nível {} ({})",
            player_number, race, class_name, level, background
        )
    };

    let mut sheet = WorldEntitySheet::new(player_id, name, EntityType::Player, &desc);

    let vitals = &payload["vitals"];
    let abilities = &payload["abilities"];

    let get_ab = |long: &str, upper: &str, lower: &str| -> i32 {
        abilities[long]
            .as_i64()
            .or_else(|| abilities[upper].as_i64())
            .or_else(|| abilities[lower].as_i64())
            .or_else(|| payload["ability_scores"][long].as_i64())
            .or_else(|| payload["stats"]["ability_scores"][long].as_i64())
            .or_else(|| payload["stats"][long].as_i64())
            .or_else(|| payload["stats"][upper].as_i64())
            .or_else(|| payload["stats"][lower].as_i64())
            .unwrap_or(10) as i32
    };
    let mut scores = HashMap::new();
    scores.insert("STR".to_string(), get_ab("strength", "STR", "str"));
    scores.insert("DEX".to_string(), get_ab("dexterity", "DEX", "dex"));
    scores.insert("CON".to_string(), get_ab("constitution", "CON", "con"));
    scores.insert("INT".to_string(), get_ab("intelligence", "INT", "int"));
    scores.insert("WIS".to_string(), get_ab("wisdom", "WIS", "wis"));
    scores.insert("CHA".to_string(), get_ab("charisma", "CHA", "cha"));

    let mut proficiencies = Vec::new();
    for key in ["skillProficiencies", "proficient_skills", "skills", "proficiencies"] {
        for arr_opt in [payload[key].as_array(), payload["stats"][key].as_array()] {
            if let Some(skills) = arr_opt {
                for s in skills {
                    if let Some(st) = s.as_str() {
                        let item = st.to_string();
                        if !proficiencies.contains(&item) {
                            proficiencies.push(item);
                        }
                    }
                }
            }
        }
    }
    if let Some(saves) = payload["savingThrowProficiencies"].as_array() {
        for sv in saves {
            if let Some(st) = sv.as_str() {
                proficiencies.push(format!("Save: {}", st));
            }
        }
    }

    let mut spell_slots_total = HashMap::new();
    let mut spell_slots_used = HashMap::new();
    if let Some(levels_obj) = payload["spellSlots"]["levels"].as_object() {
        for (k, v) in levels_obj {
            if let Ok(lvl) = k.parse::<u8>() {
                let total = v["total"].as_u64().unwrap_or(0) as u8;
                let used = v["used"].as_u64().unwrap_or(0) as u8;
                if total > 0 {
                    spell_slots_total.insert(lvl, total);
                    spell_slots_used.insert(lvl, used);
                }
            }
        }
    }

    let mut conditions = Vec::new();
    if let Some(conds) = vitals["conditions"].as_array() {
        for c in conds {
            if let Some(cs) = c.as_str() {
                conditions.push(cs.to_string());
            }
        }
    }

    let max_hp = vitals["hpMax"].as_i64().unwrap_or(10) as i32;
    let current_hp = vitals["hpCurrent"].as_i64().unwrap_or(max_hp as i64) as i32;
    let temp_hp = vitals["hpTemp"].as_i64().unwrap_or(0) as i32;
    let armor_class = vitals["armorClass"].as_i64().unwrap_or(10) as i32;

    sheet.dnd_stats = Some(EntityDndStats {
        armor_class,
        max_hp,
        current_hp,
        temporary_hp: temp_hp,
        ability_scores: scores,
        proficiencies,
        spell_slots_total,
        spell_slots_used,
        conditions,
        class_resources: HashMap::new(),
    });

    let xp = payload["experiencePoints"]
        .as_u64()
        .or_else(|| payload["xp"].as_u64())
        .unwrap_or(0) as u32;
    sheet.custom_flags.insert("xp".to_string(), json!(xp));
    sheet.custom_flags.insert("level".to_string(), json!(level));
    sheet
        .custom_flags
        .insert("class_name".to_string(), json!(class_name));
    sheet.custom_flags.insert("race".to_string(), json!(race));
    sheet
        .custom_flags
        .insert("background".to_string(), json!(background));
    if !subclass.is_empty() {
        sheet
            .custom_flags
            .insert("subclass".to_string(), json!(subclass));
    }
    if let Some(inv) = payload.get("inventory") {
        sheet
            .custom_flags
            .insert("inventory".to_string(), inv.clone());
    }
    sheet
        .custom_flags
        .insert("full_sheet".to_string(), payload.clone());

    sheet
}

pub fn extract_homebrew_player_conditions(manifest: &CampaignManifest) -> Vec<String> {
    manifest
        .hidden_skeleton
        .homebrew_bosses
        .iter()
        .filter_map(|hb| {
            let name = hb.get("name").and_then(|v| v.as_str())?.trim();
            let low = name.to_lowercase();
            if low.contains("maldição")
                || low.contains("maldicao")
                || low.contains("aura")
                || low.contains("bênção")
                || low.contains("bencao")
                || low.contains("curse")
            {
                Some(name.to_string())
            } else {
                None
            }
        })
        .collect()
}

pub fn apply_starting_level_scaling(
    sheet: &mut WorldEntitySheet,
    class_name: &str,
    level: u8,
    scale_hp_if_default: bool,
) {
    let target_lvl = level.clamp(1, 20);
    let trimmed = class_name.trim();
    let effective_class = if trimmed.is_empty() {
        sheet
            .custom_flags
            .get("class_name")
            .and_then(|v| v.as_str())
            .filter(|s| !s.trim().is_empty())
            .unwrap_or("Fighter")
            .to_string()
    } else {
        trimmed.to_string()
    };
    let class_low = effective_class.to_lowercase();
    let hit_die: i32 = match class_low.as_str() {
        "barbarian" | "bárbaro" | "barbaro" => 12,
        "fighter" | "guerreiro" | "paladin" | "paladino" | "ranger" | "patrulheiro" => 10,
        "wizard" | "mago" | "sorcerer" | "feiticeiro" => 6,
        _ => 8,
    };
    let fixed_avg = (hit_die / 2) + 1;
    let prof_bonus = crate::rules::character::class::srd_proficiency_bonus(target_lvl);
    let min_xp = crate::rules::character::advancement::Advancement::xp_threshold(target_lvl);
    let cur_xp = sheet
        .custom_flags
        .get("xp")
        .and_then(|v| v.as_u64())
        .unwrap_or(0) as u32;
    let final_xp = cur_xp.max(min_xp);

    sheet.custom_flags.insert("level".to_string(), json!(target_lvl));
    sheet.custom_flags.insert("xp".to_string(), json!(final_xp));
    sheet
        .custom_flags
        .insert("proficiency_bonus".to_string(), json!(prof_bonus));
    sheet
        .custom_flags
        .entry("class_name".to_string())
        .or_insert_with(|| json!(effective_class));

    let mut synced_hp_max: Option<i32> = None;
    let mut synced_hp_cur: Option<i32> = None;
    let mut synced_slots: Option<HashMap<u8, u8>> = None;

    if let Some(ref mut dnd) = sheet.dnd_stats {
        let con_mod = dnd
            .ability_scores
            .get("CON")
            .map(|c| (c - 10).div_euclid(2))
            .unwrap_or(1);
        let cha_mod = dnd
            .ability_scores
            .get("CHA")
            .map(|c| (c - 10).div_euclid(2))
            .unwrap_or(0);

        if scale_hp_if_default {
            let scaled_max =
                (hit_die + con_mod + (target_lvl as i32 - 1) * (fixed_avg + con_mod).max(1)).max(1);
            dnd.max_hp = scaled_max;
            dnd.current_hp = scaled_max;
        }
        synced_hp_max = Some(dnd.max_hp);
        synced_hp_cur = Some(dnd.current_hp);
        dnd.class_resources
            .insert("hit_dice".to_string(), target_lvl as i32);

        let slots = crate::rules::character::class::srd_spell_slots_for_class(
            &effective_class,
            target_lvl,
        );
        if !slots.is_empty() && dnd.spell_slots_total.is_empty() {
            dnd.spell_slots_total = slots.clone();
            synced_slots = Some(slots);
        } else if !dnd.spell_slots_total.is_empty() {
            synced_slots = Some(dnd.spell_slots_total.clone());
        }

        match class_low.as_str() {
            "barbarian" | "bárbaro" | "barbaro" => {
                let r = crate::rules::character::class::srd_rage_uses(target_lvl) as i32;
                dnd.class_resources.insert("rage".to_string(), r);
            }
            "fighter" | "guerreiro" => {
                dnd.class_resources.entry("second_wind".to_string()).or_insert(1);
                if target_lvl >= 2 {
                    dnd.class_resources.insert(
                        "action_surge".to_string(),
                        if target_lvl >= 17 { 2 } else { 1 },
                    );
                }
                if target_lvl >= 9 {
                    let ind = if target_lvl >= 17 {
                        3
                    } else if target_lvl >= 13 {
                        2
                    } else {
                        1
                    };
                    dnd.class_resources.insert("indomitable".to_string(), ind);
                }
            }
            "monk" | "monge" if target_lvl >= 2 => {
                dnd.class_resources.insert("ki".to_string(), target_lvl as i32);
            }
            "paladin" | "paladino" => {
                dnd.class_resources
                    .insert("lay_on_hands".to_string(), 5 * target_lvl as i32);
                if target_lvl >= 3 {
                    dnd.class_resources
                        .entry("channel_divinity".to_string())
                        .or_insert(1);
                }
            }
            "cleric" | "clerigo" | "clérigo" if target_lvl >= 2 => {
                let cd = if target_lvl >= 18 {
                    3
                } else if target_lvl >= 6 {
                    2
                } else {
                    1
                };
                dnd.class_resources.insert("channel_divinity".to_string(), cd);
            }
            "sorcerer" | "feiticeiro" if target_lvl >= 2 => {
                dnd.class_resources
                    .insert("sorcery_points".to_string(), target_lvl as i32);
            }
            "bard" | "bardo" => {
                dnd.class_resources
                    .insert("bardic_inspiration".to_string(), cha_mod.max(1));
            }
            "druid" | "druida" if target_lvl >= 2 => {
                dnd.class_resources.insert(
                    "wild_shape".to_string(),
                    if target_lvl >= 20 { 255 } else { 2 },
                );
            }
            _ => {}
        }
    }

    if let Some(fs) = sheet.custom_flags.get_mut("full_sheet") {
        if let Some(obj) = fs.as_object_mut() {
            obj.insert("level".to_string(), json!(target_lvl));
            obj.insert("experiencePoints".to_string(), json!(final_xp));
            obj.insert("proficiencyBonus".to_string(), json!(prof_bonus));
            if let (Some(hmax), Some(hcur)) = (synced_hp_max, synced_hp_cur) {
                if let Some(vitals) = obj.get_mut("vitals").and_then(|v| v.as_object_mut()) {
                    vitals.insert("hpMax".to_string(), json!(hmax));
                    vitals.insert("hpCurrent".to_string(), json!(hcur));
                }
            }
            if let Some(ref slots) = synced_slots {
                let mut lvl_map = serde_json::Map::new();
                for (&lvl, &tot) in slots {
                    lvl_map.insert(
                        lvl.to_string(),
                        json!({ "total": tot, "used": 0 }),
                    );
                }
                obj.insert(
                    "spellSlots".to_string(),
                    json!({ "levels": serde_json::Value::Object(lvl_map) }),
                );
            }
        }
    }
}
