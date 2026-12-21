use super::character::attributes::Ability;
use super::character::entity::Entity;
use super::character::skills::Skill;
use super::conditions::Condition;
use crate::dice::{Dice, DiceMode, RollResult};
use serde::{Deserialize, Serialize};
use std::str::FromStr;

/// Resultado detalhado de um teste (Habilidade, Salvaguarda ou Perícia) comparado a uma Dificuldade (DC)
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CheckResult {
    pub roll_result: RollResult,
    pub dc: Option<i32>,
    pub is_success: Option<bool>,
}

impl CheckResult {
    pub fn new(roll_result: RollResult, dc: Option<i32>) -> Self {
        let is_success = dc.map(|d| roll_result.total >= d);
        Self {
            roll_result,
            dc,
            is_success,
        }
    }
}

/// Combina modo base com fontes extras de vantagem e desvantagem (SRD: qualquer par se cancela).
pub fn resolve_check_mode(base: DiceMode, extra_adv: bool, extra_disadv: bool) -> DiceMode {
    let has_adv = extra_adv || base == DiceMode::Advantage;
    let has_disadv = extra_disadv || base == DiceMode::Disadvantage;
    match (has_adv, has_disadv) {
        (true, true) | (false, false) => DiceMode::Normal,
        (true, false) => DiceMode::Advantage,
        (false, true) => DiceMode::Disadvantage,
    }
}

/// Níveis de iluminação ambiente segundo o SRD 5.1 (p. 86).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LightingLevel {
    Bright,
    Dim,
    Darkness,
}

/// Avalia efeito de luz sobre Percepção visual de uma criatura (considerando Darkvision 60 ft).
/// Retorna `(DiceMode resultante, está_cega_pela_escuridão)`.
pub fn evaluate_lighting_perception(entity: &Entity, lighting: LightingLevel) -> (DiceMode, bool) {
    if entity.has_condition(&Condition::Blinded) {
        return (DiceMode::Disadvantage, true);
    }
    match lighting {
        LightingLevel::Bright => (DiceMode::Normal, false),
        LightingLevel::Dim => {
            if entity.has_darkvision() {
                (DiceMode::Normal, false)
            } else {
                (DiceMode::Disadvantage, false)
            }
        }
        LightingLevel::Darkness => {
            if entity.has_darkvision() {
                (DiceMode::Disadvantage, false) // Darkvision trata escuridão como penumbra
            } else {
                (DiceMode::Disadvantage, true) // Cego (Blinded) em escuridão total
            }
        }
    }
}

/// Realiza um Teste de Perícia dependente de Visão (falha automaticamente se a criatura estiver Cega/Blinded).
pub fn roll_sight_skill_check(
    entity: &Entity,
    skill: Skill,
    is_proficient: bool,
    mode: DiceMode,
    dc: Option<i32>,
) -> CheckResult {
    if entity.has_condition(&Condition::Blinded) {
        return CheckResult {
            roll_result: RollResult {
                rolls: vec![0],
                selected_roll: 0,
                modifier: 0,
                total: 0,
                is_critical_hit: false,
                is_critical_fail: true,
            },
            dc,
            is_success: Some(false),
        };
    }
    roll_skill_check(entity, skill, is_proficient, mode, dc)
}

/// Ajudar fora de combate (Working Together - SRD 5.1 p. 78):
/// Aliado apto/proficiente concede Vantagem no teste do grupo/aliado.
pub fn help_out_of_combat(helper_can_assist: bool) -> DiceMode {
    if helper_can_assist {
        DiceMode::Advantage
    } else {
        DiceMode::Normal
    }
}

