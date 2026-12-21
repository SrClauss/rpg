use crate::map::grid::{BattleGrid, GridPosition, Posture, TerrainType};
use crate::narrative::living_scene::{MapBuildingFeature, ObstacleType, SceneObstacle};
pub use crate::rules::combat::cover::{
    evaluate_cover_from_obstacles, has_line_of_sight_obstacles, Cover, CoverObstacle,
};

/// Converte obstáculos e construções da `LivingScene` em `CoverObstacle` 2D em pés.
pub fn scene_to_cover_obstacles(
    scene_obstacles: &[SceneObstacle],
    buildings: &[MapBuildingFeature],
) -> Vec<CoverObstacle> {
    let mut out = Vec::with_capacity(scene_obstacles.len() + buildings.len());

    for obs in scene_obstacles {
        let span_ft = ((obs.radius_ft as f64 / 5.0).round().max(1.0)) * 5.0;
        let cover = if obs.cover.is_some() {
            Cover::from_tag(obs.cover.as_deref())
        } else if obs.blocks_sight && obs.blocks_movement {
            Cover::Total
        } else {
            match obs.obstacle_type {
                ObstacleType::Cover => Cover::Half,
                ObstacleType::Chokepoint => Cover::ThreeQuarters,
                ObstacleType::DifficultTerrain | ObstacleType::Hazard => Cover::None,
            }
        };
        out.push(CoverObstacle {
            x: obs.x as f64,
            y: obs.y as f64,
            width: span_ft,
            height: span_ft,
            blocks_sight: obs.blocks_sight,
            cover,
        });
    }

    for b in buildings {
        if !b.show_interior && (b.blocks_sight || b.blocks_movement) {
            out.push(CoverObstacle {
                x: b.x,
                y: b.y,
                width: b.width,
                height: b.height,
                blocks_sight: b.blocks_sight,
                cover: if b.blocks_sight {
                    Cover::Total
                } else {
                    Cover::ThreeQuarters
                },
            });
        }
    }

    out
}

/// Realiza a interpolação linear 3D entre duas coordenadas no Grid Quadrado
pub fn grid_line(start: GridPosition, end: GridPosition) -> Vec<GridPosition> {
    let distance = start.distance(&end);
    if distance == 0 {
        return vec![start];
    }

    let mut line = Vec::with_capacity((distance + 1) as usize);

    let s_x = start.x as f32;
    let s_y = start.y as f32;
    let s_z = start.z as f32;

    let e_x = end.x as f32;
    let e_y = end.y as f32;
    let e_z = end.z as f32;

    for i in 0..=distance {
        let t = i as f32 / distance as f32;
        let x = (s_x + (e_x - s_x) * t).round() as i32;
        let y = (s_y + (e_y - s_y) * t).round() as i32;
        // Arredonda elevação para múltiplos de 5 pés (altura padrão de células do grid)
        let z = (((s_z + (e_z - s_z) * t) / 5.0).round() as i32) * 5;

        line.push(GridPosition::with_z(x, y, z));
    }

    line
}

pub use grid_line as hex_line;

/// Verifica se há Linha de Visão (LoS) 3D desobstruída entre o observador e um alvo.
pub fn has_line_of_sight(
    grid: &BattleGrid,
    observer_pos: GridPosition,
    target_pos: GridPosition,
    target_posture: Posture,
) -> bool {
    let line = grid_line(observer_pos, target_pos);

    for square in line.iter().skip(1) {
        if *square == target_pos {
            if let Some((TerrainType::Obstacle, _)) = grid.get_terrain_at(square) {
                return false;
            }
            break;
        }

        if let Some((terrain, _)) = grid.get_terrain_at(square) {
            match terrain {
                TerrainType::Obstacle => return false,
                TerrainType::CoverHalf | TerrainType::CoverThreeQuarters
                    if target_posture == Posture::Prone =>
                {
                    return false;
                }
                _ => {}
            }
        }
    }

    true
}

/// Calcula todos os quadros visíveis no plano z do observador dentro do alcance.
pub fn calculate_fov(
    grid: &BattleGrid,
    observer_pos: GridPosition,
    _observer_posture: Posture,
    range: i32,
) -> Vec<GridPosition> {
    let mut visible_squares = Vec::new();

    for x in (observer_pos.x - range)..=(observer_pos.x + range) {
        for y in (observer_pos.y - range)..=(observer_pos.y + range) {
            let pos = GridPosition::with_z(x, y, observer_pos.z);
            if observer_pos.distance(&pos) <= range && grid.is_within_bounds(&pos) {
                let target_posture = grid
                    .get_token_at(&pos)
                    .map(|t| t.posture)
                    .unwrap_or(Posture::Standing);

                if has_line_of_sight(grid, observer_pos, pos, target_posture) {
                    visible_squares.push(pos);
                }
            }
        }
    }

    visible_squares
}

