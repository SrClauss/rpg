use crate::map::BattleGrid;
use reqwest::Client;
use serde_json::{json, Value};
use std::error::Error;
use std::time::Duration;

pub struct DeepSeekClient {
    pub api_key: String,
    pub base_url: String,
    pub client: Client,
}

impl DeepSeekClient {
    pub fn new(api_key: String, base_url: Option<String>) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(45))
            .build()
            .unwrap_or_else(|_| Client::new());

        Self {
            api_key,
            base_url: base_url.unwrap_or_else(|| "https://api.deepseek.com".to_string()),
            client,
        }
    }

    /// Atua como Linter Literário: emite parecer crítico e diretrizes de reescrita para prosa
    pub async fn critique_text(
        &self,
        text_to_review: &str,
        guidelines: &str,
    ) -> Result<String, Box<dyn Error>> {
        let system_msg = "Você é um editor literário implacável e árbitro de coerência dramática. \
                          Sua missão é ler o rascunho de uma cena de RPG, identificar e podar impiedosamente: \
                          clichês óbvios, explicações didáticas artificiais (infodump), inconsistências psicológicas \
                          e ritmos truncados. Forneça uma análise concisa (entre 150 e 250 palavras) com instruções \
                          claras para que o escritor reescreva a cena em seu potencial máximo de maturidade, \
                          verossimilhança e densidade sensorial.";

        let user_content = format!(
            "DIRETRIZES DA CENA:\n{}\n\n---\nRASCUNHO PARA REVISÃO:\n{}",
            guidelines, text_to_review
        );

        self.chat_completion(system_msg, &user_content, 0.7, 1000)
            .await
    }

    /// Atua como Linter Técnico para scripts Rhai / regras (baixa temperatura, sem floreio literário)
    pub async fn lint_code(
        &self,
        code_to_review: &str,
        guidelines: &str,
    ) -> Result<String, Box<dyn Error>> {
        let system_msg = "Você é um analisador estático e linter estrito de código Rhai para motor D&D 5e em Rust. \
                          Avalie exclusivamente sintaxe, tipos, assinaturas de função e lógica mecânica. \
                          Seja objetivo e técnico. Se não houver erros, responda exatamente: SCRIPT_VALIDO";

        let user_content = format!(
            "REGRAS DE VALIDAÇÃO:\n{}\n\n---\nCÓDIGO PARA REVISÃO:\n{}",
            guidelines, code_to_review
        );

        self.chat_completion(system_msg, &user_content, 0.1, 800)
            .await
    }

    /// Gera código puro (Rhai/Rust) para testes de QA ou implementações,
    /// com baixa temperatura para determinismo sintático e remoção automática de markdown code fences.
    pub async fn generate_code(
        &self,
        system_msg: &str,
        user_content: &str,
    ) -> Result<String, Box<dyn Error>> {
        let raw = self
            .chat_completion(system_msg, user_content, 0.1, 4096)
            .await?;
        Ok(Self::strip_markdown_code_fences(&raw))
    }

    /// Realiza chamada direta de chat completion à API DeepSeek
    pub async fn chat_completion(
        &self,
        system_msg: &str,
        user_content: &str,
        temperature: f32,
        max_tokens: u32,
    ) -> Result<String, Box<dyn Error>> {
        let url = format!("{}/chat/completions", self.base_url);

        let body = json!({
            "model": "deepseek-chat",
            "messages": [
                { "role": "system", "content": system_msg },
                { "role": "user", "content": user_content }
            ],
            "temperature": temperature,
            "max_tokens": max_tokens
        });

        let response = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", self.api_key))
            .header("Content-Type", "application/json")
            .json(&body)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if !status.is_success() {
            return Err(
                format!("Erro na API DeepSeek (Status {}): {}", status, response_text).into(),
            );
        }

        let res_json: Value = serde_json::from_str(&response_text)?;
        let content = res_json["choices"][0]["message"]["content"]
            .as_str()
            .unwrap_or("")
            .to_string();

        crate::llm::telemetry::record_llm_trace(
            "deepseek",
            "deepseek-chat",
            system_msg,
            user_content,
            &content,
        );

        Ok(content)
    }

    /// Remove delimitadores markdown de blocos de código (ex: ```rhai ... ``` ou ```rust ... ```)
    /// extraindo apenas o código-fonte puro. Remove prosa externa/conversacional caso presente.
    pub fn strip_markdown_code_fences(content: &str) -> String {
        if !content.contains("```") {
            return content.trim().to_string();
        }

        let mut blocks = Vec::new();
        let mut rest = content;

        while let Some(start) = rest.find("```") {
            let after_fence = &rest[start + 3..];
            // Pula a linha do identificador da linguagem (ex: "rhai\n", "rust\n")
            let code_start = if let Some(newline) = after_fence.find('\n') {
                &after_fence[newline + 1..]
            } else {
                let non_alpha = after_fence
                    .find(|c: char| !c.is_alphanumeric() && c != '_' && c != '-')
                    .unwrap_or(0);
                &after_fence[non_alpha..]
            };

            if let Some(end) = code_start.find("```") {
                let code = code_start[..end].trim();
                if !code.is_empty() {
                    blocks.push(code);
                }
                rest = &code_start[end + 3..];
            } else {
                let code = code_start.trim();
                if !code.is_empty() {
                    blocks.push(code);
                }
                break;
            }
        }

        if !blocks.is_empty() {
            blocks.join("\n\n")
        } else if content.contains("```") {
            String::new()
        } else {
            content.trim().to_string()
        }
    }

    /// Schema JSON alinhado com BattleGrid (Grid Quadrado: x, y, squares)
    fn get_grid_tool_schema() -> Value {
        json!({
            "type": "function",
            "function": {
                "name": "generate_battle_grid",
                "description": "Gera um mapa de combate tático em grid quadrado de RPG de mesa (D&D 5e) com coordenadas (x, y), regiões de terreno e tokens.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "width": { "type": "integer", "description": "Largura do grid em quadros (ex: 8 a 15)" },
                        "height": { "type": "integer", "description": "Altura do grid em quadros (ex: 6 a 12)" },
                        "theme": { "type": "string", "description": "Tema/nome do ambiente (ex: 'Caverna dos Goblins')" },
                        "regions": {
                            "type": "array",
                            "description": "Regiões contínuas do terreno agrupando múltiplos quadros (x, y)",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "name": { "type": "string" },
                                    "terrain_type": {
                                        "type": "string",
                                        "enum": ["Obstacle", "Difficult", "CoverHalf", "CoverThreeQuarters"]
                                    },
                                    "description": { "type": "string" },
                                    "squares": {
                                        "type": "array",
                                        "items": {
                                            "type": "object",
                                            "properties": {
                                                "x": { "type": "integer" },
                                                "y": { "type": "integer" }
                                            },
                                            "required": ["x", "y"]
                                        }
                                    }
                                },
                                "required": ["name", "terrain_type", "description", "squares"]
                            }
                        },
                        "spawn_points_players": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "x": { "type": "integer" },
                                    "y": { "type": "integer" }
                                },
                                "required": ["x", "y"]
                            }
                        },
                        "tokens": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "id": { "type": "string" },
                                    "name": { "type": "string" },
                                    "token_type": {
                                        "type": "string",
                                        "enum": ["Hero", "Enemy", "Neutral"]
                                    },
                                    "position": {
                                        "type": "object",
                                        "properties": {
                                            "x": { "type": "integer" },
                                            "y": { "type": "integer" }
                                        },
                                        "required": ["x", "y"]
                                    },
                                    "hp": { "type": "integer" },
                                    "max_hp": { "type": "integer" }
                                },
                                "required": ["id", "name", "token_type", "position", "hp", "max_hp"]
                            }
                        }
                    },
                    "required": ["width", "height", "theme", "regions", "spawn_points_players", "tokens"]
                }
            }
        })
    }

    pub async fn generate_grid(&self, prompt: &str) -> Result<BattleGrid, Box<dyn Error>> {
        let url = format!("{}/chat/completions", self.base_url);

        let body = json!({
            "model": "deepseek-chat",
            "messages": [
                {
                    "role": "system",
                    "content": "Você é um Mestre de RPG especialista em D&D 5e. Quando solicitado para criar uma cena de combate, invoque SEMPRE a ferramenta `generate_battle_grid`. Cada quadro (x, y) representa 5 pés. Agrupe elementos do terreno em `regions` usando `squares: [{x, y}]`."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            "tools": [Self::get_grid_tool_schema()],
            "tool_choice": {
                "type": "function",
                "function": { "name": "generate_battle_grid" }
            }
        });

        let response = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", self.api_key))
            .header("Content-Type", "application/json")
            .json(&body)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if !status.is_success() {
            return Err(format!(
                "Erro na API DeepSeek (Status {}): {}",
                status, response_text
            )
            .into());
        }

        let res_json: Value = serde_json::from_str(&response_text)?;
        let tool_calls = res_json["choices"][0]["message"]["tool_calls"]
            .as_array()
            .ok_or("LLM não retornou tool_calls válidos")?;

        if tool_calls.is_empty() {
            return Err("LLM retornou tool_calls vazio".into());
        }

        let arguments_str = tool_calls[0]["function"]["arguments"]
            .as_str()
            .ok_or("Argumentos da função não são uma string válida")?;

        let args_val: Value = serde_json::from_str(arguments_str)?;
        let grid: BattleGrid = serde_json::from_value(args_val)?;

        Ok(grid)
    }

    pub async fn analyze_map_vision(
        &self,
        image_bytes: &[u8],
        prompt: &str,
    ) -> Result<Value, Box<dyn Error>> {
        let url = format!("{}/chat/completions", self.base_url);
        let base64_image =
            base64::Engine::encode(&base64::engine::general_purpose::STANDARD, image_bytes);

        let system_prompt = "Você é um especialista em visão computacional e análise geométrica de mapas táticos de RPG (D&D 5e). \
        Analise a imagem do mapa com grade quadrada (coordenadas 'x,y' em cada célula). \
        Retorne estritamente um JSON com a chave raiz 'regions', onde cada item tem: \
        'name' (string), 'terrain_type' ('Obstacle' | 'Difficult' | 'CoverHalf' | 'CoverThreeQuarters' | 'Normal'), \
        'description' (string) e 'squares' (lista de { \"x\": int, \"y\": int }).";

        let body = json!({
            "model": "deepseek-chat",
            "messages": [
                { "role": "system", "content": system_prompt },
                {
                    "role": "user",
                    "content": [
                        { "type": "text", "text": prompt },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": format!("data:image/png;base64,{}", base64_image)
                            }
                        }
                    ]
                }
            ],
            "response_format": { "type": "json_object" }
        });

        let response = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", self.api_key))
            .header("Content-Type", "application/json")
            .json(&body)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if !status.is_success() {
            return Err(format!(
                "Erro na API DeepSeek Vision (Status {}): {}",
                status, response_text
            )
            .into());
        }

        let res_json: Value = serde_json::from_str(&response_text)?;
        let content_str = res_json["choices"][0]["message"]["content"]
            .as_str()
            .ok_or("Resposta visual do DeepSeek sem conteúdo textual")?;

        let parsed_regions: Value = serde_json::from_str(content_str)?;
        Ok(parsed_regions)
    }
}

