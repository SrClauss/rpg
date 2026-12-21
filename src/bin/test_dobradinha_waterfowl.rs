use dotenvy::dotenv;
use rpg_engine::llm::NarrativeOrchestrator;
use rpg_engine::rules::rhai_spell_runtime::{create_spell_rhai_engine, CombatContext, TargetProxy};
use std::env;
use std::error::Error;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenv().ok();

    println!("================================================================================");
    println!(" DOBRADINHA DE IA (GEMINI 2.5 + DEEPSEEK V3 LINTER) CRIANDO SCRIPT RHAI:");
    println!(" HABILIDADE SUPREMA: WATERFOWL DANCE (DANÇA DAS AVES AQUÁTICAS - MALENIA)");
    println!("================================================================================\n");

    let gemini_key = env::var("GEMINI_API_KEY").expect("GEMINI_API_KEY não encontrada no .env");
    let deepseek_key = env::var("DEEPSEEK_API_KEY").expect("DEEPSEEK_API_KEY não encontrada no .env");

    let orchestrator = NarrativeOrchestrator::new(gemini_key, deepseek_key);

    let spell_prompt = r#"
Magia / Habilidade de Chefe: "Dança das Aves Aquáticas (Waterfowl Dance)" de Malenia, Espada de Miquella.
1. Narrativa: Use ctx.log_msg para anunciar que Malenia salta no ar com graça mortal preparando uma sequência frenética de cortes.
2. Alvo Principal (target):
   - Desfere 3 rajadas de cortes consecutivos no alvo principal.
   - Para cada uma das 3 rajadas, role 3d8 de dano "Cortante" com ctx.roll("3d8") e aplique no alvo com target.take_damage("Cortante", dano).
   - Vampirismo: A cada golpe atingido no alvo principal, Malenia recupera pontos de vida iguais à metade do dano desferido através de caster.heal(dano / 2). Registre no ctx.log_msg a vida recuperada.
3. Alvos Secundários (Onda de choque em área ao redor):
   - Se houver alvos secundários (ctx.secondary_count() > 0), os cortes alcançam todos os presentes ao redor.
   - Para cada alvo secundário de 0 até ctx.secondary_count() - 1:
     * Obtenha o nome com ctx.get_secondary_name(i).
     * Exija uma Salvaguarda de Destreza CD 18 com ctx.roll_save(sec_name, 0, 18).
     * Role 4d6 de dano "Cortante" e 2d6 de dano "Necrotico".
     * Se passar no teste, sofre metade do dano cortante e metade do necrótico usando ctx.damage_secondary(i, tipo, metade).
     * Se falhar, sofre o dano cheio de ambos os tipos usando ctx.damage_secondary.
     * Use ctx.log_msg para descrever o impacto em cada alvo secundário.
4. Finalização: A função DEVE retornar target no final.
"#;

    println!("Enviando especificação mecânica para a Dobradinha...");
    let rhai_code = orchestrator.compile_spell_to_rhai(spell_prompt).await?;

    println!("\n================================================================================");
    println!("📜 SCRIPT RHAI GERADO DIRETAMENTE PELA DOBRADINHA (GEMINI + DEEPSEEK):");
    println!("================================================================================\n");
    println!("{}", rhai_code);

    println!("\n================================================================================");
    println!("⚡ TESTANDO A EXECUÇÃO DO SCRIPT GERADO NA ENGINE RUST (RHAI SANDBOX)...");
    println!("================================================================================");

    let engine = create_spell_rhai_engine();
    let mut caster = TargetProxy::new("Malenia, Espada de Miquella", 320, 20);
    caster.current_hp = 200; // Começa ferida para vermos a cura acontecer na prática

    let target = TargetProxy::new("Paladino LetMeSoloHer", 120, 18);
    let mut ctx = CombatContext::new();
    ctx.add_secondary_target(TargetProxy::new("Ladino Desavisado", 50, 15));
    ctx.add_secondary_target(TargetProxy::new("Clérigo de Suporte", 65, 17));

    let mut scope = rhai::Scope::new();
    scope.push("caster", caster.clone());
    scope.push("target", target.clone());
    scope.push("ctx", ctx.clone());

    let full_script = format!("{}\ntarget = cast_spell(caster, target, ctx);\n[caster, target, ctx]", rhai_code);

    match engine.eval_with_scope::<rhai::Array>(&mut scope, &full_script) {
        Ok(result_pair) => {
            let final_caster: TargetProxy = result_pair[0].clone().cast::<TargetProxy>();
            let final_target: TargetProxy = result_pair[1].clone().cast::<TargetProxy>();
            let final_ctx: CombatContext = result_pair[2].clone().cast::<CombatContext>();

            println!("\n✅ SUCESSO! O script da dobradinha compilou e executou perfeitamente no Rust!");
            println!("\n📜 LOGS DE EVENTOS GERADOS PELA HABILIDADE:");
            for log in &final_ctx.log {
                println!("  {}", log);
            }

            println!("\n📊 ESTADO FINAL DOS COMBATENTES:");
            println!("  * Malenia (Caster): Início 200 PV -> Fim {}/{} PV", final_caster.current_hp, final_caster.max_hp);
            println!("  * Paladino (Target Principal): Início 120 PV -> Fim {}/{} PV", final_target.current_hp, final_target.max_hp);
            println!("  * Alvos Secundários:");
            for st in &final_ctx.secondary_targets {
                println!("     - {}: {}/{} PV", st.name, st.current_hp, st.max_hp);
            }
        }
        Err(e) => {
            println!("❌ Erro de compilação/execução no Rust: {:?}", e);
        }
    }

    Ok(())
}
