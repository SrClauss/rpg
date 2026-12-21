pub mod campaign_presets;
pub mod cartographer_agent;
pub mod deepseek;
pub mod environment_agent;
pub mod gemini;
pub mod npc_catalog;
pub mod orchestrator;
pub mod rhai_tdd_orchestrator;
pub mod scene_closer;
pub mod skeleton_agent;
pub mod telemetry;

pub use campaign_presets::CampaignPresets;
pub use cartographer_agent::CartographerAgent;
pub use deepseek::DeepSeekClient;
pub use environment_agent::{EnvironmentAgent, EnvironmentTurnOutput};
pub use gemini::GeminiClient;
pub use orchestrator::NarrativeOrchestrator;
pub use rhai_tdd_orchestrator::{
    extract_eval_error, verify_ast_sandbox, verify_test_syntax,
    DefaultDeterministicMockProvider, FnMockProvider, GenerationResult,
    RhaiTddMockProvider, RhaiTddOrchestrator, ScenarioMockProvider,
    DEFAULT_MAX_QA_RETRIES, DEFAULT_MAX_RETRIES,
};
pub use scene_closer::{SceneCloser, SceneClosureResult};
pub use skeleton_agent::SkeletonAgent;

/// Returns true when an API key looks genuinely configured (non-empty and not a dummy/placeholder).
pub fn is_configured_api_key(key: &str) -> bool {
    let trimmed = key.trim();
    if trimmed.is_empty() {
        return false;
    }
    let lower = trimmed.to_ascii_lowercase();
    !(lower.starts_with("dummy")
        || lower.starts_with("test_key")
        || lower.starts_with("your_")
        || lower == "changeme"
        || lower == "none")
}

/// Builds a `DeepSeekClient` honoring `DEEPSEEK_BASE_URL` when set.
pub fn deepseek_client_from_env(explicit_key: Option<String>) -> DeepSeekClient {
    let key = explicit_key.unwrap_or_else(|| std::env::var("DEEPSEEK_API_KEY").unwrap_or_default());
    let base_url = std::env::var("DEEPSEEK_BASE_URL")
        .ok()
        .map(|s| s.trim().trim_end_matches('/').to_string())
        .filter(|s| !s.is_empty());
    DeepSeekClient::new(key, base_url)
}

/// Attempts text generation via Gemini first (when configured), falling back to DeepSeek.
pub async fn generate_text_resilient(
    gemini: &GeminiClient,
    deepseek: Option<&DeepSeekClient>,
    prompt: &str,
    system_instruction: &str,
) -> Result<String, Box<dyn std::error::Error + Send + Sync>> {
    let mut last_err: Option<String> = None;
    if is_configured_api_key(&gemini.api_key) {
        match gemini.generate_narrative(prompt, system_instruction).await {
            Ok(out) if !out.trim().is_empty() => return Ok(out),
            Ok(_) => last_err = Some("Gemini retornou resposta vazia".to_string()),
            Err(e) => last_err = Some(format!("Gemini falhou: {}", e)),
        }
    }
    if let Some(ds) = deepseek {
        if is_configured_api_key(&ds.api_key) {
            match ds
                .chat_completion(system_instruction, prompt, 0.7, 2400)
                .await
            {
                Ok(out) if !out.trim().is_empty() => return Ok(out),
                Ok(_) => last_err = Some("DeepSeek retornou resposta vazia".to_string()),
                Err(e) => last_err = Some(format!("DeepSeek falhou: {}", e)),
            }
        }
    }
    Err(last_err
        .unwrap_or_else(|| "Nenhum provedor LLM configurado (Gemini/DeepSeek)".to_string())
        .into())
}

/// Builds a dynamic, style-agnostic literary voice directive to inject into system prompts.
/// Works for any author, genre, or prose style provided by the user without hardcoding specific authors.
pub fn build_literary_voice_directive(literary_style: &str) -> String {
    let style = literary_style.trim();
    if style.is_empty() {
        return "VOZ LITERÁRIA: Escreva em prosa literária coesa e evocativa em Português do Brasil, evitando clichês genéricos de fantasia anglo-saxã (como Oakhaven, Vane, Valerius).".to_string();
    }

    // Separa os dois eixos quando enviados juntos: "<Voz Literária> | Cenário: <Gênero/Ambientação>"
    let (voice_part, setting_part) = match style.split_once(" | Cenário: ") {
        Some((v, s)) => (v.trim(), Some(s.trim()).filter(|x| !x.is_empty())),
        None => (style, None),
    };

    // Tenta localizar a diretriz artesanal completa no catálogo author_voices.json
    let author_query = voice_part.split('—').next().unwrap_or(voice_part).trim();
    let matched_voice = crate::narrative::author_voices::get_by_id(voice_part)
        .or_else(|| crate::narrative::author_voices::get_by_id(author_query))
        .or_else(|| {
            if author_query.len() >= 3 {
                crate::narrative::author_voices::search_voices(Some(author_query), None, None, 1)
                    .into_iter()
                    .find(|m| m.score >= 10)
                    .map(|m| m.voice)
            } else {
                None
            }
        });

    let setting_block = setting_part
        .map(|s| {
            format!(
                "\nAMBIENTAÇÃO / GÊNERO DO CENÁRIO (OBRIGATÓRIO): \"{}\"\n\
REGRA DE ADAPTAÇÃO: Mantenha a voz, cadência e estrutura do autor acima, mas traduza todas as metáforas, objetos e vocabulário para a época e o gênero \"{}\". Proíba anacronismos (ex.: em cenários medievais/fantasia, não use 'terminal', 'córtex', 'automatizado', 'bloco de notas' ou 'dados residuais').",
                s, s
            )
        })
        .unwrap_or_default();

    if let Some(voice) = matched_voice {
        return format!(
            "VOZ LITERÁRIA OBRIGATÓRIA (ESTILO INSPIRADO EM \"{}\" — {} / {}):\n\
RESUMO DO TOM: {}\n\
DIRETRIZ ARTESANAL: {}{}\n\
REGRAS ADICIONAIS: Evite repetir a mesma imagem sensorial/olfativa em parágrafos consecutivos e proíba prosa genérica de trailer/RPG ou nomes anglo-saxões reciclados (Oakhaven, Vane, Valerius) quando não combinarem com o estilo.",
            voice.name, voice.country, voice.tradition, voice.tone_summary, voice.prompt_directive, setting_block
        );
    }

    format!(
        "VOZ LITERÁRIA OBRIGATÓRIA (ESTILO: \"{style}\"): \
Adote autenticamente a FORMA literária de \"{style}\", não apenas o tema. \
Reproduza fielmente na escrita: (1) estrutura e comprimento característicos das frases e parágrafos; \
(2) pontuação e formatação de diálogos típicas desse estilo; \
(3) tom, distância e atitude do narrador (ex: irônico, lírico, seco, sombrio, solene ou coloquial, conforme o estilo exigir); \
(4) ritmo, cadência e vocabulário característicos. \
PROÍBA prosa genérica de trailer/RPG (frases curtas de efeito isoladas, adjetivação clichê) e nomes/cenários anglo-saxões reciclados (como Oakhaven, Vane, Valerius) quando não combinarem com \"{style}\"."
    )
}