/// Realiza um Teste de Habilidade (Ability Check) para a Entidade.
/// Fórmula: 1d20 + Modificador de Atributo.
pub fn roll_ability_check(
    entity: &Entity,
    ability: Ability,
    mode: DiceMode,
    dc: Option<i32>,
) -> CheckResult {
    let modifier = entity.effective_ability_score(ability).modifier() as i32;
    let mut has_advantage = false;
    let mut has_disadvantage =
        entity.has_condition(&Condition::Poisoned) || entity.has_condition(&Condition::Frightened);

    for e in &entity.applied_effects {
        if let crate::rules::character::active_effects::ActiveEffect::AdvantageOnAbilityCheck(a) =
            &e.effect
        {
            if *a == ability {
                has_advantage = true;
            }
        }
        if let crate::rules::character::active_effects::ActiveEffect::DisadvantageOnAbilityCheck(
            a,
        ) = &e.effect
        {
            if *a == ability {
                has_disadvantage = true;
            }
        }
    }

    let final_mode = resolve_check_mode(mode, has_advantage, has_disadvantage);
    let dice = Dice::new(20, 1, modifier, final_mode);
    CheckResult::new(dice.roll(), dc)
}

/// Realiza um Teste de Salvaguarda (Saving Throw) para a Entidade.
/// Fórmula: 1d20 + Modificador de Atributo + (Bônus de Proficiência se for proficiente).
pub fn roll_saving_throw(
    entity: &Entity,
    ability: Ability,
    is_proficient: bool,
    mode: DiceMode,
    dc: Option<i32>,
) -> CheckResult {
    // SRD 5.1: Paralyzed, Stunned, Unconscious e Petrified falham automaticamente em FOR e DES.
    if matches!(ability, Ability::Strength | Ability::Dexterity)
        && (entity.has_condition(&Condition::Paralyzed)
            || entity.has_condition(&Condition::Stunned)
            || entity.has_condition(&Condition::Unconscious)
            || entity.has_condition(&Condition::Petrified))
    {
        return CheckResult {
            roll_result: RollResult {
                rolls: vec![0],
                selected_roll: 0,
                modifier: 0,
                total: 0,
                is_critical_hit: false,
                is_critical_fail: true,
            },
            dc,
            is_success: Some(false),
        };
    }

    let mut modifier = entity.effective_ability_score(ability).modifier() as i32;
    if is_proficient {
        modifier += entity.proficiency_bonus();
    }

    let mut has_advantage = false;
    let mut has_disadvantage =
        ability == Ability::Dexterity && entity.has_condition(&Condition::Restrained);

    for e in &entity.applied_effects {
        if let crate::rules::character::active_effects::ActiveEffect::AdvantageOnSavingThrowAbility(a) = &e.effect {
            if *a == ability { has_advantage = true; }
        }
        if let crate::rules::character::active_effects::ActiveEffect::DisadvantageOnSavingThrowAbility(a) = &e.effect {
            if *a == ability { has_disadvantage = true; }
        }
    }

    let final_mode = resolve_check_mode(mode, has_advantage, has_disadvantage);
    let dice = Dice::new(20, 1, modifier, final_mode);

    let mut bonus_str = String::new();
    let mut penalty_str = String::new();

    for eff in &entity.applied_effects {
        match &eff.effect {
            crate::rules::character::active_effects::ActiveEffect::BonusSavingThrow(d) => {
                if !bonus_str.is_empty() {
                    bonus_str.push('+');
                }
                bonus_str.push_str(d);
            }
            crate::rules::character::active_effects::ActiveEffect::PenaltySavingThrow(d) => {
                if !penalty_str.is_empty() {
                    penalty_str.push('+');
                }
                penalty_str.push_str(d);
            }
            crate::rules::character::active_effects::ActiveEffect::Multiple(effs) => {
                for e in effs {
                    match e {
                        crate::rules::character::active_effects::ActiveEffect::BonusSavingThrow(d) => {
                            if !bonus_str.is_empty() { bonus_str.push('+'); }
                            bonus_str.push_str(d);
                        }
                        crate::rules::character::active_effects::ActiveEffect::PenaltySavingThrow(d) => {
                            if !penalty_str.is_empty() { penalty_str.push('+'); }
                            penalty_str.push_str(d);
                        }
                        _ => {}
                    }
                }
            }
            _ => {}
        }
    }

    let mut result = dice.roll();
    if !bonus_str.is_empty() {
        let b = crate::dice::Dice::from_str(&bonus_str)
            .unwrap_or_else(|_| Dice::new(0, 0, 0, DiceMode::Normal));
        let b_roll = b.roll();
        result.total += b_roll.total;
    }
    if !penalty_str.is_empty() {
        let p = crate::dice::Dice::from_str(&penalty_str)
            .unwrap_or_else(|_| Dice::new(0, 0, 0, DiceMode::Normal));
        let p_roll = p.roll();
        result.total -= p_roll.total;
    }

    CheckResult::new(result, dc)
}

