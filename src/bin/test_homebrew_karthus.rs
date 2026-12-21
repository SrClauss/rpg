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
    println!(" PEDINDO À IA (GEMINI) EM LINGUAGEM NATURAL PARA CRIAR O HOMEBREW DE KARTHUS");
    println!("================================================================================\n");

    let system_prompt = r#"
Você é um Game Designer especialista em D&D 5e e arquitetura de RPG.
Quando o usuário pedir a criação de um personagem, campeão ou criatura (como Karthus do League of Legends), adapte-o fielmente para as regras de D&D 5e (CR ~18 a 22, Morto-vivo/Lich).

ESTRUTURA DE RESPOSTA OBRIGATÓRIA:
Retorne EXCLUSIVAMENTE um array JSON contendo um único objeto de Monstro, compatível com a deserialização serde do nosso motor Rust:
[
  {
    "id": "karthus_the_deathsinger",
    "creature_type": { "Custom": "Undead (Lich / Arauto da Morte)" },
    "size": "Medium",
    "challenge_rating": 20.0,
    "xp_reward": 25000,
    "entity": {
      "name": "Karthus, o Cantoneiro da Morte",
      "level": 20,
      "xp": 25000,
      "base_max_hp": 185,
      "current_hp": 185,
      "temp_hp": 0,
      "attributes": {
        "strength": 10,
        "dexterity": 14,
        "constitution": 18,
        "intelligence": 22,
        "wisdom": 16,
        "charisma": 20
      },
      "classes": [],
      "subclass": null,
      "race": { "Human": null },
      "background": {
        "name": "Necromante das Ilhas das Sombras",
        "skill_proficiencies": ["Arcana", "History", "Religion", "Perception"]
      },
      "alignment": "NeutralEvil",
      "languages": ["Common", "Abyssal", "Infernal"],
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
      { "Darkvision": { "range_feet": 120 } },
      { "Truesight": { "range_feet": 60 } }
    ],
    "resistances": {
      "damage_vulnerabilities": [],
      "damage_resistances": ["Cold", "Lightning"],
      "damage_immunities": ["Necrotic", "Poison"],
      "condition_immunities": ["Charmed", "Frightened", "Poisoned", "Paralyzed", "Stunned"],
      "nonmagical_physical_resistance": true,
      "nonmagical_physical_immunity": false
    },
    "innate_spellcasting": null,
    "traits": [
      {
        "name": "Desafio à Morte (Death Defied - Passiva)",
        "description": "Ao ser reduzido a 0 pontos de vida, Karthus não é destruído imediatamente. Ele se torna uma forma espectral imóvel por 1 rodada inteira (não pode sofrer dano nem ser movido) e pode continuar conjurando suas magias e habilidades livremente antes de finalmente perecer."
      }
    ],
    "actions": [
      {
        "name": "Devastar (Lay Waste - Q)",
        "action_type": "Action",
        "description": "Karthus faz explodir energia espectral em um ponto de 5 pés. Uma criatura na área sofre 3d8 de dano Necrótico. Se houver apenas uma criatura na área da explosão, o dano é duplicado para 6d8.",
        "usage": "AtWill",
        "weapon": null
      },
      {
        "name": "Barreira de Dor (Wall of Pain - W)",
        "action_type": "Action",
        "description": "Karthus cria uma barreira etérea de 30 pés de comprimento. Criaturas que atravessarem a parede têm seu deslocamento reduzido pela metade e sofrem desvantagem em testes de resistência de Destreza e Sabedoria até o fim do seu próximo turno.",
        "usage": "AtWill",
        "weapon": null
      },
      {
        "name": "Perdição Profana (Defile - E)",
        "action_type": "BonusAction",
        "description": "Aura de 15 pés de almas agonizantes centrada em Karthus. Qualquer criatura que comece seu turno na aura sofre 3d6 de dano Necrótico.",
        "usage": "AtWill",
        "weapon": null
      },
      {
        "name": "Réquiem (Requiem - R)",
        "action_type": "Action",
        "description": "Karthus canaliza por 1 rodada a canção fúnebre definitiva. Ao completar a canalização, TODOS os inimigos vivos em combate (independentemente da distância ou cobertura) são atingidos por um feixe celestial de energia espectral negra: cada um sofre 10d10 + 20 de dano Necrótico (Salvaguarda de Constituição CD 20 reduz à metade).",
        "usage": { "Recharge": { "min_roll": 6, "is_charged": true } },
        "weapon": null
      }
    ],
    "legendary": {
      "max_legendary_actions": 3,
      "current_legendary_actions": 3,
      "lair_description": "Criptas das Ilhas das Sombras com coros fantasmagóricos incessantes",
      "regional_effects": ["Mortos num raio de 5 milhas não encontram descanso e sussurram lamentos que ecoam na mente dos vivos."]
    }
  }
]

