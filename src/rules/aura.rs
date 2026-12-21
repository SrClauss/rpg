use crate::dice::roll_die;
use crate::narrative::living_scene::TurnParticipant;
use serde::{Deserialize, Serialize};

/// Aura contínua passiva que pode disparar automaticamente fora de combate
/// (ex: Maldição de Shagrilá — teste triplo de SAB/CAR/INT com marcação única).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PassiveAura {
    pub id: String,
    pub name: String,
    /// Raio de detecção em pés (9m ≈ 30ft).
    pub radius_ft: f32,
    /// Raio íntimo/compulsivo em pés (3m ≈ 10ft).
    pub compulsive_radius_ft: f32,
    /// Classe de Dificuldade das salvaguardas.
    pub save_dc: i32,
    /// Atributos testados (ex: ["wis", "cha", "int"]).
    pub save_abilities: Vec<String>,
    /// Quantidade mínima de falhas para disparar o efeito (ex: 2 de 3).
    pub failures_needed: usize,
    /// Condição aplicada ao alvo após rolar os dados.
    pub mark_condition: String,
    /// Se verdadeiro, assim que os dados forem rolados o alvo fica marcado e nunca mais é afetado.
    pub one_time_only: bool,
    /// Se verdadeiro, dispara também em cenas/turnos fora de combate.
    pub active_out_of_combat: bool,
}

