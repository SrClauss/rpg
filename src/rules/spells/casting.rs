use crate::dice::{Dice, DiceMode};
use crate::rules::character::attributes::Ability;
use crate::rules::character::class::srd_cantrip_dice;
use crate::rules::character::entity::Entity;
use crate::rules::checks::{roll_saving_throw, CheckResult};
use crate::rules::combat::attack::{
    resolve_attack_with_context, spell_attack_item_bonus, AttackContext, AttackResult, DamageAffinity,
};
use crate::rules::conditions::Condition;
use crate::rules::equipment::weapons::Weapon;
use crate::rules::spells::spell::{Spell, SpellEffect};
use serde::{Deserialize, Serialize};
use std::str::FromStr;

/// Multiplicador de dados/feixes de Truque (Cantrip) nos níveis 1/5/11/17
pub fn cantrip_dice_multiplier(caster_level: u8) -> u8 {
    srd_cantrip_dice(caster_level)
}

fn scale_cantrip_dice(dice_str: &str, caster_level: u8) -> String {
    let mult = cantrip_dice_multiplier(caster_level);
    if mult <= 1 {
        return dice_str.to_string();
    }
    if let Ok(mut d) = Dice::from_str(dice_str) {
        d.quantity = d.quantity.saturating_mul(mult);
        if d.modifier > 0 {
            format!("{}d{}+{}", d.quantity, d.sides, d.modifier)
        } else if d.modifier < 0 {
            format!("{}d{}{}", d.quantity, d.sides, d.modifier)
        } else {
            format!("{}d{}", d.quantity, d.sides)
        }
    } else {
        dice_str.to_string()
    }
}

fn effect_requires_target(effect: &SpellEffect) -> bool {
    match effect {
        SpellEffect::SpellAttack { .. }
        | SpellEffect::SaveThrow { .. }
        | SpellEffect::Healing { .. }
        | SpellEffect::CureCondition(_)
        | SpellEffect::ApplyEffect { .. }
        | SpellEffect::MultiTargetSpellAttack { .. } => true,
        SpellEffect::Compound(effects) => effects.iter().any(effect_requires_target),
        _ => false,
    }
}

fn effect_has_unresolved_choice(effect: &SpellEffect) -> bool {
    match effect {
        SpellEffect::Choice(_) => true,
        SpellEffect::Compound(effects) => effects.iter().any(effect_has_unresolved_choice),
        _ => false,
    }
}

fn active_effect_is_harmful(
    effect: &crate::rules::character::active_effects::ActiveEffect,
) -> bool {
    use crate::rules::character::active_effects::ActiveEffect;
    match effect {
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
        ActiveEffect::Multiple(list) => list.iter().any(active_effect_is_harmful),
        _ => false,
    }
}

fn effect_is_harmful(effect: &SpellEffect) -> bool {
    match effect {
        SpellEffect::SpellAttack { .. }
        | SpellEffect::SaveThrow { .. }
        | SpellEffect::MultiTargetSpellAttack { .. }
        | SpellEffect::Sleep { .. }
        | SpellEffect::AreaHazard { .. } => true,
        SpellEffect::ApplyEffect { effect, .. }
        | SpellEffect::MultiTargetApplyEffect { effect, .. } => active_effect_is_harmful(effect),
        SpellEffect::Compound(effects) => effects.iter().any(effect_is_harmful),
        SpellEffect::Choice(options) => options.iter().any(|(_, e)| effect_is_harmful(e)),
        _ => false,
    }
}

fn scale_effect_for_upcast(effect: &SpellEffect, extra_levels: u8) -> SpellEffect {
    match effect {
        SpellEffect::Healing { healing_dice } => SpellEffect::Healing {
            healing_dice: add_dice_for_upcast(healing_dice, extra_levels, 8),
        },
        SpellEffect::MultiTargetHealing {
            max_targets,
            healing_dice,
        } => SpellEffect::MultiTargetHealing {
            max_targets: *max_targets,
            healing_dice: add_dice_for_upcast(healing_dice, extra_levels, 4),
        },
        SpellEffect::SaveThrow {
            save_ability,
            half_damage_on_save,
            damage_dice,
            damage_type,
            damage_scaling,
            fail_effect,
        } => SpellEffect::SaveThrow {
            save_ability: *save_ability,
            half_damage_on_save: *half_damage_on_save,
            damage_dice: damage_dice
                .as_ref()
                .map(|d| add_dice_for_upcast(d, extra_levels, 6)),
            damage_type: *damage_type,
            damage_scaling: damage_scaling.clone(),
            fail_effect: fail_effect.clone(),
        },
        SpellEffect::SpellAttack {
            damage_dice,
            damage_type,
            damage_scaling,
            on_hit_effect,
        } => SpellEffect::SpellAttack {
            damage_dice: add_dice_for_upcast(damage_dice, extra_levels, 8),
            damage_type: *damage_type,
            damage_scaling: damage_scaling.clone(),
            on_hit_effect: on_hit_effect.clone(),
        },
        SpellEffect::MultiTargetSpellAttack {
            projectiles_count,
            damage_dice,
            damage_type,
            auto_hit,
        } => SpellEffect::MultiTargetSpellAttack {
            projectiles_count: projectiles_count + extra_levels as u32,
            damage_dice: damage_dice.clone(),
            damage_type: *damage_type,
            auto_hit: *auto_hit,
        },
        SpellEffect::MultiTargetApplyEffect {
            max_targets,
            effect: inner,
            duration,
        } => {
            if let crate::rules::character::active_effects::ActiveEffect::IncreaseMaxHP(bonus) =
                inner
            {
                SpellEffect::MultiTargetApplyEffect {
                    max_targets: *max_targets,
                    effect: crate::rules::character::active_effects::ActiveEffect::IncreaseMaxHP(
                        bonus + 5 * extra_levels as i32,
                    ),
                    duration: duration.clone(),
                }
            } else {
                SpellEffect::MultiTargetApplyEffect {
                    max_targets: *max_targets + extra_levels as u32,
                    effect: inner.clone(),
                    duration: duration.clone(),
                }
            }
        }
        SpellEffect::Compound(effects) => SpellEffect::Compound(
            effects
                .iter()
                .map(|e| scale_effect_for_upcast(e, extra_levels))
                .collect(),
        ),
        other => other.clone(),
    }
}

fn apply_save_fail_effect(
    target_entity: &mut Entity,
    spell_name: &str,
    fail_effect: &Option<Box<SpellEffect>>,
) {
    if let Some(effect_box) = fail_effect {
        if let SpellEffect::ApplyEffect { effect, duration } = &**effect_box {
            let applied = crate::rules::character::active_effects::AppliedEffect {
                effect: effect.clone(),
                duration: duration.clone(),
                source_name: spell_name.to_string(),
            };
            target_entity.add_effect(applied);

            if let crate::rules::character::active_effects::ActiveEffect::Utility(desc) = effect {
                if desc.contains("Prone") {
                    target_entity.add_condition(Condition::Prone);
                }
                if desc.contains("Incapacitated") {
                    target_entity.add_condition(Condition::Incapacitated);
                }
                if desc.contains("Restrained") {
                    target_entity.add_condition(Condition::Restrained);
                }
            }
        }
    }
}

/// Resultado detalhado do resultado de uma conjuração
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum CastOutcome {
    AttackRoll(AttackResult),
    SaveRoll {
        dc: i32,
        save_result: CheckResult,
        raw_damage: i32,
        final_damage: i32,
    },
    Healed {
        amount: i32,
    },
    UtilityApplied {
        description: String,
    },
    LightEmitted {
        bright_ft: u32,
        dim_ft: u32,
        sources: u8,
        movable: bool,
    },
    AreaHazardCreated {
        radius_feet: u32,
        save_dc: i32,
        affected_hexes_count: usize,
    },
    EffectApplied,
    CompoundOutcome(Vec<CastOutcome>),
    SleepApplied {
        total_hp_pool: i32,
    },
    CreatureSummoned {
        monster_id: String,
    },
    Summoned {
        creature_name: String,
        count: u32,
    },
    FailedNoSlot,
    FailedMissingChoice,
    FailedMissingTarget,
    FailedCannotAct,
    MultiHitDamage {
        total_damage: i32,
    },
    ConditionCured {
        condition: Condition,
    },
    ConditionNotCured,
}