Responda estritamente com o JSON válido, respeitando os tipos e campos de D&D 5e do nosso motor.
"#;

    let user_prompt = "Crie uma ficha de monstro homebrew do Karthus, a Voz da Morte do League of Legends para D&D 5e em linguagem natural: adapte fielmente suas 4 habilidades clássicas (Lay Waste Q com dano isolado dobrado, Wall of Pain W que reduz velocidade, Defile E aura em volta, e a suprema Requiem R que atinge todos os inimigos no mapa com canalização), além da passiva Death Defied onde ele continua conjurando depois que morre.";

    println!("Enviando solicitação em Linguagem Natural para o Gemini...");
    let json_resp = gemini.generate_json(user_prompt, system_prompt).await?;

    println!("\n>>> RESPOSTA JSON GERADA PELA IA <<<\n");
    println!("{}", json_resp);

    println!("\n================================================================================");
    println!(" CARREGANDO E INSTANCIANDO KARTHUS NO BESTIARY REGISTRY DA ENGINE RUST...");
    println!("================================================================================");

    let mut registry = BestiaryRegistry::new();
    match registry.load_json(&json_resp) {
        Ok(count) => {
            println!("✅ SUCESSO! {} monstro(s) homebrew registrado(s) no Bestiary!", count);
            if let Some(karthus) = registry.spawn_monster("karthus_the_deathsinger") {
                println!("\n--- FICHA OFICIAL DO KARTHUS INSTANCIADA NO MOTOR RUST ---");
                println!("Nome: {}", karthus.entity.name);
                println!("Tipo: {:?}", karthus.creature_type);
                println!("Tamanho: {:?} (Espaço em Grid: {} pés | Dado de Vida: d{})", karthus.size, karthus.size.space_feet(), karthus.size.hit_die());
                println!("CR: {} | Recompensa de XP: {}", karthus.challenge_rating, karthus.xp_reward);
                println!("HP Base: {} | Atributos: FOR {}, DES {}, CON {}, INT {}, SAB {}, CAR {}",
                    karthus.entity.base_max_hp,
                    karthus.entity.attributes.strength.0,
                    karthus.entity.attributes.dexterity.0,
                    karthus.entity.attributes.constitution.0,
                    karthus.entity.attributes.intelligence.0,
                    karthus.entity.attributes.wisdom.0,
                    karthus.entity.attributes.charisma.0,
                );

                println!("\n🔮 Traços Passivos & Especiais ({}):", karthus.traits.len());
                for t in &karthus.traits {
                    println!("  * {}: {}", t.name, t.description);
                }

                println!("\n⚔️ Habilidades e Magias de Combate ({}):", karthus.actions.len());
                for a in &karthus.actions {
                    println!("  * [{:?}] {}: {}", a.action_type, a.name, a.description);
                }

                if let Some(leg) = &karthus.legendary {
                    println!("\n💀 Ações Lendárias: {}/rodada", leg.max_legendary_actions);
                    if let Some(lair) = &leg.lair_description {
                        println!("Guarida / Terreno: {}", lair);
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
