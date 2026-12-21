use crate::dice::DiceMode;
use crate::map::visibility::scene_to_cover_obstacles;
use crate::narrative::entity_store::{EntityStore, WorldEntitySheet};
use crate::narrative::living_scene::{LivingScene, TurnParticipant};
use crate::rules::adventuring::Restable;
use crate::rules::character::attributes::{Ability, AbilityScore, AbilityScores};
use crate::rules::character::background::Background;
use crate::rules::character::class::{
    srd_cantrip_dice, srd_extra_attacks, srd_martial_arts_die, srd_pact_magic_for_warlock,
    srd_proficiency_bonus, srd_rage_bonus, srd_sneak_attack_dice, Barbarian, Bard, ClassVariant,
    Cleric, Druid, Fighter, Monk, Paladin, Ranger, Rogue, Sorcerer, Warlock, Wizard,
};
use crate::rules::character::entity::{srd_wild_shape_limits, Entity, WildShapeForm};
use crate::rules::character::race::{
    Dragonborn, Dwarf, Elf, Gnome, HalfElf, HalfOrc, Halfling, HighElf, HillDwarf, Human,
    LightfootHalfling, RaceVariant, RockGnome, Tiefling,
};
use crate::rules::character::skills::Skill;
use crate::rules::checks::{roll_ability_check, roll_saving_throw, roll_skill_check, CheckResult};
use crate::rules::combat::attack::{
    resolve_attack, spell_attack_item_bonus, AttackResult, DamageAffinity,
};
use crate::rules::combat::cover::{
    evaluate_cover_from_obstacles, has_line_of_sight_obstacles, Cover,
};
use crate::rules::conditions::{is_persistent_homebrew_tag, Condition};
use crate::rules::equipment::registry::EquipmentRegistry;
use crate::rules::equipment::weapons::DamageType;
use crate::rules::spells::casting::{cast_spell_upcast, cast_spell_with_choice, CastOutcome};
use crate::rules::spells::registry::SpellRegistry;
use crate::rules::spells::spell::{Spell, SpellEffect};
use crate::rules::spells::spellcaster::{PactMagicSlots, SpellSlotLevel, SpellSlots};
use crate::state::CampaignState;
use serde_json::{json, Value};

fn normalize_text_key(s: &str) -> String {
    s.trim()
        .to_lowercase()
        .replace('á', "a")
        .replace('à', "a")
        .replace('â', "a")
        .replace('ã', "a")
        .replace('é', "e")
        .replace('ê', "e")
        .replace('í', "i")
        .replace('ó', "o")
        .replace('ô', "o")
        .replace('õ', "o")
        .replace('ú', "u")
        .replace('ç', "c")
}

pub fn parse_class_variant(name: &str) -> ClassVariant {
    match normalize_text_key(name).as_str() {
        "barbarian" | "barbaro" => ClassVariant::Barbarian(Barbarian),
        "bard" | "bardo" => ClassVariant::Bard(Bard),
        "cleric" | "clerigo" => ClassVariant::Cleric(Cleric),
        "druid" | "druida" => ClassVariant::Druid(Druid),
        "fighter" | "guerreiro" => ClassVariant::Fighter(Fighter),
        "monk" | "monge" => ClassVariant::Monk(Monk),
        "paladin" | "paladino" => ClassVariant::Paladin(Paladin),
        "ranger" | "patrulheiro" | "guardiao" => ClassVariant::Ranger(Ranger),
        "rogue" | "ladino" => ClassVariant::Rogue(Rogue),
        "sorcerer" | "feiticeiro" => ClassVariant::Sorcerer(Sorcerer),
        "warlock" | "bruxo" => ClassVariant::Warlock(Warlock),
        "wizard" | "mago" => ClassVariant::Wizard(Wizard),
        _ => ClassVariant::Fighter(Fighter),
    }
}

pub fn parse_race_variant(name: &str) -> RaceVariant {
    match normalize_text_key(name).as_str() {
        "hill dwarf" | "hill_dwarf" | "anao da colina" => RaceVariant::HillDwarf(HillDwarf),
        "dwarf" | "anao" => RaceVariant::Dwarf(Dwarf),
        "high elf" | "high_elf" | "alto elfo" => RaceVariant::HighElf(HighElf),
        "elf" | "elfo" | "elfa" => RaceVariant::Elf(Elf),
        "lightfoot halfling" | "lightfoot_halfling" => {
            RaceVariant::LightfootHalfling(LightfootHalfling)
        }
        "halfling" | "pequenino" => RaceVariant::Halfling(Halfling),
        "rock gnome" | "rock_gnome" | "gnomo das rochas" => RaceVariant::RockGnome(RockGnome),
        "gnome" | "gnomo" => RaceVariant::Gnome(Gnome),
        "dragonborn" | "draconato" => RaceVariant::Dragonborn(Dragonborn),
        "half-elf" | "half_elf" | "halfelf" | "meio-elfo" | "meio elfo" => {
            RaceVariant::HalfElf(HalfElf)
        }
        "half-orc" | "half_orc" | "halforc" | "meio-orc" | "meio orc" => {
            RaceVariant::HalfOrc(HalfOrc)
        }
        "tiefling" => RaceVariant::Tiefling(Tiefling),
        _ => RaceVariant::Human(Human),
    }
}

pub fn parse_skill_name(raw: &str) -> Option<Skill> {
    match normalize_text_key(raw).as_str() {
        "athletics" | "atletismo" => Some(Skill::Athletics),
        "acrobatics" | "acrobacia" => Some(Skill::Acrobatics),
        "sleightofhand" | "sleight_of_hand" | "sleight of hand" | "prestidigitacao" => {
            Some(Skill::SleightOfHand)
        }
        "stealth" | "furtividade" => Some(Skill::Stealth),
        "arcana" | "arcanismo" => Some(Skill::Arcana),
        "history" | "historia" => Some(Skill::History),
        "investigation" | "investigacao" => Some(Skill::Investigation),
        "nature" | "natureza" => Some(Skill::Nature),
        "religion" | "religiao" => Some(Skill::Religion),
        "animalhandling" | "animal_handling" | "animal handling" | "adestrar animais" => {
            Some(Skill::AnimalHandling)
        }
        "insight" | "intuicao" => Some(Skill::Insight),
        "medicine" | "medicina" => Some(Skill::Medicine),
        "perception" | "percepcao" => Some(Skill::Perception),
        "survival" | "sobrevivencia" => Some(Skill::Survival),
        "deception" | "enganacao" => Some(Skill::Deception),
        "intimidation" | "intimidacao" => Some(Skill::Intimidation),
        "performance" | "atuacao" => Some(Skill::Performance),
        "persuasion" | "persuasao" => Some(Skill::Persuasion),
        _ => None,
    }
}

pub fn parse_ability_name(raw: &str) -> Option<Ability> {
    match normalize_text_key(raw).as_str() {
        "strength" | "str" | "forca" | "for" => Some(Ability::Strength),
        "dexterity" | "dex" | "destreza" | "des" => Some(Ability::Dexterity),
        "constitution" | "con" | "constituicao" => Some(Ability::Constitution),
        "intelligence" | "int" | "inteligencia" => Some(Ability::Intelligence),
        "wisdom" | "wis" | "sabedoria" | "sab" => Some(Ability::Wisdom),
        "charisma" | "cha" | "carisma" | "car" => Some(Ability::Charisma),
        _ => None,
    }
}

pub fn spellcasting_ability_for_class(class_name: &str, ent: &Entity) -> Ability {
    match normalize_text_key(class_name).as_str() {
        "cleric" | "clerigo" | "druid" | "druida" | "ranger" | "patrulheiro" => Ability::Wisdom,
        "bard" | "bardo" | "paladin" | "paladino" | "sorcerer" | "feiticeiro" | "warlock"
        | "bruxo" => Ability::Charisma,
        "wizard" | "mago" => Ability::Intelligence,
        _ => {
            let im = ent.attributes.intelligence.modifier();
            let wm = ent.attributes.wisdom.modifier();
            let cm = ent.attributes.charisma.modifier();
            if im >= wm && im >= cm {
                Ability::Intelligence
            } else if wm >= cm {
                Ability::Wisdom
            } else {
                Ability::Charisma
            }
        }
    }
}

pub fn get_spell_with_aliases(name_or_hint: &str) -> Option<Spell> {
    if let Some(sp) = SpellRegistry::get_spell(name_or_hint) {
        return Some(sp);
    }
    let norm = normalize_text_key(name_or_hint).replace('_', " ");
    let canonical = if norm.contains("curar ferimentos em massa") || norm.contains("mass cure wounds") {
        "Mass Cure Wounds"
    } else if norm.contains("curar ferimentos") || norm.contains("cure wounds") {
        "Cure Wounds"
    } else if norm.contains("palavra curativa em massa") || norm.contains("mass healing word") {
        "Mass Healing Word"
    } else if norm.contains("palavra curativa") || norm.contains("healing word") {
        "Healing Word"
    } else if norm.contains("oracao de cura") || norm.contains("prayer of healing") {
        "Prayer of Healing"
    } else if norm == "auxilio" || norm == "aid" {
        "Aid"
    } else if norm.contains("revivificar") || norm.contains("revivify") {
        "Revivify"
    } else if norm.contains("bencao") || norm == "bless" {
        "Bless"
    } else if norm.contains("escudo da fe") || norm.contains("shield of faith") {
        "Shield of Faith"
    } else if norm.contains("escudo arcano") || norm == "shield" {
        "Shield"
    } else if norm.contains("maos flamejantes") || norm.contains("burning hands") {
        "Burning Hands"
    } else if norm.contains("bola de fogo") || norm.contains("fireball") {
        "Fireball"
    } else if norm.contains("onda trovejante") || norm.contains("thunderwave") {
        "Thunderwave"
    } else if norm.contains("despedacar") || norm.contains("shatter") {
        "Shatter"
    } else if norm.contains("relampago") || norm.contains("lightning bolt") {
        "Lightning Bolt"
    } else if norm.contains("cone de frio") || norm.contains("cone of cold") {
        "Cone of Cold"
    } else if norm.contains("tempestade de gelo") || norm.contains("ice storm") {
        "Ice Storm"
    } else if norm.contains("convocar relampagos") || norm.contains("call lightning") {
        "Call Lightning"
    } else if norm.contains("espiritos guardioes") || norm.contains("spirit guardians") {
        "Spirit Guardians"
    } else if norm.contains("nevoa mortal") || norm.contains("cloudkill") {
        "Cloudkill"
    } else if norm.contains("raio de fogo") || norm.contains("fire bolt") {
        "Fire Bolt"
    } else if norm.contains("chama sagrada") || norm.contains("sacred flame") {
        "Sacred Flame"
    } else if norm.contains("rajada mistica") || norm.contains("eldritch blast") {
        "Eldritch Blast"
    } else if norm.contains("misseis magicos") || norm.contains("magic missile") {
        "Magic Missile"
    } else if norm.contains("zombaria perversa") || norm.contains("vicious mockery") {
        "Vicious Mockery"
    } else if norm.contains("produzir chama") || norm.contains("produce flame") {
        "Produce Flame"
    } else if norm.contains("toque chocante") || norm.contains("shocking grasp") {
        "Shocking Grasp"
    } else if norm.contains("toque arrepiante") || norm.contains("chill touch") {
        "Chill Touch"
    } else if norm.contains("raio guiador") || norm.contains("guiding bolt") {
        "Guiding Bolt"
    } else if norm.contains("raio ardente") || norm.contains("scorching ray") {
        "Scorching Ray"
    } else if norm.contains("infligir ferimentos") || norm.contains("inflict wounds") {
        "Inflict Wounds"
    } else if norm.contains("imobilizar pessoa") || norm.contains("hold person") {
        "Hold Person"
    } else if norm.contains("enfeiticar pessoa") || norm.contains("charm person") {
        "Charm Person"
    } else if norm == "sono" || norm == "sleep" {
        "Sleep"
    } else if norm.contains("contra-magia") || norm.contains("contramagia") || norm.contains("counterspell") {
        "Counterspell"
    } else if norm.contains("estabilizar") || norm.contains("spare the dying") {
        "Spare the Dying"
    } else if norm.contains("passo nebuloso") || norm.contains("misty step") {
        "Misty Step"
    } else if norm.contains("arma espiritual") || norm.contains("spiritual weapon") {
        "Spiritual Weapon"
    } else if norm.contains("armadura arcana") || norm.contains("mage armor") {
        "Mage Armor"
    } else if norm.contains("marca do cacador") || norm.contains("hunter's mark") || norm.contains("hunters mark") {
        "Hunter's Mark"
    } else if norm == "teia" || norm == "web" {
        "Web"
    } else if norm == "velocidade" || norm == "haste" {
        "Haste"
    } else if norm == "perdicao" || norm == "bane" {
        "Bane"
    } else {
        return None;
    };
    SpellRegistry::get_spell(canonical)
}

fn find_player_sheet(
    store: Option<&EntityStore>,
    actor_id: Option<&str>,
    name: &str,
) -> Option<WorldEntitySheet> {
    let st = store?;
    let players = st.list_player_entities().ok()?;
    players.into_iter().find(|p| {
        actor_id.map(|id| p.id == id).unwrap_or(false)
            || (!name.trim().is_empty() && p.name.eq_ignore_ascii_case(name))
    })
}

fn find_scene_participant<'a>(
    scene: Option<&'a LivingScene>,
    actor_id: Option<&str>,
    name: &str,
) -> Option<&'a TurnParticipant> {
    let sc = scene?;
    sc.participants.iter().find(|p| {
        actor_id.map(|id| p.id == id).unwrap_or(false)
            || (!name.trim().is_empty() && p.name.eq_ignore_ascii_case(name))
    })
}

fn apply_scene_overlay_to_entity(ent: &mut Entity, p: &TurnParticipant) {
    ent.base_max_hp = p.max_hp.max(1);
    ent.current_hp = p.current_hp.clamp(0, ent.base_max_hp);
    ent.death_saves.is_dead = p.is_dead;
    ent.temp_hp = p.get_temp_hp();
    ent.is_raging = p.has_condition("Raging");
    if let Some(conc) = p.get_concentration() {
        ent.active_concentration = Some(crate::rules::spells::spellcaster::ActiveConcentration {
            spell_name: conc,
            spell_level: 1,
        });
    }
    if let Some(ws) = p.get_wild_shape() {
        ent.wild_shape = Some(ws);
    }
    for cond_tag in &p.active_conditions {
        let low = cond_tag.to_lowercase();
        if let Some(src) = cond_tag.strip_prefix("FrightenedOf:").or_else(|| cond_tag.strip_prefix("frightened_of:")) {
            ent.frightened_of = Some(src.trim().to_string());
            ent.add_condition(Condition::Frightened);
        } else if let Some(src) = cond_tag.strip_prefix("CharmedBy:").or_else(|| cond_tag.strip_prefix("charmed_by:")) {
            ent.charmed_by = Some(src.trim().to_string());
            ent.add_condition(Condition::Charmed);
        } else if !low.starts_with("temphp:")
            && !low.starts_with("temp_hp:")
            && !low.starts_with("concentrating:")
            && !low.starts_with("deathsuccess:")
            && !low.starts_with("deathfailure:")
            && !low.starts_with("wildshape:")
            && !low.starts_with("wild_shape:")
            && !low.starts_with("bonusac:")
            && !matches!(
                low.as_str(),
                "raging"
                    | "shieldspell"
                    | "dodging"
                    | "disengaging"
                    | "bonusspellcast"
                    | "actionleveledspellcast"
                    | "sneakusedthisturn"
                    | "uncannydodgeready"
                    | "helped"
                    | "stabilized"
            )
        {
            ent.add_condition(Condition::from_tag(cond_tag));
        }
    }
}

/// Interpretador e Executor Determinístico de Regras D&D 5e
pub struct RulesResolver;

impl RulesResolver {
    /// Auxiliar para criar entidade base de teste/representação
    pub fn create_default_entity(name: &str) -> Entity {
        let scores = AbilityScores {
            strength: AbilityScore(14),
            dexterity: AbilityScore(14),
            constitution: AbilityScore(14),
            intelligence: AbilityScore(12),
            wisdom: AbilityScore(12),
            charisma: AbilityScore(14),
        };

        let background = Background::new("Criminal", vec![Skill::Deception, Skill::Stealth]);

        Entity::new(
            name,
            scores,
            ClassVariant::Rogue(Rogue),
            RaceVariant::Human(Human),
            background,
        )
    }

    pub fn hydrate_entity(
        name: &str,
        actor_id: Option<&str>,
        store: Option<&EntityStore>,
        scene: Option<&LivingScene>,
    ) -> (Entity, Option<WorldEntitySheet>, String, u8) {
        if let Some(sheet) = find_player_sheet(store, actor_id, name) {
            if let Some(ref dnd) = sheet.dnd_stats {
                let str_v = (*dnd.ability_scores.get("STR").unwrap_or(&12)).clamp(1, 30) as u8;
                let dex_v = (*dnd.ability_scores.get("DEX").unwrap_or(&12)).clamp(1, 30) as u8;
                let con_v = (*dnd.ability_scores.get("CON").unwrap_or(&12)).clamp(1, 30) as u8;
                let int_v = (*dnd.ability_scores.get("INT").unwrap_or(&10)).clamp(1, 30) as u8;
                let wis_v = (*dnd.ability_scores.get("WIS").unwrap_or(&10)).clamp(1, 30) as u8;
                let cha_v = (*dnd.ability_scores.get("CHA").unwrap_or(&10)).clamp(1, 30) as u8;

                let scores = AbilityScores {
                    strength: AbilityScore(str_v),
                    dexterity: AbilityScore(dex_v),
                    constitution: AbilityScore(con_v),
                    intelligence: AbilityScore(int_v),
                    wisdom: AbilityScore(wis_v),
                    charisma: AbilityScore(cha_v),
                };

                let class_str = sheet.effective_class_name();
                let race_str = sheet
                    .custom_flags
                    .get("race")
                    .or_else(|| sheet.custom_flags.get("race_name"))
                    .and_then(|v| v.as_str())
                    .unwrap_or("Human");
                let level = sheet.effective_level();

                let class_variant = parse_class_variant(&class_str);
                let race_variant = parse_race_variant(race_str);
                let background =
                    Background::new("Aventureiro", vec![Skill::Perception, Skill::Athletics]);

                let mut ent = Entity::new(
                    &sheet.name,
                    scores.clone(),
                    class_variant,
                    race_variant,
                    background,
                );
                // Preserva exatamente os atributos salvos na ficha (sem somar bônus racial novamente)
                ent.attributes = scores;
                ent.level = level;
                if sheet
                    .custom_flags
                    .get("primal_champion_applied")
                    .and_then(|v| v.as_bool())
                    == Some(true)
                {
                    ent.primal_champion_applied = true;
                }
                ent.sync_progression();

                // Preserva HP exato salvo na ficha (sem clamp artificial .max(10))
                ent.base_max_hp = dnd.max_hp.max(1);
                ent.current_hp = dnd.current_hp.clamp(0, ent.base_max_hp);
                ent.temp_hp = dnd.temporary_hp.max(0);
                if sheet.custom_flags.get("is_dead").and_then(|v| v.as_bool()) == Some(true) {
                    ent.death_saves.is_dead = true;
                }

                // Sobrepõe spell_slots e pact_magic com os valores persistidos em dnd_stats
                let class_low = normalize_text_key(&class_str);
                if class_low == "warlock" || class_low == "bruxo" {
                    let (def_count, def_lvl) = srd_pact_magic_for_warlock(level);
                    let mut pact_lvl = def_lvl;
                    let mut pact_max = def_count;
                    let mut pact_used = 0u8;
                    for (&lvl, &total) in &dnd.spell_slots_total {
                        if total > 0 {
                            pact_lvl = lvl;
                            pact_max = total;
                            pact_used = dnd.spell_slots_used.get(&lvl).copied().unwrap_or(0);
                            break;
                        }
                    }
                    ent.pact_magic = Some(PactMagicSlots {
                        slot_level: pact_lvl,
                        max_slots: pact_max,
                        current_slots: pact_max.saturating_sub(pact_used),
                    });
                } else if !dnd.spell_slots_total.is_empty() {
                    let mut ss = ent.spell_slots.take().unwrap_or_else(SpellSlots::new);
                    for lvl in 1..=9u8 {
                        if let Some(&tot) = dnd.spell_slots_total.get(&lvl) {
                            let used = dnd.spell_slots_used.get(&lvl).copied().unwrap_or(0);
                            ss.slots[(lvl - 1) as usize] = SpellSlotLevel {
                                max: tot,
                                current: tot.saturating_sub(used),
                            };
                        }
                    }
                    ent.spell_slots = Some(ss);
                }

                // Sobrepõe class_resources e hit_dice_remaining
                if let Some(&hd) = dnd
                    .class_resources
                    .get("hit_dice")
                    .or_else(|| dnd.class_resources.get("hit_dice_remaining"))
                {
                    ent.hit_dice_remaining = hd.clamp(0, level as i32) as u8;
                } else {
                    ent.hit_dice_remaining = level;
                }
                for (k, &cur) in &dnd.class_resources {
                    if k == "hit_dice" || k == "hit_dice_remaining" {
                        continue;
                    }
                    let kl = k.to_lowercase();
                    let cur_u8 = cur.max(0).min(255) as u8;
                    if let Some(entry) = ent.class_resources.get_mut(&kl) {
                        entry.0 = cur_u8.min(entry.1);
                    } else {
                        ent.class_resources.insert(kl, (cur_u8, cur_u8));
                    }
                }

                // Hidrata proficiências de habilidades, expertise e saves
                for prof in &dnd.proficiencies {
                    let trimmed = prof.trim();
                    let low = trimmed.to_lowercase();
                    if let Some(rest) = low.strip_prefix("expertise:") {
                        if let Some(sk) = parse_skill_name(rest) {
                            ent.add_expertise(sk);
                        }
                    } else if let Some(rest) = low.strip_prefix("feat:") {
                        ent.feats.push(rest.trim().to_string());
                    } else if let Some(rest) = low.strip_prefix("save:") {
                        if let Some(ab) = parse_ability_name(rest) {
                            let tag = format!("Resilient ({:?})", ab);
                            if !ent.feats.iter().any(|f| f.eq_ignore_ascii_case(&tag)) {
                                ent.feats.push(tag);
                            }
                        }
                    } else if let Some(sk) = parse_skill_name(trimmed) {
                        if !ent.background.skill_proficiencies.contains(&sk) {
                            ent.background.skill_proficiencies.push(sk);
                        }
                    }
                }

                if let Some(arr) = sheet
                    .custom_flags
                    .get("expertise_skills")
                    .or_else(|| {
                        sheet
                            .custom_flags
                            .get("full_sheet")
                            .and_then(|fs| fs.get("expertiseSkills"))
                    })
                    .and_then(|v| v.as_array())
                {
                    for item in arr {
                        if let Some(sk) = item.as_str().and_then(parse_skill_name) {
                            ent.add_expertise(sk);
                        }
                    }
                }

                if let Some(arr) = sheet
                    .custom_flags
                    .get("feats")
                    .or_else(|| {
                        sheet
                            .custom_flags
                            .get("full_sheet")
                            .and_then(|fs| fs.get("feats"))
                    })
                    .and_then(|v| v.as_array())
                {
                    for item in arr {
                        if let Some(f) = item.as_str() {
                            if !ent.feats.iter().any(|x| x.eq_ignore_ascii_case(f)) {
                                ent.feats.push(f.to_string());
                            }
                        }
                    }
                }

                // Hidrata armadura, escudo e itens mágicos equipados
                if let Some(armor_id) = sheet
                    .custom_flags
                    .get("equipped_armor")
                    .and_then(|v| v.as_str())
                {
                    if let Some(armor) = EquipmentRegistry::get_armor(armor_id) {
                        ent.equipped_armor = Some(armor);
                    }
                }
                if let Some(shield_id) = sheet
                    .custom_flags
                    .get("equipped_shield")
                    .and_then(|v| v.as_str())
                {
                    if let Some(shield) = EquipmentRegistry::get_armor(shield_id) {
                        ent.equipped_shield = Some(shield);
                    }
                }
                if let Some(items) = sheet
                    .custom_flags
                    .get("equipped_magic_items")
                    .and_then(|v| v.as_array())
                {
                    for it in items {
                        if let Some(id) = it.as_str() {
                            if let Some(mi) = EquipmentRegistry::get_magic_item(id) {
                                ent.equipped_magic_items.push(mi);
                            }
                        }
                    }
                }

                // Hidrata condições da ficha
                for c in &dnd.conditions {
                    if c.eq_ignore_ascii_case("Raging") {
                        ent.is_raging = true;
                    } else if let Some(conc) = c.strip_prefix("Concentrating:") {
                        ent.active_concentration =
                            Some(crate::rules::spells::spellcaster::ActiveConcentration {
                                spell_name: conc.to_string(),
                                spell_level: 1,
                            });
                    } else {
                        ent.add_condition(Condition::from_tag(c));
                    }
                }

                if let Some(p) = find_scene_participant(scene, actor_id, name) {
                    apply_scene_overlay_to_entity(&mut ent, p);
                }

                let norm_class = normalize_text_key(&class_str);
                return (ent, Some(sheet), norm_class, level);
            }
        }

        let mut ent = Self::create_default_entity(name);
        let mut fallback_class = String::new();
        if let Some(p) = find_scene_participant(scene, actor_id, name) {
            if let Some(ref role) = p.token_role {
                let r_low = normalize_text_key(role);
                if matches!(
                    r_low.as_str(),
                    "barbarian"
                        | "barbaro"
                        | "bard"
                        | "bardo"
                        | "cleric"
                        | "clerigo"
                        | "druid"
                        | "druida"
                        | "fighter"
                        | "guerreiro"
                        | "monk"
                        | "monge"
                        | "paladin"
                        | "paladino"
                        | "ranger"
                        | "patrulheiro"
                        | "rogue"
                        | "ladino"
                        | "sorcerer"
                        | "feiticeiro"
                        | "warlock"
                        | "bruxo"
                        | "wizard"
                        | "mago"
                ) {
                    fallback_class = r_low;
                    ent.classes = vec![parse_class_variant(&fallback_class)];
                }
            }
            apply_scene_overlay_to_entity(&mut ent, p);
        }
        let lvl = ent.level;
        (ent, None, fallback_class, lvl)
    }