/// Resultado completo da Conjuração de uma Magia
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CastSpellResult {
    pub spell_name: String,
    pub spell_level: u8,
    pub slot_consumed: bool,
    pub spell_save_dc: i32,
    pub spell_attack_bonus: i32,
    pub outcome: CastOutcome,
}

pub fn cast_spell(
    caster: &mut Entity,
    target: Option<&mut Entity>,
    spell: &Spell,
    spellcasting_ability: Ability,
    is_target_save_proficient: bool,
    mode: DiceMode,
    target_affinity: DamageAffinity,
) -> CastSpellResult {
    cast_spell_with_choice(
        caster,
        target,
        spell,
        spellcasting_ability,
        is_target_save_proficient,
        mode,
        target_affinity,
        None,
    )
}

/// Executa a conjuração de uma magia do Conjurador contra um Alvo, permitindo seleção de modo
#[allow(clippy::too_many_arguments)]
pub fn cast_spell_with_choice(
    caster: &mut Entity,
    target: Option<&mut Entity>,
    spell: &Spell,
    spellcasting_ability: Ability,
    is_target_save_proficient: bool,
    mode: DiceMode,
    target_affinity: DamageAffinity,
    choice_index: Option<usize>,
) -> CastSpellResult {
    cast_spell_internal(
        caster,
        target,
        spell,
        spellcasting_ability,
        is_target_save_proficient,
        mode,
        target_affinity,
        choice_index,
        false,
    )
}

