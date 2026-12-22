use reqwest::Client;
use serde_json::{json, Value};
use std::error::Error;
use std::time::Duration;

pub struct GeminiClient {
    pub api_key: String,
    pub model: String,
    pub client: Client,
}

impl GeminiClient {
    pub fn new(api_key: String) -> Self {
        let model = std::env::var("GEMINI_MODEL")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "gemini-3.5-flash-lite".to_string());
        Self::with_model(api_key, model)
    }

    /// Cliente de alta qualidade literária/estrutural (Esqueleto, Prólogo, Virada de Ato e Epílogo).
    pub fn quality(api_key: String) -> Self {
        let model = std::env::var("GEMINI_QUALITY_MODEL")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "gemini-helium".to_string());
        Self::with_model_and_timeout(api_key, model, 90)
    }

    pub fn with_model(api_key: String, model: String) -> Self {
        Self::with_model_and_timeout(api_key, model, 45)
    }

    pub fn with_model_and_timeout(api_key: String, model: String, timeout_secs: u64) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(timeout_secs))
            .build()
            .unwrap_or_else(|_| Client::new());

        Self {
            api_key,
            model,
            client,
        }
    }

    /// Geração livre de texto/prosa literária
    pub async fn generate_narrative(
        &self,
        prompt: &str,
        system_instruction: &str,
    ) -> Result<String, Box<dyn Error>> {
        self.call_api(prompt, system_instruction, 0.7, false, None).await
    }

    /// Geração limitada e determinística (ex.: tradução Babel com temperatura baixa e teto de tokens)
    pub async fn generate_bounded(
        &self,
        prompt: &str,
        system_instruction: &str,
        temperature: f32,
        max_output_tokens: u32,
    ) -> Result<String, Box<dyn Error>> {
        self.call_api(
            prompt,
            system_instruction,
            temperature,
            false,
            Some(max_output_tokens),
        )
        .await
    }

    /// Geração estrita em JSON (evita markdown ```json e erros de parse no SkeletonAgent/EnvironmentAgent)
    pub async fn generate_json(
        &self,
        prompt: &str,
        system_instruction: &str,
    ) -> Result<String, Box<dyn Error>> {
        self.call_api(prompt, system_instruction, 0.3, true, None).await
    }

    async fn call_api(
        &self,
        prompt: &str,
        system_instruction: &str,
        temperature: f32,
        force_json: bool,
        max_output_tokens: Option<u32>,
    ) -> Result<String, Box<dyn Error>> {
        let url = format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent?key={}",
            self.model, self.api_key
        );

        let mut gen_config = json!({
            "temperature": temperature
        });

        if let Some(max_tok) = max_output_tokens {
            gen_config["maxOutputTokens"] = json!(max_tok);
        }

        if force_json {
            gen_config["responseMimeType"] = json!("application/json");
        }

        let body = json!({
            "system_instruction": {
                "parts": [{ "text": system_instruction }]
            },
            "contents": [{
                "parts": [{ "text": prompt }]
            }],
            "generationConfig": gen_config
        });

        let mut last_err: Option<String> = None;
        for attempt in 0..2 {
            let res = self
                .client
                .post(&url)
                .header("Content-Type", "application/json")
                .json(&body)
                .send()
                .await;

            match res {
                Ok(response) => {
                    let status = response.status();
                    let response_text = response.text().await?;
                    if status.is_success() {
                        let res_json: Value = serde_json::from_str(&response_text)?;
                        let content = res_json["candidates"][0]["content"]["parts"][0]["text"]
                            .as_str()
                            .ok_or("Resposta da API Gemini veio sem conteúdo textual")?;
                        crate::llm::telemetry::record_llm_trace(
                            "gemini",
                            &self.model,
                            system_instruction,
                            prompt,
                            content,
                        );
                        return Ok(content.to_string());
                    }

                    let code = status.as_u16();
                    let err_msg = format!("Erro na API Gemini (Status {}): {}", status, response_text);
                    if attempt == 0 && matches!(code, 429 | 502 | 503 | 504) {
                        last_err = Some(err_msg);
                        tokio::time::sleep(Duration::from_millis(250)).await;
                        continue;
                    }
                    return Err(err_msg.into());
                }
                Err(e) => {
                    if attempt == 0 && e.is_timeout() {
                        last_err = Some(e.to_string());
                        tokio::time::sleep(Duration::from_millis(200)).await;
                        continue;
                    }
                    return Err(Box::new(e));
                }
            }
        }

        Err(last_err.unwrap_or_else(|| "Erro desconhecido na API Gemini".to_string()).into())
    }
}