    pub fn sync_entity_to_sheet(ent: &Entity, sheet: &mut WorldEntitySheet) {
        if ent.primal_champion_applied {
            sheet
                .custom_flags
                .insert("primal_champion_applied".to_string(), json!(true));
        }
        if let Some(ref mut dnd) = sheet.dnd_stats {
            dnd.current_hp = ent.current_hp.clamp(0, ent.base_max_hp.max(1));
            dnd.max_hp = ent.base_max_hp.max(1);
            dnd.temporary_hp = ent.temp_hp.max(0);

            if let Some(ref ss) = ent.spell_slots {
                for (i, slot) in ss.slots.iter().enumerate() {
                    let lvl = (i + 1) as u8;
                    if slot.max > 0 {
                        dnd.spell_slots_total.insert(lvl, slot.max);
                        dnd.spell_slots_used
                            .insert(lvl, slot.max.saturating_sub(slot.current));
                    }
                }
            }
            if let Some(pm) = ent.pact_magic {
                dnd.spell_slots_total.insert(pm.slot_level, pm.max_slots);
                dnd.spell_slots_used.insert(
                    pm.slot_level,
                    pm.max_slots.saturating_sub(pm.current_slots),
                );
            }

            dnd.class_resources
                .insert("hit_dice".to_string(), ent.hit_dice_remaining as i32);
            for (k, (cur, _max)) in &ent.class_resources {
                dnd.class_resources.insert(k.clone(), *cur as i32);
            }

            // Preserva homebrews persistentes e sincroniza condições de estado
            dnd.conditions
                .retain(|c| is_persistent_homebrew_tag(c) && !c.starts_with("BonusAC:"));
            if ent.is_raging {
                dnd.conditions.push("Raging".to_string());
            }
            if let Some(ref conc) = ent.active_concentration {
                dnd.conditions
                    .push(format!("Concentrating:{}", conc.spell_name));
            }
            if ent.temp_hp > 0 {
                dnd.conditions.push(format!("TempHP:{}", ent.temp_hp));
            }
            if let Some(ref ws) = ent.wild_shape {
                dnd.conditions.push(format!("WildShape:{}", ws.beast_name));
            }
            for c in &ent.active_conditions {
                let tag = match c {
                    Condition::Custom(s) => s.clone(),
                    other => format!("{:?}", other),
                };
                if !dnd.conditions.iter().any(|x| x.eq_ignore_ascii_case(&tag)) {
                    dnd.conditions.push(tag);
                }
            }
        }
    }

    pub fn paladin_aura_bonus(
        scene: Option<&LivingScene>,
        target_pos: Option<(f64, f64)>,
        target_is_hostile: bool,
        store: Option<&EntityStore>,
    ) -> i32 {
        let (Some(sc), Some((tx, ty))) = (scene, target_pos) else {
            return 0;
        };
        let mut best_bonus = 0;
        for ally in &sc.participants {
            if ally.is_hostile != target_is_hostile
                || ally.is_dead
                || ally.current_hp <= 0
                || ally.has_condition("Paralyzed")
                || ally.has_condition("Stunned")
                || ally.has_condition("Unconscious")
                || ally.has_condition("Incapacitated")
                || ally.has_condition("Petrified")
            {
                continue;
            }
            let Some((ax, ay)) = ally.position else {
                continue;
            };
            let dist = ((ax - tx).powi(2) + (ay - ty).powi(2)).sqrt();
            if dist > 30.0 {
                continue;
            }
            let (ent, _, class_low, lvl) =
                Self::hydrate_entity(&ally.name, Some(&ally.id), store, Some(sc));
            let is_paladin = class_low == "paladin"
                || class_low == "paladino"
                || ally
                    .token_role
                    .as_deref()
                    .map(|r| normalize_text_key(r) == "paladin" || normalize_text_key(r) == "paladino")
                    .unwrap_or(false);
            if is_paladin && lvl >= 6 {
                let aura_radius = if lvl >= 18 { 30.5 } else { 10.5 };
                if dist <= aura_radius {
                    let cha_mod = (ent.attributes.charisma.modifier() as i32).max(1);
                    best_bonus = best_bonus.max(cha_mod);
                }
            }
        }
        best_bonus
    }

    pub fn create_entity_from_store(
        name: &str,
        actor_id: Option<&str>,
        store: Option<&EntityStore>,
    ) -> Entity {
        Self::hydrate_entity(name, actor_id, store, None).0
    }

    /// Resolve uma intenção mecânica estruturada (gerada pela IA ou recebida via #regras)
    pub fn resolve(payload: &Value, state: &mut CampaignState) -> Value {
        Self::resolve_with_scene(payload, state, None, None)
    }

    /// Resolve uma intenção mecânica operando diretamente sobre a `LivingScene` e o `EntityStore`
    pub fn resolve_with_scene(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let action = payload["action"].as_str().unwrap_or("unknown");

        match action {
            "skill_check" => Self::resolve_skill_check(payload, state, scene.as_deref(), entity_store),
            "ability_check" => {
                Self::resolve_ability_check(payload, state, scene.as_deref(), entity_store)
            }
            "saving_throw" => {
                Self::resolve_saving_throw(payload, state, scene.as_deref(), entity_store)
            }
            "attack" => Self::resolve_attack_with_scene(payload, state, scene, entity_store),
            "cast_spell" | "heal" => Self::resolve_spell_cast(payload, state, scene, entity_store),
            "second_wind" => Self::resolve_second_wind(payload, state, scene, entity_store),
            "lay_on_hands" => Self::resolve_lay_on_hands(payload, state, scene, entity_store),
            "rage" => Self::resolve_rage(payload, state, scene, entity_store),
            "wild_shape" => Self::resolve_wild_shape(payload, state, scene, entity_store),
            "potion" => Self::resolve_healing_potion(payload, state, scene, entity_store),
            "grapple" | "shove" => {
                Self::resolve_maneuver(action, payload, state, scene, entity_store)
            }
            "stabilize" => Self::resolve_stabilize(payload, state, scene, entity_store),
            "aoe_spell" => Self::resolve_aoe_spell(payload, state, scene, entity_store),
            "short_rest" | "long_rest" => Self::resolve_rest(action, state, scene, entity_store),
            _ => json!({
                "status": "error",
                "message": format!("Ação mecânica '{}' não reconhecida", action)
            }),
        }
    }

    fn resolve_second_wind(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let actor_name = payload["actor"].as_str().unwrap_or("Guerreiro");
        let actor_id = payload["actor_id"].as_str();
        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());

        let (mut ent, mut sheet_opt, class_low, level) =
            Self::hydrate_entity(actor_name, actor_id, effective_store, scene.as_deref());

        let is_fighter = class_low == "fighter"
            || class_low == "guerreiro"
            || ent.class_level("Fighter") > 0
            || ent.class_resources.contains_key("second_wind");
        if !is_fighter {
            return json!({
                "status": "error",
                "code": "CLASS_FEATURE_UNAVAILABLE",
                "action": "second_wind",
                "is_success": false,
                "message": "Retomar o Fôlego (Second Wind) requer a classe Guerreiro."
            });
        }
        if ent.current_hp <= 0 || ent.is_incapacitated() {
            return json!({
                "status": "error",
                "code": "CANNOT_ACT",
                "action": "second_wind",
                "is_success": false,
                "message": "Personagem incapacitado não pode usar Retomar o Fôlego."
            });
        }
        if ent.has_prevent_healing() {
            return json!({
                "status": "error",
                "code": "PREVENT_HEALING",
                "action": "second_wind",
                "is_success": false,
                "message": "Efeito ativo impede recuperação de PV."
            });
        }
        if let Err(msg) = ent.use_class_resource("second_wind") {
            return json!({
                "status": "error",
                "code": "NO_CLASS_RESOURCE",
                "action": "second_wind",
                "is_success": false,
                "message": msg
            });
        }

        let die = crate::dice::roll_die(10);
        let heal_amount = (die + level as i32).max(1);
        let mut new_hp = (ent.current_hp + heal_amount).min(ent.base_max_hp.max(1));
        let mut max_hp = ent.base_max_hp.max(1);

        if let Some(sc) = scene {
            if let Some(p) = sc.participants.iter_mut().find(|p| {
                actor_id.map(|id| p.id == id).unwrap_or(false)
                    || p.name.eq_ignore_ascii_case(actor_name)
            }) {
                if p.is_dead {
                    return json!({
                        "status": "error",
                        "code": "TARGET_DEAD",
                        "action": "second_wind",
                        "is_success": false,
                        "message": "Personagem morto não pode usar Retomar o Fôlego."
                    });
                }
                max_hp = p.max_hp.max(1);
                p.current_hp = (p.current_hp + heal_amount).min(max_hp);
                if p.current_hp > 0 {
                    p.is_dead = false;
                    p.remove_condition("Unconscious");
                    p.clear_death_saves();
                }
                new_hp = p.current_hp;
            }
        }
        ent.current_hp = new_hp;

        if let (Some(st), Some(mut sheet)) = (effective_store, sheet_opt.take()) {
            Self::sync_entity_to_sheet(&ent, &mut sheet);
            let _ = st.save_player_entity(&sheet);
        }

