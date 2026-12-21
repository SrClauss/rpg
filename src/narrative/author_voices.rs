use rand::seq::SliceRandom;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::sync::OnceLock;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuthorVoice {
    pub id: String,
    pub name: String,
    pub tradition: String,
    pub country: String,
    pub tone_summary: String,
    pub prompt_directive: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct AuthorVoiceMatch {
    #[serde(flatten)]
    pub voice: AuthorVoice,
    pub score: u32,
}

#[derive(Debug, Clone, Serialize)]
pub struct TraditionSummary {
    pub tradition: String,
    pub count: usize,
}

struct IndexedVoice {
    voice: AuthorVoice,
    name_norm: String,
    tone_norm: String,
    tradition_norm: String,
    country_norm: String,
    directive_norm: String,
}

static VOICE_CATALOG: OnceLock<Vec<IndexedVoice>> = OnceLock::new();

fn catalog_path() -> String {
    std::env::var("AUTHOR_VOICES_PATH").unwrap_or_else(|_| "data/author_voices.json".to_string())
}

fn load_catalog() -> &'static Vec<IndexedVoice> {
    VOICE_CATALOG.get_or_init(|| {
        let path = catalog_path();
        let raw = match fs::read_to_string(&path) {
            Ok(s) => s,
            Err(e) => {
                eprintln!("[AUTHOR_VOICES] Falha ao ler {}: {}", path, e);
                return Vec::new();
            }
        };
        let parsed: Vec<AuthorVoice> = match serde_json::from_str(&raw) {
            Ok(v) => v,
            Err(e) => {
                eprintln!("[AUTHOR_VOICES] JSON inválido em {}: {}", path, e);
                return Vec::new();
            }
        };
        eprintln!(
            "[AUTHOR_VOICES] Carregados {} autores de {} em memória.",
            parsed.len(),
            path
        );
        parsed
            .into_iter()
            .map(|voice| {
                let name_norm = fold_text(&voice.name);
                let tone_norm = fold_text(&voice.tone_summary);
                let tradition_norm = fold_text(&voice.tradition.replace('_', " "));
                let country_norm = fold_text(&voice.country);
                let directive_norm = fold_text(&voice.prompt_directive);
                IndexedVoice {
                    voice,
                    name_norm,
                    tone_norm,
                    tradition_norm,
                    country_norm,
                    directive_norm,
                }
            })
            .collect()
    })
}

/// Normaliza string para busca: minúsculas e sem acentos/diacríticos comuns.
pub fn fold_text(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars().flat_map(|c| c.to_lowercase()) {
        let mapped = match ch {
            'á' | 'à' | 'â' | 'ã' | 'ä' | 'å' | 'ā' | 'ă' | 'ą' => 'a',
            'é' | 'è' | 'ê' | 'ë' | 'ē' | 'ĕ' | 'ė' | 'ę' | 'ě' => 'e',
            'í' | 'ì' | 'î' | 'ï' | 'ĩ' | 'ī' | 'ĭ' | 'į' => 'i',
            'ó' | 'ò' | 'ô' | 'õ' | 'ö' | 'ø' | 'ō' | 'ŏ' | 'ő' => 'o',
            'ú' | 'ù' | 'û' | 'ü' | 'ũ' | 'ū' | 'ŭ' | 'ů' | 'ű' => 'u',
            'ç' | 'ć' | 'č' | 'ĉ' | 'ċ' => 'c',
            'ñ' | 'ń' | 'ň' => 'n',
            'ý' | 'ÿ' | 'ŷ' => 'y',
            'ś' | 'š' | 'ş' | 'ș' => 's',
            'ź' | 'ž' | 'ż' => 'z',
            'ł' => 'l',
            'đ' | 'ð' => 'd',
            'ğ' => 'g',
            'ı' => 'i',
            'ț' | 'ť' => 't',
            'ř' => 'r',
            _ if ch.is_alphanumeric() || ch.is_whitespace() => ch,
            _ => ' ',
        };
        out.push(mapped);
    }
    out
}

pub fn total_count() -> usize {
    load_catalog().len()
}

pub fn list_traditions() -> Vec<TraditionSummary> {
    let mut counts: BTreeMap<String, usize> = BTreeMap::new();
    for item in load_catalog() {
        *counts.entry(item.voice.tradition.clone()).or_insert(0) += 1;
    }
    counts
        .into_iter()
        .map(|(tradition, count)| TraditionSummary { tradition, count })
        .collect()
}

