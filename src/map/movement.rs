use crate::dice::Dice;
use crate::map::grid::{BattleGrid, GridPosition, Posture, TerrainType};
use crate::rules::conditions::Condition;
use serde::{Deserialize, Serialize};

/// Relatório de Resultado do Movimento enviado para o Frontend e para a IA DM
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MovementResult {
    pub token_id: String,
    pub original_position: GridPosition,
    pub final_position: GridPosition,
    pub distance_traveled_ft: f32,
    pub remaining_speed_ft: f32,
    pub is_halted: bool,
    pub halt_reason: Option<String>,
    pub applied_conditions: Vec<Condition>,
    pub events_log: Vec<String>,
}

/// Executa a movimentação passo a passo de um token ao longo de um trajeto no Grid Quadrado.
pub fn move_token(
    grid: &mut BattleGrid,
    token_id: &str,
    path: Vec<GridPosition>,
    dexterity_modifier: i32,
) -> Result<MovementResult, String> {
    let token_idx = grid
        .tokens
        .iter()
        .position(|t| t.id == token_id)
        .ok_or_else(|| format!("Token com id '{}' não foi encontrado no grid.", token_id))?;

    let mover_type = grid.tokens[token_idx].token_type;
    let original_position = grid.tokens[token_idx].position;
    let mut current_position = original_position;
    let mut remaining_speed = grid.tokens[token_idx].speed_ft;
    let mut distance_traveled = 0.0f32;
    let mut is_halted = false;
    let mut halt_reason = None;
    let mut applied_conditions = Vec::new();
    let mut events_log = Vec::new();

    let has_non_noop_step = path.iter().any(|pos| *pos != current_position);
    if has_non_noop_step {
        let mover = &grid.tokens[token_idx];
        let immobilized_reason = if mover.hp <= 0 {
            Some("Movimento bloqueado: criatura está com 0 PV.".to_string())
        } else if mover
            .active_conditions
            .iter()
            .any(|c| *c == Condition::Surprised)
        {
            Some("Movimento bloqueado: criatura está Surpresa.".to_string())
        } else if mover
            .active_conditions
            .iter()
            .any(|c| c.is_immobilizing() || c.is_incapacitating())
        {
            Some("Movimento bloqueado por condição imobilizante ou incapacitante (deslocamento 0 ft).".to_string())
        } else {
            None
        };

        if let Some(reason) = immobilized_reason {
            events_log.push(reason.clone());
            return Ok(MovementResult {
                token_id: token_id.to_string(),
                original_position,
                final_position: current_position,
                distance_traveled_ft: 0.0,
                remaining_speed_ft: 0.0,
                is_halted: true,
                halt_reason: Some(reason),
                applied_conditions,
                events_log,
            });
        }
    }

    let path_len = path.len();

    for (step_idx, next_pos) in path.into_iter().enumerate() {
        if current_position == next_pos {
            continue;
        }

        // 0. Condição Amedrontado (Frightened): não pode se aproximar voluntariamente da fonte do medo na LoS
        if grid.tokens[token_idx]
            .active_conditions
            .contains(&Condition::Frightened)
        {
            if let Some(ref fear_name) = grid.tokens[token_idx].frightened_of {
                if let Some(source_token) = grid
                    .tokens
                    .iter()
                    .find(|t| t.hp > 0 && t.name.eq_ignore_ascii_case(fear_name))
                {
                    let source_pos = source_token.position;
                    let source_posture = source_token.posture;
                    if crate::map::visibility::has_line_of_sight(
                        grid,
                        current_position,
                        source_pos,
                        source_posture,
                    ) && next_pos.horizontal_distance_ft(&source_pos)
                        < current_position.horizontal_distance_ft(&source_pos) - 1e-4
                    {
                        is_halted = true;
                        halt_reason = Some(
                            "Amedrontado: não pode se aproximar da fonte do medo.".to_string(),
                        );
                        events_log.push(halt_reason.clone().unwrap());
                        break;
                    }
                }
            }
        }

        // 1. Limites do mapa
        if !grid.is_within_bounds(&next_pos) {
            is_halted = true;
            halt_reason = Some(format!(
                "Movimento bloqueado: quadro {:?} está fora dos limites do mapa.",
                next_pos
            ));
            events_log.push(halt_reason.clone().unwrap());
            break;
        }

        // 2. Adjacência (permite movimento horizontal de 1 quadro ou escalada/queda vertical no mesmo quadro)
        let horiz_dist = current_position.horizontal_distance(&next_pos);
        if horiz_dist > 1 {
            return Err(format!(
                "Passo inválido de {:?} para {:?}: os quadros devem ser adjacentes.",
                current_position, next_pos
            ));
        }

        // 3. Colisão com outros Tokens vivos
        let mut occupied_by_ally = false;
        if let Some(occupant) = grid.get_token_at(&next_pos) {
            if occupant.id != token_id {
                if occupant.token_type != mover_type {
                    is_halted = true;
                    halt_reason = Some(format!(
                        "Movimento bloqueado por inimigo ({}) em {:?}.",
                        occupant.name, next_pos
                    ));
                    events_log.push(halt_reason.clone().unwrap());
                    break;
                } else {
                    // Regra D&D 5e: pode atravessar espaço de aliado (custa terreno difícil),
                    // mas não pode encerrar o movimento no mesmo quadro.
                    if step_idx == path_len - 1 {
                        is_halted = true;
                        halt_reason = Some(format!(
                            "Não é possível encerrar o movimento no espaço ocupado pelo aliado ({}) em {:?}.",
                            occupant.name, next_pos
                        ));
                        events_log.push(halt_reason.clone().unwrap());
                        break;
                    }
                    occupied_by_ally = true;
                }
            }
        }

        // 4. Terreno e Obstáculos
        let (terrain, desc) = grid
            .get_terrain_at(&next_pos)
            .unwrap_or((TerrainType::Normal, "Chão Limpo".to_string()));

        if matches!(terrain, TerrainType::Obstacle) {
            is_halted = true;
            halt_reason = Some(format!(
                "Movimento bloqueado por obstáculo ({}) em {:?}.",
                desc, next_pos
            ));
            events_log.push(halt_reason.clone().unwrap());
            break;
        }

        // 5. Cálculo de Custo (5e padrão + subida vertical + terreno difícil/aliado)
        let base_cost = current_position.step_cost_ft(&next_pos);
        let is_difficult = matches!(terrain, TerrainType::Difficult) || occupied_by_ally;
        let step_cost = if is_difficult {
            base_cost * 2.0
        } else {
            base_cost
        };

        if remaining_speed < step_cost {
            is_halted = true;
            halt_reason = Some("Deslocamento insuficiente para continuar.".to_string());
            events_log.push(format!(
                "Deslocamento esgotado antes de entrar no quadro {:?} (precisava de {:.0}ft, restavam {:.0}ft).",
                next_pos, step_cost, remaining_speed
            ));
            break;
        }

        // 6. Aplica o movimento
        let drop_distance_ft = current_position.z - next_pos.z;
        remaining_speed -= step_cost;
        distance_traveled += step_cost;
        current_position = next_pos;

        // 7. Dano de queda (>= 10 pés)
        if drop_distance_ft >= 10 {
            let fall_dice_count = std::cmp::min(20, drop_distance_ft / 10);
            let fall_dice_str = format!("{}d6", fall_dice_count);
            let mut fall_damage = 0;
            if let Ok(dice) = fall_dice_str.parse::<Dice>() {
                fall_damage = dice.roll().total;
            }

            grid.tokens[token_idx].hp = (grid.tokens[token_idx].hp - fall_damage).max(0);
            grid.tokens[token_idx].posture = Posture::Prone;
            applied_conditions.push(Condition::Prone);
            is_halted = true;
            halt_reason = Some(format!(
                "Caiu de uma altura de {} pés e sofreu {} de dano contundente.",
                drop_distance_ft, fall_damage
            ));
            events_log.push(format!(
                "Queda! Token caiu {} pés em {:?}, sofreu {} de dano e ficou Prone.",
                drop_distance_ft, next_pos, fall_damage
            ));
            break;
        }

        // 8. Perigos no terreno (Hazards)
        if let TerrainType::Hazard {
            save_dc,
            ref damage_dice,
            ref condition,
        } = terrain
        {
            events_log.push(format!(
                "Entrou em terreno de risco ({}) no quadro {:?}. Teste de Salvaguarda CD {}.",
                desc, next_pos, save_dc
            ));

            let d20 = Dice::d20().roll();
            let total_save = d20.total + dexterity_modifier;

            if total_save < save_dc as i32 {
                is_halted = true;
                events_log.push(format!(
                    "Falhou na Salvaguarda de Destreza ({} + {} = {} vs CD {}).",
                    d20.total, dexterity_modifier, total_save, save_dc
                ));

                if let Some(ref cond) = condition {
                    applied_conditions.push(cond.clone());
                    if *cond == Condition::Prone {
                        grid.tokens[token_idx].posture = Posture::Prone;
                        halt_reason = Some(format!(
                            "Escorregou e caiu (Prone) no quadro {:?}.",
                            next_pos
                        ));
                    }
                }

                if damage_dice != "0" && !damage_dice.is_empty() {
                    if let Ok(dice) = damage_dice.parse::<Dice>() {
                        let rolled_damage = dice.roll().total;
                        grid.tokens[token_idx].hp =
                            (grid.tokens[token_idx].hp - rolled_damage).max(0);
                        events_log.push(format!(
                            "Recebeu {} de dano de perigo no terreno.",
                            rolled_damage
                        ));
                    }
                }

                break;
            } else {
                events_log.push(format!(
                    "Passou na Salvaguarda de Destreza ({} + {} = {} vs CD {}). Continua o movimento.",
                    d20.total, dexterity_modifier, total_save, save_dc
                ));
            }
        }
    }

    grid.tokens[token_idx].position = current_position;

    Ok(MovementResult {
        token_id: token_id.to_string(),
        original_position,
        final_position: current_position,
        distance_traveled_ft: distance_traveled,
        remaining_speed_ft: remaining_speed,
        is_halted,
        halt_reason,
        applied_conditions,
        events_log,
    })
}