/// Attempts JSON generation via Gemini first (when configured), falling back to DeepSeek.
pub async fn generate_json_resilient(
    gemini: &GeminiClient,
    deepseek: Option<&DeepSeekClient>,
    prompt: &str,
    system_instruction: &str,
) -> Result<String, Box<dyn std::error::Error + Send + Sync>> {
    let mut last_err: Option<String> = None;
    if is_configured_api_key(&gemini.api_key) {
        match gemini.generate_json(prompt, system_instruction).await {
            Ok(out) if !out.trim().is_empty() => return Ok(out),
            Ok(_) => last_err = Some("Gemini retornou JSON vazio".to_string()),
            Err(e) => last_err = Some(format!("Gemini falhou: {}", e)),
        }
    }
    if let Some(ds) = deepseek {
        if is_configured_api_key(&ds.api_key) {
            match ds
                .chat_completion(system_instruction, prompt, 0.3, 2800)
                .await
            {
                Ok(out) if !out.trim().is_empty() => return Ok(out),
                Ok(_) => last_err = Some("DeepSeek retornou JSON vazio".to_string()),
                Err(e) => last_err = Some(format!("DeepSeek falhou: {}", e)),
            }
        }
    }
    Err(last_err
        .unwrap_or_else(|| "Nenhum provedor LLM configurado (Gemini/DeepSeek)".to_string())
        .into())
}

/// Returns a clear language instruction for LLM prompts based on the requested locale.
/// Supports `"en"` (English), `"es"` (Spanish), and defaults to `"pt"` (Brazilian Portuguese).
pub fn locale_instruction(locale: Option<&str>) -> &'static str {
    match locale.map(|s| s.trim()) {
        Some(l) if l.eq_ignore_ascii_case("en") || l.to_ascii_lowercase().starts_with("en-") => {
            "IMPORTANT: Write ALL narrative, descriptions, dialogue, titles, and names 100% in natural English."
        }
        Some(l) if l.eq_ignore_ascii_case("es") || l.to_ascii_lowercase().starts_with("es-") => {
            "IMPORTANTE: Escribe TODA la narrativa, descripciones, diálogos, títulos y nombres 100% en español natural, sin mezclar palabras sueltas en inglés."
        }
        _ => {
            "IMPORTANTE: Escreva TODA a narrativa, descrições, diálogos, títulos e nomes 100% em português brasileiro natural, NUNCA misturando palavras em inglês."
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{is_configured_api_key, locale_instruction};

    #[test]
    fn test_is_configured_api_key_rejects_placeholders() {
        assert!(!is_configured_api_key(""));
        assert!(!is_configured_api_key("   "));
        assert!(!is_configured_api_key("dummy_key"));
        assert!(!is_configured_api_key("DUMMY_XYZ"));
        assert!(!is_configured_api_key("your_api_key"));
        assert!(is_configured_api_key("sk-real-deepseek-123"));
    }

    #[test]
    fn test_locale_instruction_en() {
        let instr = locale_instruction(Some("en"));
        assert!(instr.contains("English"));
        assert_eq!(locale_instruction(Some("EN")), instr);
        assert_eq!(locale_instruction(Some("en-US")), instr);
    }

    #[test]
    fn test_locale_instruction_es() {
        let instr = locale_instruction(Some("es"));
        assert!(instr.contains("español"));
        assert_eq!(locale_instruction(Some("ES")), instr);
        assert_eq!(locale_instruction(Some("es-ES")), instr);
    }

    #[test]
    fn test_locale_instruction_default_pt() {
        let pt_instr = locale_instruction(Some("pt"));
        assert!(pt_instr.contains("português"));
        assert_eq!(locale_instruction(None), pt_instr);
        assert_eq!(locale_instruction(Some("pt-BR")), pt_instr);
        assert_eq!(locale_instruction(Some("fr")), pt_instr);
        assert_eq!(locale_instruction(Some("")), pt_instr);
    }
}
