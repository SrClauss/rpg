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
    println!(" PEDINDO À IA (GEMINI) PARA CRIAR O MONSTRO HOMEBREW: MALENIA, ESPADA DE MIQUELLA");
    println!("================================================================================\n");

    let system_prompt = r#"
Você é um Game Designer sênior de D&D 5e e arquiteto de sistemas de RPG.
Sua missão é criar uma ficha Homebrew épica de Monstro Chefe para Malenia, Blade of Miquella (Elden Ring), perfeitamente adaptada para D&D 5e (CR ~20 a 24).

Retorne ESTRITAMENTE um array JSON contendo um único objeto de Monstro, compatível com a estrutura de desserialização serde de D&D 5e da engine:
[
  {
    "id": "malenia_blade_of_miquella",
    "creature_type": { "Custom": "Semideusa / Empírea da Podridão" },
    "size": "Medium",
    "challenge_rating": 23.0,
    "xp_reward": 50000,
    "entity": {
      "name": "Malenia, Espada de Miquella",
      "level": 20,
      "xp": 50000,
      "base_max_hp": 320,
      "current_hp": 320,
      "temp_hp": 0,
      "attributes": {
        "strength": 18,
        "dexterity": 26,
        "constitution": 20,
        "intelligence": 16,
        "wisdom": 18,
        "charisma": 20
      },
      "classes": [],
      "subclass": null,
      "race": { "Human": null },
      "background": {
        "name": "Empírea Amaldiçoada",
        "skill_proficiencies": ["Acrobatics", "Athletics", "Intimidation"]
      },
      "alignment": "LawfulEvil",
      "languages": ["Common", "Elvish", "Celestial"],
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
      { "Blindsight": { "range_feet": 60, "blind_beyond": false } },
      { "Truesight": { "range_feet": 30 } }
    ],
    "resistances": {
      "damage_vulnerabilities": [],
      "damage_resistances": ["Necrotic", "Radiant"],
      "damage_immunities": ["Poison"],
      "condition_immunities": ["Charmed", "Frightened", "Poisoned", "Blinded"],
      "nonmagical_physical_resistance": true,
      "nonmagical_physical_immunity": false
    },
    "innate_spellcasting": null,
    "traits": [
      {
        "name": "Drenagem de Vida (Great Rune)",
        "description": "Sempre que Malenia atinge um ataque corpo a corpo, ela recupera pontos de vida iguais à metade do dano desferido."
      },
      {
        "name": "Resistência Lendária (3/Dia)",
        "description": "Se Malenia falhar em um teste de resistência, ela pode escolher obter sucesso."
      }
    ],
    "actions": [
      {
        "name": "Lâmina Dourada Pragmática",
        "action_type": "Action",
        "description": "Ataque com prótese de katana (+14 para acertar, alcance 10 pés). Dano: 3d8 + 8 cortante mais 2d6 necrótico.",
        "usage": "AtWill",
        "weapon": null
      },
      {
        "name": "Dança das Aves Aquáticas (Waterfowl Dance)",
        "action_type": "Action",
        "description": "Malenia salta no ar e desfere uma tempestade de cortes num raio de 20 pés. Todas as criaturas na área devem fazer salvaguarda de DEX CD 21, sofrendo 12d8 de dano cortante e 4d8 de Podridão Escarlate na falha, ou metade no sucesso.",
        "usage": { "Recharge": { "min_roll": 5, "is_charged": true } },
        "weapon": null
      }
    ],
    "legendary": {
      "max_legendary_actions": 3,
      "current_legendary_actions": 3,
      "lair_description": "Raízes de Haligtree banhadas em Podridão Escarlate",
      "regional_effects": ["A água num raio de 1 milha torna-se tóxica com esporos de podridão."]
    }
  }
]

Respeite estritamente os nomes de campos e enums (como "Custom", "Medium", "Action", "AtWill", etc.) sem markdown de introdução ou conclusão.
"#;

    let user_prompt = "Crie o homebrew completo da Malenia (Elden Ring) em JSON conforme especificado, incluindo Waterfowl Dance, Roubo de Vida, Podridão Escarlate e Ações Lendárias.";

    println!("Consultando Gemini...");
    let json_resp = gemini.generate_json(user_prompt, system_prompt).await?;

    println!("\n>>> RESPOSTA JSON RECEBIDA DA IA <<<\n");
    println!("{}", json_resp);

    println!("\n================================================================================");
    println!(" VALIDANDO E CARREGANDO O HOMEBREW NO BESTIARY REGISTRY DA ENGINE RUST...");
    println!("================================================================================");

    let mut registry = BestiaryRegistry::new();
    match registry.load_json(&json_resp) {
        Ok(count) => {
            println!("\n✅ SUCESSO! {} monstro(s) homebrew registrado(s) no Bestiary!", count);
            if let Some(malenia) = registry.spawn_monster("malenia_blade_of_miquella") {
                println!("\n--- FICHA DA CRIATURA INSTANCIADA EM MEMÓRIA ---");
                println!("Nome: {}", malenia.entity.name);
                println!("Tipo: {:?}", malenia.creature_type);
                println!("Tamanho: {:?} (Espaço: {} pés | Dado de Vida: d{})", malenia.size, malenia.size.space_feet(), malenia.size.hit_die());
                println!("CR: {} | XP: {}", malenia.challenge_rating, malenia.xp_reward);
                println!("HP Base: {} | Deslocamento: Força {}, Destreza {}", malenia.entity.base_max_hp, malenia.entity.attributes.strength.0, malenia.entity.attributes.dexterity.0);
                println!("\nTraços Especiais ({}):", malenia.traits.len());
                for t in &malenia.traits {
                    println!("  * {}: {}", t.name, t.description);
                }
                println!("\nAções ({}):", malenia.actions.len());
                for a in &malenia.actions {
                    println!("  * [{:?}] {}: {}", a.action_type, a.name, a.description);
                }
                if let Some(leg) = &malenia.legendary {
                    println!("\nAções Lendárias: {}/turno", leg.max_legendary_actions);
                    if let Some(lair) = &leg.lair_description {
                        println!("Guarida: {}", lair);
                    }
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