/// Validação contínua de movimentação por condições e vida para a cena em tempo real (`api/scene.rs`).
pub fn validate_continuous_movement_conditions(
    active_conditions: &[String],
    current_hp: i32,
    is_dead: bool,
    current_pos: (f64, f64),
    next_pos: (f64, f64),
    frightened_source: Option<(&str, (f64, f64), bool)>,
) -> Result<(), String> {
    if is_dead || current_hp <= 0 {
        return Err("Criatura caída (0 PV ou morta) não pode se mover.".to_string());
    }

    for raw in active_conditions {
        let cond = Condition::from_tag(raw);
        if cond == Condition::Surprised || cond.is_immobilizing() || cond.is_incapacitating() {
            return Err(format!(
                "Movimento bloqueado pela condição '{}'.",
                raw.trim()
            ));
        }
    }

    let has_frightened = active_conditions
        .iter()
        .any(|raw| Condition::from_tag(raw) == Condition::Frightened);
    if has_frightened {
        if let Some((_source_name, source_pos, source_in_sight)) = frightened_source {
            if source_in_sight {
                let cur_dist = ((current_pos.0 - source_pos.0).powi(2)
                    + (current_pos.1 - source_pos.1).powi(2))
                .sqrt();
                let next_dist = ((next_pos.0 - source_pos.0).powi(2)
                    + (next_pos.1 - source_pos.1).powi(2))
                .sqrt();
                if next_dist < cur_dist - 1e-4 {
                    return Err(
                        "Amedrontado: não pode se aproximar voluntariamente da fonte do medo na linha de visão."
                            .to_string(),
                    );
                }
            }
        }
    }

    Ok(())
}

