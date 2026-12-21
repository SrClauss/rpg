use serde::Deserialize;
use std::sync::OnceLock;

#[derive(Debug, Clone, Deserialize)]
pub struct NpcCatalogEntry {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub entity_type: String,
    #[serde(default)]
    pub ac: i32,
    #[serde(default)]
    pub hp: i32,
    pub token_image: String,
    #[serde(default)]
    pub tags: Vec<String>,
}

static CATALOG: OnceLock<Vec<NpcCatalogEntry>> = OnceLock::new();

fn load_catalog() -> &'static [NpcCatalogEntry] {
    CATALOG.get_or_init(|| {
        let Ok(raw) = std::fs::read_to_string("data/npc_sheet_index.json") else {
            return Vec::new();
        };
        serde_json::from_str::<Vec<NpcCatalogEntry>>(&raw).unwrap_or_default()
    })
}

/// PT-BR → EN semantic keyword mapping against the 1,773 indexed sprite sheets.
const ROLE_TAG_MAP: &[(&[&str], &str)] = &[
    (&["escriv", "escrev", "notári", "notari", "secretári", "secretari", "arquivist", "cartór", "cartor"], "scribe"),
    (&["estalajadeir", "taberneir", "taverneir", "hospedeir", "dono da estalagem", "dona da estalagem"], "innkeeper"),
    (&["garçonet", "garconet", "criada", "serviçal", "servent"], "tavern_barmaid"),
    (&["juiz", "magistr", "desembarg", "alcaide", "ouvidor"], "judge"),
    (&["padeir", "forno", "forneir", "pão", "pao"], "baker"),
    (&["ferreir", "bigorna", "forja", "armador"], "blacksmith"),
    (&["oleir", "ceramist", "argila"], "potter"),
    (&["carpinteir", "marcineir", "madeir"], "carpenter"),
    (&["pedreir", "mestre de obras", "canteir"], "stonemason"),
    (&["açougueir", "acougueir", "carniceir"], "butcher"),
    (&["moleir", "moinh"], "miller"),
    (&["peixeir", "pescad"], "fishmonger"),
    (&["boticár", "boticari", "alquim", "herbal", "curandeir", "botânic"], "apothecary"),
    (&["mendig", "pedint", "esmoler", "maltrapilh"], "beggar"),
    (&["fazendeir", "campon", "lavrad", "alde", "roça", "roca", "agricult"], "farmer"),
    (&["mercador", "comerciant", "mascate", "feirant", "vended", "cambista"], "merchant"),
    (&["arqui-sept", "sumo", "bispo", "abade", "arcebispo"], "high_priest"),
    (&["sept", "padre", "irmão", "irmao", "clérig", "clerig", "sacerdot", "freir", "monge", "vigár", "vigar"], "priest"),
    (&["capitão", "capitao", "capitã", "comandant", "sargent"], "guard_captain"),
    (&["guarda", "oficial", "meirinho", "patrulh", "sentinela", "soldad", "vigia", "milíc", "milic"], "city_guard"),
    (&["condessa", "baronesa", "duquesa", "dama", "senhora", "fidalga", "nobre dama"], "noble_lady"),
    (&["conde", "barão", "barao", "duque", "lord", "lorde", "nobre", "fidalgo", "aristocr"], "noble_lord"),
    (&["assass", "sicári", "sicari", "ladin", "batedor", "ladr"], "rogue"),
    (&["arqueir", "besteir", "atirador", "caçad", "cacad"], "ranger"),
    (&["mago", "brux", "feitic", "cultist", "xam", "necrom", "arcan"], "wizard"),
    (&["bardo", "menestrel", "trovador", "músic", "music"], "bard"),
];

const FEMALE_HINTS: &[&str] = &[
    "estalajadeira", "taberneira", "criada", "garçonete", "freira", "sacerdotisa",
    "condessa", "baronesa", "duquesa", "senhora", "dama", "fidalga", "mulher",
    "esposa", "viúva", "viuva", "capitã", "guerreira", "arqueira", "joaquina",
    "maria", "inês", "ines", "aldonza", "ana", "clara", "elena", "marta", "beatriz",
    "helena", "sofia", "isabel", "catarina", "luísa", "luisa", "teresa", "rita",
    "laura", "lyra", "selene", "mira", "bela", "rosa", "lúcia", "lucia", "joana",
];

