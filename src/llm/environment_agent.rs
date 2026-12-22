use crate::llm::deepseek::DeepSeekClient;
use crate::llm::gemini::GeminiClient;
use crate::narrative::entity_store::EntityStore;
use crate::narrative::living_scene::{
    LivingScene, SceneInteractionTurn, SceneLootItem, SceneObjective, SceneResolutionReason,
    TurnParticipant, ViaType,
};
use crate::rules::character::advancement::Advancement;
use crate::rules::equipment::magic_items::Rarity;
use crate::rules::resolver::RulesResolver;
use crate::state::CampaignState;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::error::Error;
use std::str::FromStr;
use std::sync::{Mutex, OnceLock};

fn ai_npc_sheet_cache() -> &'static Mutex<HashMap<String, Value>> {
    static CACHE: OnceLock<Mutex<HashMap<String, Value>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

pub fn register_ai_npc_sheets(sheets: &[Value]) {
    if let Ok(mut cache) = ai_npc_sheet_cache().lock() {
        for sheet in sheets {
            if let Some(name) = sheet["name"].as_str() {
                let key = name.trim().to_lowercase();
                if !key.is_empty() {
                    cache.insert(key, sheet.clone());
                }
            }
        }
    }
}

pub fn take_ai_npc_sheet(name: &str) -> Option<Value> {
    let key = name.trim().to_lowercase();
    ai_npc_sheet_cache().lock().ok()?.remove(&key)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct EnvironmentTurnOutput {
    pub narrative_reaction: String,
    pub mechanical_intent: Option<Value>,
    pub rules_result: Option<Value>,
    pub completed_objective_id: Option<String>,
    pub scene_resolution: Option<SceneResolutionReason>,
    pub memory_impacts_to_apply: Vec<Value>,
}

pub struct EnvironmentAgent {
    pub gemini: GeminiClient,
    pub deepseek: Option<DeepSeekClient>,
}

impl EnvironmentAgent {
    pub fn new(api_key: String) -> Self {
        Self {
            gemini: GeminiClient::new(api_key),
            deepseek: None,
        }
    }

    pub fn with_client(gemini: GeminiClient) -> Self {
        Self {
            gemini,
            deepseek: None,
        }
    }

    pub fn with_clients(gemini: GeminiClient, deepseek: Option<DeepSeekClient>) -> Self {
        Self { gemini, deepseek }
    }

    pub fn has_llm(&self) -> bool {
        crate::llm::is_configured_api_key(&self.gemini.api_key)
            || self
                .deepseek
                .as_ref()
                .map(|d| crate::llm::is_configured_api_key(&d.api_key))
                .unwrap_or(false)
    }

    /// Gera dinamicamente a configuração inicial de uma Cena Viva (Título, Local, Narração de Abertura, Objetivos, NPCs e Opções de Cenário Via 2) a partir do Esqueleto Narrativo e da Crônica da Campanha
    pub async fn generate_dynamic_scene(
        &self,
        campaign_id: &str,
        premise: &str,
        literary_style: &str,
        act_number: u32,
        act_title: &str,
        act_synopsis: &str,
        key_milestones: &[String],
        latest_chronicle_prose: &str,
        participants: Vec<TurnParticipant>,
    ) -> LivingScene {
        let milestones_text = if key_milestones.is_empty() {
            "Investigar a ameaça central do ato; Interagir com os personagens da trama; Superar o obstáculo imediato".to_string()
        } else {
            key_milestones.join(" | ")
        };

        let lower_ctx = format!("{} {}", premise, literary_style).to_lowercase();
        let is_roleplay_focus = lower_ctx.contains("roleplay")
            || lower_ctx.contains("interpretação")
            || lower_ctx.contains("intriga")
            || lower_ctx.contains("mistério")
            || lower_ctx.contains("social")
            || lower_ctx.contains("investigação")
            || lower_ctx.contains("drama")
            || lower_ctx.contains("confessam")
            || lower_ctx.contains("maldição");

        let loot_guideline = if is_roleplay_focus {
            "DIRETRIZ DE PISTAS E ITENS (MODO ROLEPLAY / INTRIGA): \
Esta campanha tem foco narrativo/social. NÃO force loot genérico de masmorra (ex: NÃO use reflexo de metal sob escombros, aroma de ervas alquímicas, frascos de vidro ou armaduras rúnicas em inimigos se não fizer sentido). \
Se houver algo em `scene_loot`, use 0 a 1 pista narrativa/social coerente (ex: carta selada, documento incriminador, medalhão familiar, diário ou objeto pessoal) com `is_hidden: true`. Caso contrário, deixe `scene_loot` como array vazio `[]`."
        } else {
            "DIRETRIZ DE ITENS / TESOUROS OCULTOS E SURPRESAS (D&D 5E): \
Em todas as cenas, você DEVE colocar de 1 a 3 itens em `scene_loot`, mas eles começam OCULTOS (`is_hidden: true`). Na narração de abertura (`opening_narration`), insira PISTAS SENSORIAIS SUTIS coerentes com o cenário para que o jogador INTUA que há segredos ou tesouros no local e decida investigar. NUNCA revele uma lista de compras explícita. Itens também podem ser saqueados de inimigos derrotados. \
- Itens recomendados: Armaduras de Mithral, Poções, Pergaminhos, Relíquias do cenário."
        };

        let style_voice_rule = crate::llm::build_literary_voice_directive(literary_style);

        let system_instruction_owned = format!(
            "Você é o Agente de Ambiente e Diretor Tático D&D 5e (Gemini Flash-Lite). \
Sua missão é criar o payload dinâmico de abertura de uma CENA VIVA interativa estritamente fiel à PREMISSA, ao ATO ATUAL do Esqueleto Narrativo e ao TEXTO RECENTE DA CRÔNICA / PRÓLOGO. \
REGRA DE IDIOMA OBRIGATÓRIA: TODOS os campos de texto do JSON (`title`, `location`, `opening_narration`, `objectives`, `active_npcs`, `scene_loot`, e TODOS os `title`, `description` e `tacticalBenefit` de `scenario_options`) DEVEM estar escritos em Português do Brasil (pt-BR). NUNCA misture termos em inglês (ex: escreva 'bruxo' e não 'warlock'; NUNCA escreva botões em inglês). \
{} \
REGRA DE CONTINUIDADE (SEM REPETIÇÃO): \
NÃO reconte os eventos já narrados no prólogo (`TEXTO RECENTE DA CRÔNICA`). A `opening_narration` DEVE continuar imediatamente a partir do gancho final do prólogo, avançando a cena com novas reações dos NPCs e novas consequências concretas. \
REGRA DE NPCs: Todo NPC em `active_npcs` DEVE ter nome próprio coerente com a estética da campanha (nunca rótulos anônimos como 'Esposa do Barão'). \
REGRA DE LOCAL ÚNICO (MAPA 2D): O campo `location` DEVE representar UM único ambiente/andar no mesmo plano físico (NUNCA combine dois lugares ou andares como 'Aposento Superior e Oficina do Ferreiro'). Em `active_npcs`, liste APENAS quem está fisicamente presente dentro desse mesmo ambiente agora — quem está 'lá embaixo', em outro andar ou fora da sala NÃO deve entrar em `active_npcs`. \
{} \
Você DEVE responder APENAS com um JSON puro válido no seguinte formato:
{{
  \"title\": \"Título específico e evocativo da cena atual\",
  \"location\": \"Nome exato do local onde a cena acontece na história\",
  \"opening_narration\": \"3 a 4 parágrafos substanciais e imersivos que conectam o local imediato ao contexto maior da campanha, detalhando sensorialmente o terreno, o posicionamento dos heróis e a primeira ação ou postura dos NPCs\",
  \"spatial_description\": \"Descrição arquitetônica e geográfica clara para o Cartógrafo desenhar o mapa top-down: liste explicitamente o terreno base, ruas/estradas, rios/pontes, casas/edifícios (e tipo de telhado), árvores, praças, poços e muros, indicando onde ficam (norte, sul, leste, oeste, centro)\",
  \"objectives\": [
    \"Objetivo claro 1 derivado dos marcos do ato\",
    \"Objetivo claro 2 derivado dos marcos do ato\",
    \"Objetivo claro 3 derivado dos marcos do ato\"
  ],
  \"active_npcs\": [
    \"Nome do NPC ou Inimigo 1 presente na cena\",
    \"Nome do NPC ou Inimigo 2 presente na cena\"
  ],
  \"npc_sheets\": [
    {{
      \"name\": \"Nome exato igual ao de active_npcs\",
      \"role\": \"cleric | fighter | rogue | wizard | noble | commoner | monster\",
      \"description\": \"Papel, aparência e temperamento deste NPC na cena\",
      \"max_hp\": 18,
      \"armor_class\": 12,
      \"ability_scores\": {{ \"STR\": 9, \"DEX\": 10, \"CON\": 12, \"INT\": 13, \"WIS\": 16, \"CHA\": 14 }}
    }}
  ],
  \"scene_loot\": [
    {{
      \"id\": \"loot_1\",
      \"name\": \"Nome do Item ou Relíquia\",
      \"item_type\": \"Arma Mágica\" ou \"Armadura\" ou \"Poção\" ou \"Relíquia\",
      \"description\": \"Origem e detalhes do item\",
      \"rarity\": \"Incomum\" ou \"Raro\" ou \"Muito Raro\",
      \"mechanical_bonus\": \"Ex: +1 no acerto / Resistência a Frio / Cura 4d4+4\",
      \"location_hint\": \"Ex: No baú de ferro dos mineiros / Guardado na alcova secreta / Empunhado pelo Boss\"
    }}
  ],
  \"scenario_options\": [
    {{
      \"id\": \"scen_opt_1\",
      \"title\": \"Título curto da ação contextual no cenário (em pt-BR)\",
      \"description\": \"O que o personagem faz interagindo com elementos desta cena específica (em pt-BR)\",
      \"actionCost\": \"action\",
      \"skillCheckSuggested\": {{
        \"skill\": \"Perception\",
        \"dcEstimate\": 13
      }},
      \"tacticalBenefit\": \"Vantagem tática ou descoberta narrativa obtida em caso de sucesso (em pt-BR)\"
    }},
    {{
      \"id\": \"scen_opt_2\",
      \"title\": \"Segunda opção tática/social específica da cena (em pt-BR)\",
      \"description\": \"Descrição ligada aos NPCs ou terreno da história (em pt-BR)\",
      \"actionCost\": \"action\",
      \"skillCheckSuggested\": {{
        \"skill\": \"Insight\",
        \"dcEstimate\": 14
      }},
      \"tacticalBenefit\": \"Benefício tático ou social (em pt-BR)\"
    }},
    {{
      \"id\": \"scen_opt_3\",
      \"title\": \"Manobra ou observação contextual na cena (em pt-BR)\",
      \"description\": \"Uso criativo do ambiente descrito (em pt-BR)\",
      \"actionCost\": \"bonus_action\",
      \"skillCheckSuggested\": {{
        \"skill\": \"Stealth\",
        \"dcEstimate\": 12
      }},
      \"tacticalBenefit\": \"Cobertura ou vantagem posicional/social (em pt-BR)\"
    }}
  ],
  \"obstacles\": [
    {{
      \"id\": \"obs_1\",
      \"name\": \"Nome coerente com o cenário (em pt-BR)\",
      \"obstacle_type\": \"cover\" ou \"hazard\" ou \"difficult_terrain\",
      \"x\": 35,
      \"y\": 20,
      \"radius_ft\": 5,
      \"mechanical_effect\": \"Ex: +2 CA (Cobertura Parcial) / +5 CA (Cobertura 3/4) / Terreno Difícil (Custo dobrado de movimento) / Armadilha: 1d6 perfurante (CD 12 DES)\",
      \"blocks_movement\": true,
      \"blocks_sight\": false,
      \"cover\": \"half\" ou \"three_quarters\" ou \"full\" ou \"none\",
      \"asset_id\": \"runic_pillar\" ou \"granite_boulder\" ou \"tavern_table\" ou \"stone_wall\" ou \"oak_tree\" ou \"thorny_bushes\" ou \"campfire\" ou \"magma_chasm\"
    }}
  ]
}}
REGRA PARA `obstacles`: Gere entre 4 e 7 elementos táticos coerentes com `location` e `opening_narration`, distribuídos de forma variada e plausível pelo mapa (múltiplos de 5: `x` entre 15 e 80, `y` entre 10 e 60, sem empilhar todos no mesmo ponto).",
            style_voice_rule,
            loot_guideline
        );
        let system_instruction = system_instruction_owned.as_str();

        let prompt = format!(
            "PREMISSA DA CAMPANHA:\n{}\n\nESTILO LITERÁRIO:\n{}\n\nATO ATUAL (ATO {} — {}):\nSinopse do Ato: {}\nMarcos Obrigatórios do Ato: {}\n\nTEXTO RECENTE DA CRÔNICA / PRÓLOGO:\n{}\n\nGere agora o JSON completo da Cena Viva para este momento da história.",
            premise,
            literary_style,
            act_number,
            act_title,
            act_synopsis,
            milestones_text,
            latest_chronicle_prose
        );

        let fallback_objectives: Vec<SceneObjective> = if !key_milestones.is_empty() {
            key_milestones
                .iter()
                .enumerate()
                .map(|(i, m)| SceneObjective {
                    id: format!("obj_{}", i + 1),
                    description: m.clone(),
                    completed: false,
                    completion_trigger: None,
                })
                .collect()
        } else {
            vec![
                SceneObjective {
                    id: "obj_1".to_string(),
                    description: format!("Desvendar a situação central de '{}'", act_title),
                    completed: false,
                    completion_trigger: None,
                },
                SceneObjective {
                    id: "obj_2".to_string(),
                    description: "Confrontar ou interagir com os envolvidos na trama".to_string(),
                    completed: false,
                    completion_trigger: None,
                },
            ]
        };

        let fallback_options: Vec<Value> = fallback_objectives
            .iter()
            .enumerate()
            .map(|(i, obj)| {
                json!({
                    "id": format!("scen_story_{}", i + 1),
                    "title": format!("Focar em: {}", obj.description),
                    "description": format!("Direciona sua atenção tática e investigativa no cenário para cumprir: {}.", obj.description),
                    "actionCost": "action",
                    "skillCheckSuggested": {
                        "skill": if i == 0 { "Investigation" } else if i == 1 { "Persuasion" } else { "Perception" },
                        "dcEstimate": 12 + (i as i32)
                    },
                    "tacticalBenefit": "Avança diretamente na resolução dos marcos do Ato atual."
                })
            })
            .collect();

        if let Ok(raw) = crate::llm::generate_json_resilient(
            &self.gemini,
            self.deepseek.as_ref(),
            &prompt,
            system_instruction,
        )
        .await
        {
            let clean = Self::extract_json(&raw);
            if let Ok(parsed) = serde_json::from_str::<Value>(&clean) {
                let title = parsed["title"]
                    .as_str()
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or(act_title)
                    .to_string();

                let location = parsed["location"]
                    .as_str()
                    .filter(|s| !s.trim().is_empty())
                    .map(|s| s.to_string())
                    .unwrap_or_else(|| format!("Cenário do Ato {}: {}", act_number, act_title));

                let opening_narration = parsed["opening_narration"]
                    .as_str()
                    .filter(|s| !s.trim().is_empty())
                    .map(|s| s.to_string())
                    .unwrap_or_else(|| format!("{}\n\n⚔️ O ambiente ganha vida ao seu redor! Cada ação consumirá seu orçamento de turno e provocará a reação imediata das forças presentes na cena.", act_synopsis));

                let objectives: Vec<SceneObjective> = parsed["objectives"]
                    .as_array()
                    .map(|arr| {
                        arr.iter()
                            .filter_map(|v| v.as_str())
                            .enumerate()
                            .map(|(i, desc)| SceneObjective {
                                id: format!("obj_{}", i + 1),
                                description: desc.to_string(),
                                completed: false,
                                completion_trigger: None,
                            })
                            .collect::<Vec<_>>()
                    })
                    .filter(|v| !v.is_empty())
                    .unwrap_or_else(|| fallback_objectives.clone());

                let active_npcs: Vec<String> = parsed["active_npcs"]
                    .as_array()
                    .map(|arr| {
                        arr.iter()
                            .filter_map(|v| v.as_str().map(|s| s.to_string()))
                            .collect::<Vec<_>>()
                    })
                    .filter(|v| !v.is_empty())
                    .unwrap_or_else(|| vec![format!("Personagens de {}", act_title)]);

                if let Some(sheets_arr) = parsed["npc_sheets"].as_array() {
                    register_ai_npc_sheets(sheets_arr);
                }

                let scenario_options: Vec<Value> = parsed["scenario_options"]
                    .as_array()
                    .cloned()
                    .filter(|v| !v.is_empty())
                    .unwrap_or_else(|| fallback_options.clone());

                let scene_loot: Vec<SceneLootItem> = parsed["scene_loot"]
                    .as_array()
                    .map(|arr| {
                        arr.iter()
                            .enumerate()
                            .map(|(i, item)| SceneLootItem {
                                id: item["id"].as_str().map(|s| s.to_string()).unwrap_or_else(|| format!("loot_{}", i + 1)),
                                name: item["name"].as_str().unwrap_or("Relíquia Desconhecida").to_string(),
                                item_type: item["item_type"].as_str().unwrap_or("Relíquia").to_string(),
                                description: item["description"].as_str().unwrap_or("Encontrado nas profundezas do cenário").to_string(),
                                rarity: item["rarity"]
                                    .as_str()
                                    .and_then(|r| Rarity::from_str(r).ok())
                                    .unwrap_or(Rarity::Uncommon),
                                mechanical_bonus: item["mechanical_bonus"].as_str().map(|s| s.to_string()),
                                location_hint: item["location_hint"].as_str().unwrap_or("No cenário").to_string(),
                                is_hidden: item["is_hidden"].as_bool().unwrap_or(true),
                                is_claimed: false,
                                claimed_by: None,
                            })
                            .collect()
                    })
                    .unwrap_or_else(|| vec![
                        SceneLootItem {
                            id: "loot_fallback_1".to_string(),
                            name: "Cota de Malha de Mithral dos Anões".to_string(),
                            item_type: "Armadura".to_string(),
                            description: "Armadura forjada nas veias profundas da montanha; leve, não impõe desvantagem em Furtividade.".to_string(),
                            rarity: Rarity::Uncommon,
                            mechanical_bonus: Some("CA 16 sem desvantagem em Furtividade".to_string()),
                            location_hint: "Em um baú de pedra esquecido nas galerias da mina".to_string(),
                            is_hidden: true,
                            is_claimed: false,
                            claimed_by: None,
                        },
                        SceneLootItem {
                            id: "loot_fallback_2".to_string(),
                            name: "Poção de Cura Superior".to_string(),
                            item_type: "Poção".to_string(),
                            description: "Frasco de cristal espesso contendo um líquido escarlate brilhante.".to_string(),
                            rarity: Rarity::Rare,
                            mechanical_bonus: Some("Restaura 8d4 + 8 Pontos de Vida".to_string()),
                            location_hint: "No estojo de couro de um batedor caído".to_string(),
                            is_hidden: true,
                            is_claimed: false,
                            claimed_by: None,
                        }
                    ]);

                let dynamic_obstacles: Vec<crate::narrative::living_scene::SceneObstacle> =
                    parsed["obstacles"]
                        .as_array()
                        .map(|arr| {
                            arr.iter()
                                .enumerate()
                                .filter_map(|(i, item)| {
                                    let name = item["name"].as_str()?.trim();
                                    if name.is_empty() {
                                        return None;
                                    }
                                    let obs_type = match item["obstacle_type"]
                                        .as_str()
                                        .unwrap_or("cover")
                                        .to_lowercase()
                                        .as_str()
                                    {
                                        "hazard" | "armadilha" | "perigo" => {
                                            crate::narrative::living_scene::ObstacleType::Hazard
                                        }
                                        "difficult_terrain" | "difficult" | "terreno_dificil" => {
                                            crate::narrative::living_scene::ObstacleType::DifficultTerrain
                                        }
                                        _ => crate::narrative::living_scene::ObstacleType::Cover,
                                    };
                                    let snap5 = |v: i64, min: i32, max: i32| -> i32 {
                                        let clamped = (v as i32).clamp(min, max);
                                        (clamped / 5) * 5
                                    };
                                    let x = snap5(item["x"].as_i64().unwrap_or(30), 10, 100);
                                    let y = snap5(item["y"].as_i64().unwrap_or(25), 5, 70);
                                    let radius_ft = match item["radius_ft"].as_u64().unwrap_or(5) {
                                        10.. => 10,
                                        _ => 5,
                                    };
                                    let default_effect = match obs_type {
                                        crate::narrative::living_scene::ObstacleType::Hazard => {
                                            "Perigo ambiental: 1d6 dano (CD 12 DES)"
                                        }
                                        crate::narrative::living_scene::ObstacleType::DifficultTerrain => {
                                            "Terreno Difícil (Custo dobrado de movimento)"
                                        }
                                        _ => "+2 CA (Cobertura Parcial)",
                                    };
                                    let mechanical_effect = item["mechanical_effect"]
                                        .as_str()
                                        .filter(|s| !s.trim().is_empty())
                                        .unwrap_or(default_effect)
                                        .to_string();
                                    let blocks_movement = item["blocks_movement"]
                                        .as_bool()
                                        .unwrap_or(matches!(
                                            obs_type,
                                            crate::narrative::living_scene::ObstacleType::Cover
                                        ));
                                    let blocks_sight =
                                        item["blocks_sight"].as_bool().unwrap_or(false);
                                    let cover = item["cover"]
                                        .as_str()
                                        .map(|s| match s.trim().to_lowercase().as_str() {
                                            "half" | "parcial" => "half".to_string(),
                                            "three_quarters" | "3/4" => "three_quarters".to_string(),
                                            "full" | "total" => "full".to_string(),
                                            _ => "none".to_string(),
                                        })
                                        .or_else(|| {
                                            if matches!(
                                                obs_type,
                                                crate::narrative::living_scene::ObstacleType::Cover
                                            ) {
                                                Some("half".to_string())
                                            } else {
                                                Some("none".to_string())
                                            }
                                        });
                                    let asset_id = item["asset_id"]
                                        .as_str()
                                        .filter(|s| !s.trim().is_empty())
                                        .map(|s| s.to_string());
                                    Some(crate::narrative::living_scene::SceneObstacle {
                                        id: item["id"]
                                            .as_str()
                                            .filter(|s| !s.trim().is_empty())
                                            .map(|s| s.to_string())
                                            .unwrap_or_else(|| format!("obs_dyn_{}", i + 1)),
                                        name: name.to_string(),
                                        obstacle_type: obs_type,
                                        x,
                                        y,
                                        radius_ft,
                                        mechanical_effect,
                                        blocks_movement,
                                        blocks_sight,
                                        cover,
                                        asset_id,
                                    })
                                })
                                .collect()
                        })
                        .unwrap_or_default();

                let spatial_description = parsed["spatial_description"]
                    .as_str()
                    .filter(|s| !s.trim().is_empty())
                    .map(|s| s.to_string())
                    .unwrap_or_else(|| format!("Local: {}. {}", location, opening_narration));

                let mut scene = LivingScene::new(
                    campaign_id,
                    &title,
                    &location,
                    act_number,
                    objectives,
                    participants,
                );
                if !dynamic_obstacles.is_empty() {
                    scene.obstacles = dynamic_obstacles;
                }
                let grid_cols = scene.grid_cols.unwrap_or(24);
                let grid_rows = scene.grid_rows.unwrap_or(16);
                let blueprint = crate::llm::CartographerAgent::compile_blueprint(
                    &self.gemini,
                    self.deepseek.as_ref(),
                    &title,
                    &location,
                    &spatial_description,
                    &opening_narration,
                    grid_cols,
                    grid_rows,
                )
                .await;
                scene.map_blueprint = Some(blueprint);
                // Garante que nenhum herói ou NPC nasça em cima de telhados/edifícios
                if let Some(ref bp) = scene.map_blueprint {
                    let max_x = (grid_cols * 5) as f64 - 5.0;
                    let max_y = (grid_rows * 5) as f64 - 5.0;
                    for p in &mut scene.participants {
                        let (mut px, mut py) = p.position.unwrap_or((15.0, 40.0));
                        for b in &bp.buildings {
                            if b.show_interior {
                                continue;
                            }
                            if px >= b.x && px <= b.x + b.width && py >= b.y && py <= b.y + b.height {
                                let (ex, ey) = match b.door_side.as_deref() {
                                    Some("north") => (b.x + b.width * 0.5, b.y - 5.0),
                                    Some("west") => (b.x - 5.0, b.y + b.height * 0.5),
                                    Some("east") => (b.x + b.width + 5.0, b.y + b.height * 0.5),
                                    _ => (b.x + b.width * 0.5, b.y + b.height + 5.0),
                                };
                                px = (ex.clamp(0.0, max_x) / 5.0).round() * 5.0;
                                py = (ey.clamp(0.0, max_y) / 5.0).round() * 5.0;
                            }
                        }
                        p.position = Some((
                            (px.clamp(0.0, max_x) / 5.0).round() * 5.0,
                            (py.clamp(0.0, max_y) / 5.0).round() * 5.0,
                        ));
                    }
                }
                scene.opening_narration = Some(opening_narration);
                scene.active_npcs = active_npcs;
                scene.scenario_options = scenario_options;
                scene.scene_loot = scene_loot;
                scene.world_prologue = Some(latest_chronicle_prose.to_string());
                return scene;
            }
        }

        let mut scene = LivingScene::new(
            campaign_id,
            act_title,
            &format!("Cenário do Ato {}: {}", act_number, act_title),
            act_number,
            fallback_objectives,
            participants,
        );
        let max_x = (scene.grid_cols.unwrap_or(24) * 5) as f64;
        let max_y = (scene.grid_rows.unwrap_or(16) * 5) as f64;
        scene.map_blueprint = Some(crate::llm::CartographerAgent::fallback_blueprint(
            act_title,
            &scene.location,
            max_x,
            max_y,
        ));
        let premise_hook = if premise.trim().is_empty() {
            String::new()
        } else {
            format!(" Premissa: {}", premise.trim().chars().take(240).collect::<String>())
        };
        let style_tag = if literary_style.trim().is_empty() {
            "Fantasia Tática".to_string()
        } else {
            literary_style.trim().to_string()
        };
        scene.opening_narration = Some(format!(
            "[Estilo: {}] {}{}\n\n⚔️ A Cena Viva de '{}' começou! Suas ações agora desencadeiam rolagens determinísticas D&D 5e e respostas imediatas dos personagens e ameaças deste ato.",
            style_tag, act_synopsis, premise_hook, act_title
        ));
        scene.active_npcs = vec![format!("Presenças em {}", act_title)];
        scene.scenario_options = fallback_options;
        scene.world_prologue = Some(latest_chronicle_prose.to_string());
        scene
    }

    /// Sincroniza o HP atual de um jogador no EntityStore (dnd_stats e full_sheet.vitals)
    pub fn sync_player_hp_to_store(
        entity_store: &EntityStore,
        player_id: &str,
        player_name: &str,
        new_hp: i32,
    ) {
        if let Ok(players) = entity_store.list_player_entities() {
            if let Some(mut sheet) = players
                .into_iter()
                .find(|p| p.id == player_id || p.name.eq_ignore_ascii_case(player_name))
            {
                if let Some(ref mut dnd) = sheet.dnd_stats {
                    dnd.current_hp = new_hp;
                }
                if let Some(full_sheet) = sheet.custom_flags.get_mut("full_sheet") {
                    if let Some(vitals) = full_sheet.get_mut("vitals") {
                        if let Some(obj) = vitals.as_object_mut() {
                            obj.insert("hpCurrent".to_string(), json!(new_hp));
                        }
                    }
                }
                let _ = entity_store.save_player_entity(&sheet);
            }
        }
    }

    /// Sincroniza HP e condições de todos os heróis da cena para o EntityStore (com piso opcional, ex: 1 HP pós-derrota)
    pub fn sync_participants_to_store(
        scene: &LivingScene,
        entity_store: &EntityStore,
        floor_hp: Option<i32>,
        clear_fatal_conditions: bool,
    ) {
        let Ok(mut players) = entity_store.list_player_entities() else {
            return;
        };
        for p in scene.participants.iter().filter(|p| p.is_player) {
            if let Some(sheet) = players
                .iter_mut()
                .find(|sh| sh.id == p.id || sh.name.eq_ignore_ascii_case(&p.name))
            {
                let max_hp = sheet
                    .dnd_stats
                    .as_ref()
                    .map(|d| d.max_hp)
                    .filter(|&h| h > 0)
                    .unwrap_or(p.max_hp.max(1));
                let target_hp = match floor_hp {
                    Some(floor) => p.current_hp.max(floor).min(max_hp),
                    None => p.current_hp.max(0).min(max_hp),
                };
                if let Some(ref mut dnd) = sheet.dnd_stats {
                    dnd.current_hp = target_hp;
                }
                if let Some(full_sheet) = sheet.custom_flags.get_mut("full_sheet") {
                    if let Some(vitals) = full_sheet.get_mut("vitals") {
                        if let Some(obj) = vitals.as_object_mut() {
                            obj.insert("hpCurrent".to_string(), json!(target_hp));
                        }
                    }
                }
                let mut conds = p.active_conditions.clone();
                if clear_fatal_conditions {
                    conds.retain(|c| {
                        !matches!(
                            c.to_ascii_lowercase().as_str(),
                            "dead" | "unconscious" | "dying"
                        )
                    });
                    if !conds.iter().any(|c| c.eq_ignore_ascii_case("Recovered")) {
                        conds.push("Recovered".to_string());
                    }
                }
                sheet
                    .custom_flags
                    .insert("active_conditions".to_string(), json!(conds));
                let _ = entity_store.save_player_entity(sheet);
            }
        }
    }

    /// Verifica se todos os inimigos hostis foram derrotados e aplica o estado de Vitória Tática
    pub fn check_and_apply_combat_victory(scene: &mut LivingScene) -> bool {
        let had_hostiles = scene.participants.iter().any(|p| !p.is_player && p.is_hostile);
        if scene.in_combat && had_hostiles && !scene.has_live_hostiles() {
            scene.in_combat = false;
            let mut marked_any = false;
            for obj in &mut scene.objectives {
                let desc_l = obj.description.to_lowercase();
                if desc_l.contains("sobreviv")
                    || desc_l.contains("elimin")
                    || desc_l.contains("derrot")
                    || desc_l.contains("emboscad")
                    || desc_l.contains("batedor")
                    || desc_l.contains("goblin")
                    || desc_l.contains("inimig")
                    || desc_l.contains("combat")
                    || desc_l.contains("proteg")
                {
                    obj.completed = true;
                    marked_any = true;
                }
            }
            if !marked_any {
                if let Some(first_incomplete) = scene.objectives.iter_mut().find(|o| !o.completed) {
                    first_incomplete.completed = true;
                }
            }
            return true;
        }
        false
    }

    fn grant_xp_to_party(
        scene: &mut LivingScene,
        entity_store: &EntityStore,
        total_xp: u32,
    ) -> (u32, u32) {
        let players = entity_store.list_player_entities().unwrap_or_default();
        let num_heroes = players.len().max(1) as u32;
        let xp_per_hero = (total_xp / num_heroes).max(25);

        for mut player in players {
            let cur_xp = player
                .custom_flags
                .get("xp")
                .and_then(|v| v.as_u64())
                .or_else(|| {
                    player
                        .custom_flags
                        .get("full_sheet")
                        .and_then(|fs| fs.get("experiencePoints"))
                        .and_then(|v| v.as_u64())
                })
                .unwrap_or(0) as u32;

            let new_xp = cur_xp.saturating_add(xp_per_hero);
            let cur_level = player
                .custom_flags
                .get("level")
                .and_then(|v| v.as_u64())
                .unwrap_or(1) as u8;

            let new_level = Advancement::level_for_xp(new_xp).max(cur_level).clamp(1, 20);
            let gained_levels = new_level.saturating_sub(cur_level) as i32;
            let class_name = {
                let raw = player.effective_class_name();
                if raw.trim().is_empty() {
                    let dl = player.description.to_lowercase();
                    if dl.contains("barb") {
                        "Barbarian".to_string()
                    } else if dl.contains("mago") || dl.contains("wizard") {
                        "Wizard".to_string()
                    } else if dl.contains("feiticeir") || dl.contains("sorcerer") {
                        "Sorcerer".to_string()
                    } else if dl.contains("brux") || dl.contains("warlock") {
                        "Warlock".to_string()
                    } else if dl.contains("clér") || dl.contains("cler") {
                        "Cleric".to_string()
                    } else if dl.contains("druid") {
                        "Druid".to_string()
                    } else if dl.contains("bard") {
                        "Bard".to_string()
                    } else if dl.contains("palad") {
                        "Paladin".to_string()
                    } else if dl.contains("patrulh") || dl.contains("ranger") {
                        "Ranger".to_string()
                    } else if dl.contains("ladin") || dl.contains("rogue") {
                        "Rogue".to_string()
                    } else if dl.contains("mong") || dl.contains("monk") {
                        "Monk".to_string()
                    } else {
                        "Fighter".to_string()
                    }
                } else {
                    raw
                }
            };
            let class_low = class_name.trim().to_lowercase();
            let hit_die: i32 = match class_low.as_str() {
                "barbarian" | "bárbaro" | "barbaro" => 12,
                "fighter" | "guerreiro" | "paladin" | "paladino" | "ranger" | "patrulheiro" => 10,
                "wizard" | "mago" | "sorcerer" | "feiticeiro" => 6,
                _ => 8,
            };
            let fixed_avg = (hit_die / 2) + 1;
            let new_prof = crate::rules::character::class::srd_proficiency_bonus(new_level);

            player.custom_flags.insert("xp".to_string(), json!(new_xp));
            player.custom_flags.insert("level".to_string(), json!(new_level));
            player
                .custom_flags
                .insert("proficiency_bonus".to_string(), json!(new_prof));

            let mut updated_max_hp: Option<i32> = None;
            let mut updated_cur_hp: Option<i32> = None;
            let mut hp_gain_total = 0;

            if gained_levels > 0 {
                if let Some(ref mut dnd) = player.dnd_stats {
                    let con_mod = dnd
                        .ability_scores
                        .get("CON")
                        .map(|c| (c - 10).div_euclid(2))
                        .unwrap_or(1);
                    let cha_mod = dnd
                        .ability_scores
                        .get("CHA")
                        .map(|c| (c - 10).div_euclid(2))
                        .unwrap_or(0);
                    hp_gain_total = gained_levels * (fixed_avg + con_mod).max(1);
                    dnd.max_hp = (dnd.max_hp + hp_gain_total).max(1);
                    if dnd.current_hp > 0 {
                        dnd.current_hp = (dnd.current_hp + hp_gain_total).min(dnd.max_hp);
                    }
                    updated_max_hp = Some(dnd.max_hp);
                    updated_cur_hp = Some(dnd.current_hp);

                    let new_slots = crate::rules::character::class::srd_spell_slots_for_class(
                        &class_name,
                        new_level,
                    );
                    if !new_slots.is_empty() {
                        dnd.spell_slots_total = new_slots;
                        dnd.spell_slots_used.retain(|lvl, used| {
                            if let Some(&tot) = dnd.spell_slots_total.get(lvl) {
                                *used = (*used).min(tot);
                                true
                            } else {
                                false
                            }
                        });
                    }

                    // Escala recursos de classe pelo novo nível
                    let hd_cur = dnd
                        .class_resources
                        .get("hit_dice")
                        .copied()
                        .unwrap_or(cur_level as i32);
                    dnd.class_resources.insert(
                        "hit_dice".to_string(),
                        (hd_cur + gained_levels).min(new_level as i32),
                    );
                    match class_low.as_str() {
                        "barbarian" | "bárbaro" | "barbaro" => {
                            let r = crate::rules::character::class::srd_rage_uses(new_level) as i32;
                            dnd.class_resources.insert("rage".to_string(), r);
                        }
                        "fighter" | "guerreiro" => {
                            dnd.class_resources.entry("second_wind".to_string()).or_insert(1);
                            if new_level >= 2 {
                                dnd.class_resources.insert(
                                    "action_surge".to_string(),
                                    if new_level >= 17 { 2 } else { 1 },
                                );
                            }
                            if new_level >= 9 {
                                let ind = if new_level >= 17 { 3 } else if new_level >= 13 { 2 } else { 1 };
                                dnd.class_resources.insert("indomitable".to_string(), ind);
                            }
                        }
                        "monk" | "monge" if new_level >= 2 => {
                            dnd.class_resources.insert("ki".to_string(), new_level as i32);
                        }
                        "paladin" | "paladino" => {
                            dnd.class_resources
                                .insert("lay_on_hands".to_string(), 5 * new_level as i32);
                            if new_level >= 3 {
                                dnd.class_resources.entry("channel_divinity".to_string()).or_insert(1);
                            }
                        }
                        "cleric" | "clerigo" | "clérigo" if new_level >= 2 => {
                            let cd = if new_level >= 18 { 3 } else if new_level >= 6 { 2 } else { 1 };
                            dnd.class_resources.insert("channel_divinity".to_string(), cd);
                        }
                        "sorcerer" | "feiticeiro" if new_level >= 2 => {
                            dnd.class_resources
                                .insert("sorcery_points".to_string(), new_level as i32);
                        }
                        "bard" | "bardo" => {
                            dnd.class_resources
                                .insert("bardic_inspiration".to_string(), cha_mod.max(1));
                        }
                        "druid" | "druida" if new_level >= 2 => {
                            dnd.class_resources.insert(
                                "wild_shape".to_string(),
                                if new_level >= 20 { 255 } else { 2 },
                            );
                        }
                        _ => {}
                    }
                }
            }

            let slots_snapshot = player
                .dnd_stats
                .as_ref()
                .map(|d| (d.spell_slots_total.clone(), d.spell_slots_used.clone()));

            if let Some(fs) = player.custom_flags.get_mut("full_sheet") {
                if let Some(obj) = fs.as_object_mut() {
                    obj.insert("experiencePoints".to_string(), json!(new_xp));
                    obj.insert("level".to_string(), json!(new_level));
                    obj.insert("proficiencyBonus".to_string(), json!(new_prof));
                    if let Some(new_max) = updated_max_hp {
                        if let Some(vitals) = obj.get_mut("vitals").and_then(|v| v.as_object_mut()) {
                            vitals.insert("hpMax".to_string(), json!(new_max));
                            if let Some(cur) = updated_cur_hp {
                                vitals.insert("hpCurrent".to_string(), json!(cur));
                            }
                        }
                    }
                    if let Some((ref tot, ref used)) = slots_snapshot {
                        if !tot.is_empty() {
                            let mut lvl_map = serde_json::Map::new();
                            for (&lvl, &max_s) in tot {
                                let u = used.get(&lvl).copied().unwrap_or(0);
                                lvl_map.insert(
                                    lvl.to_string(),
                                    json!({ "total": max_s, "used": u }),
                                );
                            }
                            obj.insert("spellSlots".to_string(), json!({ "levels": lvl_map }));
                        }
                    }
                }
            }

            if gained_levels > 0 {
                if let Some(new_max) = updated_max_hp {
                    if let Some(sp) = scene
                        .participants
                        .iter_mut()
                        .find(|p| p.id == player.id || p.name.eq_ignore_ascii_case(&player.name))
                    {
                        sp.max_hp = new_max;
                        if sp.current_hp > 0 {
                            sp.current_hp = (sp.current_hp + hp_gain_total).min(new_max);
                        }
                    }
                }
            }

            let _ = entity_store.save_player_entity(&player);
            println!(
                ">>> [XP D&D 5E] Concedido +{} XP para {} (Total: {} XP, Nível: {})",
                xp_per_hero, player.name, new_xp, new_level
            );
        }

        scene.xp_awarded = true;
        scene.total_xp_awarded = total_xp;
        (total_xp, xp_per_hero)
    }

    /// Calcula e concede XP narrativo moderado ao concluir marcos/objetivos sem combate (ex: modo roleplay)
    pub fn award_narrative_xp(
        scene: &mut LivingScene,
        entity_store: &EntityStore,
        act_number: u32,
    ) -> (u32, u32) {
        if scene.xp_awarded {
            return (scene.total_xp_awarded, 0);
        }
        let num_players = scene
            .participants
            .iter()
            .filter(|p| p.is_player)
            .count()
            .max(1) as u32;
        let total_xp = 50 * act_number.max(1) * num_players;
        Self::grant_xp_to_party(scene, entity_store, total_xp)
    }

    /// Calcula e concede XP do D&D 5e para os heróis da comitiva ao derrotar monstros
    pub fn award_combat_xp(
        scene: &mut LivingScene,
        entity_store: &EntityStore,
    ) -> (u32, u32) {
        if scene.xp_awarded {
            return (scene.total_xp_awarded, 0);
        }

        // Calcula XP total de todos os inimigos hostis da cena
        let mut total_xp: u32 = 0;
        for p in &scene.participants {
            if !p.is_player && p.is_hostile {
                let name_lower = p.name.to_lowercase();
                let xp_val = if name_lower.contains("chefe")
                    || name_lower.contains("lider")
                    || name_lower.contains("líder")
                    || name_lower.contains("boss")
                    || name_lower.contains("comandante")
                    || p.max_hp >= 20
                {
                    200 // Mini-chefe / Desafio 1 (D&D 5e: 200 XP)
                } else if name_lower.contains("batedor")
                    || name_lower.contains("scout")
                    || name_lower.contains("cão")
                    || name_lower.contains("cao")
                    || name_lower.contains("kobold")
                    || name_lower.contains("goblin")
                {
                    50 // Lacaio / Desafio 1/4 (D&D 5e: 50 XP)
                } else {
                    100 // Monstro padrão / Desafio 1/2 (D&D 5e: 100 XP)
                };
                total_xp = total_xp.saturating_add(xp_val);
            }
        }

        if total_xp == 0 {
            total_xp = 50; // Fallback mínimo por vitória
        }

        Self::grant_xp_to_party(scene, entity_store, total_xp)
    }

    fn trigger_opportunity_attacks_on_npc_move(
        scene: &mut LivingScene,
        mover_idx: usize,
        start_pos: (f64, f64),
        end_pos: (f64, f64),
        entity_store: &EntityStore,
        combat_logs: &mut Vec<String>,
        enemy_turns_json: &mut Vec<Value>,
    ) {
        let moved_dist =
            ((end_pos.0 - start_pos.0).powi(2) + (end_pos.1 - start_pos.1).powi(2)).sqrt();
        if moved_dist <= 0.5
            || scene.participants[mover_idx].has_condition("Disengaging")
            || scene.participants[mover_idx].is_dead
            || scene.participants[mover_idx].current_hp <= 0
        {
            return;
        }

        let mover_is_hostile = scene.participants[mover_idx].is_hostile;
        let mover_name = scene.participants[mover_idx].name.clone();
        let mover_id = scene.participants[mover_idx].id.clone();
        let mover_ac = scene.participants[mover_idx].effective_armor_class().max(10);
        let mover_raging = scene.participants[mover_idx].has_condition("Raging");
        let mover_petrified = scene.participants[mover_idx].has_condition("Petrified");

        let buildings = scene
            .map_blueprint
            .as_ref()
            .map(|bp| bp.buildings.as_slice())
            .unwrap_or(&[]);
        let cover_obstacles = crate::map::visibility::scene_to_cover_obstacles(&scene.obstacles, buildings);

        let mut reactor_indices: Vec<usize> = Vec::new();
        for (i, r) in scene.participants.iter().enumerate() {
            if i == mover_idx
                || r.is_hostile == mover_is_hostile
                || r.is_dead
                || r.current_hp <= 0
                || r.actions_budget.reaction_used
                || r.has_condition("Paralyzed")
                || r.has_condition("Stunned")
                || r.has_condition("Unconscious")
                || r.has_condition("Incapacitated")
                || r.has_condition("Petrified")
                || r.has_condition("Surprised")
                || r.has_condition("Blinded")
            {
                continue;
            }
            if let Some((rx, ry)) = r.position {
                let d_start = ((rx - start_pos.0).powi(2) + (ry - start_pos.1).powi(2)).sqrt();
                let d_end = ((rx - end_pos.0).powi(2) + (ry - end_pos.1).powi(2)).sqrt();
                let has_los = crate::rules::combat::cover::has_line_of_sight_obstacles(
                    (rx, ry),
                    start_pos,
                    &cover_obstacles,
                );
                if d_start <= 6.5 && d_end > 6.5 && has_los {
                    reactor_indices.push(i);
                }
            }
        }

        for r_idx in reactor_indices {
            if scene.participants[mover_idx].is_dead || scene.participants[mover_idx].current_hp <= 0 {
                break;
            }
            scene.participants[r_idx].actions_budget.reaction_used = true;
            let r_name = scene.participants[r_idx].name.clone();
            let r_id = scene.participants[r_idx].id.clone();
            let r_is_player = scene.participants[r_idx].is_player;
            let r_is_raging = scene.participants[r_idx].has_condition("Raging");

            let (mod_hit, dmg_stat, die_sides, rage_bonus) = if r_is_player {
                let (r_ent, _, r_class, r_lvl) = RulesResolver::hydrate_entity(
                    &r_name,
                    Some(&r_id),
                    Some(entity_store),
                    Some(scene),
                );
                let str_m = r_ent
                    .effective_ability_score(crate::rules::character::attributes::Ability::Strength)
                    .modifier() as i32;
                let dex_m = r_ent
                    .effective_ability_score(crate::rules::character::attributes::Ability::Dexterity)
                    .modifier() as i32;
                let use_dex = (r_class == "rogue" || r_class == "ladino" || r_class == "monk" || r_class == "monge")
                    && dex_m > str_m;
                let stat_m = if use_dex { dex_m } else { str_m };
                let die = match r_class.as_str() {
                    "barbarian" | "barbaro" => 12,
                    "rogue" | "ladino" => 6,
                    "monk" | "monge" => crate::rules::character::class::srd_martial_arts_die(r_lvl) as i32,
                    "wizard" | "mago" | "sorcerer" | "feiticeiro" => 4,
                    _ => 8,
                };
                let rb = if r_is_raging && !use_dex && !r_ent.is_wearing_heavy_armor() {
                    crate::rules::character::class::srd_rage_bonus(r_lvl)
                } else {
                    0
                };
                (stat_m + r_ent.proficiency_bonus(), stat_m, die, rb)
            } else {
                (4, 2, 6, 0)
            };

            let d20 = crate::dice::roll_die(20);
            let total = d20 + mod_hit;
            let is_crit = d20 == 20;
            let is_hit = d20 != 1 && (is_crit || total >= mover_ac);
            let raw_dmg = if is_hit {
                let dice = if is_crit {
                    crate::dice::roll_die(die_sides) + crate::dice::roll_die(die_sides)
                } else {
                    crate::dice::roll_die(die_sides)
                };
                (dice + dmg_stat + rage_bonus).max(1)
            } else {
                0
            };
            let mut dmg = if is_hit && (mover_raging || mover_petrified) {
                raw_dmg / 2
            } else {
                raw_dmg
            };
            if is_hit && scene.participants[mover_idx].has_condition("UncannyDodgeReady") {
                dmg /= 2;
                scene.participants[mover_idx].remove_condition("UncannyDodgeReady");
            }

            if is_hit {
                let m = &mut scene.participants[mover_idx];
                let prev_hp = m.current_hp;
                let (_abs, ws_res) = m.apply_damage_with_wild_shape(dmg);
                if m.current_hp <= 0 {
                    m.current_hp = 0;
                    m.clear_concentration();
                    m.remove_condition("Raging");
                    if m.is_player {
                        if ws_res.overflow_damage - prev_hp >= m.max_hp.max(1) {
                            m.is_dead = true;
                        } else {
                            m.add_condition("Unconscious");
                        }
                    } else {
                        m.is_dead = true;
                    }
                }
                let m_cur = m.current_hp;
                if let Ok(Some(mut w_sheet)) = entity_store.get_world_entity(&mover_id) {
                    if let Some(ref mut dnd) = w_sheet.dnd_stats {
                        dnd.current_hp = m_cur;
                    }
                    let _ = entity_store.save_world_entity(&w_sheet);
                }
            }

            let m_cur = scene.participants[mover_idx].current_hp;
            let m_max = scene.participants[mover_idx].max_hp.max(1);
            let m_dead = scene.participants[mover_idx].is_dead;
            let log_line = if is_hit {
                format!(
                    "⚡ [ATAQUE DE OPORTUNIDADE] {} interceptou a retirada de {}: d20={}+{} ({}) vs CA {} => ACERTO (-{} PV, restam {}/{} PV){}",
                    r_name,
                    mover_name,
                    d20,
                    mod_hit,
                    total,
                    mover_ac,
                    dmg,
                    m_cur,
                    m_max,
                    if m_dead { " — 💀 ABATIDO!" } else { "" }
                )
            } else {
                format!(
                    "⚡ [ATAQUE DE OPORTUNIDADE] {} tentou interceptar {}: d20={}+{} ({}) vs CA {} => ERROU!",
                    r_name, mover_name, d20, mod_hit, total, mover_ac
                )
            };
            combat_logs.push(log_line);
            enemy_turns_json.push(json!({
                "action": "opportunity_attack",
                "actor_id": r_id,
                "actor": r_name,
                "target_id": mover_id,
                "target": mover_name,
                "d20_roll": d20,
                "modifier": mod_hit,
                "total_to_hit": total,
                "target_ac": mover_ac,
                "is_hit": is_hit,
                "is_critical": is_crit,
                "damage": dmg,
                "target_hp_remaining": m_cur,
                "target_killed": m_dead
            }));
        }
    }

    /// Avança para o próximo jogador vivo na ordem de iniciativa, executando ataques reais e movimentação de todos os NPCs/inimigos entre eles
    pub fn advance_to_next_player_and_run_npcs(
        scene: &mut LivingScene,
        entity_store: &EntityStore,
    ) -> (Vec<String>, Vec<Value>, bool) {
        use rand::Rng;
        let mut combat_logs = Vec::new();
        let mut enemy_turns_json = Vec::new();
        let mut victory_achieved = false;

        if scene.participants.is_empty() {
            return (combat_logs, enemy_turns_json, victory_achieved);
        }

        let any_live_player = scene
            .participants
            .iter()
            .any(|p| p.is_player && !p.is_dead && p.current_hp > 0);
        if !any_live_player {
            scene.in_combat = false;
            return (combat_logs, enemy_turns_json, victory_achieved);
        }

        let prev_idx = scene.current_participant_index;
        let len = scene.participants.len();
        let max_steps = len * 2;
        let mut rng = rand::thread_rng();
        let mut targeted_this_round: std::collections::HashMap<usize, usize> = std::collections::HashMap::new();

        for step in 0..max_steps {
            if step == 0 {
                if let Some(prev) = scene.participants.get_mut(prev_idx) {
                    prev.remove_condition("Surprised");
                }
            }

            scene.current_participant_index += 1;
            if scene.current_participant_index >= len {
                scene.current_participant_index = 0;
                scene.round_number += 1;
                targeted_this_round.clear();
            }

            let idx = scene.current_participant_index;
            if scene.participants[idx].is_dead
                || (!scene.participants[idx].is_player && scene.participants[idx].current_hp <= 0)
            {
                continue;
            }

            if scene.participants[idx].is_player {
                // Reações e orçamento resetam apenas no início do turno da própria criatura (SRD 5.1)
                scene.participants[idx].reset_turn_state();

                if scene.participants[idx].current_hp == 0 && !scene.participants[idx].is_dead {
                    let p_id = scene.participants[idx].id.clone();
                    let p_name = scene.participants[idx].name.clone();
                    if !scene.participants[idx].has_condition("Stabilized") {
                        let roll = crate::dice::roll_die(20);
                        if roll == 20 {
                            scene.participants[idx].current_hp = 1;
                            scene.participants[idx].remove_condition("Unconscious");
                            scene.participants[idx].clear_death_saves();
                            Self::sync_player_hp_to_store(entity_store, &p_id, &p_name, 1);
                            combat_logs.push(format!(
                                "✨ [DEATH SAVE] {} tirou 20 Natural e voltou à consciência com 1 PV!",
                                p_name
                            ));
                            break;
                        } else {
                            let (mut succ, mut fail) = scene.participants[idx].death_save_counts();
                            if roll == 1 {
                                fail = fail.saturating_add(2);
                            } else if roll >= 10 {
                                succ = succ.saturating_add(1);
                            } else {
                                fail = fail.saturating_add(1);
                            }
                            if fail >= 3 {
                                scene.participants[idx].is_dead = true;
                                scene.participants[idx].set_death_save_counts(succ, 3);
                                scene.participants[idx].clear_concentration();
                                scene.participants[idx].remove_condition("Raging");
                                Self::sync_player_hp_to_store(entity_store, &p_id, &p_name, 0);
                                combat_logs.push(format!(
                                    "💀 [DEATH SAVE] {} rolou d20={} (3 falhas acumuladas) e faleceu!",
                                    p_name, roll
                                ));
                                if !scene
                                    .participants
                                    .iter()
                                    .any(|p| p.is_player && !p.is_dead && p.current_hp > 0)
                                {
                                    scene.in_combat = false;
                                    break;
                                }
                                continue;
                            } else if succ >= 3 {
                                scene.participants[idx].clear_death_saves();
                                scene.participants[idx].add_condition("Stabilized");
                                combat_logs.push(format!(
                                    "🩹 [DEATH SAVE] {} rolou d20={} (3 sucessos) e está estabilizado em 0 PV!",
                                    p_name, roll
                                ));
                            } else {
                                scene.participants[idx].set_death_save_counts(succ, fail);
                                combat_logs.push(format!(
                                    "🎲 [DEATH SAVE] {}: d20={} (Sucessos: {}/3, Falhas: {}/3)",
                                    p_name, roll, succ, fail
                                ));
                            }
                        }
                    }
                    // Jogador continua inconsciente/estabilizado a 0 PV -> passa para o próximo participante
                    if scene.participants[idx].current_hp <= 0 {
                        continue;
                    }
                }
                break;
            }

            // Participante atual é um NPC vivo (!is_player && !is_dead)
            if !scene.in_combat || !scene.has_live_hostiles() {
                continue;
            }

            if scene.participants[idx].has_condition("Surprised") {
                scene.participants[idx].remove_condition("Surprised");
                combat_logs.push(format!(
                    "⚡ [SURPRESA] {} estava surpreendido e perde seu 1º turno!",
                    scene.participants[idx].name
                ));
                continue;
            }

            scene.participants[idx].reset_turn_state();

            if scene.participants[idx].has_condition("Paralyzed")
                || scene.participants[idx].has_condition("Stunned")
                || scene.participants[idx].has_condition("Unconscious")
                || scene.participants[idx].has_condition("Incapacitated")
                || scene.participants[idx].has_condition("Petrified")
            {
                combat_logs.push(format!(
                    "💫 [INCAPACITADO] {} está incapacitado e não pode agir neste turno.",
                    scene.participants[idx].name
                ));
                continue;
            }

            let is_hostile = scene.participants[idx].is_hostile;
            let npc_id = scene.participants[idx].id.clone();
            let npc_name = scene.participants[idx].name.clone();
            let (npc_x, npc_y) = scene.participants[idx].position.unwrap_or((45.0, 20.0));
            let npc_disadv = scene.participants[idx].has_condition("Blinded")
                || scene.participants[idx].has_condition("Poisoned")
                || scene.participants[idx].has_condition("Frightened")
                || scene.participants[idx].has_condition("Prone")
                || scene.participants[idx].has_condition("Restrained");

            if is_hostile {
                let any_visible = scene.participants.iter().enumerate().any(|(i, p)| {
                    i != idx
                        && p.is_player
                        && !p.is_dead
                        && p.current_hp > 0
                        && !p.has_condition("Hidden")
                });
                let mut candidates: Vec<(usize, f64)> = scene
                    .participants
                    .iter()
                    .enumerate()
                    .filter(|(i, p)| {
                        *i != idx
                            && p.is_player
                            && !p.is_dead
                            && p.current_hp > 0
                            && (!any_visible || !p.has_condition("Hidden"))
                    })
                    .map(|(i, p)| {
                        let (px, py) = p.position.unwrap_or((10.0, 20.0));
                        let dx = px - npc_x;
                        let dy = py - npc_y;
                        let dist_sq = dx * dx + dy * dy;
                        let times_targeted = targeted_this_round.get(&i).copied().unwrap_or(0);
                        let is_melee = dist_sq <= 36.0;
                        let focus_penalty = if is_melee {
                            times_targeted as f64 * 60.0
                        } else {
                            times_targeted as f64 * 200.0
                        };
                        (i, dist_sq + focus_penalty)
                    })
                    .collect();

                candidates.sort_by(|(_, score_a), (_, score_b)| {
                    score_a.partial_cmp(score_b).unwrap_or(std::cmp::Ordering::Equal)
                });
                let target_idx_opt = candidates.first().map(|(i, _)| *i);

                if let Some(target_idx) = target_idx_opt {
                    *targeted_this_round.entry(target_idx).or_insert(0) += 1;
                    let (px, py) = scene.participants[target_idx].position.unwrap_or((10.0, 20.0));
                    let dx = px - npc_x;
                    let dy = py - npc_y;
                    let dist = (dx * dx + dy * dy).sqrt();
                    let npc_cant_move = scene.participants[idx].has_condition("Grappled")
                        || scene.participants[idx].has_condition("Restrained")
                        || scene.participants[idx].has_condition("Petrified");
                    let (new_x, new_y) = if dist > 5.0 && !npc_cant_move {
                        let max_step = (scene.participants[idx].actions_budget.base_speed_ft as f64).max(10.0);
                        let step = max_step.min((dist - 5.0).max(5.0));
                        let max_gx = (scene.grid_cols.unwrap_or(24) * 5) as f64 - 5.0;
                        let max_gy = (scene.grid_rows.unwrap_or(16) * 5) as f64 - 5.0;
                        (
                            ((npc_x + (dx / dist) * step).clamp(0.0, max_gx) / 5.0).round() * 5.0,
                            ((npc_y + (dy / dist) * step).clamp(0.0, max_gy) / 5.0).round() * 5.0,
                        )
                    } else {
                        (npc_x, npc_y)
                    };

                    if (new_x - npc_x).abs() > 0.1 || (new_y - npc_y).abs() > 0.1 {
                        Self::trigger_opportunity_attacks_on_npc_move(
                            scene,
                            idx,
                            (npc_x, npc_y),
                            (new_x, new_y),
                            entity_store,
                            &mut combat_logs,
                            &mut enemy_turns_json,
                        );
                        if scene.participants[idx].is_dead || scene.participants[idx].current_hp <= 0 {
                            if Self::check_and_apply_combat_victory(scene) {
                                victory_achieved = true;
                            }
                            continue;
                        }
                    }

                    scene.participants[idx].position = Some((new_x, new_y));
                    scene.participants[idx].actions_budget.action_used = true;

                    let npc_low = npc_name.to_lowercase();
                    let is_batedor_or_minion = npc_low.contains("batedor")
                        || npc_low.contains("scout")
                        || npc_low.contains("cão")
                        || npc_low.contains("cao")
                        || npc_low.contains("kobold");
                    let is_bps_damage = !["espectro", "wraith", "elemental", "fogo", "gelo", "mago", "sombra", "dragão", "dragao"]
                        .iter()
                        .any(|kw| npc_low.contains(kw));

                    let final_dist = ((px - new_x).powi(2) + (py - new_y).powi(2)).sqrt();
                    let is_melee_attack = final_dist <= 6.5;

                    let target_is_dodging = scene.participants[target_idx].has_condition("Dodging");
                    let target_is_raging = scene.participants[target_idx].has_condition("Raging");
                    let target_is_petrified = scene.participants[target_idx].has_condition("Petrified");
                    let target_is_prone = scene.participants[target_idx].has_condition("Prone");
                    let target_is_invisible = scene.participants[target_idx].has_condition("Invisible");
                    let target_paralyzed = scene.participants[target_idx].has_condition("Paralyzed")
                        || scene.participants[target_idx].has_condition("Unconscious")
                        || target_is_petrified;
                    let target_grants_adv = target_paralyzed
                        || scene.participants[target_idx].has_condition("Blinded")
                        || scene.participants[target_idx].has_condition("Stunned")
                        || scene.participants[target_idx].has_condition("Restrained")
                        || (target_is_prone && is_melee_attack);
                    let npc_has_disadv = target_is_dodging
                        || npc_disadv
                        || (target_is_prone && !is_melee_attack)
                        || target_is_invisible;

                    let final_npc_mode = crate::rules::checks::resolve_check_mode(
                        crate::dice::DiceMode::Normal,
                        target_grants_adv,
                        npc_has_disadv,
                    );

                    let d20: i32 = match final_npc_mode {
                        crate::dice::DiceMode::Advantage => {
                            crate::dice::roll_die(20).max(crate::dice::roll_die(20))
                        }
                        crate::dice::DiceMode::Disadvantage => {
                            crate::dice::roll_die(20).min(crate::dice::roll_die(20))
                        }
                        crate::dice::DiceMode::Normal => crate::dice::roll_die(20),
                    };
                    let atk_bonus: i32 = if is_batedor_or_minion { 3 } else { 4 };
                    let total = d20 + atk_bonus;
                    let target_ac = scene.participants[target_idx].effective_armor_class().max(10);
                    let mut is_crit = d20 == 20;
                    let is_hit = d20 != 1 && (is_crit || total >= target_ac);
                    if is_hit && target_paralyzed && is_melee_attack {
                        is_crit = true;
                    }

                    let raw_dmg = if is_hit {
                        if is_batedor_or_minion {
                            let dice = if is_crit {
                                crate::dice::roll_die(4) + crate::dice::roll_die(4)
                            } else {
                                crate::dice::roll_die(4)
                            };
                            (dice + 1).max(1)
                        } else {
                            let dice = if is_crit {
                                crate::dice::roll_die(6) + crate::dice::roll_die(6)
                            } else {
                                crate::dice::roll_die(6)
                            };
                            (dice + 1).max(1)
                        }
                    } else {
                        0
                    };

                    let t_id_pre = scene.participants[target_idx].id.clone();
                    let t_name_pre = scene.participants[target_idx].name.clone();
                    let (mut target_ent, _, _, _) = RulesResolver::hydrate_entity(
                        &t_name_pre,
                        Some(&t_id_pre),
                        Some(entity_store),
                        Some(scene),
                    );
                    let rage_applies =
                        target_is_raging && is_bps_damage && !target_ent.is_wearing_heavy_armor();

                    let mut dmg = if is_hit && (rage_applies || target_is_petrified) {
                        raw_dmg / 2
                    } else {
                        raw_dmg
                    };
                    let mut uncanny_applied = false;
                    if is_hit && scene.participants[target_idx].has_condition("UncannyDodgeReady") {
                        dmg /= 2;
                        scene.participants[target_idx].remove_condition("UncannyDodgeReady");
                        uncanny_applied = true;
                    }

                    let target_player = &mut scene.participants[target_idx];
                    let mut conc_lost_note = String::new();
                    if is_hit {
                        let prev_hp = target_player.current_hp;
                        let max_hp = target_player.max_hp.max(1);
                        let (temp_abs, ws_res) = target_player.apply_damage_with_wild_shape(dmg);
                        let total_unabsorbed = (dmg - temp_abs).max(0);

                        if target_player.current_hp <= 0 {
                            if target_player.get_concentration().is_some() {
                                let conc_spell = target_player.get_concentration().unwrap_or_default();
                                target_player.clear_concentration();
                                conc_lost_note = format!(" [Concentração em {} perdida ao cair a 0 PV!]", conc_spell);
                            }
                            target_player.remove_condition("Raging");
                        } else if total_unabsorbed > 0 {
                            if let Some(conc_spell) = target_player.get_concentration() {
                                target_ent.active_concentration =
                                    Some(crate::rules::spells::spellcaster::ActiveConcentration {
                                        spell_name: conc_spell.clone(),
                                        spell_level: 1,
                                    });
                                target_ent.current_hp = target_player.current_hp.max(1);
                                if let Some(res) =
                                    target_ent.check_concentration_on_damage(total_unabsorbed, false)
                                {
                                    if res.is_success == Some(false) {
                                        target_player.clear_concentration();
                                        conc_lost_note = format!(
                                            " [Concentração em {} perdida! ({} vs CD {})]",
                                            conc_spell,
                                            res.roll_result.total,
                                            res.dc.unwrap_or(10)
                                        );
                                    }
                                }
                            }
                        }

                        if prev_hp == 0 && ws_res.overflow_damage > 0 && target_player.is_player {
                            let (succ, mut fail) = target_player.death_save_counts();
                            fail = fail.saturating_add(if is_crit { 2 } else { 1 });
                            if fail >= 3 || ws_res.overflow_damage >= max_hp {
                                target_player.is_dead = true;
                                target_player.set_death_save_counts(succ, 3);
                            } else {
                                target_player.set_death_save_counts(succ, fail);
                            }
                        } else if target_player.current_hp <= 0 && ws_res.overflow_damage > 0 {
                            target_player.current_hp = 0;
                            if target_player.is_player && (ws_res.overflow_damage - prev_hp) < max_hp {
                                target_player.add_condition("Unconscious");
                            } else {
                                target_player.is_dead = true;
                            }
                        }
                    }

                    let t_id = target_player.id.clone();
                    let t_name = target_player.name.clone();
                    let t_cur_hp = target_player.current_hp;
                    let t_max_hp = target_player.max_hp.max(1);

                    if is_hit && target_player.is_player {
                        Self::sync_player_hp_to_store(entity_store, &t_id, &t_name, t_cur_hp);
                    }

                    let rage_note = if is_hit && rage_applies {
                        " [Resistido pela Fúria]"
                    } else {
                        ""
                    };
                    let uncanny_note = if uncanny_applied {
                        " [Esquiva Sobrenatural]"
                    } else {
                        ""
                    };
                    let dodge_note = if target_is_dodging { " [Esquiva]" } else { "" };

                    let log_line = if is_hit {
                        format!(
                            "⚔️ [ATAQUE INIMIGO] {} avançou para ({}ft, {}ft) e atacou {}{}: d20={}+{} ({}) vs CA {} => ACERTO (-{} PV{}{}, restam {}/{} PV){}",
                            npc_name, new_x, new_y, t_name, dodge_note, d20, atk_bonus, total, target_ac, dmg, rage_note, uncanny_note, t_cur_hp, t_max_hp, conc_lost_note
                        )
                    } else {
                        format!(
                            "⚔️ [ATAQUE INIMIGO] {} avançou para ({}ft, {}ft) e atacou {}{}: d20={}+{} ({}) vs CA {} => ERROU! (restam {}/{} PV)",
                            npc_name, new_x, new_y, t_name, dodge_note, d20, atk_bonus, total, target_ac, t_cur_hp, t_max_hp
                        )
                    };

                    combat_logs.push(log_line);
                    enemy_turns_json.push(json!({
                        "actor_id": npc_id,
                        "actor": npc_name,
                        "is_hostile": true,
                        "target_id": t_id,
                        "target": t_name,
                        "moved_to": [new_x, new_y],
                        "d20_roll": d20,
                        "modifier": atk_bonus,
                        "total_to_hit": total,
                        "target_ac": target_ac,
                        "is_hit": is_hit,
                        "is_critical": is_crit,
                        "damage": dmg,
                        "target_hp_remaining": t_cur_hp,
                        "target_max_hp": t_max_hp
                    }));

                    if !scene
                        .participants
                        .iter()
                        .any(|p| p.is_player && !p.is_dead && p.current_hp > 0)
                    {
                        scene.in_combat = false;
                        break;
                    }
                }
            } else {
                // NPC Aliado (somente papel Aliado, não civis/neutros): ataca um inimigo hostil vivo se houver
                let is_combat_ally = scene.participants[idx]
                    .token_role
                    .as_deref()
                    .map(|r| r.eq_ignore_ascii_case("Aliado"))
                    .unwrap_or(false)
                    || crate::api::helpers::is_ally_npc_name(&npc_name);
                if !is_combat_ally {
                    continue;
                }
                let enemy_idx_opt = scene
                    .participants
                    .iter()
                    .enumerate()
                    .filter(|(_, p)| !p.is_player && p.is_hostile && !p.is_dead && p.current_hp > 0)
                    .min_by(|(_, a), (_, b)| {
                        let (ax, ay) = a.position.unwrap_or((45.0, 20.0));
                        let (bx, by) = b.position.unwrap_or((45.0, 20.0));
                        let da = (ax - npc_x).powi(2) + (ay - npc_y).powi(2);
                        let db = (bx - npc_x).powi(2) + (by - npc_y).powi(2);
                        da.partial_cmp(&db).unwrap_or(std::cmp::Ordering::Equal)
                    })
                    .map(|(i, _)| i);

                if let Some(enemy_idx) = enemy_idx_opt {
                    let (ex, ey) = scene.participants[enemy_idx].position.unwrap_or((45.0, 20.0));
                    let dx = ex - npc_x;
                    let dy = ey - npc_y;
                    let dist = (dx * dx + dy * dy).sqrt();
                    let npc_cant_move = scene.participants[idx].has_condition("Grappled")
                        || scene.participants[idx].has_condition("Restrained")
                        || scene.participants[idx].has_condition("Petrified");
                    let (new_x, new_y) = if dist > 10.0 && !npc_cant_move {
                        let step = 10.0_f64.min(dist - 5.0);
                        (
                            ((npc_x + (dx / dist) * step).clamp(2.0, 58.0) * 10.0).round() / 10.0,
                            ((npc_y + (dy / dist) * step).clamp(2.0, 38.0) * 10.0).round() / 10.0,
                        )
                    } else {
                        (npc_x, npc_y)
                    };
                    if (new_x - npc_x).abs() > 0.1 || (new_y - npc_y).abs() > 0.1 {
                        Self::trigger_opportunity_attacks_on_npc_move(
                            scene,
                            idx,
                            (npc_x, npc_y),
                            (new_x, new_y),
                            entity_store,
                            &mut combat_logs,
                            &mut enemy_turns_json,
                        );
                        if scene.participants[idx].is_dead || scene.participants[idx].current_hp <= 0 {
                            continue;
                        }
                    }
                    scene.participants[idx].position = Some((new_x, new_y));
                    scene.participants[idx].actions_budget.action_used = true;

                    let d20: i32 = rng.gen_range(1..=20);
                    let atk_bonus: i32 = 5;
                    let total = d20 + atk_bonus;
                    let is_crit = d20 == 20;
                    let enemy_ac = scene.participants[enemy_idx].effective_armor_class().max(12);
                    let is_hit = d20 != 1 && (is_crit || total >= enemy_ac);

                    let dmg = if is_hit {
                        let dice = if is_crit {
                            rng.gen_range(1..=8) + rng.gen_range(1..=8)
                        } else {
                            rng.gen_range(1..=8)
                        };
                        (dice + 3).max(1)
                    } else {
                        0
                    };

                    let enemy_p = &mut scene.participants[enemy_idx];
                    if is_hit {
                        enemy_p.current_hp = (enemy_p.current_hp - dmg).max(0);
                        if enemy_p.current_hp <= 0 {
                            enemy_p.current_hp = 0;
                            enemy_p.is_dead = true;
                        }
                    }

                    let e_id = enemy_p.id.clone();
                    let e_name = enemy_p.name.clone();
                    let e_cur_hp = enemy_p.current_hp;
                    let e_max_hp = enemy_p.max_hp.max(1);
                    let e_dead = enemy_p.is_dead;

                    if is_hit {
                        if let Ok(Some(mut w_sheet)) = entity_store.get_world_entity(&e_id) {
                            if let Some(ref mut dnd) = w_sheet.dnd_stats {
                                dnd.current_hp = e_cur_hp;
                            }
                            let _ = entity_store.save_world_entity(&w_sheet);
                        }
                    }

                    let killed_tag = if e_dead { " — 💀 ABATIDO!" } else { "" };
                    let log_line = if is_hit {
                        format!(
                            "🏹 [ATAQUE ALIADO] {} atacou {}: d20={}+5 ({}) vs CA {} => ACERTO (-{} PV, restam {}/{} PV{})",
                            npc_name, e_name, d20, total, enemy_ac, dmg, e_cur_hp, e_max_hp, killed_tag
                        )
                    } else {
                        format!(
                            "🏹 [ATAQUE ALIADO] {} atacou {}: d20={}+5 ({}) vs CA {} => ERROU! (restam {}/{} PV)",
                            npc_name, e_name, d20, total, enemy_ac, e_cur_hp, e_max_hp
                        )
                    };

                    combat_logs.push(log_line);
                    enemy_turns_json.push(json!({
                        "actor_id": npc_id,
                        "actor": npc_name,
                        "is_hostile": false,
                        "target_id": e_id,
                        "target": e_name,
                        "moved_to": [new_x, new_y],
                        "d20_roll": d20,
                        "modifier": atk_bonus,
                        "total_to_hit": total,
                        "target_ac": enemy_ac,
                        "is_hit": is_hit,
                        "is_critical": is_crit,
                        "damage": dmg,
                        "target_hp_remaining": e_cur_hp,
                        "target_max_hp": e_max_hp,
                        "target_killed": e_dead
                    }));

                    if Self::check_and_apply_combat_victory(scene) {
                        victory_achieved = true;
                    }
                }
            }
        }

        (combat_logs, enemy_turns_json, victory_achieved)
    }

    /// Executa o turno do jogador dentro da Cena Viva com soberania das regras do D&D 5e e resposta ativa do ambiente
    pub async fn process_turn(
        &self,
        scene: &mut LivingScene,
        actor_id: &str,
        actor_name: &str,
        via_type: &str,
        player_input: &str,
        action_id: Option<&str>,
        state: &mut CampaignState,
        entity_store: &EntityStore,
    ) -> Result<EnvironmentTurnOutput, Box<dyn Error>> {
        self.process_turn_with_locale(
            scene,
            actor_id,
            actor_name,
            via_type,
            player_input,
            action_id,
            state,
            entity_store,
            None,
        )
        .await
    }

    /// Detecta intenção explícita de ataque por palavra-chave ou action_id do Cockpit
    pub fn has_explicit_attack_intent(action_id: Option<&str>, player_input: &str) -> bool {
        let aid = action_id.unwrap_or("").to_lowercase();
        if aid.contains("attack")
            || aid.contains("strike")
            || aid.contains("smite")
            || aid.contains("javelin")
            || aid.contains("greataxe")
            || aid.contains("reckless")
            || aid.contains("cantrip")
            || aid.contains("spell")
            || aid.contains("fire_bolt")
            || aid.contains("magic_missile")
            || aid.contains("sacred_flame")
            || aid.contains("eldritch")
            || aid.contains("chromatic")
        {
            return true;
        }
        let lower = player_input.to_lowercase();
        lower.contains("ataco")
            || lower.contains("ataque")
            || lower.contains("atacar")
            || lower.contains("golpe")
            || lower.contains("golpeio")
            || lower.contains("disparo")
            || lower.contains("espada")
            || lower.contains("machado")
            || lower.contains("azagaia")
            || lower.contains("adaga")
            || lower.contains("martelo")
            || lower.contains("arco")
            || lower.contains("rapier")
            || lower.contains("rapieira")
            || lower.contains("arremesso")
            || lower.contains("raio de fogo")
            || lower.contains("rajada mística")
            || lower.contains("mísseis mágicos")
            || lower.contains("chama sagrada")
            || lower.contains("produzir chama")
            || lower.contains("orbe cromático")
            || lower.contains("zombaria perversa")
    }

    /// Determina se a ação solicitada consome Ação Bônus (em vez de Ação Principal)
    pub fn is_bonus_action_intent(
        action_id: Option<&str>,
        player_input: &str,
        scene: &LivingScene,
    ) -> bool {
        let act_id_lower = action_id.unwrap_or("").to_lowercase();
        let is_scen_bonus = action_id
            .and_then(|aid| {
                scene.scenario_options.iter().find(|opt| {
                    opt["id"].as_str().map(|id| id == aid).unwrap_or(false)
                })
            })
            .and_then(|opt| opt["actionCost"].as_str())
            .map(|cost| cost == "bonus_action")
            .unwrap_or(false);

        if is_scen_bonus
            || act_id_lower.contains("bonus")
            || act_id_lower == "scen_opt_3"
            || act_id_lower.contains("fortify")
            || act_id_lower.contains("cunning")
            || act_id_lower.contains("rage")
            || act_id_lower.contains("second_wind")
            || act_id_lower.contains("healing_word")
            || act_id_lower.contains("misty_step")
            || act_id_lower.contains("shield_of_faith")
            || act_id_lower.contains("spiritual_weapon")
            || act_id_lower.contains("hunter_mark")
            || act_id_lower.contains("shillelagh")
            || act_id_lower.contains("sanctuary")
            || act_id_lower == "hex"
            || act_id_lower
                .split(|c: char| !c.is_alphanumeric())
                .any(|tok| tok == "hex")
            || act_id_lower.contains("offhand")
        {
            return true;
        }

        // Texto livre só cai em Ação Bônus se não contiver verbo explícito de ataque principal
        let input_lower = player_input.to_lowercase();
        let explicit_attack = Self::has_explicit_attack_intent(None, player_input);
        if input_lower.contains("ação bônus")
            || input_lower.contains("acao bonus")
            || input_lower.contains("palavra curativa")
            || input_lower.contains("retomar o fôlego")
            || input_lower.contains("retomar o folego")
            || input_lower.contains("passo nebuloso")
            || input_lower.contains("escudo da fé")
            || input_lower.contains("escudo da fe")
            || input_lower.contains("shield of faith")
            || input_lower.contains("marca do caçador")
            || input_lower.contains("marca do cacador")
            || input_lower.contains("shillelagh")
            || input_lower.contains("santuário")
            || input_lower.contains("santuario")
            || (!explicit_attack
                && input_lower
                    .split(|c: char| !c.is_alphanumeric())
                    .any(|tok| tok == "hex"))
            || input_lower.contains("mão secundária")
            || input_lower.contains("mao secundaria")
        {
            return true;
        }

        !explicit_attack
            && (input_lower.contains("astúcia")
                || input_lower.contains("astucia")
                || input_lower.contains("ativar fúria")
                || input_lower.contains("ativar furia")
                || input_lower.contains("entro em fúria")
                || input_lower.contains("entro em furia"))
    }

    fn resolve_heal_target(
        scene: &LivingScene,
        actor_id: &str,
        actor_name: &str,
        player_input: &str,
    ) -> (String, String) {
        let input_low = player_input.to_lowercase();
        let explicit_ally = scene
            .participants
            .iter()
            .filter(|p| !p.is_hostile && !p.is_dead && p.id != actor_id)
            .find(|p| {
                let n = p.name.trim().to_lowercase();
                !n.is_empty() && input_low.contains(&n)
            });
        if let Some(ally) = explicit_ally {
            return (ally.id.clone(), ally.name.clone());
        }
        let explicit_self = !actor_name.trim().is_empty()
            && input_low.contains(&actor_name.trim().to_lowercase());
        if !explicit_self
            && (input_low.contains("aliado")
                || input_low.contains("companheiro")
                || input_low.contains("caído")
                || input_low.contains("caido")
                || input_low.contains("ally"))
        {
            if let Some(needy) = scene
                .participants
                .iter()
                .filter(|p| !p.is_hostile && !p.is_dead && p.id != actor_id)
                .min_by_key(|p| p.current_hp)
            {
                return (needy.id.clone(), needy.name.clone());
            }
        }
        (actor_id.to_string(), actor_name.to_string())
    }

    fn detect_off_script_intent(player_input: &str) -> Option<&'static str> {
        let low = player_input.to_lowercase();
        if low.contains("pacto")
            || low.contains("traiç")
            || low.contains("traic")
            || low.contains("suborn")
            || low.contains("acordo secreto")
            || low.contains("negoceio com o inimigo")
        {
            Some("pact_or_betrayal")
        } else if low.contains("tocha")
            || low.contains("incendi")
            || low.contains("queim")
            || low.contains("sabot")
            || low.contains("destr")
        {
            Some("sabotage")
        } else if low.contains("abaixo minhas armas")
            || low.contains("me rendo")
            || low.contains("render-me")
            || low.contains("junto-me")
        {
            Some("surrender_or_defection")
        } else if low.contains("recuso")
            || low.contains("direção oposta")
            || low.contains("direcao oposta")
            || low.contains("abandono a missão")
            || low.contains("abandono a missao")
        {
            Some("route_refusal")
        } else {
            None
        }
    }

    fn apply_twist_hook(
        rules_result: &mut Option<Value>,
        text_out: &mut String,
        off_script_tag: Option<&str>,
    ) {
        let mut applied_tag = false;
        if let Some(ref mut res) = rules_result {
            let d20 = res["d20_roll"].as_i64().unwrap_or(0);
            let is_crit = res["is_critical"].as_bool() == Some(true) || d20 == 20;
            let is_fumble = res["is_critical_fail"].as_bool() == Some(true) || d20 == 1;
            if is_crit {
                if let Some(obj) = res.as_object_mut() {
                    obj.insert(
                        "twist_hook".to_string(),
                        json!({ "trigger": "nat_20", "description": "Triunfo extraordinário na cena" }),
                    );
                }
                text_out.push_str(" 🌟 [REVIRAVOLTA CRÍTICA — 20 NATURAL]: O feito extraordinário abre uma vantagem tática ou revelação inesperada na cena!");
                applied_tag = true;
            } else if is_fumble {
                if let Some(obj) = res.as_object_mut() {
                    obj.insert(
                        "twist_hook".to_string(),
                        json!({ "trigger": "nat_1", "description": "Complicação imediata no cenário" }),
                    );
                }
                text_out.push_str(" 💥 [FALHA CRÍTICA — 1 NATURAL]: O revés gera uma complicação imediata no cenário (exposição tática, arma desequilibrada ou alerta inimigo)!");
                applied_tag = true;
            }
        }
        if let Some(tag) = off_script_tag {
            if let Some(ref mut res) = rules_result {
                if let Some(obj) = res.as_object_mut() {
                    obj.insert("off_script_twist".to_string(), json!(true));
                    if !applied_tag {
                        obj.insert(
                            "twist_hook".to_string(),
                            json!({ "trigger": "off_script", "kind": tag }),
                        );
                    }
                }
            } else {
                *rules_result = Some(json!({
                    "status": "success",
                    "action": "off_script_twist",
                    "off_script_twist": true,
                    "twist_hook": { "trigger": "off_script", "kind": tag },
                    "is_success": true
                }));
            }
            text_out.push_str(" 🔀 [DESVIO DE ROTEIRO DETECTADO]: A decisão inesperada altera a dinâmica da cena e força reação improvisada do mundo!");
        }
    }

    /// Executa o turno do jogador dentro da Cena Viva com instrução explícita de idioma (`locale`).
    #[allow(clippy::too_many_arguments)]
    pub async fn process_turn_with_locale(
        &self,
        scene: &mut LivingScene,
        actor_id: &str,
        actor_name: &str,
        via_type: &str,
        player_input: &str,
        action_id: Option<&str>,
        state: &mut CampaignState,
        entity_store: &EntityStore,
        locale: Option<&str>,
    ) -> Result<EnvironmentTurnOutput, Box<dyn Error>> {
        let lang_instruction = crate::llm::locale_instruction(locale);
        // 1. Coleta contexto das entidades do mundo presentes na cena e seus modificadores contra o ator
        let world_entities = entity_store.list_world_entities().unwrap_or_default();
        let dead_names_lower: std::collections::HashSet<String> = scene
            .participants
            .iter()
            .filter(|p| p.is_dead || p.current_hp <= 0)
            .map(|p| p.name.to_lowercase())
            .collect();
        let dead_participants_names: Vec<String> = scene
            .participants
            .iter()
            .filter(|p| p.is_dead || p.current_hp <= 0)
            .map(|p| format!("{} [MORTO / ABATIDO — NÃO PODE FALAR OU AGIR]", p.name))
            .collect();

        let mut entity_contexts = Vec::new();

        for ent in &world_entities {
            let (dc_adj, dice_mode) = ent.get_modifiers_against(actor_id);
            let recent_traumas: Vec<String> = ent
                .memory_impacts
                .iter()
                .rev()
                .take(2)
                .map(|m| format!("[Evento {}]: {}", m.source_event_id, m.psychological_impact))
                .collect();
            let is_dead_ent = dead_names_lower.contains(&ent.name.to_lowercase())
                || ent.dnd_stats.as_ref().map(|d| d.current_hp <= 0).unwrap_or(false);

            entity_contexts.push(json!({
                "id": ent.id,
                "name": ent.name,
                "type": format!("{:?}", ent.entity_type),
                "status": if is_dead_ent { "MORTO_OU_ABATIDO_PROIBIDO_AGIR_E_FALAR" } else { "VIVO" },
                "dc_adjustment_vs_player": dc_adj,
                "dice_mode_vs_player": dice_mode,
                "recent_memories": recent_traumas,
            }));
        }

        let objectives_json: Vec<Value> = scene
            .objectives
            .iter()
            .map(|o| {
                json!({
                    "id": o.id,
                    "description": o.description,
                    "completed": o.completed
                })
            })
            .collect();

        let campaign_premise = state
            .manifest
            .as_ref()
            .map(|m| m.premise.clone())
            .unwrap_or_default();
        let current_act_synopsis = state
            .manifest
            .as_ref()
            .and_then(|m| m.hidden_skeleton.current_act())
            .map(|a| a.synopsis.clone())
            .unwrap_or_default();

        // Coleta condições/homebrews persistentes dos jogadores e chefes customizados para surfacing no LLM
        let player_homebrews: Vec<String> = scene
            .participants
            .iter()
            .filter(|p| p.is_player)
            .flat_map(|p| {
                p.active_conditions
                    .iter()
                    .filter(|c| crate::rules::conditions::is_persistent_homebrew_tag(c))
                    .map(move |c| format!("{}: {}", p.name, c))
            })
            .collect();
        let homebrew_bosses_summary: Vec<String> = state
            .manifest
            .as_ref()
            .map(|m| {
                m.hidden_skeleton
                    .homebrew_bosses
                    .iter()
                    .filter_map(|b| {
                        b["name"]
                            .as_str()
                            .map(|n| format!("{} ({})", n, b["special_trait"].as_str().unwrap_or("Homebrew")))
                    })
                    .collect()
            })
            .unwrap_or_default();

        // 2. Identifica intenção determinística da ação ANTES de chamar o LLM (sem consumir orçamento antes da validação!)
        let act_id_lower = action_id.unwrap_or("").to_lowercase();
        let input_lower = player_input.to_lowercase();

        let is_wild_shape = !act_id_lower.contains("flee")
            && (act_id_lower.contains("wild_shape")
                || act_id_lower.contains("forma_selvagem")
                || input_lower.contains("forma selvagem")
                || input_lower.contains("wild shape"));

        let (actor_ent, actor_sheet_opt, _, _) =
            RulesResolver::hydrate_entity(actor_name, Some(actor_id), Some(entity_store), Some(scene));
        let is_moon_druid = actor_sheet_opt
            .as_ref()
            .and_then(|s| {
                s.custom_flags
                    .get("subclass")
                    .or_else(|| s.custom_flags.get("circle"))
                    .and_then(|v| v.as_str())
            })
            .map(|sub| {
                let low = sub.to_lowercase();
                low.contains("moon") || low.contains("lua")
            })
            .unwrap_or(false);

        let is_bonus_action = Self::is_bonus_action_intent(action_id, player_input, scene)
            || (is_wild_shape && is_moon_druid);

        let is_dash = act_id_lower.contains("dash")
            || act_id_lower.contains("disparada")
            || input_lower.contains("disparada")
            || input_lower.contains("dash action");

        if !scene.in_combat || !scene.has_live_hostiles() {
            if let Some(actor_idx) = scene.participants.iter().position(|p| {
                p.id == actor_id || p.name.eq_ignore_ascii_case(actor_name)
            }) {
                scene.current_participant_index = actor_idx;
            }
        }

        let is_flee = act_id_lower.contains("flee")
            || act_id_lower.contains("retreat")
            || act_id_lower.contains("fugir")
            || act_id_lower.contains("retirada")
            || input_lower.contains("fugir")
            || input_lower.contains("fuga")
            || input_lower.contains("retirada tática")
            || input_lower.contains("retirada tatica")
            || input_lower.contains("recuar da batalha");

        let is_potion = !is_flee
            && (act_id_lower.contains("potion")
                || input_lower.contains("poção de cura")
                || input_lower.contains("pocao de cura")
                || input_lower.contains("bebo poção")
                || input_lower.contains("beber poção"));

        let is_stabilize = !is_flee
            && (act_id_lower.contains("stabilize")
                || act_id_lower.contains("spare_the_dying")
                || input_lower.contains("estabilizar")
                || input_lower.contains("estabilizo")
                || input_lower.contains("spare the dying"));

        let is_short_rest = !is_flee
            && (act_id_lower.contains("short_rest") || input_lower.contains("descanso curto"));
        let is_long_rest = !is_flee
            && (act_id_lower.contains("long_rest") || input_lower.contains("descanso longo"));

        let is_grapple = !is_flee
            && (act_id_lower.contains("grapple")
                || input_lower.contains("agarrar")
                || input_lower.contains("agarro"));
        let is_shove = !is_flee
            && (act_id_lower.contains("shove")
                || input_lower.contains("empurrar")
                || input_lower.contains("empurro")
                || input_lower.contains("derrubo"));

        let is_second_wind = !is_flee
            && (act_id_lower.contains("second_wind")
                || input_lower.contains("retomar o fôlego")
                || input_lower.contains("retomar o folego"));

        let is_lay_on_hands = !is_flee
            && (act_id_lower.contains("lay_on_hands")
                || input_lower.contains("imposição das mãos")
                || input_lower.contains("imposicao das maos"));

        let is_heal = !is_flee
            && !is_potion
            && !is_stabilize
            && !is_second_wind
            && !is_lay_on_hands
            && (act_id_lower.contains("heal")
                || act_id_lower.contains("cure")
                || input_lower.contains("curar ferimentos")
                || input_lower.contains("palavra curativa"));

        let explicit_attack = Self::has_explicit_attack_intent(action_id, player_input);

        let is_rage = !explicit_attack
            && !is_wild_shape
            && (act_id_lower.contains("rage")
                || act_id_lower.contains("furia")
                || input_lower.contains("fúria")
                || input_lower.contains("furia"));

        let is_dodge = act_id_lower.contains("dodge")
            || (!explicit_attack && input_lower.contains("esquiv"));

        let is_disengage = act_id_lower.contains("disengage")
            || (!explicit_attack && input_lower.contains("desengaj"));

        let is_shield_spell = act_id_lower.contains("shield_spell")
            || act_id_lower == "shield"
            || (!explicit_attack && input_lower.contains("escudo arcano"));
        let is_reaction_intent = is_shield_spell;

        let is_hide = !explicit_attack
            && !is_flee
            && !is_disengage
            && (act_id_lower.contains("hide")
                || act_id_lower.contains("stealth")
                || input_lower.contains("esconder")
                || input_lower.contains("furtiv"));

        let is_help = act_id_lower.contains("help")
            || (!explicit_attack && input_lower.contains("ajudar aliado"));

        let is_bless_spell = act_id_lower.contains("bless")
            || (!explicit_attack
                && (input_lower.contains("bênção")
                    || input_lower.contains("bencao")
                    || input_lower
                        .split(|c: char| !c.is_alphanumeric())
                        .any(|tok| tok == "bless")));
        let is_shield_of_faith_spell = act_id_lower.contains("shield_of_faith")
            || (!explicit_attack
                && (input_lower.contains("escudo da fé")
                    || input_lower.contains("escudo da fe")
                    || input_lower.contains("shield of faith")));

        let is_spell_buff = is_shield_spell || is_bless_spell || is_shield_of_faith_spell;

        let is_buff_only = is_rage
            || is_dodge
            || is_disengage
            || is_help
            || is_spell_buff;

        let is_aoe_spell = !is_heal
            && !is_buff_only
            && !is_wild_shape
            && (act_id_lower.contains("fireball")
                || act_id_lower.contains("burning_hands")
                || act_id_lower.contains("thunderwave")
                || act_id_lower.contains("shatter")
                || act_id_lower.contains("lightning_bolt")
                || act_id_lower.contains("cone_of_cold")
                || act_id_lower.contains("ice_storm")
                || act_id_lower.contains("call_lightning")
                || act_id_lower.contains("spirit_guardians")
                || act_id_lower.contains("cloudkill")
                || input_lower.contains("bola de fogo")
                || input_lower.contains("mãos flamejantes")
                || input_lower.contains("maos flamejantes")
                || input_lower.contains("onda trovejante")
                || input_lower.contains("despedaçar")
                || input_lower.contains("despedacar")
                || input_lower.contains("relâmpago")
                || input_lower.contains("relampago")
                || input_lower.contains("cone de frio")
                || input_lower.contains("tempestade de gelo")
                || input_lower.contains("convocar relâmpago")
                || input_lower.contains("espíritos guardiões")
                || input_lower.contains("névoa mortal"));

        let is_spell_attack = !is_heal
            && !is_aoe_spell
            && !is_buff_only
            && !is_hide
            && !is_wild_shape
            && (act_id_lower.contains("spell")
                || act_id_lower.contains("cantrip")
                || act_id_lower.contains("fire_bolt")
                || act_id_lower.contains("magic_missile")
                || act_id_lower.contains("sacred_flame")
                || act_id_lower.contains("produce_flame")
                || act_id_lower.contains("vicious_mockery")
                || act_id_lower.contains("eldritch")
                || act_id_lower.contains("chromatic")
                || act_id_lower.contains("guiding_bolt")
                || input_lower.contains("conjurar")
                || input_lower.contains("mísseis")
                || input_lower.contains("misseis")
                || input_lower.contains("raio de fogo")
                || input_lower.contains("raio arcano")
                || input_lower.contains("rajada mística")
                || input_lower.contains("rajada mistica")
                || input_lower.contains("chama sagrada")
                || input_lower.contains("produzir chama")
                || input_lower.contains("orbe cromático")
                || input_lower.contains("orbe cromatico")
                || input_lower.contains("raio guiador")
                || input_lower.contains("zombaria perversa"));

        let is_offhand = act_id_lower.contains("offhand")
            || input_lower.contains("duas armas")
            || input_lower.contains("mão secundária")
            || input_lower.contains("mao secundaria");

        let pre_is_attack = !is_flee
            && !is_heal
            && !is_second_wind
            && !is_lay_on_hands
            && !is_wild_shape
            && !is_potion
            && !is_stabilize
            && !is_short_rest
            && !is_long_rest
            && !is_grapple
            && !is_shove
            && !is_aoe_spell
            && !is_buff_only
            && !is_hide
            && !is_dash
            && (is_spell_attack
                || is_offhand
                || explicit_attack
                || (via_type == "via1"
                    && (input_lower.contains("lança") || input_lower.contains("punho"))));

        let is_spell_intent = is_aoe_spell || is_spell_attack || is_heal || is_spell_buff;

        // Resolve mecanicamente ANTES do LLM quando a intenção é determinística, para a narração bater 100% com os dados!
        let mut pre_resolved_rules: Option<Value> = None;
        let mut pre_resolved_intent: Option<Value> = None;
        let mut pre_mechanical_suffix: Option<String> = None;
        let mut fled_successfully = false;

        if is_spell_intent && !actor_ent.can_cast_spells_in_current_form() {
            let err_res = json!({
                "status": "error",
                "code": "SPELLCASTING_BLOCKED",
                "action": "cast_spell",
                "actor": actor_name,
                "is_success": false,
                "message": "Você não pode conjurar magias enquanto estiver em Fúria ou Forma Selvagem."
            });
            pre_mechanical_suffix = Some("⚠️ [Conjuração bloqueada: impossível conjurar magias durante Fúria ou Forma Selvagem!]".to_string());
            pre_resolved_rules = Some(err_res);
        } else if is_flee {
            let dc = 12;
            let flee_payload = json!({
                "action": "skill_check",
                "skill": "Athletics",
                "actor": actor_name,
                "actor_id": actor_id,
                "dc": dc
            });
            let resolved = RulesResolver::resolve_with_scene(
                &flee_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            let d20 = resolved["d20_roll"].as_i64().unwrap_or(10) as i32;
            let mod_val = resolved["modifier"].as_i64().unwrap_or(3) as i32;
            let total = resolved["total"].as_i64().unwrap_or(13) as i32;
            let is_success = resolved["is_success"].as_bool().unwrap_or(total >= dc);
            if is_success {
                scene.in_combat = false;
                fled_successfully = true;
                pre_mechanical_suffix = Some(format!(
                    "\n\n🏃 **[RETIRADA TÁTICA BEM-SUCEDIDA! Teste de Destreza/Atletismo: d20={}+{} ({}) vs CD {} => SUCESSO! O grupo rompe o engajamento e recua em segurança!]**",
                    d20, mod_val, total, dc
                ));
            } else {
                pre_mechanical_suffix = Some(format!(
                    "\n\n⚠️ **[FALHA NA RETIRADA TÁTICA! Teste de Destreza/Atletismo: d20={}+{} ({}) vs CD {} => FALHA! Os inimigos cortam a rota de fuga e o combate continua!]**",
                    d20, mod_val, total, dc
                ));
            }
            pre_resolved_intent = Some(json!({
                "action": "flee",
                "actor": actor_name,
                "actor_id": actor_id,
                "skill": "Athletics",
                "dc": dc
            }));
            pre_resolved_rules = Some(json!({
                "status": "success",
                "action": "flee",
                "actor": actor_name,
                "skill": "Athletics",
                "d20_roll": d20,
                "modifier": mod_val,
                "total": total,
                "dc": dc,
                "is_critical": resolved["is_critical"],
                "is_critical_fail": resolved["is_critical_fail"],
                "is_success": is_success,
                "combat_ended": is_success
            }));
        } else if is_hide {
            let dc = 12;
            let hide_payload = json!({
                "action": "skill_check",
                "skill": "Stealth",
                "actor": actor_name,
                "actor_id": actor_id,
                "dc": dc
            });
            let resolved = RulesResolver::resolve_with_scene(
                &hide_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            let d20 = resolved["d20_roll"].as_i64().unwrap_or(10) as i32;
            let mod_val = resolved["modifier"].as_i64().unwrap_or(2) as i32;
            let total = resolved["total"].as_i64().unwrap_or(12) as i32;
            let is_success = resolved["is_success"].as_bool().unwrap_or(total >= dc);
            if is_success {
                if let Some(actor_p) = scene
                    .participants
                    .iter_mut()
                    .find(|p| p.id == actor_id || p.name.eq_ignore_ascii_case(actor_name))
                {
                    actor_p.add_condition("Hidden");
                }
                pre_mechanical_suffix = Some(format!(
                    "🕵️ [D&D 5e Furtividade (Stealth): d20={}+{} ({}) vs CD {} => SUCESSO! Você está Oculto (Hidden) — seu próximo ataque terá Vantagem!]",
                    d20, mod_val, total, dc
                ));
            } else {
                pre_mechanical_suffix = Some(format!(
                    "👁️ [D&D 5e Furtividade (Stealth): d20={}+{} ({}) vs CD {} => FALHA! Os inimigos notam sua movimentação.]",
                    d20, mod_val, total, dc
                ));
            }
            pre_resolved_intent = Some(hide_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_dash {
            let wants_cunning = act_id_lower.contains("cunning")
                || input_lower.contains("astúcia")
                || input_lower.contains("astucia");
            let is_rogue_lvl2 = actor_ent.class_level("Rogue") >= 2
                || (actor_sheet_opt.is_none()
                    && scene
                        .participants
                        .iter()
                        .find(|p| p.id == actor_id || p.name.eq_ignore_ascii_case(actor_name))
                        .and_then(|p| p.token_role.as_deref())
                        .map(|r| r.eq_ignore_ascii_case("rogue") || r.eq_ignore_ascii_case("ladino"))
                        .unwrap_or(false));
            if wants_cunning && !is_rogue_lvl2 {
                pre_mechanical_suffix = Some(
                    "⚠️ [Ação Ardilosa (Cunning Action) indisponível: requer Ladino nível 2+.]"
                        .to_string(),
                );
                pre_resolved_rules = Some(json!({
                    "status": "error",
                    "code": "CLASS_FEATURE_UNAVAILABLE",
                    "action": "dash",
                    "actor": actor_name,
                    "is_success": false,
                    "message": "Ação Ardilosa (Cunning Action) requer Ladino nível 2+."
                }));
            } else {
                let dash_speed = if let Some(p) = scene
                    .participants
                    .iter_mut()
                    .find(|p| p.id == actor_id || p.name.eq_ignore_ascii_case(actor_name))
                {
                    let bonus = p.actions_budget.base_speed_ft.max(5);
                    p.actions_budget.movement_remaining_ft =
                        p.actions_budget.movement_remaining_ft.saturating_add(bonus);
                    bonus
                } else {
                    30
                };
                pre_mechanical_suffix = Some(format!(
                    "💨 [D&D 5e Disparada (Dash): +{} ft de deslocamento adicionados neste turno!]",
                    dash_speed
                ));
                pre_resolved_intent = Some(json!({
                    "action": "dash",
                    "actor": actor_name,
                    "actor_id": actor_id,
                }));
                pre_resolved_rules = Some(json!({
                    "status": "success",
                    "action": "dash",
                    "actor": actor_name,
                    "bonus_speed_ft": dash_speed,
                    "is_success": true
                }));
            }
        } else if is_second_wind {
            let sw_payload = json!({
                "action": "second_wind",
                "actor": actor_name,
                "actor_id": actor_id
            });
            let resolved = RulesResolver::resolve_with_scene(
                &sw_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            if resolved["status"].as_str() == Some("error") {
                pre_mechanical_suffix = Some(format!(
                    "[⚠️ {}]",
                    resolved["message"].as_str().unwrap_or("Falha ao usar Retomar o Fôlego.")
                ));
            } else {
                let heal_amount = resolved["heal_amount"].as_i64().unwrap_or(6) as i32;
                let new_hp = resolved["target_hp_remaining"].as_i64().unwrap_or(10) as i32;
                let max_hp = resolved["target_max_hp"].as_i64().unwrap_or(10) as i32;
                let flvl = resolved["fighter_level"].as_i64().unwrap_or(1);
                Self::sync_player_hp_to_store(entity_store, actor_id, actor_name, new_hp);
                pre_mechanical_suffix = Some(format!(
                    "[💚 D&D 5e Retomar o Fôlego (1d10+{}): +{} PV => {}/{} PV]",
                    flvl, heal_amount, new_hp, max_hp
                ));
            }
            pre_resolved_intent = Some(sw_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_lay_on_hands {
            let (tgt_id, tgt_name) =
                Self::resolve_heal_target(scene, actor_id, actor_name, player_input);
            let req_amt = player_input
                .split_whitespace()
                .find_map(|w| w.parse::<i64>().ok())
                .filter(|&v| v > 0);
            let loh_payload = json!({
                "action": "lay_on_hands",
                "actor": actor_name,
                "actor_id": actor_id,
                "target": tgt_name,
                "target_id": tgt_id,
                "amount": req_amt
            });
            let resolved = RulesResolver::resolve_with_scene(
                &loh_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            if resolved["status"].as_str() == Some("error") {
                pre_mechanical_suffix = Some(format!(
                    "[⚠️ {}]",
                    resolved["message"].as_str().unwrap_or("Falha ao usar Imposição das Mãos.")
                ));
            } else {
                let heal_amount = resolved["heal_amount"].as_i64().unwrap_or(5) as i32;
                let new_hp = resolved["target_hp_remaining"].as_i64().unwrap_or(10) as i32;
                let max_hp = resolved["target_max_hp"].as_i64().unwrap_or(10) as i32;
                let pool_rem = resolved["pool_remaining"].as_i64().unwrap_or(0);
                Self::sync_player_hp_to_store(entity_store, &tgt_id, &tgt_name, new_hp);
                pre_mechanical_suffix = Some(format!(
                    "[✨ D&D 5e Imposição das Mãos em {}: +{} PV => {}/{} PV (Reserva: {} PV)]",
                    tgt_name, heal_amount, new_hp, max_hp, pool_rem
                ));
            }
            pre_resolved_intent = Some(loh_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_wild_shape {
            let ws_payload = json!({
                "action": "wild_shape",
                "actor": actor_name,
                "actor_id": actor_id,
                "form": player_input,
                "action_id": action_id
            });
            let resolved = RulesResolver::resolve_with_scene(
                &ws_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            if resolved["status"].as_str() == Some("error") {
                pre_mechanical_suffix = Some(format!(
                    "[⚠️ {}]",
                    resolved["message"].as_str().unwrap_or("Forma Selvagem indisponível.")
                ));
            } else {
                let beast = resolved["beast_name"].as_str().unwrap_or("Wolf");
                let bhp = resolved["beast_hp"].as_i64().unwrap_or(11);
                let bac = resolved["beast_ac"].as_i64().unwrap_or(13);
                pre_mechanical_suffix = Some(format!(
                    "[🐾 D&D 5e Forma Selvagem: transformado em {} ({} PV da besta, CA {})!]",
                    beast, bhp, bac
                ));
            }
            pre_resolved_intent = Some(ws_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_potion {
            let potion_payload = json!({
                "action": "potion",
                "actor": actor_name,
                "actor_id": actor_id,
                "target": actor_name
            });
            let resolved = RulesResolver::resolve_with_scene(
                &potion_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            if resolved["status"].as_str() == Some("error") {
                pre_mechanical_suffix = Some(format!(
                    "[⚠️ {}]",
                    resolved["message"].as_str().unwrap_or("Não foi possível beber poção.")
                ));
            } else {
                let heal_amount = resolved["heal_amount"].as_i64().unwrap_or(7) as i32;
                let new_hp = resolved["target_hp_remaining"].as_i64().unwrap_or(12) as i32;
                let max_hp = resolved["target_max_hp"].as_i64().unwrap_or(12) as i32;
                Self::sync_player_hp_to_store(entity_store, actor_id, actor_name, new_hp);
                pre_mechanical_suffix = Some(format!(
                    "[🧪 D&D 5e Poção de Cura (2d4+2): +{} PV => {}/{} PV]",
                    heal_amount, new_hp, max_hp
                ));
            }
            pre_resolved_intent = Some(potion_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_stabilize {
            let stab_payload = json!({
                "action": "stabilize",
                "actor": actor_name,
                "actor_id": actor_id,
                "action_id": action_id,
                "target": player_input
            });
            let resolved = RulesResolver::resolve_with_scene(
                &stab_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            let ok = resolved["is_success"].as_bool().unwrap_or(false);
            let tgt = resolved["target"].as_str().unwrap_or("Aliado");
            let total = resolved["total"].as_i64().unwrap_or(10);
            pre_mechanical_suffix = Some(if ok {
                format!("[🩹 D&D 5e Estabilizar ({}): {} está estabilizado em 0 PV!]", total, tgt)
            } else {
                format!("[⚠️ D&D 5e Medicina (Rolagem {} vs CD 10): FALHA ao estabilizar {}!]", total, tgt)
            });
            pre_resolved_intent = Some(stab_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_short_rest || is_long_rest {
            let kind = if is_long_rest { "long_rest" } else { "short_rest" };
            let rest_payload = json!({
                "action": kind,
                "actor": actor_name,
                "actor_id": actor_id
            });
            let resolved = RulesResolver::resolve_with_scene(
                &rest_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            let msg = resolved["message"].as_str().unwrap_or("Descanso concluído.");
            pre_mechanical_suffix = Some(format!("[🏕️ D&D 5e {}]", msg));
            pre_resolved_intent = Some(rest_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_grapple || is_shove {
            let kind = if is_grapple { "grapple" } else { "shove" };
            let man_payload = json!({
                "action": kind,
                "actor": actor_name,
                "actor_id": actor_id,
                "target": player_input
            });
            let resolved = RulesResolver::resolve_with_scene(
                &man_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            let ok = resolved["is_success"].as_bool().unwrap_or(false);
            let tgt = resolved["target"].as_str().unwrap_or("Inimigo");
            let tot = resolved["total"].as_i64().unwrap_or(12);
            let dc = resolved["dc"].as_i64().unwrap_or(11);
            let label = if is_grapple { "Agarrar (Grappled)" } else { "Empurrar (Prone)" };
            pre_mechanical_suffix = Some(if ok {
                format!("[🤼 D&D 5e {}: Atletismo {} vs {} => SUCESSO em {}!]", label, tot, dc, tgt)
            } else {
                format!("[🤼 D&D 5e {}: Atletismo {} vs {} => FALHA contra {}!]", label, tot, dc, tgt)
            });
            pre_resolved_intent = Some(man_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_aoe_spell {
            let aoe_payload = json!({
                "action": "aoe_spell",
                "actor": actor_name,
                "actor_id": actor_id,
                "action_id": action_id,
                "spell": player_input,
                "target": player_input
            });
            let resolved = RulesResolver::resolve_with_scene(
                &aoe_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            if resolved["status"].as_str() == Some("error") {
                pre_mechanical_suffix = Some(format!(
                    "[⚠️ {}]",
                    resolved["message"].as_str().unwrap_or("Sem espaço de magia para conjurar em área.")
                ));
            } else {
                let spell_name = resolved["spell"].as_str().unwrap_or("Magia em Área");
                let dc = resolved["dc"].as_i64().unwrap_or(13);
                let save_ab = resolved["save_ability"].as_str().unwrap_or("DES");
                let raw_dmg = resolved["raw_damage"].as_i64().unwrap_or(12);
                let count = resolved["targets"].as_array().map(|a| a.len()).unwrap_or(0);
                if let Some(targets) = resolved["targets"].as_array() {
                    for t in targets {
                        if t["is_hostile"].as_bool() == Some(false) {
                            if let (Some(tid), Some(tname), Some(hp)) = (
                                t["target_id"].as_str(),
                                t["target"].as_str(),
                                t["hp_remaining"].as_i64(),
                            ) {
                                Self::sync_player_hp_to_store(entity_store, tid, tname, hp as i32);
                            }
                        }
                    }
                }
                pre_mechanical_suffix = Some(format!(
                    "[💥 D&D 5e {} (Área, CD {} {}): Dano base {} PV em {} criatura(s) (metade no sucesso, fogo amigo ativo)]",
                    spell_name, dc, save_ab, raw_dmg, count
                ));
            }
            pre_resolved_intent = Some(aoe_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_heal {
            let heal_spell_name = if act_id_lower.contains("healing_word") || input_lower.contains("palavra curativa") {
                "Palavra Curativa"
            } else {
                "Curar Ferimentos"
            };
            let (tgt_id, tgt_name) =
                Self::resolve_heal_target(scene, actor_id, actor_name, player_input);
            let heal_payload = json!({
                "action": "heal",
                "actor": actor_name,
                "actor_id": actor_id,
                "spell": heal_spell_name,
                "target": tgt_name,
                "target_id": tgt_id
            });
            let resolved = RulesResolver::resolve_with_scene(
                &heal_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            if resolved["status"].as_str() == Some("error") {
                pre_mechanical_suffix = Some(format!(
                    "[⚠️ {}]",
                    resolved["message"].as_str().unwrap_or("Falha ao conjurar cura.")
                ));
            } else {
                let heal_amount = resolved["heal_amount"].as_i64().unwrap_or(7) as i32;
                let new_hp = resolved["target_hp_remaining"].as_i64().unwrap_or(12) as i32;
                let max_hp = resolved["target_max_hp"].as_i64().unwrap_or(12) as i32;
                Self::sync_player_hp_to_store(entity_store, &tgt_id, &tgt_name, new_hp);
                pre_mechanical_suffix = Some(format!(
                    "[💚 D&D 5e Cura ({}) em {}: +{} PV => {}/{} PV]",
                    heal_spell_name, tgt_name, heal_amount, new_hp, max_hp
                ));
            }
            pre_resolved_intent = Some(heal_payload);
            pre_resolved_rules = Some(resolved);
        } else if is_buff_only {
            if is_rage {
                let rage_payload = json!({
                    "action": "rage",
                    "actor": actor_name,
                    "actor_id": actor_id
                });
                let resolved = RulesResolver::resolve_with_scene(
                    &rage_payload,
                    state,
                    Some(scene),
                    Some(entity_store),
                );
                if resolved["status"].as_str() == Some("error") {
                    pre_mechanical_suffix = Some(format!(
                        "[⚠️ {}]",
                        resolved["message"].as_str().unwrap_or("Não foi possível ativar Fúria.")
                    ));
                } else {
                    let rb = resolved["rage_bonus"].as_i64().unwrap_or(2);
                    pre_mechanical_suffix = Some(format!(
                        "🔥 [D&D 5e Fúria Ativada (Ação Bônus): +{} de dano corpo a corpo com Força e resistência a dano cortante, perfurante e contundente por 1 minuto! Agora use sua Ação Principal para atacar!]",
                        rb
                    ));
                }
                pre_resolved_intent = Some(rage_payload);
                pre_resolved_rules = Some(resolved);
            } else if is_shield_spell {
                let already_used = scene
                    .participants
                    .iter()
                    .find(|p| p.id == actor_id || p.name.eq_ignore_ascii_case(actor_name))
                    .map(|p| p.actions_budget.reaction_used)
                    .unwrap_or(false);
                if already_used {
                    pre_mechanical_suffix = Some("[⚠️ Reação já utilizada nesta rodada para Escudo Arcano!]".to_string());
                    pre_resolved_rules = Some(json!({
                        "status": "error",
                        "code": "REACTION_ALREADY_USED",
                        "action": "shield_spell",
                        "actor": actor_name,
                        "is_success": false,
                        "message": "Você já gastou sua Reação nesta rodada."
                    }));
                } else {
                    match RulesResolver::consume_sheet_spell_slot(
                        Some(entity_store),
                        Some(actor_id),
                        actor_name,
                        1,
                    ) {
                        Ok(_) => {
                            if let Some(actor_p) = scene
                                .participants
                                .iter_mut()
                                .find(|p| p.id == actor_id || p.name.eq_ignore_ascii_case(actor_name))
                            {
                                actor_p.actions_budget.reaction_used = true;
                                actor_p.add_condition("ShieldSpell");
                            }
                            pre_mechanical_suffix = Some("🔮 [D&D 5e Escudo Arcano (Reação, 1º círculo): +5 na CA até o início do seu próximo turno e proteção contra Mísseis Mágicos!]".to_string());
                            pre_resolved_intent = Some(json!({
                                "action": "shield_spell",
                                "actor": actor_name,
                                "actor_id": actor_id,
                            }));
                            pre_resolved_rules = Some(json!({
                                "status": "success",
                                "action": "shield_spell",
                                "actor": actor_name,
                                "is_success": true
                            }));
                        }
                        Err(msg) => {
                            pre_mechanical_suffix = Some(format!("[⚠️ {}]", msg));
                            pre_resolved_rules = Some(json!({
                                "status": "error",
                                "code": "NO_SPELL_SLOT",
                                "action": "shield_spell",
                                "actor": actor_name,
                                "is_success": false,
                                "message": msg
                            }));
                        }
                    }
                }
            } else if is_bless_spell || is_shield_of_faith_spell {
                let buff_spell_name = if is_shield_of_faith_spell {
                    "Shield of Faith"
                } else {
                    "Bless"
                };
                let (tgt_id, tgt_name) =
                    Self::resolve_heal_target(scene, actor_id, actor_name, player_input);
                let cast_payload = json!({
                    "action": "cast_spell",
                    "actor": actor_name,
                    "actor_id": actor_id,
                    "spell": buff_spell_name,
                    "target": tgt_name,
                    "target_id": tgt_id
                });
                let resolved = RulesResolver::resolve_with_scene(
                    &cast_payload,
                    state,
                    Some(scene),
                    Some(entity_store),
                );
                if resolved["status"].as_str() == Some("error") {
                    pre_mechanical_suffix = Some(format!(
                        "[⚠️ {}]",
                        resolved["message"]
                            .as_str()
                            .unwrap_or("Falha ao conjurar magia de proteção ou bênção.")
                    ));
                } else if is_shield_of_faith_spell {
                    pre_mechanical_suffix = Some(format!(
                        "🛡️ [D&D 5e Escudo da Fé (Ação Bônus, 1º círculo, Concentração) em {}: +2 na CA!]",
                        tgt_name
                    ));
                } else {
                    pre_mechanical_suffix = Some(
                        "✨ [D&D 5e Bênção (Ação, 1º círculo, Concentração): +1d4 em jogadas de ataque e salvaguardas!]"
                            .to_string(),
                    );
                }
                pre_resolved_intent = Some(cast_payload);
                pre_resolved_rules = Some(resolved);
            } else {
                if let Some(actor_p) = scene
                    .participants
                    .iter_mut()
                    .find(|p| p.id == actor_id || p.name.eq_ignore_ascii_case(actor_name))
                {
                    if is_dodge {
                        actor_p.add_condition("Dodging");
                    } else if is_disengage {
                        actor_p.add_condition("Disengaging");
                    }
                }
                if is_help {
                    if let Some(first_hostile) = scene
                        .participants
                        .iter_mut()
                        .find(|p| !p.is_player && p.is_hostile && !p.is_dead && p.current_hp > 0)
                    {
                        first_hostile.add_condition("Helped");
                    }
                }
                let buff_label = if is_dodge {
                    "🛡️ [D&D 5e Esquiva Defensiva (Ação): Ataques contra você têm Desvantagem e você tem Vantagem em salvaguardas de Destreza até seu próximo turno.]"
                } else if is_disengage {
                    "🏃 [D&D 5e Desengajar (Ação): Seu movimento pelo resto deste turno não provoca Ataques de Oportunidade!]"
                } else if is_help {
                    "🤝 [D&D 5e Ajudar Aliado (Ação): O próximo ataque de um aliado contra o inimigo escolhido terá Vantagem (2d20, escolhe o maior)!]"
                } else {
                    "✨ [D&D 5e Efeito Tático Aplicado com Sucesso!]"
                };
                let buff_action = if is_dodge {
                    "dodge"
                } else if is_disengage {
                    "disengage"
                } else if is_help {
                    "help"
                } else {
                    "buff"
                };
                pre_mechanical_suffix = Some(buff_label.to_string());
                pre_resolved_intent = Some(json!({
                    "action": buff_action,
                    "actor": actor_name,
                    "actor_id": actor_id,
                }));
                pre_resolved_rules = Some(json!({
                    "status": "success",
                    "action": buff_action,
                    "actor": actor_name,
                    "is_success": true
                }));
            }
        } else if pre_is_attack
            && scene
                .participants
                .iter()
                .any(|p| !p.is_player && p.is_hostile && !p.is_dead && p.current_hp > 0)
        {
            let atk_payload = json!({
                "action": "attack",
                "actor": actor_name,
                "actor_id": actor_id,
                "target": player_input,
                "action_id": action_id,
                "is_spell": is_spell_attack,
                "is_offhand": is_offhand
            });
            let resolved = RulesResolver::resolve_with_scene(
                &atk_payload,
                state,
                Some(scene),
                Some(entity_store),
            );
            let d20_roll = resolved["d20_roll"].as_i64().unwrap_or(10);
            let modifier = resolved["modifier"].as_i64().unwrap_or(4);
            let total_hit = resolved["total_to_hit"].as_i64().unwrap_or(14);
            let target_ac = resolved["target_ac"].as_i64().unwrap_or(13);
            let is_hit = resolved["is_hit"].as_bool().unwrap_or(false);
            let is_crit = resolved["is_critical"].as_bool().unwrap_or(false);
            let dmg = resolved["damage"].as_i64().unwrap_or(0);
            let target_name = resolved["target"].as_str().unwrap_or("Inimigo");
            let hp_rem = resolved["target_hp_remaining"].as_i64().unwrap_or(0);
            let hp_max = resolved["target_max_hp"].as_i64().unwrap_or(1);
            let killed = resolved["target_killed"].as_bool().unwrap_or(false);

            let status_str = resolved["status"].as_str().unwrap_or("success");
            let is_sacred_flame = act_id_lower.contains("sacred_flame") || input_lower.contains("chama sagrada");

            pre_mechanical_suffix = Some(if status_str == "error" || status_str == "blocked_by_cover" {
                format!(
                    "[⚠️ {}]",
                    resolved["message"].as_str().unwrap_or("Ataque bloqueado pelas regras.")
                )
            } else if status_str == "out_of_range" {
                format!(
                    "[📏 Alcance Insuficiente contra {}: {}]",
                    target_name,
                    resolved["message"].as_str().unwrap_or("Alvo fora de alcance.")
                )
            } else if is_sacred_flame {
                if is_hit {
                    let kill_label = if killed { " — 💀 INIMIGO ABATIDO!" } else { "" };
                    format!(
                        "[🔥 D&D 5e Chama Sagrada (Salvaguarda DES contra {}): Rolagem {} => FALHOU NO SAVE! Dano: -{} PV radiante (HP: {}/{}{})]",
                        target_name, total_hit, dmg, hp_rem, hp_max, kill_label
                    )
                } else {
                    format!(
                        "[🛡️ D&D 5e Chama Sagrada (Salvaguarda DES contra {}): Rolagem {} => RESISTIU! 0 de dano (HP: {}/{})]",
                        target_name, total_hit, hp_rem, hp_max
                    )
                }
            } else if is_hit {
                let hit_label = if is_crit { "ACERTO CRÍTICO" } else { "ACERTO" };
                let kill_label = if killed { " — 💀 INIMIGO ABATIDO!" } else { "" };
                format!(
                    "[⚔️ D&D 5e Ataque contra {}: d20={}+{} ({}) vs CA {} => {}! Dano: -{} PV (HP: {}/{}{})]",
                    target_name, d20_roll, modifier, total_hit, target_ac, hit_label, dmg, hp_rem, hp_max, kill_label
                )
            } else {
                format!(
                    "[🛡️ D&D 5e Ataque contra {}: d20={}+{} ({}) vs CA {} => ERROU! (HP: {}/{})]",
                    target_name, d20_roll, modifier, total_hit, target_ac, hp_rem, hp_max
                )
            });
            pre_resolved_intent = Some(atk_payload);
            pre_resolved_rules = Some(resolved);
        }

        let off_script_tag = Self::detect_off_script_intent(player_input);
        if let Some(ref mut suffix) = pre_mechanical_suffix {
            Self::apply_twist_hook(&mut pre_resolved_rules, suffix, off_script_tag);
        } else if off_script_tag.is_some() {
            let mut twist_note = String::new();
            Self::apply_twist_hook(&mut pre_resolved_rules, &mut twist_note, off_script_tag);
            if !twist_note.is_empty() {
                pre_mechanical_suffix = Some(twist_note.trim().to_string());
            }
        }

        // 3. Prompt para o Agente de Ambiente (com fallback determinístico caso offline/erro)
        let system_instruction = "Você é o Agente de Ambiente para a Cena Viva de RPG D&D 5e (Gemini Flash-Lite). \
Você joga PELO MUNDO e PELOS NPCs de forma empática, reativa e tática, estritamente fiel à PREMISSA e ao ATO ATUAL da história. Não há etapa de revisão editorial aqui; seja direto, imersivo e ágil. \
REGRAS CRÍTICAS DE CONTINUIDADE E FIDELIDADE: \
1. Se houver um RESULTADO MECÂNICO D&D 5e JÁ RESOLVIDO abaixo, sua narração DEVE respeitá-lo 100%: se foi ACERTO ou INIMIGO ABATIDO, NÃO descreva o alvo desviando ou escapando ileso; se foi FALHA/ERROU, NÃO descreva dano ou morte; se houver REVIRAVOLTA CRÍTICA (20 Natural), FALHA CRÍTICA (1 Natural) ou DESVIO DE ROTEIRO, narre suas consequências imediatas! \
2. Qualquer participante marcado como MORTO / ABATIDO está morto/fora de combate e NUNCA pode falar, gesticular ou agir na cena. \
3. Respeite e reflita na narrativa as CONDIÇÕES HOMEBREW ATIVAS dos heróis e os CHEFES HOMEBREW listados abaixo. \
4. CALIBRAÇÃO CONTEXTUAL DE CD (NUNCA use CD 14 por padrão!): use null (sucesso automático sem rolagem) ou CD 5 para tarefas triviais ou quando um NPC JÁ revelou a localização exata do objeto/pista; CD 8 (Fácil) quando há pistas parciais; CD 12 (Média) para desafios comuns; CD 15 (Difícil) apenas para segredos bem escondidos ou oposição ativa; CD 18+ apenas para feitos heroicos. \
5. COERÊNCIA DE FALHA: se o jogador falhar em Investigation/Perception, NÃO narre a descoberta do compartimento secreto, item ou pista como encontrada — narre apenas a tentativa frustrada ou uma pista ambígua. \
Você DEVE responder APENAS com um JSON puro no seguinte formato:
{
  \"player_resolution_text\": \"Descreva como a ação do jogador se desenrola no ambiente\",
  \"environment_active_turn\": \"A JOGADA ATIVA DO AMBIENTE/NPCs VIVOS: Descreva a ação ou fala dos inimigos/NPCs vivos em resposta direta\",
  \"mechanical_intent\": {
    \"action\": \"skill_check\" | \"ability_check\" | \"attack\" | null,
    \"actor\": \"Nome do Jogador\",
    \"skill\": \"Persuasion\" | \"Intimidation\" | \"Athletics\" | \"Investigation\" | \"Survival\" | \"Perception\" | etc,
    \"ability\": \"Strength\" | \"Dexterity\" | etc,
    \"dc\": 8,
    \"target\": \"id_do_alvo\"
  },
  \"completed_objective_id\": \"id_do_objetivo_se_cumprido_neste_turno\" | null,
  \"party_departed\": true | false,
  \"memory_impacts\": [
    {
      \"entity_id\": \"id_da_entidade_afetada\",
      \"description\": \"o que aconteceu\",
      \"psychological_impact\": \"como o npc se sente\",
      \"dc_adj\": 0
    }
  ]
}";

        let live_hostiles_names: Vec<String> = scene
            .participants
            .iter()
            .filter(|p| !p.is_player && p.is_hostile && !p.is_dead && p.current_hp > 0)
            .map(|p| format!("{} (HP: {}/{}, CA: {})", p.name, p.current_hp, p.max_hp, p.armor_class))
            .collect();

        let pre_outcome_block = pre_mechanical_suffix
            .as_deref()
            .map(|s| format!("\n\nRESULTADO MECÂNICO D&D 5e JÁ RESOLVIDO NESTE TURNO:\n{}", s))
            .unwrap_or_default();

        let homebrew_block = if player_homebrews.is_empty() && homebrew_bosses_summary.is_empty() {
            String::new()
        } else {
            format!(
                "\nHOMEBREWS & MALDIÇÕES ATIVAS: {:?} | Chefes Customizados: {:?}",
                player_homebrews, homebrew_bosses_summary
            )
        };

        let prompt = format!(
            "PREMISSA DA CAMPANHA:\n{}\nSINOPSE DO ATO ATUAL:\n{}{}\n\nCENA VIVA ATUAL:\nTítulo: {}\nLocal: {}\nRodada: {}\nEm Combate: {}\nInimigos Hostis Vivos: {:?}\nParticipantes MORTOS / ABATIDOS (PROIBIDO falar ou agir): {:?}\nObjetivos:\n{}\n\nENTIDADES PRESENTES E MEMÓRIAS:\n{}\n\nAÇÃO DO JOGADOR:\nAtor: {} ({})\nVia Utilizada: {}\nID da Ação: {:?}\nDescrição/Fala: \"{}\"{}",
            campaign_premise,
            current_act_synopsis,
            homebrew_block,
            scene.title,
            scene.location,
            scene.round_number,
            scene.in_combat,
            live_hostiles_names,
            dead_participants_names,
            serde_json::to_string_pretty(&objectives_json)?,
            serde_json::to_string_pretty(&entity_contexts)?,
            actor_name,
            actor_id,
            via_type,
            action_id,
            player_input,
            pre_outcome_block
        );

        let localized_system = format!("{}\n{}", lang_instruction, system_instruction);
        let parsed: Value = match crate::llm::generate_json_resilient(
            &self.gemini,
            self.deepseek.as_ref(),
            &prompt,
            &localized_system,
        )
        .await
        {
            Ok(raw) => {
                let clean_json = Self::extract_json(&raw);
                serde_json::from_str(&clean_json).unwrap_or_else(|_| {
                    Self::build_offline_parsed_json(actor_name, player_input, via_type)
                })
            }
            Err(e) => {
                eprintln!(
                    "[ENVIRONMENT_AGENT] Aviso ao chamar LLM (Gemini/DeepSeek): {}. Executando motor tático determinístico offline.",
                    e
                );
                Self::build_offline_parsed_json(actor_name, player_input, via_type)
            }
        };

        let mut player_text = parsed["player_resolution_text"]
            .as_str()
            .or_else(|| parsed["narrative_reaction"].as_str())
            .unwrap_or("Você executa sua ação tática no cenário.")
            .to_string();

        let environment_active_turn = if !scene.has_live_hostiles() && scene.in_combat {
            "Os últimos golpes encerram a resistência inimiga; o campo de batalha silencia.".to_string()
        } else {
            parsed["environment_active_turn"]
                .as_str()
                .unwrap_or("O ambiente reage à movimentação e às decisões do grupo.")
                .to_string()
        };

        let mut mechanical_intent = pre_resolved_intent.or_else(|| {
            if parsed["mechanical_intent"].is_object() {
                Some(parsed["mechanical_intent"].clone())
            } else {
                None
            }
        });

        let mut rules_result: Option<Value> = pre_resolved_rules;

        if let Some(ref suffix) = pre_mechanical_suffix {
            if suffix.starts_with("\n\n") {
                player_text = format!("{}{}", player_text, suffix);
            } else {
                player_text = format!("{} {}", player_text, suffix);
            }
        } else if rules_result.is_none() {
            let llm_wants_attack = mechanical_intent
                .as_ref()
                .and_then(|m| m["action"].as_str())
                .map(|a| a == "attack")
                .unwrap_or(false);

            if llm_wants_attack
                && scene
                    .participants
                    .iter()
                    .any(|p| !p.is_player && p.is_hostile && !p.is_dead && p.current_hp > 0)
            {
                let target_hint = mechanical_intent
                    .as_ref()
                    .and_then(|m| m["target"].as_str())
                    .filter(|t| !t.is_empty() && *t != "id_do_alvo")
                    .unwrap_or(player_input);

                let atk_payload = json!({
                    "action": "attack",
                    "actor": actor_name,
                    "actor_id": actor_id,
                    "target": target_hint,
                    "action_id": action_id,
                    "is_spell": is_spell_attack
                });
                mechanical_intent = Some(atk_payload.clone());

                let resolved = RulesResolver::resolve_with_scene(
                    &atk_payload,
                    state,
                    Some(scene),
                    Some(entity_store),
                );

                let d20_roll = resolved["d20_roll"].as_i64().unwrap_or(10);
                let modifier = resolved["modifier"].as_i64().unwrap_or(4);
                let total_hit = resolved["total_to_hit"].as_i64().unwrap_or(14);
                let target_ac = resolved["target_ac"].as_i64().unwrap_or(13);
                let is_hit = resolved["is_hit"].as_bool().unwrap_or(false);
                let is_crit = resolved["is_critical"].as_bool().unwrap_or(false);
                let dmg = resolved["damage"].as_i64().unwrap_or(0);
                let target_name = resolved["target"].as_str().unwrap_or("Inimigo");
                let hp_rem = resolved["target_hp_remaining"].as_i64().unwrap_or(0);
                let hp_max = resolved["target_max_hp"].as_i64().unwrap_or(1);
                let killed = resolved["target_killed"].as_bool().unwrap_or(false);

                if is_hit {
                    let hit_label = if is_crit { "ACERTO CRÍTICO" } else { "ACERTO" };
                    let kill_label = if killed { " — 💀 INIMIGO ABATIDO!" } else { "" };
                    player_text = format!(
                        "{} [⚔️ D&D 5e Ataque contra {}: d20={}+{} ({}) vs CA {} => {}! Dano: -{} PV (HP: {}/{}{})]",
                        player_text, target_name, d20_roll, modifier, total_hit, target_ac, hit_label, dmg, hp_rem, hp_max, kill_label
                    );
                } else {
                    player_text = format!(
                        "{} [🛡️ D&D 5e Ataque contra {}: d20={}+{} ({}) vs CA {} => ERROU! (HP: {}/{})]",
                        player_text, target_name, d20_roll, modifier, total_hit, target_ac, hp_rem, hp_max
                    );
                }

                rules_result = Some(resolved);
                Self::apply_twist_hook(&mut rules_result, &mut player_text, off_script_tag);
            } else {
                // Se for Via 2 sem mechanical_intent da IA, extrai da opção de cenário sugerida
                if mechanical_intent.is_none() && via_type == "via2" {
                    if let Some(aid) = action_id {
                        if let Some(opt) = scene.scenario_options.iter().find(|o| o["id"].as_str() == Some(aid)) {
                            let skill = opt["skillCheckSuggested"]["skill"].as_str().unwrap_or("Perception");
                            let dc = opt["skillCheckSuggested"]["dcEstimate"].as_i64().unwrap_or(13);
                            mechanical_intent = Some(json!({
                                "action": "skill_check",
                                "actor": actor_name,
                                "actor_id": actor_id,
                                "skill": skill,
                                "dc": dc
                            }));
                        }
                    }
                }

                if let Some(ref mut intent) = mechanical_intent {
                    if let Some(obj) = intent.as_object_mut() {
                        obj.insert("actor".to_string(), json!(actor_name));
                        obj.insert("actor_id".to_string(), json!(actor_id));
                    }
                    let mut resolved = RulesResolver::resolve_with_scene(
                        intent,
                        state,
                        Some(scene),
                        Some(entity_store),
                    );

                    if let Some(target_id) = intent["target"].as_str() {
                        if let Ok(Some(target_sheet)) = entity_store.get_world_entity(target_id) {
                            let (dc_adj, dice_mode) = target_sheet.get_modifiers_against(actor_id);
                            if dc_adj != 0 || dice_mode.is_some() {
                                resolved["memory_modifier_applied"] = json!({
                                    "dc_adjustment": dc_adj,
                                    "dice_mode": dice_mode
                                });
                            }
                        }
                    }

                    let d20_roll = resolved["d20_roll"].as_i64().unwrap_or(10);
                    let total = resolved["total"]
                        .as_i64()
                        .or_else(|| resolved["total_to_hit"].as_i64())
                        .unwrap_or(12);
                    let is_success = resolved["is_success"]
                        .as_bool()
                        .or_else(|| resolved["is_hit"].as_bool())
                        .unwrap_or(true);

                    if is_success {
                        player_text = format!(
                            "{} [D&D 5e: Rolagem d20={} (Total={}) => SUCESSO]",
                            player_text, d20_roll, total
                        );
                    } else {
                        player_text = format!(
                            "⚠️ [D&D 5e: Rolagem d20={} (Total={}) => FALHA] O intento não foi alcançado como planejado. {}",
                            d20_roll, total, player_text
                        );
                    }

                    rules_result = Some(resolved);
                    Self::apply_twist_hook(&mut rules_result, &mut player_text, off_script_tag);
                }
            }
        }

        // Consome ação/bônus apenas quando a resolução obteve sucesso (ações falhas não desperdiçam turno!)
        let action_failed = rules_result
            .as_ref()
            .and_then(|r| r["status"].as_str())
            .map(|s| {
                s == "error"
                    || s == "out_of_range"
                    || s == "interrupted"
                    || s == "blocked_by_cover"
            })
            .unwrap_or(false);

        if !action_failed && !is_reaction_intent {
            if let Some(p) = scene
                .participants
                .iter_mut()
                .find(|p| p.id == actor_id || p.name.eq_ignore_ascii_case(actor_name))
            {
                if is_bonus_action {
                    p.actions_budget.bonus_action_used = true;
                } else {
                    p.actions_budget.action_used = true;
                }
            }
        }

        // 5. Checagem de Vitória Tática em Combate após ação do jogador
        let mut victory_achieved = Self::check_and_apply_combat_victory(scene);

        // 6. Auto-Avanço de Turno e Execução Mecânica Real dos Inimigos / Aliados
        let mut enemy_combat_logs = Vec::new();
        let mut enemy_turns_json = Vec::new();

        let keep_turn_for_movement = is_dash || is_disengage;
        if !action_failed
            && !is_bonus_action
            && !is_reaction_intent
            && !keep_turn_for_movement
            && scene.in_combat
            && scene.has_live_hostiles()
        {
            let (logs, turns, ally_victory) =
                Self::advance_to_next_player_and_run_npcs(scene, entity_store);
            enemy_combat_logs = logs;
            enemy_turns_json = turns;
            if ally_victory {
                victory_achieved = true;
            }
        } else if !scene.in_combat || !scene.has_live_hostiles() {
            // Fora de combate (exploração narrativa): restaura orçamento e limpa flags por turno
            for p in scene.participants.iter_mut().filter(|p| p.is_player && !p.is_dead) {
                p.reset_turn_state();
            }
        }

        if !enemy_turns_json.is_empty() {
            if let Some(ref mut res_obj) = rules_result {
                if let Some(map) = res_obj.as_object_mut() {
                    map.insert("enemy_turns".to_string(), json!(enemy_turns_json));
                }
            } else {
                rules_result = Some(json!({
                    "status": "success",
                    "action": "environment_turn",
                    "enemy_turns": enemy_turns_json
                }));
            }
        }

        // 7. Monta a reação narrativa combinando texto da IA + logs mecânicos reais dos inimigos + banner de vitória
        let mut narrative_reaction = format!(
            "{}\n\n⚔️ [TURNO DO AMBIENTE / NPCs]:\n{}",
            player_text, environment_active_turn
        );

        if !enemy_combat_logs.is_empty() {
            narrative_reaction.push_str("\n\n🎲 **[ROLAGENS TÁTICAS DOS INIMIGOS E ALIADOS]:**\n");
            for line in &enemy_combat_logs {
                narrative_reaction.push_str(&format!("- {}\n", line));
            }
        }

        let (total_xp, xp_per_hero) = if victory_achieved {
            Self::award_combat_xp(scene, entity_store)
        } else {
            (0, 0)
        };

        if victory_achieved {
            narrative_reaction.push_str(&format!(
                "\n\n🏆 **[VITÓRIA TÁTICA! Todos os inimigos hostis foram abatidos!]**\n⭐ **[RECOMPENSA D&D 5e]: O grupo conquistou +{} XP para cada aventureiro (Total do combate: {} XP)!**\n🎒 *O campo de batalha está seguro e aberto para exploração, saque e investigação. Quando estiver pronto, use o botão 'Concluir Cena' para avançar a história.*",
                xp_per_hero, total_xp
            ));
        }

        // 8. Checagem de objetivos cumpridos
        let mut completed_obj_id = None;
        if let Some(obj_id) = parsed["completed_objective_id"].as_str() {
            if !scene.in_combat || !scene.has_live_hostiles() {
                scene.mark_objective_completed(obj_id);
                completed_obj_id = Some(obj_id.to_string());
            }
        }

        // 9. Checagem de resolução da cena respeitando a Trava de Batalha
        let mut scene_res = if fled_successfully {
            Some(SceneResolutionReason::PartyDeparted)
        } else if !scene.participants.iter().any(|p| p.is_player && !p.is_dead && p.current_hp > 0) {
            scene.in_combat = false;
            Some(SceneResolutionReason::PartyDefeated)
        } else {
            None
        };

        if scene_res.is_none()
            && (!scene.in_combat || !scene.has_live_hostiles())
            && parsed["party_departed"].as_bool().unwrap_or(false)
        {
            scene_res = Some(SceneResolutionReason::PartyDeparted);
        }

        if scene_res.is_none() {
            if let Some(reason) = scene.check_completion() {
                if !victory_achieved {
                    scene_res = Some(reason);
                }
            }
        }

        // 9.5 Vincula deslocamento narrativo (VIA3 / Livre) ao MapBlueprint
        if let Some(ref bp) = scene.map_blueprint {
            let combined = format!("{} {}", player_input, narrative_reaction).to_lowercase();
            let has_move_intent = [
                "recua", "aproxim", "cobertura", "junto", "frente", "atrás", "atras",
                "porta", "escond", "move", "caminh", "correr", "corre", "abriga",
                "refúgio", "refugio", "encost", "vai para", "ir para", "para o", "para a",
                "até o", "ate o", "até a", "ate a",
            ]
            .iter()
            .any(|kw| combined.contains(kw));

            if has_move_intent {
                let grid_max_x = (scene.grid_cols.unwrap_or(24) * 5) as f64 - 5.0;
                let grid_max_y = (scene.grid_rows.unwrap_or(16) * 5) as f64 - 5.0;
                let snap = |v: f64, hi: f64| (v.clamp(0.0, hi) / 5.0).round() * 5.0;

                let kind_matches = |kind: &str, txt: &str| -> bool {
                    match kind {
                        "well" => txt.contains("poço") || txt.contains("poco"),
                        "tree" => txt.contains("árvore") || txt.contains("arvore") || txt.contains("copa"),
                        "bush" => txt.contains("arbusto") || txt.contains("moita"),
                        "campfire" => txt.contains("fogueira") || txt.contains("fogo"),
                        "cart" => txt.contains("carroça") || txt.contains("carroca"),
                        "crates" => txt.contains("caixa") || txt.contains("barri"),
                        "boulder" => txt.contains("rocha") || txt.contains("pedregulho"),
                        _ => false,
                    }
                };

                let mut target_pos: Option<(f64, f64)> = None;

                let input_lower = player_input.to_lowercase();
                for p in &bp.canopy_props {
                    let name_hit = p
                        .name
                        .to_lowercase()
                        .split_whitespace()
                        .any(|w| w.len() >= 4 && input_lower.contains(w));
                    if name_hit || kind_matches(&p.kind, &input_lower) {
                        target_pos = Some((
                            snap(p.x + 5.0, grid_max_x),
                            snap(p.y, grid_max_y),
                        ));
                        break;
                    }
                }

                if target_pos.is_none() {
                    for p in &bp.canopy_props {
                        if kind_matches(&p.kind, &combined) {
                            target_pos = Some((
                                snap(p.x + 5.0, grid_max_x),
                                snap(p.y, grid_max_y),
                            ));
                            break;
                        }
                    }
                }

                if target_pos.is_none() {
                    for b in &bp.buildings {
                        let name_hit = b
                            .name
                            .to_lowercase()
                            .split_whitespace()
                            .any(|w| w.len() >= 5 && input_lower.contains(w));
                        if name_hit {
                            let (bx, by) = match b.door_side.as_deref() {
                                Some("north") => (b.x + b.width * 0.5, b.y - 5.0),
                                Some("west") => (b.x - 5.0, b.y + b.height * 0.5),
                                Some("east") => (b.x + b.width + 5.0, b.y + b.height * 0.5),
                                _ => (b.x + b.width * 0.5, b.y + b.height + 5.0),
                            };
                            target_pos = Some((snap(bx, grid_max_x), snap(by, grid_max_y)));
                            break;
                        }
                    }
                }

                if let Some((tx, ty)) = target_pos {
                    if let Some(actor) = scene.participants.iter_mut().find(|p| p.id == actor_id) {
                        let (cx, cy) = actor.position.unwrap_or((tx, ty));
                        let max_move = (actor.actions_budget.base_speed_ft as f64).max(25.0) + 10.0;
                        let d = ((tx - cx).powi(2) + (ty - cy).powi(2)).sqrt();
                        if d <= max_move {
                            actor.position = Some((tx, ty));
                        } else if d > 0.0 {
                            let ratio = (max_move - 5.0) / d;
                            let nx = ((cx + (tx - cx) * ratio).clamp(0.0, grid_max_x) / 5.0).round() * 5.0;
                            let ny = ((cy + (ty - cy) * ratio).clamp(0.0, grid_max_y) / 5.0).round() * 5.0;
                            actor.position = Some((nx, ny));
                        }
                    }
                }
            }
        }

        // 10. Registra turno no histórico da Cena Viva
        let typed_via = ViaType::from_str(via_type).unwrap_or(ViaType::Via1);
        let turn_record = SceneInteractionTurn {
            turn_number: scene.turn_history.len() as u32 + 1,
            actor_id: actor_id.to_string(),
            actor_name: actor_name.to_string(),
            via_type: typed_via,
            player_input: player_input.to_string(),
            mechanical_intent: mechanical_intent.clone(),
            rules_result: rules_result.clone(),
            environment_reaction: narrative_reaction.clone(),
        };
        scene.record_turn(turn_record);

        let memory_impacts_to_apply = parsed["memory_impacts"]
            .as_array()
            .cloned()
            .unwrap_or_default();

        Ok(EnvironmentTurnOutput {
            narrative_reaction,
            mechanical_intent,
            rules_result,
            completed_objective_id: completed_obj_id,
            scene_resolution: scene_res,
            memory_impacts_to_apply,
        })
    }

    pub(crate) fn extract_json(raw: &str) -> String {
        let trimmed = raw.trim();
        if let Some(start) = trimmed.find('{') {
            if let Some(end) = trimmed.rfind('}') {
                return trimmed[start..=end].to_string();
            }
        }
        trimmed.to_string()
    }

    fn build_offline_parsed_json(actor_name: &str, player_input: &str, via_type: &str) -> Value {
        let lower = player_input.to_lowercase();
        let is_investigation =
            lower.contains("rastr") || lower.contains("investig") || lower.contains("examin");
        let is_persuasion = lower.contains("convenc")
            || lower.contains("fal")
            || lower.contains("pergunt")
            || lower.contains("interrog");
        let off_script = Self::detect_off_script_intent(player_input);

        let intent = if is_investigation {
            json!({
                "action": "skill_check",
                "actor": actor_name,
                "skill": "Investigation",
                "dc": 12
            })
        } else if is_persuasion || off_script == Some("pact_or_betrayal") {
            json!({
                "action": "skill_check",
                "actor": actor_name,
                "skill": "Persuasion",
                "dc": 13
            })
        } else {
            Value::Null
        };

        let env_active_turn = if off_script.is_some() {
            "Surpreendidos pela guinada repentina fora do roteiro, os presentes mudam de postura — alianças estremecem e o ambiente reage ao desvio inesperado!"
        } else if is_investigation {
            "Das sombras do terreno, olhos hostis brilham na penumbra enquanto os inimigos ajustam sua formação tática!"
        } else if is_persuasion {
            "As figuras presentes reagem com tensão às suas palavras enquanto o ambiente permanece carregado de perigo."
        } else {
            "Os combatentes no campo de batalha cerram fileiras e respondem imediatamente com ferro e movimento tático!"
        };

        json!({
            "player_resolution_text": format!("{} executa sua manobra ({}) com determinação: \"{}\".", actor_name, via_type, player_input),
            "environment_active_turn": env_active_turn,
            "mechanical_intent": intent,
            "completed_objective_id": null,
            "party_departed": false,
            "memory_impacts": []
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::narrative::entity_store::{EntityDndStats, EntityType, WorldEntitySheet};
    use crate::narrative::living_scene::{ActionsBudget, TurnParticipant};

    #[test]
    fn test_award_combat_xp_distribution_and_level_up() {
        let test_dir = std::env::temp_dir().join(format!("test_rpg_xp_{}", uuid::Uuid::new_v4()));
        let store = EntityStore::new(&test_dir).unwrap();

        // Cria herói nível 1 com 0 XP
        let mut hero = WorldEntitySheet::new("hero_1", "Grommash", EntityType::Player, "Guerreiro");
        hero.dnd_stats = Some(EntityDndStats::default());
        hero.custom_flags.insert("xp".to_string(), json!(0));
        hero.custom_flags.insert("level".to_string(), json!(1));
        store.save_player_entity(&hero).unwrap();

        let mut scene = LivingScene::new(
            "camp_test",
            "Batalha na Entrada",
            "Floresta",
            1,
            vec![],
            vec![
                TurnParticipant {
                    id: "hero_1".to_string(),
                    name: "Grommash".to_string(),
                    is_player: true,
                    is_hostile: false,
                    initiative: 15,
                    initiative_roll: 13,
                    initiative_modifier: 2,
                    current_hp: 20,
                    max_hp: 20,
                    armor_class: 16,
                    is_dead: false,
                    actions_budget: ActionsBudget::default(),
                    position: Some((10.0, 20.0)),
                    token_role: Some("Fighter".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: Vec::new(),
                },
                TurnParticipant {
                    id: "goblin_1".to_string(),
                    name: "Goblin Batedor".to_string(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 12,
                    initiative_roll: 10,
                    initiative_modifier: 2,
                    current_hp: 0,
                    max_hp: 7,
                    armor_class: 13,
                    is_dead: true,
                    actions_budget: ActionsBudget::default(),
                    position: Some((30.0, 20.0)),
                    token_role: Some("Inimigo".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: Vec::new(),
                },
                TurnParticipant {
                    id: "boss_1".to_string(),
                    name: "Chefe Goblin Klarg".to_string(),
                    is_player: false,
                    is_hostile: true,
                    initiative: 8,
                    initiative_roll: 7,
                    initiative_modifier: 1,
                    current_hp: 0,
                    max_hp: 25,
                    armor_class: 15,
                    is_dead: true,
                    actions_budget: ActionsBudget::default(),
                    position: Some((40.0, 20.0)),
                    token_role: Some("Chefe".to_string()),
                    token_image: None,
                    sprite_coords: None,
                    active_conditions: Vec::new(),
                },
            ],
        );

        let (total_xp, per_hero) = EnvironmentAgent::award_combat_xp(&mut scene, &store);
        // 50 (batedor) + 200 (chefe) = 250 XP
        assert_eq!(total_xp, 250);
        assert_eq!(per_hero, 250);
        assert!(scene.xp_awarded);
        assert_eq!(scene.total_xp_awarded, 250);

        // Verifica que o herói recebeu o XP no EntityStore
        let updated_hero = store.get_player_entity("hero_1").unwrap().unwrap();
        assert_eq!(updated_hero.custom_flags["xp"], json!(250));
        assert_eq!(updated_hero.custom_flags["level"], json!(1)); // 250 < 300 (nível 2)

        // Se conceder mais 100 XP (passando de 300 XP), deve subir para nível 2!
        scene.xp_awarded = false;
        let mut second_scene = LivingScene::new(
            "camp_test",
            "Emboscada Seguinte",
            "Trilha",
            1,
            vec![],
            vec![TurnParticipant {
                id: "orc_1".to_string(),
                name: "Guerreiro Orc".to_string(),
                is_player: false,
                is_hostile: true,
                initiative: 10,
                initiative_roll: 9,
                initiative_modifier: 1,
                current_hp: 0,
                max_hp: 15,
                armor_class: 13,
                is_dead: true,
                actions_budget: ActionsBudget::default(),
                position: Some((20.0, 20.0)),
                token_role: Some("Inimigo".to_string()),
                token_image: None,
                sprite_coords: None,
                active_conditions: Vec::new(),
            }],
        );

        let (tot2, per2) = EnvironmentAgent::award_combat_xp(&mut second_scene, &store);
        assert_eq!(tot2, 100);
        assert_eq!(per2, 100);

        let hero_after = store.get_player_entity("hero_1").unwrap().unwrap();
        assert_eq!(hero_after.custom_flags["xp"], json!(350));
        assert_eq!(hero_after.custom_flags["level"], json!(2)); // 350 >= 300 -> Nível 2!
        let _ = std::fs::remove_dir_all(&test_dir);
    }

    fn mk_test_participant(
        id: &str,
        name: &str,
        is_player: bool,
        is_hostile: bool,
        hp: i32,
        ac: i32,
        pos: (f64, f64),
    ) -> TurnParticipant {
        TurnParticipant {
            id: id.to_string(),
            name: name.to_string(),
            is_player,
            is_hostile,
            initiative: if is_player { 16 } else { 10 },
            initiative_roll: 14,
            initiative_modifier: 2,
            current_hp: hp,
            max_hp: hp.max(10),
            armor_class: ac,
            is_dead: false,
            actions_budget: ActionsBudget::default(),
            position: Some(pos),
            token_role: Some(if is_player { "Player".into() } else { "Inimigo".into() }),
            token_image: None,
            sprite_coords: None,
            active_conditions: Vec::new(),
        }
    }

    #[test]
    fn test_m2_death_saves_reaction_reset_and_surprised_cleanup() {
        let test_dir = std::env::temp_dir().join(format!("test_rpg_m2_ds_{}", uuid::Uuid::new_v4()));
        let store = EntityStore::new(&test_dir).unwrap();

        let mut p1 = mk_test_participant("hero_1", "Alden", true, false, 20, 16, (10.0, 10.0));
        p1.initiative = 18;
        p1.actions_budget.reaction_used = true;
        p1.add_condition("Surprised");
        p1.add_condition("SneakUsedThisTurn");

        let mut p2 = mk_test_participant("hero_2", "Lyra", true, false, 0, 14, (15.0, 10.0));
        p2.initiative = 16;
        p2.actions_budget.reaction_used = true;

        let mut orc = mk_test_participant("orc_1", "Orc", false, true, 15, 13, (25.0, 10.0));
        orc.initiative = 10;

        let mut scene = LivingScene::new("c_ds", "Emboscada", "Estrada", 1, vec![], vec![p1, p2, orc]);
        scene.in_combat = true;
        scene.current_participant_index = 0;

        let (logs, _turns, _victory) = EnvironmentAgent::advance_to_next_player_and_run_npcs(&mut scene, &store);

        // Surprised cleared when leaving p1's turn
        assert!(!scene.participants[0].has_condition("Surprised"));
        // Reaction resets when a participant's OWN turn starts; if p1 became active again, SneakUsedThisTurn cleared too
        let active_idx = scene.current_participant_index;
        assert!(!scene.participants[active_idx].actions_budget.reaction_used);
        if active_idx == 0 {
            assert!(!scene.participants[0].has_condition("SneakUsedThisTurn"));
        }
        let p2_after = &scene.participants[1];
        let has_ds_cond = p2_after.active_conditions.iter().any(|c| {
            c.starts_with("DeathSuccess:") || c.starts_with("DeathFailure:") || c == "Stabilized"
        }) || p2_after.is_dead || p2_after.current_hp > 0;
        assert!(has_ds_cond || logs.iter().any(|l| l.contains("[DEATH SAVE]")));
        let _ = std::fs::remove_dir_all(&test_dir);
    }

    #[tokio::test]
    async fn test_m2_failed_action_preserves_budget_and_cunning_dash_rogue_gate() {
        let test_dir = std::env::temp_dir().join(format!("test_rpg_m2_act_{}", uuid::Uuid::new_v4()));
        let store = EntityStore::new(&test_dir).unwrap();

        let mut rogue = WorldEntitySheet::new("r1", "Vex", EntityType::Player, "Ladina");
        let mut dnd = EntityDndStats::default();
        dnd.ability_scores.insert("DEX".to_string(), 16);
        rogue.dnd_stats = Some(dnd);
        rogue.custom_flags.insert("class_name".to_string(), json!("Rogue"));
        rogue.custom_flags.insert("level".to_string(), json!(2));
        store.save_player_entity(&rogue).unwrap();

        let mut wizard = WorldEntitySheet::new("w1", "Gale", EntityType::Player, "Mago");
        let mut wdnd = EntityDndStats::default();
        wdnd.max_hp = 12;
        wdnd.current_hp = 12;
        wdnd.ability_scores.insert("INT".to_string(), 16);
        wizard.dnd_stats = Some(wdnd);
        wizard.custom_flags.insert("class_name".to_string(), json!("Wizard"));
        wizard.custom_flags.insert("level".to_string(), json!(1));
        store.save_player_entity(&wizard).unwrap();

        let mut scene = LivingScene::new(
            "c_act",
            "Beco",
            "Cidade",
            1,
            vec![],
            vec![
                mk_test_participant("w1", "Gale", true, false, 12, 12, (0.0, 0.0)),
                mk_test_participant("r1", "Vex", true, false, 16, 15, (5.0, 0.0)),
                mk_test_participant("g1", "Goblin", false, true, 12, 13, (60.0, 0.0)),
            ],
        );
        scene.in_combat = true;
        scene.current_participant_index = 0;

        let agent = EnvironmentAgent::new(String::new());
        let mut camp = crate::state::CampaignState::new();

        // 1) Wizard without spell slots trying Shield/Magic Missile -> NO_SPELL_SLOT error -> action_used remains false and turn does not advance
        let out_err = agent
            .process_turn_with_locale(
                &mut scene,
                "w1",
                "Gale",
                "via3",
                "Lanço Mísseis Mágicos no Goblin",
                None,
                &mut camp,
                &store,
                Some("pt-BR"),
            )
            .await
            .unwrap();
        assert_eq!(
            out_err.rules_result.as_ref().and_then(|r| r["status"].as_str()),
            Some("error")
        );
        assert!(!scene.participants[0].actions_budget.action_used);
        assert_eq!(scene.current_participant_index, 0);

        // 2) Rogue lvl 2 uses Cunning Action: Dash -> ONLY bonus_action_used=true, speed becomes base*2 (1x bonus movement), turn does NOT advance
        scene.current_participant_index = 1;
        let _out_cunning = agent
            .process_turn_with_locale(
                &mut scene,
                "r1",
                "Vex",
                "via2",
                "Ação Ardilosa: Disparada para flanquear",
                Some("rogue_cunning_dash"),
                &mut camp,
                &store,
                Some("pt-BR"),
            )
            .await
            .unwrap();
        assert!(scene.participants[1].actions_budget.bonus_action_used);
        assert!(!scene.participants[1].actions_budget.action_used);
        assert_eq!(scene.participants[1].actions_budget.movement_remaining_ft, 60);
        assert_eq!(scene.current_participant_index, 1);

        let _ = std::fs::remove_dir_all(&test_dir);
    }

    #[test]
    fn test_m2_xp_scaling_hit_die_slots_and_npc_tactical_rules() {
        let test_dir = std::env::temp_dir().join(format!("test_rpg_m2_npc_{}", uuid::Uuid::new_v4()));
        let store = EntityStore::new(&test_dir).unwrap();

        let mut mage = WorldEntitySheet::new("m1", "Lyra", EntityType::Player, "Maga");
        let mut mdnd = EntityDndStats::default();
        mdnd.max_hp = 8;
        mdnd.current_hp = 8;
        mdnd.ability_scores.insert("CON".to_string(), 14); // +2 -> d6 avg 4 + 2 = +6 HP per level
        mdnd.ability_scores.insert("INT".to_string(), 16);
        mage.dnd_stats = Some(mdnd);
        mage.custom_flags.insert("class_name".to_string(), json!("Wizard"));
        mage.custom_flags.insert("level".to_string(), json!(1));
        mage.custom_flags.insert("xp".to_string(), json!(0));
        store.save_player_entity(&mage).unwrap();

        let mut p_mage = mk_test_participant("m1", "Lyra", true, false, 8, 12, (10.0, 10.0));
        p_mage.max_hp = 8;
        p_mage.add_condition("Concentration:Bless");

        let mut barb = mk_test_participant("b1", "Grom", true, false, 30, 15, (20.0, 10.0));
        barb.add_condition("Raging");

        let mut dead_goblin = mk_test_participant("g0", "Goblin Morto", false, true, 0, 12, (40.0, 10.0));
        dead_goblin.max_hp = 15; // Goblin = 50 XP
        dead_goblin.is_dead = true;
        let mut boss = mk_test_participant("boss", "Chefe Hobgoblin", false, true, 0, 16, (50.0, 10.0));
        boss.max_hp = 30; // Chefe = 200 XP
        boss.token_role = Some("Chefe".into());
        boss.is_dead = true;
        let mut extra = mk_test_participant("g2", "Orc", false, true, 0, 13, (60.0, 10.0));
        extra.max_hp = 15; // Orc = 100 XP
        extra.is_dead = true;
        let mut extra2 = mk_test_participant("g3", "Orc Chefe", false, true, 0, 14, (65.0, 10.0));
        extra2.max_hp = 25;
        extra2.token_role = Some("Chefe".into());
        extra2.is_dead = true; // Chefe = 200 XP => Total 550 XP!

        let mut xp_scene = LivingScene::new(
            "c_xp",
            "Arena",
            "Caverna",
            1,
            vec![],
            vec![p_mage, barb, dead_goblin, boss, extra, extra2],
        );
        let (tot, per) = EnvironmentAgent::award_combat_xp(&mut xp_scene, &store);
        assert_eq!(tot, 550);
        assert_eq!(per, 550);

        let updated = store.get_player_entity("m1").unwrap().unwrap();
        assert_eq!(updated.custom_flags["level"], json!(2));
        assert_eq!(updated.custom_flags["proficiency_bonus"], json!(2));
        let udnd = updated.dnd_stats.unwrap();
        assert_eq!(udnd.max_hp, 14); // 8 + (4 + 2)
        assert_eq!(udnd.spell_slots_total.get(&1).copied(), Some(3)); // Wizard lvl 2 gets 3 lvl-1 slots
        assert_eq!(xp_scene.participants[0].max_hp, 14);

        // NPC moving away from player triggers Opportunity Attack, and Rage reduces B/P/S damage
        let mut oa_scene = LivingScene::new(
            "c_oa",
            "Corredor",
            "Forte",
            1,
            vec![],
            vec![
                mk_test_participant("hero", "Alden", true, false, 30, 16, (10.0, 10.0)),
                mk_test_participant("bandit", "Bandido", false, true, 12, 12, (15.0, 10.0)),
            ],
        );
        oa_scene.in_combat = true;
        oa_scene.current_participant_index = 0;
        let mut oa_logs = Vec::new();
        let mut oa_turns = Vec::new();
        EnvironmentAgent::trigger_opportunity_attacks_on_npc_move(
            &mut oa_scene,
            1,
            (15.0, 10.0),
            (40.0, 10.0),
            &store,
            &mut oa_logs,
            &mut oa_turns,
        );
        assert!(oa_scene.participants[0].actions_budget.reaction_used);

        // Twist hook and SkeletonAgent offline repair
        let mut res = Some(json!({ "d20_roll": 20, "is_critical": true }));
        let mut txt = String::from("Ataque!");
        EnvironmentAgent::apply_twist_hook(&mut res, &mut txt, Some("sabotage"));
        assert!(res.as_ref().unwrap()["twist_hook"]["trigger"] == json!("nat_20"));
        assert!(res.as_ref().unwrap()["off_script_twist"] == json!(true));
        assert!(txt.contains("DESVIO DE ROTEIRO DETECTADO"));

        let _ = std::fs::remove_dir_all(&test_dir);
    }

    #[tokio::test]
    async fn test_m2_r2_bless_shield_of_faith_slots_and_level1_rogue_cunning_dash() {
        let test_dir = std::env::temp_dir().join(format!("test_rpg_m2_r2_env_{}", uuid::Uuid::new_v4()));
        let store = EntityStore::new(&test_dir).unwrap();

        // Cleric with 0 lvl-1 slots initially
        let mut cleric = WorldEntitySheet::new("cl_1", "Pike", EntityType::Player, "Clériga");
        let mut cdnd = EntityDndStats::default();
        cdnd.max_hp = 20;
        cdnd.current_hp = 20;
        cdnd.spell_slots_total.insert(1, 2);
        cdnd.spell_slots_used.insert(1, 2);
        cleric.dnd_stats = Some(cdnd);
        cleric.custom_flags.insert("class_name".to_string(), json!("Cleric"));
        cleric.custom_flags.insert("level".to_string(), json!(2));
        store.save_player_entity(&cleric).unwrap();

        // Level-1 Rogue with token_role: Some("Rogue")
        let mut rogue1 = WorldEntitySheet::new("r1", "Lira", EntityType::Player, "Ladina");
        rogue1.dnd_stats = Some(EntityDndStats::default());
        rogue1.custom_flags.insert("class_name".to_string(), json!("Rogue"));
        rogue1.custom_flags.insert("level".to_string(), json!(1));
        store.save_player_entity(&rogue1).unwrap();

        let p_cleric = mk_test_participant("cl_1", "Pike", true, false, 20, 14, (10.0, 10.0));
        let mut p_rog1 = mk_test_participant("r1", "Lira", true, false, 15, 13, (12.0, 10.0));
        p_rog1.token_role = Some("Rogue".to_string());
        let goblin = mk_test_participant("g1", "Goblin", false, true, 12, 12, (30.0, 10.0));

        let mut scene = LivingScene::new(
            "c_r2_env",
            "Cripta",
            "Altar",
            1,
            vec![],
            vec![p_cleric.clone(), p_rog1, goblin],
        );
        scene.in_combat = true;
        scene.current_participant_index = 0;

        let mut camp = CampaignState::with_id_and_room("c_r2_env", "R2ENV");
        let agent = EnvironmentAgent::new(String::new());

        // 1) 0-slot Cleric casting Bless -> NO_SPELL_SLOT, no Concentrating:Bless, action_used == false
        let out_bless_0 = agent
            .process_turn_with_locale(
                &mut scene,
                "cl_1",
                "Pike",
                "via1",
                "Conjuro Bless para abençoar o grupo",
                Some("cleric_bless"),
                &mut camp,
                &store,
                Some("pt-BR"),
            )
            .await
            .unwrap();
        let rr_b0 = out_bless_0.rules_result.unwrap();
        assert_eq!(rr_b0["status"].as_str(), Some("error"));
        assert_eq!(rr_b0["code"].as_str(), Some("NO_SPELL_SLOT"));
        assert!(!scene.participants[0].actions_budget.action_used);
        assert_eq!(scene.participants[0].get_concentration(), None);
        assert_eq!(scene.current_participant_index, 0);

        // 2) 0-slot Cleric casting Shield of Faith -> NO_SPELL_SLOT, no BonusAC:2, bonus_action_used == false
        let out_sof_0 = agent
            .process_turn_with_locale(
                &mut scene,
                "cl_1",
                "Pike",
                "via2",
                "Conjuro Shield of Faith em mim",
                Some("shield_of_faith"),
                &mut camp,
                &store,
                Some("pt-BR"),
            )
            .await
            .unwrap();
        let rr_s0 = out_sof_0.rules_result.unwrap();
        assert_eq!(rr_s0["status"].as_str(), Some("error"));
        assert_eq!(rr_s0["code"].as_str(), Some("NO_SPELL_SLOT"));
        assert!(!scene.participants[0].actions_budget.bonus_action_used);
        assert_eq!(scene.participants[0].effective_armor_class(), 14);

        // Give Cleric 2 fresh 1st-level slots
        let mut cleric_refill = store.get_player_entity("cl_1").unwrap().unwrap();
        cleric_refill.dnd_stats.as_mut().unwrap().spell_slots_used.insert(1, 0);
        store.save_player_entity(&cleric_refill).unwrap();

        // 3) 1+ slot Cleric casts Shield of Faith -> BonusAC:2 (+2 AC == 16), Concentrating:Shield of Faith, bonus_action_used == true
        let out_sof_1 = agent
            .process_turn_with_locale(
                &mut scene,
                "cl_1",
                "Pike",
                "via2",
                "Conjuro Shield of Faith em Pike",
                Some("shield_of_faith"),
                &mut camp,
                &store,
                Some("pt-BR"),
            )
            .await
            .unwrap();
        let rr_s1 = out_sof_1.rules_result.unwrap();
        assert_eq!(rr_s1["status"].as_str(), Some("success"));
        assert!(scene.participants[0].has_condition("BonusAC:2"));
        assert_eq!(scene.participants[0].effective_armor_class(), 16);
        assert_eq!(scene.participants[0].get_concentration().as_deref(), Some("Shield of Faith"));
        assert!(scene.participants[0].actions_budget.bonus_action_used);
        assert_eq!(scene.current_participant_index, 0);

        // 4) 1+ slot Cleric casts Bless -> consumes 2nd slot, sets Concentrating:Bless, action_used == true
        let out_bless_1 = agent
            .process_turn_with_locale(
                &mut scene,
                "cl_1",
                "Pike",
                "via1",
                "Conjuro Bless",
                Some("cleric_bless"),
                &mut camp,
                &store,
                Some("pt-BR"),
            )
            .await
            .unwrap();
        let rr_b1 = out_bless_1.rules_result.unwrap();
        assert_eq!(rr_b1["status"].as_str(), Some("success"));
        assert_eq!(scene.participants[0].get_concentration().as_deref(), Some("Bless"));
        let cleric_after = store.get_player_entity("cl_1").unwrap().unwrap();
        assert_eq!(cleric_after.dnd_stats.as_ref().unwrap().spell_slots_used.get(&1).copied(), Some(2));

        // 5) Level-1 Rogue with token_role="Rogue" calling rogue_cunning_dash -> CLASS_FEATURE_UNAVAILABLE, bonus_action_used == false
        scene.current_participant_index = 1;
        let out_r1 = agent
            .process_turn_with_locale(
                &mut scene,
                "r1",
                "Lira",
                "via2",
                "Ação Ardilosa: Disparada",
                Some("rogue_cunning_dash"),
                &mut camp,
                &store,
                Some("pt-BR"),
            )
            .await
            .unwrap();
        let rr_r1 = out_r1.rules_result.unwrap();
        assert_eq!(rr_r1["status"].as_str(), Some("error"));
        assert_eq!(rr_r1["code"].as_str(), Some("CLASS_FEATURE_UNAVAILABLE"));
        assert!(!scene.participants[1].actions_budget.bonus_action_used);

        let _ = std::fs::remove_dir_all(&test_dir);
    }

    #[test]
    fn test_m2_r2_uncanny_dodge_ready_npc_attacks_and_xp_spell_slots_schema() {
        crate::dice::clear_test_rolls();
        let test_dir = std::env::temp_dir().join(format!("test_rpg_m2_r2_ud_{}", uuid::Uuid::new_v4()));
        let store = EntityStore::new(&test_dir).unwrap();

        let mut rogue = WorldEntitySheet::new("r1", "Vex", EntityType::Player, "Ladina");
        rogue.dnd_stats = Some(EntityDndStats {
            max_hp: 40,
            current_hp: 40,
            ..Default::default()
        });
        rogue.custom_flags.insert("class_name".to_string(), json!("Rogue"));
        rogue.custom_flags.insert("level".to_string(), json!(5));
        store.save_player_entity(&rogue).unwrap();

        let mut p_rogue = mk_test_participant("r1", "Vex", true, false, 40, 12, (10.0, 10.0));
        p_rogue.add_condition("UncannyDodgeReady");
        let gob_a = mk_test_participant("g1", "Goblin A", false, true, 15, 12, (14.0, 10.0));
        let gob_b = mk_test_participant("g2", "Goblin B", false, true, 15, 12, (15.0, 10.0));

        let mut scene = LivingScene::new(
            "c_r2_ud",
            "Beco",
            "Cidade",
            1,
            vec![],
            vec![p_rogue, gob_a, gob_b],
        );
        scene.in_combat = true;
        scene.current_participant_index = 0;

        // Two goblins hit Vex: each rolls 18 to-hit (+4=22 >= 12) and 6 on 1d6 (+1 = 7 raw dmg).
        // First goblin hit halves 7 -> 3 and removes UncannyDodgeReady; second goblin hit deals full 7 -> total 10 lost (40 -> 30).
        crate::dice::push_test_rolls(&[18, 6, 18, 6]);
        let (logs, _turns, _victory) =
            EnvironmentAgent::advance_to_next_player_and_run_npcs(&mut scene, &store);
        assert_eq!(scene.participants[0].current_hp, 30);
        assert!(!scene.participants[0].has_condition("UncannyDodgeReady"));
        assert!(logs.iter().any(|l| l.contains("[Esquiva Sobrenatural]")));

        // Verify grant_xp_to_party emits {"total": ..., "used": ...} in full_sheet.spellSlots.levels
        let xp_dir = std::env::temp_dir().join(format!("test_rpg_m2_r2_xp_{}", uuid::Uuid::new_v4()));
        let xp_store = EntityStore::new(&xp_dir).unwrap();
        let mut mage = WorldEntitySheet::new("m1", "Lyra", EntityType::Player, "Maga");
        let mut mdnd = EntityDndStats::default();
        mdnd.max_hp = 8;
        mdnd.current_hp = 8;
        mdnd.ability_scores.insert("CON".to_string(), 14);
        mage.dnd_stats = Some(mdnd);
        mage.custom_flags.insert("class_name".to_string(), json!("Wizard"));
        mage.custom_flags.insert("level".to_string(), json!(1));
        mage.custom_flags.insert("xp".to_string(), json!(0));
        mage.custom_flags.insert("full_sheet".to_string(), json!({ "level": 1 }));
        xp_store.save_player_entity(&mage).unwrap();

        let p_mage = mk_test_participant("m1", "Lyra", true, false, 8, 12, (10.0, 10.0));
        let mut dead_boss = mk_test_participant("b1", "Chefe", false, true, 0, 14, (20.0, 10.0));
        dead_boss.token_role = Some("Chefe".into());
        dead_boss.is_dead = true;
        let mut dead_orc = mk_test_participant("o1", "Orc", false, true, 0, 13, (25.0, 10.0));
        dead_orc.is_dead = true; // Total 300 XP -> Wizard Lv 1 -> 2
        let mut xp_scene = LivingScene::new("c_xp2", "Arena", "Sala", 1, vec![], vec![p_mage, dead_boss, dead_orc]);
        let (tot, _) = EnvironmentAgent::award_combat_xp(&mut xp_scene, &xp_store);
        assert_eq!(tot, 300);

        let updated = xp_store.get_player_entity("m1").unwrap().unwrap();
        let lvl1_slot = &updated.custom_flags["full_sheet"]["spellSlots"]["levels"]["1"];
        assert_eq!(lvl1_slot, &json!({ "total": 3, "used": 0 }));
        assert!(lvl1_slot.get("max").is_none());
        assert!(lvl1_slot.get("current").is_none());

        crate::dice::clear_test_rolls();
        let _ = std::fs::remove_dir_all(&xp_dir);
        let _ = std::fs::remove_dir_all(&test_dir);
    }
}

