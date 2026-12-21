use crate::llm::{DeepSeekClient, GeminiClient};
use crate::narrative::living_scene::{
    MapBlueprint, MapBuildingFeature, MapPathFeature, MapPropFeature, MapZoneFeature,
};
use serde_json::Value;

/// Agente 2 — Cartógrafo Tático:
/// Recebe a descrição espacial da cena produzida pelo Agente 1 (Arquiteto Narrativo)
/// e compila uma planta baixa em camadas (`MapBlueprint`) usando exclusivamente o catálogo
/// fechado de texturas seamless disponíveis no frontend.
pub struct CartographerAgent;

const VALID_TEXTURES: &[&str] = &[
    "cobblestone_street",
    "dirt_road",
    "grass_meadow",
    "forest_floor",
    "river_water",
    "swamp_water",
    "lava_flow",
    "wooden_dock",
    "sand_desert",
    "snow_ground",
    "swamp_mud",
    "volcanic_ash",
    "marble_floor",
    "carpet_crimson",
    "roof_terracotta",
    "roof_slate",
    "roof_thatch",
    "roof_mossy",
    "wood_planks",
    "dungeon_stone",
];

fn sanitize_texture(raw: Option<&str>, fallback: &str) -> String {
    if let Some(s) = raw {
        let trimmed = s.trim();
        if VALID_TEXTURES.contains(&trimmed) {
            return trimmed.to_string();
        }
    }
    fallback.to_string()
}

fn snap5(v: f64, min: f64, max: f64) -> f64 {
    let clamped = v.clamp(min, max);
    (clamped / 5.0).round() * 5.0
}