const RACE_HINTS: &[(&[&str], &str)] = &[
    (&["elfo", "elfa", "élfic", "elf"], "elf"),
    (&["anão", "anao", "anã", "ana ", "dwarf"], "dwarf"),
    (&["orc", "meio-orc"], "orc"),
    (&["halfling", "pequen"], "halfling"),
    (&["gnom"], "gnome"),
    (&["tiefling", "tifer"], "tiefling"),
    (&["draconat", "dragonborn"], "dragonborn"),
];

/// Resolves the best matching NPC sheet/token image from the 1,773 indexed sheets at ZERO LLM token cost.
pub fn find_best_npc_sheet(
    name: &str,
    role: &str,
    _is_hostile: bool,
    idx: usize,
) -> Option<&'static NpcCatalogEntry> {
    let catalog = load_catalog();
    if catalog.is_empty() {
        return None;
    }

    let text = format!("{} {}", name, role).to_lowercase();

    // Detect target role tag(s)
    let mut matched_roles: Vec<&str> = Vec::new();
    for (kws, en_tag) in ROLE_TAG_MAP {
        if kws.iter().any(|kw| text.contains(kw)) {
            matched_roles.push(en_tag);
        }
    }

    // Detect gender hint
    let want_female = FEMALE_HINTS.iter().any(|h| text.contains(h));

    // Detect race hint (default human for town realism)
    let mut want_race = "human";
    for (kws, en_race) in RACE_HINTS {
        if kws.iter().any(|kw| text.contains(kw)) {
            want_race = en_race;
            break;
        }
    }

    // Score every catalog entry
    let mut scored: Vec<(i32, usize, &NpcCatalogEntry)> = Vec::new();
    for (i, entry) in catalog.iter().enumerate() {
        let mut score = 0i32;
        let id_l = entry.id.to_lowercase();

        // Prefer real NPC sheets over combat Player templates for villagers/civilians
        if entry.entity_type.eq_ignore_ascii_case("Npc") {
            score += 4;
        }

        // Role match (huge boost)
        for r in &matched_roles {
            if id_l.contains(r) {
                score += 50;
            }
        }

        // Gender match
        let is_fem = id_l.contains("_female_");
        let is_male = id_l.contains("_male_");
        if want_female && is_fem {
            score += 18;
        } else if !want_female && is_male {
            score += 12;
        } else if want_female && is_male {
            score -= 10;
        }

        // Race match
        if id_l.starts_with(want_race) {
            score += 14;
        }

        // Small deterministic tie-breaker so unspecialized NPCs still vary across `idx`
        if matched_roles.is_empty() && entry.entity_type.eq_ignore_ascii_case("Npc") {
            // Favor everyday townfolk rather than monsters when no role matched
            if !id_l.starts_with("monster_") {
                score += 6;
            }
        }

        if score > 10 {
            scored.push((score, i, entry));
        }
    }

    if scored.is_empty() {
        return None;
    }

    scored.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| a.1.cmp(&b.1)));

    // If no strong role match, rotate across the top distinct entries using `idx`
    let top_score = scored[0].0;
    if top_score < 50 {
        let pool_len = scored.len().min(24);
        return Some(scored[idx % pool_len].2);
    }

    // If multiple entries tie at top score (e.g. generic guards), vary by `idx`
    let top_ties: Vec<&NpcCatalogEntry> = scored
        .iter()
        .filter(|(s, _, _)| *s >= top_score - 2)
        .map(|(_, _, e)| *e)
        .collect();
    Some(top_ties[idx % top_ties.len()])
}

/// Returns a tiny token-efficient candidate list (max `limit` items) for optional LLM selection.
pub fn format_compact_candidates_for_llm(query: &str, limit: usize) -> String {
    let catalog = load_catalog();
    let q = query.to_lowercase();
    let mut hits: Vec<String> = Vec::new();
    for entry in catalog {
        if entry.entity_type.eq_ignore_ascii_case("Npc")
            && (entry.id.to_lowercase().contains(&q) || entry.tags.iter().any(|t| q.contains(t)))
        {
            hits.push(format!("{}|{}", entry.id, entry.name));
            if hits.len() >= limit {
                break;
            }
        }
    }
    hits.join(", ")
}
