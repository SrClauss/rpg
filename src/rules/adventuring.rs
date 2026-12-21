use super::character::entity::Entity;
use serde::{Deserialize, Serialize};

/// Tipos de Movimentação no D&D 5e
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum MovementType {
    Walk,
    Fly,
    Swim,
    Climb,
}

/// Velocidade de Movimentação em Pés (feet)
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MovementSpeed {
    pub speed_type: MovementType,
    pub feet: u32,
}

impl MovementSpeed {
    pub fn new(speed_type: MovementType, feet: u32) -> Self {
        Self { speed_type, feet }
    }

    pub fn walk(feet: u32) -> Self {
        Self::new(MovementType::Walk, feet)
    }
}

/// Trait que define a capacidade de descanso para recuperação de atributos e saúde
pub trait Restable {
    /// Realiza um Descanso Curto (Short Rest, 1 hora):
    /// Recupera HP gastando Dados de Vida + Modificador de Constituição.
    fn short_rest(&mut self, hit_dice_spent: u8) -> Result<i32, String>;

    /// Realiza um Descanso Longo (Long Rest, 8 horas):
    /// Recupera todos os Pontos de Vida (PV) perdidos e renova slots de magia.
    fn long_rest(&mut self);
}

impl Restable for Entity {
    fn short_rest(&mut self, hit_dice_spent: u8) -> Result<i32, String> {
        let mut total_healed = 0;
        if hit_dice_spent > 0 {
            if self.hit_dice_remaining == 0 {
                return Err(
                    "Sem Dados de Vida restantes. Faça um Descanso Longo para recuperar."
                        .to_string(),
                );
            }
            let dice_to_spend = std::cmp::min(hit_dice_spent, self.hit_dice_remaining);
            self.hit_dice_remaining -= dice_to_spend;

            let con_mod = self.attributes.constitution.modifier() as i32;
            let hit_dice_val = self
                .classes
                .first()
                .map_or(6, |c| c.as_trait().get_hit_dice() as i32);
            let hp_per_die = std::cmp::max(1, (hit_dice_val / 2 + 1) + con_mod);
            let raw_heal = hp_per_die * (dice_to_spend as i32);
            total_healed = self.heal(raw_heal);
        }

        self.recharge_short_rest_resources();
        Ok(total_healed)
    }

    fn long_rest(&mut self) {
        if self.death_saves.is_dead {
            return;
        }
        self.wild_shape = None;
        self.current_hp = self.get_max_hp();
        if self.current_hp > 0 {
            self.remove_condition(&crate::rules::conditions::Condition::Unconscious);
            self.death_saves.clear_saves();
        }
        self.is_raging = false;
        if let Some(slots) = &mut self.spell_slots {
            slots.recover_all();
        }
        if let Some(pm) = &mut self.pact_magic {
            pm.recover_all();
        }
        self.recharge_class_resources();

        let total_hd = self.total_level();
        let regain = std::cmp::max(1, total_hd / 2);
        self.hit_dice_remaining =
            std::cmp::min(total_hd, self.hit_dice_remaining.saturating_add(regain));
    }
}

/// Ritmo de Viagem (Travel Pace - SRD 5.1 p. 84-85)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum TravelPace {
    Fast,
    Normal,
    Slow,
}

impl TravelPace {
    pub fn distance_per_minute_feet(&self) -> u32 {
        match self {
            TravelPace::Fast => 400,
            TravelPace::Normal => 300,
            TravelPace::Slow => 200,
        }
    }

    pub fn distance_per_hour_miles(&self) -> f32 {
        match self {
            TravelPace::Fast => 4.0,
            TravelPace::Normal => 3.0,
            TravelPace::Slow => 2.0,
        }
    }

    pub fn distance_per_day_miles(&self) -> u32 {
        match self {
            TravelPace::Fast => 30,
            TravelPace::Normal => 24,
            TravelPace::Slow => 18,
        }
    }

    /// Efeito no teste de Percepção Passiva visual (Fast = -5 de penalidade)
    pub fn passive_perception_penalty(&self) -> i32 {
        match self {
            TravelPace::Fast => -5,
            TravelPace::Normal | TravelPace::Slow => 0,
        }
    }

    /// Se permite usar Furtividade durante a viagem (apenas Slow)
    pub fn allows_stealth(&self) -> bool {
        matches!(self, TravelPace::Slow)
    }
}

/// Níveis de Iluminação (SRD 5.1 p. 86)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum LightLevel {
    BrightLight,
    DimLight,
    Darkness,
}

/// Calcula a distância de Salto em Distância (Long Jump - SRD 5.1 p. 85).
/// Com corrida prévia de 10ft = pés iguais ao valor de Força.
/// Sem corrida = metade.
pub fn calculate_long_jump_feet(strength_score: u8, running_start: bool) -> u32 {
    let base = strength_score as u32;
    if running_start {
        base
    } else {
        base / 2
    }
}

