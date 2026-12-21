use crate::dice::{Dice, DiceMode, RollResult};
use crate::rules::character::attributes::Ability;
use crate::rules::character::class::{srd_rage_bonus, srd_sneak_attack_dice};
use crate::rules::character::entity::Entity;
use crate::rules::character::race::Size;
use crate::rules::checks::resolve_check_mode;
use crate::rules::combat::cover::Cover;
use crate::rules::conditions::Condition;
use crate::rules::equipment::weapons::{DamageType, Weapon, WeaponProperty};
use serde::{Deserialize, Serialize};
use std::str::FromStr;

/// Afinidade da Entidade a determinado tipo de dano
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DamageAffinity {
    Normal,
    Resistant,  // Metade do dano (arredondado para baixo)
    Immune,     // Dano zerado (0)
    Vulnerable, // Dobro do dano (2x)
}

/// Contexto tático opcional para resolução completa segundo o SRD 5.1
#[derive(Debug, Clone, Copy)]
pub struct AttackContext {
    pub within_5ft: bool,
    pub is_long_range: bool,
    pub hostile_within_5ft_of_ranged: bool,
    pub ally_within_5ft_of_target: bool,
    pub use_sneak_attack: bool,
    pub sneak_attack_already_used: bool,
    pub is_offhand_two_weapon: bool,
    pub use_versatile_two_handed: bool,
    pub cover: Cover,
    pub attacker_raging: bool,
    pub defender_raging: bool,
    pub spellcasting_ability: Option<Ability>,
}

impl Default for AttackContext {
    fn default() -> Self {
        Self {
            within_5ft: true,
            is_long_range: false,
            hostile_within_5ft_of_ranged: false,
            ally_within_5ft_of_target: false,
            use_sneak_attack: false,
            sneak_attack_already_used: false,
            is_offhand_two_weapon: false,
            use_versatile_two_handed: false,
            cover: Cover::None,
            attacker_raging: false,
            defender_raging: false,
            spellcasting_ability: None,
        }
    }
}

fn active_effect_ignores_half_cover(
    effect: &crate::rules::character::active_effects::ActiveEffect,
) -> bool {
    match effect {
        crate::rules::character::active_effects::ActiveEffect::IgnoreHalfCover => true,
        crate::rules::character::active_effects::ActiveEffect::Multiple(list) => {
            list.iter().any(active_effect_ignores_half_cover)
        }
        _ => false,
    }
}

fn active_effect_spell_attack_bonus(
    effect: &crate::rules::character::active_effects::ActiveEffect,
) -> i32 {
    match effect {
        crate::rules::character::active_effects::ActiveEffect::BonusSpellAttack(val) => {
            val.trim().parse::<i32>().unwrap_or(0)
        }
        crate::rules::character::active_effects::ActiveEffect::Multiple(list) => list
            .iter()
            .map(active_effect_spell_attack_bonus)
            .max()
            .unwrap_or(0),
        _ => 0,
    }
}

pub(crate) fn spell_attack_item_bonus(entity: &Entity) -> i32 {
    let from_effects = entity
        .applied_effects
        .iter()
        .map(|e| active_effect_spell_attack_bonus(&e.effect))
        .max()
        .unwrap_or(0);
    let from_items = entity
        .equipped_magic_items
        .iter()
        .flat_map(|item| item.effects.iter())
        .filter_map(|me| match me {
            crate::rules::equipment::magic_items::MagicItemEffect::Passive(eff) => {
                Some(active_effect_spell_attack_bonus(eff))
            }
            _ => None,
        })
        .max()
        .unwrap_or(0);
    from_effects.max(from_items)
}

/// Resultado da Resolução de um Ataque
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AttackResult {
    pub attack_roll: RollResult,
    pub target_ac: i32,
    pub is_hit: bool,
    pub is_critical_hit: bool,
    pub is_critical_fail: bool,
    pub raw_damage: i32,
    pub final_damage: i32,
    pub damage_type: DamageType,
    pub affinity: DamageAffinity,
}

fn blocked_attack_result(
    target_ac: i32,
    damage_type: DamageType,
    affinity: DamageAffinity,
) -> AttackResult {
    AttackResult {
        attack_roll: RollResult {
            rolls: vec![],
            selected_roll: 0,
            modifier: 0,
            total: 0,
            is_critical_hit: false,
            is_critical_fail: false,
        },
        target_ac,
        is_hit: false,
        is_critical_hit: false,
        is_critical_fail: false,
        raw_damage: 0,
        final_damage: 0,
        damage_type,
        affinity,
    }
}

pub fn class_level(entity: &Entity, class_name: &str) -> u8 {
    entity.class_level(class_name)
}