/// Função utilitária standalone para remoção de code fences
pub fn strip_markdown_code_fences(content: &str) -> String {
    DeepSeekClient::strip_markdown_code_fences(content)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_strip_markdown_code_fences_clean_code() {
        let code = "fn run_tests() {\n    assert(true);\n}";
        assert_eq!(strip_markdown_code_fences(code), code);
    }

    #[test]
    fn test_strip_markdown_code_fences_rhai_tag() {
        let raw = "```rhai\nfn run_tests() {\n    assert(true);\n}\n```";
        assert_eq!(strip_markdown_code_fences(raw), "fn run_tests() {\n    assert(true);\n}");
    }

    #[test]
    fn test_strip_markdown_code_fences_rust_tag() {
        let raw = "```rust\nfn test_foo() {}\n```";
        assert_eq!(strip_markdown_code_fences(raw), "fn test_foo() {}");
    }

    #[test]
    fn test_strip_markdown_code_fences_no_lang_tag() {
        let raw = "```\nfn run_tests() {}\n```";
        assert_eq!(strip_markdown_code_fences(raw), "fn run_tests() {}");
    }

    #[test]
    fn test_strip_markdown_code_fences_with_surrounding_prose() {
        let raw = "Here is the test code:\n```rhai\nfn run_tests() {\n    assert(1 == 1);\n}\n```\nHope this helps!";
        assert_eq!(strip_markdown_code_fences(raw), "fn run_tests() {\n    assert(1 == 1);\n}");
    }

    #[test]
    fn test_strip_markdown_code_fences_multiple_blocks() {
        let raw = "Block 1:\n```rhai\nfn helper() { 1 }\n```\nBlock 2:\n```rhai\nfn run_tests() { helper(); }\n```";
        assert_eq!(
            strip_markdown_code_fences(raw),
            "fn helper() { 1 }\n\nfn run_tests() { helper(); }"
        );
    }

    #[test]
    fn test_strip_markdown_code_fences_unclosed() {
        let raw = "```rhai\nfn incomplete() {";
        assert_eq!(strip_markdown_code_fences(raw), "fn incomplete() {");
    }

    #[test]
    fn test_deepseek_client_custom_base_url() {
        let client = DeepSeekClient::new("fake-key".to_string(), Some("http://localhost:9999".to_string()));
        assert_eq!(client.base_url, "http://localhost:9999");
        assert_eq!(client.api_key, "fake-key");
    }

    #[tokio::test]
    async fn test_generate_code_mock_server() {
        use axum::{routing::post, Json, Router};

        let app = Router::new().route(
            "/chat/completions",
            post(|| async {
                Json(serde_json::json!({
                    "choices": [{
                        "message": {
                            "content": "```rhai\nfn run_tests() {\n    assert(true);\n}\n```"
                        }
                    }]
                }))
            }),
        );

        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            axum::serve(listener, app).await.unwrap();
        });

        let client = DeepSeekClient::new("test-key".to_string(), Some(format!("http://{}", addr)));
        let result = client.generate_code("system", "prompt").await.unwrap();
        assert_eq!(result, "fn run_tests() {\n    assert(true);\n}");
    }
}