        json!({
            "status": "success",
            "action": "second_wind",
            "spell": "Retomar o Fôlego",
            "actor": actor_name,
            "target": actor_name,
            "heal_amount": heal_amount,
            "total": heal_amount,
            "fighter_level": level,
            "target_hp_remaining": new_hp,
            "target_max_hp": max_hp,
            "is_success": true
        })
    }

    fn resolve_lay_on_hands(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let actor_name = payload["actor"].as_str().unwrap_or("Paladino");
        let actor_id = payload["actor_id"].as_str();
        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());

        let (mut caster_ent, mut caster_sheet_opt, class_low, level) =
            Self::hydrate_entity(actor_name, actor_id, effective_store, scene.as_deref());

        let is_paladin = class_low == "paladin"
            || class_low == "paladino"
            || caster_ent.class_level("Paladin") > 0
            || caster_ent.class_resources.contains_key("lay_on_hands");
        if !is_paladin {
            return json!({
                "status": "error",
                "code": "CLASS_FEATURE_UNAVAILABLE",
                "action": "lay_on_hands",
                "is_success": false,
                "message": "Imposição das Mãos requer a classe Paladino."
            });
        }
        if caster_ent.current_hp <= 0 || caster_ent.is_incapacitated() {
            return json!({
                "status": "error",
                "code": "CANNOT_ACT",
                "action": "lay_on_hands",
                "is_success": false,
                "message": "Paladino incapacitado não pode usar Imposição das Mãos."
            });
        }

        let pool_cur = caster_ent
            .class_resources
            .get("lay_on_hands")
            .map(|(c, _)| *c as i32)
            .unwrap_or(5 * level as i32);
        if pool_cur <= 0 {
            return json!({
                "status": "error",
                "code": "NO_CLASS_RESOURCE",
                "action": "lay_on_hands",
                "is_success": false,
                "message": "Reserva de Imposição das Mãos esgotada (0 PV restantes). Descanse para recuperar."
            });
        }

        let target_id_req = payload["target_id"].as_str();
        let target_name_req = payload["target"].as_str().unwrap_or("");
        let mut resolved_target_id = target_id_req.map(str::to_string);
        let mut resolved_target_name = if target_name_req.trim().is_empty() {
            actor_name.to_string()
        } else {
            target_name_req.to_string()
        };

        let mut heal_amount = payload["amount"]
            .as_i64()
            .map(|v| v as i32)
            .unwrap_or(0);
        let mut new_hp = 0;
        let mut max_hp = 1;

        if let Some(sc) = scene {
            let tgt_idx = if let Some(tid) = target_id_req {
                sc.participants.iter().position(|p| p.id == tid)
            } else if !target_name_req.trim().is_empty() {
                let low = target_name_req.trim().to_lowercase();
                sc.participants
                    .iter()
                    .position(|p| p.name.eq_ignore_ascii_case(target_name_req))
                    .or_else(|| {
                        sc.participants
                            .iter()
                            .position(|p| p.is_player && p.name.to_lowercase().contains(&low))
                    })
            } else {
                sc.participants.iter().position(|p| {
                    actor_id.map(|id| p.id == id).unwrap_or(false)
                        || p.name.eq_ignore_ascii_case(actor_name)
                })
            };

            if let Some(idx) = tgt_idx {
                if sc.participants[idx].is_dead {
                    return json!({
                        "status": "error",
                        "code": "TARGET_DEAD",
                        "action": "lay_on_hands",
                        "is_success": false,
                        "message": "Imposição das Mãos não pode curar um personagem morto."
                    });
                }
                let tgt_max = sc.participants[idx].max_hp.max(1);
                let tgt_cur = sc.participants[idx].current_hp;
                let missing = (tgt_max - tgt_cur).max(1);
                let amt = if heal_amount > 0 {
                    heal_amount.min(pool_cur)
                } else {
                    missing.min(pool_cur)
                };
                heal_amount = amt.max(1);
                sc.participants[idx].current_hp = (tgt_cur + heal_amount).min(tgt_max);
                if sc.participants[idx].current_hp > 0 {
                    sc.participants[idx].is_dead = false;
                    sc.participants[idx].remove_condition("Unconscious");
                    sc.participants[idx].clear_death_saves();
                }
                new_hp = sc.participants[idx].current_hp;
                max_hp = tgt_max;
                resolved_target_id = Some(sc.participants[idx].id.clone());
                resolved_target_name = sc.participants[idx].name.clone();
            } else {
                heal_amount = if heal_amount > 0 {
                    heal_amount.min(pool_cur)
                } else {
                    pool_cur.min(10)
                };
            }
        } else {
            let (tgt_ent, _, _, _) = Self::hydrate_entity(
                &resolved_target_name,
                resolved_target_id.as_deref(),
                effective_store,
                None,
            );
            max_hp = tgt_ent.base_max_hp.max(1);
            let missing = (max_hp - tgt_ent.current_hp).max(1);
            heal_amount = if heal_amount > 0 {
                heal_amount.min(pool_cur)
            } else {
                missing.min(pool_cur)
            };
            new_hp = (tgt_ent.current_hp + heal_amount).min(max_hp);
        }

        let new_pool = (pool_cur - heal_amount).max(0) as u8;
        let pool_max = caster_ent
            .class_resources
            .get("lay_on_hands")
            .map(|(_, m)| *m)
            .unwrap_or((5 * level as i32).min(255) as u8);
        caster_ent
            .class_resources
            .insert("lay_on_hands".to_string(), (new_pool, pool_max));

        if let (Some(st), Some(mut sheet)) = (effective_store, caster_sheet_opt.take()) {
            let same_target = resolved_target_id.as_deref() == Some(sheet.id.as_str())
                || sheet.name.eq_ignore_ascii_case(&resolved_target_name);
            if same_target {
                caster_ent.current_hp = new_hp;
            }
            Self::sync_entity_to_sheet(&caster_ent, &mut sheet);
            let _ = st.save_player_entity(&sheet);

            if !same_target {
                if let Some(mut tgt_sheet) =
                    find_player_sheet(Some(st), resolved_target_id.as_deref(), &resolved_target_name)
                {
                    if let Some(ref mut dnd) = tgt_sheet.dnd_stats {
                        dnd.current_hp = new_hp.clamp(0, dnd.max_hp.max(1));
                        dnd.conditions.retain(|c| {
                            !c.eq_ignore_ascii_case("Unconscious")
                                && !c.eq_ignore_ascii_case("Stabilized")
                                && !c.starts_with("DeathSuccess:")
                                && !c.starts_with("DeathFailure:")
                        });
                    }
                    let _ = st.save_player_entity(&tgt_sheet);
                }
            }
        }

        json!({
            "status": "success",
            "action": "lay_on_hands",
            "spell": "Imposição das Mãos",
            "actor": actor_name,
            "target": resolved_target_name,
            "target_id": resolved_target_id,
            "heal_amount": heal_amount,
            "total": heal_amount,
            "pool_remaining": new_pool,
            "target_hp_remaining": new_hp,
            "target_max_hp": max_hp,
            "is_success": true
        })
    }

    fn resolve_rage(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let actor_name = payload["actor"].as_str().unwrap_or("Bárbaro");
        let actor_id = payload["actor_id"].as_str();
        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());

        let (mut ent, mut sheet_opt, class_low, level) =
            Self::hydrate_entity(actor_name, actor_id, effective_store, scene.as_deref());

        let is_barb = class_low == "barbarian"
            || class_low == "barbaro"
            || ent.class_level("Barbarian") > 0;
        if !is_barb {
            return json!({
                "status": "error",
                "code": "RAGE_REQUIRES_BARBARIAN",
                "action": "rage",
                "is_success": false,
                "message": "Apenas Bárbaros podem entrar em Fúria (Rage)."
            });
        }
        if ent.current_hp <= 0 || ent.is_incapacitated() {
            return json!({
                "status": "error",
                "code": "CANNOT_ACT",
                "action": "rage",
                "is_success": false,
                "message": "Personagem incapacitado não pode entrar em Fúria."
            });
        }
        if ent.is_wearing_heavy_armor() {
            return json!({
                "status": "error",
                "code": "RAGE_BLOCKED_BY_HEAVY_ARMOR",
                "action": "rage",
                "is_success": false,
                "message": "Não é possível entrar em Fúria vestindo armadura pesada."
            });
        }
        if ent.is_raging {
            return json!({
                "status": "success",
                "action": "rage",
                "actor": actor_name,
                "rage_bonus": srd_rage_bonus(level),
                "is_success": true,
                "message": "Já está em Fúria."
            });
        }

        if let Err(msg) = ent.enter_rage() {
            return json!({
                "status": "error",
                "code": "NO_RAGE_USES",
                "action": "rage",
                "is_success": false,
                "message": msg
            });
        }

        if let Some(sc) = scene {
            if let Some(p) = sc.participants.iter_mut().find(|p| {
                actor_id.map(|id| p.id == id).unwrap_or(false)
                    || p.name.eq_ignore_ascii_case(actor_name)
            }) {
                p.add_condition("Raging");
                p.clear_concentration();
            }
        }
        if let (Some(st), Some(mut sheet)) = (effective_store, sheet_opt.take()) {
            Self::sync_entity_to_sheet(&ent, &mut sheet);
            let _ = st.save_player_entity(&sheet);
        }

        let bonus = srd_rage_bonus(level);
        json!({
            "status": "success",
            "action": "rage",
            "actor": actor_name,
            "rage_bonus": bonus,
            "level": level,
            "is_success": true
        })
    }

    fn resolve_wild_shape(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let actor_name = payload["actor"].as_str().unwrap_or("Druida");
        let actor_id = payload["actor_id"].as_str();
        let form_hint = normalize_text_key(
            payload["form"]
                .as_str()
                .or_else(|| payload["action_id"].as_str())
                .unwrap_or("wolf"),
        );
        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());

        let (mut ent, mut sheet_opt, class_low, level) =
            Self::hydrate_entity(actor_name, actor_id, effective_store, scene.as_deref());

        let is_druid = class_low == "druid"
            || class_low == "druida"
            || ent.class_level("Druid") > 0;
        if !is_druid || level < 2 {
            return json!({
                "status": "error",
                "code": "CLASS_FEATURE_UNAVAILABLE",
                "action": "wild_shape",
                "is_success": false,
                "message": "Forma Selvagem (Wild Shape) requer Druida nível 2+."
            });
        }
        if ent.current_hp <= 0 || ent.is_incapacitated() {
            return json!({
                "status": "error",
                "code": "CANNOT_ACT",
                "action": "wild_shape",
                "is_success": false,
                "message": "Druida incapacitado não pode assumir Forma Selvagem."
            });
        }

        let is_moon_druid = sheet_opt
            .as_ref()
            .and_then(|s| {
                s.custom_flags
                    .get("subclass")
                    .or_else(|| s.custom_flags.get("circle"))
                    .and_then(|v| v.as_str())
            })
            .map(|sub| {
                let low = normalize_text_key(sub);
                low.contains("moon") || low.contains("lua")
            })
            .unwrap_or(false);

        let limits = srd_wild_shape_limits(level, is_moon_druid);
        let mut form = if form_hint.contains("brown")
            || form_hint.contains("pardo")
            || form_hint.contains("urso")
            || form_hint.contains("bear")
        {
            WildShapeForm {
                beast_name: "BrownBear".to_string(),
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
            }
        } else if form_hint.contains("dire") || form_hint.contains("atroz") {
            WildShapeForm {
                beast_name: "DireWolf".to_string(),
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
            }
        } else if form_hint.contains("spider") || form_hint.contains("aranha") {
            WildShapeForm {
                beast_name: "GiantSpider".to_string(),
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
            }
        } else {
            WildShapeForm {
                beast_name: "Wolf".to_string(),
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
            }
        };

        // Se pediu uma forma acima do limite de CR do círculo atual, ajusta para Wolf (CR 1/4) se não for Círculo da Lua
        if form.cr > limits.max_cr && !is_moon_druid && level < 8 {
            form = WildShapeForm {
                beast_name: "Wolf".to_string(),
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
            };
        }

        if let Err(msg) = ent.enter_wild_shape_with_circle(form.clone(), is_moon_druid) {
            return json!({
                "status": "error",
                "code": "NO_CLASS_RESOURCE",
                "action": "wild_shape",
                "is_success": false,
                "message": msg
            });
        }

        if let Some(sc) = scene {
            if let Some(p) = sc.participants.iter_mut().find(|p| {
                actor_id.map(|id| p.id == id).unwrap_or(false)
                    || p.name.eq_ignore_ascii_case(actor_name)
            }) {
                p.set_wild_shape(&form);
            }
        }
        if let (Some(st), Some(mut sheet)) = (effective_store, sheet_opt.take()) {
            Self::sync_entity_to_sheet(&ent, &mut sheet);
            let _ = st.save_player_entity(&sheet);
        }

        let uses_rem = ent
            .class_resources
            .get("wild_shape")
            .map(|(c, _)| *c)
            .unwrap_or(0);
        json!({
            "status": "success",
            "action": "wild_shape",
            "actor": actor_name,
            "beast_name": form.beast_name,
            "beast_hp": form.max_hp,
            "beast_ac": form.armor_class,
            "uses_remaining": uses_rem,
            "is_success": true
        })
    }

    fn resolve_healing_potion(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let actor_name = payload["actor"].as_str().unwrap_or("Aventureiro");
        let actor_id = payload["actor_id"].as_str();
        let target_id_req = payload["target_id"].as_str();
        let target_name = payload["target"].as_str().unwrap_or(actor_name);
        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());

        let (tgt_ent, _, _, _) = Self::hydrate_entity(
            target_name,
            target_id_req.or(if payload["target"].is_null() { actor_id } else { None }),
            effective_store,
            scene.as_deref(),
        );
        if tgt_ent.has_prevent_healing() {
            return json!({
                "status": "error",
                "code": "PREVENT_HEALING",
                "action": "potion",
                "is_success": false,
                "message": "Alvo sob efeito que impede cura."
            });
        }

        let d1 = crate::dice::roll_die(4);
        let d2 = crate::dice::roll_die(4);
        let heal_amount = d1 + d2 + 2;

        let mut new_hp = 0;
        let mut max_hp = tgt_ent.base_max_hp.max(1);
        let mut synced_id = target_id_req.or(actor_id).map(str::to_string);
        let mut synced_name = target_name.to_string();

        if let Some(sc) = scene {
            let found = if let Some(tid) = target_id_req {
                sc.participants.iter_mut().find(|p| p.id == tid)
            } else if payload["target"].as_str().is_some() {
                sc.participants
                    .iter_mut()
                    .find(|p| p.name.eq_ignore_ascii_case(target_name))
            } else {
                sc.participants.iter_mut().find(|p| {
                    actor_id.map(|id| p.id == id).unwrap_or(false)
                        || p.name.eq_ignore_ascii_case(target_name)
                })
            };

            if let Some(p) = found {
                if p.is_dead {
                    return json!({
                        "status": "error",
                        "code": "TARGET_DEAD",
                        "action": "potion",
                        "is_success": false,
                        "message": "Alvo já está morto e não pode ser curado por poção."
                    });
                }
                max_hp = p.max_hp.max(1);
                p.current_hp = (p.current_hp + heal_amount).min(max_hp);
                if p.current_hp > 0 {
                    p.is_dead = false;
                    p.remove_condition("Unconscious");
                    p.remove_condition("Stabilized");
                    p.clear_death_saves();
                }
                new_hp = p.current_hp;
                synced_id = Some(p.id.clone());
                synced_name = p.name.clone();
            }
        } else {
            new_hp = (tgt_ent.current_hp + heal_amount).min(max_hp);
        }

        if let Some(st) = effective_store {
            if let Some(mut sheet) = find_player_sheet(Some(st), synced_id.as_deref(), &synced_name) {
                if let Some(ref mut dnd) = sheet.dnd_stats {
                    dnd.current_hp = new_hp.clamp(0, dnd.max_hp.max(1));
                    dnd.conditions.retain(|c| {
                        !c.eq_ignore_ascii_case("Unconscious")
                            && !c.eq_ignore_ascii_case("Stabilized")
                            && !c.starts_with("DeathSuccess:")
                            && !c.starts_with("DeathFailure:")
                    });
                }
                let _ = st.save_player_entity(&sheet);
            }
        }

        json!({
            "status": "success",
            "action": "potion",
            "spell": "Poção de Cura (2d4+2)",
            "actor": actor_name,
            "target": synced_name,
            "heal_amount": heal_amount,
            "total": heal_amount,
            "target_hp_remaining": new_hp,
            "target_max_hp": max_hp,
            "is_success": true
        })
    }

    fn resolve_maneuver(
        maneuver: &str,
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let actor_name = payload["actor"].as_str().unwrap_or("Atacante");
        let actor_id = payload["actor_id"].as_str();
        let requested_target = payload["target"].as_str().unwrap_or("");
        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());
        let (entity, _, _, _) =
            Self::hydrate_entity(actor_name, actor_id, effective_store, scene.as_deref());
        let str_mod = entity.effective_ability_score(Ability::Strength).modifier() as i32;
        let atk_prof = if entity.background.skill_proficiencies.contains(&Skill::Athletics) {
            if entity.expertise_skills.contains(&Skill::Athletics) {
                entity.proficiency_bonus() * 2
            } else {
                entity.proficiency_bonus()
            }
        } else {
            entity.proficiency_bonus()
        };
        let atk_roll = crate::dice::roll_die(20);
        let atk_total = atk_roll + str_mod + atk_prof;

        let mut def_mod = 1;
        let mut target_name = requested_target.to_string();
        let mut target_idx_opt: Option<usize> = None;
        if let Some(ref sc) = scene {
            let req_low = requested_target.to_lowercase();
            target_idx_opt = sc
                .participants
                .iter()
                .position(|p| {
                    !p.is_player
                        && p.is_hostile
                        && !p.is_dead
                        && p.current_hp > 0
                        && (!req_low.is_empty() && p.name.to_lowercase().contains(&req_low))
                })
                .or_else(|| {
                    sc.participants
                        .iter()
                        .position(|p| !p.is_player && p.is_hostile && !p.is_dead && p.current_hp > 0)
                });
            if let Some(idx) = target_idx_opt {
                target_name = sc.participants[idx].name.clone();
                if let Some(ws) = sc.participants[idx].get_wild_shape() {
                    let s_m = (ws.str_score as i32 - 10).div_euclid(2);
                    let d_m = (ws.dex_score as i32 - 10).div_euclid(2);
                    def_mod = s_m.max(d_m);
                } else if sc.participants[idx].is_player {
                    let (t_ent, _, _, _) = Self::hydrate_entity(
                        &sc.participants[idx].name,
                        Some(&sc.participants[idx].id),
                        effective_store,
                        Some(sc),
                    );
                    let s_m = t_ent.effective_ability_score(Ability::Strength).modifier() as i32;
                    let d_m = t_ent.effective_ability_score(Ability::Dexterity).modifier() as i32;
                    def_mod = s_m.max(d_m);
                }
            }
        }

        let def_roll = crate::dice::roll_die(20);
        let def_total = def_roll + def_mod;
        let is_success = atk_total >= def_total;

        if let (Some(sc), Some(idx)) = (scene, target_idx_opt) {
            if is_success {
                if maneuver == "grapple" {
                    sc.participants[idx].add_condition("Grappled");
                    sc.participants[idx].actions_budget.movement_remaining_ft = 0;
                } else {
                    sc.participants[idx].add_condition("Prone");
                }
            }
        }

        let applied_cond = if is_success {
            if maneuver == "grapple" { "Grappled" } else { "Prone" }
        } else {
            "None"
        };

        json!({
            "status": "success",
            "action": maneuver,
            "actor": actor_name,
            "target": target_name,
            "d20_roll": atk_roll,
            "total": atk_total,
            "defender_total": def_total,
            "dc": def_total,
            "is_success": is_success,
            "applied_condition": applied_cond
        })
    }

    fn resolve_stabilize(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let actor_name = payload["actor"].as_str().unwrap_or("Curandeiro");
        let actor_id = payload["actor_id"].as_str();
        let is_spare = payload["action_id"]
            .as_str()
            .map(|s| s.to_lowercase().contains("spare"))
            .unwrap_or(false)
            || payload["target"]
                .as_str()
                .map(|s| s.to_lowercase().contains("estabilizar") || s.to_lowercase().contains("spare"))
                .unwrap_or(false);

        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());
        let (entity, _, _, _) =
            Self::hydrate_entity(actor_name, actor_id, effective_store, scene.as_deref());
        let wis_mod = entity.attributes.get_modifier(Ability::Wisdom) as i32;
        let roll = if is_spare { 20 } else { crate::dice::roll_die(20) };
        let total = if is_spare { 20 } else { roll + wis_mod + entity.proficiency_bonus() };
        let is_success = is_spare || total >= 10;

        let mut target_name = "Aliado".to_string();
        if let Some(sc) = scene {
            if let Some(dying) = sc
                .participants
                .iter_mut()
                .find(|p| p.is_player && !p.is_dead && p.current_hp <= 0)
            {
                target_name = dying.name.clone();
                if is_success {
                    dying.add_condition("Stabilized");
                    dying.is_dead = false;
                }
            }
        }

        json!({
            "status": "success",
            "action": "stabilize",
            "actor": actor_name,
            "target": target_name,
            "d20_roll": roll,
            "total": total,
            "dc": 10,
            "is_success": is_success
        })
    }

    fn resolve_aoe_spell(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let caster_name = payload["actor"].as_str().unwrap_or("Conjurador");
        let caster_id = payload["actor_id"].as_str();
        let spell_hint = payload["spell"]
            .as_str()
            .or_else(|| payload["action_id"].as_str())
            .unwrap_or("fireball")
            .to_string();
        let norm_hint = normalize_text_key(&spell_hint);

        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());

        let (caster, _, caster_class, _) =
            Self::hydrate_entity(caster_name, caster_id, effective_store, scene.as_deref());
        if caster.current_hp <= 0
            || caster.is_incapacitated()
            || !caster.can_cast_spells_in_current_form()
        {
            return json!({
                "status": "error",
                "code": "CANNOT_CAST_SPELL",
                "action": "aoe_spell",
                "is_success": false,
                "message": "Conjurador impedido de conjurar magias no estado atual (Fúria, Forma Selvagem ou Incapacitado)."
            });
        }

        let spell_opt = get_spell_with_aliases(&spell_hint);
        let (
            spell_display,
            base_slot_lvl,
            base_dice_count,
            die_sides,
            radius_ft,
            save_ability,
            dmg_type,
            exclude_caster,
            spreads_around_corners,
        ) = if let Some(ref sp) = spell_opt {
            let (d_cnt, d_sides, s_ab, d_type) = match &sp.effect {
                SpellEffect::SaveThrow {
                    save_ability,
                    damage_dice,
                    damage_type,
                    ..
                } => {
                    let parsed = damage_dice
                        .as_deref()
                        .and_then(|s| s.split('d').collect::<Vec<_>>().try_into().ok())
                        .and_then(|[q, s]: [&str; 2]| {
                            let qv = q.trim().parse::<i32>().ok()?;
                            let sv = s.split('+').next()?.trim().parse::<i32>().ok()?;
                            Some((qv, sv))
                        })
                        .unwrap_or((8, 6));
                    (
                        parsed.0,
                        parsed.1,
                        *save_ability,
                        damage_type.unwrap_or(DamageType::Fire),
                    )
                }
                _ => (8, 6, Ability::Dexterity, DamageType::Fire),
            };
            let is_cone_or_self = norm_hint.contains("burning")
                || norm_hint.contains("maos flamejantes")
                || norm_hint.contains("thunderwave")
                || norm_hint.contains("onda trovejante")
                || norm_hint.contains("cone")
                || norm_hint.contains("spirit_guardians")
                || norm_hint.contains("espiritos guardioes");
            let r_ft = if norm_hint.contains("shatter") || norm_hint.contains("despedacar") {
                10.0
            } else if norm_hint.contains("burning")
                || norm_hint.contains("maos flamejantes")
                || norm_hint.contains("thunderwave")
                || norm_hint.contains("onda trovejante")
                || norm_hint.contains("spirit_guardians")
                || norm_hint.contains("espiritos guardioes")
            {
                15.0
            } else if norm_hint.contains("cone") {
                30.0
            } else {
                20.0
            };
            let is_fb = sp.name.eq_ignore_ascii_case("Fireball");
            (
                sp.name.clone(),
                sp.level.max(1),
                d_cnt,
                d_sides,
                r_ft,
                s_ab,
                d_type,
                is_cone_or_self,
                is_fb,
            )
        } else {
            let is_bh = norm_hint.contains("burning") || norm_hint.contains("maos flamejantes");
            (
                if is_bh {
                    "Mãos Flamejantes".to_string()
                } else {
                    "Bola de Fogo".to_string()
                },
                if is_bh { 1 } else { 3 },
                if is_bh { 3 } else { 8 },
                6,
                if is_bh { 15.0 } else { 20.0 },
                Ability::Dexterity,
                DamageType::Fire,
                is_bh,
                !is_bh,
            )
        };

        let slot_lvl = payload["slot_level"]
            .as_u64()
            .map(|v| (v as u8).max(base_slot_lvl).min(9))
            .unwrap_or(base_slot_lvl);

        if let Err(msg) =
            Self::consume_sheet_spell_slot(effective_store, caster_id, caster_name, slot_lvl)
        {
            return json!({
                "status": "error",
                "code": "NO_SPELL_SLOT",
                "action": "aoe_spell",
                "is_success": false,
                "message": msg
            });
        }

        let extra_levels = slot_lvl.saturating_sub(base_slot_lvl) as i32;
        let dice_count = base_dice_count + extra_levels;

        let cast_ab = spellcasting_ability_for_class(&caster_class, &caster);
        let cast_mod = caster.effective_ability_score(cast_ab).modifier() as i32;
        let dc = 8 + caster.proficiency_bonus() + cast_mod;

        let mut raw_dmg = 0;
        for _ in 0..dice_count {
            raw_dmg += crate::dice::roll_die(die_sides);
        }

        let mut hit_reports: Vec<Value> = Vec::new();
        let mut updated_players: Vec<(String, String, i32, bool, bool)> = Vec::new();
        let mut updated_npcs: Vec<(String, i32)> = Vec::new();

        if let Some(sc) = scene {
            // Determina centro: payload["center"] -> alvo explícito -> primeiro hostil vivo -> (35, 20)
            let explicit_center = payload["center"].as_array().and_then(|arr| {
                if arr.len() >= 2 {
                    Some((arr[0].as_f64()?, arr[1].as_f64()?))
                } else {
                    None
                }
            }).or_else(|| {
                let cx = payload["center"]["x"].as_f64()?;
                let cy = payload["center"]["y"].as_f64()?;
                Some((cx, cy))
            });

            let center = explicit_center
                .or_else(|| {
                    let tid = payload["target_id"].as_str();
                    let tname = payload["target"].as_str().unwrap_or("").trim().to_lowercase();
                    if tid.is_some() || (!tname.is_empty() && tname != "inimigo" && tname != "alvo") {
                        sc.participants
                            .iter()
                            .find(|p| {
                                !p.is_dead
                                    && p.current_hp > 0
                                    && (tid.map(|id| p.id == id).unwrap_or(false)
                                        || (!tname.is_empty()
                                            && (p.name.to_lowercase() == tname
                                                || p.name.to_lowercase().contains(&tname)
                                                || tname.contains(&p.name.to_lowercase()))))
                            })
                            .and_then(|p| p.position)
                    } else {
                        None
                    }
                })
                .or_else(|| {
                    sc.participants
                        .iter()
                        .find(|p| !p.is_player && p.is_hostile && !p.is_dead && p.current_hp > 0)
                        .and_then(|p| p.position)
                })
                .unwrap_or((35.0, 20.0));

            let buildings = sc
                .map_blueprint
                .as_ref()
                .map(|bp| bp.buildings.as_slice())
                .unwrap_or(&[]);
            let cover_obstacles = scene_to_cover_obstacles(&sc.obstacles, buildings);

            // Pré-calcula auras de Paladinos antes de mutar participantes
            let aura_bonuses: Vec<i32> = sc
                .participants
                .iter()
                .map(|p| {
                    Self::paladin_aura_bonus(Some(sc), p.position, p.is_hostile, effective_store)
                })
                .collect();

            for (idx, p) in sc.participants.iter_mut().enumerate() {
                if p.is_dead || p.current_hp <= 0 {
                    continue;
                }
                if exclude_caster
                    && (caster_id.map(|id| p.id == id).unwrap_or(false)
                        || p.name.eq_ignore_ascii_case(caster_name))
                {
                    continue;
                }
                let (px, py) = p.position.unwrap_or(center);
                let dist = ((px - center.0).powi(2) + (py - center.1).powi(2)).sqrt();
                // Raio simétrico para todos os participantes (sem viés de +10 ft contra inimigos)
                if dist > radius_ft + 0.01 {
                    continue;
                }

                let cover = evaluate_cover_from_obstacles(center, (px, py), &cover_obstacles);
                let has_los = has_line_of_sight_obstacles(center, (px, py), &cover_obstacles);
                if (cover.blocks_direct_target() || !has_los) && !spreads_around_corners {
                    continue;
                }

                let (mut tgt_ent, _, tgt_class, tgt_lvl) = if p.is_player {
                    Self::hydrate_entity(&p.name, Some(&p.id), effective_store, None)
                } else {
                    (Self::create_default_entity(&p.name), None, String::new(), 1)
                };
                if let Some(ws) = p.get_wild_shape() {
                    tgt_ent.wild_shape = Some(ws);
                }

                let is_auto_fail = (save_ability == Ability::Dexterity
                    || save_ability == Ability::Strength)
                    && (p.has_condition("Paralyzed")
                        || p.has_condition("Stunned")
                        || p.has_condition("Unconscious")
                        || p.has_condition("Petrified"));

                let save_roll = if is_auto_fail {
                    1
                } else if save_ability == Ability::Dexterity && p.has_condition("Restrained") {
                    crate::dice::roll_die(20).min(crate::dice::roll_die(20))
                } else {
                    crate::dice::roll_die(20)
                };

                let base_save_mod = if p.is_player {
                    let ab_m = tgt_ent.effective_ability_score(save_ability).modifier() as i32;
                    let prof = if tgt_ent.is_saving_throw_proficient(save_ability) {
                        tgt_ent.proficiency_bonus()
                    } else {
                        0
                    };
                    ab_m + prof
                } else if let Some(ws) = p.get_wild_shape() {
                    let score = match save_ability {
                        Ability::Strength => ws.str_score,
                        Ability::Dexterity => ws.dex_score,
                        Ability::Constitution => ws.con_score,
                        _ => 10,
                    };
                    (score as i32 - 10).div_euclid(2)
                } else {
                    1
                };
                let cover_bonus = if save_ability == Ability::Dexterity {
                    cover.dex_save_bonus()
                } else {
                    0
                };
                let save_mod = if is_auto_fail {
                    -99
                } else {
                    base_save_mod + cover_bonus + aura_bonuses[idx]
                };
                let saved = !is_auto_fail && (save_roll + save_mod) >= dc;

                let has_evasion = save_ability == Ability::Dexterity
                    && ((tgt_class == "rogue"
                        || tgt_class == "ladino"
                        || tgt_class == "monk"
                        || tgt_class == "monge")
                        && tgt_lvl >= 7);

                let mut dmg = if has_evasion {
                    if saved { 0 } else { raw_dmg / 2 }
                } else if saved {
                    raw_dmg / 2
                } else {
                    raw_dmg
                };

                // Resistência elemental / Petrificado
                let resistances = tgt_ent.get_damage_resistances();
                if resistances.contains(&dmg_type) || p.has_condition("Petrified") {
                    dmg /= 2;
                }

                let prev_hp = p.current_hp;
                let (temp_absorbed, ws_res) = p.apply_damage_with_wild_shape(dmg);
                let total_unabsorbed = (dmg - temp_absorbed).max(0);

                // Checa Concentração
                let mut conc_broken = false;
                if total_unabsorbed > 0 && p.get_concentration().is_some() {
                    if p.current_hp == 0 {
                        p.clear_concentration();
                        p.remove_condition("Raging");
                        conc_broken = true;
                    } else {
                        tgt_ent.active_concentration = p.get_concentration().map(|sp| {
                            crate::rules::spells::spellcaster::ActiveConcentration {
                                spell_name: sp,
                                spell_level: 1,
                            }
                        });
                        tgt_ent.current_hp = p.current_hp.max(1);
                        if let Some(res) =
                            tgt_ent.check_concentration_on_damage_with_mode(total_unabsorbed, false, false)
                        {
                            if res.is_success == Some(false) {
                                p.clear_concentration();
                                conc_broken = true;
                            }
                        }
                    }
                }

                if p.current_hp == 0 {
                    p.remove_condition("Raging");
                    if p.is_player {
                        let max_h = p.max_hp.max(1);
                        if ws_res.overflow_damage - prev_hp >= max_h {
                            p.is_dead = true;
                        } else {
                            p.is_dead = false;
                            p.add_condition("Unconscious");
                        }
                        updated_players.push((
                            p.id.clone(),
                            p.name.clone(),
                            p.current_hp,
                            conc_broken || p.get_concentration().is_none(),
                            p.is_dead,
                        ));
                    } else {
                        p.is_dead = true;
                        updated_npcs.push((p.id.clone(), 0));
                    }
                } else if p.is_player {
                    updated_players.push((
                        p.id.clone(),
                        p.name.clone(),
                        p.current_hp,
                        conc_broken,
                        p.is_dead,
                    ));
                } else {
                    updated_npcs.push((p.id.clone(), p.current_hp));
                }

                hit_reports.push(json!({
                    "target_id": p.id,
                    "target": p.name,
                    "is_hostile": p.is_hostile,
                    "save_roll": save_roll,
                    "save_mod": save_mod,
                    "saved": saved,
                    "damage": dmg,
                    "hp_remaining": p.current_hp,
                    "killed": p.is_dead,
                    "concentration_broken": conc_broken
                }));
            }
        }

        if let Some(st) = effective_store {
            for (pid, pname, hp, lost_conc, killed) in updated_players {
                if let Some(mut sheet) = find_player_sheet(Some(st), Some(&pid), &pname) {
                    if let Some(ref mut dnd) = sheet.dnd_stats {
                        dnd.current_hp = hp.clamp(0, dnd.max_hp.max(1));
                        if lost_conc || dnd.current_hp == 0 {
                            dnd.conditions.retain(|c| !c.starts_with("Concentrating:"));
                        }
                        if dnd.current_hp == 0 {
                            dnd.conditions.retain(|c| !c.eq_ignore_ascii_case("Raging"));
                            if !killed && !dnd.conditions.iter().any(|c| c.eq_ignore_ascii_case("Unconscious")) {
                                dnd.conditions.push("Unconscious".to_string());
                            }
                        }
                    }
                    if killed {
                        sheet.custom_flags.insert("is_dead".to_string(), json!(true));
                    }
                    let _ = st.save_player_entity(&sheet);
                }
            }
            for (nid, hp) in updated_npcs {
                if let Ok(Some(mut w_sheet)) = st.get_world_entity(&nid) {
                    if let Some(ref mut dnd) = w_sheet.dnd_stats {
                        dnd.current_hp = hp.max(0);
                    }
                    let _ = st.save_world_entity(&w_sheet);
                }
            }
        }

        let save_ab_pt = match save_ability {
            Ability::Strength => "FOR",
            Ability::Dexterity => "DES",
            Ability::Constitution => "CON",
            Ability::Intelligence => "INT",
            Ability::Wisdom => "SAB",
            Ability::Charisma => "CAR",
        };
        let dmg_type_str = format!("{:?}", dmg_type);

        json!({
            "status": "success",
            "action": "aoe_spell",
            "spell": spell_display,
            "slot_level": slot_lvl,
            "dc": dc,
            "save_ability": save_ab_pt,
            "damage_type": dmg_type_str,
            "raw_damage": raw_dmg,
            "targets": hit_reports,
            "is_success": true
        })
    }

    fn resolve_rest(
        rest_kind: &str,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let is_long = rest_kind == "long_rest";
        if let Some(ref sc) = scene {
            if is_long && sc.in_combat && sc.has_live_hostiles() {
                return json!({
                    "status": "interrupted",
                    "action": "long_rest",
                    "is_success": false,
                    "message": "Descanso Longo interrompido: há combate ativo na cena!"
                });
            }
        }

        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());
        let mut sheet_hp_updates: Vec<(String, String, i32)> = Vec::new();

        if let Some(st) = effective_store {
            if let Ok(players) = st.list_player_entities() {
                for raw_sheet in players {
                    let scene_dead = scene
                        .as_deref()
                        .and_then(|sc| {
                            sc.participants
                                .iter()
                                .find(|p| p.id == raw_sheet.id || p.name.eq_ignore_ascii_case(&raw_sheet.name))
                                .map(|p| p.is_dead)
                        })
                        .unwrap_or(false);
                    let flag_dead = raw_sheet
                        .custom_flags
                        .get("is_dead")
                        .and_then(|v| v.as_bool())
                        .unwrap_or(false);
                    if scene_dead || flag_dead {
                        continue;
                    }

                    let (mut ent, mut sheet_opt, _, _) = Self::hydrate_entity(
                        &raw_sheet.name,
                        Some(&raw_sheet.id),
                        Some(st),
                        scene.as_deref(),
                    );

                    if is_long {
                        ent.long_rest();
                        ent.active_conditions
                            .retain(|c| c.is_persistent_homebrew());
                    } else {
                        let hd_to_spend = if ent.current_hp < ent.get_max_hp()
                            && ent.hit_dice_remaining > 0
                        {
                            1
                        } else {
                            0
                        };
                        let _ = ent.short_rest(hd_to_spend);
                    }

                    sheet_hp_updates.push((
                        raw_sheet.id.clone(),
                        raw_sheet.name.clone(),
                        ent.current_hp,
                    ));

                    if let Some(mut sheet) = sheet_opt.take() {
                        Self::sync_entity_to_sheet(&ent, &mut sheet);
                        if is_long {
                            if let Some(ref mut dnd) = sheet.dnd_stats {
                                dnd.conditions
                                    .retain(|c| is_persistent_homebrew_tag(c));
                            }
                        }
                        let _ = st.save_player_entity(&sheet);
                    }
                }
            }
        }

        if let Some(sc) = scene {
            for p in sc.participants.iter_mut().filter(|p| p.is_player) {
                if p.is_dead {
                    continue;
                }
                let max_hp = p.max_hp.max(1);
                if is_long {
                    p.current_hp = max_hp;
                    p.is_dead = false;
                    // Preserva tags homebrew persistentes da premissa!
                    p.active_conditions.retain(|c| {
                        is_persistent_homebrew_tag(c)
                            && !c.eq_ignore_ascii_case("UncannyDodgeReady")
                            && !c.eq_ignore_ascii_case("ActionLeveledSpellCast")
                            && !c.starts_with("BonusAC:")
                            && !c.starts_with("WildShapeData:")
                    });
                    p.actions_budget.reset_turn();
                } else {
                    p.remove_condition("Raging");
                    if let Some((_, _, synced_hp)) = sheet_hp_updates
                        .iter()
                        .find(|(id, name, _)| p.id == *id || p.name.eq_ignore_ascii_case(name))
                    {
                        p.current_hp = (*synced_hp).clamp(0, max_hp);
                    } else if p.current_hp > 0 && p.current_hp < max_hp {
                        let heal = crate::dice::roll_die(8) + 2;
                        p.current_hp = (p.current_hp + heal).min(max_hp);
                    }
                    if p.current_hp > 0 {
                        p.is_dead = false;
                        p.remove_condition("Unconscious");
                        p.remove_condition("Stabilized");
                        p.clear_death_saves();
                    }
                }
            }
        }

        json!({
            "status": "success",
            "action": rest_kind,
            "is_success": true,
            "message": if is_long {
                "Descanso Longo (8h) concluído: PV, espaços de magia e recursos restaurados (homebrews persistentes preservados)."
            } else {
                "Descanso Curto (1h) concluído: Dados de Vida e recursos de descanso curto recuperados."
            }
        })
    }

    pub fn consume_sheet_spell_slot(
        store: Option<&EntityStore>,
        actor_id: Option<&str>,
        actor_name: &str,
        slot_level: u8,
    ) -> Result<Option<(u8, u8)>, String> {
        if slot_level == 0 {
            return Ok(None);
        }
        let Some(st) = store else {
            return Err(
                "Armazém de fichas ausente para validar espaços de magia.".to_string(),
            );
        };
        let players = st
            .list_player_entities()
            .map_err(|e| format!("Falha ao ler fichas de jogadores: {}", e))?;
        let Some(mut sheet) = players.into_iter().find(|p| {
            actor_id.map(|id| p.id == id).unwrap_or(false)
                || p.name.eq_ignore_ascii_case(actor_name)
        }) else {
            return Err(format!(
                "Ficha de '{}' não encontrada para consumo de espaço de {}º círculo.",
                actor_name, slot_level
            ));
        };

        let sheet_class = normalize_text_key(&sheet.effective_class_name());
        let Some(ref mut dnd) = sheet.dnd_stats else {
            return Err(format!(
                "Ficha de '{}' sem dados mecânicos para conjuração.",
                actor_name
            ));
        };

        // Determina nível efetivo de slot (Bruxo Pact Magic conjura no maior círculo do Pacto)
        let mut target_slot_lvl = slot_level;
        let mut total = dnd.spell_slots_total.get(&slot_level).copied().unwrap_or(0);
        if total == 0 && (sheet_class == "warlock" || sheet_class == "bruxo") {
            if let Some((&pact_lvl, &pact_total)) = dnd
                .spell_slots_total
                .iter()
                .filter(|(&lvl, &tot)| lvl >= slot_level && tot > 0)
                .min_by_key(|(&lvl, _)| lvl)
            {
                target_slot_lvl = pact_lvl;
                total = pact_total;
            }
        }

        if total == 0 {
            return Err(format!(
                "Sem espaços de magia de {}º círculo na ficha (0/0).",
                slot_level
            ));
        }

        let used = dnd.spell_slots_used.get(&target_slot_lvl).copied().unwrap_or(0);
        if used >= total {
            return Err(format!(
                "Sem espaços de magia de {}º círculo disponíveis (0/{}). Descanse para recuperar.",
                target_slot_lvl, total
            ));
        }
        let next_used = used + 1;
        dnd.spell_slots_used.insert(target_slot_lvl, next_used);
        let _ = st.save_player_entity(&sheet);
        Ok(Some((total - next_used, total)))
    }

    fn resolve_skill_check(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let skill_str = payload["skill"].as_str().unwrap_or("Persuasion");
        let dc = payload["dc"].as_i64().map(|v| v as i32);
        let actor_name = payload["actor"].as_str().unwrap_or("Jogador");
        let actor_id = payload["actor_id"].as_str();

        let skill = parse_skill_name(skill_str).unwrap_or(Skill::Persuasion);

        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());
        let (entity, sheet_opt, _, _) =
            Self::hydrate_entity(actor_name, actor_id, effective_store, scene);

        let is_proficient = payload["is_proficient"].as_bool().unwrap_or_else(|| {
            if entity.background.skill_proficiencies.contains(&skill)
                || entity.expertise_skills.contains(&skill)
            {
                return true;
            }
            if let Some(ref sheet) = sheet_opt {
                if let Some(ref dnd) = sheet.dnd_stats {
                    let target_norm = format!("{:?}", skill).to_lowercase().replace('_', "");
                    return dnd.proficiencies.iter().any(|pr| {
                        let p_norm = pr.trim().to_lowercase().replace(['_', ' ', '-'], "");
                        p_norm == target_norm
                    });
                }
            }
            false
        });
        let check: CheckResult = roll_skill_check(&entity, skill, is_proficient, DiceMode::Normal, dc);

        json!({
            "status": "success",
            "action": "skill_check",
            "actor": actor_name,
            "skill": format!("{:?}", skill),
            "d20_roll": check.roll_result.selected_roll,
            "modifier": check.roll_result.modifier,
            "total": check.roll_result.total,
            "dc": dc,
            "is_success": check.is_success.unwrap_or(true),
            "is_critical": check.roll_result.is_critical_hit,
            "is_critical_fail": check.roll_result.is_critical_fail
        })
    }

    fn resolve_ability_check(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let ability_str = payload["ability"].as_str().unwrap_or("Strength");
        let dc = payload["dc"].as_i64().map(|v| v as i32);
        let actor_name = payload["actor"].as_str().unwrap_or("Jogador");
        let actor_id = payload["actor_id"].as_str();

        let ability = parse_ability_name(ability_str).unwrap_or(Ability::Strength);

        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());
        let (entity, _, _, _) =
            Self::hydrate_entity(actor_name, actor_id, effective_store, scene);
        let check = roll_ability_check(&entity, ability, DiceMode::Normal, dc);

        json!({
            "status": "success",
            "action": "ability_check",
            "actor": actor_name,
            "ability": format!("{:?}", ability),
            "d20_roll": check.roll_result.selected_roll,
            "modifier": check.roll_result.modifier,
            "total": check.roll_result.total,
            "dc": dc,
            "is_success": check.is_success.unwrap_or(true),
            "is_critical": check.roll_result.is_critical_hit,
            "is_critical_fail": check.roll_result.is_critical_fail
        })
    }

    fn resolve_saving_throw(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let ability_str = payload["ability"].as_str().unwrap_or("Dexterity");
        let dc = payload["dc"].as_i64().map(|v| v as i32);
        let actor_name = payload["actor"].as_str().unwrap_or("Jogador");
        let actor_id = payload["actor_id"].as_str();

        let ability = parse_ability_name(ability_str).unwrap_or(Ability::Dexterity);

        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());
        let (entity, _, _, _) =
            Self::hydrate_entity(actor_name, actor_id, effective_store, scene);
        let is_proficient = payload["is_proficient"]
            .as_bool()
            .unwrap_or_else(|| entity.is_saving_throw_proficient(ability));

        let mut check = roll_saving_throw(&entity, ability, is_proficient, DiceMode::Normal, dc);
        let p_pos = find_scene_participant(scene, actor_id, actor_name).and_then(|p| p.position);
        let p_hostile = find_scene_participant(scene, actor_id, actor_name)
            .map(|p| p.is_hostile)
            .unwrap_or(false);
        let aura = Self::paladin_aura_bonus(scene, p_pos, p_hostile, effective_store);
        if aura > 0 {
            check.roll_result.modifier += aura;
            check.roll_result.total += aura;
            if let Some(d) = dc {
                check.is_success = Some(check.roll_result.total >= d);
            }
        }

        json!({
            "status": "success",
            "action": "saving_throw",
            "actor": actor_name,
            "ability": format!("{:?}", ability),
            "d20_roll": check.roll_result.selected_roll,
            "modifier": check.roll_result.modifier,
            "total": check.roll_result.total,
            "dc": dc,
            "is_success": check.is_success.unwrap_or(true),
            "is_critical": check.roll_result.is_critical_hit,
            "is_critical_fail": check.roll_result.is_critical_fail
        })
    }

    fn spell_effect_has_choice(effect: &SpellEffect) -> bool {
        match effect {
            SpellEffect::Choice(_) => true,
            SpellEffect::Compound(list) => list.iter().any(Self::spell_effect_has_choice),
            _ => false,
        }
    }

    fn spell_effect_is_harmful(effect: &SpellEffect) -> bool {
        use crate::rules::character::active_effects::ActiveEffect;
        fn active_is_harmful(eff: &ActiveEffect) -> bool {
            match eff {
                ActiveEffect::ApplyCondition(_)
                | ActiveEffect::PreventHealing
                | ActiveEffect::PenaltyAttackRoll(_)
                | ActiveEffect::PenaltySavingThrow(_)
                | ActiveEffect::RecurringSaveAtEndOfTurn(_, _, _)
                | ActiveEffect::WeaponDamagePenalty(_)
                | ActiveEffect::DisadvantageOnAbilityCheck(_)
                | ActiveEffect::DisadvantageOnSavingThrowAbility(_)
                | ActiveEffect::DisadvantageOnAttacksAgainstCreatureType(_)
                | ActiveEffect::DisadvantageOnSavingThrowsAgainstCreatureType(_)
                | ActiveEffect::CurseRedirectRangedAttacksToMe(_)
                | ActiveEffect::TakeDamage(_, _)
                | ActiveEffect::ApplyConditionWhenDamaged(_) => true,
                ActiveEffect::Multiple(list) => list.iter().any(active_is_harmful),
                _ => false,
            }
        }
        match effect {
            SpellEffect::SpellAttack { .. }
            | SpellEffect::SaveThrow { .. }
            | SpellEffect::MultiTargetSpellAttack { .. }
            | SpellEffect::Sleep { .. }
            | SpellEffect::AreaHazard { .. } => true,
            SpellEffect::ApplyEffect { effect, .. }
            | SpellEffect::MultiTargetApplyEffect { effect, .. } => active_is_harmful(effect),
            SpellEffect::Compound(list) => list.iter().any(Self::spell_effect_is_harmful),
            SpellEffect::Choice(opts) => opts.iter().any(|(_, e)| Self::spell_effect_is_harmful(e)),
            _ => false,
        }
    }

    fn resolve_spell_cast(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let caster_name = payload["actor"].as_str().unwrap_or("Conjurador");
        let caster_id = payload["actor_id"].as_str();
        let spell_name = payload["spell"]
            .as_str()
            .or_else(|| payload["action_id"].as_str())
            .unwrap_or("Cure Wounds");
        let norm_spell = normalize_text_key(spell_name);

        if norm_spell.contains("second_wind")
            || norm_spell.contains("second wind")
            || norm_spell.contains("retomar")
        {
            return Self::resolve_second_wind(payload, state, scene, entity_store);
        }
        if norm_spell.contains("lay_on_hands")
            || norm_spell.contains("lay on hands")
            || norm_spell.contains("imposicao das maos")
        {
            return Self::resolve_lay_on_hands(payload, state, scene, entity_store);
        }

        let Some(spell) = get_spell_with_aliases(spell_name) else {
            return json!({
                "status": "error",
                "code": "UNKNOWN_SPELL",
                "action": "cast_spell",
                "is_success": false,
                "message": format!("Magia '{}' não encontrada no grimório.", spell_name)
            });
        };

        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());
        let (mut caster_entity, _, caster_class, _) =
            Self::hydrate_entity(caster_name, caster_id, effective_store, scene.as_deref());

        if caster_entity.current_hp <= 0
            || caster_entity.is_incapacitated()
            || !caster_entity.can_cast_spells_in_current_form()
        {
            return json!({
                "status": "error",
                "code": "CANNOT_CAST_SPELL",
                "action": "cast_spell",
                "is_success": false,
                "message": "Conjurador impedido de conjurar magias no estado atual (0 PV, Incapacitado, Fúria ou Forma Selvagem)."
            });
        }

        let target_id_req = payload["target_id"].as_str();
        let target_name_raw = payload["target"].as_str().unwrap_or("").trim();
        let (resolved_target_id, resolved_target_name) = if let Some(ref sc) = scene {
            if let Some(tid) = target_id_req {
                if let Some(p) = sc.participants.iter().find(|p| p.id == tid) {
                    (Some(p.id.clone()), p.name.clone())
                } else {
                    (Some(tid.to_string()), target_name_raw.to_string())
                }
            } else if !target_name_raw.is_empty() {
                let low = target_name_raw.to_lowercase();
                if let Some(p) = sc
                    .participants
                    .iter()
                    .find(|p| p.name.eq_ignore_ascii_case(target_name_raw))
                    .or_else(|| {
                        sc.participants
                            .iter()
                            .find(|p| p.name.to_lowercase().contains(&low) || low.contains(&p.name.to_lowercase()))
                    })
                {
                    (Some(p.id.clone()), p.name.clone())
                } else {
                    (None, target_name_raw.to_string())
                }
            } else {
                (caster_id.map(str::to_string), caster_name.to_string())
            }
        } else {
            let tname = if target_name_raw.is_empty() {
                caster_name
            } else {
                target_name_raw
            };
            (target_id_req.map(str::to_string), tname.to_string())
        };

        if let Some(ref sc) = scene {
            if let Some(tp) = sc.participants.iter().find(|p| {
                resolved_target_id.as_deref().map(|id| p.id == id).unwrap_or(false)
                    || p.name.eq_ignore_ascii_case(&resolved_target_name)
            }) {
                if tp.is_dead && !spell.name.eq_ignore_ascii_case("Revivify") {
                    return json!({
                        "status": "error",
                        "code": "TARGET_DEAD",
                        "action": "cast_spell",
                        "is_success": false,
                        "message": format!("Alvo '{}' já está morto.", tp.name)
                    });
                }
            }
        }

        let requested_slot = payload["slot_level"]
            .as_u64()
            .map(|v| (v as u8).max(spell.level).min(9))
            .unwrap_or(spell.level);
        let choice_idx = payload["choice_index"].as_u64().map(|v| v as usize);

        let cast_ab = spellcasting_ability_for_class(&caster_class, &caster_entity);
        let (mut target_entity, _, _, _) = Self::hydrate_entity(
            &resolved_target_name,
            resolved_target_id.as_deref(),
            effective_store,
            scene.as_deref(),
        );

        // Pré-validação de Choice e Charmed ANTES de consumir espaço de magia
        let effect_to_check: &SpellEffect = if let SpellEffect::Choice(options) = &spell.effect {
            if requested_slot > spell.level && spell.level > 0 {
                return json!({
                    "status": "error",
                    "code": "SPELL_CAST_FAILED",
                    "action": "cast_spell",
                    "is_success": false,
                    "message": "Magia com opções (Choice) não suporta upcasting sem escolha definida."
                });
            }
            let Some(ci) = choice_idx.filter(|&i| i < options.len()) else {
                return json!({
                    "status": "error",
                    "code": "SPELL_CAST_FAILED",
                    "action": "cast_spell",
                    "is_success": false,
                    "message": format!("Magia '{}' exige 'choice_index' válido.", spell.name)
                });
            };
            &options[ci].1
        } else if requested_slot > spell.level && spell.level > 0 && Self::spell_effect_has_choice(&spell.effect) {
            return json!({
                "status": "error",
                "code": "SPELL_CAST_FAILED",
                "action": "cast_spell",
                "is_success": false,
                "message": "Magia com opções (Choice) não suporta upcasting sem escolha definida."
            });
        } else {
            &spell.effect
        };

        if caster_entity.is_charmed_by(&target_entity.name) && Self::spell_effect_is_harmful(effect_to_check) {
            return json!({
                "status": "error",
                "code": "SPELL_CAST_FAILED",
                "action": "cast_spell",
                "is_success": false,
                "message": format!("{} está Enfeitiçado por {} e não pode conjurar magia nociva contra ele.", caster_name, target_entity.name)
            });
        }

        if spell.level > 0 {
            if let Err(msg) = Self::consume_sheet_spell_slot(
                effective_store,
                caster_id,
                caster_name,
                requested_slot,
            ) {
                return json!({
                    "status": "error",
                    "code": "NO_SPELL_SLOT",
                    "action": "cast_spell",
                    "is_success": false,
                    "message": msg
                });
            }
            // Garante que `caster_entity` tenha pelo menos 1 slot para `cast_spell_*` após validação na ficha
            if !caster_entity.has_spell_slot(requested_slot) {
                let mut ss = caster_entity.spell_slots.take().unwrap_or_else(SpellSlots::new);
                ss.set_slots(requested_slot, 1);
                caster_entity.spell_slots = Some(ss);
            }
        }

        let is_tgt_save_prof = match &spell.effect {
            SpellEffect::SaveThrow { save_ability, .. } => {
                target_entity.is_saving_throw_proficient(*save_ability)
            }
            _ => false,
        };

        let scene_present = scene.is_some();
        let prev_no_scene_conc = target_entity.active_concentration.is_some();
        let saved_tgt_conc = if scene_present {
            target_entity.active_concentration.take()
        } else {
            None
        };

        let cast_res = if requested_slot > spell.level && spell.level > 0 {
            match cast_spell_upcast(
                &mut caster_entity,
                Some(&mut target_entity),
                &spell,
                requested_slot,
                cast_ab,
                is_tgt_save_prof,
                DiceMode::Normal,
                DamageAffinity::Normal,
            ) {
                Ok(res) => res,
                Err(msg) => {
                    return json!({
                        "status": "error",
                        "code": "SPELL_CAST_FAILED",
                        "action": "cast_spell",
                        "is_success": false,
                        "message": msg
                    });
                }
            }
        } else {
            cast_spell_with_choice(
                &mut caster_entity,
                Some(&mut target_entity),
                &spell,
                cast_ab,
                is_tgt_save_prof,
                DiceMode::Normal,
                DamageAffinity::Normal,
                choice_idx,
            )
        };

        if matches!(
            cast_res.outcome,
            CastOutcome::FailedCannotAct | CastOutcome::FailedMissingTarget | CastOutcome::FailedMissingChoice | CastOutcome::FailedNoSlot
        ) {
            return json!({
                "status": "error",
                "code": "SPELL_CAST_FAILED",
                "action": "cast_spell",
                "is_success": false,
                "message": format!("Falha ao conjurar '{}'.", spell.name)
            });
        }

        let mut heal_amount = 0;
        let mut damage_dealt = 0;
        let mut max_hp = target_entity.get_max_hp().max(1);
        let mut new_hp = target_entity.current_hp.clamp(0, max_hp);

        fn extract_heal_or_dmg(outcome: &CastOutcome, heal: &mut i32, dmg: &mut i32) {
            match outcome {
                CastOutcome::Healed { amount } => *heal += *amount,
                CastOutcome::AttackRoll(atk) => *dmg += atk.final_damage,
                CastOutcome::SaveRoll { final_damage, .. } => *dmg += *final_damage,
                CastOutcome::MultiHitDamage { total_damage } => *dmg += *total_damage,
                CastOutcome::CompoundOutcome(list) => {
                    for o in list {
                        extract_heal_or_dmg(o, heal, dmg);
                    }
                }
                _ => {}
            }
        }
        extract_heal_or_dmg(&cast_res.outcome, &mut heal_amount, &mut damage_dealt);

        let mut conc_broken = false;
        let mut target_is_dead = target_entity.death_saves.is_dead;

        if let Some(sc) = scene {
            if spell.requires_concentration {
                if let Some(cp) = sc.participants.iter_mut().find(|p| {
                    caster_id.map(|id| p.id == id).unwrap_or(false)
                        || p.name.eq_ignore_ascii_case(caster_name)
                }) {
                    cp.set_concentration(&spell.name);
                }
            }

            let tgt_pos_opt = sc.participants.iter().find(|p| {
                resolved_target_id.as_deref().map(|id| p.id == id).unwrap_or(false)
                    || p.name.eq_ignore_ascii_case(&resolved_target_name)
            }).and_then(|p| p.position);
            let tgt_hostile = sc.participants.iter().find(|p| {
                resolved_target_id.as_deref().map(|id| p.id == id).unwrap_or(false)
                    || p.name.eq_ignore_ascii_case(&resolved_target_name)
            }).map(|p| p.is_hostile).unwrap_or(false);
            let tgt_aura_bonus = Self::paladin_aura_bonus(Some(sc), tgt_pos_opt, tgt_hostile, effective_store);

            if let Some(p) = sc.participants.iter_mut().find(|p| {
                resolved_target_id.as_deref().map(|id| p.id == id).unwrap_or(false)
                    || p.name.eq_ignore_ascii_case(&resolved_target_name)
            }) {
                max_hp = p.max_hp.max(1);
                if heal_amount > 0 && !p.is_dead {
                    p.current_hp = (p.current_hp + heal_amount).min(max_hp);
                    if p.current_hp > 0 {
                        p.is_dead = false;
                        p.remove_condition("Unconscious");
                        p.remove_condition("Stabilized");
                        p.clear_death_saves();
                    }
                    target_is_dead = p.is_dead;
                } else if spell.name.eq_ignore_ascii_case("Revivify") && p.is_dead {
                    p.is_dead = false;
                    p.current_hp = 1.min(max_hp);
                    p.remove_condition("Unconscious");
                    p.clear_death_saves();
                    target_is_dead = false;
                } else if damage_dealt > 0 {
                    let prev_hp = p.current_hp;
                    let (abs, ws_res) = p.apply_damage_with_wild_shape(damage_dealt);
                    let unabs = (damage_dealt - abs).max(0);
                    if unabs > 0 && p.get_concentration().is_some() {
                        if p.current_hp == 0 {
                            p.clear_concentration();
                            conc_broken = true;
                        } else {
                            target_entity.active_concentration = saved_tgt_conc.or_else(|| {
                                p.get_concentration().map(|sp| {
                                    crate::rules::spells::spellcaster::ActiveConcentration {
                                        spell_name: sp,
                                        spell_level: 1,
                                    }
                                })
                            });
                            target_entity.current_hp = p.current_hp.max(1);
                            let dc = (unabs / 2).max(10);
                            if let Some(res) = target_entity.check_concentration_on_damage_with_mode(unabs, false, false) {
                                if res.roll_result.total + tgt_aura_bonus < dc {
                                    p.clear_concentration();
                                    conc_broken = true;
                                }
                            }
                        }
                    }
                    if p.current_hp == 0 {
                        p.remove_condition("Raging");
                        if p.is_player {
                            if ws_res.overflow_damage - prev_hp >= max_hp {
                                p.is_dead = true;
                            } else {
                                p.add_condition("Unconscious");
                            }
                        } else {
                            p.is_dead = true;
                        }
                    }
                    target_is_dead = p.is_dead;
                }

                // Sincroniza efeitos de buff/debuff aplicados sobre `target_entity`
                if spell.name.eq_ignore_ascii_case("Shield") {
                    p.add_condition("ShieldSpell");
                } else if spell.name.eq_ignore_ascii_case("Shield of Faith") {
                    p.add_condition("BonusAC:2");
                } else if spell.name.eq_ignore_ascii_case("Mage Armor") {
                    p.add_condition("BonusAC:3");
                } else if spell.name.eq_ignore_ascii_case("Aid") {
                    let bonus = 5 + 5 * (requested_slot.saturating_sub(2) as i32);
                    p.max_hp = (p.max_hp + bonus).max(1);
                    p.current_hp = (p.current_hp + bonus).min(p.max_hp);
                    max_hp = p.max_hp;
                }
                for cond in &target_entity.active_conditions {
                    match cond {
                        Condition::Paralyzed => p.add_condition("Paralyzed"),
                        Condition::Charmed => p.add_condition("Charmed"),
                        Condition::Prone => p.add_condition("Prone"),
                        Condition::Restrained => p.add_condition("Restrained"),
                        Condition::Unconscious => p.add_condition("Unconscious"),
                        _ => {}
                    }
                }
                if matches!(cast_res.outcome, CastOutcome::SleepApplied { .. })
                    && p.current_hp > 0
                    && matches!(cast_res.outcome, CastOutcome::SleepApplied { total_hp_pool } if p.current_hp <= total_hp_pool)
                {
                    p.add_condition("Unconscious");
                }
                new_hp = p.current_hp;
            }
        } else {
            conc_broken = prev_no_scene_conc && target_entity.active_concentration.is_none();
        }

        if let Some(st) = effective_store {
            let c_sheet_opt = find_player_sheet(Some(st), caster_id, caster_name);
            let same_target = if let Some(ref c_sheet) = c_sheet_opt {
                resolved_target_id.as_deref() == Some(c_sheet.id.as_str())
                    || c_sheet.name.eq_ignore_ascii_case(&resolved_target_name)
            } else {
                resolved_target_name.eq_ignore_ascii_case(caster_name)
                    && (caster_id.is_none() || resolved_target_id.as_deref() == caster_id)
            };

            let apply_target_updates = |sheet: &mut WorldEntitySheet| {
                if let Some(ref mut dnd) = sheet.dnd_stats {
                    if spell.name.eq_ignore_ascii_case("Aid") {
                        dnd.max_hp = max_hp.max(1);
                    }
                    dnd.current_hp = new_hp.clamp(0, dnd.max_hp.max(1));
                    if new_hp > 0 {
                        dnd.conditions.retain(|c| {
                            !c.eq_ignore_ascii_case("Unconscious")
                                && !c.eq_ignore_ascii_case("Stabilized")
                                && !c.starts_with("DeathSuccess:")
                                && !c.starts_with("DeathFailure:")
                        });
                        if spell.name.eq_ignore_ascii_case("Revivify") {
                            sheet.custom_flags.remove("is_dead");
                        }
                    } else {
                        dnd.conditions.retain(|c| {
                            !c.eq_ignore_ascii_case("Raging") && !c.starts_with("Concentrating:")
                        });
                        if !target_is_dead
                            && !dnd.conditions.iter().any(|c| c.eq_ignore_ascii_case("Unconscious"))
                        {
                            dnd.conditions.push("Unconscious".to_string());
                        }
                        if target_is_dead {
                            sheet.custom_flags.insert("is_dead".to_string(), json!(true));
                        }
                    }
                    if conc_broken {
                        dnd.conditions.retain(|c| !c.starts_with("Concentrating:"));
                    }
                }
            };

            if let Some(mut c_sheet) = c_sheet_opt {
                if same_target || spell.requires_concentration {
                    if same_target {
                        apply_target_updates(&mut c_sheet);
                    }
                    if spell.requires_concentration && !(same_target && (conc_broken || new_hp == 0)) {
                        if let Some(ref mut dnd) = c_sheet.dnd_stats {
                            dnd.conditions.retain(|c| !c.starts_with("Concentrating:"));
                            dnd.conditions.push(format!("Concentrating:{}", spell.name));
                        }
                    }
                    let _ = st.save_player_entity(&c_sheet);
                }
            }

            if !same_target {
                if let Some(mut t_sheet) =
                    find_player_sheet(Some(st), resolved_target_id.as_deref(), &resolved_target_name)
                {
                    apply_target_updates(&mut t_sheet);
                    let _ = st.save_player_entity(&t_sheet);
                } else if let Some(ref tid) = resolved_target_id {
                    if let Ok(Some(mut w_sheet)) = st.get_world_entity(tid) {
                        if let Some(ref mut dnd) = w_sheet.dnd_stats {
                            dnd.current_hp = new_hp.max(0);
                        }
                        let _ = st.save_world_entity(&w_sheet);
                    }
                }
            }
        }

        json!({
            "status": "success",
            "action": if heal_amount > 0 { "heal" } else { "cast_spell" },
            "spell": spell.name,
            "slot_level": requested_slot,
            "actor": caster_name,
            "target": resolved_target_name,
            "target_id": resolved_target_id,
            "heal_amount": heal_amount,
            "damage": damage_dealt,
            "total": if heal_amount > 0 { heal_amount } else { damage_dealt },
            "target_hp_remaining": new_hp,
            "target_max_hp": max_hp,
            "is_success": true
        })
    }

    pub fn resolve_attack_with_scene(
        payload: &Value,
        state: &mut CampaignState,
        scene: Option<&mut LivingScene>,
        entity_store: Option<&EntityStore>,
    ) -> Value {
        let attacker_name = payload["actor"].as_str().unwrap_or("Atacante");
        let attacker_id = payload["actor_id"].as_str();
        let requested_target = payload["target"].as_str().unwrap_or("");
        let action_id = payload["action_id"].as_str().unwrap_or("").to_lowercase();
        let target_lower = requested_target.to_lowercase();
        let hint = format!("{} {}", action_id, target_lower);
        let norm_hint = normalize_text_key(&hint);
        let is_dex_save_spell =
            norm_hint.contains("sacred_flame") || norm_hint.contains("chama sagrada");
        let is_magic_missile = norm_hint.contains("magic_missile")
            || norm_hint.contains("misseis")
            || norm_hint.contains("magic missile");
        let is_chromatic =
            norm_hint.contains("chromatic") || norm_hint.contains("orbe cromatic");
        let is_spell = payload["is_spell"].as_bool().unwrap_or(false)
            || is_magic_missile
            || is_chromatic
            || is_dex_save_spell;
        let is_eldritch_blast =
            is_spell && (norm_hint.contains("eldritch") || norm_hint.contains("rajada"));

        let fallback_store = state.get_entity_store().ok();
        let effective_store = entity_store.or(fallback_store.as_ref());

        let (mut attacker_entity, attacker_sheet_opt, hydrated_class, hydrated_level) =
            Self::hydrate_entity(attacker_name, attacker_id, effective_store, scene.as_deref());

        let payload_level = payload["level"].as_i64().map(|v| (v as i32).clamp(1, 20));
        let effective_level: i32 = if attacker_sheet_opt.is_some() {
            hydrated_level as i32
        } else {
            payload_level.unwrap_or(hydrated_level as i32)
        };

        let effective_class = if !hydrated_class.is_empty() {
            hydrated_class.clone()
        } else {
            scene
                .as_deref()
                .and_then(|sc| {
                    sc.participants.iter().find(|p| {
                        attacker_id.map(|id| p.id == id).unwrap_or(false)
                            || p.name.eq_ignore_ascii_case(attacker_name)
                    })
                })
                .and_then(|p| p.token_role.as_deref())
                .map(normalize_text_key)
                .unwrap_or_default()
        };

        // Bloqueia atacante caído a 0 PV, morto ou incapacitado (incl. Petrified)
        if let Some(ref sc) = scene {
            if let Some(atk_p) = sc.participants.iter().find(|p| {
                attacker_id.map(|id| p.id == id).unwrap_or(false)
                    || p.name.eq_ignore_ascii_case(attacker_name)
            }) {
                if atk_p.is_dead
                    || atk_p.current_hp <= 0
                    || atk_p.has_condition("Paralyzed")
                    || atk_p.has_condition("Stunned")
                    || atk_p.has_condition("Unconscious")
                    || atk_p.has_condition("Incapacitated")
                    || atk_p.has_condition("Petrified")
                {
                    return json!({
                        "status": "error",
                        "code": "CANNOT_ACT",
                        "action": "attack",
                        "actor": attacker_name,
                        "is_hit": false,
                        "is_success": false,
                        "message": format!("{} está incapacitado ou a 0 PV e não pode atacar.", atk_p.name)
                    });
                }
            }
        }

        if is_spell && !attacker_entity.can_cast_spells_in_current_form() {
            return json!({
                "status": "error",
                "code": "CANNOT_CAST_SPELL",
                "action": "attack",
                "actor": attacker_name,
                "is_hit": false,
                "is_success": false,
                "message": "Conjurador não pode lançar magias em Fúria ou Forma Selvagem."
            });
        }

        if is_spell {
            if let Some(ref sc) = scene {
                let atk_pos = sc
                    .participants
                    .iter()
                    .find(|p| {
                        attacker_id.map(|id| p.id == id).unwrap_or(false)
                            || p.name.eq_ignore_ascii_case(attacker_name)
                    })
                    .and_then(|p| p.position);
                let tgt_pos = sc
                    .participants
                    .iter()
                    .find(|p| p.name.eq_ignore_ascii_case(requested_target))
                    .and_then(|p| p.position);

                if let (Some((ax, ay)), Some((tx, ty))) = (atk_pos, tgt_pos) {
                    let dist = ((ax - tx).powi(2) + (ay - ty).powi(2)).sqrt();
                    let max_range = if action_id.contains("eldritch")
                        || action_id.contains("rajada")
                        || action_id.contains("fire_bolt")
                    {
                        120.0
                    } else if action_id.contains("touch") || action_id.contains("toque") {
                        5.0
                    } else {
                        60.0
                    };
                    if dist > max_range {
                        return json!({
                            "status": "out_of_range",
                            "action": "attack",
                            "actor": attacker_name,
                            "target": requested_target,
                            "is_success": false,
                            "d20_roll": 0,
                            "modifier": 0,
                            "total": 0,
                            "damage_dealt": 0,
                            "message": format!("Alvo fora de alcance da magia ({:.0} ft > {:.0} ft).", dist, max_range)
                        });
                    }
                }
            }
        }

        let str_mod = attacker_entity
            .effective_ability_score(Ability::Strength)
            .modifier() as i32;
        let dex_mod = attacker_entity
            .effective_ability_score(Ability::Dexterity)
            .modifier() as i32;
        let int_mod = attacker_entity
            .effective_ability_score(Ability::Intelligence)
            .modifier() as i32;
        let wis_mod = attacker_entity
            .effective_ability_score(Ability::Wisdom)
            .modifier() as i32;
        let cha_mod = attacker_entity
            .effective_ability_score(Ability::Charisma)
            .modifier() as i32;
        let mut prof_bonus = srd_proficiency_bonus(effective_level as u8);

        let mut fighting_style = String::new();
        let mut has_agonizing_blast = false;
        let mut has_sharpshooter = false;
        let mut has_spell_sniper = false;
        let mut sheet_race = String::new();

        if let Some(ref sheet) = attacker_sheet_opt {
            sheet_race = sheet
                .custom_flags
                .get("race")
                .or_else(|| sheet.custom_flags.get("race_name"))
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_lowercase();
            if let Some(p_bon) = sheet
                .custom_flags
                .get("full_sheet")
                .and_then(|fs| fs.get("proficiencyBonus"))
                .and_then(|v| v.as_i64())
            {
                prof_bonus = prof_bonus.max(p_bon as i32);
            }
            if let Some(fs) = sheet
                .custom_flags
                .get("fighting_style")
                .or_else(|| {
                    sheet
                        .custom_flags
                        .get("full_sheet")
                        .and_then(|f| f.get("fightingStyle"))
                })
                .and_then(|v| v.as_str())
            {
                fighting_style = normalize_text_key(fs);
            }
            if let Some(feats) = sheet
                .custom_flags
                .get("features")
                .or_else(|| sheet.custom_flags.get("feats"))
                .and_then(|v| v.as_array())
            {
                for f in feats {
                    if let Some(s) = f.as_str() {
                        let low = normalize_text_key(s);
                        if low.contains("agonizing") {
                            has_agonizing_blast = true;
                        }
                        if low.contains("sharpshooter") {
                            has_sharpshooter = true;
                        }
                        if low.contains("spell sniper") || low.contains("spell_sniper") {
                            has_spell_sniper = true;
                        }
                    }
                }
            }
        }
        for f in &attacker_entity.feats {
            let low = normalize_text_key(f);
            if low.contains("agonizing") {
                has_agonizing_blast = true;
            }
            if low.contains("sharpshooter") {
                has_sharpshooter = true;
            }
            if low.contains("spell sniper") || low.contains("spell_sniper") {
                has_spell_sniper = true;
            }
        }

        let cantrip_dice: i32 = srd_cantrip_dice(effective_level as u8) as i32;
        let sneak_dice: i32 = srd_sneak_attack_dice(effective_level as u8) as i32;

        let cast_ab = spellcasting_ability_for_class(&effective_class, &attacker_entity);
        let cast_mod = match cast_ab {
            Ability::Intelligence => int_mod,
            Ability::Wisdom => wis_mod,
            Ability::Charisma => cha_mod,
            _ => *[int_mod, wis_mod, cha_mod].iter().max().unwrap_or(&2),
        };
        let spell_item_bonus = if is_spell {
            spell_attack_item_bonus(&attacker_entity)
        } else {
            0
        };

        let is_finesse_weapon = hint.contains("dagger")
            || hint.contains("adaga")
            || hint.contains("rapier")
            || hint.contains("rapieira")
            || hint.contains("shortsword")
            || hint.contains("espada curta")
            || hint.contains("sneak")
            || hint.contains("furtivo");

        let (die_sides, dice_qty, is_melee, is_auto_hit, is_sneak, flat_bonus_per_die, stat_mod, used_dex_for_melee) =
            if is_magic_missile {
                (4, 3, false, true, false, 1, 0, false)
            } else if is_chromatic {
                (8, 3, false, false, false, 0, cast_mod, false)
            } else if is_spell {
                let sides = if norm_hint.contains("vicious_mockery") || norm_hint.contains("zombaria") {
                    4
                } else if is_dex_save_spell
                    || norm_hint.contains("produce_flame")
                    || norm_hint.contains("produzir chama")
                    || norm_hint.contains("chill_touch")
                    || norm_hint.contains("toque arrepiante")
                    || norm_hint.contains("shocking_grasp")
                    || norm_hint.contains("toque chocante")
                {
                    8
                } else if norm_hint.contains("guiding_bolt") || norm_hint.contains("raio guiador") {
                    6
                } else {
                    10
                };
                let qty = if norm_hint.contains("guiding_bolt") || norm_hint.contains("raio guiador") {
                    4
                } else if is_eldritch_blast {
                    1
                } else {
                    cantrip_dice
                };
                let melee_sp = norm_hint.contains("shocking_grasp") || norm_hint.contains("toque chocante");
                (sides, qty, melee_sp, false, false, 0, cast_mod, false)
            } else if hint.contains("greataxe")
                || hint.contains("machado grande")
                || (effective_class == "barbarian"
                    && !hint.contains("javelin")
                    && !hint.contains("azagaia")
                    && !is_finesse_weapon)
            {
                (12, 1, true, false, false, 0, str_mod, false)
            } else if hint.contains("greatsword") || hint.contains("espada larga") || hint.contains("maul") {
                (6, 2, true, false, false, 0, str_mod, false)
            } else if hint.contains("javelin") || hint.contains("azagaia") {
                (6, 1, false, false, false, 0, str_mod, false)
            } else if hint.contains("longbow") || hint.contains("arco longo") {
                (8, 1, false, false, false, 0, dex_mod, false)
            } else if hint.contains("shortbow") || hint.contains("arco curto") {
                (6, 1, false, false, false, 0, dex_mod, false)
            } else if hint.contains("sneak")
                || hint.contains("furtivo")
                || hint.contains("dagger")
                || hint.contains("adaga")
            {
                let use_dex = dex_mod > str_mod;
                (
                    4,
                    1,
                    true,
                    false,
                    hint.contains("sneak") || hint.contains("furtivo"),
                    0,
                    str_mod.max(dex_mod),
                    use_dex,
                )
            } else if hint.contains("rapier") || hint.contains("rapieira") {
                (8, 1, true, false, false, 0, str_mod.max(dex_mod), dex_mod > str_mod)
            } else if hint.contains("shortsword") || hint.contains("espada curta") {
                (6, 1, true, false, false, 0, str_mod.max(dex_mod), dex_mod > str_mod)
            } else if hint.contains("shillelagh") || hint.contains("cajado místico") {
                (8, 1, true, false, false, 0, wis_mod, false)
            } else if hint.contains("unarmed")
                || hint.contains("marcial")
                || hint.contains("bonus_strike")
                || hint.contains("chute")
            {
                let monk_die = if effective_class == "monk" || effective_class == "monge" {
                    srd_martial_arts_die(effective_level as u8) as i32
                } else if hint.contains("bonus_strike") || hint.contains("chute") {
                    4
                } else {
                    6
                };
                let use_dex = (effective_class == "monk" || effective_class == "monge") && dex_mod > str_mod;
                let m = if effective_class == "monk" || effective_class == "monge" {
                    str_mod.max(dex_mod)
                } else {
                    str_mod
                };
                (monk_die, 1, true, false, false, 0, m, use_dex)
            } else if hint.contains("mace") || hint.contains("maça") {
                (6, 1, true, false, false, 0, str_mod, false)
            } else {
                let is_fin_class = effective_class == "rogue"
                    || effective_class == "ladino"
                    || effective_class == "monk"
                    || effective_class == "monge"
                    || effective_class == "ranger"
                    || effective_class == "patrulheiro";
                let use_dex = is_fin_class && dex_mod > str_mod;
                let default_m = if is_fin_class {
                    str_mod.max(dex_mod)
                } else {
                    str_mod
                };
                (8, 1, true, false, false, 0, default_m, use_dex)
            };

        let archery_bonus = if !is_melee && !is_spell && fighting_style.contains("archery") {
            2
        } else {
            0
        };
        let atk_mod = stat_mod + prof_bonus + spell_item_bonus + archery_bonus;

        let active_scene_opt: Option<&mut LivingScene> = match scene {
            Some(s) => Some(s),
            None => state.active_scene.as_mut(),
        };

        if let Some(sc) = active_scene_opt {
            let attacker_participant = sc.participants.iter().find(|p| {
                attacker_id.map(|id| p.id == id).unwrap_or(false)
                    || p.name.eq_ignore_ascii_case(attacker_name)
            });
            let attacker_pos = attacker_participant
                .and_then(|p| p.position)
                .unwrap_or((10.0, 20.0));
            let attacker_is_raging = attacker_participant
                .map(|p| p.has_condition("Raging"))
                .unwrap_or(false);
            let attacker_is_hidden = attacker_participant
                .map(|p| p.has_condition("Hidden"))
                .unwrap_or(false);
            let attacker_is_disadvantaged_cond = attacker_participant
                .map(|p| {
                    p.has_condition("Blinded")
                        || p.has_condition("Poisoned")
                        || p.has_condition("Frightened")
                        || p.has_condition("Prone")
                        || p.has_condition("Restrained")
                })
                .unwrap_or(false);
            let attacker_is_invisible = attacker_participant
                .map(|p| p.has_condition("Invisible"))
                .unwrap_or(false);
            let attacker_used_sneak = attacker_participant
                .map(|p| p.has_condition("SneakUsedThisTurn"))
                .unwrap_or(false);
            let attacker_id_owned = attacker_participant.map(|p| p.id.clone());

            let req_lower = requested_target.trim().to_lowercase();
            let mut target_idx = if !req_lower.is_empty()
                && req_lower != "alvo"
                && req_lower != "id_do_alvo"
                && req_lower != "inimigo"
            {
                let exact_or_sub = sc.participants.iter().position(|p| {
                    p.is_hostile
                        && !p.is_dead
                        && p.current_hp > 0
                        && attacker_id_owned.as_deref() != Some(p.id.as_str())
                        && (p.id.to_lowercase() == req_lower
                            || p.name.to_lowercase().contains(&req_lower)
                            || req_lower.contains(&p.name.to_lowercase())
                            || (req_lower.contains("#1") && p.name.contains("#1"))
                            || (req_lower.contains("#2") && p.name.contains("#2"))
                            || (req_lower.contains("#3") && p.name.contains("#3")))
                });

                if exact_or_sub.is_some() {
                    exact_or_sub
                } else {
                    const STOPWORDS: &[&str] = &[
                        "ataque", "ataco", "atacar", "contra", "ao", "aos", "a", "as", "o", "os",
                        "com", "meu", "minha", "um", "uma", "golpe", "de", "do", "da", "dos", "das",
                        "em", "no", "na", "para", "attack", "strike", "with", "my", "the", "at",
                        "heavy", "machado", "grande", "espada", "longa", "azagaia", "adaga", "arco",
                        "furia", "fúria", "toda",
                    ];
                    let query_tokens: Vec<String> = req_lower
                        .split(|c: char| !c.is_alphanumeric() && c != '#')
                        .map(str::trim)
                        .filter(|tok| tok.len() >= 3 && !STOPWORDS.contains(tok))
                        .map(str::to_string)
                        .collect();

                    sc.participants
                        .iter()
                        .enumerate()
                        .filter(|(_, p)| {
                            p.is_hostile
                                && !p.is_dead
                                && p.current_hp > 0
                                && attacker_id_owned.as_deref() != Some(p.id.as_str())
                        })
                        .filter_map(|(i, p)| {
                            let name_low = p.name.to_lowercase();
                            let score = query_tokens
                                .iter()
                                .filter(|tok| name_low.contains(tok.as_str()))
                                .count();
                            if score > 0 { Some((i, score)) } else { None }
                        })
                        .max_by_key(|(_, score)| *score)
                        .map(|(i, _)| i)
                }
            } else {
                None
            };

            if target_idx.is_none() {
                target_idx = sc
                    .participants
                    .iter()
                    .enumerate()
                    .filter(|(_, p)| {
                        p.is_hostile
                            && !p.is_dead
                            && p.current_hp > 0
                            && attacker_id_owned.as_deref() != Some(p.id.as_str())
                    })
                    .min_by(|(_, a), (_, b)| {
                        let (ax, ay) = a.position.unwrap_or((45.0, 20.0));
                        let (bx, by) = b.position.unwrap_or((45.0, 20.0));
                        let da = (ax - attacker_pos.0).powi(2) + (ay - attacker_pos.1).powi(2);
                        let db = (bx - attacker_pos.0).powi(2) + (by - attacker_pos.1).powi(2);
                        da.partial_cmp(&db).unwrap_or(std::cmp::Ordering::Equal)
                    })
                    .map(|(idx, _)| idx);
            }

            let Some(idx) = target_idx else {
                return json!({
                    "status": "no_target",
                    "code": "NO_LIVE_TARGET",
                    "action": "attack",
                    "actor": attacker_name,
                    "is_hit": false,
                    "is_success": false,
                    "damage": 0,
                    "attacks_made": 0,
                    "message": "Não há inimigos vivos na cena para atacar."
                });
            };
            {
                // Verifica se o atacante está Enfeitiçado (Charmed) pelo alvo
                if attacker_entity.is_charmed_by(&sc.participants[idx].name) {
                    return json!({
                        "status": "error",
                        "code": "CHARMED_BY_TARGET",
                        "action": "attack",
                        "actor": attacker_name,
                        "target": sc.participants[idx].name,
                        "is_hit": false,
                        "is_success": false,
                        "message": format!("{} está Enfeitiçado por {} e não pode atacá-lo.", attacker_name, sc.participants[idx].name)
                    });
                }

                let target_pos = sc.participants[idx].position.unwrap_or((45.0, 20.0));
                let dist_to_target = ((attacker_pos.0 - target_pos.0).powi(2)
                    + (attacker_pos.1 - target_pos.1).powi(2))
                .sqrt();

                let max_melee = if hint.contains("glaive")
                    || hint.contains("halberd")
                    || hint.contains("alabarda")
                    || hint.contains("pike")
                    || hint.contains("lance")
                {
                    10.5
                } else {
                    6.5
                };
                let max_spell_range = if action_id.contains("eldritch")
                    || action_id.contains("rajada")
                    || action_id.contains("fire_bolt")
                {
                    120.0
                } else if action_id.contains("touch") || action_id.contains("toque") {
                    5.0
                } else {
                    60.0
                };

                if is_melee && !is_spell && sc.participants[idx].position.is_some() {
                    if dist_to_target > max_melee {
                        return json!({
                            "status": "out_of_range",
                            "action": "attack",
                            "actor": attacker_name,
                            "target": sc.participants[idx].name,
                            "target_id": sc.participants[idx].id,
                            "is_hit": false,
                            "is_success": false,
                            "d20_roll": 0,
                            "modifier": 0,
                            "total_to_hit": 0,
                            "target_ac": sc.participants[idx].effective_armor_class().max(10),
                            "damage": 0,
                            "target_hp_remaining": sc.participants[idx].current_hp,
                            "target_max_hp": sc.participants[idx].max_hp.max(1),
                            "target_killed": false,
                            "message": format!("Alvo fora do alcance corpo a corpo ({:.0} ft > {:.0} ft). Aproxime-se primeiro!", dist_to_target, max_melee)
                        });
                    }
                }

                // Cobertura e Linha de Visão (SRD 5.1)
                let buildings = sc
                    .map_blueprint
                    .as_ref()
                    .map(|bp| bp.buildings.as_slice())
                    .unwrap_or(&[]);
                let cover_obstacles = scene_to_cover_obstacles(&sc.obstacles, buildings);
                let has_los = has_line_of_sight_obstacles(attacker_pos, target_pos, &cover_obstacles);
                let cover = evaluate_cover_from_obstacles(attacker_pos, target_pos, &cover_obstacles);
                if (!has_los || cover.blocks_direct_target()) && !is_dex_save_spell {
                    return json!({
                        "status": "blocked_by_cover",
                        "code": "TOTAL_COVER",
                        "action": "attack",
                        "actor": attacker_name,
                        "target": sc.participants[idx].name,
                        "target_id": sc.participants[idx].id,
                        "cover": "Total",
                        "has_los": has_los,
                        "is_hit": false,
                        "is_success": false,
                        "damage": 0,
                        "message": "Alvo possui Cobertura Total ou está fora da Linha de Visão."
                    });
                }

                // Consome espaço de magia para magias de ataque com círculo > 0 (Magic Missile, Chromatic Orb, Guiding Bolt, etc.)
                if is_spell {
                    let spell_slot_lvl = if is_magic_missile || is_chromatic {
                        1
                    } else {
                        get_spell_with_aliases(&action_id)
                            .or_else(|| get_spell_with_aliases(requested_target))
                            .map(|s| s.level)
                            .unwrap_or(0)
                    };
                    if spell_slot_lvl > 0 {
                        if let Err(msg) = Self::consume_sheet_spell_slot(
                            effective_store,
                            attacker_id,
                            attacker_name,
                            spell_slot_lvl,
                        ) {
                            return json!({
                                "status": "error",
                                "code": "NO_SPELL_SLOT",
                                "action": "attack",
                                "actor": attacker_name,
                                "is_hit": false,
                                "is_success": false,
                                "message": msg
                            });
                        }
                    }
                }

                let ally_within_5ft = sc.participants.iter().enumerate().any(|(i, p)| {
                    i != idx
                        && !p.is_hostile
                        && !p.is_dead
                        && p.current_hp > 0
                        && attacker_id_owned.as_deref() != Some(p.id.as_str())
                        && !p.has_condition("Paralyzed")
                        && !p.has_condition("Stunned")
                        && !p.has_condition("Unconscious")
                        && !p.has_condition("Incapacitated")
                        && !p.has_condition("Petrified")
                        && p.position
                            .map(|(ax, ay)| ((ax - target_pos.0).powi(2) + (ay - target_pos.1).powi(2)).sqrt() <= 6.5)
                            .unwrap_or(false)
                });

                let hostile_within_5ft = !is_melee
                    && sc.participants.iter().any(|p| {
                        p.is_hostile
                            && !p.is_dead
                            && p.current_hp > 0
                            && !p.has_condition("Paralyzed")
                            && !p.has_condition("Stunned")
                            && !p.has_condition("Unconscious")
                            && !p.has_condition("Incapacitated")
                            && !p.has_condition("Petrified")
                            && p.position
                                .map(|(hx, hy)| ((hx - attacker_pos.0).powi(2) + (hy - attacker_pos.1).powi(2)).sqrt() <= 6.5)
                                .unwrap_or(false)
                    });

                if attacker_is_hidden {
                    if let Some(ref aid) = attacker_id_owned {
                        if let Some(atk_p) = sc.participants.iter_mut().find(|p| &p.id == aid) {
                            atk_p.remove_condition("Hidden");
                        }
                    }
                }

                let is_small_race = sheet_race.contains("halfling")
                    || sheet_race.contains("gnome")
                    || sheet_race.contains("gnomo")
                    || sheet_race.contains("goblin")
                    || sheet_race.contains("kobold");
                let is_heavy_weapon = !is_spell
                    && (hint.contains("greataxe")
                        || hint.contains("machado grande")
                        || hint.contains("greatsword")
                        || hint.contains("espada larga")
                        || hint.contains("halberd")
                        || hint.contains("glaive")
                        || hint.contains("maul")
                        || hint.contains("heavy"));
                let normal_range = if hint.contains("longbow") || hint.contains("arco longo") {
                    150.0
                } else if hint.contains("shortbow") || hint.contains("arco curto") {
                    80.0
                } else if hint.contains("javelin") || hint.contains("azagaia") {
                    30.0
                } else {
                    120.0
                };
                let is_offhand = payload["is_offhand"].as_bool().unwrap_or(false)
                    || hint.contains("offhand")
                    || hint.contains("duas armas")
                    || hint.contains("mão secundária")
                    || hint.contains("mao secundaria");

                let cover_ac_bonus = if is_dex_save_spell
                    || (is_spell && has_spell_sniper && cover != Cover::Total)
                    || (!is_spell && !is_melee && has_sharpshooter && cover != Cover::Total)
                {
                    0
                } else {
                    cover.ac_bonus()
                };

                let enemy_ac = (if sc.participants[idx].effective_armor_class() > 0 {
                    sc.participants[idx].effective_armor_class()
                } else {
                    13
                }) + cover_ac_bonus;

                let is_rogue_actor = effective_class == "rogue" || effective_class == "ladino";
                let is_finesse_or_ranged = !is_spell
                    && (is_sneak
                        || !is_melee
                        || is_finesse_weapon
                        || is_rogue_actor);

                let rage_bonus_base = if attacker_is_raging
                    && is_melee
                    && !is_spell
                    && !used_dex_for_melee
                    && !hint.contains("shillelagh")
                    && !attacker_entity.is_wearing_heavy_armor()
                {
                    srd_rage_bonus(effective_level as u8)
                } else {
                    0
                };

                let dueling_bonus = if is_melee
                    && !is_spell
                    && !is_heavy_weapon
                    && !is_offhand
                    && fighting_style.contains("dueling")
                {
                    2
                } else {
                    0
                };
                let twf_style = fighting_style.contains("two_weapon")
                    || fighting_style.contains("two-weapon")
                    || fighting_style.contains("duas_armas");
                let gwf_style = is_heavy_weapon
                    && (fighting_style.contains("great_weapon")
                        || fighting_style.contains("great-weapon")
                        || fighting_style.contains("armas_grandes"));

                let mut num_attacks = if is_eldritch_blast {
                    cantrip_dice as u8
                } else if !is_spell && !is_offhand && !is_auto_hit {
                    srd_extra_attacks(&effective_class, effective_level as u8).max(1)
                } else {
                    1
                };
                let mut action_surge_used = false;
                if !is_spell
                    && !is_offhand
                    && !is_auto_hit
                    && payload["use_action_surge"].as_bool() == Some(true)
                    && attacker_entity.use_class_resource("action_surge").is_ok()
                {
                    num_attacks = num_attacks.saturating_mul(2);
                    action_surge_used = true;
                    if let Some(st) = effective_store {
                        if let Some(mut a_sheet) =
                            find_player_sheet(Some(st), attacker_id, attacker_name)
                        {
                            let rem = attacker_entity
                                .class_resources
                                .get("action_surge")
                                .map(|(c, _)| *c as i32)
                                .unwrap_or(0);
                            if let Some(ref mut dnd) = a_sheet.dnd_stats {
                                dnd.class_resources.insert("action_surge".to_string(), rem);
                            }
                            let _ = st.save_player_entity(&a_sheet);
                        }
                    }
                }

                let mut sneak_used = attacker_used_sneak;
                let mut total_damage = 0;
                let mut any_hit = false;
                let mut any_crit = false;
                let mut first_d20 = 0;
                let mut first_total_hit = 0;
                let mut first_is_fumble = false;
                let mut applied_rage_bonus = 0;
                let mut strike_logs: Vec<Value> = Vec::new();
                let mut cur_target_idx = idx;
                let mut cur_dist = dist_to_target;
                let mut cur_has_los = has_los;
                let mut cur_cover = cover;
                let mut cur_enemy_ac = enemy_ac;
                let mut cur_ally_within_5ft = ally_within_5ft;
                let mut damaged_targets: Vec<(usize, bool)> = Vec::new();

                for strike_i in 0..num_attacks {
                    if sc.participants[cur_target_idx].is_dead
                        || sc.participants[cur_target_idx].current_hp <= 0
                    {
                        let next_opt = sc
                            .participants
                            .iter()
                            .enumerate()
                            .filter(|(_, p)| {
                                if !p.is_hostile
                                    || p.is_dead
                                    || p.current_hp <= 0
                                    || attacker_id_owned.as_deref() == Some(p.id.as_str())
                                {
                                    return false;
                                }
                                if attacker_entity.is_charmed_by(&p.name) {
                                    return false;
                                }
                                let c_pos = p.position.unwrap_or((45.0, 20.0));
                                let d = ((attacker_pos.0 - c_pos.0).powi(2)
                                    + (attacker_pos.1 - c_pos.1).powi(2))
                                .sqrt();
                                if is_melee && !is_spell && p.position.is_some() && d > max_melee {
                                    return false;
                                }
                                if is_spell && p.position.is_some() && d > max_spell_range {
                                    return false;
                                }
                                if !is_dex_save_spell {
                                    let c_los = has_line_of_sight_obstacles(
                                        attacker_pos,
                                        c_pos,
                                        &cover_obstacles,
                                    );
                                    let c_cov = evaluate_cover_from_obstacles(
                                        attacker_pos,
                                        c_pos,
                                        &cover_obstacles,
                                    );
                                    if !c_los || c_cov.blocks_direct_target() {
                                        return false;
                                    }
                                }
                                true
                            })
                            .min_by(|(_, a), (_, b)| {
                                let (ax, ay) = a.position.unwrap_or((45.0, 20.0));
                                let (bx, by) = b.position.unwrap_or((45.0, 20.0));
                                let da =
                                    (ax - attacker_pos.0).powi(2) + (ay - attacker_pos.1).powi(2);
                                let db =
                                    (bx - attacker_pos.0).powi(2) + (by - attacker_pos.1).powi(2);
                                da.partial_cmp(&db).unwrap_or(std::cmp::Ordering::Equal)
                            })
                            .map(|(i, _)| i);

                        if let Some(next_i) = next_opt {
                            cur_target_idx = next_i;
                            let new_pos =
                                sc.participants[cur_target_idx].position.unwrap_or((45.0, 20.0));
                            cur_dist = ((attacker_pos.0 - new_pos.0).powi(2)
                                + (attacker_pos.1 - new_pos.1).powi(2))
                            .sqrt();
                            cur_has_los = has_line_of_sight_obstacles(
                                attacker_pos,
                                new_pos,
                                &cover_obstacles,
                            );
                            cur_cover = evaluate_cover_from_obstacles(
                                attacker_pos,
                                new_pos,
                                &cover_obstacles,
                            );
                            let cur_cov_bonus = if is_dex_save_spell
                                || (is_spell && has_spell_sniper && cur_cover != Cover::Total)
                                || (!is_spell
                                    && !is_melee
                                    && has_sharpshooter
                                    && cur_cover != Cover::Total)
                            {
                                0
                            } else {
                                cur_cover.ac_bonus()
                            };
                            cur_enemy_ac = (if sc.participants[cur_target_idx].effective_armor_class() > 0 {
                                sc.participants[cur_target_idx].effective_armor_class()
                            } else {
                                13
                            }) + cur_cov_bonus;
                            cur_ally_within_5ft =
                                sc.participants.iter().enumerate().any(|(i, p)| {
                                    i != cur_target_idx
                                        && !p.is_hostile
                                        && !p.is_dead
                                        && p.current_hp > 0
                                        && attacker_id_owned.as_deref() != Some(p.id.as_str())
                                        && !p.has_condition("Paralyzed")
                                        && !p.has_condition("Stunned")
                                        && !p.has_condition("Unconscious")
                                        && !p.has_condition("Incapacitated")
                                        && !p.has_condition("Petrified")
                                        && p.position
                                            .map(|(ax, ay)| {
                                                ((ax - new_pos.0).powi(2)
                                                    + (ay - new_pos.1).powi(2))
                                                .sqrt()
                                                    <= 6.5
                                            })
                                            .unwrap_or(false)
                                });
                        } else {
                            break;
                        }
                    }

                    let cur_para = sc.participants[cur_target_idx].has_condition("Paralyzed")
                        || sc.participants[cur_target_idx].has_condition("Unconscious")
                        || sc.participants[cur_target_idx].has_condition("Petrified");
                    let cur_adv_cond = cur_para
                        || sc.participants[cur_target_idx].has_condition("Blinded")
                        || sc.participants[cur_target_idx].has_condition("Stunned")
                        || sc.participants[cur_target_idx].has_condition("Restrained");
                    let cur_prone = sc.participants[cur_target_idx].has_condition("Prone");
                    let cur_invis = sc.participants[cur_target_idx].has_condition("Invisible");
                    let cur_help = sc.participants[cur_target_idx].has_condition("Helped");
                    if cur_help {
                        sc.participants[cur_target_idx].remove_condition("Helped");
                    }
                    let strike_hidden = strike_i == 0 && attacker_is_hidden;
                    let cur_adv = cur_help
                        || strike_hidden
                        || attacker_is_invisible
                        || cur_adv_cond
                        || (cur_prone && is_melee && cur_dist <= 6.5);
                    let cur_long_range =
                        !is_melee && !is_spell && !has_sharpshooter && cur_dist > normal_range;
                    let cur_disadv = attacker_is_disadvantaged_cond
                        || cur_invis
                        || (is_small_race && is_heavy_weapon)
                        || cur_long_range
                        || hostile_within_5ft
                        || (cur_prone && !is_melee);
                    let cur_final_mode = crate::rules::checks::resolve_check_mode(
                        DiceMode::Normal,
                        cur_adv,
                        cur_disadv,
                    );

                    let tgt_shield = sc.participants[cur_target_idx].has_condition("ShieldSpell");
                    let tgt_raging = sc.participants[cur_target_idx].has_condition("Raging");
                    let tgt_petrified = sc.participants[cur_target_idx].has_condition("Petrified");
                    let tgt_para_uncon = cur_para;

                    let (d20, mut is_crit, is_fumble, total_hit, is_hit) = if is_dex_save_spell {
                        let spell_dc = 8 + prof_bonus + stat_mod;
                        let auto_fail = sc.participants[cur_target_idx].has_condition("Paralyzed")
                            || sc.participants[cur_target_idx].has_condition("Stunned")
                            || sc.participants[cur_target_idx].has_condition("Unconscious")
                            || tgt_petrified;
                        let save_roll: i32 = if auto_fail {
                            1
                        } else if sc.participants[cur_target_idx].has_condition("Restrained") {
                            crate::dice::roll_die(20).min(crate::dice::roll_die(20))
                        } else {
                            crate::dice::roll_die(20)
                        };
                        let aura = Self::paladin_aura_bonus(
                            Some(sc),
                            sc.participants[cur_target_idx].position,
                            sc.participants[cur_target_idx].is_hostile,
                            effective_store,
                        );
                        let base_save_mod: i32 = if sc.participants[cur_target_idx].is_player {
                            let (tgt_ent, _, _, _) = Self::hydrate_entity(
                                &sc.participants[cur_target_idx].name,
                                Some(&sc.participants[cur_target_idx].id),
                                effective_store,
                                None,
                            );
                            let ab_m =
                                tgt_ent.effective_ability_score(Ability::Dexterity).modifier()
                                    as i32;
                            let prof = if tgt_ent.is_saving_throw_proficient(Ability::Dexterity) {
                                tgt_ent.proficiency_bonus()
                            } else {
                                0
                            };
                            ab_m + prof
                        } else if let Some(ws) = sc.participants[cur_target_idx].get_wild_shape() {
                            (ws.dex_score as i32 - 10).div_euclid(2)
                        } else if let Some(st) = effective_store {
                            if let Ok(Some(w_sheet)) =
                                st.get_world_entity(&sc.participants[cur_target_idx].id)
                            {
                                w_sheet
                                    .dnd_stats
                                    .as_ref()
                                    .and_then(|d| d.ability_scores.get("DEX"))
                                    .map(|&s| (s - 10).div_euclid(2))
                                    .unwrap_or(1)
                            } else {
                                1
                            }
                        } else {
                            1
                        };
                        let save_mod: i32 = if auto_fail { -99 } else { base_save_mod + aura };
                        let save_total = if save_mod < -50 { 0 } else { save_roll + save_mod };
                        let failed_save = auto_fail || save_total < spell_dc;
                        (save_roll, false, false, save_total, failed_save)
                    } else if is_magic_missile && tgt_shield {
                        // Shield bloqueia Mísseis Mágicos completamente (SRD 5.1)
                        (20, false, false, 0, false)
                    } else {
                        let d20: i32 = if is_auto_hit {
                            20
                        } else if cur_final_mode == DiceMode::Advantage {
                            crate::dice::roll_die(20).max(crate::dice::roll_die(20))
                        } else if cur_final_mode == DiceMode::Disadvantage {
                            crate::dice::roll_die(20).min(crate::dice::roll_die(20))
                        } else {
                            crate::dice::roll_die(20)
                        };
                        let is_crit = !is_auto_hit && d20 == 20;
                        let is_fumble = !is_auto_hit && d20 == 1;
                        let total_hit = if is_auto_hit { 99 } else { d20 + atk_mod };
                        let is_hit =
                            is_auto_hit || (!is_fumble && (is_crit || total_hit >= cur_enemy_ac));
                        (d20, is_crit, is_fumble, total_hit, is_hit)
                    };

                    if strike_i == 0 {
                        first_d20 = d20;
                        first_total_hit = total_hit;
                        first_is_fumble = is_fumble;
                    }

                    if is_hit && is_melee && !is_spell && cur_dist <= 6.5 && tgt_para_uncon {
                        is_crit = true;
                    }

                    let apply_sneak = is_hit
                        && !sneak_used
                        && is_finesse_or_ranged
                        && cur_final_mode != DiceMode::Disadvantage
                        && (cur_final_mode == DiceMode::Advantage || cur_ally_within_5ft)
                        && is_rogue_actor;

                    let mut strike_dmg = if is_hit {
                        let crit_mult = if is_crit { 2 } else { 1 };
                        let mut roll_sum = 0;
                        for _ in 0..(dice_qty * crit_mult) {
                            let mut r = crate::dice::roll_die(die_sides);
                            if gwf_style && (r == 1 || r == 2) {
                                r = crate::dice::roll_die(die_sides);
                            }
                            roll_sum += r + flat_bonus_per_die;
                        }
                        if apply_sneak {
                            for _ in 0..(sneak_dice * crit_mult) {
                                roll_sum += crate::dice::roll_die(6);
                            }
                        }
                        if is_eldritch_blast && has_agonizing_blast {
                            roll_sum += cha_mod.max(0);
                        }
                        // Divine Smite (Paladino nv. 2+)
                        if (effective_class == "paladin" || effective_class == "paladino")
                            && effective_level >= 2
                            && is_melee
                            && !is_spell
                            && (hint.contains("smite") || payload["divine_smite_slot"].as_u64().is_some())
                        {
                            let smite_slot = payload["divine_smite_slot"]
                                .as_u64()
                                .map(|v| (v as u8).clamp(1, 5))
                                .unwrap_or(1);
                            if Self::consume_sheet_spell_slot(
                                effective_store,
                                attacker_id,
                                attacker_name,
                                smite_slot,
                            )
                            .is_ok()
                            {
                                let smite_dice = (1 + smite_slot as i32).min(5) * crit_mult;
                                for _ in 0..smite_dice {
                                    roll_sum += crate::dice::roll_die(8);
                                }
                            }
                        }
                        let dmg_stat = if is_spell
                            || is_auto_hit
                            || (is_offhand && stat_mod > 0 && !twf_style)
                        {
                            0
                        } else {
                            stat_mod
                        };
                        let rb = rage_bonus_base;
                        if rb > 0 {
                            applied_rage_bonus = rb;
                        }
                        let mut raw = (roll_sum + dmg_stat + rb + dueling_bonus).max(1);
                        if (tgt_raging && !is_spell) || tgt_petrified {
                            raw /= 2;
                        }
                        if !is_dex_save_spell
                            && !is_auto_hit
                            && sc.participants[cur_target_idx].has_condition("UncannyDodgeReady")
                        {
                            raw /= 2;
                            sc.participants[cur_target_idx].remove_condition("UncannyDodgeReady");
                        }
                        raw
                    } else {
                        0
                    };

                    if apply_sneak {
                        sneak_used = true;
                        if let Some(ref aid) = attacker_id_owned {
                            if let Some(atk_p) = sc.participants.iter_mut().find(|p| &p.id == aid) {
                                atk_p.add_condition("SneakUsedThisTurn");
                            }
                        }
                    }

                    if is_hit {
                        any_hit = true;
                        if is_crit {
                            any_crit = true;
                        }
                        total_damage += strike_dmg;
                        let mut strike_conc_broken = false;
                        let enemy_aura = Self::paladin_aura_bonus(
                            Some(sc),
                            sc.participants[cur_target_idx].position,
                            sc.participants[cur_target_idx].is_hostile,
                            effective_store,
                        );
                        let enemy = &mut sc.participants[cur_target_idx];
                        let prev_hp = enemy.current_hp;
                        let (abs, ws_res) = enemy.apply_damage_with_wild_shape(strike_dmg);
                        let unabs = (strike_dmg - abs).max(0);
                        if unabs > 0 && enemy.get_concentration().is_some() {
                            if enemy.current_hp == 0 {
                                enemy.clear_concentration();
                                strike_conc_broken = true;
                            } else {
                                let (mut e_ent, _, _, _) = if enemy.is_player {
                                    Self::hydrate_entity(&enemy.name, Some(&enemy.id), effective_store, None)
                                } else {
                                    (Self::create_default_entity(&enemy.name), None, String::new(), 1)
                                };
                                e_ent.active_concentration = enemy.get_concentration().map(|sp| {
                                    crate::rules::spells::spellcaster::ActiveConcentration {
                                        spell_name: sp,
                                        spell_level: 1,
                                    }
                                });
                                e_ent.current_hp = enemy.current_hp.max(1);
                                let dc = (unabs / 2).max(10);
                                if let Some(res) = e_ent.check_concentration_on_damage_with_mode(unabs, false, false) {
                                    if res.roll_result.total + enemy_aura < dc {
                                        enemy.clear_concentration();
                                        strike_conc_broken = true;
                                    }
                                }
                            }
                        }
                        if enemy.current_hp <= 0 {
                            enemy.current_hp = 0;
                            enemy.remove_condition("Raging");
                            if enemy.is_player {
                                if ws_res.overflow_damage - prev_hp >= enemy.max_hp.max(1) {
                                    enemy.is_dead = true;
                                } else {
                                    enemy.add_condition("Unconscious");
                                }
                            } else {
                                enemy.is_dead = true;
                            }
                        }
                        if let Some(entry) =
                            damaged_targets.iter_mut().find(|(ti, _)| *ti == cur_target_idx)
                        {
                            entry.1 = entry.1 || strike_conc_broken;
                        } else {
                            damaged_targets.push((cur_target_idx, strike_conc_broken));
                        }
                        if strike_dmg == 0 && (tgt_raging || tgt_petrified) {
                            strike_dmg = 0;
                        }
                    }

                    strike_logs.push(json!({
                        "strike": strike_i + 1,
                        "target": sc.participants[cur_target_idx].name,
                        "target_id": sc.participants[cur_target_idx].id,
                        "d20_roll": d20,
                        "total_to_hit": total_hit,
                        "is_hit": is_hit,
                        "is_critical": is_crit,
                        "is_critical_fail": is_fumble,
                        "damage": strike_dmg
                    }));
                }

                if let Some(st) = effective_store {
                    for &(t_idx, t_conc_broken) in &damaged_targets {
                        let t_part = &sc.participants[t_idx];
                        if t_part.is_player {
                            if let Some(mut p_sheet) =
                                find_player_sheet(Some(st), Some(&t_part.id), &t_part.name)
                            {
                                if let Some(ref mut dnd) = p_sheet.dnd_stats {
                                    dnd.current_hp = t_part.current_hp.clamp(0, dnd.max_hp.max(1));
                                    if t_conc_broken || t_part.current_hp == 0 {
                                        dnd.conditions.retain(|c| !c.starts_with("Concentrating:"));
                                    }
                                    if t_part.current_hp == 0 {
                                        dnd.conditions.retain(|c| !c.eq_ignore_ascii_case("Raging"));
                                        if !t_part.is_dead
                                            && !dnd
                                                .conditions
                                                .iter()
                                                .any(|c| c.eq_ignore_ascii_case("Unconscious"))
                                        {
                                            dnd.conditions.push("Unconscious".to_string());
                                        }
                                    }
                                }
                                if t_part.is_dead {
                                    p_sheet
                                        .custom_flags
                                        .insert("is_dead".to_string(), json!(true));
                                }
                                let _ = st.save_player_entity(&p_sheet);
                            }
                        } else if let Ok(Some(mut w_sheet)) = st.get_world_entity(&t_part.id) {
                            if let Some(ref mut dnd) = w_sheet.dnd_stats {
                                dnd.current_hp = t_part.current_hp.max(0);
                            }
                            let _ = st.save_world_entity(&w_sheet);
                        }
                    }
                }

                let enemy = &sc.participants[cur_target_idx];
                let enemy_id = enemy.id.clone();
                let enemy_name = enemy.name.clone();
                let enemy_hp_remaining = enemy.current_hp;
                let enemy_max_hp = enemy.max_hp.max(1);
                let enemy_killed = enemy.is_dead;

                let weapon_die_str = if is_eldritch_blast {
                    format!("{}x 1d10", cantrip_dice)
                } else {
                    format!("{}d{}", dice_qty, die_sides)
                };

                return json!({
                    "status": "success",
                    "action": "attack",
                    "attacker": attacker_name,
                    "target": enemy_name,
                    "target_id": enemy_id,
                    "d20_roll": first_d20,
                    "modifier": atk_mod,
                    "total_to_hit": first_total_hit,
                    "total": first_total_hit,
                    "target_ac": cur_enemy_ac,
                    "dc": cur_enemy_ac,
                    "cover": format!("{:?}", cur_cover),
                    "has_los": cur_has_los,
                    "is_hit": any_hit,
                    "is_success": any_hit,
                    "is_critical": any_crit,
                    "is_critical_fail": first_is_fumble,
                    "damage": total_damage,
                    "rage_bonus": applied_rage_bonus,
                    "action_surge_used": action_surge_used,
                    "weapon_die": weapon_die_str,
                    "attacks_made": strike_logs.len(),
                    "attacks": strike_logs,
                    "target_hp_remaining": enemy_hp_remaining,
                    "target_max_hp": enemy_max_hp,
                    "target_killed": enemy_killed
                });
            }
        }

        // Fallback quando não há LivingScene ativa (ex: testes unitários isolados)
        let target_name = if requested_target.is_empty() { "Alvo" } else { requested_target };
        let mut attacker = Self::create_default_entity(attacker_name);
        let mut target = Self::create_default_entity(target_name);

        let dagger = EquipmentRegistry::get_weapon("dagger").unwrap_or_else(|| {
            crate::rules::equipment::weapons::Weapon::new(
                "dagger",
                "Adaga",
                crate::rules::equipment::weapons::WeaponCategory::SimpleMelee,
                "1d4",
                crate::rules::equipment::weapons::DamageType::Piercing,
                2,
                1,
                vec![],
            )
        });

        let attack_result: AttackResult = resolve_attack(
            &mut attacker,
            &mut target,
            &dagger,
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );

        json!({
            "status": "success",
            "action": "attack",
            "attacker": attacker_name,
            "target": target_name,
            "target_id": "target_default",
            "d20_roll": attack_result.attack_roll.selected_roll,
            "modifier": attack_result.attack_roll.modifier,
            "total_to_hit": attack_result.attack_roll.total,
            "total": attack_result.attack_roll.total,
            "target_ac": attack_result.target_ac,
            "dc": attack_result.target_ac,
            "is_hit": attack_result.is_hit,
            "is_success": attack_result.is_hit,
            "is_critical": attack_result.is_critical_hit,
            "is_critical_fail": attack_result.attack_roll.is_critical_fail,
            "damage": attack_result.final_damage,
            "target_hp_remaining": target.current_hp,
            "target_max_hp": target.base_max_hp,
            "target_killed": target.current_hp <= 0
        })
    }
}