/// Realiza um Teste de Perícia (Skill Check) para a Entidade.
/// Fórmula: 1d20 + Modificador do Atributo Base da Perícia + Proficiência (ou 2x se Expertise).
pub fn roll_skill_check(
    entity: &Entity,
    skill: Skill,
    is_proficient: bool,
    mode: DiceMode,
    dc: Option<i32>,
) -> CheckResult {
    let base_ability = skill.base_ability();
    let mut modifier = entity.effective_ability_score(base_ability).modifier() as i32;
    if entity.expertise_skills.contains(&skill) {
        modifier += entity.proficiency_bonus() * 2;
    } else if is_proficient {
        modifier += entity.proficiency_bonus();
    }
    let has_disadv =
        entity.has_condition(&Condition::Poisoned) || entity.has_condition(&Condition::Frightened);
    let final_mode = resolve_check_mode(mode, false, has_disadv);
    let dice = Dice::new(20, 1, modifier, final_mode);
    CheckResult::new(dice.roll(), dc)
}

/// Calcula o Valor Passivo de um Teste/Perícia para a Entidade.
/// Fórmula SRD 5.1: 10 + Modificador + (Proficiência se houver) + (+5 se Vantagem, -5 se Desvantagem).
pub fn get_passive_score(
    entity: &Entity,
    ability: Ability,
    is_proficient: bool,
    mode: DiceMode,
) -> i32 {
    let mut score = 10 + entity.effective_ability_score(ability).modifier() as i32;
    if is_proficient {
        score += entity.proficiency_bonus();
    }
    match mode {
        DiceMode::Advantage => score += 5,
        DiceMode::Disadvantage => score -= 5,
        DiceMode::Normal => {}
    }
    score
}

/// Representa o resultado de um Conteste (Contest) entre duas entidades (ex: Agarrar/Empurrar).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContestResult {
    pub initiator_result: CheckResult,
    pub defender_result: CheckResult,
    pub is_initiator_winner: bool,
}

/// Realiza um Conteste de Atributo/Perícia entre duas entidades.
/// SRD 5.1 (p. 77): Se houver empate, a situação permanece idêntica ao estado anterior ao conteste.
pub fn roll_contest(initiator_result: CheckResult, defender_result: CheckResult) -> ContestResult {
    let is_initiator_winner =
        initiator_result.roll_result.total > defender_result.roll_result.total;
    ContestResult {
        initiator_result,
        defender_result,
        is_initiator_winner,
    }
}

/// Calcula o resultado de um Teste em Grupo (Group Check).
/// SRD 5.1 (p. 77): O grupo tem sucesso se pelo menos metade dos membros passarem no teste.
pub fn is_group_check_successful(results: &[CheckResult]) -> bool {
    if results.is_empty() {
        return false;
    }
    let successes = results
        .iter()
        .filter(|r| r.is_success.unwrap_or(false))
        .count();
    successes * 2 >= results.len()
}

/// Calcula a Capacidade de Carga (Carrying Capacity) em libras.
/// SRD 5.1 (p. 78): Força * 15.
pub fn carrying_capacity_lbs(strength_score: u8) -> u32 {
    strength_score as u32 * 15
}

/// Calcula a capacidade de Empurrar, Puxar ou Levantar (Push, Drag, or Lift) em libras.
/// SRD 5.1 (p. 78): Força * 30.
pub fn push_drag_lift_lbs(strength_score: u8) -> u32 {
    strength_score as u32 * 30
}

