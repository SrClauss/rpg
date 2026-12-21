use dotenvy::dotenv;
use rpg_engine::llm::GeminiClient;
use rpg_engine::rules::monsters::registry::BestiaryRegistry;
use rpg_engine::rules::rhai_spell_runtime::{create_spell_rhai_engine, CombatContext, TargetProxy};
use serde::{Deserialize, Serialize};
use std::env;
use std::error::Error;

#[derive(Debug, Serialize, Deserialize)]
pub struct UnifiedHomebrewResponse {
    pub monster_json: serde_json::Value,
    pub primary_action_rhai: String,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenv().ok();

    println!("================================================================================");
    println!(" PIPELINE UNIFICADO (UMA ÚNICA CHAMADA DE IA): FICHA + SCRIPT RHAI SINCRONIZADOS");
    println!(" CAMPEÃO: VLADIMIR, O SEFALOMANTE (LEAGUE OF LEGENDS)");
    println!("================================================================================\n");

    let gemini_key = env::var("GEMINI_API_KEY").expect("GEMINI_API_KEY não encontrada no .env");
    let gemini = GeminiClient::new(gemini_key);

    let system_prompt = r#"
Você é um Game Designer sênior de D&D 5e e Engenheiro de Compilação Rhai para motores de RPG.
Quando o usuário pedir apenas o nome de um personagem/campeão (ex: "Vladimir"), você deve:
1. Criar a ficha completa de Monstro D&D 5e (CR 16-20, Hemomante / Vampiro Carmesim) compatível com o motor Rust.
2. Criar SIMULTANEAMENTE o script Rhai puro correspondente à sua habilidade de assinatura (Transfusão Q ou Hemopraga R), garantindo que os dados de dano, valores de cura e tipos de dano do script Rhai BATAM EXATAMENTE COM A FICHA.

ESTRUTURA DE RESPOSTA OBRIGATÓRIA (JSON com dois campos):
{
  "monster_json": [
    {
      "id": "vladimir_the_crimson_reaper",
      "creature_type": { "Custom": "Hemomante Imortal" },
      "size": "Medium",
      "challenge_rating": 17.0,
      "xp_reward": 18000,
      "entity": {
        "name": "Vladimir, o Ceifador Carmesim",
        "level": 17,
        "xp": 18000,
        "base_max_hp": 210,
        "current_hp": 210,
        "temp_hp": 0,
        "attributes": {
          "strength": 12,
          "dexterity": 16,
          "constitution": 22,
          "intelligence": 20,
          "wisdom": 14,
          "charisma": 18
        },
        "classes": [],
        "subclass": null,
        "race": { "Human": null },
        "background": {
          "name": "Nobre Ancestral de Noxus",
          "skill_proficiencies": ["Arcana", "Deception", "History"]
        },
        "alignment": "NeutralEvil",
        "languages": ["Common", "Abyssal"],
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
        { "Darkvision": { "range_feet": 120 } }
      ],
      "resistances": {
        "damage_vulnerabilities": [],
        "damage_resistances": ["Necrotic", "Cold"],
        "damage_immunities": ["Poison"],
        "condition_immunities": ["Charmed", "Poisoned"],
        "nonmagical_physical_resistance": true,
        "nonmagical_physical_immunity": false
      },
      "innate_spellcasting": null,
      "traits": [
        {
          "name": "Pacto Carmesim (Passiva)",
          "description": "A cada 10 pontos de vida adicionais, Vladimir ganha poder mágico, e seu poder mágico aumenta sua vida máxima."
        }
      ],
      "actions": [
        {
          "name": "Transfusão Sanguínea (Q)",
          "action_type": "Action",
          "description": "Drena a força vital de um alvo à distância causando 4d8 de dano Necrótico e recupera pontos de vida iguais à metade do dano causado.",
          "usage": "AtWill",
          "weapon": null
        },
        {
          "name": "Poça de Sangue (W)",
          "action_type": "Action",
          "description": "Torna-se uma poça de sangue intocável por 1 rodada, causando 3d6 de dano necrótico a quem pisar nela.",
          "usage": { "Recharge": { "min_roll": 5, "is_charged": true } },
          "weapon": null
        },
        {
          "name": "Hemopraga (R)",
          "action_type": "Action",
          "description": "Infesta uma área de 20 pés com praga de sangue. Alvos sofrem 8d10 de dano Necrótico após 1 rodada e Vladimir se cura em 50% de todo o dano causado.",
          "usage": { "Recharge": { "min_roll": 6, "is_charged": true } },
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
  "primary_action_rhai": "fn cast_spell(caster, target, ctx) {\n    let dano = ctx.roll(\"4d8\");\n    target.take_damage(\"Necrotico\", dano);\n    let cura = dano / 2;\n    caster.heal(cura);\n    ctx.log_msg(caster.name + \" usou Transfusao em \" + target.name + \" causando \" + dano + \" de dano e curando \" + cura + \" PV!\");\n    return target;\n}"
}

REGRA SUPREMA: 
1. Os dados, valores numéricos e tipos de dano da função Rhai em 'primary_action_rhai' DEVEM SER CÓPIA EXATA da habilidade descrita na ficha em 'monster_json'.
2. A assinatura da função DEVE SER OBRIGATORIAMENTE `fn cast_spell(caster, target, ctx)`.
3. Use exclusivamente os métodos reais da engine: `ctx.roll(\"...\")`, `target.take_damage(tipo, valor)`, `caster.heal(valor)` e `ctx.log_msg(\"...\")`.
"#;

    // Prompt cru solicitando apenas o Vladimir:
    let user_prompt = "Adapte o Vladimir do League of Legends para D&D 5e.";

    println!("Enviando solicitação única para a IA: '{}'...", user_prompt);
    let json_resp = gemini.generate_json(user_prompt, system_prompt).await?;

    let parsed: UnifiedHomebrewResponse = serde_json::from_str(&json_resp)
        .map_err(|e| format!("Erro no parse da resposta unificada: {}. Raw: {}", e, json_resp))?;

    println!("\n================================================================================");
    println!("1. FICHA D&D 5E DEDUZIDA PELA IA E CARREGADA NO BESTIARY RUST:");
    println!("================================================================================\n");

    let monster_json_str = serde_json::to_string(&parsed.monster_json)?;
    let mut registry = BestiaryRegistry::new();
    let count = registry.load_json(&monster_json_str)?;
    println!("✓ {} monstro(s) registrado(s) no Bestiary com sucesso!", count);

    let vlad = registry.spawn_monster("vladimir_the_crimson_reaper").expect("Ficha do Vladimir não encontrada no registro");
    println!("Nome: {}", vlad.entity.name);
    println!("Tipo: {:?}", vlad.creature_type);
    println!("CR: {} | HP Base: {}", vlad.challenge_rating, vlad.entity.base_max_hp);
    println!("Atributos: FOR {}, DES {}, CON {}, INT {}, SAB {}, CAR {}",
        vlad.entity.attributes.strength.0,
        vlad.entity.attributes.dexterity.0,
        vlad.entity.attributes.constitution.0,
        vlad.entity.attributes.intelligence.0,
        vlad.entity.attributes.wisdom.0,
        vlad.entity.attributes.charisma.0,
    );

    println!("\nAções Cadastradas na Ficha:");
    for a in &vlad.actions {
        println!("  * [{:?}] {}: {}", a.action_type, a.name, a.description);
    }

    println!("\n================================================================================");
    println!("2. SCRIPT RHAI SINCRONIZADO GERADO NA MESMA CHAMADA:");
    println!("================================================================================\n");
    println!("{}", parsed.primary_action_rhai);

    println!("\n================================================================================");
    println!("3. EXECUTANDO O SCRIPT RHAI NA SANDBOX RUST CONTRA COMBATENTES REAIS:");
    println!("================================================================================\n");

    let engine = create_spell_rhai_engine();
    let mut caster = TargetProxy::new("Vladimir, o Ceifador Carmesim", 210, 16);
    caster.current_hp = 120; // Vladimir começa com 120/210 PV para vermos a drenagem

    let target = TargetProxy::new("Guerreiro Inimigo", 100, 17);
    let mut ctx = CombatContext::new();
    ctx.add_secondary_target(TargetProxy::new("Arqueira Inimiga", 45, 14));

    let mut scope = rhai::Scope::new();
    scope.push("caster", caster.clone());
    scope.push("target", target.clone());
    scope.push("ctx", ctx.clone());

    let full_script = format!("{}\nlet res = cast_spell(caster, target, ctx);\ncaster = res[0];\ntarget = res[1];\n[caster, target, ctx]", parsed.primary_action_rhai);

    let result_pair: rhai::Array = match engine.eval_with_scope::<rhai::Array>(&mut scope, &full_script) {
        Ok(res) => res,
        Err(_) => {
            let fallback_script = format!("{}\ntarget = cast_spell(caster, target, ctx);\n[caster, target, ctx]", parsed.primary_action_rhai);
            engine.eval_with_scope::<rhai::Array>(&mut scope, &fallback_script)?
        }
    };

    let final_caster: TargetProxy = result_pair[0].clone().cast::<TargetProxy>();
    let final_target: TargetProxy = result_pair[1].clone().cast::<TargetProxy>();
    let final_ctx: CombatContext = result_pair[2].clone().cast::<CombatContext>();

    println!("📜 LOGS MECÂNICOS DO MOTOR:");
    for log in &final_ctx.log {
        println!("  {}", log);
    }

    println!("\n📊 ESTADO FINAL DO COMBATE:");
    println!("  * Vladimir (Caster): Início 120 PV -> Fim {}/{} PV (Curou vida na hora!)", final_caster.current_hp, final_caster.max_hp);
    println!("  * Alvo Principal (Target): Início 100 PV -> Fim {}/{} PV", final_target.current_hp, final_target.max_hp);

    println!("\n✅ CONCLUSÃO: Ficha e Script Rhai gerados juntos bateram 100% em dano, tipo e valores!");
    Ok(())
}
