use serde::{Deserialize, Serialize};

/// Níveis de Cobertura em Combate (Cover - SRD 5.1 p. 96)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum Cover {
    None,
    Half,
    ThreeQuarters,
    Total,
}

impl Cover {
    /// Bônus para Classe de Armadura (AC) concedido pela Cobertura
    pub fn ac_bonus(&self) -> i32 {
        match self {
            Cover::None => 0,
            Cover::Half => 2,
            Cover::ThreeQuarters => 5,
            Cover::Total => 0, // Cobertura total previne ser alvo direto
        }
    }

    /// Bônus em Salvaguardas de Destreza (Dexterity Saving Throws)
    pub fn dex_save_bonus(&self) -> i32 {
        match self {
            Cover::None => 0,
            Cover::Half => 2,
            Cover::ThreeQuarters => 5,
            Cover::Total => 0,
        }
    }

    /// Se a cobertura total impede que o alvo seja escolhido para ataque direto ou magia de alvo
    pub fn blocks_direct_target(&self) -> bool {
        matches!(self, Cover::Total)
    }

    /// Converte uma tag textual de cobertura em `Cover`
    pub fn from_tag(tag: Option<&str>) -> Self {
        match tag.map(|s| s.trim().to_ascii_lowercase()).as_deref() {
            Some("half") | Some("partial") | Some("meia") | Some("parcial") => Cover::Half,
            Some("three_quarters") | Some("3/4") | Some("tres_quartos") => Cover::ThreeQuarters,
            Some("full") | Some("total") => Cover::Total,
            _ => Cover::None,
        }
    }

    /// SRD 5.1: múltiplas fontes de cobertura não acumulam; aplica-se o maior grau.
    pub fn max_cover(self, other: Self) -> Self {
        let rank = |c: Cover| match c {
            Cover::None => 0,
            Cover::Half => 1,
            Cover::ThreeQuarters => 2,
            Cover::Total => 3,
        };
        if rank(other) > rank(self) {
            other
        } else {
            self
        }
    }
}

/// Obstáculo retangular 2D em pés para avaliação contínua de Cobertura e Linha de Visão
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct CoverObstacle {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub blocks_sight: bool,
    pub cover: Cover,
}

/// Interseção exata segmento-vs-AABB (Liang-Barsky / slab clipping) retornando `(t_enter, t_exit)` em `[0.0, 1.0]`.
/// Usa desempate semi-aberto `[x, x+w) × [y, y+h)` para raios alinhados a bordas do grid.
pub fn segment_intersects_box(
    a: (f64, f64),
    b: (f64, f64),
    obs: &CoverObstacle,
) -> Option<(f64, f64)> {
    if obs.width <= 0.0 || obs.height <= 0.0 {
        return None;
    }

    let dx = b.0 - a.0;
    let dy = b.1 - a.1;
    let min_x = obs.x;
    let max_x = obs.x + obs.width;
    let min_y = obs.y;
    let max_y = obs.y + obs.height;
    let eps = 1e-9;

    // Desempate semi-aberto para raios exatamente ao longo da borda direita/inferior
    if dx.abs() < eps && (a.0 - max_x).abs() < eps {
        return None;
    }
    if dy.abs() < eps && (a.1 - max_y).abs() < eps {
        return None;
    }
    // Se o segmento inteiro está apenas tocando a borda externa (sem penetrar o interior)
    if dx.abs() < eps && (a.0 - min_x).abs() < eps {
        return None;
    }
    if dy.abs() < eps && (a.1 - min_y).abs() < eps {
        return None;
    }

    let mut t_enter = 0.0_f64;
    let mut t_exit = 1.0_f64;

    if dx.abs() < eps {
        if a.0 < min_x || a.0 >= max_x {
            return None;
        }
    } else {
        let inv_dx = 1.0 / dx;
        let mut t1 = (min_x - a.0) * inv_dx;
        let mut t2 = (max_x - a.0) * inv_dx;
        if t1 > t2 {
            std::mem::swap(&mut t1, &mut t2);
        }
        t_enter = t_enter.max(t1);
        t_exit = t_exit.min(t2);
        if t_enter > t_exit {
            return None;
        }
    }

    if dy.abs() < eps {
        if a.1 < min_y || a.1 >= max_y {
            return None;
        }
    } else {
        let inv_dy = 1.0 / dy;
        let mut t1 = (min_y - a.1) * inv_dy;
        let mut t2 = (max_y - a.1) * inv_dy;
        if t1 > t2 {
            std::mem::swap(&mut t1, &mut t2);
        }
        t_enter = t_enter.max(t1);
        t_exit = t_exit.min(t2);
        if t_enter > t_exit {
            return None;
        }
    }

    if t_exit <= t_enter + 1e-9 && !(t_enter == 0.0 && t_exit == 0.0) {
        return None;
    }

    Some((t_enter, t_exit))
}

/// Avalia o maior grau de cobertura entre `attacker_pos` e `target_pos` sobre uma lista de obstáculos.
pub fn evaluate_cover_from_obstacles(
    attacker_pos: (f64, f64),
    target_pos: (f64, f64),
    obstacles: &[CoverObstacle],
) -> Cover {
    let dx = target_pos.0 - attacker_pos.0;
    let dy = target_pos.1 - attacker_pos.1;
    let ray_len = (dx * dx + dy * dy).sqrt();
    if ray_len < 1e-9 {
        return Cover::None;
    }

    let mut best = Cover::None;
    for obs in obstacles {
        if obs.cover == Cover::None {
            continue;
        }
        if let Some((t_enter, t_exit)) = segment_intersects_box(attacker_pos, target_pos, obs) {
            let chord_ft = (t_exit - t_enter) * ray_len;
            if chord_ft > 1e-4 {
                best = best.max_cover(obs.cover);
            }
        }
    }
    best
}