/// Calcula a distância de Salto em Altura (High Jump - SRD 5.1 p. 85).
/// Com corrida prévia = 3 + mod FOR em pés (mínimo 0ft).
/// Sem corrida = metade.
pub fn calculate_high_jump_feet(strength_modifier: i8, running_start: bool) -> u32 {
    let base = std::cmp::max(0, 3 + strength_modifier as i32) as u32;
    if running_start {
        base
    } else {
        base / 2
    }
}

/// Calcula o tempo máximo de retenção de respiração em minutos (SRD 5.1 p. 86).
/// 1 + mod CON minutos (mínimo 30 segundos / 0.5 minutos).
pub fn max_breath_duration_minutes(constitution_modifier: i8) -> f32 {
    let minutes = 1 + constitution_modifier as i32;
    if minutes < 1 {
        0.5
    } else {
        minutes as f32
    }
}

/// Calcula quantos turnos uma criatura sem ar pode sobreviver antes de cair para 0 PV (SRD 5.1 p. 86).
/// Rodadas iguais a mod CON (mínimo 1 turno).
pub fn suffocation_rounds_remaining(constitution_modifier: i8) -> u32 {
    std::cmp::max(1, constitution_modifier as i32) as u32
}

/// Calcula o dano de queda (SRD 5.1):
/// 1d6 de dano concussivo por cada 10 pés de queda (máximo 20d6, ou seja 200 pés).
pub fn calculate_fall_damage(feet_fallen: u32) -> (i32, bool) {
    if feet_fallen < 10 {
        return (0, false);
    }
    let dice_count = std::cmp::min(20, feet_fallen / 10);
    // Dano fixo médio de 3.5 por d6 (3.5 * dice_count) ou rolado
    let damage = (dice_count * 7) / 2;
    // Qualquer queda de 10 pés ou mais aplica a condição Prone ao tocar o chão
    (damage as i32, true)
}

/// Descanso Longo com verificação de interrupção (SRD 5.1 p. 87):
/// 1 hora ou mais de combate/caminhada/atividade pesada cancela os benefícios.
pub fn long_rest_with_interruption(
    entity: &mut Entity,
    heavy_activity_hours: f32,
) -> Result<(), String> {
    if heavy_activity_hours >= 1.0 {
        return Err(format!(
            "Descanso longo interrompido ({:.1}h >= 1.0h de atividade pesada): nenhum benefício concedido.",
            heavy_activity_hours
        ));
    }
    entity.long_rest();
    Ok(())
}

/// Poção de Cura comum (Potion of Healing - SRD 5.1 p. 151): recupera 2d4 + 2 PV limitados ao max_hp.
pub fn drink_healing_potion(entity: &mut Entity) -> i32 {
    let heal_roll = crate::dice::Dice::new(4, 2, 2, crate::dice::DiceMode::Normal).roll();
    entity.heal(heal_roll.total.max(0))
}

/// Armadilha de Ambiente (detectar, desarmar, disparar salvaguarda de DES).
#[derive(Debug, Clone)]
pub struct EnvironmentTrap {
    pub name: String,
    pub detect_dc: i32,
    pub disarm_dc: i32,
    pub save_dc: i32,
    pub damage_dice: String,
    pub detected: bool,
    pub disarmed: bool,
}

impl EnvironmentTrap {
    pub fn try_detect(&mut self, scout: &Entity, is_perception_proficient: bool) -> bool {
        let res = crate::rules::checks::roll_skill_check(
            scout,
            crate::rules::character::skills::Skill::Perception,
            is_perception_proficient,
            crate::dice::DiceMode::Normal,
            Some(self.detect_dc),
        );
        if res.is_success.unwrap_or(false) {
            self.detected = true;
            true
        } else {
            false
        }
    }

    pub fn try_disarm(&mut self, rogue: &Entity, is_thieves_tools_proficient: bool) -> bool {
        let res = crate::rules::checks::roll_skill_check(
            rogue,
            crate::rules::character::skills::Skill::SleightOfHand,
            is_thieves_tools_proficient,
            crate::dice::DiceMode::Normal,
            Some(self.disarm_dc),
        );
        if res.is_success.unwrap_or(false) {
            self.disarmed = true;
            true
        } else {
            false
        }
    }