/// Realiza um Teste de Perícia com Atributo Alternativo (ex: Intimidação [Força]).
/// SRD 5.1 (p. 77): Variante de Regra.
pub fn roll_skill_check_with_custom_ability(
    entity: &Entity,
    skill: Skill,
    custom_ability: Ability,
    is_proficient: bool,
    mode: DiceMode,
    dc: Option<i32>,
) -> CheckResult {
    let mut modifier = entity.effective_ability_score(custom_ability).modifier() as i32;
    if entity.expertise_skills.contains(&skill) {
        modifier += entity.proficiency_bonus() * 2;
    } else if is_proficient {
        modifier += entity.proficiency_bonus();
    }
    let has_disadv =
        entity.has_condition(&Condition::Poisoned) || entity.has_condition(&Condition::Frightened);
    let final_mode = resolve_check_mode(mode, false, has_disadv);
    let dice = Dice::new(20, 1, modifier, final_mode);
    CheckResult::new(dice.roll(), dc)
}

/// Condição *Enfeitiçado (Charmed)*: encantador tem Vantagem em qualquer teste de perícia social contra o alvo.
pub fn roll_social_check_vs_charmed(
    charmer: &Entity,
    skill: Skill,
    is_proficient: bool,
    target: &Entity,
    dc: Option<i32>,
) -> CheckResult {
    let has_adv = target.is_charmed_by(&charmer.name);
    let mode = if has_adv {
        DiceMode::Advantage
    } else {
        DiceMode::Normal
    };
    roll_skill_check(charmer, skill, is_proficient, mode, dc)
}