#[allow(clippy::too_many_arguments)]
fn cast_spell_internal(
    caster: &mut Entity,
    mut target: Option<&mut Entity>,
    spell: &Spell,
    spellcasting_ability: Ability,
    is_target_save_proficient: bool,
    mode: DiceMode,
    target_affinity: DamageAffinity,
    choice_index: Option<usize>,
    skip_slot_consume: bool,
) -> CastSpellResult {
    let spellcasting_mod = caster.effective_ability_score(spellcasting_ability).modifier() as i32;
    let spell_save_dc = 8 + caster.proficiency_bonus() + spellcasting_mod;
    let spell_attack_bonus =
        caster.proficiency_bonus() + spellcasting_mod + spell_attack_item_bonus(caster);

    // 1. Validação de Escolha (ANTES de consumir espaço de magia!)
    let mut effect_to_eval = &spell.effect;
    if let SpellEffect::Choice(options) = effect_to_eval {
        if let Some(idx) = choice_index {
            if idx < options.len() {
                effect_to_eval = &options[idx].1;
            } else {
                return CastSpellResult {
                    spell_name: spell.name.clone(),
                    spell_level: spell.level,
                    slot_consumed: false,
                    spell_save_dc,
                    spell_attack_bonus,
                    outcome: CastOutcome::FailedMissingChoice,
                };
            }
        } else {
            return CastSpellResult {
                spell_name: spell.name.clone(),
                spell_level: spell.level,
                slot_consumed: false,
                spell_save_dc,
                spell_attack_bonus,
                outcome: CastOutcome::FailedMissingChoice,
            };
        }
    }

    // 2. Validação de Alvo Obrigatório (ANTES de consumir espaço de magia!)
    if effect_requires_target(effect_to_eval) && target.is_none() {
        return CastSpellResult {
            spell_name: spell.name.clone(),
            spell_level: spell.level,
            slot_consumed: false,
            spell_save_dc,
            spell_attack_bonus,
            outcome: CastOutcome::FailedMissingTarget,
        };
    }

    // 3. Bloqueios de forma/incapacitação/Charmed (ANTES de consumir espaço de magia!)
    if caster.current_hp <= 0
        || caster.is_incapacitated()
        || !caster.can_cast_spells_in_current_form()
    {
        return CastSpellResult {
            spell_name: spell.name.clone(),
            spell_level: spell.level,
            slot_consumed: false,
            spell_save_dc,
            spell_attack_bonus,
            outcome: CastOutcome::FailedCannotAct,
        };
    }
    if let Some(ref t) = target {
        if caster.is_charmed_by(&t.name) && effect_is_harmful(effect_to_eval) {
            return CastSpellResult {
                spell_name: spell.name.clone(),
                spell_level: spell.level,
                slot_consumed: false,
                spell_save_dc,
                spell_attack_bonus,
                outcome: CastOutcome::FailedCannotAct,
            };
        }
    }

    // 4. Verificação e Consumo de Espaço de Magia (SpellSlots ou PactMagicSlots)
    let slot_consumed = if skip_slot_consume {
        spell.level > 0
    } else if spell.level > 0 {
        if !caster.has_spell_slot(spell.level) || !caster.consume_spell_slot(spell.level) {
            return CastSpellResult {
                spell_name: spell.name.clone(),
                spell_level: spell.level,
                slot_consumed: false,
                spell_save_dc,
                spell_attack_bonus,
                outcome: CastOutcome::FailedNoSlot,
            };
        }
        true
    } else {
        false
    };

    // 5. Concentração exclusiva e quebra de Invisibilidade (APÓS todas as validações)
    if spell.requires_concentration {
        caster.start_concentration(&spell.name, spell.level);
    }

    if caster.has_condition(&Condition::Invisible) {
        caster.remove_condition(&Condition::Invisible);
    }

    let outcome = match effect_to_eval {
        SpellEffect::SpellAttack {
            damage_dice,
            damage_type,
            damage_scaling,
            on_hit_effect,
        } => {
            let target_entity = match target.as_deref_mut() {
                Some(t) => t,
                None => {
                    return CastSpellResult {
                        spell_name: spell.name.clone(),
                        spell_level: spell.level,
                        slot_consumed,
                        spell_save_dc,
                        spell_attack_bonus,
                        outcome: CastOutcome::FailedMissingTarget,
                    };
                }
            };

            let is_beams = damage_scaling.as_deref() == Some("cantrip_beams");
            let beams = if is_beams {
                cantrip_dice_multiplier(caster.total_level())
            } else {
                1
            };

            if is_beams && beams > 1 {
                let mut beam_outcomes = Vec::with_capacity(beams as usize);
                let spell_weapon = Weapon::spell_attack_with_range(
                    &spell.name,
                    damage_dice,
                    *damage_type,
                    spell.range_feet,
                );
                for _ in 0..beams {
                    let attack_res = resolve_attack_with_context(
                        caster,
                        target_entity,
                        &spell_weapon,
                        true,
                        mode,
                        target_affinity,
                        AttackContext {
                            spellcasting_ability: Some(spellcasting_ability),
                            ..Default::default()
                        },
                    );
                    if attack_res.is_hit {
                        let hp_before = target_entity.current_hp;
                        target_entity.take_damage(attack_res.final_damage);
                        if hp_before > 0 && target_entity.current_hp == 0 {
                            target_entity.add_condition(Condition::Unconscious);
                        }
                    }
                    beam_outcomes.push(CastOutcome::AttackRoll(attack_res));
                }
                CastOutcome::CompoundOutcome(beam_outcomes)
            } else {
                let effective_dice = if damage_scaling.as_deref() == Some("cantrip") {
                    scale_cantrip_dice(damage_dice, caster.total_level())
                } else {
                    damage_dice.clone()
                };
                let spell_weapon = Weapon::spell_attack_with_range(
                    &spell.name,
                    &effective_dice,
                    *damage_type,
                    spell.range_feet,
                );

                let attack_res = resolve_attack_with_context(
                    caster,
                    target_entity,
                    &spell_weapon,
                    true,
                    mode,
                    target_affinity,
                    AttackContext {
                        spellcasting_ability: Some(spellcasting_ability),
                        ..Default::default()
                    },
                );

                if attack_res.is_hit {
                    let hp_before = target_entity.current_hp;
                    target_entity.take_damage(attack_res.final_damage);
                    if hp_before > 0 && target_entity.current_hp == 0 {
                        target_entity.add_condition(Condition::Unconscious);
                    }

                    if let Some(effect) = on_hit_effect {
                        let sub_spell = Spell {
                            name: spell.name.clone(),
                            level: 0, // Sub-efeito não consome segundo slot
                            school: spell.school,
                            casting_time: spell.casting_time.clone(),
                            range_feet: spell.range_feet,
                            components: spell.components.clone(),
                            duration: spell.duration.clone(),
                            requires_concentration: false,
                            is_ritual: spell.is_ritual,
                            effect: *effect.clone(),
                        };
                        cast_spell(
                            caster,
                            Some(target_entity),
                            &sub_spell,
                            spellcasting_ability,
                            is_target_save_proficient,
                            mode,
                            target_affinity,
                        );
                    }
                }

                CastOutcome::AttackRoll(attack_res)
            }
        }
        SpellEffect::SaveThrow {
            save_ability,
            half_damage_on_save,
            damage_dice,
            damage_type: _,
            damage_scaling,
            fail_effect,
        } => {
            let target_entity = match target.as_deref_mut() {
                Some(t) => t,
                None => {
                    return CastSpellResult {
                        spell_name: spell.name.clone(),
                        spell_level: spell.level,
                        slot_consumed,
                        spell_save_dc,
                        spell_attack_bonus,
                        outcome: CastOutcome::FailedMissingTarget,
                    };
                }
            };
            let save_result = roll_saving_throw(
                target_entity,
                *save_ability,
                is_target_save_proficient,
                mode,
                Some(spell_save_dc),
            );

            let mut raw_damage = 0;
            if let Some(dice_str) = damage_dice {
                let effective_dice = if damage_scaling.as_deref() == Some("cantrip") {
                    scale_cantrip_dice(dice_str, caster.total_level())
                } else {
                    dice_str.clone()
                };
                if let Ok(dice) = Dice::from_str(&effective_dice) {
                    raw_damage = dice.roll().total;
                }
            }

            let is_success = save_result.is_success.unwrap_or(false);
            let damage_after_save = if is_success {
                if *half_damage_on_save {
                    raw_damage / 2
                } else {
                    0
                }
            } else {
                raw_damage
            };

            let final_damage = match target_affinity {
                DamageAffinity::Normal => damage_after_save,
                DamageAffinity::Resistant => damage_after_save / 2,
                DamageAffinity::Immune => 0,
                DamageAffinity::Vulnerable => damage_after_save * 2,
            };

            let hp_before = target_entity.current_hp;
            target_entity.take_damage(final_damage);
            if hp_before > 0 && target_entity.current_hp == 0 {
                target_entity.add_condition(Condition::Unconscious);
            }

            if !is_success {
                apply_save_fail_effect(target_entity, &spell.name, fail_effect);
            }

            CastOutcome::SaveRoll {
                dc: spell_save_dc,
                save_result,
                raw_damage,
                final_damage,
            }
        }
        SpellEffect::Healing { healing_dice } => {
            let target_entity = match target.as_deref_mut() {
                Some(t) => t,
                None => {
                    return CastSpellResult {
                        spell_name: spell.name.clone(),
                        spell_level: spell.level,
                        slot_consumed,
                        spell_save_dc,
                        spell_attack_bonus,
                        outcome: CastOutcome::FailedMissingTarget,
                    };
                }
            };
            if target_entity.has_prevent_healing() || target_entity.death_saves.is_dead {
                CastOutcome::Healed { amount: 0 }
            } else {
                let mut heal_amount = 0;
                if let Ok(mut dice) = Dice::from_str(healing_dice) {
                    dice.modifier = spellcasting_mod;
                    heal_amount = std::cmp::max(1, dice.roll().total);
                }
                target_entity.heal(heal_amount);
                CastOutcome::Healed {
                    amount: heal_amount,
                }
            }
        }
        SpellEffect::MultiTargetHealing {
            max_targets: _,
            healing_dice,
        } => {
            let mut heal_amount = 0;
            if let Ok(mut dice) = Dice::from_str(healing_dice) {
                dice.modifier = spellcasting_mod;
                heal_amount = std::cmp::max(1, dice.roll().total);
            }
            if let Some(target_entity) = target {
                if target_entity.has_prevent_healing() || target_entity.death_saves.is_dead {
                    heal_amount = 0;
                } else {
                    target_entity.heal(heal_amount);
                }
            }
            CastOutcome::Healed {
                amount: heal_amount,
            }
        }
        SpellEffect::Utility { description } => CastOutcome::UtilityApplied {
            description: description.clone(),
        },
        SpellEffect::EmitLight {
            bright_ft,
            dim_ft,
            sources,
            movable,
        } => CastOutcome::LightEmitted {
            bright_ft: *bright_ft,
            dim_ft: *dim_ft,
            sources: *sources,
            movable: *movable,
        },
        SpellEffect::CureCondition(conditions) => {
            let target_entity = match target.as_deref_mut() {
                Some(t) => t,
                None => {
                    return CastSpellResult {
                        spell_name: spell.name.clone(),
                        spell_level: spell.level,
                        slot_consumed,
                        spell_save_dc,
                        spell_attack_bonus,
                        outcome: CastOutcome::FailedMissingTarget,
                    };
                }
            };
            let mut cured_cond = None;

            for cond in conditions {
                if target_entity.has_condition(cond) {
                    target_entity.remove_condition(cond);
                    cured_cond = Some(cond.clone());
                    break;
                }
            }

            if let Some(c) = cured_cond {
                CastOutcome::ConditionCured { condition: c }
            } else {
                CastOutcome::ConditionNotCured
            }
        }
        SpellEffect::AreaHazard {
            radius_feet,
            save_ability: _,
            condition: _,
            damage_dice: _,
            damage_type: _,
            description: _,
        } => {
            let hex_radius = (*radius_feet as i32) / 5;
            let hexes_count = (3 * hex_radius * (hex_radius + 1) + 1) as usize;
            CastOutcome::AreaHazardCreated {
                radius_feet: *radius_feet,
                save_dc: spell_save_dc,
                affected_hexes_count: hexes_count,
            }
        }
        SpellEffect::ApplyEffect { effect, duration } => {
            let target_entity = match target.as_deref_mut() {
                Some(t) => t,
                None => {
                    return CastSpellResult {
                        spell_name: spell.name.clone(),
                        spell_level: spell.level,
                        slot_consumed,
                        spell_save_dc,
                        spell_attack_bonus,
                        outcome: CastOutcome::FailedMissingTarget,
                    };
                }
            };
            let applied = crate::rules::character::active_effects::AppliedEffect {
                effect: effect.clone(),
                duration: duration.clone(),
                source_name: spell.name.clone(),
            };
            target_entity.add_effect(applied);
            CastOutcome::EffectApplied
        }
        SpellEffect::MultiTargetApplyEffect {
            max_targets: _,
            effect,
            duration,
        } => {
            if let Some(target_entity) = target {
                let applied = crate::rules::character::active_effects::AppliedEffect {
                    effect: effect.clone(),
                    duration: duration.clone(),
                    source_name: spell.name.clone(),
                };
                target_entity.add_effect(applied);
                if let crate::rules::character::active_effects::ActiveEffect::IncreaseMaxHP(bonus) =
                    effect
                {
                    target_entity.current_hp += *bonus;
                }
            }
            CastOutcome::EffectApplied
        }
        SpellEffect::Summon {
            creature_name,
            count,
        } => CastOutcome::Summoned {
            creature_name: creature_name.clone(),
            count: *count,
        },
        SpellEffect::SummonCreature { monster_id } => CastOutcome::Summoned {
            creature_name: monster_id.clone(),
            count: 1,
        },
        SpellEffect::MultiTargetSpellAttack {
            projectiles_count,
            damage_dice,
            damage_type: _,
            auto_hit,
        } => {
            let target_entity = match target.as_deref_mut() {
                Some(t) => t,
                None => {
                    return CastSpellResult {
                        spell_name: spell.name.clone(),
                        spell_level: spell.level,
                        slot_consumed,
                        spell_save_dc,
                        spell_attack_bonus,
                        outcome: CastOutcome::FailedMissingTarget,
                    };
                }
            };
            let mut total_damage = 0;
            if *auto_hit {
                for _ in 0..*projectiles_count {
                    if let Ok(dice) = Dice::from_str(damage_dice) {
                        let dart_dmg = dice.roll().total.max(0);
                        total_damage += dart_dmg;
                        let hp_before = target_entity.current_hp;
                        target_entity.take_damage(dart_dmg);
                        if hp_before > 0 && target_entity.current_hp == 0 {
                            target_entity.add_condition(Condition::Unconscious);
                        }
                    }
                }
            }
            CastOutcome::MultiHitDamage { total_damage }
        }
        SpellEffect::Sleep {
            pool_dice,
            radius_feet: _,
        } => {
            let mut total_hp_pool = 0;
            if let Ok(dice) = Dice::from_str(pool_dice) {
                total_hp_pool = dice.roll().total;
            }
            if let Some(target_entity) = target {
                if target_entity.current_hp > 0 && target_entity.current_hp <= total_hp_pool {
                    target_entity.add_condition(Condition::Unconscious);
                }
            }
            CastOutcome::SleepApplied { total_hp_pool }
        }
        SpellEffect::Compound(effects) => {
            let mut outcomes = Vec::new();
            for sub_effect in effects {
                let sub_spell = Spell {
                    name: spell.name.clone(),
                    level: 0, // Sub-efeito não consome segundo slot
                    school: spell.school,
                    casting_time: spell.casting_time.clone(),
                    range_feet: spell.range_feet,
                    components: spell.components.clone(),
                    duration: spell.duration.clone(),
                    requires_concentration: false,
                    is_ritual: spell.is_ritual,
                    effect: sub_effect.clone(),
                };
                let sub_target = target.as_deref_mut();
                let sub_res = cast_spell(
                    caster,
                    sub_target,
                    &sub_spell,
                    spellcasting_ability,
                    is_target_save_proficient,
                    mode,
                    target_affinity,
                );
                outcomes.push(sub_res.outcome);
            }
            CastOutcome::CompoundOutcome(outcomes)
        }
        SpellEffect::Choice(_) => CastOutcome::FailedMissingChoice,
    };

    CastSpellResult {
        spell_name: spell.name.clone(),
        spell_level: spell.level,
        slot_consumed,
        spell_save_dc,
        spell_attack_bonus,
        outcome,
    }
}