    pub fn trigger_dex_save(
        &self,
        victim: &mut Entity,
        is_dex_save_proficient: bool,
    ) -> (bool, i32) {
        if self.disarmed {
            return (true, 0);
        }
        let save = crate::rules::checks::roll_saving_throw(
            victim,
            crate::rules::character::attributes::Ability::Dexterity,
            is_dex_save_proficient,
            crate::dice::DiceMode::Normal,
            Some(self.save_dc),
        );
        let passed = save.is_success.unwrap_or(false);
        let dice = self
            .damage_dice
            .parse::<crate::dice::Dice>()
            .unwrap_or_else(|_| crate::dice::Dice::new(6, 2, 0, crate::dice::DiceMode::Normal));
        let raw = dice.roll().total.max(0);
        let dmg = if passed { raw / 2 } else { raw };
        victim.take_damage(dmg);
        (passed, dmg)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rules::character::attributes::AbilityScores;
    use crate::rules::character::background::create_acolyte;
    use crate::rules::character::class::{ClassVariant, Fighter};
    use crate::rules::character::race::{Human, RaceVariant};

    #[test]
    fn test_long_rest_restores_hp() {
        let attrs = AbilityScores::new(14, 14, 14, 10, 10, 10);
        let mut hero = Entity::new(
            "Fighter",
            attrs,
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );

        // Reduz o HP do personagem
        hero.current_hp = 2;
        assert!(hero.current_hp < hero.get_max_hp());

        // Aplica o descanso longo
        hero.long_rest();

        // HP deve ter sido totalmente restaurado
        assert_eq!(hero.current_hp, hero.get_max_hp());
    }

    #[test]
    fn test_movement_speed_creation() {
        let speed = MovementSpeed::walk(30);
        assert_eq!(speed.speed_type, MovementType::Walk);
        assert_eq!(speed.feet, 30);
    }

    #[test]
    fn test_f4_f7_hit_dice_rest_economy_and_potion_prevent_healing() {
        use crate::rules::character::active_effects::{ActiveEffect, AppliedEffect, DurationType};
        use crate::rules::conditions::Condition;

        let mut hero = Entity::new(
            "Fighter4",
            AbilityScores::new(14, 12, 14, 10, 10, 10),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        for _ in 0..3 {
            hero.level_up(ClassVariant::Fighter(Fighter), 6).unwrap();
        }
        assert_eq!(hero.hit_dice_remaining, 4);
        hero.use_class_resource("second_wind").unwrap();
        hero.use_class_resource("action_surge").unwrap();

        // Short rest 0 Hit Dice recovers short-rest resources
        assert_eq!(hero.short_rest(0).unwrap(), 0);
        assert_eq!(hero.class_resources.get("second_wind").unwrap().0, 1);
        assert_eq!(hero.class_resources.get("action_surge").unwrap().0, 1);

        // Spend all 4 Hit Dice; spending a 5th errors
        hero.current_hp = 5;
        assert!(hero.short_rest(4).unwrap() > 0);
        assert_eq!(hero.hit_dice_remaining, 0);
        assert!(hero.short_rest(1).is_err());

        // Long rest recovers half total level Hit Dice (4/2 = 2)
        hero.long_rest();
        assert_eq!(hero.hit_dice_remaining, 2);

        // Potion blocked by PreventHealing, clears Unconscious when healed > 0
        hero.current_hp = 0;
        hero.add_condition(Condition::Unconscious);
        hero.add_effect(AppliedEffect {
            effect: ActiveEffect::PreventHealing,
            duration: DurationType::UntilEndOfNextTurn,
            source_name: "Chill Touch".to_string(),
        });
        assert_eq!(drink_healing_potion(&mut hero), 0);
        assert_eq!(hero.current_hp, 0);

        hero.applied_effects.clear();
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(&[3, 4]);
        let healed = drink_healing_potion(&mut hero);
        crate::dice::clear_test_rolls();
        assert_eq!(healed, 9);
        assert_eq!(hero.current_hp, 9);
        assert!(!hero.has_condition(&Condition::Unconscious));
    }

    #[test]
    fn test_long_rest_dead_guard_and_wild_shape_revert() {
        use crate::rules::character::class::Druid;
        use crate::rules::character::entity::WildShapeForm;

        let mut dead_hero = Entity::new(
            "Fallen",
            AbilityScores::new(14, 12, 14, 10, 10, 10),
            ClassVariant::Fighter(Fighter),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        dead_hero.use_class_resource("second_wind").unwrap();
        dead_hero.death_saves.is_dead = true;
        dead_hero.current_hp = 0;

        dead_hero.long_rest();
        assert_eq!(dead_hero.current_hp, 0);
        assert!(dead_hero.death_saves.is_dead);
        assert_eq!(dead_hero.class_resources.get("second_wind").unwrap().0, 0);

        long_rest_with_interruption(&mut dead_hero, 0.0).unwrap();
        assert_eq!(dead_hero.current_hp, 0);
        assert!(dead_hero.death_saves.is_dead);
        assert_eq!(dead_hero.class_resources.get("second_wind").unwrap().0, 0);

        let mut druid = Entity::new(
            "Keyleth",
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
        assert!(druid.is_wild_shaped());

        druid.long_rest();
        assert!(!druid.is_wild_shaped());
        assert_eq!(druid.current_hp, druid.get_max_hp());
    }
}
