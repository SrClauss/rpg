use dotenvy::dotenv;
use rpg_engine::llm::NarrativeOrchestrator;
use rpg_engine::rules::rhai_spell_runtime::{create_spell_rhai_engine, CombatContext, TargetProxy};
use std::env;
use std::error::Error;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenv().ok();

    println!("================================================================================");
    println!(" PEDINDO À DOBRADINHA DE IA O SCRIPT RHAI ZERO-SHOT DO TRYNDAMERE (FÚRIA IMORTAL)");
    println!("================================================================================\n");

    let gemini_key = env::var("GEMINI_API_KEY").expect("GEMINI_API_KEY não encontrada no .env");
    let deepseek_key = env::var("DEEPSEEK_API_KEY").expect("DEEPSEEK_API_KEY não encontrada no .env");

    let orchestrator = NarrativeOrchestrator::new(gemini_key, deepseek_key);

    // Prompt cru em linguagem natural pedindo apenas a habilidade do Tryndamere
    let user_prompt = "Crie o script Rhai da habilidade suprema 'Fúria Imortal (Undying Rage)' do Tryndamere do League of Legends. Se ele estiver prestes a morrer ou com vida baixa, ele se recusa a morrer, sua vida não cai abaixo de 1, ganha bônus de dano de fúria e desfere um ataque devastador com a espada colossal.";

    println!("Enviando para a Dobradinha...");
    let rhai_code = orchestrator.compile_spell_to_rhai(user_prompt).await?;

    println!("\n================================================================================");
    println!("📜 SCRIPT RHAI GERADO PELA DOBRADINHA PARA A FÚRIA IMORTAL DO TRYNDAMERE:");
    println!("================================================================================\n");
    println!("{}", rhai_code);

    println!("\n================================================================================");
    println!("⚡ TESTANDO NA SANDBOX RUST: TRYNDAMERE TOMA DANO LETAL E ATIVA A SUPREMA!");
    println!("================================================================================");

    let engine = create_spell_rhai_engine();

    // Tryndamere à beira da morte (apenas 5 PV restantes de 185)
    let mut tryndamere = TargetProxy::new("Tryndamere, o Rei Bárbaro", 185, 16);
    tryndamere.current_hp = 5;

    let target = TargetProxy::new("Chefe Inimigo", 120, 18);
    let mut ctx = CombatContext::new();

    let mut scope = rhai::Scope::new();
    scope.push("caster", tryndamere.clone());
    scope.push("target", target.clone());
    scope.push("ctx", ctx.clone());

    let full_script = format!("{}\nlet res = cast_spell(caster, target, ctx);\ncaster = res[0];\ntarget = res[1];\n[caster, target, ctx]", rhai_code);

    match engine.eval_with_scope::<rhai::Array>(&mut scope, &full_script) {
        Ok(result_pair) => {
            let final_caster: TargetProxy = result_pair[0].clone().cast::<TargetProxy>();
            let final_target: TargetProxy = result_pair[1].clone().cast::<TargetProxy>();
            let final_ctx: CombatContext = result_pair[2].clone().cast::<CombatContext>();

            println!("\n📜 LOGS DA BATALHA:");
            for log in &final_ctx.log {
                println!("  {}", log);
            }

            println!("\n📊 ESTADO FINAL:");
            println!("  * Tryndamere (Caster): Início 5 PV -> Fim {}/{} PV (Sobreviveu à beira da morte!)", final_caster.current_hp, final_caster.max_hp);
            println!("  * Chefe Inimigo (Target): Início 120 PV -> Fim {}/{} PV", final_target.current_hp, final_target.max_hp);
        }
        Err(_) => {
            // Se a função retornou apenas 'target' (padrão)
            let fallback_script = format!("{}\ntarget = cast_spell(caster, target, ctx);\n[caster, target, ctx]", rhai_code);
            let res = engine.eval_with_scope::<rhai::Array>(&mut scope, &fallback_script)?;
            let final_caster: TargetProxy = res[0].clone().cast::<TargetProxy>();
            let final_target: TargetProxy = res[1].clone().cast::<TargetProxy>();
            let final_ctx: CombatContext = res[2].clone().cast::<CombatContext>();

            println!("\n📜 LOGS DA BATALHA:");
            for log in &final_ctx.log {
                println!("  {}", log);
            }

            println!("\n📊 ESTADO FINAL:");
            println!("  * Tryndamere (Caster): Início 5 PV -> Fim {}/{} PV", final_caster.current_hp, final_caster.max_hp);
            println!("  * Chefe Inimigo (Target): Início 120 PV -> Fim {}/{} PV", final_target.current_hp, final_target.max_hp);
        }
    }

    Ok(())
}