impl PassiveAura {
    /// Construtor pronto para a Maldição de Shagrilá (9m, 3m compulsivo, 2/3 falhas em SAB/CAR/INT).
    pub fn shagrilas_curse(save_dc: i32) -> Self {
        Self {
            id: "shagrila_curse".to_string(),
            name: "Maldição de Shagrilá".to_string(),
            radius_ft: 30.0,
            compulsive_radius_ft: 10.0,
            save_dc,
            save_abilities: vec!["wis".to_string(), "cha".to_string(), "int".to_string()],
            failures_needed: 2,
            mark_condition: "Marcado por Shagrilá".to_string(),
            one_time_only: true,
            active_out_of_combat: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuraRollDetail {
    pub ability: String,
    pub d20: i32,
    pub modifier: i32,
    pub total: i32,
    pub passed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuraTriggerOutcome {
    pub target_id: String,
    pub target_name: String,
    pub distance_ft: f32,
    pub is_compulsive_range: bool,
    pub rolls: Vec<AuraRollDetail>,
    pub failures: usize,
    pub triggered: bool,
    pub newly_marked: bool,
    pub summary_log: String,
}

fn ability_label_pt(code: &str) -> &'static str {
    match code {
        "str" => "FOR",
        "dex" => "DES",
        "con" => "CON",
        "int" => "INT",
        "wis" => "SAB",
        "cha" => "CAR",
        _ => "ATR",
    }
}

/// Avalia uma `PassiveAura` centrada em `bearer` contra os `targets` presentes na cena.
/// Sempre que os dados forem rolados para um NPC e `one_time_only` for verdadeiro,
/// a condição `mark_condition` é aplicada imediatamente (sucesso ou falha),
/// garantindo que ele nunca mais seja afetado uma segunda vez.
pub fn evaluate_passive_aura(
    aura: &PassiveAura,
    bearer: &TurnParticipant,
    targets: &mut [TurnParticipant],
    is_combat: bool,
) -> Vec<AuraTriggerOutcome> {
    if !is_combat && !aura.active_out_of_combat {
        return Vec::new();
    }

    let mut outcomes = Vec::new();

    for target in targets.iter_mut() {
        if target.id == bearer.id || target.is_player || target.is_dead {
            continue;
        }
        if aura.one_time_only && target.has_condition(&aura.mark_condition) {
            continue;
        }

        let (bx, by) = bearer.position.unwrap_or((0.0, 0.0));
        let (tx, ty) = target.position.unwrap_or((0.0, 0.0));
        let dx = tx - bx;
        let dy = ty - by;
        let distance_ft = ((dx * dx + dy * dy).sqrt()) as f32;
        if distance_ft > aura.radius_ft {
            continue;
        }

        let mut rolls = Vec::with_capacity(aura.save_abilities.len());
        let mut failures = 0usize;
        for ability in &aura.save_abilities {
            let d20 = roll_die(20) as i32;
            let modifier = 0; // NPC genérico em cena usa modificador base 0 quando não há ficha completa
            let total = d20 + modifier;
            let passed = total >= aura.save_dc;
            if !passed {
                failures += 1;
            }
            rolls.push(AuraRollDetail {
                ability: ability.clone(),
                d20,
                modifier,
                total,
                passed,
            });
        }

        // Marca o NPC assim que os dados forem rolados (independente de sucesso ou falha)
        let mut newly_marked = false;
        if aura.one_time_only {
            target.add_condition(&aura.mark_condition);
            newly_marked = true;
        }

        let triggered = failures >= aura.failures_needed;
        let is_compulsive_range = distance_ft <= aura.compulsive_radius_ft;
        let roll_summary = rolls
            .iter()
            .map(|r| {
                format!(
                    "{}:{}({})",
                    ability_label_pt(&r.ability),
                    r.total,
                    if r.passed { "OK" } else { "FALHA" }
                )
            })
            .collect::<Vec<_>>()
            .join(", ");

        let summary_log = if triggered {
            let comp_tag = if is_compulsive_range {
                " [COMPULSIVO <= 3m: risco de pânico, ira ou hostilidade]"
            } else {
                ""
            };
            format!(
                "🔮 [{}] {} ({:.0}ft) falhou em {}/{} testes vs CD {} [{}] => SEGREDO REVELADO!{} ({})",
                aura.name,
                target.name,
                distance_ft,
                failures,
                rolls.len(),
                aura.save_dc,
                roll_summary,
                comp_tag,
                aura.mark_condition
            )
        } else {
            format!(
                "🔮 [{}] {} ({:.0}ft) resistiu ({}/{} falhas vs CD {}) [{}] ({})",
                aura.name,
                target.name,
                distance_ft,
                failures,
                rolls.len(),
                aura.save_dc,
                roll_summary,
                aura.mark_condition
            )
        };

        outcomes.push(AuraTriggerOutcome {
            target_id: target.id.clone(),
            target_name: target.name.clone(),
            distance_ft,
            is_compulsive_range,
            rolls,
            failures,
            triggered,
            newly_marked,
            summary_log,
        });
    }

    outcomes
}

/// Raio da Aura de Proteção do Paladino (SRD 5.1 p. 85): 10 ft nos níveis 6–17, 30 ft no nível 18+.
pub fn paladin_aura_radius_ft(paladin_level: u8) -> f64 {
    if paladin_level >= 18 {
        30.0
    } else if paladin_level >= 6 {
        10.0
    } else {
        0.0
    }
}

/// Bônus de Aura de Proteção do Paladino (mínimo +1 se consciente e nível >= 6).
pub fn paladin_aura_of_protection_bonus(
    paladin_level: u8,
    cha_modifier: i32,
    paladin_is_conscious: bool,
) -> i32 {
    if paladin_level < 6 || !paladin_is_conscious {
        0
    } else {
        cha_modifier.max(1)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuraProtectionSource {
    pub paladin_id: String,
    pub paladin_level: u8,
    pub cha_modifier: i32,
    pub position: (f64, f64),
    pub is_conscious: bool,
    pub is_hostile: bool,
}

/// Avalia o maior bônus de Aura de Proteção aplicável à posição alvo (SRD 5.1: auras não acumulam).
pub fn evaluate_aura_of_protection_bonus(
    target_pos: (f64, f64),
    target_is_hostile: bool,
    sources: &[AuraProtectionSource],
) -> i32 {
    let mut best = 0;
    for src in sources {
        if src.is_hostile != target_is_hostile || !src.is_conscious {
            continue;
        }
        let radius = paladin_aura_radius_ft(src.paladin_level);
        if radius <= 0.0 {
            continue;
        }
        let dx = target_pos.0 - src.position.0;
        let dy = target_pos.1 - src.position.1;
        let dist = (dx * dx + dy * dy).sqrt();
        if dist <= radius + 1e-6 {
            let bonus =
                paladin_aura_of_protection_bonus(src.paladin_level, src.cha_modifier, src.is_conscious);
            if bonus > best {
                best = bonus;
            }
        }
    }
    best
}

/// Calcula o bônus da Aura de Proteção própria de uma `Entity` Paladino.
pub fn paladin_aura_bonus_for_entity(paladin: &crate::rules::character::entity::Entity) -> i32 {
    let pal_lvl = paladin.class_level("Paladin");
    let cha_mod = paladin
        .attributes
        .get_modifier(crate::rules::character::attributes::Ability::Charisma) as i32;
    let is_conscious = paladin.current_hp > 0
        && !paladin.has_condition(&crate::rules::conditions::Condition::Unconscious);
    paladin_aura_of_protection_bonus(pal_lvl, cha_mod, is_conscious)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::dice::push_test_rolls;
    use crate::narrative::living_scene::ActionsBudget;
    use crate::rules::character::attributes::AbilityScores;
    use crate::rules::character::background::create_acolyte;
    use crate::rules::character::class::{ClassVariant, Paladin};
    use crate::rules::character::entity::Entity;
    use crate::rules::character::race::{Human, RaceVariant};

    fn make_participant(id: &str, name: &str, is_player: bool, x_ft: f64, y_ft: f64) -> TurnParticipant {
        TurnParticipant {
            id: id.to_string(),
            name: name.to_string(),
            is_player,
            is_hostile: !is_player,
            initiative: 10,
            initiative_roll: 10,
            initiative_modifier: 0,
            current_hp: 10,
            max_hp: 10,
            armor_class: 10,
            is_dead: false,
            actions_budget: ActionsBudget::with_speed(30),
            position: Some((x_ft, y_ft)),
            token_role: None,
            token_image: None,
            sprite_coords: None,
            active_conditions: Vec::new(),
        }
    }

    #[test]
    fn test_shagrila_aura_triple_roll_and_one_time_mark() {
        let aura = PassiveAura::shagrilas_curse(12);
        let bearer = make_participant("hero_1", "SrClaus", true, 0.0, 0.0);
        let mut npcs = vec![
            make_participant("npc_close", "Mestre Gualdim", false, 5.0, 0.0), // <= 10ft compulsivo
            make_participant("npc_far", "Aldonza", false, 45.0, 0.0),         // > 30ft fora do raio
        ];

        // Força 3 rolagens: SAB=5 (falha), CAR=8 (falha), INT=15 (sucesso) -> 2/3 falhas
        push_test_rolls(&[5, 8, 15]);
        let outcomes = evaluate_passive_aura(&aura, &bearer, &mut npcs, false);

        assert_eq!(outcomes.len(), 1);
        let out = &outcomes[0];
        assert_eq!(out.target_name, "Mestre Gualdim");
        assert!(out.triggered);
        assert!(out.is_compulsive_range);
        assert!(out.newly_marked);
        assert_eq!(out.failures, 2);
        assert!(npcs[0].has_condition("Marcado por Shagrilá"));
        assert!(!npcs[1].has_condition("Marcado por Shagrilá"));

        // Segunda chamada: não deve rolar novamente para o NPC já marcado
        let second_outcomes = evaluate_passive_aura(&aura, &bearer, &mut npcs, false);
        assert!(second_outcomes.is_empty());
    }

    #[test]
    fn test_paladin_aura_of_protection() {
        assert_eq!(paladin_aura_radius_ft(5), 0.0);
        assert_eq!(paladin_aura_radius_ft(6), 10.0);
        assert_eq!(paladin_aura_radius_ft(17), 10.0);
        assert_eq!(paladin_aura_radius_ft(18), 30.0);

        assert_eq!(paladin_aura_of_protection_bonus(5, 4, true), 0);
        assert_eq!(paladin_aura_of_protection_bonus(6, 0, true), 1); // mínimo +1
        assert_eq!(paladin_aura_of_protection_bonus(6, 4, false), 0); // inconsciente => 0

        let sources = vec![
            AuraProtectionSource {
                paladin_id: "p1".to_string(),
                paladin_level: 6,
                cha_modifier: 3,
                position: (10.0, 10.0),
                is_conscious: true,
                is_hostile: false,
            },
            AuraProtectionSource {
                paladin_id: "p2".to_string(),
                paladin_level: 18,
                cha_modifier: 5,
                position: (35.0, 10.0),
                is_conscious: true,
                is_hostile: false,
            },
        ];

        // A 15ft de p1 (fora de 10ft), dentro dos 30ft de p2 (+5); não acumula com p1!
        assert_eq!(evaluate_aura_of_protection_bonus((10.0, 25.0), false, &sources), 5);
        // Alvo hostil não recebe bônus de paladino aliado
        assert_eq!(evaluate_aura_of_protection_bonus((10.0, 10.0), true, &sources), 0);

        let mut pal = Entity::new(
            "Uther",
            AbilityScores::new(16, 10, 14, 10, 10, 17), // Human +1 -> CHA 18 (+4)
            ClassVariant::Paladin(Paladin),
            RaceVariant::Human(Human),
            create_acolyte(),
        );
        pal.level = 6;
        assert_eq!(paladin_aura_bonus_for_entity(&pal), 4);
        pal.current_hp = 0;
        assert_eq!(paladin_aura_bonus_for_entity(&pal), 0);
    }
}
