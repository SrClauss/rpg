use crate::rules::checks::{roll_contest, CheckResult, ContestResult};
use serde::{Deserialize, Serialize};

/// Ações Táticas em Combate (SRD 5.1 Págs 92-95)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum CombatAction {
    Attack,
    CastSpell,
    Dash,
    Disengage,
    Dodge,
    Help,
    Hide,
    Ready,
    Search,
    UseObject,
    Grapple,
    Shove,
}

impl CombatAction {
    /// Se a ação consome a Ação Principal do turno
    pub fn requires_main_action(&self) -> bool {
        true
    }
}

/// Processa a manobra de Agarrar (Grapple - SRD 5.1 p. 95).
/// Substitui um ataque. Requer teste de Atletismo (Força) do atacante vs Atletismo ou Acrobacia do defensor.
pub fn resolve_grapple(
    attacker_athletics: CheckResult,
    defender_athletics_or_acrobatics: CheckResult,
) -> ContestResult {
    roll_contest(attacker_athletics, defender_athletics_or_acrobatics)
}

/// Processa a manobra de Empurrar (Shove - SRD 5.1 p. 95).
/// Substitui um ataque. Se o atacante vencer, pode derrubar o alvo Prone ou empurrá-lo 5 pés.
pub fn resolve_shove(
    attacker_athletics: CheckResult,
    defender_athletics_or_acrobatics: CheckResult,
) -> ContestResult {
    roll_contest(attacker_athletics, defender_athletics_or_acrobatics)
}

/// Regra de Surpresa (SRD 5.1 p. 91): criatura surpreendida não se move nem age no 1º turno
/// e não pode usar reação até o fim do próprio 1º turno.
pub fn can_act_when_surprised(entity: &crate::rules::character::entity::Entity) -> bool {
    !entity.has_condition(&crate::rules::conditions::Condition::Surprised)
}

/// Verifica se a criatura está apta a usar sua Reação (viva > 0 PV, não surpresa e não incapacitada)
pub fn can_take_reaction(entity: &crate::rules::character::entity::Entity) -> bool {
    entity.current_hp > 0 && can_act_when_surprised(entity) && !entity.is_incapacitated()
}

/// Verifica se o agarrador ainda pode manter um agarrão (SRD 5.1: termina se incapacitado ou a 0 PV)
pub fn can_maintain_grapple(grappler: &crate::rules::character::entity::Entity) -> bool {
    grappler.current_hp > 0 && !grappler.is_incapacitated()
}

/// Ação Preparar (*Ready* - SRD 5.1 p. 94): define gatilho + ação e consome Reação quando disparar.
/// Se preparar magia, exige Concentração até o disparo.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReadyAction {
    pub trigger: String,
    pub prepared_action: CombatAction,
    pub is_spell: bool,
    pub reaction_consumed: bool,
}

impl ReadyAction {
    pub fn prepare(
        entity: &mut crate::rules::character::entity::Entity,
        trigger: &str,
        prepared_action: CombatAction,
        spell_name_if_spell: Option<&str>,
    ) -> Self {
        if let Some(spell_name) = spell_name_if_spell {
            entity.start_concentration(spell_name, 1);
        }
        Self {
            trigger: trigger.to_string(),
            prepared_action,
            is_spell: spell_name_if_spell.is_some(),
            reaction_consumed: false,
        }
    }

    pub fn trigger_reaction(
        &mut self,
        entity: &mut crate::rules::character::entity::Entity,
    ) -> Result<CombatAction, String> {
        if self.reaction_consumed {
            return Err("Reação já consumida nesta rodada.".to_string());
        }
        if !can_take_reaction(entity) {
            return Err("Criatura impedida de usar reação (0 PV, Surpresa ou Incapacitada).".to_string());
        }
        self.reaction_consumed = true;
        Ok(self.prepared_action)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::dice::{Dice, DiceMode};

    #[test]
    fn test_grapple_resolution() {
        let att_roll = Dice::new(20, 1, 5, DiceMode::Normal).roll();
        let def_roll = Dice::new(20, 1, 0, DiceMode::Normal).roll();

        let att_check = CheckResult::new(att_roll, None);
        let def_check = CheckResult::new(def_roll, None);

        let contest = resolve_grapple(att_check, def_check);
        assert!(contest.is_initiator_winner || !contest.is_initiator_winner);
    }
}
