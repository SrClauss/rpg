use crate::dice::{Dice, DiceMode};
use crate::rules::character::entity::Entity;
use crate::rules::conditions::Condition;
use serde::{Deserialize, Serialize};

/// Estado de Salvaguarda de Morte para Entidades com 0 Pontos de Vida (SRD 5.1 p. 98)
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct DeathSaveState {
    pub successes: u8,
    pub failures: u8,
    pub is_stable: bool,
    pub is_dead: bool,
}

impl DeathSaveState {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn reset(&mut self) {
        self.successes = 0;
        self.failures = 0;
        self.is_stable = false;
        self.is_dead = false;
    }

    pub fn clear_saves(&mut self) {
        self.successes = 0;
        self.failures = 0;
        self.is_stable = false;
    }

    /// Rola uma salvaguarda de morte (1d20 puro)
    /// 10+: Sucesso (3 sucessos = Estabilizado)
    /// <10: Falha (3 falhas = Morte)
    /// 1 Natural: 2 Falhas
    /// 20 Natural: Recupera 1 HP e acorda!
    pub fn roll_death_save(&mut self, entity: &mut Entity) -> (u8, String) {
        if self.is_dead || self.is_stable || entity.current_hp > 0 {
            return (
                0,
                "Entidade não precisa rolar salvaguarda de morte.".to_string(),
            );
        }

        let dice = Dice::new(20, 1, 0, DiceMode::Normal);
        let roll = dice.roll();
        let val = roll.total;

        if val == 20 {
            entity.current_hp = 1;
            entity.remove_condition(&Condition::Unconscious);
            self.successes = 0;
            self.failures = 0;
            self.is_stable = true;
            return (
                val as u8,
                "20 Natural! Entidade recuperou 1 HP e voltou à consciência!".to_string(),
            );
        }

        if val == 1 {
            self.failures += 2;
        } else if val >= 10 {
            self.successes += 1;
        } else {
            self.failures += 1;
        }

        if self.failures >= 3 {
            self.is_dead = true;
            (
                val as u8,
                "3 Falhas acumuladas. A entidade faleceu.".to_string(),
            )
        } else if self.successes >= 3 {
            self.is_stable = true;
            (
                val as u8,
                "3 Sucessos acumulados. A entidade está estabilizada.".to_string(),
            )
        } else {
            (
                val as u8,
                format!(
                    "Salvaguarda de morte: {}. Sucessos: {}, Falhas: {}",
                    val, self.successes, self.failures
                ),
            )
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct DamageApplicationResult {
    pub message: String,
    pub temp_absorbed: i32,
    pub hp_damage: i32,
    pub beast_damage: i32,
    pub wild_shape_reverted: bool,
    pub instant_death: bool,
    pub concentration_checked: bool,
    pub concentration_broken: bool,
    pub concentration_dc: Option<i32>,
}

/// Processa dano recebido com contexto completo: `temp_hp`, `WildShapeForm` (overflow),
/// morte instantânea / falhas de morte (com +2 em crítico corpo a corpo), e teste único de Concentração.
pub fn apply_damage_with_context(
    entity: &mut Entity,
    damage: i32,
    death_state: &mut DeathSaveState,
    is_melee_critical_hit: bool,
    is_con_save_proficient: bool,
    has_war_caster: bool,
) -> DamageApplicationResult {
    if damage <= 0 {
        return DamageApplicationResult {
            message: "Nenhum dano aplicado.".to_string(),
            ..Default::default()
        };
    }

    let previous_hp = entity.current_hp;
    let had_concentration = entity.active_concentration.is_some();

    let (temp_absorbed, ws_res, conc_res) =
        entity.take_damage_with_context(damage, is_con_save_proficient, has_war_caster);

    let hp_damage = ws_res.overflow_damage;
    let concentration_checked = conc_res.is_some();
    let concentration_dc = conc_res.as_ref().and_then(|c| c.dc);
    let concentration_broken = had_concentration && entity.active_concentration.is_none();

    let mut res = DamageApplicationResult {
        message: String::new(),
        temp_absorbed,
        hp_damage,
        beast_damage: ws_res.beast_damage,
        wild_shape_reverted: ws_res.reverted,
        instant_death: false,
        concentration_checked,
        concentration_broken,
        concentration_dc,
    };

    if hp_damage == 0 {
        res.message = if ws_res.beast_damage > 0 {
            format!(
                "Forma Selvagem absorveu {} de dano (temp absorvido: {}, dano ao HP base: 0).",
                ws_res.beast_damage, temp_absorbed
            )
        } else {
            format!(
                "Dano de {} absorvido pelos Pontos de Vida Temporários (Temp HP restante: {}).",
                temp_absorbed, entity.temp_hp
            )
        };
        return res;
    }

    if entity.current_hp == 0 {
        let excess_damage = hp_damage - previous_hp;
        if excess_damage >= entity.get_max_hp() {
            death_state.is_dead = true;
            entity.current_hp = 0;
            res.instant_death = true;
            res.message = format!(
                "Morte Instantânea! Dano excedente ({}) >= HP Máximo ({}).",
                excess_damage,
                entity.get_max_hp()
            );
            return res;
        } else if previous_hp > 0 {
            entity.add_condition(Condition::Unconscious);
            res.message = "Entidade caiu para 0 HP e ficou inconsciente.".to_string();
            return res;
        } else {
            let failures_to_add = if is_melee_critical_hit { 2 } else { 1 };
            death_state.failures = death_state.failures.saturating_add(failures_to_add);
            death_state.is_stable = false;
            if death_state.failures >= 3 {
                death_state.is_dead = true;
                res.message =
                    "Dano sofrido com 0 HP. 3ª falha em Death Save: Entidade faleceu.".to_string();
                return res;
            }
            res.message = format!(
                "Dano sofrido com 0 HP! Falha em Death Save (Total: {}).",
                death_state.failures
            );
            return res;
        }
    }

    res.message = format!(
        "Dano de {} aplicado. HP restante: {}/{}",
        hp_damage,
        entity.current_hp,
        entity.get_max_hp()
    );
    res
}

/// Processa dano recebido verificando morte instantânea (SRD 5.1 p. 98).
/// Se o dano excedente após reduzir a 0 PV for maior ou igual ao PV Máximo, resulta em Morte Instantânea.
pub fn apply_damage_with_instant_death_check(
    entity: &mut Entity,
    damage: i32,
    death_state: &mut DeathSaveState,
) -> String {
    apply_damage_with_context(entity, damage, death_state, false, false, false).message
}

/// Estabiliza criatura em 0 PV via *Estabilizar (Spare the Dying)* ou teste de *Medicina (SAB)* CD 10 (SRD 5.1 p. 98).
pub fn stabilize_creature(
    healer: &Entity,
    dying: &Entity,
    death_state: &mut DeathSaveState,
    is_medicine_proficient: bool,
    is_spare_the_dying: bool,
) -> (bool, String) {
    if dying.current_hp > 0 || death_state.is_dead {
        return (false, "Criatura não está morrendo a 0 PV.".to_string());
    }
    if death_state.is_stable {
        return (true, "Criatura já está estabilizada.".to_string());
    }
    if is_spare_the_dying {
        death_state.is_stable = true;
        return (
            true,
            "Estabilizar (Spare the Dying) estabilizou a criatura em 0 PV.".to_string(),
        );
    }
    let check = crate::rules::checks::roll_skill_check(
        healer,
        crate::rules::character::skills::Skill::Medicine,
        is_medicine_proficient,
        DiceMode::Normal,
        Some(10),
    );
    if check.is_success.unwrap_or(false) {
        death_state.is_stable = true;
        (
            true,
            format!(
                "Teste de Medicina ({}) >= CD 10: criatura estabilizada!",
                check.roll_result.total
            ),
        )
    } else {
        (
            false,
            format!(
                "Teste de Medicina ({}) < CD 10: falhou ao estabilizar.",
                check.roll_result.total
            ),
        )
    }
}

/// Nocautear uma Criatura (Knocking a Creature Out - SRD 5.1 p. 98).
/// Quando um atacante reduz uma criatura a 0 PV com um ataque corpo a corpo, pode optar por nocauteá-la (estável e inconsciente).
pub fn knock_out_creature(entity: &mut Entity, death_state: &mut DeathSaveState) {
    entity.current_hp = 0;
    entity.add_condition(Condition::Unconscious);
    death_state.is_stable = true;
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rules::character::attributes::AbilityScores;
    use crate::rules::character::background::create_acolyte;
    use crate::rules::character::class::{ClassVariant, Fighter};
    use crate::rules::character::race::{Human, RaceVariant};

    #[test]
    fn test_instant_death() {
        let attrs = AbilityScores::new(10, 10, 10, 10, 10, 10);
        let mut hero = Entity::new(
            "Fighter",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        hero.base_max_hp = 12;
        hero.current_hp = 5;

        let mut ds = DeathSaveState::new();

        // Recebe 17 de dano -> Excedente = 17 - 5 = 12 (igual ao max_hp)
        let msg = apply_damage_with_instant_death_check(&mut hero, 17, &mut ds);
        assert!(ds.is_dead);
        assert!(msg.contains("Morte Instantânea"));
    }

    #[test]
    fn test_knock_out() {
        let attrs = AbilityScores::new(10, 10, 10, 10, 10, 10);
        let mut hero = Entity::new(
            "Enemy",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        let mut ds = DeathSaveState::new();

        knock_out_creature(&mut hero, &mut ds);
        assert_eq!(hero.current_hp, 0);
        assert!(ds.is_stable);
        assert!(!ds.is_dead);
    }

    #[test]
    fn test_f6_apply_damage_with_context_concentration_and_crit_failures() {
        use crate::rules::character::class::Wizard;

        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[5, 16]); // War Caster adv picks 16 + 2(CON) = 18 vs DC 12

        let mut wiz = Entity::new(
            "Gale",
            AbilityScores::new(8, 12, 14, 16, 10, 10), // CON 15 -> +2
            ClassVariant::Wizard(Wizard),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        wiz.base_max_hp = 40;
        wiz.current_hp = 40;
        wiz.start_concentration("Fly", 3);

        let mut ds = DeathSaveState::new();
        let res = apply_damage_with_context(&mut wiz, 24, &mut ds, false, false, true);
        crate::dice::clear_test_rolls();

        assert_eq!(res.hp_damage, 24);
        assert!(res.concentration_checked);
        assert_eq!(res.concentration_dc, Some(12));
        assert!(!res.concentration_broken);
        assert!(wiz.active_concentration.is_some());

        // Dropping to 0 HP breaks concentration immediately and sets Unconscious
        let down = apply_damage_with_context(&mut wiz, 16, &mut ds, false, false, false);
        assert_eq!(wiz.current_hp, 0);
        assert!(down.concentration_broken);
        assert!(wiz.active_concentration.is_none());
        assert!(wiz.has_condition(&Condition::Unconscious));

        // Melee crit at 0 HP breaks stabilization and adds 2 failures
        ds.is_stable = true;
        let crit = apply_damage_with_context(&mut wiz, 5, &mut ds, true, false, false);
        assert!(!crit.instant_death);
        assert!(!ds.is_stable);
        assert_eq!(ds.failures, 2);

        // Nat 20 death save wakes up at 1 HP and clears successes/failures
        crate::dice::push_test_rolls(&[20]);
        let (val, _) = ds.roll_death_save(&mut wiz);
        crate::dice::clear_test_rolls();
        assert_eq!(val, 20);
        assert_eq!(wiz.current_hp, 1);
        assert_eq!(ds.failures, 0);
        assert_eq!(ds.successes, 0);
    }
}