pub fn is_entity_raging(entity: &Entity) -> bool {
    if entity.is_raging || entity.has_condition(&Condition::Berserk) {
        return true;
    }
    if entity.active_conditions.iter().any(|c| {
        matches!(
            c,
            Condition::Custom(s)
                if s.eq_ignore_ascii_case("rage")
                    || s.eq_ignore_ascii_case("raging")
                    || s.eq_ignore_ascii_case("fúria")
                    || s.eq_ignore_ascii_case("furia")
        )
    }) {
        return true;
    }
    entity.applied_effects.iter().any(|e| {
        e.source_name.eq_ignore_ascii_case("Rage") || e.source_name.eq_ignore_ascii_case("Raging")
    })
}

pub fn rage_damage_bonus(barbarian_level: u8) -> i32 {
    if barbarian_level == 0 {
        0
    } else {
        srd_rage_bonus(barbarian_level)
    }
}

/// Resolve um ataque completo de um Atacante contra um Defensor usando uma Arma.
pub fn resolve_attack(
    attacker: &mut Entity,
    defender: &mut Entity,
    weapon: &Weapon,
    is_proficient: bool,
    mode: DiceMode,
    affinity: DamageAffinity,
) -> AttackResult {
    resolve_attack_with_context(
        attacker,
        defender,
        weapon,
        is_proficient,
        mode,
        affinity,
        AttackContext::default(),
    )
}