/// Levantar da condição *Caído (Prone)* custa metade do deslocamento máximo do turno (SRD 5.1 p. 91).
pub fn stand_up_from_prone(
    remaining_speed_ft: &mut u32,
    total_speed_ft: u32,
) -> Result<u32, String> {
    let cost = total_speed_ft / 2;
    if *remaining_speed_ft < cost {
        return Err(format!(
            "Deslocamento insuficiente para levantar de Caído (precisa {} ft, resta {} ft).",
            cost, *remaining_speed_ft
        ));
    }
    *remaining_speed_ft -= cost;
    Ok(cost)
}

/// Custo de rastejar (*Crawling* - SRD 5.1 p. 91): cada 5 ft custa +5 ft extra (+10 ft em terreno difícil).
pub fn crawl_cost_ft(distance_ft: u32, is_difficult_terrain: bool) -> u32 {
    if is_difficult_terrain {
        distance_ft * 3
    } else {
        distance_ft * 2
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::map::grid::{Obstacle, Token, TokenType};

    fn hero_at(x: i32, y: i32, z: i32) -> Token {
        Token {
            id: "hero".to_string(),
            name: "Guerreiro".to_string(),
            token_type: TokenType::Hero,
            position: GridPosition::with_z(x, y, z),
            hp: 30,
            max_hp: 30,
            speed_ft: 30.0,
            statblock_id: None,
            posture: Posture::Standing,
            color_hex: "#00FF00".to_string(),
            active_conditions: Vec::new(),
            frightened_of: None,
        }
    }

    #[test]
    fn test_diagonal_5e_movement() {
        let mut grid = BattleGrid::new(10, 10, "Arena".to_string());
        grid.tokens.push(hero_at(0, 0, 0));

        let path = vec![GridPosition::new(1, 1), GridPosition::new(2, 2)];
        let result = move_token(&mut grid, "hero", path, 0).unwrap();

        assert_eq!(result.final_position, GridPosition::new(2, 2));
        assert!((result.distance_traveled_ft - 10.0).abs() < 0.01);
        assert!((result.remaining_speed_ft - 20.0).abs() < 0.01);
    }

    #[test]
    fn test_enemy_blocks_movement() {
        let mut grid = BattleGrid::new(10, 10, "Arena".to_string());
        grid.tokens.push(hero_at(0, 0, 0));
        grid.tokens.push(Token {
            id: "goblin".to_string(),
            name: "Goblin".to_string(),
            token_type: TokenType::Enemy,
            position: GridPosition::new(1, 0),
            hp: 7,
            max_hp: 7,
            speed_ft: 30.0,
            statblock_id: None,
            posture: Posture::Standing,
            color_hex: "#FF0000".to_string(),
            active_conditions: Vec::new(),
            frightened_of: None,
        });

        let path = vec![GridPosition::new(1, 0), GridPosition::new(2, 0)];
        let result = move_token(&mut grid, "hero", path, 0).unwrap();

        assert!(result.is_halted);
        assert_eq!(result.final_position, GridPosition::new(0, 0));
    }

    #[test]
    fn test_vertical_climb_consumes_speed() {
        let mut grid = BattleGrid::new(10, 10, "Torre".to_string());
        grid.tokens.push(hero_at(0, 0, 0));

        // Tentar subir 40 pés de uma vez com speed 30ft deve bloquear
        let path = vec![GridPosition::with_z(1, 0, 40)];
        let result = move_token(&mut grid, "hero", path, 0).unwrap();

        assert!(result.is_halted);
        assert_eq!(result.final_position, GridPosition::with_z(0, 0, 0));
    }

    #[test]
    fn test_out_of_bounds_halts_movement() {
        let mut grid = BattleGrid::new(5, 5, "Sala".to_string());
        grid.tokens.push(hero_at(4, 0, 0));

        let path = vec![GridPosition::new(5, 0)];
        let result = move_token(&mut grid, "hero", path, 0).unwrap();

        assert!(result.is_halted);
        assert_eq!(result.final_position, GridPosition::new(4, 0));
    }

    #[test]
    fn test_immobilizing_and_frightened_movement_conditions() {
        for cond in [Condition::Grappled, Condition::Restrained, Condition::Petrified] {
            let mut grid = BattleGrid::new(10, 10, "Arena".to_string());
            let mut hero = hero_at(2, 2, 0);
            hero.active_conditions.push(cond);
            grid.tokens.push(hero);

            let res = move_token(&mut grid, "hero", vec![GridPosition::new(3, 2)], 0).unwrap();
            assert!(res.is_halted);
            assert_eq!(res.final_position, GridPosition::new(2, 2));
            assert_eq!(res.remaining_speed_ft, 0.0);
        }

        // Frightened bloqueia aproximação quando fonte do medo está na LoS, mas permite afastar-se
        let mut grid = BattleGrid::new(10, 10, "Arena".to_string());
        let mut hero = hero_at(2, 2, 0);
        hero.active_conditions.push(Condition::Frightened);
        hero.frightened_of = Some("Dragão".to_string());
        grid.tokens.push(hero);
        grid.tokens.push(Token {
            id: "dragon".to_string(),
            name: "Dragão".to_string(),
            token_type: TokenType::Enemy,
            position: GridPosition::new(5, 2),
            hp: 100,
            max_hp: 100,
            speed_ft: 40.0,
            statblock_id: None,
            posture: Posture::Standing,
            color_hex: "#FF0000".to_string(),
            active_conditions: Vec::new(),
            frightened_of: None,
        });

        let approach = move_token(&mut grid, "hero", vec![GridPosition::new(3, 2)], 0).unwrap();
        assert!(approach.is_halted);
        assert_eq!(approach.final_position, GridPosition::new(2, 2));

        let flee = move_token(&mut grid, "hero", vec![GridPosition::new(1, 2)], 0).unwrap();
        assert!(!flee.is_halted);
        assert_eq!(flee.final_position, GridPosition::new(1, 2));

        // Se parede bloquear LoS até a fonte do medo, pode se aproximar
        grid.obstacles.push(Obstacle {
            position: GridPosition::new(4, 2),
            terrain_type: TerrainType::Obstacle,
            description: "Pilar de Pedra".to_string(),
        });
        let blocked_los = move_token(&mut grid, "hero", vec![GridPosition::new(2, 2)], 0).unwrap();
        assert!(!blocked_los.is_halted);
        assert_eq!(blocked_los.final_position, GridPosition::new(2, 2));

        // Helper contínuo
        assert!(validate_continuous_movement_conditions(
            &["Petrified".to_string()],
            20,
            false,
            (10.0, 10.0),
            (15.0, 10.0),
            None,
        )
        .is_err());
        assert!(validate_continuous_movement_conditions(
            &["Frightened".to_string()],
            20,
            false,
            (10.0, 10.0),
            (15.0, 10.0),
            Some(("Dragão", (30.0, 10.0), true)),
        )
        .is_err());
        assert!(validate_continuous_movement_conditions(
            &["Frightened".to_string()],
            20,
            false,
            (10.0, 10.0),
            (5.0, 10.0),
            Some(("Dragão", (30.0, 10.0), true)),
        )
        .is_ok());
    }
}