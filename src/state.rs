use crate::map::grid::BattleGrid;
use crate::narrative::chronicle::ChronicleBook;
use crate::narrative::entity_store::EntityStore;
use crate::narrative::living_scene::LivingScene;
use crate::narrative::skeleton::NarrativeSkeleton;
use crate::narrative::telemetry::{EntityStats, EventLog};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs::{self, File};
use std::io::{Error, ErrorKind, Read, Write};
use std::path::{Path, PathBuf};

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
pub struct PlayerSlot {
    pub player_number: usize, // 1 (Host), 2, 3, 4
    pub player_id: String,
    pub player_name: String,
    pub class_name: String,
    pub player_code: String, // Código de 4 letras exclusivo do jogador
    pub is_host: bool,
}

pub fn generate_4letter_room_code() -> String {
    use rand::Rng;
    let mut rng = rand::thread_rng();
    let letters = b"ABCDEFGHJKLMNPQRSTUVWXYZ"; // sem I e O para máxima legibilidade
    (0..4)
        .map(|_| letters[rng.gen_range(0..letters.len())] as char)
        .collect()
}

pub fn generate_4letter_player_code() -> String {
    use rand::Rng;
    let mut rng = rand::thread_rng();
    let letters = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    (0..4)
        .map(|_| letters[rng.gen_range(0..letters.len())] as char)
        .collect()
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct WorldBriefing {
    pub public_premise: String,
    pub world_setting: String,
    pub active_conflicts: Vec<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct LobbyHeroSelection {
    pub hero_id: String,
    pub owner_player_id: String,
    pub name: String,
    pub race: String,
    pub class_name: String,
    #[serde(default)]
    pub avatar_url: Option<String>,
    #[serde(default)]
    pub stats: serde_json::Value,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct CampaignManifest {
    pub campaign_id: String,
    pub room_code: String,
    pub host_player_id: String,
    pub player_ids: Vec<String>,
    #[serde(default)]
    pub player_slots: Vec<PlayerSlot>,
    pub premise: String,
    pub literary_style: String,
    pub hidden_skeleton: NarrativeSkeleton,
    pub created_at: String,
    pub status: String, // "lobby", "active", "completed", "concluded"
    #[serde(default)]
    pub custom_monsters: Vec<serde_json::Value>,
    #[serde(default)]
    pub world_prologue: Option<String>,
    #[serde(default)]
    pub title: Option<String>,
    #[serde(default)]
    pub origin: Option<String>, // "ready_made" | "premise" | "skeleton"
    #[serde(default)]
    pub style: Option<String>, // "roleplay" | "balanced" | "combat"
    #[serde(default)]
    pub mode: Option<String>, // "solo" | "group"
    #[serde(default)]
    pub world_briefing: Option<WorldBriefing>,
    #[serde(default)]
    pub lobby_heroes: Vec<LobbyHeroSelection>,
    #[serde(default)]
    pub epilogue: Option<String>,
    #[serde(default)]
    pub owner_user_id: Option<String>,
    #[serde(default)]
    pub member_user_ids: Vec<String>,
    #[serde(default = "default_starting_level")]
    pub starting_level: u8,
}

fn default_starting_level() -> u8 {
    1
}

#[derive(Serialize, Deserialize, Debug, Clone, Default)]
pub struct CampaignMetaState {
    #[serde(default)]
    pub world_flags: HashMap<String, String>,
    #[serde(default)]
    pub planned_actions: Vec<String>,
    #[serde(default)]
    pub counters: HashMap<String, i32>,
    #[serde(default)]
    pub lore_adaptations: Vec<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct CampaignState {
    pub campaign_id: String,
    pub room_code: String,
    pub manifest: Option<CampaignManifest>,
    pub active_scene: Option<LivingScene>,
    #[serde(default)]
    pub world_prologue: Option<String>,

    // 1. Estado Tático
    pub battle_grid: Option<BattleGrid>,

    // 2. Histórico e Telemetria
    pub event_logs: Vec<EventLog>,

    // 3. Estatísticas de Partida
    pub entity_stats: HashMap<String, EntityStats>,

    // 4. Meta-estado curto de direção da IA e estados do mundo
    #[serde(default)]
    pub meta_state: CampaignMetaState,
}

impl Default for CampaignState {
    fn default() -> Self {
        Self::new()
    }
}

impl CampaignState {
    pub fn new() -> Self {
        let campaign_id = uuid::Uuid::new_v4().to_string();
        let room_code = generate_4letter_room_code();

        Self {
            campaign_id,
            room_code,
            manifest: None,
            active_scene: None,
            world_prologue: None,
            battle_grid: None,
            event_logs: Vec::new(),
            entity_stats: HashMap::new(),
            meta_state: CampaignMetaState::default(),
        }
    }

    pub fn with_id_and_room(campaign_id: &str, room_code: &str) -> Self {
        Self {
            campaign_id: campaign_id.to_string(),
            room_code: room_code.to_string(),
            manifest: None,
            active_scene: None,
            world_prologue: None,
            battle_grid: None,
            event_logs: Vec::new(),
            entity_stats: HashMap::new(),
            meta_state: CampaignMetaState::default(),
        }
    }

    pub fn campaign_dir(&self) -> PathBuf {
        PathBuf::from("data").join("campaigns").join(&self.campaign_id)
    }

    pub fn init_campaign_dir(&self) -> Result<PathBuf, Error> {
        let dir = self.campaign_dir();
        fs::create_dir_all(&dir)?;
        fs::create_dir_all(dir.join("entities").join("world"))?;
        fs::create_dir_all(dir.join("entities").join("players"))?;
        Ok(dir)
    }

    pub fn save_manifest(&self) -> Result<(), Error> {
        let dir = self.init_campaign_dir()?;
        let path = dir.join("manifest.json");

        if let Some(ref manifest) = self.manifest {
            let content = serde_json::to_string_pretty(manifest)
                .map_err(|e| Error::new(ErrorKind::InvalidData, e))?;
            Self::atomic_write(path, &content)?;
            self.sync_campaign_to_firestore_bg();
        }
        Ok(())
    }

    pub fn load_manifest(&mut self) -> Result<Option<CampaignManifest>, Error> {
        let path = self.campaign_dir().join("manifest.json");
        if !path.exists() {
            return Ok(None);
        }
        let mut file = File::open(path)?;
        let mut content = String::new();
        file.read_to_string(&mut content)?;
        let manifest: CampaignManifest = serde_json::from_str(&content)
            .map_err(|e| Error::new(ErrorKind::InvalidData, e))?;
        self.manifest = Some(manifest.clone());
        Ok(Some(manifest))
    }

    pub fn save_active_scene(&self) -> Result<(), Error> {
        let dir = self.init_campaign_dir()?;
        let path = dir.join("active_scene.json");

        if let Some(ref scene) = self.active_scene {
            let content = serde_json::to_string_pretty(scene)
                .map_err(|e| Error::new(ErrorKind::InvalidData, e))?;
            Self::atomic_write(path, &content)?;
        } else if path.exists() {
            let _ = fs::remove_file(path);
        }
        self.sync_campaign_to_firestore_bg();
        Ok(())
    }

    /// Espelha a pasta da campanha (`manifest.json`, `active_scene.json`, `chronicle_log.jsonl`, `entities/`)
    /// no Firestore (`campaigns/{campaign_id}`) em background quando o Firestore está habilitado.
    pub fn sync_campaign_to_firestore_bg(&self) {
        let fb = crate::firebase::FirebaseClient::global();
        if !fb.config.is_firestore_enabled() {
            return;
        }
        let campaign_id = self.campaign_id.clone();
        let dir = self.campaign_dir();
        if let Ok(handle) = tokio::runtime::Handle::try_current() {
            handle.spawn(async move {
                let bundle = tokio::task::spawn_blocking(move || build_campaign_firestore_bundle(&campaign_id, &dir))
                    .await
                    .ok();
                if let Some((cid, payload)) = bundle {
                    if let Err(err) = fb.firestore_set_json("campaigns", &cid, &payload).await {
                        eprintln!(">>> [CAMPAIGNS:FIRESTORE] Falha ao sincronizar campanha {cid}: {err}");
                    }
                }
            });
        }
    }

    pub fn load_active_scene(&mut self) -> Result<Option<LivingScene>, Error> {
        let path = self.campaign_dir().join("active_scene.json");
        if !path.exists() {
            self.active_scene = None;
            return Ok(None);
        }
        let mut file = File::open(path)?;
        let mut content = String::new();
        file.read_to_string(&mut content)?;
        let scene: LivingScene = serde_json::from_str(&content)
            .map_err(|e| Error::new(ErrorKind::InvalidData, e))?;
        self.active_scene = Some(scene.clone());
        Ok(Some(scene))
    }

    pub fn get_entity_store(&self) -> Result<EntityStore, Error> {
        self.init_campaign_dir()?;
        EntityStore::new(self.campaign_dir())
    }

    pub fn get_chronicle_book(&self) -> Result<ChronicleBook, Error> {
        self.init_campaign_dir()?;
        ChronicleBook::new(self.campaign_dir())
    }

    pub fn append_combat_log(&self, entry: &serde_json::Value) -> Result<(), Error> {
        use std::fs::OpenOptions;
        let dir = self.init_campaign_dir()?;
        let path = dir.join("combat_log.jsonl");
        let mut file = OpenOptions::new().create(true).append(true).open(path)?;
        let line = serde_json::to_string(entry)
            .map_err(|e| Error::new(ErrorKind::InvalidData, e))?;
        writeln!(file, "{}", line)?;
        Ok(())
    }

    fn atomic_write<P: AsRef<Path>>(path: P, content: &str) -> Result<(), Error> {
        let p = path.as_ref();
        let mut temp_path = p.to_path_buf();
        temp_path.set_extension("tmp");

        let mut file = File::create(&temp_path)?;
        file.write_all(content.as_bytes())?;
        file.sync_all()?;

        fs::rename(temp_path, p)?;
        Ok(())
    }

    /// Salva o estado inteiro da campanha em um arquivo binário usando `bincode`
    pub fn save_to_file<P: AsRef<Path>>(&self, path: P) -> Result<(), Box<dyn std::error::Error>> {
        let encoded: Vec<u8> = bincode::serialize(&self)?;

        let mut temp_path = path.as_ref().to_path_buf();
        temp_path.set_extension("tmp");

        let mut file = File::create(&temp_path)?;
        file.write_all(&encoded)?;
        file.sync_all()?;

        fs::rename(temp_path, path)?;

        Ok(())
    }

    /// Carrega o estado da campanha a partir de um arquivo binário `.sav`
    pub fn load_from_file<P: AsRef<Path>>(path: P) -> Result<Self, Box<dyn std::error::Error>> {
        let mut file = File::open(path)?;
        let mut buffer = Vec::new();
        file.read_to_end(&mut buffer)?;

        let state: CampaignState = bincode::deserialize(&buffer)?;
        Ok(state)
    }
}

fn read_json_dir_map(dir: &Path) -> serde_json::Map<String, serde_json::Value> {
    let mut map = serde_json::Map::new();
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.extension().and_then(|s| s.to_str()) == Some("json") {
                if let (Some(fname), Ok(raw)) = (p.file_name().and_then(|s| s.to_str()), fs::read_to_string(&p)) {
                    map.insert(fname.to_string(), serde_json::Value::String(raw));
                }
            }
        }
    }
    map
}

fn build_campaign_firestore_bundle(campaign_id: &str, dir: &Path) -> (String, serde_json::Value) {
    let manifest_raw = fs::read_to_string(dir.join("manifest.json")).ok();
    let active_scene_raw = fs::read_to_string(dir.join("active_scene.json")).ok();
    let chronicle_raw = fs::read_to_string(dir.join("chronicle_log.jsonl")).ok();
    let players = read_json_dir_map(&dir.join("entities").join("players"));
    let world = read_json_dir_map(&dir.join("entities").join("world"));

    let payload = serde_json::json!({
        "campaign_id": campaign_id,
        "manifest_raw": manifest_raw,
        "active_scene_raw": active_scene_raw,
        "chronicle_raw": chronicle_raw,
        "players": players,
        "world": world,
    });
    (campaign_id.to_string(), payload)
}

/// Restaura todas as campanhas salvas no Firestore (`campaigns`) para `data/campaigns/{id}/` no boot.
pub async fn hydrate_campaigns_from_firestore() {
    let fb = crate::firebase::FirebaseClient::global();
    if !fb.config.is_firestore_enabled() {
        return;
    }
    match fb.firestore_list_json("campaigns").await {
        Ok(docs) => {
            let mut loaded = 0usize;
            for (doc_id, val) in docs {
                let cid = val["campaign_id"].as_str().unwrap_or(&doc_id).to_string();
                if cid.is_empty() || cid.contains('/') || cid.contains("..") {
                    continue;
                }
                let base_dir = PathBuf::from("data").join("campaigns").join(&cid);
                let players_dir = base_dir.join("entities").join("players");
                let world_dir = base_dir.join("entities").join("world");
                let _ = tokio::fs::create_dir_all(&players_dir).await;
                let _ = tokio::fs::create_dir_all(&world_dir).await;

                if let Some(raw) = val["manifest_raw"].as_str() {
                    let _ = tokio::fs::write(base_dir.join("manifest.json"), raw).await;
                }
                if let Some(raw) = val["active_scene_raw"].as_str() {
                    let _ = tokio::fs::write(base_dir.join("active_scene.json"), raw).await;
                }
                if let Some(raw) = val["chronicle_raw"].as_str() {
                    let _ = tokio::fs::write(base_dir.join("chronicle_log.jsonl"), raw).await;
                }
                if let Some(players) = val["players"].as_object() {
                    for (fname, content) in players {
                        if let Some(raw) = content.as_str() {
                            if !fname.contains('/') && !fname.contains("..") {
                                let _ = tokio::fs::write(players_dir.join(fname), raw).await;
                            }
                        }
                    }
                }
                if let Some(world) = val["world"].as_object() {
                    for (fname, content) in world {
                        if let Some(raw) = content.as_str() {
                            if !fname.contains('/') && !fname.contains("..") {
                                let _ = tokio::fs::write(world_dir.join(fname), raw).await;
                            }
                        }
                    }
                }
                loaded += 1;
            }
            println!(">>> [CAMPAIGNS:FIRESTORE] {loaded} campanha(s) restaurada(s) do Firestore.");
        }
        Err(err) => {
            eprintln!(">>> [CAMPAIGNS:FIRESTORE] Erro ao hidratar campanhas: {err}");
        }
    }
}