fn add_dice_for_upcast(dice_str: &str, extra_levels: u8, default_die_sides: i32) -> String {
    if extra_levels == 0 {
        return dice_str.to_string();
    }
    if let Ok(mut d) = Dice::from_str(dice_str) {
        let sides = if d.sides > 0 {
            d.sides
        } else {
            default_die_sides
        };
        d.quantity = d.quantity.saturating_add(extra_levels);
        if d.modifier > 0 {
            format!("{}d{}+{}", d.quantity, sides, d.modifier)
        } else if d.modifier < 0 {
            format!("{}d{}{}", d.quantity, sides, d.modifier)
        } else {
            format!("{}d{}", d.quantity, sides)
        }
    } else {
        format!("{} + {}d{}", dice_str, extra_levels, default_die_sides)
    }
}

/// Valida componentes V, S, M da magia (Silêncio bloqueia V; mãos ocupadas bloqueiam S; falta de foco bloqueia M).
pub fn validate_spell_components(
    spell: &Spell,
    in_silence_area: bool,
    has_free_hand: bool,
    has_focus_or_pouch: bool,
) -> Result<(), String> {
    if spell.components.verbal && in_silence_area {
        return Err(format!(
            "Não é possível conjurar '{}': área de Silêncio bloqueia componente Verbal (V).",
            spell.name
        ));
    }
    if spell.components.somatic && !has_free_hand {
        return Err(format!(
            "Não é possível conjurar '{}': precisa de uma mão livre para componente Somático (S).",
            spell.name
        ));
    }
    if spell.components.material.is_some() && !has_focus_or_pouch {
        return Err(format!(
            "Não é possível conjurar '{}': componente Material (M) ou foco arcano ausente.",
            spell.name
        ));
    }
    Ok(())
}

/// Conjuração como Ritual (SRD 5.1 p. 101): fora de combate, leva +10 min e não consome slot.
pub fn cast_ritual_spell(
    caster: &mut Entity,
    target: Option<&mut Entity>,
    spell: &Spell,
    spellcasting_ability: Ability,
    is_target_save_proficient: bool,
    mode: DiceMode,
    target_affinity: DamageAffinity,
    in_combat: bool,
) -> Result<CastSpellResult, String> {
    if !spell.is_ritual {
        return Err(format!("'{}' não possui a tag Ritual.", spell.name));
    }
    if in_combat {
        return Err(format!(
            "Ritual '{}' (+10 minutos) não pode ser conjurado durante combate.",
            spell.name
        ));
    }
    let mut res = cast_spell_internal(
        caster,
        target,
        spell,
        spellcasting_ability,
        is_target_save_proficient,
        mode,
        target_affinity,
        None,
        true,
    );
    res.spell_level = spell.level;
    res.slot_consumed = false;
    Ok(res)
}

/// Conjuração em círculo superior (*Upcasting* - SRD 5.1 p. 101).
#[allow(clippy::too_many_arguments)]
pub fn cast_spell_upcast(
    caster: &mut Entity,
    target: Option<&mut Entity>,
    spell: &Spell,
    cast_slot_level: u8,
    spellcasting_ability: Ability,
    is_target_save_proficient: bool,
    mode: DiceMode,
    target_affinity: DamageAffinity,
) -> Result<CastSpellResult, String> {
    if spell.level == 0 || cast_slot_level < spell.level {
        return Err("Nível de espaço inválido para conjuração em círculo superior.".to_string());
    }
    if effect_has_unresolved_choice(&spell.effect) {
        return Err(
            "Magia com opções (Choice) não suporta upcasting sem escolha definida.".to_string(),
        );
    }
    if caster.current_hp <= 0
        || caster.is_incapacitated()
        || !caster.can_cast_spells_in_current_form()
    {
        return Err("Conjurador impedido de conjurar magias no estado atual.".to_string());
    }
    if effect_requires_target(&spell.effect) && target.is_none() {
        return Err("Alvo obrigatório ausente para a magia.".to_string());
    }
    if let Some(ref t) = target {
        if caster.is_charmed_by(&t.name) && effect_is_harmful(&spell.effect) {
            return Err(
                "Conjurador Enfeitiçado (Charmed) não pode conjurar magia nociva contra o encantador."
                    .to_string(),
            );
        }
    }
    if !caster.has_spell_slot(cast_slot_level) || !caster.consume_spell_slot(cast_slot_level) {
        return Err(format!(
            "Sem espaço de magia de {}º círculo disponível.",
            cast_slot_level
        ));
    }

    let extra_levels = cast_slot_level - spell.level;
    let mut scaled_spell = spell.clone();
    scaled_spell.level = cast_slot_level;
    scaled_spell.effect = scale_effect_for_upcast(&spell.effect, extra_levels);

    let mut res = cast_spell_internal(
        caster,
        target,
        &scaled_spell,
        spellcasting_ability,
        is_target_save_proficient,
        mode,
        target_affinity,
        None,
        true,
    );
    res.spell_level = cast_slot_level;
    res.slot_consumed = !matches!(
        res.outcome,
        CastOutcome::FailedNoSlot
            | CastOutcome::FailedMissingChoice
            | CastOutcome::FailedMissingTarget
            | CastOutcome::FailedCannotAct
    );
    Ok(res)
}