pub fn get_by_id(id: &str) -> Option<AuthorVoice> {
    load_catalog()
        .iter()
        .find(|item| item.voice.id == id)
        .map(|item| item.voice.clone())
}

pub fn random_voice(tradition: Option<&str>, country: Option<&str>) -> Option<AuthorVoice> {
    let trad_norm = tradition.map(fold_text).filter(|s| !s.trim().is_empty());
    let country_norm = country.map(fold_text).filter(|s| !s.trim().is_empty());

    let filtered: Vec<&AuthorVoice> = load_catalog()
        .iter()
        .filter(|item| {
            if let Some(ref t) = trad_norm {
                if !item.tradition_norm.contains(t.trim())
                    && item.voice.tradition != tradition.unwrap_or("")
                {
                    return false;
                }
            }
            if let Some(ref c) = country_norm {
                if !item.country_norm.contains(c.trim()) {
                    return false;
                }
            }
            true
        })
        .map(|item| &item.voice)
        .collect();

    let mut rng = rand::thread_rng();
    filtered.choose(&mut rng).map(|v| (*v).clone())
}

/// Busca tokenizada ponderada. Nunca despeja o catálogo inteiro sem filtro/query.
pub fn search_voices(
    query: Option<&str>,
    tradition: Option<&str>,
    country: Option<&str>,
    limit: usize,
) -> Vec<AuthorVoiceMatch> {
    let clamped_limit = limit.clamp(1, 50);
    let q_norm = query.map(fold_text).unwrap_or_default();
    let tokens: Vec<&str> = q_norm.split_whitespace().filter(|t| t.len() >= 2).collect();

    let trad_filter = tradition
        .map(|s| s.trim())
        .filter(|s| !s.is_empty());
    let trad_norm = trad_filter.map(fold_text);
    let country_norm = country
        .map(fold_text)
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());

    // Regra explícita: só retorna o que for pesquisado ou filtrado
    if tokens.is_empty() && trad_filter.is_none() && country_norm.is_none() {
        return Vec::new();
    }

    let mut matches: Vec<AuthorVoiceMatch> = Vec::new();

    for item in load_catalog() {
        if let Some(ref t_raw) = trad_filter {
            let t_norm = trad_norm.as_deref().unwrap_or("");
            if item.voice.tradition != *t_raw && !item.tradition_norm.contains(t_norm) {
                continue;
            }
        }
        if let Some(ref c_norm) = country_norm {
            if !item.country_norm.contains(c_norm.as_str()) {
                continue;
            }
        }

        if tokens.is_empty() {
            matches.push(AuthorVoiceMatch {
                voice: item.voice.clone(),
                score: 1,
            });
            continue;
        }

        let mut score: u32 = 0;
        let mut matched_tokens: usize = 0;

        for tok in &tokens {
            let mut tok_hit = false;
            if item.name_norm.contains(tok) {
                score += 10;
                tok_hit = true;
            }
            if item.tone_norm.contains(tok) {
                score += 5;
                tok_hit = true;
            }
            if item.tradition_norm.contains(tok) || item.country_norm.contains(tok) {
                score += 4;
                tok_hit = true;
            }
            if item.directive_norm.contains(tok) {
                score += 2;
                tok_hit = true;
            }
            if tok_hit {
                matched_tokens += 1;
            }
        }

        if matched_tokens == 0 {
            continue;
        }

        // Bônus forte quando todas as palavras batem no mesmo autor
        if matched_tokens == tokens.len() {
            score += 4;
        }

        matches.push(AuthorVoiceMatch {
            voice: item.voice.clone(),
            score,
        });
    }

    matches.sort_by(|a, b| {
        b.score
            .cmp(&a.score)
            .then_with(|| a.voice.name.cmp(&b.voice.name))
    });
    matches.truncate(clamped_limit);
    matches
}

/// Verifica se a flag booleana de gravação de estatísticas de tom está ativa no `.env`.
pub fn should_record_tone_stats() -> bool {
    matches!(
        std::env::var("RECORD_TONE_STATS")
            .unwrap_or_default()
            .trim()
            .to_lowercase()
            .as_str(),
        "1" | "true" | "yes" | "on" | "sim"
    )
}