impl CartographerAgent {
    pub async fn compile_blueprint(
        gemini: &GeminiClient,
        deepseek: Option<&DeepSeekClient>,
        title: &str,
        location: &str,
        spatial_description: &str,
        opening_narration: &str,
        grid_cols: u32,
        grid_rows: u32,
    ) -> MapBlueprint {
        let max_x = (grid_cols * 5) as f64;
        let max_y = (grid_rows * 5) as f64;

        let system_prompt = format!(
            "Você é o Agente Cartógrafo Tático de RPG D&D 5e (Agente 2). \
Sua ÚNICA missão é transformar a descrição arquitetônica e geográfica de uma cena em uma planta baixa tática top-down em camadas (JSON puro), fiel ao local descrito. \
O mapa tem largura de 0 a {max_x:.0} pés (eixo X, oeste→leste) e altura de 0 a {max_y:.0} pés (eixo Y, norte→sul). Todas as coordenadas devem ser múltiplos de 5 pés. \
CATÁLOGO FECHADO DE TEXTURAS DISPONÍVEIS (use APENAS estes IDs exatos): \
- Terrenos base: `grass_meadow`, `forest_floor`, `sand_desert`, `snow_ground`, `swamp_mud`, `volcanic_ash`, `dungeon_stone`, `marble_floor`, `wood_planks` \
- Vias e Água: `cobblestone_street`, `dirt_road`, `river_water`, `swamp_water`, `lava_flow`, `wooden_dock` (para pontes/píeres), `dungeon_stone` (para pontes/muralhas) \
- Telhados: `roof_terracotta` (telha de barro), `roof_slate` (ardósia escura), `roof_thatch` (palha), `roof_mossy` (madeira com musgo) \
- Interiores: `wood_planks`, `dungeon_stone`, `marble_floor`, `carpet_crimson` (tapete nobre) \
REGRAS DE COMPOSIÇÃO PROFISSIONAL: \
1. Crie uma cena coerente e jogável: se for rua/cidade, coloque a rua principal (`paths`) cruzando o mapa, 3 a 6 casas/edifícios (`buildings`) alinhados nas margens com becos entre eles, e detalhes (`canopy_props` como poço, carroça, barris, árvores). \
2. Se for estrada/floresta, use `forest_floor` ou `grass_meadow`, trace a estrada sinuosa (`dirt_road`) e/ou um riacho (`river_water`) com ponte (`bridge`), e distribua 5 a 10 árvores (`tree`) e arbustos (`bush`) nas bordas deixando área tática navegável no centro. \
3. Se a cena acontecer **DENTRO** de uma casa, quarto, taverna, templo ou quintal com casa, marque o edifício principal com `\"show_interior\": true` (sem telhado — mostra o piso `wood_planks`/`dungeon_stone`/`marble_floor` e paredes externas com porta aberta!), e preencha o interior com `canopy_props` usando os tipos: `bed` (cama), `table` (mesa), `chest` (baú), `fireplace` (lareira), `bookshelf` (estante), `rug` (tapete), `counter` (balcão). Use `\"blocks_movement\": false` e `\"blocks_sight\": false` nesse edifício aberto! \
4. Nunca empilhe edifícios em cima da rua principal nem bloqueie 100% da área central (deixe espaço livre em torno de x=20..45, y=20..55 para os tokens iniciarem). \
Responda APENAS com JSON puro válido neste formato:
{{
  \"base_terrain\": \"grass_meadow\",
  \"spatial_summary\": \"Resumo curto da planta baixa criada\",
  \"paths\": [
    {{
      \"id\": \"path_1\",
      \"name\": \"Rua Principal\",
      \"kind\": \"street\",
      \"texture\": \"cobblestone_street\",
      \"width_ft\": 15,
      \"points\": [[0, 40], [40, 40], [80, 35], [120, 35]],
      \"is_difficult_terrain\": false,
      \"blocks_movement\": false
    }}
  ],
  \"zones\": [
    {{
      \"id\": \"zone_1\",
      \"name\": \"Praça do Poço\",
      \"texture\": \"cobblestone_street\",
      \"x\": 45,
      \"y\": 25,
      \"width\": 25,
      \"height\": 20,
      \"shape\": \"ellipse\",
      \"is_difficult_terrain\": false
    }}
  ],
  \"buildings\": [
    {{
      \"id\": \"bldg_1\",
      \"name\": \"Casa do Ferreiro\",
      \"x\": 15,
      \"y\": 5,
      \"width\": 25,
      \"height\": 20,
      \"roof_texture\": \"roof_terracotta\",
      \"floor_texture\": \"wood_planks\",
      \"ridge_axis\": \"horizontal\",
      \"door_side\": \"south\",
      \"blocks_movement\": true,
      \"blocks_sight\": true,
      \"show_interior\": false
    }}
  ],
  \"canopy_props\": [
    {{
      \"id\": \"prop_1\",
      \"name\": \"Poço de Pedra\",
      \"kind\": \"well\",
      \"x\": 55,
      \"y\": 35,
      \"radius_ft\": 5
    }}
  ]
}}"
        );

        let user_prompt = format!(
            "TÍTULO DA CENA: {title}\nLOCAL: {location}\nDESCRIÇÃO ESPACIAL (AGENTE 1):\n{spatial_description}\n\nNARRAÇÃO DE ABERTURA:\n{opening_narration}\n\nCompile agora a planta baixa JSON (MapBlueprint) fiel a esta cena."
        );

        if let Ok(raw) = crate::llm::generate_json_resilient(
            gemini,
            deepseek,
            &user_prompt,
            &system_prompt,
        )
        .await
        {
            let clean = crate::llm::EnvironmentAgent::extract_json(&raw);
            if let Ok(parsed) = serde_json::from_str::<Value>(&clean) {
                if let Some(bp) = Self::parse_blueprint(&parsed, max_x, max_y) {
                    return bp;
                }
            }
        }

        Self::fallback_blueprint(title, location, max_x, max_y)
    }

    fn parse_blueprint(parsed: &Value, max_x: f64, max_y: f64) -> Option<MapBlueprint> {
        let base_terrain = sanitize_texture(parsed["base_terrain"].as_str(), "cobblestone_street");
        let spatial_summary = parsed["spatial_summary"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .map(|s| s.to_string());

        let paths: Vec<MapPathFeature> = parsed["paths"]
            .as_array()
            .map(|arr| {
                arr.iter()
                    .enumerate()
                    .filter_map(|(i, item)| {
                        let pts: Vec<(f64, f64)> = item["points"]
                            .as_array()?
                            .iter()
                            .filter_map(|p| {
                                let pair = p.as_array()?;
                                let x = pair.first()?.as_f64()?;
                                let y = pair.get(1)?.as_f64()?;
                                Some((snap5(x, 0.0, max_x), snap5(y, 0.0, max_y)))
                            })
                            .collect();
                        if pts.len() < 2 {
                            return None;
                        }
                        let kind = item["kind"].as_str().unwrap_or("road").to_lowercase();
                        let default_tex = match kind.as_str() {
                            "river" => "river_water",
                            "street" => "cobblestone_street",
                            "bridge" => "wood_planks",
                            "wall" => "dungeon_stone",
                            _ => "dirt_road",
                        };
                        Some(MapPathFeature {
                            id: item["id"]
                                .as_str()
                                .map(|s| s.to_string())
                                .unwrap_or_else(|| format!("path_{}", i + 1)),
                            name: item["name"].as_str().unwrap_or("Via").to_string(),
                            kind: kind.clone(),
                            texture: sanitize_texture(item["texture"].as_str(), default_tex),
                            width_ft: item["width_ft"].as_f64().unwrap_or(15.0).clamp(5.0, 35.0),
                            points: pts,
                            is_difficult_terrain: item["is_difficult_terrain"]
                                .as_bool()
                                .unwrap_or(kind == "river"),
                            blocks_movement: item["blocks_movement"]
                                .as_bool()
                                .unwrap_or(kind == "wall"),
                        })
                    })
                    .collect()
            })
            .unwrap_or_default();

        let zones: Vec<MapZoneFeature> = parsed["zones"]
            .as_array()
            .map(|arr| {
                arr.iter()
                    .enumerate()
                    .filter_map(|(i, item)| {
                        let x = snap5(item["x"].as_f64()?, 0.0, max_x - 10.0);
                        let y = snap5(item["y"].as_f64()?, 0.0, max_y - 10.0);
                        let width = snap5(item["width"].as_f64().unwrap_or(20.0), 10.0, max_x);
                        let height = snap5(item["height"].as_f64().unwrap_or(20.0), 10.0, max_y);
                        Some(MapZoneFeature {
                            id: item["id"]
                                .as_str()
                                .map(|s| s.to_string())
                                .unwrap_or_else(|| format!("zone_{}", i + 1)),
                            name: item["name"].as_str().unwrap_or("Área").to_string(),
                            texture: sanitize_texture(item["texture"].as_str(), "dirt_road"),
                            x,
                            y,
                            width,
                            height,
                            shape: match item["shape"].as_str().unwrap_or("rect") {
                                "ellipse" | "circle" => "ellipse".to_string(),
                                _ => "rect".to_string(),
                            },
                            is_difficult_terrain: item["is_difficult_terrain"]
                                .as_bool()
                                .unwrap_or(false),
                        })
                    })
                    .collect()
            })
            .unwrap_or_default();

        let buildings: Vec<MapBuildingFeature> = parsed["buildings"]
            .as_array()
            .map(|arr| {
                arr.iter()
                    .enumerate()
                    .filter_map(|(i, item)| {
                        let x = snap5(item["x"].as_f64()?, 0.0, max_x - 15.0);
                        let y = snap5(item["y"].as_f64()?, 0.0, max_y - 15.0);
                        let width = snap5(item["width"].as_f64().unwrap_or(20.0), 15.0, 50.0);
                        let height = snap5(item["height"].as_f64().unwrap_or(20.0), 15.0, 40.0);
                        let show_interior = item["show_interior"].as_bool().unwrap_or(false);
                        Some(MapBuildingFeature {
                            id: item["id"]
                                .as_str()
                                .map(|s| s.to_string())
                                .unwrap_or_else(|| format!("bldg_{}", i + 1)),
                            name: item["name"].as_str().unwrap_or("Casa").to_string(),
                            x,
                            y,
                            width,
                            height,
                            roof_texture: sanitize_texture(
                                item["roof_texture"].as_str(),
                                "roof_terracotta",
                            ),
                            floor_texture: sanitize_texture(
                                item["floor_texture"].as_str(),
                                "wood_planks",
                            ),
                            ridge_axis: match item["ridge_axis"].as_str().unwrap_or("horizontal") {
                                "vertical" => "vertical".to_string(),
                                _ => "horizontal".to_string(),
                            },
                            door_side: item["door_side"].as_str().map(|s| s.to_lowercase()),
                            blocks_movement: if show_interior {
                                false
                            } else {
                                item["blocks_movement"].as_bool().unwrap_or(true)
                            },
                            blocks_sight: if show_interior {
                                false
                            } else {
                                item["blocks_sight"].as_bool().unwrap_or(true)
                            },
                            show_interior,
                        })
                    })
                    .collect()
            })
            .unwrap_or_default();

        let canopy_props: Vec<MapPropFeature> = parsed["canopy_props"]
            .as_array()
            .map(|arr| {
                arr.iter()
                    .enumerate()
                    .filter_map(|(i, item)| {
                        let x = snap5(item["x"].as_f64()?, 5.0, max_x - 5.0);
                        let y = snap5(item["y"].as_f64()?, 5.0, max_y - 5.0);
                        Some(MapPropFeature {
                            id: item["id"]
                                .as_str()
                                .map(|s| s.to_string())
                                .unwrap_or_else(|| format!("prop_{}", i + 1)),
                            name: item["name"].as_str().unwrap_or("Elemento").to_string(),
                            kind: item["kind"].as_str().unwrap_or("tree").to_lowercase(),
                            x,
                            y,
                            radius_ft: item["radius_ft"].as_f64().unwrap_or(5.0).clamp(3.0, 12.0),
                        })
                    })
                    .collect()
            })
            .unwrap_or_default();

        if paths.is_empty() && zones.is_empty() && buildings.is_empty() && canopy_props.is_empty() {
            return None;
        }

        Some(MapBlueprint {
            base_terrain,
            spatial_summary,
            paths,
            zones,
            buildings,
            canopy_props,
        })
    }

    pub fn fallback_blueprint(title: &str, location: &str, max_x: f64, max_y: f64) -> MapBlueprint {
        let ctx = format!("{} {}", title, location).to_lowercase();
        if ctx.contains("floresta") || ctx.contains("bosque") || ctx.contains("mata") || ctx.contains("estrada") {
            MapBlueprint {
                base_terrain: "forest_floor".to_string(),
                spatial_summary: Some("Estrada de terra cortando a mata com riacho e ponte de madeira.".to_string()),
                paths: vec![
                    MapPathFeature {
                        id: "path_road".to_string(),
                        name: "Estrada Real".to_string(),
                        kind: "road".to_string(),
                        texture: "dirt_road".to_string(),
                        width_ft: 15.0,
                        points: vec![(0.0, max_y * 0.5), (max_x * 0.45, max_y * 0.45), (max_x, max_y * 0.55)],
                        is_difficult_terrain: false,
                        blocks_movement: false,
                    },
                    MapPathFeature {
                        id: "path_river".to_string(),
                        name: "Riacho da Mata".to_string(),
                        kind: "river".to_string(),
                        texture: "river_water".to_string(),
                        width_ft: 15.0,
                        points: vec![(max_x * 0.7, 0.0), (max_x * 0.65, max_y * 0.5), (max_x * 0.75, max_y)],
                        is_difficult_terrain: true,
                        blocks_movement: false,
                    },
                ],
                zones: vec![],
                buildings: vec![],
                canopy_props: vec![
                    MapPropFeature { id: "t1".into(), name: "Carvalho Antigo".into(), kind: "tree".into(), x: 20.0, y: 15.0, radius_ft: 10.0 },
                    MapPropFeature { id: "t2".into(), name: "Pinheiro Alto".into(), kind: "tree".into(), x: 55.0, y: 15.0, radius_ft: 9.0 },
                    MapPropFeature { id: "t3".into(), name: "Árvore Retorcida".into(), kind: "tree".into(), x: 25.0, y: 65.0, radius_ft: 10.0 },
                    MapPropFeature { id: "t4".into(), name: "Bosque Denso".into(), kind: "tree".into(), x: 100.0, y: 20.0, radius_ft: 10.0 },
                ],
            }
        } else {
            MapBlueprint {
                base_terrain: "grass_meadow".to_string(),
                spatial_summary: Some("Rua de paralelepípedos ladeada por casas com telhados de barro e ardósia.".to_string()),
                paths: vec![MapPathFeature {
                    id: "path_main_street".to_string(),
                    name: "Rua Principal".to_string(),
                    kind: "street".to_string(),
                    texture: "cobblestone_street".to_string(),
                    width_ft: 20.0,
                    points: vec![(0.0, 40.0), (max_x, 40.0)],
                    is_difficult_terrain: false,
                    blocks_movement: false,
                }],
                zones: vec![],
                buildings: vec![
                    MapBuildingFeature {
                        id: "bldg_n1".into(),
                        name: "Casa Norte-Oeste".into(),
                        x: 15.0,
                        y: 5.0,
                        width: 25.0,
                        height: 20.0,
                        roof_texture: "roof_terracotta".into(),
                        floor_texture: "wood_planks".into(),
                        ridge_axis: "horizontal".into(),
                        door_side: Some("south".into()),
                        blocks_movement: true,
                        blocks_sight: true,
                        show_interior: false,
                    },
                    MapBuildingFeature {
                        id: "bldg_n2".into(),
                        name: "Oficina do Ferreiro".into(),
                        x: 55.0,
                        y: 5.0,
                        width: 30.0,
                        height: 20.0,
                        roof_texture: "roof_slate".into(),
                        floor_texture: "wood_planks".into(),
                        ridge_axis: "horizontal".into(),
                        door_side: Some("south".into()),
                        blocks_movement: true,
                        blocks_sight: true,
                        show_interior: false,
                    },
                    MapBuildingFeature {
                        id: "bldg_s1".into(),
                        name: "Estalagem Sul".into(),
                        x: 35.0,
                        y: 55.0,
                        width: 30.0,
                        height: 20.0,
                        roof_texture: "roof_thatch".into(),
                        floor_texture: "wood_planks".into(),
                        ridge_axis: "horizontal".into(),
                        door_side: Some("north".into()),
                        blocks_movement: true,
                        blocks_sight: true,
                        show_interior: false,
                    },
                ],
                canopy_props: vec![
                    MapPropFeature { id: "p_well".into(), name: "Poço Comunitário".into(), kind: "well".into(), x: 95.0, y: 35.0, radius_ft: 5.0 },
                    MapPropFeature { id: "p_tree".into(), name: "Árvore da Praça".into(), kind: "tree".into(), x: 100.0, y: 60.0, radius_ft: 8.0 },
                ],
            }
        }
    }
}
