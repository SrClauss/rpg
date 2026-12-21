use super::advancement::Advancement;
use super::alignment::Alignment;
use super::attributes::{Ability, AbilityScore, AbilityScores};
use super::background::Background;
use super::class::{
    is_rage_unlimited, srd_extra_attacks, srd_pact_magic_for_warlock, srd_rage_bonus,
    srd_rage_uses, srd_spell_slots_struct_for_class, ClassVariant,
};
use super::language::Language;
use super::multiclass::{can_multiclass_into, multiclass_spell_slots_table};
use super::race::{RaceVariant, Size};
use super::subclass::{Subclass, SubclassFeature};
use crate::rules::character::active_effects::{ActiveEffect, AppliedEffect};
use crate::rules::character::skills::Skill;
use crate::rules::checks::CheckResult;
use crate::rules::combat::death::DeathSaveState;
use crate::rules::conditions::{Condition, Disease, Madness, MadnessType};
use crate::rules::equipment::armor::{Armor, ArmorCategory};
use crate::rules::equipment::magic_items::{MagicItem, MagicItemEffect};
use crate::rules::equipment::weapons::{DamageType, Weapon, WeaponProperty};
use crate::rules::spells::spellcaster::{
    ActiveConcentration, PactMagicSlots, SpellSlotLevel, SpellSlots,
};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

fn default_hit_dice_one() -> u8 {
    1
}

/// Cadência de recarga de recursos de classe (Descanso Curto vs Descanso Longo)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum RestCadence {
    ShortRest,
    LongRest,
}

fn default_cadence_for_resource(key: &str, bard_level: u8) -> RestCadence {
    match key {
        "ki"
        | "second_wind"
        | "action_surge"
        | "wild_shape"
        | "channel_divinity"
        | "stroke_of_luck"
        | "signature_spells"
        | "pact_magic" => RestCadence::ShortRest,
        "bardic_inspiration" => {
            if bard_level >= 5 {
                RestCadence::ShortRest
            } else {
                RestCadence::LongRest
            }
        }
        "rage"
        | "indomitable"
        | "divine_sense"
        | "lay_on_hands"
        | "cleansing_touch"
        | "sorcery_points"
        | "arcane_recovery"
        | "divine_intervention"
        | "eldritch_master" => RestCadence::LongRest,
        _ if key.starts_with("mystic_arcanum_") => RestCadence::LongRest,
        _ => RestCadence::ShortRest,
    }
}