/// Verifica se há linha de visão desobstruída entre `observer_pos` e `target_pos`.
pub fn has_line_of_sight_obstacles(
    observer_pos: (f64, f64),
    target_pos: (f64, f64),
    obstacles: &[CoverObstacle],
) -> bool {
    let dx = target_pos.0 - observer_pos.0;
    let dy = target_pos.1 - observer_pos.1;
    let ray_len = (dx * dx + dy * dy).sqrt();
    if ray_len < 1e-9 {
        return true;
    }

    for obs in obstacles {
        if !obs.blocks_sight && obs.cover != Cover::Total {
            continue;
        }
        if let Some((t_enter, t_exit)) = segment_intersects_box(observer_pos, target_pos, obs) {
            let chord_ft = (t_exit - t_enter) * ray_len;
            if chord_ft > 1e-4 {
                return false;
            }
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cover_bonuses() {
        assert_eq!(Cover::Half.ac_bonus(), 2);
        assert_eq!(Cover::ThreeQuarters.ac_bonus(), 5);
        assert_eq!(Cover::Half.dex_save_bonus(), 2);
        assert!(Cover::Total.blocks_direct_target());
    }

    #[test]
    fn test_cover_obstacles_and_los_geometry() {
        let half_wall = CoverObstacle {
            x: 15.0,
            y: 15.0,
            width: 5.0,
            height: 5.0,
            blocks_sight: false,
            cover: Cover::Half,
        };
        let three_quarters_pillar = CoverObstacle {
            x: 25.0,
            y: 15.0,
            width: 5.0,
            height: 5.0,
            blocks_sight: false,
            cover: Cover::ThreeQuarters,
        };
        let solid_wall = CoverObstacle {
            x: 15.0,
            y: 25.0,
            width: 5.0,
            height: 10.0,
            blocks_sight: true,
            cover: Cover::Total,
        };

        // Raio passando por meia cobertura + 3/4 -> retorna o maior (ThreeQuarters), não soma
        let cov = evaluate_cover_from_obstacles(
            (10.0, 17.5),
            (35.0, 17.5),
            &[half_wall, three_quarters_pillar],
        );
        assert_eq!(cov, Cover::ThreeQuarters);
        assert!(has_line_of_sight_obstacles(
            (10.0, 17.5),
            (35.0, 17.5),
            &[half_wall, three_quarters_pillar],
        ));

        // Raio paralelo na borda y=20.0 (fora de [15, 20)) não deve dar falso positivo
        let edge_cov = evaluate_cover_from_obstacles((10.0, 20.0), (35.0, 20.0), &[half_wall]);
        assert_eq!(edge_cov, Cover::None);

        // Parede sólida bloqueia LoS e dá Cover::Total
        assert_eq!(
            evaluate_cover_from_obstacles((10.0, 30.0), (30.0, 30.0), &[solid_wall]),
            Cover::Total
        );
        assert!(!has_line_of_sight_obstacles(
            (10.0, 30.0),
            (30.0, 30.0),
            &[solid_wall]
        ));
    }

    #[test]
    fn test_cover_and_los_distance_independent_and_symmetric() {
        let half_wall = CoverObstacle {
            x: 15.0,
            y: 15.0,
            width: 5.0,
            height: 5.0,
            blocks_sight: false,
            cover: Cover::Half,
        };
        let solid_wall = CoverObstacle {
            x: 15.0,
            y: 25.0,
            width: 5.0,
            height: 10.0,
            blocks_sight: true,
            cover: Cover::Total,
        };

        // Atirar através da parede a partir da face de entrada (15.0, 17.5) deve conceder Cover::Half
        // independentemente da distância do alvo (10 ft, 25 ft, 100 ft) e de forma simétrica
        for target in [(25.0, 17.5), (40.0, 17.5), (115.0, 17.5)] {
            assert_eq!(
                evaluate_cover_from_obstacles((15.0, 17.5), target, &[half_wall]),
                Cover::Half
            );
            assert_eq!(
                evaluate_cover_from_obstacles(target, (15.0, 17.5), &[half_wall]),
                Cover::Half
            );
        }

        // Atirar para fora a partir da face de saída (20.0, 17.5) não intercepta o obstáculo
        assert_eq!(
            evaluate_cover_from_obstacles((20.0, 17.5), (30.0, 17.5), &[half_wall]),
            Cover::None
        );
        assert_eq!(
            evaluate_cover_from_obstacles((20.0, 17.5), (50.0, 17.5), &[half_wall]),
            Cover::None
        );

        // LoS a partir da face de saída (20.0, 30.0) olhando para fora é livre; da face de entrada (15.0, 30.0) atravessando é bloqueada
        assert!(has_line_of_sight_obstacles(
            (20.0, 30.0),
            (50.0, 30.0),
            &[solid_wall]
        ));
        assert!(!has_line_of_sight_obstacles(
            (15.0, 30.0),
            (40.0, 30.0),
            &[solid_wall]
        ));
    }
}
