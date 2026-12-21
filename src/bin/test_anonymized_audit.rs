use dotenvy::dotenv;
use rpg_engine::llm::GeminiClient;
use rpg_engine::rules::monsters::registry::BestiaryRegistry;
use serde::{Deserialize, Serialize};
use std::env;
use std::error::Error;

#[derive(Debug, Serialize, Deserialize)]
pub struct UnifiedAnonymizedResponse {
    pub monster_json: serde_json::Value,
    pub primary_action_rhai: String,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenv().ok();

    let gemini_key = env::var("GEMINI_API_KEY").expect("GEMINI_API_KEY não encontrada no .env");
    let gemini = GeminiClient::new(gemini_key);

    let system_prompt = r#"
Você é um Game Designer especialista em D&D 5e e arquiteto de sistemas de RPG.
O usuário está conduzindo uma auditoria externa cega.
Você deve adaptar o vilão Apocalipse (En Sabah Nur) dos X-Men para D&D 5e (CR ~23 a 25, Entidade Mutante Celestial/Ancestral de Alta Tecnologia).

REGRA DE ANONIMIZAÇÃO CRÍTICA PARA AUDITORIA:
- NUNCA mencione o nome do personagem ("Apocalipse", "Apocalypse", "En Sabah Nur") em nenhum lugar do JSON, nem no id, nem no name, nem nas descrições de traits/actions, nem no script Rhai.
- Use no id: "subject_alpha_ancient_mutant".
- Use no name: "O Primeiro Imortal".
- Adapte com perfeição seus poderes clássicos: Controle Molecular e Biometamorfose (alterar tamanho/membros para armas celestiais), Armadura Biotecnológica Celestial (imunidades, regeneração), Disparos de Energia Cósmica e Onda de Choque Molecular.
- Em 'primary_action_rhai', crie o script Rhai puro correspondente ao seu golpe de assinatura (Disparo de Desintegração Molecular e Alteração Corporal), com valores, dados e tipos perfeitamente sincronizados com a ficha.

ESTRUTURA DE RESPOSTA OBRIGATÓRIA (JSON com dois campos):
{
  "monster_json": [
    {
      "id": "subject_alpha_ancient_mutant",
      "creature_type": { "Custom": "Mutante Ancestral / Tecno-Celestial" },
      "size": "Huge",
      "challenge_rating": 24.0,
      "xp_reward": 62000,
      "entity": {
        "name": "O Primeiro Imortal",
        "level": 20,
        "xp": 62000,
        "base_max_hp": 380,
        "current_hp": 380,
        "temp_hp": 0,
        "attributes": {
          "strength": 28,
          "dexterity": 16,
          "constitution": 28,
          "intelligence": 24,
          "wisdom": 20,
          "charisma": 22
        },
        "classes": [],
        "subclass": null,
        "race": { "Human": null },
        "background": {
          "name": "Faraó das Areias Ancestrais",
          "skill_proficiencies": ["Athletics", "Arcana", "History", "Intimidation"]
        },
        "alignment": "LawfulEvil",
        "languages": ["Common", "Celestial"],
        "has_inspiration": true,
        "equipped_armor": null,
        "equipped_shield": null,
        "equipped_weapons": [],
        "active_conditions": [],
        "active_diseases": [],
        "active_madness": [],
        "spell_slots": null,
        "active_concentration": null,
        "applied_effects": [],
        "equipped_magic_items": []
      },
      "senses": [
        { "Truesight": { "range_feet": 120 } }
      ],
      "resistances": {
        "damage_vulnerabilities": [],
        "damage_resistances": ["Necrotic", "Radiant", "Cold", "Fire", "Lightning"],
        "damage_immunities": ["Poison"],
        "condition_immunities": ["Charmed", "Frightened", "Poisoned", "Paralyzed", "Petrified"],
        "nonmagical_physical_resistance": true,
        "nonmagical_physical_immunity": false
      },
      "innate_spellcasting": null,
      "traits": [
        {
          "name": "Controle Molecular Celular",
          "description": "Pode alterar sua densidade e forma como reação, reduzindo qualquer dano sofrido pela metade ou alterando seu tamanho de Médio para Imenso."
        },
        {
          "name": "Regeneração Tecno-Orgânica",
          "description": "Recupera 20 pontos de vida no início do seu turno se tiver pelo menos 1 ponto de vida restante."
        }
      ],
      "actions": [
        {
          "name": "Canhão de Feixe Molecular",
          "action_type": "Action",
          "description": "Transforma o braço em um canhão biotecnológico disparando uma rajada concentrada de 6d10 de dano de Força em um alvo e 4d8 de dano de Energia Radiante em área.",
          "usage": "AtWill",
          "weapon": null
        }
      ],
      "legendary": {
        "max_legendary_actions": 3,
        "current_legendary_actions": 3,
        "lair_description": null,
        "regional_effects": []
      }
    }
  ],
  "primary_action_rhai": "fn cast_spell(caster, target, ctx) {\n    let force = ctx.roll(\"6d10\");\n    let radiant = ctx.roll(\"4d8\");\n    let total = force + radiant;\n    target.take_damage(\"Force\", total);\n    ctx.log_msg(caster.name + \" disparou o Feixe Molecular causando \" + total + \" de dano combinado!\");\n    return target;\n}"
}

REGRA SUPREMA DE SCRIPT:
- A assinatura da função Rhai DEVE ser obrigatoriamente `fn cast_spell(caster, target, ctx)` e retornar `target`.
- Use os métodos reais da engine: `ctx.roll(\"...\")`, `target.take_damage(tipo, valor)`, `ctx.log_msg(\"...\")`.
"#;

    let user_prompt = "Crie a ficha de D&D 5e e o script Rhai sincronizado do vilão mutante ancestral dos X-Men (o primeiro mutante do Egito antigo com tecnologia celestial e controle molecular) sem citar o nome dele em nenhum campo da ficha ou script.";

    let json_resp = gemini.generate_json(user_prompt, system_prompt).await?;
    let parsed: UnifiedAnonymizedResponse = serde_json::from_str(&json_resp)?;

    // Valida no Bestiary da engine Rust
    let monster_json_str = serde_json::to_string(&parsed.monster_json)?;
    let mut registry = BestiaryRegistry::new();
    let count = registry.load_json(&monster_json_str)?;
    assert!(count >= 1);

    // Imprime a resposta crua para a auditoria
    println!("--- JSON_FICHA_INICIO ---");
    println!("{}", serde_json::to_string_pretty(&parsed.monster_json)?);
    println!("--- JSON_FICHA_FIM ---");

    println!("\n--- SCRIPT_RHAI_INICIO ---");
    println!("{}", parsed.primary_action_rhai);
    println!("--- SCRIPT_RHAI_FIM ---");

    Ok(())
}
