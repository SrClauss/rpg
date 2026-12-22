use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LlmUsageReport {
    pub provider: String,
    pub model: String,
    pub input_tokens: u64,
    pub output_tokens: u64,
    pub cached_tokens: u64,
    pub latency_ms: u64,
    pub estimated_cost_usd: f64,
}

impl LlmUsageReport {
    /// Extrai relatório de uso a partir do JSON de resposta da API Gemini (`usageMetadata`).
    pub fn from_gemini_json(model: &str, res_json: &serde_json::Value, latency_ms: u64) -> Self {
        let meta = &res_json["usageMetadata"];
        let input_tokens = meta["promptTokenCount"].as_u64().unwrap_or(0);
        let output_tokens = meta["candidatesTokenCount"].as_u64().unwrap_or(0);
        let cached_tokens = meta["cachedContentTokenCount"].as_u64().unwrap_or(0);
        // Estimativa conservadora para Gemini Flash-Lite
        let estimated_cost_usd =
            (input_tokens as f64 * 0.000_000_1) + (output_tokens as f64 * 0.000_000_4);

        Self {
            provider: "gemini".to_string(),
            model: model.to_string(),
            input_tokens,
            output_tokens,
            cached_tokens,
            latency_ms,
            estimated_cost_usd,
        }
    }