/// Magia em área (*AoE*) com múltiplos alvos e fogo amigo:
/// consome 1 slot uma única vez, rola dano/cura/pool uma única vez (SRD 5.1) e resolve salvaguarda individual.
pub fn cast_aoe_spell(
    caster: &mut Entity,
    targets: Vec<(&mut Entity, bool, DamageAffinity)>,
    spell: &Spell,
    spellcasting_ability: Ability,
    mode: DiceMode,
) -> Result<Vec<CastSpellResult>, String> {
    if caster.current_hp <= 0
        || caster.is_incapacitated()
        || !caster.can_cast_spells_in_current_form()
    {
        return Err("Conjurador impedido de conjurar magias no estado atual.".to_string());
    }
    if effect_has_unresolved_choice(&spell.effect) {
        return Err(
            "Magia com opções (Choice) requer seleção antes da conjuração em área.".to_string(),
        );
    }
    if effect_is_harmful(&spell.effect)
        && targets.iter().any(|(t, _, _)| caster.is_charmed_by(&t.name))
    {
        return Err(
            "Conjurador Enfeitiçado (Charmed) não pode incluir o encantador como alvo de magia nociva em área."
                .to_string(),
        );
    }

    if spell.level > 0
        && (!caster.has_spell_slot(spell.level) || !caster.consume_spell_slot(spell.level))
    {
        return Err("Sem espaço de magia disponível para conjurar magia em área.".to_string());
    }

    if spell.requires_concentration {
        caster.start_concentration(&spell.name, spell.level);
    }
    if caster.has_condition(&Condition::Invisible) {
        caster.remove_condition(&Condition::Invisible);
    }

    let spellcasting_mod = caster.effective_ability_score(spellcasting_ability).modifier() as i32;
    let spell_save_dc = 8 + caster.proficiency_bonus() + spellcasting_mod;
    let spell_attack_bonus =
        caster.proficiency_bonus() + spellcasting_mod + spell_attack_item_bonus(caster);
    let slot_consumed = spell.level > 0;

    let mut results = Vec::with_capacity(targets.len());

    match &spell.effect {
        SpellEffect::SaveThrow {
            save_ability,
            half_damage_on_save,
            damage_dice,
            damage_type: _,
            damage_scaling,
            fail_effect,
        } => {
            let mut raw_damage = 0;
            if let Some(dice_str) = damage_dice {
                let effective_dice = if damage_scaling.as_deref() == Some("cantrip") {
                    scale_cantrip_dice(dice_str, caster.total_level())
                } else {
                    dice_str.clone()
                };
                if let Ok(dice) = Dice::from_str(&effective_dice) {
                    raw_damage = dice.roll().total;
                }
            }

            for (target, is_save_prof, affinity) in targets {
                let save_result = roll_saving_throw(
                    target,
                    *save_ability,
                    is_save_prof,
                    mode,
                    Some(spell_save_dc),
                );
                let is_success = save_result.is_success.unwrap_or(false);
                let damage_after_save = if is_success {
                    if *half_damage_on_save {
                        raw_damage / 2
                    } else {
                        0
                    }
                } else {
                    raw_damage
                };

                let final_damage = match affinity {
                    DamageAffinity::Normal => damage_after_save,
                    DamageAffinity::Resistant => damage_after_save / 2,
                    DamageAffinity::Immune => 0,
                    DamageAffinity::Vulnerable => damage_after_save * 2,
                };

                let hp_before = target.current_hp;
                target.take_damage(final_damage);
                if hp_before > 0 && target.current_hp == 0 {
                    target.add_condition(Condition::Unconscious);
                }

                if !is_success {
                    apply_save_fail_effect(target, &spell.name, fail_effect);
                }

                results.push(CastSpellResult {
                    spell_name: spell.name.clone(),
                    spell_level: spell.level,
                    slot_consumed,
                    spell_save_dc,
                    spell_attack_bonus,
                    outcome: CastOutcome::SaveRoll {
                        dc: spell_save_dc,
                        save_result,
                        raw_damage,
                        final_damage,
                    },
                });
            }
        }
        SpellEffect::Sleep { pool_dice, .. } => {
            let total_hp_pool = Dice::from_str(pool_dice)
                .map(|d| d.roll().total.max(0))
                .unwrap_or(0);
            let mut remaining_pool = total_hp_pool;
            for (target, _, _) in targets {
                if target.current_hp > 0 && target.current_hp <= remaining_pool {
                    remaining_pool -= target.current_hp;
                    target.add_condition(Condition::Unconscious);
                }
                results.push(CastSpellResult {
                    spell_name: spell.name.clone(),
                    spell_level: spell.level,
                    slot_consumed,
                    spell_save_dc,
                    spell_attack_bonus,
                    outcome: CastOutcome::SleepApplied { total_hp_pool },
                });
            }
        }
        SpellEffect::MultiTargetHealing { healing_dice, .. } => {
            let mut heal_amount = 0;
            if let Ok(mut dice) = Dice::from_str(healing_dice) {
                dice.modifier = spellcasting_mod;
                heal_amount = std::cmp::max(1, dice.roll().total);
            }
            for (target, _, _) in targets {
                let applied = if target.has_prevent_healing() || target.death_saves.is_dead {
                    0
                } else {
                    target.heal(heal_amount);
                    heal_amount
                };
                results.push(CastSpellResult {
                    spell_name: spell.name.clone(),
                    spell_level: spell.level,
                    slot_consumed,
                    spell_save_dc,
                    spell_attack_bonus,
                    outcome: CastOutcome::Healed { amount: applied },
                });
            }
        }
        _ => {
            let mut per_target_spell = spell.clone();
            per_target_spell.level = 0;
            per_target_spell.requires_concentration = false;
            for (target, is_save_prof, affinity) in targets {
                let mut r = cast_spell(
                    caster,
                    Some(target),
                    &per_target_spell,
                    spellcasting_ability,
                    is_save_prof,
                    mode,
                    affinity,
                );
                r.spell_level = spell.level;
                r.slot_consumed = slot_consumed;
                results.push(r);
            }
        }
    }

    Ok(results)
}

/// Reação: *Escudo Arcano (Shield)* — +5 CA até o próximo turno e anula *Mísseis Mágicos*.
pub fn cast_reaction_shield(
    defender: &mut Entity,
    incoming_attack_total: i32,
    is_magic_missile: bool,
) -> Result<(bool, i32), String> {
    if defender.current_hp <= 0
        || defender.is_incapacitated()
        || !defender.can_cast_spells_in_current_form()
    {
        return Err("Conjurador impedido de usar Shield como reação no estado atual.".to_string());
    }
    if !defender.has_spell_slot(1) || !defender.consume_spell_slot(1) {
        return Err("Sem espaço de 1º círculo para conjurar Shield como reação.".to_string());
    }
    defender.add_effect(crate::rules::character::active_effects::AppliedEffect {
        effect: crate::rules::character::active_effects::ActiveEffect::BonusAC(5),
        duration: crate::rules::character::active_effects::DurationType::UntilEndOfNextTurn,
        source_name: "Shield".to_string(),
    });
    let new_ac = defender.get_armor_class();
    let still_hits = if is_magic_missile {
        false
    } else {
        incoming_attack_total >= new_ac
    };
    Ok((still_hits, new_ac))
}

/// Reação: *Contra-Magia (Counterspell)* com círculo configurável (3º ou superior).
pub fn cast_reaction_counterspell_at_level(
    caster: &mut Entity,
    target_spell_level: u8,
    cast_slot_level: u8,
    spellcasting_ability: Ability,
) -> Result<bool, String> {
    if cast_slot_level < 3 {
        return Err("Counterspell requer espaço de pelo menos 3º círculo.".to_string());
    }
    if caster.current_hp <= 0
        || caster.is_incapacitated()
        || !caster.can_cast_spells_in_current_form()
    {
        return Err("Conjurador impedido de usar Counterspell no estado atual.".to_string());
    }
    if !caster.has_spell_slot(cast_slot_level) || !caster.consume_spell_slot(cast_slot_level) {
        return Err(format!(
            "Sem espaço de {}º círculo para conjurar Counterspell.",
            cast_slot_level
        ));
    }
    if target_spell_level <= cast_slot_level {
        return Ok(true);
    }
    let dc = 10 + target_spell_level as i32;
    let check = crate::rules::checks::roll_ability_check(
        caster,
        spellcasting_ability,
        DiceMode::Normal,
        Some(dc),
    );
    Ok(check.is_success.unwrap_or(false))
}