/// Estado da Forma Selvagem (Wild Shape - Druida SRD 5.1)
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct WildShapeForm {
    pub beast_name: String,
    pub max_hp: i32,
    pub current_hp: i32,
    pub armor_class: i32,
    pub str_score: u8,
    pub dex_score: u8,
    pub con_score: u8,
    pub speed_ft: u32,
    pub cr: f32,
    #[serde(default)]
    pub has_swim_speed: bool,
    #[serde(default)]
    pub has_fly_speed: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct WildShapeDamageResult {
    pub beast_damage: i32,
    pub overflow_damage: i32,
    pub reverted: bool,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct WildShapeLimits {
    pub max_cr: f32,
    pub can_swim: bool,
    pub can_fly: bool,
}

/// Limites de CR e deslocamento da Forma Selvagem por nível de Druida (SRD 5.1)
pub fn srd_wild_shape_limits(druid_level: u8, is_moon_druid: bool) -> WildShapeLimits {
    if druid_level < 2 {
        return WildShapeLimits {
            max_cr: 0.0,
            can_swim: false,
            can_fly: false,
        };
    }
    if is_moon_druid {
        let max_cr = if druid_level >= 6 {
            (druid_level / 3) as f32
        } else {
            1.0
        };
        WildShapeLimits {
            max_cr,
            can_swim: druid_level >= 4,
            can_fly: druid_level >= 8,
        }
    } else {
        match druid_level {
            2..=3 => WildShapeLimits {
                max_cr: 0.25,
                can_swim: false,
                can_fly: false,
            },
            4..=7 => WildShapeLimits {
                max_cr: 0.5,
                can_swim: true,
                can_fly: false,
            },
            _ => WildShapeLimits {
                max_cr: 1.0,
                can_swim: true,
                can_fly: true,
            },
        }
    }
}

/// Aplica dano (já após `temp_hp`) à Forma Selvagem ativa, revertendo para forma base se zerar e retornando o overflow.
pub fn apply_wild_shape_damage(
    form_opt: &mut Option<WildShapeForm>,
    damage_after_temp: i32,
) -> WildShapeDamageResult {
    if damage_after_temp <= 0 {
        return WildShapeDamageResult {
            beast_damage: 0,
            overflow_damage: 0,
            reverted: false,
        };
    }
    let Some(form) = form_opt.as_mut() else {
        return WildShapeDamageResult {
            beast_damage: 0,
            overflow_damage: damage_after_temp,
            reverted: false,
        };
    };

    if damage_after_temp < form.current_hp {
        form.current_hp -= damage_after_temp;
        WildShapeDamageResult {
            beast_damage: damage_after_temp,
            overflow_damage: 0,
            reverted: false,
        }
    } else {
        let beast_damage = form.current_hp.max(0);
        let overflow_damage = damage_after_temp - beast_damage;
        *form_opt = None;
        WildShapeDamageResult {
            beast_damage,
            overflow_damage,
            reverted: true,
        }
    }
}

/// Representa a Ficha Base de qualquer personagem (Entity) no jogo
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Entity {
    pub name: String,
    pub level: u8,
    pub xp: u32,
    pub base_max_hp: i32,
    pub current_hp: i32,
    pub temp_hp: i32,
    pub attributes: AbilityScores,
    pub classes: Vec<ClassVariant>,
    pub subclass: Option<Subclass>,
    pub race: RaceVariant,
    pub background: Background,
    pub alignment: Alignment,
    pub languages: Vec<Language>,
    pub has_inspiration: bool,
    pub equipped_armor: Option<Armor>,
    pub equipped_shield: Option<Armor>,
    pub equipped_weapons: Vec<Weapon>,
    pub active_conditions: Vec<Condition>,
    pub active_diseases: Vec<Disease>,
    pub active_madness: Vec<Madness>,
    pub spell_slots: Option<SpellSlots>,
    #[serde(default)]
    pub pact_magic: Option<PactMagicSlots>,
    pub active_concentration: Option<ActiveConcentration>,
    pub applied_effects: Vec<AppliedEffect>,
    pub equipped_magic_items: Vec<MagicItem>,
    #[serde(default)]
    pub expertise_skills: Vec<Skill>,
    #[serde(default)]
    pub ammunition: HashMap<String, u32>,
    #[serde(default)]
    pub class_resources: HashMap<String, (u8, u8)>,
    #[serde(default)]
    pub class_resource_cadences: HashMap<String, RestCadence>,
    #[serde(default = "default_hit_dice_one")]
    pub hit_dice_remaining: u8,
    #[serde(default)]
    pub wild_shape: Option<WildShapeForm>,
    #[serde(default)]
    pub is_raging: bool,
    #[serde(default)]
    pub primal_champion_applied: bool,
    #[serde(default)]
    pub feats: Vec<String>,
    #[serde(default)]
    pub death_saves: DeathSaveState,
    #[serde(default)]
    pub charmed_by: Option<String>,
    #[serde(default)]
    pub frightened_of: Option<String>,
}

impl Entity {
    pub fn new(
        name: &str,
        mut attributes: AbilityScores,
        primary_class: ClassVariant,
        race: RaceVariant,
        background: Background,
    ) -> Self {
        // Aplica os bônus raciais nos atributos base ANTES de calcular a vida
        let asi = race.as_trait().get_ability_score_increases();
        for (ability, bonus) in asi {
            match ability {
                Ability::Strength => {
                    attributes.strength.0 = (attributes.strength.0 as i8 + bonus) as u8
                }
                Ability::Dexterity => {
                    attributes.dexterity.0 = (attributes.dexterity.0 as i8 + bonus) as u8
                }
                Ability::Constitution => {
                    attributes.constitution.0 = (attributes.constitution.0 as i8 + bonus) as u8
                }
                Ability::Intelligence => {
                    attributes.intelligence.0 = (attributes.intelligence.0 as i8 + bonus) as u8
                }
                Ability::Wisdom => {
                    attributes.wisdom.0 = (attributes.wisdom.0 as i8 + bonus) as u8
                }
                Ability::Charisma => {
                    attributes.charisma.0 = (attributes.charisma.0 as i8 + bonus) as u8
                }
            }
        }

        // PV Nível 1: Valor máximo do Dado de Vida da primeira classe + Modificador de Constituição (já modificado pela raça)
        let hit_dice_val = primary_class.as_trait().get_hit_dice() as i32;
        let class_name_for_slots = primary_class.as_trait().get_name().to_string();
        let con_mod = attributes.constitution.modifier() as i32;
        let starting_hp = std::cmp::max(1, hit_dice_val + con_mod);

        let spell_slots = match class_name_for_slots.as_str() {
            "Wizard" | "Cleric" | "Druid" | "Bard" | "Sorcerer" => {
                let mut s = SpellSlots::new();
                s.set_slots(1, 2);
                Some(s)
            }
            _ => None,
        };
        let pact_magic = if class_name_for_slots == "Warlock" {
            Some(PactMagicSlots::new(1, 1))
        } else {
            None
        };

        let mut entity = Self {
            name: name.to_string(),
            level: 1,
            xp: 0,
            base_max_hp: starting_hp,
            current_hp: starting_hp,
            temp_hp: 0,
            attributes,
            classes: vec![primary_class],
            subclass: None,
            race,
            background,
            alignment: Alignment::TrueNeutral,
            languages: vec![Language::Common],
            has_inspiration: false,
            equipped_armor: None,
            equipped_shield: None,
            equipped_weapons: Vec::new(),
            active_conditions: Vec::new(),
            active_diseases: Vec::new(),
            active_madness: Vec::new(),
            spell_slots,
            pact_magic,
            active_concentration: None,
            applied_effects: Vec::new(),
            equipped_magic_items: Vec::new(),
            expertise_skills: Vec::new(),
            ammunition: HashMap::new(),
            class_resources: HashMap::new(),
            class_resource_cadences: HashMap::new(),
            hit_dice_remaining: 1,
            wild_shape: None,
            is_raging: false,
            primal_champion_applied: false,
            feats: Vec::new(),
            death_saves: DeathSaveState::new(),
            charmed_by: None,
            frightened_of: None,
        };
        entity.sync_class_resources();
        entity
    }

    /// Contrair uma doença (SRD p. 199-200)
    pub fn contract_disease(&mut self, disease: Disease) {
        if !self.active_diseases.contains(&disease) {
            self.active_diseases.push(disease);
            if !self.active_conditions.contains(&Condition::Diseased) {
                self.active_conditions.push(Condition::Diseased);
            }
        }
    }

    /// Curar uma doença específica (ex: Restaurar Léssico / Herbalismo)
    pub fn cure_disease(&mut self, disease: &Disease) {
        self.active_diseases.retain(|d| d != disease);
        if self.active_diseases.is_empty() {
            self.active_conditions.retain(|c| c != &Condition::Diseased);
        }
    }

    /// Curar todas as doenças (ex: Magia Restauração Menor / Maior)
    pub fn cure_all_diseases(&mut self) {
        self.active_diseases.clear();
        self.active_conditions.retain(|c| c != &Condition::Diseased);
    }

    /// Verifica se possui uma doença específica
    pub fn has_disease(&self, disease: &Disease) -> bool {
        self.active_diseases.contains(disease)
    }

    /// Infligir Loucura (SRD p. 201-202)
    pub fn inflict_madness(&mut self, madness: Madness) {
        self.active_madness.push(madness);
        if !self.active_conditions.contains(&Condition::Madness) {
            self.active_conditions.push(Condition::Madness);
        }
    }

    /// Curar loucuras de um tipo específico (ex: Curta/Longa Duração com Restauração Menor, Indefinida com Restauração Maior)
    pub fn cure_madness(&mut self, madness_type: MadnessType) {
        self.active_madness
            .retain(|m| m.madness_type != madness_type);
        if self.active_madness.is_empty() {
            self.active_conditions.retain(|c| c != &Condition::Madness);
        }
    }

    /// Curar todas as loucuras
    pub fn cure_all_madness(&mut self) {
        self.active_madness.clear();
        self.active_conditions.retain(|c| c != &Condition::Madness);
    }

    /// Verifica se possui loucura de determinado tipo
    pub fn has_madness(&self, madness_type: MadnessType) -> bool {
        self.active_madness
            .iter()
            .any(|m| m.madness_type == madness_type)
    }

    /// Calcula o HP Máximo do personagem considerando a base e os efeitos ativos (ex: Aid)
    pub fn get_max_hp(&self) -> i32 {
        let mut total = self.base_max_hp;
        for applied in &self.applied_effects {
            if let ActiveEffect::IncreaseMaxHP(bonus) = applied.effect {
                total += bonus;
            }
        }
        for item in &self.equipped_magic_items {
            for effect in &item.effects {
                if let MagicItemEffect::Passive(ActiveEffect::IncreaseMaxHP(bonus)) = effect {
                    total += *bonus;
                }
            }
        }
        total
    }

    /// Adiciona um efeito ativo (derruba Concentração se aplicar condição incapacitante e reverte Wild Shape se Unconscious)
    pub fn add_effect(&mut self, effect: AppliedEffect) {
        fn contains_incapacitating(eff: &ActiveEffect) -> bool {
            match eff {
                ActiveEffect::ApplyCondition(c) => c.is_incapacitating(),
                ActiveEffect::Multiple(list) => list.iter().any(contains_incapacitating),
                _ => false,
            }
        }
        fn contains_unconscious(eff: &ActiveEffect) -> bool {
            match eff {
                ActiveEffect::ApplyCondition(Condition::Unconscious) => true,
                ActiveEffect::Multiple(list) => list.iter().any(contains_unconscious),
                _ => false,
            }
        }
        if contains_incapacitating(&effect.effect) {
            self.active_concentration = None;
        }
        if contains_unconscious(&effect.effect) {
            self.wild_shape = None;
        }
        self.applied_effects.push(effect);
    }

    /// Adiciona XP ao personagem
    pub fn add_xp(&mut self, amount: u32) {
        self.xp = self.xp.saturating_add(amount);
    }

    /// Retorna o nível na classe solicitada (compatível com entidades monoclasse que ajustaram `level` diretamente).
    pub fn class_level(&self, class_name: &str) -> u8 {
        if self.classes.is_empty() {
            return 0;
        }
        let matching = self
            .classes
            .iter()
            .filter(|c| c.as_trait().get_name().eq_ignore_ascii_case(class_name))
            .count();
        if matching == 0 {
            0
        } else if matching == self.classes.len() {
            self.total_level()
        } else {
            matching as u8
        }
    }

    pub fn has_class(&self, class_name: &str) -> bool {
        self.class_level(class_name) > 0
    }

    /// Quantidade de ataques por ação de ataque (Extra Attack / Fighter 2x/3x/4x).
    pub fn extra_attacks_count(&self) -> u8 {
        const ALL_CLASSES: [&str; 12] = [
            "Barbarian",
            "Bard",
            "Cleric",
            "Druid",
            "Fighter",
            "Monk",
            "Paladin",
            "Ranger",
            "Rogue",
            "Sorcerer",
            "Warlock",
            "Wizard",
        ];
        ALL_CLASSES
            .iter()
            .map(|name| srd_extra_attacks(name, self.class_level(name)))
            .max()
            .unwrap_or(1)
            .max(1)
    }

    /// Recalcula espaços de magia (Spellcasting padrão / multiclasse) e Pact Magic do Bruxo preservando slots já gastos.
    pub fn recalculate_spell_slots(&mut self) {
        let wizard = self.class_level("Wizard");
        let cleric = self.class_level("Cleric");
        let druid = self.class_level("Druid");
        let bard = self.class_level("Bard");
        let sorcerer = self.class_level("Sorcerer");
        let pal_lvl = self.class_level("Paladin");
        let ran_lvl = self.class_level("Ranger");
        let pal_caster = if pal_lvl >= 2 { pal_lvl } else { 0 };
        let ran_caster = if ran_lvl >= 2 { ran_lvl } else { 0 };

        let caster_class_count = [wizard, cleric, druid, bard, sorcerer, pal_caster, ran_caster]
            .iter()
            .filter(|&&l| l > 0)
            .count();

        let target_slots = if caster_class_count == 0 {
            None
        } else if caster_class_count == 1 && (pal_caster > 0 || ran_caster > 0) {
            srd_spell_slots_struct_for_class("Paladin", pal_caster.max(ran_caster))
        } else {
            let full_lvl = wizard + cleric + druid + bard + sorcerer;
            let effective = full_lvl + (pal_caster / 2) + (ran_caster / 2);
            multiclass_spell_slots_table(effective.min(20))
        };

        self.spell_slots = match (target_slots, self.spell_slots.take()) {
            (None, _) => None,
            (Some(mut new_s), Some(old_s)) => {
                for i in 0..9 {
                    let used = old_s.slots[i].max.saturating_sub(old_s.slots[i].current);
                    new_s.slots[i] = SpellSlotLevel {
                        max: new_s.slots[i].max,
                        current: new_s.slots[i].max.saturating_sub(used),
                    };
                }
                Some(new_s)
            }
            (Some(new_s), None) => Some(new_s),
        };

        let warlock_lvl = self.class_level("Warlock");
        if warlock_lvl == 0 {
            self.pact_magic = None;
        } else {
            let (count, slot_lvl) = srd_pact_magic_for_warlock(warlock_lvl);
            let used = self
                .pact_magic
                .map(|old| old.max_slots.saturating_sub(old.current_slots))
                .unwrap_or(0);
            self.pact_magic = Some(PactMagicSlots {
                slot_level: slot_lvl,
                max_slots: count,
                current_slots: count.saturating_sub(used),
            });
        }
    }

    pub fn has_spell_slot(&self, level: u8) -> bool {
        if level == 0 {
            return true;
        }
        if self.spell_slots.as_ref().is_some_and(|s| s.has_slot(level)) {
            return true;
        }
        self.pact_magic.as_ref().is_some_and(|pm| pm.has_slot(level))
    }

    pub fn consume_spell_slot(&mut self, level: u8) -> bool {
        if level == 0 {
            return true;
        }
        if let Some(slots) = &mut self.spell_slots {
            if slots.consume_slot(level) {
                return true;
            }
        }
        if let Some(pm) = &mut self.pact_magic {
            if pm.consume_slot(level) {
                return true;
            }
        }
        false
    }

    fn upsert_class_resource(&mut self, name: &str, max_uses: u8, cadence: RestCadence) {
        let key = name.to_lowercase();
        let entry = self.class_resources.entry(key.clone()).or_insert((max_uses, max_uses));
        if entry.1 != max_uses {
            let used = entry.1.saturating_sub(entry.0);
            entry.1 = max_uses;
            entry.0 = max_uses.saturating_sub(used);
        }
        self.class_resource_cadences.insert(key, cadence);
    }

    /// Sincroniza recursos de classe para os níveis atuais sem apagar cargas já gastas.
    pub fn sync_class_resources(&mut self) {
        let cha_mod = self.attributes.charisma.modifier() as i32;

        let barb = self.class_level("Barbarian");
        if barb >= 1 {
            self.upsert_class_resource("rage", srd_rage_uses(barb), RestCadence::LongRest);
        }

        let fig = self.class_level("Fighter");
        if fig >= 1 {
            self.upsert_class_resource("second_wind", 1, RestCadence::ShortRest);
        }
        if fig >= 2 {
            self.upsert_class_resource(
                "action_surge",
                if fig >= 17 { 2 } else { 1 },
                RestCadence::ShortRest,
            );
        }
        if fig >= 9 {
            self.upsert_class_resource(
                "indomitable",
                if fig >= 17 {
                    3
                } else if fig >= 13 {
                    2
                } else {
                    1
                },
                RestCadence::LongRest,
            );
        }

        let monk = self.class_level("Monk");
        if monk >= 2 {
            self.upsert_class_resource("ki", monk, RestCadence::ShortRest);
        }

        let rogue = self.class_level("Rogue");
        if rogue >= 20 {
            self.upsert_class_resource("stroke_of_luck", 1, RestCadence::ShortRest);
        }

        let bard = self.class_level("Bard");
        if bard >= 1 {
            let uses = std::cmp::max(1, cha_mod) as u8;
            let cadence = if bard >= 5 {
                RestCadence::ShortRest
            } else {
                RestCadence::LongRest
            };
            self.upsert_class_resource("bardic_inspiration", uses, cadence);
        }

        let cleric = self.class_level("Cleric");
        if cleric >= 2 {
            let uses = if cleric >= 18 {
                3
            } else if cleric >= 6 {
                2
            } else {
                1
            };
            self.upsert_class_resource("channel_divinity", uses, RestCadence::ShortRest);
        }
        if cleric >= 10 {
            self.upsert_class_resource("divine_intervention", 1, RestCadence::LongRest);
        }

        let druid = self.class_level("Druid");
        if druid >= 2 {
            let uses = if druid >= 20 { u8::MAX } else { 2 };
            self.upsert_class_resource("wild_shape", uses, RestCadence::ShortRest);
        }

        let pal = self.class_level("Paladin");
        if pal >= 1 {
            let ds_uses = (1 + std::cmp::max(0, cha_mod)) as u8;
            self.upsert_class_resource("divine_sense", ds_uses, RestCadence::LongRest);
            self.upsert_class_resource("lay_on_hands", 5 * pal, RestCadence::LongRest);
        }
        if pal >= 3 && cleric < 2 {
            self.upsert_class_resource("channel_divinity", 1, RestCadence::ShortRest);
        }
        if pal >= 14 {
            self.upsert_class_resource(
                "cleansing_touch",
                std::cmp::max(1, cha_mod) as u8,
                RestCadence::LongRest,
            );
        }

        let sorc = self.class_level("Sorcerer");
        if sorc >= 2 {
            self.upsert_class_resource("sorcery_points", sorc, RestCadence::LongRest);
        }

        let warlock = self.class_level("Warlock");
        if warlock >= 11 {
            self.upsert_class_resource("mystic_arcanum_6", 1, RestCadence::LongRest);
        }
        if warlock >= 13 {
            self.upsert_class_resource("mystic_arcanum_7", 1, RestCadence::LongRest);
        }
        if warlock >= 15 {
            self.upsert_class_resource("mystic_arcanum_8", 1, RestCadence::LongRest);
        }
        if warlock >= 17 {
            self.upsert_class_resource("mystic_arcanum_9", 1, RestCadence::LongRest);
        }
        if warlock >= 20 {
            self.upsert_class_resource("eldritch_master", 1, RestCadence::LongRest);
        }

        let wiz = self.class_level("Wizard");
        if wiz >= 1 {
            self.upsert_class_resource("arcane_recovery", 1, RestCadence::LongRest);
        }
        if wiz >= 20 {
            self.upsert_class_resource("signature_spells", 2, RestCadence::ShortRest);
        }
    }

    fn apply_primal_champion_if_eligible(&mut self) {
        if self.class_level("Barbarian") >= 20 && !self.primal_champion_applied {
            let old_con_mod = self.attributes.constitution.modifier() as i32;
            self.attributes.strength.0 =
                std::cmp::min(24, self.attributes.strength.0.saturating_add(4));
            self.attributes.constitution.0 =
                std::cmp::min(24, self.attributes.constitution.0.saturating_add(4));
            let new_con_mod = self.attributes.constitution.modifier() as i32;
            let hp_bonus = (new_con_mod - old_con_mod) * (self.total_level() as i32);
            if hp_bonus > 0 {
                self.base_max_hp += hp_bonus;
                self.current_hp += hp_bonus;
            }
            self.primal_champion_applied = true;
        }
    }

    /// Sincroniza espaços de magia, recursos de classe e capstone do Bárbaro nível 20.
    pub fn sync_progression(&mut self) {
        self.apply_primal_champion_if_eligible();
        self.recalculate_spell_slots();
        self.sync_class_resources();
    }

    /// Aplica Aumento no Valor de Habilidade (+2 em 1 atributo ou +1 em 2 atributos, até o teto de 20).
    pub fn apply_ability_score_improvement(
        &mut self,
        primary: Ability,
        secondary: Option<Ability>,
    ) -> Result<(), String> {
        let primal_applied = self.primal_champion_applied;
        let cap_for = |ab: Ability| -> u8 {
            if primal_applied && matches!(ab, Ability::Strength | Ability::Constitution) {
                24
            } else {
                20
            }
        };
        let validate_cap = |ab: Ability| -> Result<(), String> {
            let cap = cap_for(ab);
            if self.attributes.get_score(ab) >= cap {
                return Err(format!("Atributo {:?} já está no limite ({}).", ab, cap));
            }
            Ok(())
        };

        validate_cap(primary)?;
        if let Some(sec) = secondary {
            if sec != primary {
                validate_cap(sec)?;
            }
        }

        let total_lvl = self.total_level() as i32;
        let mut apply_delta = |ab: Ability, delta: u8| {
            let old_con_mod = self.attributes.constitution.modifier() as i32;
            let cap = cap_for(ab);
            let score = match ab {
                Ability::Strength => &mut self.attributes.strength.0,
                Ability::Dexterity => &mut self.attributes.dexterity.0,
                Ability::Constitution => &mut self.attributes.constitution.0,
                Ability::Intelligence => &mut self.attributes.intelligence.0,
                Ability::Wisdom => &mut self.attributes.wisdom.0,
                Ability::Charisma => &mut self.attributes.charisma.0,
            };
            *score = std::cmp::min(cap, score.saturating_add(delta));
            if ab == Ability::Constitution {
                let new_con_mod = self.attributes.constitution.modifier() as i32;
                let hp_bonus = (new_con_mod - old_con_mod) * total_lvl;
                if hp_bonus > 0 {
                    self.base_max_hp += hp_bonus;
                    self.current_hp += hp_bonus;
                }
            }
        };

        match secondary {
            Some(sec) if sec != primary => {
                apply_delta(primary, 1);
                apply_delta(sec, 1);
            }
            _ => {
                apply_delta(primary, 2);
            }
        }
        self.sync_class_resources();
        Ok(())
    }

    /// Avança um nível do personagem (Evolução de Nível / Multiclasse)
    pub fn level_up(&mut self, new_class: ClassVariant, hp_increase: i32) -> Result<(), String> {
        if self.total_level() >= 20 {
            return Err("Personagem já atingiu o nível máximo (Nível 20).".to_string());
        }

        // Se for multiclasse (classe ainda não presente na ficha), valida pré-requisitos
        if !self.has_class(new_class.as_trait().get_name()) {
            can_multiclass_into(self, &new_class)?;
        }

        self.level += 1;
        self.hit_dice_remaining = self.hit_dice_remaining.saturating_add(1);
        self.classes.push(new_class);

        // Adiciona pontos de vida (Aumento fixo/rolado + mod CON)
        let con_mod = self.attributes.constitution.modifier() as i32;
        let hp_gained = std::cmp::max(1, hp_increase + con_mod);
        self.base_max_hp += hp_gained;
        self.current_hp += hp_gained;

        // Atualiza a meta de XP se o XP atual for menor que o patamar do novo nível
        let req_xp = Advancement::xp_threshold(self.level);
        if self.xp < req_xp {
            self.xp = req_xp;
        }

        self.sync_progression();
        Ok(())
    }

    /// Concede Inspiração ao personagem (concedido pelo Mestre)
    pub fn grant_inspiration(&mut self) {
        self.has_inspiration = true;
    }

    /// Consome a Inspiração do personagem para obter Vantagem
    pub fn use_inspiration(&mut self) -> Result<(), String> {
        if !self.has_inspiration {
            return Err("Personagem não possui inspiração para usar.".to_string());
        }
        self.has_inspiration = false;
        Ok(())
    }

    /// Define a subclasse do personagem se o nível mínimo for atingido
    pub fn set_subclass(&mut self, subclass: Subclass) -> Result<(), String> {
        if self.level < subclass.unlock_level {
            return Err(format!(
                "Personagem precisa ser nível {} para escolher a subclasse {}, nível atual é {}",
                subclass.unlock_level, subclass.name, self.level
            ));
        }
        self.subclass = Some(subclass);
        Ok(())
    }

    /// Retorna as habilidades da subclasse ativas para o nível do personagem
    pub fn active_subclass_features(&self) -> Vec<&SubclassFeature> {
        match &self.subclass {
            Some(sc) => sc.active_features(self.level),
            None => Vec::new(),
        }
    }

    /// Retorna o nível total do personagem (soma de todos os níveis de classe ou campo level).
    pub fn total_level(&self) -> u8 {
        std::cmp::max(self.level, self.classes.len() as u8)
    }

    /// Retorna o Bônus de Proficiência baseado no Nível Total
    /// Regra: ceil(Level / 4) + 1
    pub fn proficiency_bonus(&self) -> i32 {
        let lvl = self.total_level() as f32;
        (lvl / 4.0).ceil() as i32 + 1
    }

    pub fn get_creature_type(&self) -> crate::rules::monsters::monster::CreatureType {
        let race_name = format!("{:?}", self.race);
        crate::rules::monsters::monster::CreatureType::Humanoid(Some(race_name))
    }

    /// Calcula dinamicamente a Classe de Armadura (CA) da Entidade:
    /// - Wild Shape usa CA da fera (+ bônus/mínimo de efeitos como Barkskin/Mage Armor)
    /// - Sem armadura: Bárbaro (`10 + DES + CON`, aceita escudo), Monge (`10 + DES + SAB`, sem escudo), padrão (`10 + DES`)
    /// - Com armadura: CA Base da Armadura + Modificador de Destreza (respeitando limites)
    pub fn get_armor_class(&self) -> i32 {
        if let Some(ws) = &self.wild_shape {
            let mut final_ac = ws.armor_class;
            let mut min_ac = 0;
            for applied in &self.applied_effects {
                match applied.effect {
                    ActiveEffect::BonusAC(bonus) => final_ac += bonus,
                    ActiveEffect::MinimumAC(min) if min > min_ac => min_ac = min,
                    _ => {}
                }
            }
            return std::cmp::max(final_ac, min_ac);
        }

        let dex_mod = self.attributes.dexterity.modifier() as i32;
        let con_mod = self.attributes.constitution.modifier() as i32;
        let wis_mod = self.attributes.wisdom.modifier() as i32;

        let base_ac = match &self.equipped_armor {
            Some(armor) => {
                let applicable_dex = if armor.has_dex_limit {
                    std::cmp::min(dex_mod, armor.dex_limit_max)
                } else {
                    dex_mod
                };
                armor.base_ac + applicable_dex
            }
            None => {
                let mut ac = 10 + dex_mod;
                for cls in &self.classes {
                    match cls.as_trait().get_name() {
                        "Barbarian" => {
                            ac = 10 + dex_mod + con_mod;
                            break;
                        }
                        "Monk" => {
                            if self.equipped_shield.is_none() {
                                ac = 10 + dex_mod + wis_mod;
                            }
                            break;
                        }
                        _ => {}
                    }
                }
                ac
            }
        };

        let shield_bonus = match &self.equipped_shield {
            Some(shield) => shield.base_ac,
            None => 0,
        };

        let mut final_ac = base_ac + shield_bonus;
        let mut min_ac = 0;

        for applied in &self.applied_effects {
            match applied.effect {
                ActiveEffect::BonusAC(bonus) => {
                    final_ac += bonus;
                }
                ActiveEffect::MinimumAC(min) if min > min_ac => {
                    min_ac = min;
                }
                _ => {}
            }
        }

        for item in &self.equipped_magic_items {
            for effect in &item.effects {
                if let MagicItemEffect::Passive(ActiveEffect::BonusAC(bonus)) = effect {
                    final_ac += *bonus;
                } else if let MagicItemEffect::Passive(ActiveEffect::MinimumAC(min)) = effect {
                    if *min > min_ac {
                        min_ac = *min;
                    }
                }
            }
        }

        std::cmp::max(final_ac, min_ac)
    }

    /// Equipa um item mágico (simplificado, futuramente pode validar limites de sintonização)
    pub fn equip_magic_item(&mut self, item: MagicItem) -> Result<(), String> {
        self.equipped_magic_items.push(item);
        Ok(())
    }

    /// Adiciona uma condição à entidade caso ela ainda não esteja ativa.
    /// Se a condição for incapacitante, encerra imediatamente a Concentração ativa.
    /// Se a condição for Unconscious, reverte a Forma Selvagem ativa.
    pub fn add_condition(&mut self, condition: Condition) {
        if condition.is_incapacitating() {
            self.active_concentration = None;
        }
        if matches!(condition, Condition::Unconscious) {
            self.wild_shape = None;
        }
        if !self.has_condition(&condition) {
            self.active_conditions.push(condition);
        }
    }

    /// Remove uma condição ativa da entidade e qualquer efeito contínuo que a conceda
    pub fn remove_condition(&mut self, condition: &Condition) {
        self.active_conditions.retain(|c| c != condition);
        self.applied_effects.retain(|e| match &e.effect {
            ActiveEffect::ApplyCondition(c) => c != condition,
            ActiveEffect::Multiple(effs) => !effs
                .iter()
                .any(|sub_e| matches!(sub_e, ActiveEffect::ApplyCondition(c) if c == condition)),
            _ => true,
        });
    }

    /// Verifica se a entidade possui determinada condição (respeitando `SuppressCondition`)
    pub fn has_condition(&self, condition: &Condition) -> bool {
        let is_suppressed = self.applied_effects.iter().any(|e| match &e.effect {
            ActiveEffect::SuppressCondition(sc) => sc == condition,
            ActiveEffect::Multiple(effs) => effs
                .iter()
                .any(|sub_e| matches!(sub_e, ActiveEffect::SuppressCondition(sc) if sc == condition)),
            _ => false,
        });
        if is_suppressed {
            return false;
        }

        if self.active_conditions.iter().any(|c| c == condition) {
            return true;
        }
        self.applied_effects.iter().any(|e| match &e.effect {
            ActiveEffect::ApplyCondition(c) => c == condition,
            ActiveEffect::Multiple(effs) => effs
                .iter()
                .any(|sub_e| matches!(sub_e, ActiveEffect::ApplyCondition(c) if c == condition)),
            _ => false,
        })
    }

    pub fn is_charmed_by(&self, charmer_name: &str) -> bool {
        self.has_condition(&Condition::Charmed)
            && self
                .charmed_by
                .as_deref()
                .map(|n| n.eq_ignore_ascii_case(charmer_name))
                .unwrap_or(false)
    }

    /// Verifica se a entidade possui proficiência em salvaguarda de um atributo (classe inicial, Diamond Soul de Monge nv.14+, Mente Escorregadia de Ladino nv.15+, ou talento Resilient).
    pub fn is_saving_throw_proficient(&self, ability: Ability) -> bool {
        if self.class_level("Monk") >= 14 {
            return true;
        }
        if ability == Ability::Wisdom && self.class_level("Rogue") >= 15 {
            return true;
        }
        if let Some(first) = self.classes.first() {
            if first
                .as_trait()
                .get_saving_throw_proficiencies()
                .contains(&ability)
            {
                return true;
            }
        }
        let ab_tag = match ability {
            Ability::Strength => "str",
            Ability::Dexterity => "dex",
            Ability::Constitution => "con",
            Ability::Intelligence => "int",
            Ability::Wisdom => "wis",
            Ability::Charisma => "cha",
        };
        let ab_full = format!("{:?}", ability).to_ascii_lowercase();
        self.feats.iter().any(|f| {
            let low = f.trim().to_ascii_lowercase();
            low.contains("resilient") && (low.contains(ab_tag) || low.contains(&ab_full))
        })
    }

    pub fn has_war_caster(&self) -> bool {
        self.feats.iter().any(|f| {
            let low = f.trim().to_ascii_lowercase();
            low == "war_caster" || low == "war caster"
        }) || self
            .applied_effects
            .iter()
            .any(|e| e.source_name.eq_ignore_ascii_case("war caster"))
    }

    pub fn has_prevent_healing(&self) -> bool {
        fn contains_prevent_healing(eff: &ActiveEffect) -> bool {
            match eff {
                ActiveEffect::PreventHealing => true,
                ActiveEffect::Multiple(list) => list.iter().any(contains_prevent_healing),
                _ => false,
            }
        }
        self.applied_effects
            .iter()
            .any(|e| contains_prevent_healing(&e.effect))
    }

    /// Processa efeitos que ocorrem no final do turno da Entidade
    pub fn process_end_of_turn(&mut self) {
        let mut effects_to_remove = Vec::new();
        let mut conditions_to_remove = Vec::new();

        for (idx, e) in self.applied_effects.iter().enumerate() {
            if let ActiveEffect::RecurringSaveAtEndOfTurn(ability, dc, cond) = &e.effect {
                let is_prof = self.is_saving_throw_proficient(*ability);
                let save = crate::rules::checks::roll_saving_throw(
                    self,
                    *ability,
                    is_prof,
                    crate::dice::DiceMode::Normal,
                    Some(*dc),
                );

                if save.is_success.unwrap_or(false) {
                    effects_to_remove.push(idx);
                    conditions_to_remove.push(cond.clone());
                }
            }
        }

        effects_to_remove.sort_by(|a, b| b.cmp(a));
        for idx in effects_to_remove {
            self.applied_effects.remove(idx);
        }

        for cond in conditions_to_remove {
            self.remove_condition(&cond);
        }

        self.remove_condition(&Condition::Surprised);
    }

    /// Verifica se a entidade está incapacitada por condição direta ou efeito ativo (ex: Hold Person)
    pub fn is_incapacitated(&self) -> bool {
        if self
            .active_conditions
            .iter()
            .any(|c| c.is_incapacitating() && self.has_condition(c))
        {
            return true;
        }
        fn effect_has_incapacitation(entity: &Entity, eff: &ActiveEffect) -> bool {
            match eff {
                ActiveEffect::ApplyCondition(c) => c.is_incapacitating() && entity.has_condition(c),
                ActiveEffect::Multiple(list) => {
                    list.iter().any(|sub| effect_has_incapacitation(entity, sub))
                }
                _ => false,
            }
        }
        self.applied_effects
            .iter()
            .any(|e| effect_has_incapacitation(self, &e.effect))
    }

    // --- Métodos de Traços Raciais ---

    pub fn speed(&self) -> u8 {
        self.race.as_trait().get_speed()
    }

    pub fn size(&self) -> Size {
        self.race.as_trait().get_size()
    }

    pub fn has_darkvision(&self) -> bool {
        self.race.as_trait().has_darkvision()
    }

    pub fn has_fey_ancestry(&self) -> bool {
        self.race.as_trait().has_fey_ancestry()
    }

    pub fn has_lucky(&self) -> bool {
        self.race.as_trait().has_lucky()
    }

    pub fn has_gnome_cunning(&self) -> bool {
        self.race.as_trait().has_gnome_cunning()
    }

    pub fn has_relentless_endurance(&self) -> bool {
        self.race.as_trait().has_relentless_endurance()
    }

    pub fn get_damage_resistances(&self) -> Vec<DamageType> {
        self.race.as_trait().get_damage_resistances()
    }

    pub fn get_racial_traits_summary(&self) -> Vec<String> {
        self.race.as_trait().get_traits_summary()
    }

    /// Concede Pontos de Vida Temporários (SRD 5.1): nunca acumula (fica o maior) e não levanta criatura de 0 PV.
    pub fn grant_temp_hp(&mut self, amount: i32) {
        if amount > 0 {
            self.temp_hp = std::cmp::max(self.temp_hp, amount);
        }
    }

    /// Cura a entidade respeitando `is_dead`, `PreventHealing` e teto de `get_max_hp()`.
    /// Se voltar acima de 0 PV, remove `Condition::Unconscious` e limpa `death_saves`.
    pub fn heal(&mut self, amount: i32) -> i32 {
        if amount <= 0 || self.death_saves.is_dead || self.has_prevent_healing() {
            return 0;
        }
        let before = self.current_hp;
        self.current_hp = std::cmp::min(self.get_max_hp(), self.current_hp + amount);
        if self.current_hp > 0 {
            self.remove_condition(&Condition::Unconscious);
            self.death_saves.clear_saves();
        }
        self.current_hp - before
    }

    // --- Fúria (Barbarian Rage) & Forma Selvagem (Druid Wild Shape) ---

    pub fn is_wearing_heavy_armor(&self) -> bool {
        self.equipped_armor
            .as_ref()
            .is_some_and(|a| a.category == ArmorCategory::Heavy)
    }

    pub fn enter_rage(&mut self) -> Result<i32, String> {
        let barb_lvl = self.class_level("Barbarian");
        if barb_lvl == 0 {
            return Err("Apenas Bárbaros podem entrar em Fúria.".to_string());
        }
        if !is_rage_unlimited(barb_lvl) {
            if !self.class_resources.contains_key("rage") {
                self.sync_class_resources();
            }
            self.use_class_resource("rage")?;
        }
        self.active_concentration = None;
        self.is_raging = true;
        Ok(srd_rage_bonus(barb_lvl))
    }

    pub fn end_rage(&mut self) {
        self.is_raging = false;
    }

    pub fn rage_damage_bonus(&self) -> i32 {
        if self.is_raging && !self.is_wearing_heavy_armor() {
            let barb_lvl = self.class_level("Barbarian");
            if barb_lvl > 0 {
                return srd_rage_bonus(barb_lvl);
            }
        }
        0
    }

    pub fn rage_bps_resistance_applies(&self, dt: DamageType) -> bool {
        self.is_raging
            && !self.is_wearing_heavy_armor()
            && matches!(
                dt,
                DamageType::Bludgeoning | DamageType::Piercing | DamageType::Slashing
            )
    }

    pub fn enter_wild_shape(&mut self, form: WildShapeForm) -> Result<(), String> {
        self.enter_wild_shape_with_circle(form, false)
    }

    pub fn enter_wild_shape_with_circle(
        &mut self,
        form: WildShapeForm,
        is_moon_druid: bool,
    ) -> Result<(), String> {
        let druid_lvl = self.class_level("Druid");
        if druid_lvl < 2 {
            return Err("Forma Selvagem requer pelo menos 2 níveis de Druida.".to_string());
        }
        if self.current_hp <= 0 || self.is_incapacitated() {
            return Err("Não é possível usar Forma Selvagem incapacitado ou a 0 PV.".to_string());
        }
        let limits = srd_wild_shape_limits(druid_lvl, is_moon_druid);
        if form.cr > limits.max_cr + 1e-5 {
            return Err(format!(
                "CR {:.2} excede o limite de Forma Selvagem ({:.2}) para Druida nível {}.",
                form.cr, limits.max_cr, druid_lvl
            ));
        }
        if form.has_swim_speed && !limits.can_swim {
            return Err("Forma Selvagem com deslocamento de natação requer Druida nível 4+.".to_string());
        }
        if form.has_fly_speed && !limits.can_fly {
            return Err("Forma Selvagem com deslocamento de voo requer Druida nível 8+.".to_string());
        }
        if druid_lvl < 20 {
            if !self.class_resources.contains_key("wild_shape") {
                self.sync_class_resources();
            }
            self.use_class_resource("wild_shape")?;
        }
        self.wild_shape = Some(form);
        Ok(())
    }

    pub fn revert_wild_shape(&mut self) -> Option<WildShapeForm> {
        self.wild_shape.take()
    }

    pub fn is_wild_shaped(&self) -> bool {
        self.wild_shape.is_some()
    }

    pub fn can_cast_spells_in_current_form(&self) -> bool {
        !self.is_raging && (self.wild_shape.is_none() || self.class_level("Druid") >= 18)
    }

    pub fn effective_ability_score(&self, ability: Ability) -> AbilityScore {
        if let Some(ws) = &self.wild_shape {
            match ability {
                Ability::Strength => return AbilityScore(ws.str_score),
                Ability::Dexterity => return AbilityScore(ws.dex_score),
                Ability::Constitution => return AbilityScore(ws.con_score),
                _ => {}
            }
        }
        match ability {
            Ability::Strength => self.attributes.strength,
            Ability::Dexterity => self.attributes.dexterity,
            Ability::Constitution => self.attributes.constitution,
            Ability::Intelligence => self.attributes.intelligence,
            Ability::Wisdom => self.attributes.wisdom,
            Ability::Charisma => self.attributes.charisma,
        }
    }

    /// Aplica dano unificando `temp_hp`, `WildShapeForm` (com overflow), encerramento de Fúria em 0 PV,
    /// e teste único de Concentração (`DC = max(10, damage / 2)`).
    pub fn take_damage_with_context(
        &mut self,
        damage: i32,
        is_con_save_proficient: bool,
        has_war_caster: bool,
    ) -> (i32, WildShapeDamageResult, Option<CheckResult>) {
        if damage <= 0 {
            return (
                0,
                WildShapeDamageResult {
                    beast_damage: 0,
                    overflow_damage: 0,
                    reverted: false,
                },
                None,
            );
        }

        let temp_absorbed = std::cmp::min(self.temp_hp.max(0), damage);
        self.temp_hp = (self.temp_hp - temp_absorbed).max(0);
        let remaining = damage - temp_absorbed;

        let ws_res = apply_wild_shape_damage(&mut self.wild_shape, remaining);

        let hp_before = self.current_hp;
        self.current_hp = std::cmp::max(0, hp_before - ws_res.overflow_damage);

        let conc_res = if self.current_hp <= 0 {
            self.is_raging = false;
            self.active_concentration = None;
            None
        } else if self.active_concentration.is_some() {
            self.check_concentration_on_damage_with_mode(
                damage,
                is_con_save_proficient,
                has_war_caster,
            )
        } else {
            None
        };

        (temp_absorbed, ws_res, conc_res)
    }

    /// Aplica dano absorvendo primeiro via `temp_hp`, depois `WildShapeForm`, e por fim `current_hp`.
    /// Retorna `(dano_absorvido_por_temp_hp, dano_aplicado_ao_hp_base)`.
    pub fn take_damage(&mut self, damage: i32) -> (i32, i32) {
        let (temp_absorbed, ws_res, _) = self.take_damage_with_context(damage, false, false);
        (temp_absorbed, ws_res.overflow_damage)
    }

    /// Registra Especialização (*Expertise*, dobro do bônus de proficiência) numa perícia.
    pub fn add_expertise(&mut self, skill: Skill) {
        if !self.expertise_skills.contains(&skill) {
            self.expertise_skills.push(skill);
        }
    }

    /// Equipa escudo, bloqueando se já houver arma de Duas Mãos equipada.
    pub fn equip_shield(&mut self, shield: Armor) -> Result<(), String> {
        if self
            .equipped_weapons
            .iter()
            .any(|w| w.has_property(WeaponProperty::TwoHanded))
        {
            return Err(
                "Não é possível equipar escudo enquanto empunha uma arma de duas mãos."
                    .to_string(),
            );
        }
        self.equipped_shield = Some(shield);
        Ok(())
    }

    /// Equipa arma, bloqueando arma de Duas Mãos enquanto um escudo estiver equipado.
    pub fn equip_weapon(&mut self, weapon: Weapon) -> Result<(), String> {
        if weapon.has_property(WeaponProperty::TwoHanded) && self.equipped_shield.is_some() {
            return Err(
                "Não é possível empunhar arma de duas mãos enquanto usa um escudo.".to_string(),
            );
        }
        self.equipped_weapons.push(weapon);
        Ok(())
    }

    /// Define quantidade de munição disponível para um tipo (ex.: "arrows", "bolts").
    pub fn set_ammunition(&mut self, ammo_key: &str, qty: u32) {
        self.ammunition.insert(ammo_key.to_lowercase(), qty);
    }

    /// Consome munição e valida regra *Loading* (besta só dispara 1 vez por ação).
    pub fn fire_ranged_weapon(
        &mut self,
        weapon: &Weapon,
        shot_index_in_action: u8,
    ) -> Result<(), String> {
        if weapon.has_property(WeaponProperty::Loading) && shot_index_in_action > 1 {
            return Err(format!(
                "Arma '{}' possui Recarga (Loading): apenas 1 disparo por ação.",
                weapon.name
            ));
        }
        if weapon
            .properties
            .iter()
            .any(|p| matches!(p, WeaponProperty::Ammunition(_, _)))
        {
            let ammo_key = if weapon.id.contains("crossbow") {
                "bolts"
            } else {
                "arrows"
            };
            let qty = self.ammunition.get(ammo_key).copied().unwrap_or(0);
            if qty == 0 {
                return Err(format!("Sem munição ({}) para '{}'.", ammo_key, weapon.name));
            }
            self.ammunition.insert(ammo_key.to_string(), qty - 1);
        }
        Ok(())
    }

    /// Configura um recurso de classe com cargas máximas (ex.: "action_surge", "bardic_inspiration", "channel_divinity").
    pub fn set_class_resource(&mut self, name: &str, max_uses: u8) {
        let key = name.to_lowercase();
        self.class_resources
            .insert(key.clone(), (max_uses, max_uses));
        let bard_lvl = self.class_level("Bard");
        self.class_resource_cadences
            .entry(key.clone())
            .or_insert_with(|| default_cadence_for_resource(&key, bard_lvl));
    }

    /// Configura um recurso de classe especificando explicitamente a cadência de descanso.
    pub fn set_class_resource_with_cadence(
        &mut self,
        name: &str,
        max_uses: u8,
        cadence: RestCadence,
    ) {
        let key = name.to_lowercase();
        self.class_resources
            .insert(key.clone(), (max_uses, max_uses));
        self.class_resource_cadences.insert(key, cadence);
    }

    /// Consome 1 uso de um recurso de classe, bloqueando se zerado.
    pub fn use_class_resource(&mut self, name: &str) -> Result<u8, String> {
        let key = name.to_lowercase();
        let entry = self
            .class_resources
            .get_mut(&key)
            .ok_or_else(|| format!("Recurso de classe '{}' não encontrado.", name))?;
        if entry.0 == 0 {
            return Err(format!(
                "Recurso '{}' esgotado (0/{}). Descanse para recarregar.",
                name, entry.1
            ));
        }
        entry.0 -= 1;
        Ok(entry.0)
    }

    /// Restaura apenas recursos de Descanso Curto (Pact Magic, Ki, Second Wind, Action Surge, Wild Shape, Bardic Inspiration nv.5+, Sorcerous Restoration nv.20).
    pub fn recharge_short_rest_resources(&mut self) {
        let bard_lvl = self.class_level("Bard");
        for (key, (cur, max)) in self.class_resources.iter_mut() {
            let cadence = self
                .class_resource_cadences
                .get(key)
                .copied()
                .unwrap_or_else(|| default_cadence_for_resource(key, bard_lvl));
            if cadence == RestCadence::ShortRest {
                *cur = *max;
            }
        }
        if let Some(pm) = &mut self.pact_magic {
            pm.recover_all();
        }
        if self.class_level("Sorcerer") >= 20 {
            if let Some((cur, max)) = self.class_resources.get_mut("sorcery_points") {
                *cur = std::cmp::min(*max, cur.saturating_add(4));
            }
        }
    }

    /// Restaura todos os recursos de classe ao máximo.
    pub fn recharge_class_resources(&mut self) {
        for (_, (cur, max)) in self.class_resources.iter_mut() {
            *cur = *max;
        }
    }

    /// Inicia Concentração em uma magia, encerrando imediatamente qualquer concentração anterior.
    pub fn start_concentration(&mut self, spell_name: &str, spell_level: u8) -> Option<String> {
        let ended = self.active_concentration.take().map(|c| c.spell_name);
        self.active_concentration = Some(ActiveConcentration {
            spell_name: spell_name.to_string(),
            spell_level,
        });
        ended
    }

    pub fn break_concentration(&mut self) -> Option<String> {
        self.active_concentration.take().map(|c| c.spell_name)
    }
}

#[cfg(test)]
mod tests {
    use super::super::background::create_acolyte;
    use super::super::class::{Fighter, Wizard};
    use super::super::race::{Elf, Human};
    use super::*;

    #[test]
    fn test_entity_creation_hp_and_race_bonus() {
        // Base CON = 14. Elf doesn't increase CON. Human increases all by +1 (CON becomes 15, modifier still +2).
        let attrs = AbilityScores::new(16, 14, 14, 10, 10, 8);

        let fighter = Entity::new(
            "Bord",
            attrs.clone(),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        // Human adds +1 to all. CON goes from 14 to 15. Mod is still +2.
        // Fighter HitDice = D10 (10) + 2 = 12
        assert_eq!(fighter.get_max_hp(), 12);
        // Destreza vai de 14 para 15
        assert_eq!(fighter.get_max_hp(), 12);
        assert_eq!(fighter.current_hp, 12);

        let wizard = Entity::new(
            "Gandalf",
            attrs,
            ClassVariant::Wizard(Wizard),
            RaceVariant::Elf(Elf),
            create_acolyte(),
        );
        // Wizard HitDice = D6 (6) + 2 = 8
        assert_eq!(wizard.get_max_hp(), 8);
        assert_eq!(wizard.get_max_hp(), 8);
        // Destreza (Elf +2) vai de 14 para 16
        assert_eq!(wizard.attributes.dexterity.0, 16);
    }

    #[test]
    fn test_proficiency_bonus() {
        let attrs = AbilityScores::new(10, 10, 10, 10, 10, 10);
        let mut hero = Entity::new(
            "Hero",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        assert_eq!(hero.proficiency_bonus(), 2); // Nível 1

        // Simulando Nível 5 (adicionando 4 classes fake)
        hero.classes.push(ClassVariant::Fighter(Fighter));
        hero.classes.push(ClassVariant::Fighter(Fighter));
        hero.classes.push(ClassVariant::Fighter(Fighter));
        hero.classes.push(ClassVariant::Fighter(Fighter));

        assert_eq!(hero.total_level(), 5);
        assert_eq!(hero.proficiency_bonus(), 3); // Nível 5 = +3
    }

    #[test]
    fn test_armor_class_calculation() {
        use crate::rules::equipment::armor::{
            create_chain_shirt, create_leather_armor, create_plate_armor, create_shield,
        };

        // Base DEX 16 (+3 bonus). Human adds +1 -> DEX 17 (+3 bonus).
        let attrs = AbilityScores::new(10, 16, 10, 10, 10, 10);
        let mut hero = Entity::new(
            "Rogue",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        // Unarmored: 10 + 3 = 13
        assert_eq!(hero.get_armor_class(), 13);

        // Light Armor (Leather 11 + 3 DEX = 14)
        hero.equipped_armor = Some(create_leather_armor());
        assert_eq!(hero.get_armor_class(), 14);

        // Medium Armor (Chain Shirt 13 + DEX (max +2) = 15)
        hero.equipped_armor = Some(create_chain_shirt());
        assert_eq!(hero.get_armor_class(), 15);

        // Heavy Armor (Plate 18 + DEX (max 0) = 18)
        hero.equipped_armor = Some(create_plate_armor());
        assert_eq!(hero.get_armor_class(), 18);

        // Plate + Shield (+2) = 20
        hero.equipped_shield = Some(create_shield());
        assert_eq!(hero.get_armor_class(), 20);
    }

    #[test]
    fn test_entity_conditions() {
        use crate::rules::conditions::Condition;

        let attrs = AbilityScores::new(10, 10, 10, 10, 10, 10);
        let mut hero = Entity::new(
            "Hero",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        assert!(!hero.has_condition(&Condition::Poisoned));
        assert!(!hero.is_incapacitated());

        hero.add_condition(Condition::Poisoned);
        assert!(hero.has_condition(&Condition::Poisoned));
        assert!(!hero.is_incapacitated()); // Envenenado não incapacita por si só

        hero.add_condition(Condition::Stunned);
        assert!(hero.has_condition(&Condition::Stunned));
        assert!(hero.is_incapacitated()); // Atordoado incapacita!

        hero.remove_condition(&Condition::Stunned);
        assert!(!hero.has_condition(&Condition::Stunned));
        assert!(!hero.is_incapacitated());
    }

    #[test]
    fn test_entity_assassin_subclass() {
        use crate::rules::character::class::Rogue;
        use crate::rules::character::subclass::create_assassin_subclass;

        let attrs = AbilityScores::new(10, 16, 12, 14, 10, 8);
        let mut rogue = Entity::new(
            "Vax",
            attrs,
            ClassVariant::Rogue(Rogue),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        let assassin = create_assassin_subclass();

        // Tentar definir subclasse no nível 1 (deve falhar pois Assassin exige nível 3)
        let res = rogue.set_subclass(assassin.clone());
        assert!(res.is_err());
        assert_eq!(rogue.active_subclass_features().len(), 0);

        // Subir para o Nível 3 e vincular a subclasse Assassin
        rogue.level = 3;
        let res_lvl3 = rogue.set_subclass(assassin);
        assert!(res_lvl3.is_ok());

        // Deve retornar 2 características ativas no nível 3 (Bonus Proficiencies e Assassinate)
        let features = rogue.active_subclass_features();
        assert_eq!(features.len(), 2);
        assert_eq!(features[0].name, "Bonus Proficiencies");
        assert_eq!(features[1].name, "Assassinate");
    }

    #[test]
    fn test_entity_alignment_language_inspiration() {
        use crate::rules::character::active_effects::{ActiveEffect, AppliedEffect};
        use crate::rules::character::alignment::{Alignment, Ethics, Morality};
        use crate::rules::character::class::Fighter;
        use crate::rules::character::language::Language;

        let attrs = AbilityScores::new(10, 10, 10, 10, 10, 10);
        let mut hero = Entity::new(
            "Aragorn",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        // Testar Alinhamento
        hero.alignment = Alignment::new(Ethics::Lawful, Morality::Good);
        assert_eq!(hero.alignment.name(), "Lawful Good");

        // Testar Idiomas
        hero.languages.push(Language::Elvish);
        assert_eq!(hero.languages.len(), 2);
        assert!(hero.languages.contains(&Language::Common));
        assert!(hero.languages.contains(&Language::Elvish));

        // Testar Inspiração
        assert!(!hero.has_inspiration);
        assert!(hero.use_inspiration().is_err());

        hero.grant_inspiration();
        assert!(hero.has_inspiration);
        assert!(hero.use_inspiration().is_ok());
        assert!(!hero.has_inspiration);
    }

    #[test]
    fn test_entity_level_up_and_multiclass() {
        use crate::rules::character::class::{Fighter, Wizard};

        // STR 14, INT 14 -> Atributos adequados para Fighter / Wizard Multiclass
        let attrs = AbilityScores::new(14, 10, 12, 14, 10, 10);
        let mut hero = Entity::new(
            "Gandalftheda",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        assert_eq!(hero.level, 1);
        assert_eq!(hero.total_level(), 1);
        assert_eq!(hero.proficiency_bonus(), 2);
        let initial_hp = hero.get_max_hp();

        // Adiciona XP e sobe de nível na mesma classe (Fighter)
        hero.add_xp(300);
        assert_eq!(hero.xp, 300);
        let res = hero.level_up(ClassVariant::Fighter(Fighter), 6);
        assert!(res.is_ok());

        assert_eq!(hero.level, 2);
        // CON 12 (+1) + 6 HP = +7 HP
        assert_eq!(hero.get_max_hp(), initial_hp + 7);

        // Multiclasse para Wizard (exige INT 13+ e STR 13+ da classe base Fighter)
        let wizard_res = hero.level_up(ClassVariant::Wizard(Wizard), 4);
        assert!(wizard_res.is_ok());

        assert_eq!(hero.level, 3);
        assert_eq!(hero.classes.len(), 3);
        assert_eq!(hero.classes[2].as_trait().get_name(), "Wizard");
    }

    #[test]
    fn test_disease_and_madness_mechanics() {
        use crate::rules::character::class::Fighter;

        let attrs = AbilityScores::new(10, 10, 10, 10, 10, 10);
        let mut hero = Entity::new(
            "TestHero",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        // Test Contracting Disease
        assert!(!hero.has_disease(&Disease::CackleFever));
        hero.contract_disease(Disease::CackleFever);
        assert!(hero.has_disease(&Disease::CackleFever));
        assert!(hero.active_conditions.contains(&Condition::Diseased));

        // Test Inflicting Madness
        let madness = Madness {
            madness_type: MadnessType::ShortTerm,
            description: "Vivid hallucinations".to_string(),
            duration_minutes: Some(10),
        };
        hero.inflict_madness(madness);
        assert!(hero.has_madness(MadnessType::ShortTerm));
        assert!(hero.active_conditions.contains(&Condition::Madness));

        // Test Curing Disease
        hero.cure_disease(&Disease::CackleFever);
        assert!(!hero.has_disease(&Disease::CackleFever));
        assert!(!hero.active_conditions.contains(&Condition::Diseased));

        // Test Curing Madness
        hero.cure_madness(MadnessType::ShortTerm);
        assert!(!hero.has_madness(MadnessType::ShortTerm));
        assert!(!hero.active_conditions.contains(&Condition::Madness));
    }

    #[test]
    fn test_entity_equipped_magic_items() {
        use crate::rules::character::active_effects::ActiveEffect;
        use crate::rules::equipment::magic_items::{
            Attunement, MagicItem, MagicItemEffect, MagicItemType, Rarity,
        };

        let attrs = AbilityScores::new(10, 10, 10, 10, 10, 10);
        let mut hero = Entity::new(
            "Hero",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        let initial_ac = hero.get_armor_class(); // 10
        let initial_hp = hero.get_max_hp();

        let ring_of_protection = MagicItem::new_with_effects(
            "Ring of Protection",
            MagicItemType::Ring,
            Rarity::Rare,
            Attunement::Required,
            None,
            vec![MagicItemEffect::Passive(ActiveEffect::BonusAC(1))],
            "You gain a +1 bonus to AC.",
        );

        let amulet_of_health = MagicItem::new_with_effects(
            "Amulet of Health",
            MagicItemType::WondrousItem,
            Rarity::Rare,
            Attunement::Required,
            None,
            vec![MagicItemEffect::Passive(ActiveEffect::IncreaseMaxHP(10))],
            "Increases max HP.",
        );

        hero.equip_magic_item(ring_of_protection).unwrap();
        hero.equip_magic_item(amulet_of_health).unwrap();

        assert_eq!(hero.get_armor_class(), initial_ac + 1);
        assert_eq!(hero.get_max_hp(), initial_hp + 10);
    }

    struct EntityRollGuard;
    impl EntityRollGuard {
        fn new(rolls: &[i32]) -> Self {
            crate::dice::clear_test_rolls();
            crate::dice::push_test_rolls(rolls);
            Self
        }
    }
    impl Drop for EntityRollGuard {
        fn drop(&mut self) {
            crate::dice::clear_test_rolls();
        }
    }

    #[test]
    fn test_f1_level_up_progression_slots_and_barbarian_l20() {
        use crate::rules::character::class::{Barbarian, Paladin, Warlock};

        // Wizard L1 -> L5 gains L3 slots and 5 hit dice
        let mut wiz = Entity::new(
            "Merlin",
            AbilityScores::new(8, 12, 13, 16, 10, 10),
            ClassVariant::Wizard(Wizard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        for _ in 0..4 {
            wiz.level_up(ClassVariant::Wizard(Wizard), 4).unwrap();
        }
        assert_eq!(wiz.total_level(), 5);
        assert_eq!(wiz.hit_dice_remaining, 5);
        assert_eq!(wiz.spell_slots.as_ref().unwrap().slots[0].max, 4);
        assert_eq!(wiz.spell_slots.as_ref().unwrap().slots[1].max, 3);
        assert_eq!(wiz.spell_slots.as_ref().unwrap().slots[2].max, 2);

        // Paladin L1 has no slots; L2 gains 2x L1 slots; L5 gains Extra Attack
        let mut pal = Entity::new(
            "Arthur",
            AbilityScores::new(16, 10, 14, 10, 10, 14),
            ClassVariant::Paladin(Paladin),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        assert!(pal.spell_slots.is_none());
        pal.level_up(ClassVariant::Paladin(Paladin), 6).unwrap();
        assert_eq!(pal.spell_slots.as_ref().unwrap().slots[0].max, 2);
        for _ in 0..3 {
            pal.level_up(ClassVariant::Paladin(Paladin), 6).unwrap();
        }
        assert_eq!(pal.extra_attacks_count(), 2);

        // Warlock L1 -> L11 Pact Magic (3 slots of 5th level)
        let mut lock = Entity::new(
            "Vex",
            AbilityScores::new(8, 14, 14, 10, 10, 16),
            ClassVariant::Warlock(Warlock),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        assert_eq!(lock.pact_magic.unwrap().max_slots, 1);
        for _ in 0..10 {
            lock.level_up(ClassVariant::Warlock(Warlock), 5).unwrap();
        }
        let pm = lock.pact_magic.unwrap();
        assert_eq!(pm.max_slots, 3);
        assert_eq!(pm.slot_level, 5);
        assert!(lock.has_spell_slot(1));
        assert!(lock.consume_spell_slot(5));
        assert_eq!(lock.pact_magic.unwrap().current_slots, 2);

        // Barbarian L20 Primal Champion (+4 STR/CON up to 24, HP bonus once)
        let mut barb = Entity::new(
            "Grog",
            AbilityScores::new(19, 14, 19, 8, 10, 10), // Human +1 => STR 20, CON 20
            ClassVariant::Barbarian(Barbarian),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let base_str = barb.attributes.strength.0;
        let base_con = barb.attributes.constitution.0;
        assert_eq!(base_str, 20);
        assert_eq!(base_con, 20);
        for _ in 0..19 {
            barb.level_up(ClassVariant::Barbarian(Barbarian), 7).unwrap();
        }
        assert_eq!(barb.attributes.strength.0, 24);
        assert_eq!(barb.attributes.constitution.0, 24);
        assert!(barb.primal_champion_applied);
        let hp_after_20 = barb.get_max_hp();
        barb.sync_progression();
        assert_eq!(barb.get_max_hp(), hp_after_20);
    }

    #[test]
    fn test_f2_unarmored_defense_barbarian_monk_and_rage() {
        use crate::rules::character::class::{Barbarian, Monk};
        use crate::rules::equipment::armor::{
            create_chain_shirt, create_leather_armor, create_plate_armor, create_shield,
        };

        let mut barb = Entity::new(
            "Conan",
            AbilityScores::new(16, 14, 16, 8, 10, 10), // Human +1 -> DEX 15(+2), CON 17(+3)
            ClassVariant::Barbarian(Barbarian),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        assert_eq!(barb.get_armor_class(), 15); // 10 + 2 + 3
        barb.equipped_shield = Some(create_shield());
        assert_eq!(barb.get_armor_class(), 17); // Shield allowed for Barbarian
        barb.equipped_armor = Some(create_chain_shirt()); // 13 + 2 + 2 = 17 (no CON)
        assert_eq!(barb.get_armor_class(), 17);

        let mut monk = Entity::new(
            "Lee",
            AbilityScores::new(10, 16, 12, 10, 16, 10), // Human +1 -> DEX 17(+3), WIS 17(+3)
            ClassVariant::Monk(Monk),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        assert_eq!(monk.get_armor_class(), 16); // 10 + 3 + 3
        monk.equipped_shield = Some(create_shield());
        assert_eq!(monk.get_armor_class(), 15); // 10 + 3 + 2 (loses WIS!)
        monk.equipped_shield = None;
        monk.equipped_armor = Some(create_leather_armor());
        assert_eq!(monk.get_armor_class(), 14); // 11 + 3 (loses WIS!)

        barb.equipped_armor = None;
        barb.start_concentration("Hex", 1);
        assert_eq!(barb.enter_rage().unwrap(), 2);
        assert!(barb.is_raging);
        assert!(barb.active_concentration.is_none());
        assert!(!barb.can_cast_spells_in_current_form());
        assert!(barb.rage_bps_resistance_applies(DamageType::Slashing));
        assert!(!barb.rage_bps_resistance_applies(DamageType::Fire));
        barb.equipped_armor = Some(create_plate_armor());
        assert_eq!(barb.rage_damage_bonus(), 0);
        assert!(!barb.rage_bps_resistance_applies(DamageType::Slashing));
    }

    #[test]
    fn test_f3_druid_wild_shape_limits_and_overflow() {
        use crate::rules::character::active_effects::{ActiveEffect, AppliedEffect, DurationType};
        use crate::rules::character::class::Druid;

        let mut druid = Entity::new(
            "Keyleth",
            AbilityScores::new(10, 14, 14, 12, 16, 10),
            ClassVariant::Druid(Druid),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        druid.level = 2;
        druid.base_max_hp = 20;
        druid.current_hp = 20;
        druid.sync_class_resources();

        let invalid_swim = WildShapeForm {
            beast_name: "Giant Frog".to_string(),
            max_hp: 18,
            current_hp: 18,
            armor_class: 11,
            str_score: 12,
            dex_score: 13,
            con_score: 11,
            speed_ft: 30,
            cr: 0.25,
            has_swim_speed: true,
            has_fly_speed: false,
        };
        assert!(druid.enter_wild_shape(invalid_swim).is_err());

        let wolf = WildShapeForm {
            beast_name: "Dire Wolf".to_string(),
            max_hp: 37,
            current_hp: 10,
            armor_class: 14,
            str_score: 17,
            dex_score: 15,
            con_score: 15,
            speed_ft: 50,
            cr: 1.0,
            has_swim_speed: false,
            has_fly_speed: false,
        };
        // Non-Moon L2 cannot pick CR 1.0, Moon L2 can!
        assert!(druid.enter_wild_shape(wolf.clone()).is_err());
        druid.enter_wild_shape_with_circle(wolf, true).unwrap();
        assert!(druid.is_wild_shaped());
        assert!(!druid.can_cast_spells_in_current_form());
        assert_eq!(druid.get_armor_class(), 14);
        assert_eq!(druid.effective_ability_score(Ability::Strength).0, 17);

        // Barkskin raises beast AC to 16
        druid.add_effect(AppliedEffect {
            effect: ActiveEffect::MinimumAC(16),
            duration: DurationType::Concentration,
            source_name: "Barkskin".to_string(),
        });
        assert_eq!(druid.get_armor_class(), 16);

        // 15 damage: 10 absorbed by beast HP, reverts, 5 overflows to Druid base HP (20 -> 15)
        let (_tmp, ws_res, _) = druid.take_damage_with_context(15, false, false);
        assert_eq!(ws_res.beast_damage, 10);
        assert_eq!(ws_res.overflow_damage, 5);
        assert!(ws_res.reverted);
        assert!(!druid.is_wild_shaped());
        assert_eq!(druid.current_hp, 15);
    }

    #[test]
    fn test_f5_f6_incapacitation_concentration_and_heal() {
        use crate::rules::adventuring::Restable;
        use crate::rules::character::active_effects::{ActiveEffect, AppliedEffect, DurationType};
        use crate::rules::character::class::{Bard, Monk, Warlock};

        let mut monk = Entity::new(
            "Aang",
            AbilityScores::new(10, 16, 14, 10, 16, 10),
            ClassVariant::Monk(Monk),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        monk.level = 14; // Diamond Soul -> all saving throws proficient
        monk.base_max_hp = 80;
        monk.current_hp = 80;
        monk.feats.push("War Caster".to_string());
        monk.start_concentration("Haste", 3);

        // Even damage absorbed by temp_hp triggers Concentration check (War Caster => 2 rolls, prof => +2+5=+7)
        monk.grant_temp_hp(20);
        {
            let _g = EntityRollGuard::new(&[4, 12]); // Advantage picks 12 + 7 = 19 vs DC 10
            let (tmp, ws, conc) = monk.take_damage_with_context(10, false, false);
            assert_eq!(tmp, 10);
            assert_eq!(ws.overflow_damage, 0);
            assert_eq!(conc.as_ref().unwrap().roll_result.rolls.len(), 2);
            assert_eq!(conc.as_ref().unwrap().is_success, Some(true));
            assert!(monk.active_concentration.is_some());
        }

        // ApplyCondition(Paralyzed) marks incapacitated AND drops concentration
        monk.add_effect(AppliedEffect {
            effect: ActiveEffect::ApplyCondition(Condition::Paralyzed),
            duration: DurationType::Concentration,
            source_name: "Hold Person".to_string(),
        });
        assert!(monk.is_incapacitated());
        assert!(monk.active_concentration.is_none());

        // SuppressCondition suppresses Charmed
        monk.add_condition(Condition::Charmed);
        assert!(monk.has_condition(&Condition::Charmed));
        monk.add_effect(AppliedEffect {
            effect: ActiveEffect::SuppressCondition(Condition::Charmed),
            duration: DurationType::Concentration,
            source_name: "Calm Emotions".to_string(),
        });
        assert!(!monk.has_condition(&Condition::Charmed));

        // Warlock & Bard short rest vs long rest
        let mut lock = Entity::new(
            "Hex",
            AbilityScores::new(8, 14, 14, 10, 10, 16),
            ClassVariant::Warlock(Warlock),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        assert!(lock.consume_spell_slot(1));
        assert_eq!(lock.short_rest(0).unwrap(), 0);
        assert_eq!(lock.pact_magic.unwrap().current_slots, 1);

        let mut bard = Entity::new(
            "Scanlan",
            AbilityScores::new(8, 14, 12, 10, 10, 16),
            ClassVariant::Bard(Bard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        bard.use_class_resource("bardic_inspiration").unwrap();
        bard.short_rest(0).unwrap();
        // Bard L1 bardic_inspiration does NOT recover on short rest
        assert_eq!(
            bard.class_resources.get("bardic_inspiration").unwrap().0,
            bard.class_resources.get("bardic_inspiration").unwrap().1 - 1
        );
        bard.level = 5;
        bard.sync_progression();
        bard.short_rest(0).unwrap();
        assert_eq!(
            bard.class_resources.get("bardic_inspiration").unwrap().0,
            bard.class_resources.get("bardic_inspiration").unwrap().1
        );
    }

    #[test]
    fn test_half_caster_l1_multiclass_slots_and_monk_barb_shield_ac() {
        use crate::rules::character::class::{Barbarian, Monk, Paladin, Ranger};
        use crate::rules::equipment::armor::create_shield;

        // Paladin 1 / Ranger 1 -> 0 slots
        let mut pr = Entity::new(
            "HalfL1",
            AbilityScores::new(14, 14, 12, 10, 14, 14),
            ClassVariant::Paladin(Paladin),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        pr.level_up(ClassVariant::Ranger(Ranger), 6).unwrap();
        assert!(pr.spell_slots.is_none());

        // Paladin 3 -> 3 L1 slots; adding Ranger 1 keeps 3 L1 slots
        let mut p3 = Entity::new(
            "Pal3",
            AbilityScores::new(14, 14, 12, 10, 14, 14),
            ClassVariant::Paladin(Paladin),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        p3.level_up(ClassVariant::Paladin(Paladin), 6).unwrap();
        p3.level_up(ClassVariant::Paladin(Paladin), 6).unwrap();
        assert_eq!(p3.spell_slots.as_ref().unwrap().slots[0].max, 3);
        p3.level_up(ClassVariant::Ranger(Ranger), 6).unwrap();
        assert_eq!(p3.spell_slots.as_ref().unwrap().slots[0].max, 3);
        p3.level_up(ClassVariant::Ranger(Ranger), 6).unwrap();
        assert_eq!(p3.spell_slots.as_ref().unwrap().slots[0].max, 3);
        p3.level_up(ClassVariant::Ranger(Ranger), 6).unwrap();
        assert_eq!(p3.spell_slots.as_ref().unwrap().slots[0].max, 3);

        // Monk 1 / Barbarian 1 with shield cannot fall through to Barbarian Unarmored Defense
        let mut monk_barb = Entity::new(
            "MonkBarb",
            AbilityScores::new(14, 14, 16, 10, 12, 10), // Human +1 => DEX 15(+2), CON 17(+3), WIS 13(+1)
            ClassVariant::Monk(Monk),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        monk_barb.level_up(ClassVariant::Barbarian(Barbarian), 7).unwrap();
        assert_eq!(monk_barb.get_armor_class(), 13); // 10 + 2 + 1
        monk_barb.equipped_shield = Some(create_shield());
        assert_eq!(monk_barb.get_armor_class(), 14); // 10 + 2 + 2 (no CON, no WIS)

        // Barbarian 1 / Monk 1 with shield gets Barbarian Unarmored Defense + Shield
        let mut barb_monk = Entity::new(
            "BarbMonk",
            AbilityScores::new(14, 14, 16, 10, 12, 10),
            ClassVariant::Barbarian(Barbarian),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        barb_monk.level_up(ClassVariant::Monk(Monk), 5).unwrap();
        barb_monk.equipped_shield = Some(create_shield());
        assert_eq!(barb_monk.get_armor_class(), 17); // 10 + 2 + 3 + 2
    }

    #[test]
    fn test_minor_remediations_asi_atomicity_slippery_mind_and_unconscious_wild_shape() {
        use crate::rules::character::active_effects::{ActiveEffect, AppliedEffect, DurationType};
        use crate::rules::character::class::{Druid, Rogue};

        // 1. Atomic ASI cap validation: (Strength, Constitution) when CON == 20 fails without mutating STR or HP
        let mut hero = Entity::new(
            "AsiTest",
            AbilityScores::new(15, 10, 19, 10, 10, 10), // Human +1 => STR 16, CON 20
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let max_hp_before = hero.base_max_hp;
        let res = hero.apply_ability_score_improvement(Ability::Strength, Some(Ability::Constitution));
        assert!(res.is_err());
        assert_eq!(hero.attributes.strength.0, 16);
        assert_eq!(hero.base_max_hp, max_hp_before);

        // 2. Rogue L15 Slippery Mind (Wisdom save proficiency)
        let mut rogue = Entity::new(
            "Vax",
            AbilityScores::new(10, 16, 12, 10, 12, 10),
            ClassVariant::Rogue(Rogue),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        rogue.level = 14;
        assert!(!rogue.is_saving_throw_proficient(Ability::Wisdom));
        rogue.level = 15;
        assert!(rogue.is_saving_throw_proficient(Ability::Wisdom));

        // 3. Unconscious via add_condition and add_effect reverts Wild Shape
        let mut druid = Entity::new(
            "Keyleth",
            AbilityScores::new(10, 12, 12, 10, 16, 10),
            ClassVariant::Druid(Druid),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        druid.level = 2;
        druid.sync_progression();
        let wolf = WildShapeForm {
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
        druid.enter_wild_shape(wolf.clone()).unwrap();
        druid.add_condition(Condition::Unconscious);
        assert!(!druid.is_wild_shaped());

        druid.remove_condition(&Condition::Unconscious);
        druid.enter_wild_shape(wolf).unwrap();
        druid.add_effect(AppliedEffect {
            effect: ActiveEffect::Multiple(vec![ActiveEffect::ApplyCondition(Condition::Unconscious)]),
            duration: DurationType::DurationMinutes(1),
            source_name: "Sleep".to_string(),
        });
        assert!(!druid.is_wild_shaped());
    }
}