    /// Extrai relatório de uso a partir do JSON de resposta da API DeepSeek (`usage`).
    pub fn from_deepseek_json(model: &str, res_json: &serde_json::Value, latency_ms: u64) -> Self {
        let usage = &res_json["usage"];
        let input_tokens = usage["prompt_tokens"].as_u64().unwrap_or(0);
        let output_tokens = usage["completion_tokens"].as_u64().unwrap_or(0);
        let cached_tokens = usage["prompt_cache_hit_tokens"].as_u64().unwrap_or(0);
        let estimated_cost_usd =
            (input_tokens as f64 * 0.000_000_27) + (output_tokens as f64 * 0.000_001_1);

        Self {
            provider: "deepseek".to_string(),
            model: model.to_string(),
            input_tokens,
            output_tokens,
            cached_tokens,
            latency_ms,
            estimated_cost_usd,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn test_parse_gemini_usage_metadata() {
        let payload = json!({
            "usageMetadata": {
                "promptTokenCount": 1200,
                "candidatesTokenCount": 350,
                "cachedContentTokenCount": 200
            }
        });
        let report = LlmUsageReport::from_gemini_json("gemini-3.5-flash-lite", &payload, 420);
        assert_eq!(report.provider, "gemini");
        assert_eq!(report.input_tokens, 1200);
        assert_eq!(report.output_tokens, 350);
        assert_eq!(report.cached_tokens, 200);
        assert_eq!(report.latency_ms, 420);
        assert!(report.estimated_cost_usd > 0.0);
    }

    #[test]
    fn test_parse_deepseek_usage() {
        let payload = json!({
            "usage": {
                "prompt_tokens": 800,
                "completion_tokens": 250,
                "prompt_cache_hit_tokens": 100
            }
        });
        let report = LlmUsageReport::from_deepseek_json("deepseek-chat", &payload, 610);
        assert_eq!(report.provider, "deepseek");
        assert_eq!(report.input_tokens, 800);
        assert_eq!(report.output_tokens, 250);
        assert_eq!(report.cached_tokens, 100);
        assert_eq!(report.latency_ms, 610);
        assert!(report.estimated_cost_usd > 0.0);
    }
}

/// Registra toda interação de LLM (prompt de sistema, prompt do usuário e resposta bruta)
/// em `data/llm_trace.jsonl` para auditoria completa da troca entre Gemini e DeepSeek.
pub fn record_llm_trace(
    provider: &str,
    model: &str,
    system_prompt: &str,
    user_prompt: &str,
    response_text: &str,
) {
    if cfg!(test) {
        return;
    }
    use std::io::Write;
    let _ = std::fs::create_dir_all("data");
    let step_label = identify_trace_step(system_prompt, user_prompt);
    let now = chrono::Utc::now();
    let ts = now.to_rfc3339();
    let prompt_chars = (system_prompt.len() + user_prompt.len()) as i64;
    let response_chars = response_text.len() as i64;
    let entry = serde_json::json!({
        "timestamp": ts,
        "step": step_label,
        "provider": provider,
        "model": model,
        "prompt_chars": prompt_chars,
        "response_chars": response_chars,
        "system_prompt": system_prompt,
        "user_prompt": user_prompt,
        "response": response_text,
    });
    if let Ok(line) = serde_json::to_string(&entry) {
        if let Ok(mut file) = std::fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open("data/llm_trace.jsonl")
        {
            let _ = writeln!(file, "{}", line);
        }
    }

    append_llm_trace_markdown(provider, model, system_prompt, user_prompt, response_text);

    // Persiste no Firestore (`llm_traces/{ts_ms}_{short_uuid}`) com campos indexados para filtro/ordenação
    let fb = crate::firebase::FirebaseClient::global();
    if fb.config.is_firestore_enabled() {
        let doc_id = format!(
            "{}_{}",
            now.timestamp_millis(),
            &uuid::Uuid::new_v4().simple().to_string()[..8]
        );
        let provider_owned = provider.to_string();
        let model_owned = model.to_string();
        let step_owned = step_label.to_string();
        if let Ok(handle) = tokio::runtime::Handle::try_current() {
            handle.spawn(async move {
                if let Err(err) = fb
                    .firestore_log_entry(
                        "llm_traces",
                        &doc_id,
                        &[
                            ("timestamp", &ts),
                            ("step", &step_owned),
                            ("provider", &provider_owned),
                            ("model", &model_owned),
                        ],
                        &[
                            ("prompt_chars", prompt_chars),
                            ("response_chars", response_chars),
                        ],
                        &entry,
                    )
                    .await
                {
                    eprintln!(">>> [TELEMETRY:FIRESTORE] Falha ao gravar trace {doc_id}: {err}");
                }
            });
        }
    }
}

fn identify_trace_step(system_prompt: &str, user_prompt: &str) -> &'static str {
    let s = format!("{} {}", system_prompt, user_prompt).to_lowercase();
    if s.contains("cartógrafo") || s.contains("mapblueprint") {
        "🗺️ Agente 2 — Cartógrafo (Mapa)"
    } else if s.contains("rascunho original:") && (s.contains("crítica") || s.contains("análise editorial") || s.contains("editor")) {
        "✨ Polimento Editorial (Helium)"
    } else if s.contains("editor literário implacável") {
        "🧐 Crítica Editorial (DeepSeek)"
    } else if s.contains("epílogo definitivo") {
        "🏁 Epílogo Final"
    } else if s.contains("cena viva") && s.contains("opening_narration") {
        "🎭 Agente 1 — Cena Viva"
    } else if s.contains("prólogo") || s.contains("romancista") {
        "📖 Prólogo de Abertura"
    } else if s.contains("arquiteto mestre de campanhas") || s.contains("expected_acts") {
        "🏗️ Esqueleto de Atos"
    } else if s.contains("mestre consultor") || s.contains("analysis_summary") {
        "🔍 Análise da Premissa"
    } else if s.contains("árbitro") {
        "⚖️ Árbitro do Esqueleto"
    } else if s.contains("turno") || s.contains("via3") {
        "🎲 Turno / Ação"
    } else {
        "🤖 Chamada LLM"
    }
}

fn summarize_trace_json(obj: &serde_json::Map<String, serde_json::Value>) -> String {
    let mut lines = Vec::new();
    if let Some(v) = obj.get("title").and_then(|v| v.as_str()) {
        lines.push(format!("- **Título:** {}", v));
    }
    if let Some(v) = obj.get("location").and_then(|v| v.as_str()) {
        lines.push(format!("- **Local:** {}", v));
    }
    if let Some(v) = obj.get("base_terrain").and_then(|v| v.as_str()) {
        lines.push(format!("- **Terreno base:** `{}`", v));
    }
    if let Some(v) = obj.get("spatial_summary").and_then(|v| v.as_str()) {
        if !v.trim().is_empty() {
            lines.push(format!("- **Planta baixa:** {}", v));
        }
    }
    if let Some(v) = obj.get("analysis_summary").and_then(|v| v.as_str()) {
        lines.push(format!("- **Resumo:** {}", v));
    }
    if let Some(v) = obj.get("adventure_tone").and_then(|v| v.as_str()) {
        lines.push(format!("- **Tom:** {}", v));
    }
    if let Some(arr) = obj.get("objectives").and_then(|v| v.as_array()) {
        lines.push("- **Objetivos:**".to_string());
        for o in arr {
            if let Some(s) = o.as_str() {
                lines.push(format!("  - {}", s));
            }
        }
    }
    if let Some(arr) = obj.get("active_npcs").and_then(|v| v.as_array()) {
        let npcs: Vec<&str> = arr.iter().filter_map(|v| v.as_str()).collect();
        if !npcs.is_empty() {
            lines.push(format!("- **NPCs:** {}", npcs.join(", ")));
        }
    }
    if let Some(arr) = obj.get("paths").and_then(|v| v.as_array()) {
        if !arr.is_empty() {
            let items: Vec<String> = arr
                .iter()
                .map(|p| {
                    format!(
                        "{} (`{}`)",
                        p["name"].as_str().unwrap_or("Via"),
                        p["texture"].as_str().unwrap_or("")
                    )
                })
                .collect();
            lines.push(format!("- **Vias/Água:** {}", items.join(", ")));
        }
    }
    if let Some(arr) = obj.get("buildings").and_then(|v| v.as_array()) {
        if !arr.is_empty() {
            let items: Vec<String> = arr
                .iter()
                .map(|b| {
                    format!(
                        "{} (`{}`, x={}, y={})",
                        b["name"].as_str().unwrap_or("Edifício"),
                        b["roof_texture"].as_str().unwrap_or(""),
                        b["x"],
                        b["y"]
                    )
                })
                .collect();
            lines.push(format!("- **Edifícios:** {}", items.join(", ")));
        }
    }
    if let Some(arr) = obj.get("canopy_props").and_then(|v| v.as_array()) {
        if !arr.is_empty() {
            let items: Vec<String> = arr
                .iter()
                .map(|p| {
                    format!(
                        "{} (`{}`, x={}, y={})",
                        p["name"].as_str().unwrap_or("Prop"),
                        p["kind"].as_str().unwrap_or(""),
                        p["x"],
                        p["y"]
                    )
                })
                .collect();
            lines.push(format!("- **Props:** {}", items.join(", ")));
        }
    }
    if let Some(arr) = obj.get("expected_acts").and_then(|v| v.as_array()) {
        lines.push("- **Atos gerados:**".to_string());
        for a in arr {
            lines.push(format!(
                "  - **Ato {}:** {} — {}",
                a["act_number"],
                a["title"].as_str().unwrap_or(""),
                a["synopsis"].as_str().unwrap_or("")
            ));
        }
    }
    if let Some(nar) = obj.get("opening_narration").and_then(|v| v.as_str()) {
        let trimmed = nar.trim();
        if !trimmed.is_empty() {
            lines.push(format!("\n#### Narração de abertura\n\n{}", trimmed));
        }
    }
    lines.join("\n")
}

fn append_llm_trace_markdown(
    provider: &str,
    model: &str,
    system_prompt: &str,
    user_prompt: &str,
    response_text: &str,
) {
    use std::io::Write;
    let md_path = "data/llm_trace.md";
    let needs_header = std::fs::metadata(md_path)
        .map(|m| m.len() == 0)
        .unwrap_or(true);

    let step = identify_trace_step(system_prompt, user_prompt);
    let now = chrono::Utc::now().format("%H:%M:%S").to_string();
    let resp_trim = response_text.trim();

    let mut block = String::new();
    if needs_header {
        block.push_str("# 📜 LLM Trace — Leitura Humana\n\n");
    }
    block.push_str(&format!(
        "---\n\n## {} (`{}/{}` · `{}` UTC · {} chars)\n\n",
        step,
        provider,
        model,
        now,
        resp_trim.len()
    ));

    if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(resp_trim) {
        if let Some(obj) = parsed.as_object() {
            let summary = summarize_trace_json(obj);
            if !summary.is_empty() {
                block.push_str(&format!("### ✨ Resumo da Resposta\n\n{}\n\n", summary));
            }
        }
        let pretty = serde_json::to_string_pretty(&parsed).unwrap_or_else(|_| resp_trim.to_string());
        block.push_str(&format!(
            "<details>\n<summary>Ver JSON completo da resposta</summary>\n\n```json\n{}\n```\n</details>\n\n",
            pretty
        ));
    } else {
        block.push_str(&format!("### ✨ Resposta da IA\n\n{}\n\n", resp_trim));
    }

    block.push_str(&format!(
        "<details>\n<summary>Ver System Prompt</summary>\n\n{}\n</details>\n\n",
        system_prompt.trim().replace('\n', "  \n")
    ));
    block.push_str(&format!(
        "<details>\n<summary>Ver User Prompt</summary>\n\n{}\n</details>\n\n",
        user_prompt.trim().replace('\n', "  \n")
    ));

    if let Ok(mut file) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(md_path)
    {
        let _ = file.write_all(block.as_bytes());
    }
}