/// Condição *Amedrontado (Frightened)*: não pode se aproximar voluntariamente da fonte do medo enquanto na linha de visão.
pub fn can_move_with_frightened(
    entity: &Entity,
    fear_source_name: &str,
    source_in_sight: bool,
    current_distance_ft: f64,
    next_distance_ft: f64,
) -> bool {
    if !entity.has_condition(&Condition::Frightened) || !source_in_sight {
        return true;
    }
    if entity
        .frightened_of
        .as_deref()
        .is_some_and(|s| s.eq_ignore_ascii_case(fear_source_name))
    {
        return next_distance_ft >= current_distance_ft;
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rules::character::attributes::AbilityScores;
    use crate::rules::character::background::create_acolyte;
    use crate::rules::character::class::{ClassVariant, Fighter};
    use crate::rules::character::race::{Human, RaceVariant};

    #[test]
    fn test_ability_check() {
        let attrs = AbilityScores::new(16, 14, 12, 10, 8, 8); // STR 16 -> +3 (+1 Human = 17, +3)
        let hero = Entity::new(
            "Hero",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        let res = roll_ability_check(&hero, Ability::Strength, DiceMode::Normal, Some(15));
        assert_eq!(res.roll_result.modifier, 3);
        assert_eq!(res.dc, Some(15));
    }

    #[test]
    fn test_saving_throw_with_proficiency() {
        let attrs = AbilityScores::new(14, 10, 10, 10, 10, 10); // STR 14 (+2, +1 Human = 15 -> +2)
        let hero = Entity::new(
            "Hero",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        // Mod (+2) + Proficiência Nível 1 (+2) = +4
        let res = roll_saving_throw(&hero, Ability::Strength, true, DiceMode::Normal, None);
        assert_eq!(res.roll_result.modifier, 4);
    }

    #[test]
    fn test_skill_check() {
        let attrs = AbilityScores::new(10, 16, 10, 10, 10, 10); // DEX 16 (+3, +1 Human = 17 -> +3)
        let hero = Entity::new(
            "Rogue",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        // Stealth utiliza DEX. Proficiente = +3 Mod + 2 Prof = +5
        let res = roll_skill_check(&hero, Skill::Stealth, true, DiceMode::Normal, Some(10));
        assert_eq!(res.roll_result.modifier, 5);
        assert!(res.is_success.unwrap() || !res.is_success.unwrap()); // Valida tipo
    }

    #[test]
    fn test_f5_blinded_custom_ability_charmed_frightened() {
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[18, 4]);

        let mut hero = Entity::new(
            "Scout",
            AbilityScores::new(16, 12, 12, 10, 14, 10), // STR 17(+3)
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        hero.add_condition(Condition::Blinded);
        assert_eq!(
            evaluate_lighting_perception(&hero, LightingLevel::Bright),
            (DiceMode::Disadvantage, true)
        );
        let sight = roll_sight_skill_check(&hero, Skill::Perception, true, DiceMode::Normal, Some(5));
        assert_eq!(sight.is_success, Some(false));
        assert!(sight.roll_result.is_critical_fail);

        hero.remove_condition(&Condition::Blinded);
        hero.add_expertise(Skill::Intimidation);
        hero.add_condition(Condition::Poisoned);
        let custom = roll_skill_check_with_custom_ability(
            &hero,
            Skill::Intimidation,
            Ability::Strength,
            false,
            DiceMode::Normal,
            Some(12),
        );
        assert_eq!(custom.roll_result.rolls, vec![18, 4]); // Poisoned Disadvantage
        assert_eq!(custom.roll_result.selected_roll, 4);
        assert_eq!(custom.roll_result.modifier, 3 + 4); // STR(+3) + 2x Prof(+4)
        crate::dice::clear_test_rolls();

        hero.frightened_of = Some("Dragão".to_string());
        hero.add_condition(Condition::Frightened);
        assert!(!can_move_with_frightened(&hero, "dragão", true, 30.0, 20.0));
        assert!(can_move_with_frightened(&hero, "dragão", false, 30.0, 20.0));
    }

    #[test]
    fn test_wild_shape_checks_saves_and_concentration() {
        use crate::rules::character::class::Druid;
        use crate::rules::character::entity::WildShapeForm;

        let mut druid = Entity::new(
            "Keyleth",
            AbilityScores::new(10, 10, 10, 10, 16, 10), // Human +1 => STR/DEX/CON 11 (+0), WIS 17 (+3)
            ClassVariant::Druid(Druid),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        druid.level = 2;
        druid.sync_progression();
        druid
            .enter_wild_shape(WildShapeForm {
                beast_name: "Brown Bear".to_string(),
                max_hp: 34,
                current_hp: 34,
                armor_class: 11,
                str_score: 18, // +4
                dex_score: 14, // +2
                con_score: 16, // +3
                speed_ft: 40,
                cr: 0.25,
                has_swim_speed: false,
                has_fly_speed: false,
            })
            .unwrap();

        assert_eq!(
            roll_ability_check(&druid, Ability::Strength, DiceMode::Normal, None)
                .roll_result
                .modifier,
            4
        );
        assert_eq!(
            roll_skill_check(&druid, Skill::Athletics, false, DiceMode::Normal, None)
                .roll_result
                .modifier,
            4
        );
        assert_eq!(
            roll_skill_check(&druid, Skill::Perception, false, DiceMode::Normal, None)
                .roll_result
                .modifier,
            3
        );
        assert_eq!(
            get_passive_score(&druid, Ability::Dexterity, false, DiceMode::Normal),
            12
        );
        assert_eq!(
            roll_skill_check_with_custom_ability(
                &druid,
                Skill::Intimidation,
                Ability::Strength,
                false,
                DiceMode::Normal,
                None
            )
            .roll_result
            .modifier,
            4
        );
        assert_eq!(
            roll_saving_throw(&druid, Ability::Constitution, false, DiceMode::Normal, None)
                .roll_result
                .modifier,
            3
        );

        druid.start_concentration("Entangle", 1);
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[8]);
        let (_, _, conc) = druid.take_damage_with_context(10, false, false);
        crate::dice::clear_test_rolls();

        let conc = conc.expect("Concentration check expected");
        assert_eq!(conc.roll_result.modifier, 3);
        assert_eq!(conc.roll_result.total, 11);
        assert_eq!(conc.is_success, Some(true));
        assert!(druid.active_concentration.is_some());
    }
}