/// Resolve ataque com contexto tático completo (alcance, Sneak Attack, Duas Armas, Condições, Cobertura, Fúria).
pub fn resolve_attack_with_context(
    attacker: &mut Entity,
    defender: &mut Entity,
    weapon: &Weapon,
    is_proficient: bool,
    mode: DiceMode,
    affinity: DamageAffinity,
    context: AttackContext,
) -> AttackResult {
    // Criatura a 0 PV ou Incapacitada não pode realizar ataques
    if attacker.current_hp <= 0 || attacker.is_incapacitated() {
        return blocked_attack_result(defender.get_armor_class(), weapon.damage_type, affinity);
    }

    // SRD 5.1 (Charmed): criatura enfeitiçada não pode atacar o encantador.
    if attacker.is_charmed_by(&defender.name) {
        return blocked_attack_result(defender.get_armor_class(), weapon.damage_type, affinity);
    }

    // SRD 5.1 (Total Cover): cobertura total impede ser alvo direto de ataque.
    if context.cover.blocks_direct_target() {
        return blocked_attack_result(defender.get_armor_class(), weapon.damage_type, affinity);
    }

    let is_ranged_attack = matches!(
        weapon.category,
        crate::rules::equipment::weapons::WeaponCategory::SimpleRanged
            | crate::rules::equipment::weapons::WeaponCategory::MartialRanged
    ) || (!context.within_5ft
        && weapon
            .properties
            .iter()
            .any(|p| matches!(p, WeaponProperty::Thrown(_, _))));

    let is_spell_attack = weapon.id.starts_with("spell_");

    let mut has_advantage_effect = defender.applied_effects.iter().any(|e| {
        matches!(
            e.effect,
            crate::rules::character::active_effects::ActiveEffect::GrantsAdvantageToAttackers
        )
    });
    let mut has_disadvantage_effect = defender.applied_effects.iter().any(|e| {
        matches!(
            e.effect,
            crate::rules::character::active_effects::ActiveEffect::DisadvantageOnAttacksAgainstMe
        )
    });

    // Condições do atacante e do defensor segundo SRD 5.1 (Apêndice A)
    if attacker.has_condition(&Condition::Invisible) {
        has_advantage_effect = true;
    }
    if defender.has_condition(&Condition::Blinded)
        || defender.has_condition(&Condition::Paralyzed)
        || defender.has_condition(&Condition::Petrified)
        || defender.has_condition(&Condition::Stunned)
        || defender.has_condition(&Condition::Restrained)
        || defender.has_condition(&Condition::Unconscious)
    {
        has_advantage_effect = true;
    }
    if defender.has_condition(&Condition::Prone) {
        if !is_ranged_attack && context.within_5ft {
            has_advantage_effect = true;
        } else {
            has_disadvantage_effect = true;
        }
    }

    if attacker.has_condition(&Condition::Blinded)
        || attacker.has_condition(&Condition::Poisoned)
        || attacker.has_condition(&Condition::Frightened)
        || attacker.has_condition(&Condition::Prone)
        || attacker.has_condition(&Condition::Restrained)
        || defender.has_condition(&Condition::Invisible)
    {
        has_disadvantage_effect = true;
    }

    // Criatura Pequena usando arma Pesada tem Desvantagem (SRD 5.1)
    if attacker.size() == Size::Small && weapon.has_property(WeaponProperty::Heavy) {
        has_disadvantage_effect = true;
    }

    // Ataque à distância em alcance longo ou com inimigo adjacente não-incapacitado a 5 ft
    if is_ranged_attack && (context.is_long_range || context.hostile_within_5ft_of_ranged) {
        has_disadvantage_effect = true;
    }

    if is_spell_attack {
        let has_spell_disadvantage = defender.applied_effects.iter().any(|e| {
            matches!(e.effect, crate::rules::character::active_effects::ActiveEffect::DisadvantageOnSpellAttacksAgainstMe)
        });
        has_disadvantage_effect = has_disadvantage_effect || has_spell_disadvantage;
    }

    let has_creature_type_disadvantage = attacker.applied_effects.iter().any(|e| {
        if let crate::rules::character::active_effects::ActiveEffect::DisadvantageOnAttacksAgainstCreatureType(ctype) = &e.effect {
            ctype == &defender.get_creature_type()
        } else {
            false
        }
    });
    has_disadvantage_effect = has_disadvantage_effect || has_creature_type_disadvantage;

    let final_mode = resolve_check_mode(mode, has_advantage_effect, has_disadvantage_effect);

    let str_mod = attacker.effective_ability_score(Ability::Strength).modifier() as i32;
    let dex_mod = attacker.effective_ability_score(Ability::Dexterity).modifier() as i32;

    // Se a arma tiver Acuidade (Finesse), utiliza o maior modificador entre FOR e DES
    let is_ranged_weapon = matches!(
        weapon.category,
        crate::rules::equipment::weapons::WeaponCategory::SimpleRanged
            | crate::rules::equipment::weapons::WeaponCategory::MartialRanged
    );

    let ability_mod = if is_spell_attack {
        if let Some(spell_ab) = context.spellcasting_ability {
            attacker.effective_ability_score(spell_ab).modifier() as i32
        } else {
            let int_mod = attacker
                .effective_ability_score(Ability::Intelligence)
                .modifier() as i32;
            let wis_mod = attacker
                .effective_ability_score(Ability::Wisdom)
                .modifier() as i32;
            let cha_mod = attacker
                .effective_ability_score(Ability::Charisma)
                .modifier() as i32;
            int_mod.max(wis_mod).max(cha_mod)
        }
    } else if weapon.has_property(WeaponProperty::Finesse) {
        str_mod.max(dex_mod)
    } else if is_ranged_weapon {
        dex_mod
    } else {
        str_mod
    };

    // INVISIBILITY HOOK: Attacking breaks invisibility
    if attacker.has_condition(&Condition::Invisible) {
        attacker.remove_condition(&Condition::Invisible);
    }

    let mut attack_mod = ability_mod;
    if is_proficient {
        attack_mod += attacker.proficiency_bonus();
    }

    let mut magic_weapon_bonus = if is_spell_attack { 0 } else { weapon.magic_bonus };
    if !is_spell_attack {
        for applied in &attacker.applied_effects {
            if let crate::rules::character::active_effects::ActiveEffect::MagicWeaponBonus(b) =
                &applied.effect
            {
                magic_weapon_bonus = std::cmp::max(magic_weapon_bonus, *b as i32);
            }
        }
    }
    let magic_spell_bonus = if is_spell_attack {
        spell_attack_item_bonus(attacker)
    } else {
        0
    };
    attack_mod += magic_weapon_bonus + magic_spell_bonus;

    let mut target_ac = defender.get_armor_class();
    if is_ranged_attack {
        for e in &defender.applied_effects {
            if let crate::rules::character::active_effects::ActiveEffect::BonusACAgainstRanged(b) =
                &e.effect
            {
                target_ac += b;
            }
        }
    }

    // Cobertura (+2 Meia, +5 Três Quartos), respeitando IgnoreHalfCover para ataques mágicos
    let ignores_half = is_spell_attack
        && (attacker
            .applied_effects
            .iter()
            .any(|e| active_effect_ignores_half_cover(&e.effect))
            || attacker.equipped_magic_items.iter().any(|item| {
                item.effects.iter().any(|me| match me {
                    crate::rules::equipment::magic_items::MagicItemEffect::Passive(eff) => {
                        active_effect_ignores_half_cover(eff)
                    }
                    _ => false,
                })
            }));
    let cover_ac = if ignores_half && context.cover == Cover::Half {
        0
    } else {
        context.cover.ac_bonus()
    };
    target_ac += cover_ac;

    // Verifica se o defensor está sob o efeito de Sanctuary
    let is_sanctuary_blocked = defender
        .applied_effects
        .iter()
        .any(|e| e.source_name == "Sanctuary");
    if is_sanctuary_blocked {
        let wis_save = crate::rules::checks::roll_saving_throw(
            attacker,
            Ability::Wisdom,
            false,
            final_mode,
            Some(13),
        );
        if !wis_save.is_success.unwrap_or(false) {
            let mut result_roll = Dice::new(20, 1, attack_mod, final_mode).roll();
            result_roll.total = 0;
            return AttackResult {
                attack_roll: result_roll,
                target_ac,
                is_hit: false,
                is_critical_hit: false,
                is_critical_fail: false,
                raw_damage: 0,
                final_damage: 0,
                damage_type: weapon.damage_type,
                affinity,
            };
        }
    }

    // Rolagem de Ataque
    let attack_dice = Dice::new(20, 1, attack_mod, final_mode);
    let attack_roll = attack_dice.roll();

    let mut is_critical_hit = attack_roll.is_critical_hit;
    let is_critical_fail = attack_roll.is_critical_fail;

    let mut is_hit = if is_critical_fail {
        false
    } else if is_critical_hit {
        true
    } else {
        attack_roll.total >= target_ac
    };

    // SRD 5.1: qualquer acerto corpo a corpo a até 5 ft contra Paralyzed ou Unconscious é crítico automático!
    if is_hit
        && !is_ranged_attack
        && context.within_5ft
        && (defender.has_condition(&Condition::Paralyzed)
            || defender.has_condition(&Condition::Unconscious))
    {
        is_critical_hit = true;
    }

    // Imunidade a Acertos Críticos (ex: Adamantine Armor)
    if is_critical_hit {
        let is_immune_to_crit = defender.applied_effects.iter().any(|e| {
            matches!(
                e.effect,
                crate::rules::character::active_effects::ActiveEffect::ImmuneToCriticalHits
            )
        });
        if is_immune_to_crit {
            is_critical_hit = false;
        }
    }

    // MIRROR IMAGE HOOK
    if is_hit {
        let mut image_index = None;
        let mut images_left = 0;
        for (i, applied) in defender.applied_effects.iter().enumerate() {
            if let crate::rules::character::active_effects::ActiveEffect::MirrorImage(count) =
                applied.effect
            {
                image_index = Some(i);
                images_left = count;
                break;
            }
        }

        if let Some(idx) = image_index {
            if images_left > 0 {
                let target_roll = match images_left {
                    3 => 6,
                    2 => 8,
                    _ => 11,
                };
                let image_roll = Dice::new(20, 1, 0, DiceMode::Normal).roll();
                if image_roll.total >= target_roll {
                    is_hit = false;
                    if images_left == 1 {
                        defender.applied_effects.remove(idx);
                    } else {
                        defender.applied_effects[idx].effect =
                            crate::rules::character::active_effects::ActiveEffect::MirrorImage(
                                images_left - 1,
                            );
                    }
                }
            }
        }
    }

    if !is_hit {
        return AttackResult {
            attack_roll,
            target_ac,
            is_hit: false,
            is_critical_hit,
            is_critical_fail,
            raw_damage: 0,
            final_damage: 0,
            damage_type: weapon.damage_type,
            affinity,
        };
    }

    // Cálculo do Dano (incluindo Versátil 2M)
    let chosen_dice_str = if context.use_versatile_two_handed {
        weapon
            .properties
            .iter()
            .find_map(|p| match p {
                WeaponProperty::Versatile(d) => Some(d.as_str()),
                _ => None,
            })
            .unwrap_or(weapon.damage_dice.as_str())
    } else {
        weapon.damage_dice.as_str()
    };

    let mut base_dice =
        Dice::from_str(chosen_dice_str).unwrap_or_else(|_| Dice::new(6, 1, 0, DiceMode::Normal));

    if is_critical_hit {
        base_dice.quantity *= 2;
    }

    let damage_ability_mod = if is_spell_attack || (context.is_offhand_two_weapon && ability_mod > 0) {
        0
    } else {
        ability_mod
    };

    // Bônus de dano da Fúria do Bárbaro: apenas ataque corpo a corpo baseado em FOR (e sem armadura pesada)
    let attacker_raging = context.attacker_raging || is_entity_raging(attacker);
    let barb_level = class_level(attacker, "Barbarian");
    let uses_str_melee = !is_ranged_weapon
        && !is_ranged_attack
        && !is_spell_attack
        && (!weapon.has_property(WeaponProperty::Finesse) || str_mod >= dex_mod);
    let rage_bonus =
        if attacker_raging && uses_str_melee && barb_level > 0 && !attacker.is_wearing_heavy_armor()
        {
            rage_damage_bonus(barb_level)
        } else {
            0
        };

    base_dice.modifier = damage_ability_mod + magic_weapon_bonus + rage_bonus;
    let damage_roll = base_dice.roll();
    let mut raw_damage = std::cmp::max(0, damage_roll.total);

    // Ataque Furtivo (Sneak Attack - SRD 5.1): restrito a níveis de Ladino (Rogue)
    let rogue_level = class_level(attacker, "Rogue");
    let sneak_eligible = rogue_level > 0
        && !is_spell_attack
        && context.use_sneak_attack
        && !context.sneak_attack_already_used
        && (weapon.has_property(WeaponProperty::Finesse) || is_ranged_weapon)
        && final_mode != DiceMode::Disadvantage
        && (final_mode == DiceMode::Advantage || context.ally_within_5ft_of_target);
    if sneak_eligible {
        let sneak_dice_qty =
            srd_sneak_attack_dice(rogue_level).max(1) * if is_critical_hit { 2 } else { 1 };
        let sneak_roll = Dice::new(6, sneak_dice_qty, 0, DiceMode::Normal).roll();
        raw_damage += sneak_roll.total;
    }

    // Helper para processar efeitos aninhados
    fn process_effect_for_damage(
        effect: &crate::rules::character::active_effects::ActiveEffect,
        raw_damage: &mut i32,
        is_critical_hit: bool,
        defender_creature_type: &crate::rules::monsters::monster::CreatureType,
    ) {
        match effect {
            crate::rules::character::active_effects::ActiveEffect::NextWeaponAttackBonusDamage(
                dice_str,
                _dmg_type,
            ) => {
                let mut bonus_dice = Dice::from_str(dice_str)
                    .unwrap_or_else(|_| Dice::new(6, 1, 0, DiceMode::Normal));
                if is_critical_hit {
                    bonus_dice.quantity *= 2;
                }
                *raw_damage += std::cmp::max(0, bonus_dice.roll().total);
            }
            crate::rules::character::active_effects::ActiveEffect::WeaponDamageBonus(dice_str) => {
                let mut bonus_dice = Dice::from_str(dice_str)
                    .unwrap_or_else(|_| Dice::new(4, 1, 0, DiceMode::Normal));
                if is_critical_hit {
                    bonus_dice.quantity *= 2;
                }
                *raw_damage += std::cmp::max(0, bonus_dice.roll().total);
            }
            crate::rules::character::active_effects::ActiveEffect::WeaponDamagePenalty(
                dice_str,
            ) => {
                let penalty_dice = Dice::from_str(dice_str)
                    .unwrap_or_else(|_| Dice::new(4, 1, 0, DiceMode::Normal));
                *raw_damage -= std::cmp::max(0, penalty_dice.roll().total);
            }
            crate::rules::character::active_effects::ActiveEffect::ConditionalDamageAgainstCreature(
                target_type,
                dice_str,
                _dmg_type,
            ) => {
                if target_type == defender_creature_type {
                    let mut bonus_dice = Dice::from_str(dice_str)
                        .unwrap_or_else(|_| Dice::new(6, 1, 0, DiceMode::Normal));
                    if is_critical_hit {
                        bonus_dice.quantity *= 2;
                    }
                    *raw_damage += std::cmp::max(0, bonus_dice.roll().total);
                }
            }
            crate::rules::character::active_effects::ActiveEffect::BonusDamageOnCritical(
                dice_str,
                _dmg_type,
            ) => {
                if is_critical_hit {
                    let bonus_dice = Dice::from_str(dice_str)
                        .unwrap_or_else(|_| Dice::new(6, 1, 0, DiceMode::Normal));
                    *raw_damage += std::cmp::max(0, bonus_dice.roll().total);
                }
            }
            crate::rules::character::active_effects::ActiveEffect::Multiple(effects) => {
                for sub in effects {
                    process_effect_for_damage(sub, raw_damage, is_critical_hit, defender_creature_type);
                }
            }
            _ => {}
        }
    }

    let defender_ctype = defender.get_creature_type();

    for effect in &weapon.magic_effects {
        process_effect_for_damage(effect, &mut raw_damage, is_critical_hit, &defender_ctype);
    }

    for applied in &attacker.applied_effects {
        process_effect_for_damage(
            &applied.effect,
            &mut raw_damage,
            is_critical_hit,
            &defender_ctype,
        );
    }
    raw_damage = std::cmp::max(0, raw_damage);

    let mut final_damage_type = weapon.damage_type;
    for effect in &weapon.magic_effects {
        if let crate::rules::character::active_effects::ActiveEffect::OverrideDamageType(dt) =
            effect
        {
            final_damage_type = *dt;
        }
    }

    let mut current_affinity = affinity;

    // Verifica Resistência e Vulnerabilidade nativa pelo ActiveEffect (usando final_damage_type)
    let has_native_resistance = defender.applied_effects.iter().any(|e| {
        if let crate::rules::character::active_effects::ActiveEffect::Resistance(types) = &e.effect
        {
            types.contains(&final_damage_type)
        } else {
            false
        }
    });

    let has_native_vulnerability = defender.applied_effects.iter().any(|e| {
        if let crate::rules::character::active_effects::ActiveEffect::Vulnerability(types) =
            &e.effect
        {
            types.contains(&final_damage_type)
        } else {
            false
        }
    });

    let defender_petrified = defender.has_condition(&Condition::Petrified);
    let defender_raging = context.defender_raging || is_entity_raging(defender);
    let has_rage_bps_resistance = defender_raging
        && !defender.is_wearing_heavy_armor()
        && matches!(
            final_damage_type,
            DamageType::Bludgeoning | DamageType::Piercing | DamageType::Slashing
        );
    let effective_resistance =
        has_native_resistance || defender_petrified || has_rage_bps_resistance;

    if current_affinity == DamageAffinity::Normal {
        if has_native_vulnerability && effective_resistance {
            current_affinity = DamageAffinity::Normal;
        } else if has_native_vulnerability {
            current_affinity = DamageAffinity::Vulnerable;
        } else if effective_resistance {
            current_affinity = DamageAffinity::Resistant;
        }
    }

    // Verifica Imunidade/Resistência a ataques não mágicos
    let is_magical_attack = magic_weapon_bonus > 0 || is_spell_attack;
    let is_non_magical_physical = !is_magical_attack
        && matches!(
            final_damage_type,
            DamageType::Bludgeoning | DamageType::Piercing | DamageType::Slashing
        );

    if is_non_magical_physical {
        let has_non_magical_resistance = defender.applied_effects.iter().any(|e| {
            matches!(
                e.effect,
                crate::rules::character::active_effects::ActiveEffect::ResistanceToNonMagicalDamage
            )
        });
        let has_non_magical_immunity = defender.applied_effects.iter().any(|e| {
            matches!(
                e.effect,
                crate::rules::character::active_effects::ActiveEffect::ImmuneToNonMagicalDamage
            )
        });

        if has_non_magical_immunity {
            current_affinity = DamageAffinity::Immune;
        } else if has_non_magical_resistance && current_affinity == DamageAffinity::Normal {
            current_affinity = DamageAffinity::Resistant;
        }
    }

    let final_damage = match current_affinity {
        DamageAffinity::Normal => raw_damage,
        DamageAffinity::Resistant => raw_damage / 2,
        DamageAffinity::Immune => 0,
        DamageAffinity::Vulnerable => raw_damage * 2,
    };

    AttackResult {
        attack_roll,
        target_ac,
        is_hit: true,
        is_critical_hit,
        is_critical_fail,
        raw_damage,
        final_damage,
        damage_type: final_damage_type,
        affinity: current_affinity,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rules::character::attributes::AbilityScores;
    use crate::rules::character::background::create_acolyte;
    use crate::rules::character::class::{ClassVariant, Fighter};
    use crate::rules::character::race::{Human, RaceVariant};
    use crate::rules::equipment::weapons::{create_dagger, create_longsword};

    #[test]
    fn test_attack_resolution_hits_or_misses() {
        let attrs = AbilityScores::new(16, 10, 10, 10, 10, 10); // STR 16 (+3, +1 Human = 17 -> +3)
        let mut attacker = Entity::new(
            "Attacker",
            attrs.clone(),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut defender = Entity::new(
            "Defender",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        let sword = create_longsword();

        // Testar múltiplos ataques contra CA 13
        for _ in 0..50 {
            let result = resolve_attack(
                &mut attacker,
                &mut defender,
                &sword,
                true,
                DiceMode::Normal,
                DamageAffinity::Normal,
            );
            if result.is_hit {
                assert!(result.final_damage > 0);
            } else {
                assert_eq!(result.final_damage, 0);
            }
        }
    }

    #[test]
    fn test_finesse_weapon_uses_dexterity() {
        let attrs = AbilityScores::new(8, 16, 10, 10, 10, 10); // DEX 16 (+3, +1 Human = 17 -> +3), STR 8 (-1)
        let mut attacker = Entity::new(
            "Rogue",
            attrs.clone(),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut defender = Entity::new(
            "Target",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        let dagger = create_dagger(); // Finesse
        let result = resolve_attack(
            &mut attacker,
            &mut defender,
            &dagger,
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );

        // Modificador de ataque deve ser DEX (+3) + Proficiência (+2) = +5
        assert_eq!(result.attack_roll.modifier, 5);
    }

    #[test]
    fn test_damage_affinities() {
        let attrs = AbilityScores::new(14, 10, 10, 10, 10, 10);
        let mut attacker = Entity::new(
            "Attacker",
            attrs.clone(),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut defender = Entity::new(
            "Defender",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let sword = create_longsword();

        // Forçar acerto com afinidade de resistência
        let res_resistant = resolve_attack(
            &mut attacker,
            &mut defender,
            &sword,
            true,
            DiceMode::Normal,
            DamageAffinity::Resistant,
        );
        if res_resistant.is_hit {
            assert_eq!(res_resistant.final_damage, res_resistant.raw_damage / 2);
        }

        // Afinidade de Imunidade zera o dano final
        let res_immune = resolve_attack(
            &mut attacker,
            &mut defender,
            &sword,
            true,
            DiceMode::Normal,
            DamageAffinity::Immune,
        );
        if res_immune.is_hit {
            assert_eq!(res_immune.final_damage, 0);
        }

        // Afinidade de Vulnerabilidade dobra o dano final
        let res_vulnerable = resolve_attack(
            &mut attacker,
            &mut defender,
            &sword,
            true,
            DiceMode::Normal,
            DamageAffinity::Vulnerable,
        );
        if res_vulnerable.is_hit {
            assert_eq!(res_vulnerable.final_damage, res_vulnerable.raw_damage * 2);
        }
    }

    struct AttackRollGuard;
    impl AttackRollGuard {
        fn new(rolls: &[i32]) -> Self {
            crate::dice::clear_test_rolls();
            crate::dice::push_test_rolls(rolls);
            Self
        }
    }
    impl Drop for AttackRollGuard {
        fn drop(&mut self) {
            crate::dice::clear_test_rolls();
        }
    }

    #[test]
    fn test_f2_f5_f8_combat_rules() {
        use crate::rules::character::active_effects::{ActiveEffect, AppliedEffect, DurationType};
        use crate::rules::character::class::{Barbarian, Rogue};
        use crate::rules::equipment::armor::create_plate_armor;
        use crate::rules::equipment::weapons::{create_longbow, create_shortsword};

        let mut barb = Entity::new(
            "Grog",
            AbilityScores::new(16, 12, 14, 8, 10, 10), // STR +3, DEX +1
            ClassVariant::Barbarian(Barbarian),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut rogue_mc = Entity::new(
            "Vax",
            AbilityScores::new(14, 16, 12, 10, 10, 10),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        rogue_mc.level_up(ClassVariant::Fighter(Fighter), 6).unwrap();
        rogue_mc.level_up(ClassVariant::Fighter(Fighter), 6).unwrap();
        rogue_mc.level_up(ClassVariant::Rogue(Rogue), 5).unwrap();
        rogue_mc.level_up(ClassVariant::Rogue(Rogue), 5).unwrap(); // Fighter 3 / Rogue 2 -> 1d6 sneak

        let mut target = Entity::new(
            "Dummy",
            AbilityScores::new(10, 10, 10, 10, 10, 10),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        target.base_max_hp = 100;
        target.current_hp = 100;

        let sword = create_longsword();

        // 0 HP & Incapacitated block
        barb.current_hp = 0;
        assert!(!resolve_attack(&mut barb, &mut target, &sword, true, DiceMode::Normal, DamageAffinity::Normal).is_hit);
        barb.current_hp = 15;
        barb.add_effect(AppliedEffect {
            effect: ActiveEffect::ApplyCondition(Condition::Paralyzed),
            duration: DurationType::Concentration,
            source_name: "Hold".to_string(),
        });
        assert!(!resolve_attack(&mut barb, &mut target, &sword, true, DiceMode::Normal, DamageAffinity::Normal).is_hit);
        barb.remove_condition(&Condition::Paralyzed);

        // Cover::Total blocks, Cover::ThreeQuarters adds +5 AC, IgnoreHalfCover bypasses Half on spell attack
        let blocked = resolve_attack_with_context(
            &mut barb,
            &mut target,
            &sword,
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext {
                cover: Cover::Total,
                ..Default::default()
            },
        );
        assert!(!blocked.is_hit);
        assert!(blocked.attack_roll.rolls.is_empty());

        {
            let _g = AttackRollGuard::new(&[10]); // 10 + 5 = 15 == 10 + 5(3/4 cover)
            let cov = resolve_attack_with_context(
                &mut barb,
                &mut target,
                &sword,
                true,
                DiceMode::Normal,
                DamageAffinity::Normal,
                AttackContext {
                    cover: Cover::ThreeQuarters,
                    ..Default::default()
                },
            );
            assert_eq!(cov.target_ac, 15);
            assert!(cov.is_hit);
        }

        // Petrified: Advantage + all-damage resistance, NO auto-crit on hit!
        target.add_condition(Condition::Petrified);
        {
            let _g = AttackRollGuard::new(&[5, 16, 6]); // Adv picks 16 (not 20), 1d8=6 +3 = 9 -> half = 4
            let pet = resolve_attack(&mut barb, &mut target, &sword, true, DiceMode::Normal, DamageAffinity::Normal);
            assert!(pet.is_hit);
            assert!(!pet.is_critical_hit);
            assert_eq!(pet.raw_damage, 9);
            assert_eq!(pet.final_damage, 4);
        }
        target.remove_condition(&Condition::Petrified);

        // Barbarian Rage STR-melee +2 damage, blocked on DEX finesse & ranged; Rage B/P/S resistance blocked in heavy armor
        barb.enter_rage().unwrap();
        {
            let _g = AttackRollGuard::new(&[15, 5]); // 1d8(5) + 3(STR) + 2(Rage) = 10
            let rage_hit = resolve_attack(&mut barb, &mut target, &sword, true, DiceMode::Normal, DamageAffinity::Normal);
            assert_eq!(rage_hit.final_damage, 10);
        }
        {
            let _g = AttackRollGuard::new(&[15, 3]); // Longbow uses DEX -> no Rage bonus
            let ranged_hit = resolve_attack(&mut barb, &mut target, &create_longbow(), true, DiceMode::Normal, DamageAffinity::Normal);
            assert_eq!(ranged_hit.final_damage, 3 + 1);
        }
        target.add_effect(AppliedEffect {
            effect: ActiveEffect::Utility("Rage".to_string()),
            duration: DurationType::Permanent,
            source_name: "Rage".to_string(),
        });
        {
            let _g = AttackRollGuard::new(&[15, 5]); // raw 10, Rage halves slashing -> 5
            let res_bps = resolve_attack_with_context(
                &mut barb,
                &mut target,
                &sword,
                true,
                DiceMode::Normal,
                DamageAffinity::Normal,
                AttackContext {
                    defender_raging: true,
                    ..Default::default()
                },
            );
            assert_eq!(res_bps.final_damage, 5);
        }
        target.equipped_armor = Some(create_plate_armor());
        {
            let _g = AttackRollGuard::new(&[19, 5]); // Heavy armor disables Rage B/P/S resistance -> full 10
            let no_res = resolve_attack_with_context(
                &mut barb,
                &mut target,
                &sword,
                true,
                DiceMode::Normal,
                DamageAffinity::Normal,
                AttackContext {
                    defender_raging: true,
                    ..Default::default()
                },
            );
            assert_eq!(no_res.final_damage, 10);
        }
        target.equipped_armor = None;

        // Multiclass Fighter 3 / Rogue 2 gets 1d6 Sneak Attack (not 3d6!)
        {
            let _g = AttackRollGuard::new(&[15, 4, 6]); // shortsword 4 + DEX 3 + 1d6 sneak(6) = 13
            let mc_sneak = resolve_attack_with_context(
                &mut rogue_mc,
                &mut target,
                &create_shortsword(),
                true,
                DiceMode::Normal,
                DamageAffinity::Normal,
                AttackContext {
                    ally_within_5ft_of_target: true,
                    use_sneak_attack: true,
                    ..Default::default()
                },
            );
            assert_eq!(mc_sneak.raw_damage, 13);
        }
    }

    #[test]
    fn test_wand_of_the_war_mage_ignores_half_cover_and_adds_spell_attack_bonus() {
        use crate::rules::character::class::Wizard;
        use crate::rules::equipment::magic_items::wands_staffs_rods::get_magic_wands_staffs_rods;
        use crate::rules::equipment::weapons::Weapon;

        let mut wiz = Entity::new(
            "Merlin",
            AbilityScores::new(8, 10, 10, 16, 10, 10), // Human +1 => INT 17(+3), DEX 11(+0), prof +2 => base spell atk +5
            ClassVariant::Wizard(Wizard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let wand = get_magic_wands_staffs_rods()
            .into_iter()
            .find(|i| i.name == "Wand of the War Mage, +1")
            .expect("Wand of the War Mage, +1 should exist");
        wiz.equip_magic_item(wand).unwrap();

        let mut target = Entity::new(
            "Goblin",
            AbilityScores::new(10, 10, 10, 10, 10, 10), // DEX 11(+0) -> AC 10
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        let spell_weapon = Weapon::spell_attack("Fire Bolt", "1d10", DamageType::Fire);
        let _g = AttackRollGuard::new(&[10, 5]);
        let res = resolve_attack_with_context(
            &mut wiz,
            &mut target,
            &spell_weapon,
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext {
                cover: Cover::Half,
                spellcasting_ability: Some(Ability::Intelligence),
                ..Default::default()
            },
        );
        // Bypassed Half Cover (+2 AC ignored -> AC remains 10) and +1 Wand bonus -> +3 INT +2 Prof +1 Wand = +6
        assert_eq!(res.target_ac, 10);
        assert_eq!(res.attack_roll.modifier, 6);
        assert!(res.is_hit);
    }
}