/// Calcula todos os quadros visíveis combinando o campo de visão base do observador
/// com fontes de luz ativas no mapa (ex: magias `Light` e `Dancing Lights`).
pub fn calculate_fov_with_lights(
    grid: &BattleGrid,
    observer_pos: GridPosition,
    observer_posture: Posture,
    base_range: i32,
    light_sources: &[(GridPosition, i32)],
) -> Vec<GridPosition> {
    let mut visible = calculate_fov(grid, observer_pos, observer_posture, base_range);

    for &(light_pos, light_range_squares) in light_sources {
        let lit_squares = calculate_fov(grid, light_pos, Posture::Standing, light_range_squares);
        for pos in lit_squares {
            if !visible.contains(&pos) {
                visible.push(pos);
            }
        }
    }

    visible
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::map::grid::Obstacle;

    #[test]
    fn test_line_of_sight_blocked_by_obstacle() {
        let mut grid = BattleGrid::new(10, 10, "Masmorra".to_string());
        grid.obstacles.push(Obstacle {
            position: GridPosition::new(1, 0),
            terrain_type: TerrainType::Obstacle,
            description: "Parede de Pedra".to_string(),
        });

        assert!(!has_line_of_sight(
            &grid,
            GridPosition::new(0, 0),
            GridPosition::new(2, 0),
            Posture::Standing
        ));
    }

    #[test]
    fn test_3d_line_of_sight_over_low_wall() {
        let mut grid = BattleGrid::new(10, 10, "Pátio".to_string());
        // Muro no chão (z = 0)
        grid.obstacles.push(Obstacle {
            position: GridPosition::with_z(1, 0, 0),
            terrain_type: TerrainType::Obstacle,
            description: "Muro Baixo".to_string(),
        });

        // Observador no topo de uma torre (z = 20) olhando para alvo no alto (z = 20) vê por cima do muro
        assert!(has_line_of_sight(
            &grid,
            GridPosition::with_z(0, 0, 20),
            GridPosition::with_z(2, 0, 20),
            Posture::Standing
        ));
    }

    #[test]
    fn test_line_of_sight_prone_cover_interaction() {
        let mut grid = BattleGrid::new(10, 10, "Sala".to_string());
        grid.obstacles.push(Obstacle {
            position: GridPosition::new(1, 0),
            terrain_type: TerrainType::CoverHalf,
            description: "Mesa de Madeira".to_string(),
        });

        let observer = GridPosition::new(0, 0);
        let target = GridPosition::new(2, 0);

        assert!(has_line_of_sight(&grid, observer, target, Posture::Standing));
        assert!(!has_line_of_sight(&grid, observer, target, Posture::Prone));
    }

    #[test]
    fn test_calculate_fov_with_lights_opens_fog() {
        let grid = BattleGrid::new(20, 20, "Caverna Escura".to_string());
        let observer = GridPosition::new(0, 0);
        let far_target = GridPosition::new(8, 0);

        let base_fov = calculate_fov(&grid, observer, Posture::Standing, 2);
        assert!(!base_fov.contains(&far_target));

        let lit_fov = calculate_fov_with_lights(
            &grid,
            observer,
            Posture::Standing,
            2,
            &[(GridPosition::new(6, 0), 2)],
        );
        assert!(lit_fov.contains(&far_target));
    }

    #[test]
    fn test_scene_to_cover_obstacles_and_buildings() {
        let obs = vec![
            SceneObstacle {
                id: "o1".to_string(),
                name: "Mureta".to_string(),
                obstacle_type: ObstacleType::Cover,
                x: 15,
                y: 15,
                radius_ft: 5,
                mechanical_effect: "+2 CA".to_string(),
                blocks_movement: false,
                blocks_sight: false,
                cover: None,
                asset_id: None,
            },
            SceneObstacle {
                id: "o2".to_string(),
                name: "Lama".to_string(),
                obstacle_type: ObstacleType::DifficultTerrain,
                x: 20,
                y: 20,
                radius_ft: 5,
                mechanical_effect: "Dobro".to_string(),
                blocks_movement: false,
                blocks_sight: false,
                cover: Some("none".to_string()),
                asset_id: None,
            },
        ];
        let buildings = vec![MapBuildingFeature {
            id: "b1".to_string(),
            name: "Taverna".to_string(),
            x: 30.0,
            y: 10.0,
            width: 15.0,
            height: 15.0,
            roof_texture: "slate".to_string(),
            floor_texture: "wood_planks".to_string(),
            ridge_axis: "horizontal".to_string(),
            door_side: None,
            blocks_movement: true,
            blocks_sight: true,
            show_interior: false,
        }];

        let converted = scene_to_cover_obstacles(&obs, &buildings);
        assert_eq!(converted.len(), 3);
        assert_eq!(
            evaluate_cover_from_obstacles((10.0, 17.5), (25.0, 17.5), &converted),
            Cover::Half
        );
        assert_eq!(
            evaluate_cover_from_obstacles((20.0, 17.5), (50.0, 17.5), &converted),
            Cover::Total
        );
        assert!(!has_line_of_sight_obstacles((20.0, 17.5), (50.0, 17.5), &converted));
    }
}