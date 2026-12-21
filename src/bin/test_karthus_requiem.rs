use dotenvy::dotenv;
use rpg_engine::llm::NarrativeOrchestrator;
use rpg_engine::rules::homebrew_category::HomebrewCategory;
use rpg_engine::rules::rhai_spell_runtime::{create_spell_rhai_engine, CombatContext, TargetProxy};
use std::env;
use std::error::Error;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenv().ok();

    println!("================================================================================");
    println!(" DOBRADINHA DE IA CRIANDO O SCRIPT RHAI DO RÉQUIEM (R) DO KARTHUS");
    println!("================================================================================\n");

    let gemini_key = env::var("GEMINI_API_KEY").expect("GEMINI_API_KEY não encontrada no .env");
    let deepseek_key = env::var("DEEPSEEK_API_KEY").expect("DEEPSEEK_API_KEY não encontrada no .env");

    let orchestrator = NarrativeOrchestrator::new(gemini_key, deepseek_key);

    let spell_prompt = r#"
Magia Suprema: "Réquiem da Morte" (Karthus, League of Legends).
- O conjurador canaliza um cântico fúnebre sombrio em ctx.log_msg.
- Alvo Principal: Sofre 10d10 de dano Necrótico com Salvaguarda de Constituição CD 20. Se passar, sofre metade; se falhar, sofre dano cheio usando target.take_damage("Necrotico", dano).
- Todos os Inimigos Secundários no campo (iterando de 0 até ctx.secondary_count() - 1):
  * Cada um faz Salvaguarda de Constituição CD 20 com ctx.roll_save(nome, 0, 20).
  * Role 10d10 de dano Necrótico.
  * Se passar, sofre metade via ctx.damage_secondary(i, "Necrotico", dano / 2).
  * Se falhar, sofre dano cheio via ctx.damage_secondary(i, "Necrotico", dano).
  * Registre em ctx.log_msg a reação de cada alma atingida pelo feixe celestial da morte.
- Retorne target no final.
"#;

    println!("Enviando a solicitação de Réquiem para a Dobradinha...");
    let rhai_code = orchestrator.compile_spell_to_rhai(spell_prompt).await?;

    println!("\n================================================================================");
    println!("📜 SCRIPT RHAI GERADO PELA IA PARA O RÉQUIEM:");
    println!("================================================================================\n");
    println!("{}", rhai_code);

    println!("\n================================================================================");
    println!("⚡ EXECUTANDO O RÉQUIEM NA SANDBOX RUST CONTRA UMA PARTY INTEIRA...");
    println!("================================================================================");

    let engine = create_spell_rhai_engine();
    let caster = TargetProxy::new("Karthus, a Voz da Morte", 185, 17);
    let target = TargetProxy::new("Guerreiro da Linha de Frente", 110, 18);
    let mut ctx = CombatContext::new();
    ctx.add_secondary_target(TargetProxy::new("Maga Élfica", 55, 13));
    ctx.add_secondary_target(TargetProxy::new("Ladino Sorrateiro", 60, 15));
    ctx.add_secondary_target(TargetProxy::new("Bardo Suporte", 65, 14));

    let mut scope = rhai::Scope::new();
    scope.push("caster", caster.clone());
    scope.push("target", target.clone());
    scope.push("ctx", ctx.clone());

    let full_script = format!("{}\ntarget = cast_spell(caster, target, ctx);\n[target, ctx]", rhai_code);

    let result_pair: rhai::Array = engine.eval_with_scope::<rhai::Array>(&mut scope, &full_script)?;
    let final_target: TargetProxy = result_pair[0].clone().cast::<TargetProxy>();
    let final_ctx: CombatContext = result_pair[1].clone().cast::<CombatContext>();

    println!("\n📜 LOGS DA CANALIZAÇÃO:");
    for log in &final_ctx.log {
        println!("  {}", log);
    }

    println!("\n📊 ESTADO FINAL DA PARTY APÓS O RÉQUIEM GLOBAL:");
    println!("  * Alvo Principal: {} -> {}/{} PV", final_target.name, final_target.current_hp, final_target.max_hp);
    for st in &final_ctx.secondary_targets {
        println!("  * Alvo Secundário: {} -> {}/{} PV", st.name, st.current_hp, st.max_hp);
    }

    Ok(())
}