/// Reação: *Contra-Magia (Counterspell)* — anula magia de <= 3º círculo automaticamente ou rola atributo vs CD 10 + círculo.
pub fn cast_reaction_counterspell(
    caster: &mut Entity,
    target_spell_level: u8,
    spellcasting_ability: Ability,
) -> Result<bool, String> {
    cast_reaction_counterspell_at_level(caster, target_spell_level, 3, spellcasting_ability)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rules::character::attributes::AbilityScores;
    use crate::rules::character::background::create_acolyte;
    use crate::rules::character::class::{ClassVariant, Fighter, Wizard};
    use crate::rules::character::race::{Human, RaceVariant};
    use crate::rules::spells::spell::{create_cure_wounds, create_fire_bolt, create_fireball};
    use crate::rules::spells::spellcaster::SpellSlots;

    #[test]
    fn test_cast_cantrip_no_slot_required() {
        let attrs = AbilityScores::new(10, 10, 10, 16, 10, 10); // INT 16 (+3, +1 Human = 17 -> +3)
        let mut mage = Entity::new(
            "Mage",
            attrs.clone(),
            ClassVariant::Wizard(Wizard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut goblin = Entity::new(
            "Goblin",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        let firebolt = create_fire_bolt();
        let res = cast_spell(
            &mut mage,
            Some(&mut goblin),
            &firebolt,
            Ability::Intelligence,
            false,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );

        assert!(!res.slot_consumed);
        assert_eq!(res.spell_save_dc, 13); // 8 + 2 (prof) + 3 (mod)
    }

    #[test]
    fn test_cast_level1_spell_consumes_slot() {
        let attrs = AbilityScores::new(10, 10, 10, 16, 10, 10);
        let mut mage = Entity::new(
            "Mage",
            attrs.clone(),
            ClassVariant::Wizard(Wizard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut ally = Entity::new(
            "Ally",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        let mut slots = SpellSlots::new();
        slots.set_slots(1, 2);
        mage.spell_slots = Some(slots);

        ally.current_hp = 2; // Alvo ferido

        let cure = create_cure_wounds();
        let res = cast_spell(
            &mut mage,
            Some(&mut ally),
            &cure,
            Ability::Intelligence,
            false,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );

        assert!(res.slot_consumed);
        assert_eq!(mage.spell_slots.as_ref().unwrap().slots[0].current, 1);
        assert!(ally.current_hp > 2); // Vida restaurada
    }

    #[test]
    fn test_cast_fireball_save_roll() {
        let attrs = AbilityScores::new(10, 14, 10, 16, 10, 10);
        let mut mage = Entity::new(
            "Mage",
            attrs.clone(),
            ClassVariant::Wizard(Wizard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut target = Entity::new(
            "Target",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        let mut slots = SpellSlots::new();
        slots.set_slots(3, 1);
        mage.spell_slots = Some(slots);

        let fireball = create_fireball();
        let res = cast_spell(
            &mut mage,
            Some(&mut target),
            &fireball,
            Ability::Intelligence,
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );

        assert!(res.slot_consumed);
        if let CastOutcome::SaveRoll {
            dc, final_damage, ..
        } = res.outcome
        {
            assert_eq!(dc, 13);
            assert!(final_damage >= 0);
        } else {
            panic!("Esperava resultado do tipo SaveRoll");
        }
    }

    struct CastingRollGuard;
    impl CastingRollGuard {
        fn new(rolls: &[i32]) -> Self {
            crate::dice::clear_test_rolls();
            crate::dice::push_test_rolls(rolls);
            Self
        }
    }
    impl Drop for CastingRollGuard {
        fn drop(&mut self) {
            crate::dice::clear_test_rolls();
        }
    }

    #[test]
    fn test_f6_f7_validation_cantrips_upcast_healing_and_counterspell() {
        use crate::rules::adventuring::drink_healing_potion;
        use crate::rules::character::active_effects::{ActiveEffect, DurationType};
        use crate::rules::character::class::{Druid, Warlock};
        use crate::rules::character::entity::WildShapeForm;
        use crate::rules::spells::registry::SpellRegistry;
        use crate::rules::spells::spell::Components;
        use crate::rules::spells::srd_cantrips::load_cantrips;
        use crate::rules::spells::srd_level1::load_level1_spells;
        use crate::rules::spells::srd_level2::load_level2_spells;

        let mut reg = SpellRegistry::new();
        load_cantrips(&mut reg);
        load_level1_spells(&mut reg);
        load_level2_spells(&mut reg);

        let mut wiz = Entity::new(
            "Wizard",
            AbilityScores::new(8, 12, 12, 16, 10, 10), // INT 17(+3)
            ClassVariant::Wizard(Wizard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut slots = SpellSlots::new();
        slots.set_slots(1, 2);
        slots.set_slots(2, 2);
        slots.set_slots(3, 2);
        slots.set_slots(4, 1);
        wiz.spell_slots = Some(slots);

        let mut foe = Entity::new(
            "Goblin",
            AbilityScores::new(10, 10, 10, 10, 10, 10),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        foe.base_max_hp = 100;
        foe.current_hp = 100;

        // 1. Missing target or missing choice does NOT consume slot
        let cure = create_cure_wounds();
        let missing_t = cast_spell(
            &mut wiz,
            None,
            &cure,
            Ability::Intelligence,
            false,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );
        assert!(!missing_t.slot_consumed);
        assert!(matches!(missing_t.outcome, CastOutcome::FailedMissingTarget));
        assert_eq!(wiz.spell_slots.as_ref().unwrap().slots[0].current, 2);

        let choice_spell = Spell::new(
            "Choice Test",
            1,
            crate::rules::spells::spell::SpellSchool::Evocation,
            "1 action",
            30,
            Components::vs(),
            "Instantaneous",
            false,
            false,
            SpellEffect::Choice(vec![(
                "Heal".to_string(),
                Box::new(SpellEffect::Healing {
                    healing_dice: "1d8".to_string(),
                }),
            )]),
        );
        let missing_c = cast_spell_with_choice(
            &mut wiz,
            Some(&mut foe),
            &choice_spell,
            Ability::Intelligence,
            false,
            DiceMode::Normal,
            DamageAffinity::Normal,
            None,
        );
        assert!(!missing_c.slot_consumed);
        assert!(matches!(missing_c.outcome, CastOutcome::FailedMissingChoice));
        assert_eq!(wiz.spell_slots.as_ref().unwrap().slots[0].current, 2);

        // 2. Compound leveled spell consumes only 1 slot (not 2)
        let guiding_bolt = SpellRegistry::get_spell("Guiding Bolt").unwrap();
        {
            let _g = CastingRollGuard::new(&[18, 4, 4, 4, 4]);
            let gb = cast_spell(
                &mut wiz,
                Some(&mut foe),
                &guiding_bolt,
                Ability::Intelligence,
                false,
                DiceMode::Normal,
                DamageAffinity::Normal,
            );
            assert!(gb.slot_consumed);
            assert_eq!(wiz.spell_slots.as_ref().unwrap().slots[0].current, 1);
        }

        // 3. Cantrip scaling: Fire Bolt 4d10 at L17; Eldritch Blast 4 beams at L17
        let mut lock = Entity::new(
            "Warlock17",
            AbilityScores::new(8, 12, 12, 10, 10, 16),
            ClassVariant::Warlock(Warlock),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        lock.level = 17;
        lock.sync_progression();
        let fire_bolt = SpellRegistry::get_spell("Fire Bolt").unwrap();
        {
            let _g = CastingRollGuard::new(&[15, 5, 5, 5, 5]); // hit + 4d10 = 20
            let fb = cast_spell(
                &mut lock,
                Some(&mut foe),
                &fire_bolt,
                Ability::Charisma,
                false,
                DiceMode::Normal,
                DamageAffinity::Normal,
            );
            if let CastOutcome::AttackRoll(atk) = fb.outcome {
                assert_eq!(atk.final_damage, 20);
            } else {
                panic!("Expected AttackRoll");
            }
        }
        let eb = SpellRegistry::get_spell("Eldritch Blast").unwrap();
        {
            let _g = CastingRollGuard::new(&[15, 6, 15, 6, 15, 6, 15, 6]); // 4 beams x 6 = 24
            let hp_before = foe.current_hp;
            let eb_res = cast_spell(
                &mut lock,
                Some(&mut foe),
                &eb,
                Ability::Charisma,
                false,
                DiceMode::Normal,
                DamageAffinity::Normal,
            );
            if let CastOutcome::CompoundOutcome(beams) = eb_res.outcome {
                assert_eq!(beams.len(), 4);
                assert_eq!(hp_before - foe.current_hp, 24);
            } else {
                panic!("Expected CompoundOutcome for 4 beams");
            }
        }

        // 4. PreventHealing blocks Cure Wounds & Healing Potion; healing > 0 removes Unconscious
        foe.current_hp = 0;
        foe.add_condition(Condition::Unconscious);
        foe.death_saves.failures = 2;
        foe.add_effect(crate::rules::character::active_effects::AppliedEffect {
            effect: ActiveEffect::PreventHealing,
            duration: DurationType::UntilEndOfNextTurn,
            source_name: "Chill Touch".to_string(),
        });
        assert_eq!(drink_healing_potion(&mut foe), 0);
        assert_eq!(foe.current_hp, 0);

        foe.applied_effects.clear();
        {
            let _g = CastingRollGuard::new(&[5]); // 5 + 3 = 8 HP
            let healed = cast_spell(
                &mut wiz,
                Some(&mut foe),
                &cure,
                Ability::Intelligence,
                false,
                DiceMode::Normal,
                DamageAffinity::Normal,
            );
            assert!(matches!(healed.outcome, CastOutcome::Healed { amount: 8 }));
            assert_eq!(foe.current_hp, 8);
            assert!(!foe.has_condition(&Condition::Unconscious));
            assert_eq!(foe.death_saves.failures, 0);
        }

        // 5. Upcasting Magic Missile (L2 -> 4 darts) & Aid (L3 -> +10 max/current HP)
        let mm = SpellRegistry::get_spell("Magic Missile").unwrap();
        {
            let _g = CastingRollGuard::new(&[3, 3, 3, 3]); // 4 darts * (3 + 1) = 16
            let mm_up = cast_spell_upcast(
                &mut wiz,
                Some(&mut foe),
                &mm,
                2,
                Ability::Intelligence,
                false,
                DiceMode::Normal,
                DamageAffinity::Normal,
            )
            .unwrap();
            assert!(matches!(
                mm_up.outcome,
                CastOutcome::MultiHitDamage { total_damage: 16 }
            ));
        }

        let aid = SpellRegistry::get_spell("Aid").unwrap();
        let mut ally = Entity::new(
            "Ally",
            AbilityScores::new(10, 10, 10, 10, 10, 10),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let ally_base_max = ally.get_max_hp();
        cast_spell_upcast(
            &mut wiz,
            Some(&mut ally),
            &aid,
            3,
            Ability::Intelligence,
            false,
            DiceMode::Normal,
            DamageAffinity::Normal,
        )
        .unwrap();
        assert_eq!(ally.get_max_hp(), ally_base_max + 10);

        // 6. Counterspell at level 4 auto-counters 4th level, rolls DC 15 for 5th level
        assert!(cast_reaction_counterspell_at_level(&mut wiz, 4, 4, Ability::Intelligence).unwrap());
        {
            let _g = CastingRollGuard::new(&[12]); // 12 + 3 = 15 >= DC 15
            assert!(cast_reaction_counterspell_at_level(&mut wiz, 5, 3, Ability::Intelligence).unwrap());
        }

        // 7. Wild Shaped Druid (<L18) blocked from casting without consuming slot
        let mut druid = Entity::new(
            "Druid",
            AbilityScores::new(10, 12, 12, 10, 16, 10),
            ClassVariant::Druid(Druid),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        druid.level = 2;
        druid.sync_progression();
        druid
            .enter_wild_shape(WildShapeForm {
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
            })
            .unwrap();
        let blocked = cast_spell(
            &mut druid,
            Some(&mut foe),
            &cure,
            Ability::Wisdom,
            false,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );
        assert!(matches!(blocked.outcome, CastOutcome::FailedCannotAct));
        assert!(!blocked.slot_consumed);
        assert_eq!(druid.spell_slots.as_ref().unwrap().slots[0].current, 3);
    }

    #[test]
    fn test_spell_attack_ability_melee_vs_ranged_and_sneak_exclusion() {
        use crate::rules::character::class::{Cleric, Rogue};
        use crate::rules::spells::registry::SpellRegistry;
        use crate::rules::spells::srd_cantrips::load_cantrips;
        use crate::rules::spells::srd_level1::load_level1_spells;

        let mut reg = SpellRegistry::new();
        load_cantrips(&mut reg);
        load_level1_spells(&mut reg);

        // 1. Wizard (DEX 8 -> -1, INT 19 -> +4, prof +2) casting Fire Bolt -> modifier == 6 == spell_attack_bonus
        let mut wiz = Entity::new(
            "Merlin",
            AbilityScores::new(8, 7, 10, 18, 10, 10), // Human +1 => DEX 8(-1), INT 19(+4)
            ClassVariant::Wizard(Wizard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut target = Entity::new(
            "Dummy",
            AbilityScores::new(10, 10, 10, 10, 10, 10),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        target.base_max_hp = 80;
        target.current_hp = 80;

        let fire_bolt = SpellRegistry::get_spell("Fire Bolt").unwrap();
        {
            let _g = CastingRollGuard::new(&[15, 7]);
            let res = cast_spell(
                &mut wiz,
                Some(&mut target),
                &fire_bolt,
                Ability::Intelligence,
                false,
                DiceMode::Normal,
                DamageAffinity::Normal,
            );
            assert_eq!(res.spell_attack_bonus, 6);
            if let CastOutcome::AttackRoll(atk) = res.outcome {
                assert_eq!(atk.attack_roll.modifier, 6);
                assert_eq!(atk.attack_roll.modifier, res.spell_attack_bonus);
            } else {
                panic!("Expected AttackRoll");
            }
        }

        // 2. Cleric (DEX 8 -> -1, WIS 18 -> +4, prof +2) casting Inflict Wounds (range 0 = melee) vs Prone target
        let mut cleric = Entity::new(
            "Jester",
            AbilityScores::new(10, 7, 10, 10, 17, 10), // Human +1 => DEX 8(-1), WIS 18(+4)
            ClassVariant::Cleric(Cleric),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        target.add_condition(Condition::Prone);
        let inflict_wounds = SpellRegistry::get_spell("Inflict Wounds").unwrap();
        assert_eq!(inflict_wounds.range_feet, 0);
        {
            let _g = CastingRollGuard::new(&[4, 15, 5, 5, 5]); // Advantage picks 15 (+6 = 21 hit)
            let res = cast_spell(
                &mut cleric,
                Some(&mut target),
                &inflict_wounds,
                Ability::Wisdom,
                false,
                DiceMode::Normal,
                DamageAffinity::Normal,
            );
            assert_eq!(res.spell_attack_bonus, 6);
            if let CastOutcome::AttackRoll(atk) = res.outcome {
                assert_eq!(atk.attack_roll.modifier, 6);
                assert_eq!(atk.attack_roll.rolls, vec![4, 15]);
                assert_eq!(atk.attack_roll.selected_roll, 15);
                assert!(atk.is_hit);
            } else {
                panic!("Expected AttackRoll");
            }
        }
        target.remove_condition(&Condition::Prone);

        // 3. Multiclass Rogue 3 / Wizard 1 casting Fire Bolt with Advantage deals NO Sneak Attack dice
        let mut rogue_wiz = Entity::new(
            "ArcaneTrickster",
            AbilityScores::new(8, 13, 10, 15, 10, 10), // Human +1 => DEX 14(+2), INT 16(+3)
            ClassVariant::Rogue(Rogue),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        rogue_wiz.level_up(ClassVariant::Rogue(Rogue), 5).unwrap();
        rogue_wiz.level_up(ClassVariant::Rogue(Rogue), 5).unwrap();
        rogue_wiz.level_up(ClassVariant::Wizard(Wizard), 4).unwrap();
        {
            let _g = CastingRollGuard::new(&[5, 16, 6]); // Adv hit, 1d10 = 6 (no +2d6 sneak)
            let res = cast_spell(
                &mut rogue_wiz,
                Some(&mut target),
                &fire_bolt,
                Ability::Intelligence,
                false,
                DiceMode::Advantage,
                DamageAffinity::Normal,
            );
            if let CastOutcome::AttackRoll(atk) = res.outcome {
                assert_eq!(atk.final_damage, 6);
            } else {
                panic!("Expected AttackRoll");
            }
        }
        {
            // Direct resolve_attack_with_context with use_sneak_attack: true also excludes spell attacks
            let spell_weapon = Weapon::spell_attack("Fire Bolt", "1d10", crate::rules::equipment::weapons::DamageType::Fire);
            let _g = CastingRollGuard::new(&[5, 16, 6]);
            let atk = resolve_attack_with_context(
                &mut rogue_wiz,
                &mut target,
                &spell_weapon,
                true,
                DiceMode::Advantage,
                DamageAffinity::Normal,
                AttackContext {
                    use_sneak_attack: true,
                    ally_within_5ft_of_target: true,
                    spellcasting_ability: Some(Ability::Intelligence),
                    ..Default::default()
                },
            );
            assert_eq!(atk.final_damage, 6);
        }
    }

    #[test]
    fn test_upcast_and_aoe_charmed_choice_and_concentration_level() {
        use crate::rules::character::class::Cleric;
        use crate::rules::spells::registry::SpellRegistry;
        use crate::rules::spells::spell::Components;
        use crate::rules::spells::srd_level1::load_level1_spells;
        use crate::rules::spells::srd_level3::load_level3_spells;
        use crate::rules::spells::srd_level5::load_level5_spells;

        let mut reg = SpellRegistry::new();
        load_level1_spells(&mut reg);
        load_level3_spells(&mut reg);
        load_level5_spells(&mut reg);

        let mut wiz = Entity::new(
            "Merlin",
            AbilityScores::new(8, 12, 12, 16, 10, 10),
            ClassVariant::Wizard(Wizard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut slots = SpellSlots::new();
        slots.set_slots(1, 2);
        slots.set_slots(2, 2);
        slots.set_slots(3, 2);
        wiz.spell_slots = Some(slots);

        let mut charmer = Entity::new(
            "Vampire",
            AbilityScores::new(14, 14, 14, 12, 12, 16),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        charmer.base_max_hp = 60;
        charmer.current_hp = 60;

        let mut goblin = Entity::new(
            "Goblin",
            AbilityScores::new(10, 12, 10, 8, 8, 8),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        goblin.base_max_hp = 30;
        goblin.current_hp = 30;

        wiz.charmed_by = Some("Vampire".to_string());
        wiz.add_condition(Condition::Charmed);

        // 1. Charmed Wizard calling cast_spell_upcast with Magic Missile at L2 vs charmer -> Err, L2 slot unchanged (2 -> 2)
        let mm = SpellRegistry::get_spell("Magic Missile").unwrap();
        let up_charmed = cast_spell_upcast(
            &mut wiz,
            Some(&mut charmer),
            &mm,
            2,
            Ability::Intelligence,
            false,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );
        assert!(up_charmed.is_err());
        assert_eq!(wiz.spell_slots.as_ref().unwrap().slots[1].current, 2);
        assert_eq!(charmer.current_hp, 60);

        // 2. Wizard calling cast_spell_upcast on SpellEffect::Choice -> Err, L2 slot unchanged (2 -> 2)
        let choice_spell = Spell::new(
            "Choice Upcast",
            1,
            crate::rules::spells::spell::SpellSchool::Evocation,
            "1 action",
            30,
            Components::vs(),
            "Instantaneous",
            false,
            false,
            SpellEffect::Choice(vec![(
                "Heal".to_string(),
                Box::new(SpellEffect::Healing {
                    healing_dice: "1d8".to_string(),
                }),
            )]),
        );
        let up_choice = cast_spell_upcast(
            &mut wiz,
            Some(&mut goblin),
            &choice_spell,
            2,
            Ability::Intelligence,
            false,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );
        assert!(up_choice.is_err());
        assert_eq!(wiz.spell_slots.as_ref().unwrap().slots[1].current, 2);

        // 3. Upcasting concentration spell (Hideous Laughter at L3) records spell_level == 3
        wiz.remove_condition(&Condition::Charmed);
        wiz.charmed_by = None;
        let laughter = SpellRegistry::get_spell("Hideous Laughter").unwrap();
        {
            let _g = CastingRollGuard::new(&[5]); // target fails save
            let up_conc = cast_spell_upcast(
                &mut wiz,
                Some(&mut goblin),
                &laughter,
                3,
                Ability::Intelligence,
                false,
                DiceMode::Normal,
                DamageAffinity::Normal,
            )
            .unwrap();
            assert!(up_conc.slot_consumed);
            assert_eq!(up_conc.spell_level, 3);
            assert_eq!(wiz.active_concentration.as_ref().unwrap().spell_level, 3);
        }

        // 4. Charmed Wizard calling cast_aoe_spell with Fireball targeting [goblin, charmer] -> Err, L3 slot unchanged, HPs untouched
        wiz.charmed_by = Some("Vampire".to_string());
        wiz.add_condition(Condition::Charmed);
        let l3_before = wiz.spell_slots.as_ref().unwrap().slots[2].current;
        let goblin_hp_before = goblin.current_hp;
        let charmer_hp_before = charmer.current_hp;
        let fireball = create_fireball();
        let aoe_err = cast_aoe_spell(
            &mut wiz,
            vec![
                (&mut goblin, false, DamageAffinity::Normal),
                (&mut charmer, false, DamageAffinity::Normal),
            ],
            &fireball,
            Ability::Intelligence,
            DiceMode::Normal,
        );
        assert!(aoe_err.is_err());
        assert_eq!(wiz.spell_slots.as_ref().unwrap().slots[2].current, l3_before);
        assert_eq!(goblin.current_hp, goblin_hp_before);
        assert_eq!(charmer.current_hp, charmer_hp_before);

        // 5. Charmed Cleric casting beneficial Mass Cure Wounds on charmer succeeds
        let mut cleric = Entity::new(
            "Cleric",
            AbilityScores::new(10, 10, 12, 10, 16, 10),
            ClassVariant::Cleric(Cleric),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut c_slots = SpellSlots::new();
        c_slots.set_slots(5, 1);
        cleric.spell_slots = Some(c_slots);
        cleric.charmed_by = Some("Vampire".to_string());
        cleric.add_condition(Condition::Charmed);
        charmer.current_hp = 20;
        let mass_cure = SpellRegistry::get_spell("Mass Cure Wounds").unwrap();
        {
            let _g = CastingRollGuard::new(&[4, 4, 4]); // 3d8 + 3 = 15
            let res = cast_aoe_spell(
                &mut cleric,
                vec![(&mut charmer, false, DamageAffinity::Normal)],
                &mass_cure,
                Ability::Wisdom,
                DiceMode::Normal,
            )
            .unwrap();
            assert_eq!(res.len(), 1);
            assert!(charmer.current_hp > 20);
        }
    }
}