#[cfg(test)]
mod tests {
    use super::RulesResolver;
    use crate::narrative::entity_store::{EntityDndStats, EntityStore, EntityType, WorldEntitySheet};
    use crate::narrative::living_scene::{ActionsBudget, LivingScene, ObstacleType, SceneObstacle, TurnParticipant};
    use crate::state::CampaignState;
    use serde_json::json;
    use std::collections::HashMap;

    struct TempDirGuard(std::path::PathBuf);
    impl TempDirGuard {
        fn new(prefix: &str) -> Self {
            let dir = std::env::temp_dir().join(format!("{}_{}", prefix, uuid::Uuid::new_v4()));
            std::fs::create_dir_all(&dir).unwrap();
            Self(dir)
        }
    }
    impl Drop for TempDirGuard {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }

    fn make_wizard_sheet(id: &str, name: &str, level: u8, slot1: u8, slot3: u8) -> WorldEntitySheet {
        let mut scores = HashMap::new();
        scores.insert("STR".to_string(), 8);
        scores.insert("DEX".to_string(), 14);
        scores.insert("CON".to_string(), 14);
        scores.insert("INT".to_string(), 18);
        scores.insert("WIS".to_string(), 12);
        scores.insert("CHA".to_string(), 10);
        let mut slots = HashMap::new();
        if slot1 > 0 {
            slots.insert(1, slot1);
        }
        if slot3 > 0 {
            slots.insert(3, slot3);
        }
        let mut sheet = WorldEntitySheet::new(id, name, EntityType::Player, "Mago");
        sheet.custom_flags.insert("class_name".to_string(), json!("Wizard"));
        sheet.custom_flags.insert("level".to_string(), json!(level));
        sheet.dnd_stats = Some(EntityDndStats {
            armor_class: 12,
            max_hp: 20,
            current_hp: 20,
            temporary_hp: 0,
            ability_scores: scores,
            proficiencies: vec!["Arcana".to_string()],
            spell_slots_total: slots,
            spell_slots_used: HashMap::new(),
            conditions: vec![],
            class_resources: HashMap::new(),
        });
        sheet
    }

