use dotenvy::dotenv;
use rpg_engine::llm::GeminiClient;
use rpg_engine::rules::monsters::registry::BestiaryRegistry;
use std::env;
use std::error::Error;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenv().ok();

    let gemini_key = env::var("GEMINI_API_KEY").expect("GEMINI_API_KEY não encontrada no .env");
    let gemini = GeminiClient::new(gemini_key);

    println!("================================================================================");
    println!(" TESTE ZERO-SHOT: PEDINDO À IA PARA ADAPTAR TRYNDAMERE (SEM DESCREVER NADA)");
    println!("================================================================================\n");

    let system_prompt = r#"
Você é um Game Designer especialista em D&D 5e e arquiteto de sistemas de RPG.
Quando o usuário pedir para adaptar um personagem fictício (como campeões do League of Legends), use seu conhecimento prévio para deduzir seus arquétipos, lore, mecânicas clássicas e traduzi-las com perfeição para uma ficha de Monstro/NPC de D&D 5e.
IMPORTANTE: Para entidades de Monstro (Statblock D&D 5e), os campos 'classes' devem ser sempre [] e 'subclass' deve ser null. Suas habilidades de classe são adaptadas como 'traits' e 'actions'.

ESTRUTURA DE RESPOSTA OBRIGATÓRIA:
Retorne EXCLUSIVAMENTE um array JSON contendo um único objeto de Monstro, compatível com a deserialização serde do nosso motor Rust:
[
  {
    "id": "tryndamere_the_barbarian_king",
    "creature_type": { "Humanoid": null },
    "size": "Medium",
    "challenge_rating": 15.0,
    "xp_reward": 13000,
    "entity": {
      "name": "Tryndamere, o Rei Bárbaro",
      "level": 15,
      "xp": 13000,
      "base_max_hp": 175,
      "current_hp": 175,
      "temp_hp": 0,
      "attributes": {
        "strength": 20,
        "dexterity": 16,
        "constitution": 20,
        "intelligence": 10,
        "wisdom": 12,
        "charisma": 14
      },
      "classes": [],
      "subclass": null,
      "race": { "Human": null },
      "background": {
        "name": "Bárbaro de Freljord",
        "skill_proficiencies": ["Athletics", "Intimidation", "Survival"]
      },
      "alignment": "ChaoticNeutral",
      "languages": ["Common"],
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
      { "Darkvision": { "range_feet": 60 } }
    ],
    "resistances": {
      "damage_vulnerabilities": [],
      "damage_resistances": ["Slashing", "Piercing", "Bludgeoning"],
      "damage_immunities": [],
      "condition_immunities": ["Frightened"],
      "nonmagical_physical_resistance": false,
      "nonmagical_physical_immunity": false
    },
    "innate_spellcasting": null,
    "traits": [],
    "actions": [
      {
        "name": "Espada Bélica",
        "action_type": "Action",
        "description": "Ataque com espada colossal.",
        "usage": "AtWill",
        "weapon": null
      },
      {
        "name": "Golpe Especial",
        "action_type": "Action",
        "description": "Recarga 5-6.",
        "usage": { "Recharge": { "min_roll": 5, "is_charged": true } },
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
]

Adapte livremente os traits (Fúria, Crítico), actions (Golpe Giratório E, Grito Zombeteiro W, Sanguinário Q, Fúria Imortal R) e stats de Tryndamere segundo a sua sabedoria de D&D 5e.
"#;

    // Prompt cru, minimalista, sem dar nenhuma dica de magia ou mecânica:
    let user_prompt = "Adapte o Tryndamere do League of Legends para D&D 5e.";

    println!("Enviando prompt cru: '{}'...", user_prompt);
    let json_resp = gemini.generate_json(user_prompt, system_prompt).await?;

    println!("\n>>> RESPOSTA JSON GERADA PELA IA <<<\n");
    println!("{}", json_resp);

    println!("\n================================================================================");
    println!(" CARREGANDO E INSTANCIANDO TRYNDAMERE NO BESTIARY REGISTRY DA ENGINE RUST...");
    println!("================================================================================");

    let mut registry = BestiaryRegistry::new();
    match registry.load_json(&json_resp) {
        Ok(count) => {
            println!("✅ SUCESSO! {} monstro(s) registrado(s) no Bestiary!", count);
            if let Some(trynd) = registry.spawn_monster("tryndamere_the_barbarian_king") {
                println!("\n--- FICHA DO TRYNDAMERE GERADA AUTONOMAMENTE PELA IA ---");
                println!("Nome: {}", trynd.entity.name);
                println!("Tipo: {:?}", trynd.creature_type);
                println!("Tamanho: {:?} (Espaço: {} pés | Dado de Vida: d{})", trynd.size, trynd.size.space_feet(), trynd.size.hit_die());
                println!("CR: {} | Recompensa de XP: {}", trynd.challenge_rating, trynd.xp_reward);
                println!("HP Base: {} | Atributos: FOR {}, DES {}, CON {}, INT {}, SAB {}, CAR {}",
                    trynd.entity.base_max_hp,
                    trynd.entity.attributes.strength.0,
                    trynd.entity.attributes.dexterity.0,
                    trynd.entity.attributes.constitution.0,
                    trynd.entity.attributes.intelligence.0,
                    trynd.entity.attributes.wisdom.0,
                    trynd.entity.attributes.charisma.0,
                );

                println!("\n⚔️ Traços e Passivas Deduzidas pela IA ({}):", trynd.traits.len());
                for t in &trynd.traits {
                    println!("  * {}: {}", t.name, t.description);
                }

                println!("\n💥 Ações e Habilidades Deduzidas pela IA ({}):", trynd.actions.len());
                for a in &trynd.actions {
                    println!("  * [{:?}] {}: {}", a.action_type, a.name, a.description);
                }

                if let Some(leg) = &trynd.legendary {
                    println!("\nAções Lendárias: {}/rodada", leg.max_legendary_actions);
                }
            } else {
                println!("⚠️ Monstro carregado, mas com ID diferente.");
            }
        }
        Err(e) => {
            println!("❌ Erro ao validar o JSON no BestiaryRegistry: {}", e);
        }
    }

    Ok(())
}