    #[test]
    fn test_keyword_target_scoring_greataxe_and_rage_bonus() {
        let mut camp = CampaignState::with_id_and_room("camp_r1", "R001");
        let mut scene = LivingScene::new(
            "camp_r1",
            "Salão",
            "Palácio",
            1,
            vec![],
            vec![
                TurnParticipant {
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
                    position: Some((20.0, 15.0)),
                    token_role: Some("barbarian".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec!["Raging".to_string()],
                },
                TurnParticipant {
                    id: "npc_close".to_string(),
                    name: "Capangas da Facção Sanguinária".to_string(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 8,
                    initiative_roll: 8,
                    initiative_modifier: 0,
                    current_hp: 20,
                    max_hp: 20,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((22.0, 15.0)),
                    token_role: Some("Inimigo".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
                TurnParticipant {
                    id: "npc_sniper".to_string(),
                    name: "Atirador Encapuzado do Mezanino".to_string(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 11,
                    initiative_roll: 10,
                    initiative_modifier: 1,
                    current_hp: 20,
                    max_hp: 20,
                    armor_class: 5,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((25.0, 15.0)),
                    token_role: Some("Inimigo".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
            ],
        );

        let payload = json!({
            "action": "attack",
            "actor": "Clausemberg",
            "actor_id": "hero_1",
            "action_id": "barbarian_greataxe_attack",
            "target": "Ataque ao atirador encapuzado",
            "is_spell": false
        });

        let mut hit = false;
        for _ in 0..5 {
            scene.participants[2].current_hp = 20;
            scene.participants[2].is_dead = false;
            let res = RulesResolver::resolve_with_scene(&payload, &mut camp, Some(&mut scene), None);
            assert_eq!(res["target_id"].as_str(), Some("npc_sniper"));
            assert_eq!(res["weapon_die"].as_str(), Some("1d12"));
            if res["is_hit"].as_bool() == Some(true) {
                hit = true;
                assert_eq!(res["rage_bonus"].as_i64(), Some(2));
                assert!(res["damage"].as_i64().unwrap() >= 4);
                break;
            }
        }
        assert!(hit);
    }

    #[test]
    fn test_magic_missile_auto_hits_regardless_of_ac() {
        let guard = TempDirGuard::new("rpg_mm_test");
        let store = EntityStore::new(&guard.0).unwrap();
        let wiz = make_wizard_sheet("wiz_1", "Eldrin", 1, 2, 0);
        store.save_player_entity(&wiz).unwrap();

        let mut camp = CampaignState::with_id_and_room("camp_r2", "R002");
        let mut scene = LivingScene::new(
            "camp_r2",
            "Torre",
            "Salão",
            1,
            vec![],
            vec![
                TurnParticipant {
                    id: "wiz_1".to_string(),
                    name: "Eldrin".to_string(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 14,
                    initiative_roll: 12,
                    initiative_modifier: 2,
                    current_hp: 8,
                    max_hp: 8,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((10.0, 10.0)),
                    token_role: Some("wizard".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
                TurnParticipant {
                    id: "npc_1".to_string(),
                    name: "Cavaleiro Encouraçado".to_string(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 10,
                    initiative_roll: 10,
                    initiative_modifier: 0,
                    current_hp: 30,
                    max_hp: 30,
                    armor_class: 30,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((30.0, 10.0)),
                    token_role: Some("Inimigo".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
            ],
        );

        let payload = json!({
            "action": "attack",
            "actor": "Eldrin",
            "actor_id": "wiz_1",
            "action_id": "wizard_magic_missile_spell",
            "target": "Cavaleiro Encouraçado",
            "is_spell": true
        });
        let res = RulesResolver::resolve_with_scene(&payload, &mut camp, Some(&mut scene), Some(&store));
        assert_eq!(res["is_hit"].as_bool(), Some(true));
        assert_eq!(res["weapon_die"].as_str(), Some("3d4"));
        let dmg = res["damage"].as_i64().unwrap();
        assert!((6..=15).contains(&dmg));
        // Confirma consumo persistido na pasta players/ (e NÃO world/)
        let saved = store.get_player_entity("wiz_1").unwrap().unwrap();
        assert_eq!(saved.dnd_stats.unwrap().spell_slots_used.get(&1).copied(), Some(1));
        assert!(store.get_world_entity("wiz_1").unwrap().is_none());
    }

    #[test]
    fn test_live_resolver_wired_potion_grapple_aoe_shield_paralyzed_and_rest() {
        crate::dice::clear_test_rolls();
        let guard = TempDirGuard::new("rpg_live_wire");
        let store = EntityStore::new(&guard.0).unwrap();
        let mut rogue_sheet = make_wizard_sheet("hero_1", "Althair", 1, 0, 1);
        rogue_sheet.custom_flags.insert("class_name".to_string(), json!("Rogue"));
        store.save_player_entity(&rogue_sheet).unwrap();

        let mut camp = CampaignState::with_id_and_room("camp_live_wire", "LW01");
        let mut scene = LivingScene::new(
            "camp_live_wire",
            "Arena Live",
            "Combate",
            1,
            vec![],
            vec![
                TurnParticipant {
                    id: "hero_1".to_string(),
                    name: "Althair".to_string(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 15,
                    initiative_roll: 15,
                    initiative_modifier: 0,
                    current_hp: 10,
                    max_hp: 25,
                    armor_class: 15,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((10.0, 10.0)),
                    token_role: Some("rogue".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
                TurnParticipant {
                    id: "ally_1".to_string(),
                    name: "Vane".to_string(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 12,
                    initiative_roll: 12,
                    initiative_modifier: 0,
                    current_hp: 20,
                    max_hp: 20,
                    armor_class: 14,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((15.0, 10.0)),
                    token_role: Some("fighter".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
                TurnParticipant {
                    id: "gob_1".to_string(),
                    name: "Goblin Líder".to_string(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 10,
                    initiative_roll: 10,
                    initiative_modifier: 0,
                    current_hp: 40,
                    max_hp: 40,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((14.0, 10.0)),
                    token_role: Some("Inimigo".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec!["ShieldSpell".to_string()],
                },
            ],
        );
        scene.in_combat = true;

        // 1. Poção de Cura (2d4+2)
        crate::dice::push_test_rolls(&[3, 4]);
        let pot = RulesResolver::resolve_with_scene(
            &json!({ "action": "potion", "actor": "Althair", "actor_id": "hero_1" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(pot["heal_amount"].as_i64(), Some(9));
        assert_eq!(scene.participants[0].current_hp, 19);

        // 2. ShieldSpell (+5 CA => CA 17) faz 12+4=16 errar!
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[12]);
        let miss_shield = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Althair",
                "actor_id": "hero_1",
                "action_id": "rogue_dagger",
                "target": "Goblin Líder"
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(miss_shield["target_ac"].as_i64(), Some(17));
        assert_eq!(miss_shield["is_hit"].as_bool(), Some(false));

        // 3. Paralyzed garante Adv + auto-crítico + aliado Vane a 5ft habilita Sneak (1x/turno)
        scene.participants[2].remove_condition("ShieldSpell");
        scene.participants[2].add_condition("Paralyzed");
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[3, 14, 2, 3, 5, 6]); // Adv escolhe 14 -> crit 2d4(2+3)+2d6(5+6)+mod(2)=18
        let crit_para = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Althair",
                "actor_id": "hero_1",
                "action_id": "rogue_sneak",
                "target": "Goblin Líder"
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(crit_para["is_critical"].as_bool(), Some(true));
        assert_eq!(crit_para["damage"].as_i64(), Some(18));
        assert!(scene.participants[0].has_condition("SneakUsedThisTurn"));

        // 4. Descanso longo interrompido por combate ativo
        let rest_fail = RulesResolver::resolve_with_scene(
            &json!({ "action": "long_rest" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(rest_fail["status"].as_str(), Some("interrupted"));

        // 5. AoE (Bola de Fogo) atinge goblin e Vane (fogo amigo)
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[2; 16]);
        let aoe = RulesResolver::resolve_with_scene(
            &json!({ "action": "aoe_spell", "actor": "Althair", "actor_id": "hero_1", "spell": "Bola de Fogo" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(aoe["status"].as_str(), Some("success"));
        assert!(aoe["targets"].as_array().unwrap().len() >= 2);
        crate::dice::clear_test_rolls();
    }

    #[test]
    fn test_resolver_m2_slots_eb_cover_rest_and_features() {
        crate::dice::clear_test_rolls();
        let guard = TempDirGuard::new("rpg_m2_res");
        let store = EntityStore::new(&guard.0).unwrap();

        // 1. Sem ficha ou com 0/0 slots bloqueia estritamente
        assert!(RulesResolver::consume_sheet_spell_slot(None, Some("x"), "X", 1).is_err());
        let fighter_sheet = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Fighter")),
                ("level".to_string(), json!(5)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 40,
                current_hp: 20,
                class_resources: HashMap::from([("second_wind".to_string(), 1)]),
                ..Default::default()
            }),
            ..WorldEntitySheet::new("f1", "Valeros", EntityType::Player, "Guerreiro")
        };
        store.save_player_entity(&fighter_sheet).unwrap();
        assert!(RulesResolver::consume_sheet_spell_slot(Some(&store), Some("f1"), "Valeros", 1).is_err());

        // 2. Second Wind usa recurso de classe (não consome slot, cura 1d10+5, bloqueia na 2ª tentativa)
        let mut camp = CampaignState::with_id_and_room("camp_m2", "M2R");
        let mut scene = LivingScene::new(
            "camp_m2",
            "Arena M2",
            "Pátio",
            1,
            vec![],
            vec![
                TurnParticipant {
                    id: "f1".to_string(),
                    name: "Valeros".to_string(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 15,
                    initiative_roll: 15,
                    initiative_modifier: 0,
                    current_hp: 20,
                    max_hp: 40,
                    armor_class: 18,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((10.0, 10.0)),
                    token_role: Some("Fighter".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec!["Maldição de Shagrilá".to_string()],
                },
                TurnParticipant {
                    id: "w1".to_string(),
                    name: "Malakor".to_string(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 14,
                    initiative_roll: 14,
                    initiative_modifier: 0,
                    current_hp: 25,
                    max_hp: 25,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((10.0, 15.0)),
                    token_role: Some("Warlock".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
                TurnParticipant {
                    id: "npc_1".to_string(),
                    name: "Orc".to_string(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 10,
                    initiative_roll: 10,
                    initiative_modifier: 0,
                    current_hp: 60,
                    max_hp: 60,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((30.0, 10.0)),
                    token_role: Some("Inimigo".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
            ],
        );
        scene.obstacles.push(SceneObstacle {
            id: "wall_1".to_string(),
            name: "Muro Baixo".to_string(),
            x: 20,
            y: 8,
            radius_ft: 5,
            obstacle_type: ObstacleType::Cover,
            mechanical_effect: "+2 CA (Cobertura Parcial)".to_string(),
            blocks_movement: true,
            blocks_sight: false,
            cover: Some("half".to_string()),
            asset_id: None,
        });

        let sw = RulesResolver::resolve_with_scene(
            &json!({ "action": "second_wind", "actor": "Valeros", "actor_id": "f1" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(sw["status"].as_str(), Some("success"));
        assert!(sw["heal_amount"].as_i64().unwrap() >= 6);
        let sw2 = RulesResolver::resolve_with_scene(
            &json!({ "action": "second_wind", "actor": "Valeros", "actor_id": "f1" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(sw2["code"].as_str(), Some("NO_CLASS_RESOURCE"));

        // 3. Eldritch Blast Nv.5 dispara 2 feixes independentes de 1d10 e Cobertura Meia soma +2 CA
        let warlock_sheet = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Warlock")),
                ("level".to_string(), json!(5)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 25,
                current_hp: 25,
                spell_slots_total: HashMap::from([(3, 2)]),
                ..Default::default()
            }),
            ..WorldEntitySheet::new("w1", "Malakor", EntityType::Player, "Bruxo")
        };
        store.save_player_entity(&warlock_sheet).unwrap();

        let eb = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Malakor",
                "actor_id": "w1",
                "action_id": "warlock_eldritch_blast",
                "target": "Orc",
                "is_spell": true
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(eb["weapon_die"].as_str(), Some("2x 1d10"));
        assert_eq!(eb["attacks_made"].as_i64(), Some(2));
        assert_eq!(eb["target_ac"].as_i64(), Some(14)); // 12 + 2 Half Cover

        // 4. Descanso curto recupera Second Wind; Descanso longo preserva Maldição de Shagrilá
        let sr = RulesResolver::resolve_with_scene(
            &json!({ "action": "short_rest" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(sr["status"].as_str(), Some("success"));
        let val_after_sr = store.get_player_entity("f1").unwrap().unwrap();
        assert_eq!(val_after_sr.dnd_stats.unwrap().class_resources.get("second_wind").copied(), Some(1));

        scene.in_combat = false;
        let lr = RulesResolver::resolve_with_scene(
            &json!({ "action": "long_rest" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(lr["status"].as_str(), Some("success"));
        assert!(scene.participants[0].has_condition("Maldição de Shagrilá"));
    }

    #[test]
    fn test_m2_r2_spell_cast_slots_prevalidation_conc_shield_and_same_target() {
        crate::dice::clear_test_rolls();
        let guard = TempDirGuard::new("rpg_m2_r2_spell");
        let store = EntityStore::new(&guard.0).unwrap();

        // 1. Cleric with 2 level-1 slots casts Cure Wounds twice -> used == 2 on disk; 3rd -> NO_SPELL_SLOT + action == cast_spell
        let cleric = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Cleric")),
                ("level".to_string(), json!(3)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 100,
                current_hp: 80,
                ability_scores: HashMap::from([
                    ("CON".to_string(), 10),
                    ("WIS".to_string(), 16),
                ]),
                spell_slots_total: HashMap::from([(1, 2), (5, 1)]),
                conditions: vec!["Concentrating:Bless".to_string()],
                ..Default::default()
            }),
            ..WorldEntitySheet::new("cl_1", "ClericName", EntityType::Player, "Clérigo")
        };
        store.save_player_entity(&cleric).unwrap();

        let warrior = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Fighter")),
                ("level".to_string(), json!(3)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 30,
                current_hp: 10,
                ..Default::default()
            }),
            ..WorldEntitySheet::new("war_1", "WarriorName", EntityType::Player, "Guerreiro")
        };
        store.save_player_entity(&warrior).unwrap();

        let wizard = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Wizard")),
                ("level".to_string(), json!(3)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 20,
                current_hp: 20,
                spell_slots_total: HashMap::from([(1, 2), (2, 1)]),
                ..Default::default()
            }),
            ..WorldEntitySheet::new("wiz_1", "Gale", EntityType::Player, "Mago")
        };
        store.save_player_entity(&wizard).unwrap();

        let mut camp = CampaignState::with_id_and_room("camp_r2_sp", "R2SP");
        let mut scene = LivingScene::new(
            "camp_r2_sp",
            "Templo",
            "Santuário",
            1,
            vec![],
            vec![
                TurnParticipant {
                    id: "cl_1".into(),
                    name: "ClericName".into(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 15,
                    initiative_roll: 15,
                    initiative_modifier: 0,
                    current_hp: 80,
                    max_hp: 100,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((10.0, 10.0)),
                    token_role: Some("Cleric".into()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec!["Concentrating:Bless".into()],
                },
                TurnParticipant {
                    id: "war_1".into(),
                    name: "WarriorName".into(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 14,
                    initiative_roll: 14,
                    initiative_modifier: 0,
                    current_hp: 10,
                    max_hp: 30,
                    armor_class: 16,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((15.0, 10.0)),
                    token_role: Some("Fighter".into()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
                TurnParticipant {
                    id: "wiz_1".into(),
                    name: "Gale".into(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 13,
                    initiative_roll: 13,
                    initiative_modifier: 0,
                    current_hp: 20,
                    max_hp: 20,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((10.0, 15.0)),
                    token_role: Some("Wizard".into()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec!["CharmedBy:Goblin".into()],
                },
                TurnParticipant {
                    id: "gob_1".into(),
                    name: "Goblin".into(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 10,
                    initiative_roll: 10,
                    initiative_modifier: 0,
                    current_hp: 30,
                    max_hp: 30,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((20.0, 10.0)),
                    token_role: Some("Goblin".into()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
            ],
        );

        // Name-only Cure Wounds on WarriorName (!same_target when both IDs are None)
        crate::dice::push_test_rolls(&[5]);
        let cw1 = RulesResolver::resolve_with_scene(
            &json!({ "action": "cast_spell", "actor": "ClericName", "target": "WarriorName", "spell": "Cure Wounds" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(cw1["status"].as_str(), Some("success"));
        let war_after = store.get_player_entity("war_1").unwrap().unwrap();
        assert!(war_after.dnd_stats.as_ref().unwrap().current_hp > 10);

        // 2nd Cure Wounds on self
        crate::dice::push_test_rolls(&[4]);
        let cw2 = RulesResolver::resolve_with_scene(
            &json!({ "action": "cast_spell", "actor": "ClericName", "actor_id": "cl_1", "target": "ClericName", "target_id": "cl_1", "spell": "Cure Wounds" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(cw2["status"].as_str(), Some("success"));
        let cl_after_2 = store.get_player_entity("cl_1").unwrap().unwrap();
        assert_eq!(
            cl_after_2.dnd_stats.as_ref().unwrap().spell_slots_used.get(&1).copied(),
            Some(2)
        );

        // 3rd cast fails with NO_SPELL_SLOT and action == "cast_spell"
        let cw3 = RulesResolver::resolve_with_scene(
            &json!({ "action": "cast_spell", "actor": "ClericName", "actor_id": "cl_1", "spell": "Cure Wounds" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(cw3["code"].as_str(), Some("NO_SPELL_SLOT"));
        assert_eq!(cw3["action"].as_str(), Some("cast_spell"));

        // 2. Pre-slot Charmed and Choice blocks do NOT spend spell slots on disk
        let charmed_fail = RulesResolver::resolve_with_scene(
            &json!({ "action": "cast_spell", "actor": "Gale", "actor_id": "wiz_1", "target": "Goblin", "target_id": "gob_1", "spell": "Inflict Wounds" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(charmed_fail["code"].as_str(), Some("SPELL_CAST_FAILED"));
        let wiz_after_charm = store.get_player_entity("wiz_1").unwrap().unwrap();
        assert_eq!(
            wiz_after_charm.dnd_stats.as_ref().unwrap().spell_slots_used.get(&1).copied().unwrap_or(0),
            0
        );

        let choice_fail = RulesResolver::resolve_with_scene(
            &json!({ "action": "cast_spell", "actor": "Gale", "actor_id": "wiz_1", "target": "Gale", "target_id": "wiz_1", "spell": "Enhance Ability" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(choice_fail["code"].as_str(), Some("SPELL_CAST_FAILED"));
        let wiz_after_choice = store.get_player_entity("wiz_1").unwrap().unwrap();
        assert_eq!(
            wiz_after_choice.dnd_stats.as_ref().unwrap().spell_slots_used.get(&2).copied().unwrap_or(0),
            0
        );

        // 3. Single-target spell damage Concentration check (DC >= 30, current_hp > 0) clears Concentrating:Bless on scene + store
        scene.participants[0].set_concentration("Bless");
        scene.participants[0].current_hp = 100;
        let mut cl_reset = store.get_player_entity("cl_1").unwrap().unwrap();
        cl_reset.dnd_stats.as_mut().unwrap().current_hp = 100;
        cl_reset.dnd_stats.as_mut().unwrap().conditions = vec!["Concentrating:Bless".to_string()];
        store.save_player_entity(&cl_reset).unwrap();

        let caster_npc = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Cleric")),
                ("level".to_string(), json!(9)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 50,
                current_hp: 50,
                ability_scores: HashMap::from([("WIS".to_string(), 18)]),
                spell_slots_total: HashMap::from([(5, 1)]),
                ..Default::default()
            }),
            ..WorldEntitySheet::new("evil_cl", "Cultista", EntityType::Player, "Clérigo")
        };
        store.save_player_entity(&caster_npc).unwrap();

        crate::dice::clear_test_rolls();
        // Attack roll 18 hits AC 12; 7d10 = 70 damage (DC 35); CON save roll 2 < 35 -> breaks concentration!
        crate::dice::push_test_rolls(&[18, 10, 10, 10, 10, 10, 10, 10, 2]);
        let inflict = RulesResolver::resolve_with_scene(
            &json!({
                "action": "cast_spell",
                "actor": "Cultista",
                "actor_id": "evil_cl",
                "target": "ClericName",
                "target_id": "cl_1",
                "spell": "Inflict Wounds",
                "slot_level": 5
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(inflict["status"].as_str(), Some("success"));
        assert!(scene.participants[0].current_hp > 0);
        assert_eq!(scene.participants[0].get_concentration(), None);
        let cl_after_conc = store.get_player_entity("cl_1").unwrap().unwrap();
        assert!(!cl_after_conc
            .dnd_stats
            .unwrap()
            .conditions
            .iter()
            .any(|c| c.starts_with("Concentrating:")));

        // 4. Shield -> ShieldSpell (+5 AC == 17) blocks Magic Missile; Mage Armor -> BonusAC:3
        let sh = RulesResolver::resolve_with_scene(
            &json!({ "action": "cast_spell", "actor": "Gale", "actor_id": "wiz_1", "target": "Gale", "target_id": "wiz_1", "spell": "Shield" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(sh["status"].as_str(), Some("success"));
        assert!(scene.participants[2].has_condition("ShieldSpell"));
        assert_eq!(scene.participants[2].effective_armor_class(), 17);

        let ma = RulesResolver::resolve_with_scene(
            &json!({ "action": "cast_spell", "actor": "Gale", "actor_id": "wiz_1", "target": "Gale", "target_id": "wiz_1", "spell": "Mage Armor" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(ma["status"].as_str(), Some("success"));
        assert!(scene.participants[2].has_condition("BonusAC:3"));

        // Magic Missile against ShieldSpell target deals 0 damage
        scene.participants[2].is_hostile = true;
        scene.participants[2].is_player = false;
        let gob_caster = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Wizard")),
                ("level".to_string(), json!(1)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 30,
                current_hp: 30,
                spell_slots_total: HashMap::from([(1, 1)]),
                ..Default::default()
            }),
            ..WorldEntitySheet::new("gob_1", "Goblin", EntityType::Player, "Mago")
        };
        store.save_player_entity(&gob_caster).unwrap();
        let mm_blocked = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Goblin",
                "actor_id": "gob_1",
                "action_id": "magic_missile",
                "target": "Gale"
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(mm_blocked["is_hit"].as_bool(), Some(false));
        assert_eq!(mm_blocked["damage"].as_i64(), Some(0));
        assert_eq!(
            store
                .get_player_entity("gob_1")
                .unwrap()
                .unwrap()
                .dnd_stats
                .unwrap()
                .spell_slots_used
                .get(&1)
                .copied(),
            Some(1)
        );
        crate::dice::clear_test_rolls();
    }

    #[test]
    fn test_m2_r2_action_surge_sneak_choke_extra_attack_and_minor_fixes() {
        crate::dice::clear_test_rolls();
        let guard = TempDirGuard::new("rpg_m2_r2_atk");
        let store = EntityStore::new(&guard.0).unwrap();

        let fighter = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Fighter")),
                ("level".to_string(), json!(5)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 50,
                current_hp: 50,
                ability_scores: HashMap::from([("STR".to_string(), 14), ("DEX".to_string(), 10)]),
                class_resources: HashMap::from([("action_surge".to_string(), 1)]),
                ..Default::default()
            }),
            ..WorldEntitySheet::new("f_1", "Valeros", EntityType::Player, "Guerreiro")
        };
        store.save_player_entity(&fighter).unwrap();

        let fighter19 = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Fighter")),
                ("level".to_string(), json!(19)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 160,
                current_hp: 160,
                ability_scores: HashMap::from([("STR".to_string(), 14), ("DEX".to_string(), 14)]),
                ..Default::default()
            }),
            ..WorldEntitySheet::new("f_19", "Kaelen", EntityType::Player, "Guerreiro")
        };
        store.save_player_entity(&fighter19).unwrap();

        let mut gob1_sheet = WorldEntitySheet::new("gob_1", "Goblin #1", EntityType::Npc, "Goblin");
        gob1_sheet.dnd_stats = Some(EntityDndStats {
            max_hp: 4,
            current_hp: 4,
            ..Default::default()
        });
        store.save_world_entity(&gob1_sheet).unwrap();

        let mut gob2_sheet = WorldEntitySheet::new("gob_2", "Goblin #2", EntityType::Npc, "Goblin");
        gob2_sheet.dnd_stats = Some(EntityDndStats {
            max_hp: 30,
            current_hp: 30,
            ..Default::default()
        });
        store.save_world_entity(&gob2_sheet).unwrap();

        let mut camp = CampaignState::with_id_and_room("camp_r2_atk", "R2ATK");
        let mut scene = LivingScene::new(
            "camp_r2_atk",
            "Garganta",
            "Desfiladeiro",
            1,
            vec![],
            vec![
                TurnParticipant {
                    id: "f_1".into(),
                    name: "Valeros".into(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 16,
                    initiative_roll: 16,
                    initiative_modifier: 0,
                    current_hp: 50,
                    max_hp: 50,
                    armor_class: 18,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((10.0, 22.0)),
                    token_role: Some("Fighter".into()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
                TurnParticipant {
                    id: "f_19".into(),
                    name: "Kaelen".into(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 15,
                    initiative_roll: 15,
                    initiative_modifier: 0,
                    current_hp: 160,
                    max_hp: 160,
                    armor_class: 18,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((14.0, 20.0)),
                    token_role: Some("Fighter".into()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec!["Hidden".into()],
                },
                TurnParticipant {
                    id: "gob_1".into(),
                    name: "Goblin #1".into(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 10,
                    initiative_roll: 10,
                    initiative_modifier: 0,
                    current_hp: 4,
                    max_hp: 4,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((14.0, 20.0)),
                    token_role: Some("Inimigo".into()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
                TurnParticipant {
                    id: "gob_2".into(),
                    name: "Goblin #2".into(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 9,
                    initiative_roll: 9,
                    initiative_modifier: 0,
                    current_hp: 30,
                    max_hp: 30,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((15.0, 20.0)),
                    token_role: Some("Inimigo".into()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec!["UncannyDodgeReady".into()],
                },
                TurnParticipant {
                    id: "gob_far".into(),
                    name: "Goblin Distante".into(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 8,
                    initiative_roll: 8,
                    initiative_modifier: 0,
                    current_hp: 30,
                    max_hp: 30,
                    armor_class: 12,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((110.0, 20.0)),
                    token_role: Some("Inimigo".into()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: vec![],
                },
            ],
        );

        // 1. Sneak Attack gated strictly to Rogue: Lv 19 Fighter with Hidden + sneak_dagger + ally within 5ft adds 0d6
        crate::dice::push_test_rolls(&[18, 4, 18, 4, 18, 4]);
        let non_rogue = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Kaelen",
                "actor_id": "f_19",
                "action_id": "sneak_dagger",
                "target": "Goblin #2"
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        // 3 attacks * (4 + 2) = 18 max without sneak attack (10d6 would add 10..60)
        assert!(non_rogue["damage"].as_i64().unwrap() <= 18);

        // 2. UncannyDodgeReady halves Strike 1 and is consumed so Strike 2 deals full damage
        scene.participants[3].current_hp = 30;
        scene.participants[3].is_dead = false;
        scene.participants[3].add_condition("UncannyDodgeReady");
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[18, 8, 18, 8]); // raw each = 8+2=10; strike 1 halved -> 5, strike 2 full -> 10
        let ud_atk = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Valeros",
                "actor_id": "f_1",
                "action_id": "longsword",
                "target": "Goblin #2"
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(ud_atk["damage"].as_i64(), Some(15));
        assert!(!scene.participants[3].has_condition("UncannyDodgeReady"));

        // 3. Extra Attack retargets from Goblin #1 (dies) -> Goblin #2 (in reach), ignores Goblin Distante, persists BOTH to EntityStore
        // Plus Action Surge: 1st use -> 4 strikes & decrements to 0 on disk; 2nd use -> 2 strikes; short_rest -> recovers 1
        scene.participants[2].current_hp = 4;
        scene.participants[2].is_dead = false;
        scene.participants[3].current_hp = 30;
        scene.participants[3].is_dead = false;
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[18, 6, 18, 6, 18, 6, 18, 6]);
        let surge1 = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Valeros",
                "actor_id": "f_1",
                "action_id": "longsword",
                "target": "Goblin #1",
                "use_action_surge": true
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(surge1["action_surge_used"].as_bool(), Some(true));
        assert_eq!(surge1["attacks_made"].as_i64(), Some(4));
        assert_eq!(scene.participants[2].current_hp, 0);
        assert!(scene.participants[3].current_hp < 30);
        assert_eq!(
            store.get_world_entity("gob_1").unwrap().unwrap().dnd_stats.unwrap().current_hp,
            0
        );
        assert!(
            store.get_world_entity("gob_2").unwrap().unwrap().dnd_stats.unwrap().current_hp < 30
        );
        assert_eq!(
            store.get_player_entity("f_1").unwrap().unwrap().dnd_stats.unwrap().class_resources.get("action_surge").copied(),
            Some(0)
        );

        // 2nd use at 0 uses does NOT double attacks (2 strikes, action_surge_used == false)
        scene.participants[3].current_hp = 30;
        scene.participants[3].is_dead = false;
        let surge2 = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Valeros",
                "actor_id": "f_1",
                "action_id": "longsword",
                "target": "Goblin #2",
                "use_action_surge": true
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(surge2["action_surge_used"].as_bool(), Some(false));
        assert_eq!(surge2["attacks_made"].as_i64(), Some(2));

        // 4. Extra Attack does NOT retarget to out-of-reach (100 ft) or Total-cover enemy
        scene.participants[2].current_hp = 4;
        scene.participants[2].is_dead = false;
        scene.participants[3].current_hp = 0;
        scene.participants[3].is_dead = true;
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[18, 6]);
        let no_retarget = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Valeros",
                "actor_id": "f_1",
                "action_id": "longsword",
                "target": "Goblin #1"
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(no_retarget["attacks_made"].as_i64(), Some(1));
        assert_eq!(scene.participants[4].current_hp, 30);

        // 5. obs_choke_1 Three-Quarters Cover (+5 AC, NOT TOTAL_COVER)
        scene.participants[4].position = Some((45.0, 22.0));
        scene.participants[4].armor_class = 12;
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[18, 4]);
        let choke_shot = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Valeros",
                "actor_id": "f_1",
                "action_id": "shortbow",
                "target": "Goblin Distante"
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(choke_shot["status"].as_str(), Some("success"));
        assert_eq!(choke_shot["cover"].as_str(), Some("ThreeQuarters"));
        assert_eq!(choke_shot["target_ac"].as_i64(), Some(17));

        // 6. Scene with all hostiles dead returns NO_LIVE_TARGET without spending Wizard slot
        for p in scene.participants.iter_mut().filter(|p| p.is_hostile) {
            p.current_hp = 0;
            p.is_dead = true;
        }
        let wiz = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Wizard")),
                ("level".to_string(), json!(1)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 20,
                current_hp: 20,
                spell_slots_total: HashMap::from([(1, 1)]),
                ..Default::default()
            }),
            ..WorldEntitySheet::new("wiz_dead_sc", "Merlin", EntityType::Player, "Mago")
        };
        store.save_player_entity(&wiz).unwrap();
        let dead_res = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Merlin",
                "actor_id": "wiz_dead_sc",
                "action_id": "magic_missile",
                "target": "Goblin"
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(dead_res["code"].as_str(), Some("NO_LIVE_TARGET"));
        assert_eq!(
            store.get_player_entity("wiz_dead_sc").unwrap().unwrap().dnd_stats.unwrap().spell_slots_used.get(&1).copied().unwrap_or(0),
            0
        );

        // 7. Minor: Sacred Flame uses player DEX save mod + proficiency; short_rest clears Unconscious; AoE clears Concentrating in store
        let agile_player = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Rogue")),
                ("level".to_string(), json!(1)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 60,
                current_hp: 60,
                ability_scores: HashMap::from([("DEX".to_string(), 18), ("CON".to_string(), 10)]),
                conditions: vec!["Concentrating:Hex".to_string()],
                ..Default::default()
            }),
            ..WorldEntitySheet::new("p_agile", "Lyra", EntityType::Player, "Ladina")
        };
        store.save_player_entity(&agile_player).unwrap();
        scene.participants.push(TurnParticipant {
            id: "p_agile".into(),
            name: "Lyra".into(),
            is_player: true,
            is_hostile: true,
            initiative: 5,
            initiative_roll: 5,
            initiative_modifier: 0,
            current_hp: 60,
            max_hp: 60,
            armor_class: 16,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some((15.0, 22.0)),
            token_role: Some("Rogue".into()),
            token_image: None,
            sprite_coords: None,
            active_conditions: vec!["Concentrating:Hex".into()],
        });
        let cleric_sf = WorldEntitySheet {
            custom_flags: HashMap::from([
                ("class_name".to_string(), json!("Cleric")),
                ("level".to_string(), json!(1)),
            ]),
            dnd_stats: Some(EntityDndStats {
                max_hp: 15,
                current_hp: 15,
                ability_scores: HashMap::from([("WIS".to_string(), 16)]), // DC = 8 + 2 + 3 = 13
                spell_slots_total: HashMap::from([(1, 1), (3, 1)]),
                ..Default::default()
            }),
            ..WorldEntitySheet::new("cl_sf", "Padre", EntityType::Player, "Clérigo")
        };
        store.save_player_entity(&cleric_sf).unwrap();
        crate::dice::clear_test_rolls();
        // Lyra DEX 18 (+4) + prof (+2) = +6 save_mod; roll 7 -> total 13 >= DC 13 -> SAVED!
        crate::dice::push_test_rolls(&[7]);
        let sf = RulesResolver::resolve_with_scene(
            &json!({
                "action": "attack",
                "actor": "Padre",
                "actor_id": "cl_sf",
                "action_id": "sacred_flame",
                "target": "Lyra"
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(sf["is_hit"].as_bool(), Some(false));
        assert_eq!(sf["total_to_hit"].as_i64(), Some(13));

        // AoE clears Concentrating:* in EntityStore when Concentration save fails above 0 HP
        {
            let lyra_p = scene.participants.last_mut().unwrap();
            lyra_p.is_hostile = false;
            lyra_p.position = Some((150.0, 22.0));
        }
        crate::dice::clear_test_rolls();
        // Fireball 8d6 = 48 dmg -> DC 24; Lyra save roll 1 (fails DEX save -> 48 dmg, HP 60->12), CON save roll 1 -> concentration broken
        crate::dice::push_test_rolls(&[6, 6, 6, 6, 6, 6, 6, 6, 1, 1]);
        let aoe_conc = RulesResolver::resolve_with_scene(
            &json!({
                "action": "aoe_spell",
                "actor": "Padre",
                "actor_id": "cl_sf",
                "spell": "Fireball",
                "center": [150.0, 22.0]
            }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(aoe_conc["status"].as_str(), Some("success"));
        assert_eq!(scene.participants.last().unwrap().current_hp, 12);
        assert_eq!(scene.participants.last().unwrap().get_concentration(), None);
        assert!(!store
            .get_player_entity("p_agile")
            .unwrap()
            .unwrap()
            .dnd_stats
            .unwrap()
            .conditions
            .iter()
            .any(|c| c.starts_with("Concentrating:")));

        // short_rest restores Action Surge and clears Unconscious / Stabilized / DeathFailure when current_hp > 0
        let f_idx = scene.participants.iter().position(|p| p.id == "f_1").unwrap();
        scene.participants[f_idx].current_hp = 0;
        scene.participants[f_idx].add_condition("Unconscious");
        scene.participants[f_idx].add_condition("Stabilized");
        scene.participants[f_idx].set_death_save_counts(1, 2);
        let mut f_sheet_down = store.get_player_entity("f_1").unwrap().unwrap();
        f_sheet_down.dnd_stats.as_mut().unwrap().current_hp = 0;
        store.save_player_entity(&f_sheet_down).unwrap();

        let sr = RulesResolver::resolve_with_scene(
            &json!({ "action": "short_rest" }),
            &mut camp,
            Some(&mut scene),
            Some(&store),
        );
        assert_eq!(sr["status"].as_str(), Some("success"));
        assert_eq!(
            store.get_player_entity("f_1").unwrap().unwrap().dnd_stats.unwrap().class_resources.get("action_surge").copied(),
            Some(1)
        );
        assert!(scene.participants[f_idx].current_hp > 0);
        assert!(!scene.participants[f_idx].has_condition("Unconscious"));
        assert!(!scene.participants[f_idx].has_condition("Stabilized"));
        assert_eq!(scene.participants[f_idx].death_save_counts(), (0, 0));
        crate::dice::clear_test_rolls();
    }
}


