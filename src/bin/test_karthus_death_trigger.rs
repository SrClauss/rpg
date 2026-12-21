use dotenvy::dotenv;
use rpg_engine::llm::NarrativeOrchestrator;
use rpg_engine::rules::rhai_spell_runtime::{create_spell_rhai_engine, CombatContext, TargetProxy};
use std::env;
use std::error::Error;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenv().ok();

    println!("================================================================================");
    println!(" TESTANDO A PASSIVA 'DEATH DEFIED' DO KARTHUS NO RHAI (DISPARO AO CAIR A 0 HP)");
    println!("================================================================================\n");

    let gemini_key = env::var("GEMINI_API_KEY").expect("GEMINI_API_KEY não encontrada no .env");
    let deepseek_key = env::var("DEEPSEEK_API_KEY").expect("DEEPSEEK_API_KEY não encontrada no .env");

    let orchestrator = NarrativeOrchestrator::new(gemini_key, deepseek_key);

    // PROMPT ESPECIFICANDO O GATILHO DE 0 HP:
    let prompt = r#"
Habilidade / Reação Passiva de Monstro: "Desafio à Morte (Death Defied) + Réquiem Automático" de Karthus.
Gatilho de Vida:
- Verifique se a vida de Karthus (caster.current_hp) chegou a 0 ou menos.
- Se caster.current_hp <= 0:
  * Emita um log épico com ctx.log_msg: anunciando que Karthus foi derrotado fisicamente, mas sua forma espectral se ergue desafiando a morte para liberar o Réquiem final!
  * Role 10d10 de dano Necrótico com ctx.roll("10d10").
  * Aplique o dano no alvo principal com target.take_damage("Necrotico", dano).
  * Todos os alvos secundários (iterando de 0 até ctx.secondary_count() - 1) são atingidos pelo Réquiem espectral:
    - Aplique o dano necrótico em cada um com ctx.damage_secondary(i, "Necrotico", dano).
    - Registre com ctx.log_msg que o alvo foi consumido pelo cântico final de Karthus.
- Se caster.current_hp > 0:
  * Karthus ainda está vivo, então apenas conjura Devastar (Lay Waste) no alvo principal causando 3d8 de dano necrótico.
- Retorne target no final.
"#;

    println!("Pedindo para a Dobradinha gerar a função Rhai com o gatilho de 0 HP...");
    let rhai_code = orchestrator.compile_spell_to_rhai(prompt).await?;

    println!("\n================================================================================");
    println!("📜 CÓDIGO RHAI GERADO PELA IA COM O GATILHO DE MORTE:");
    println!("================================================================================\n");
    println!("{}", rhai_code);

    let engine = create_spell_rhai_engine();

    // -------------------------------------------------------------
    // CENÁRIO 1: Karthus ainda com vida (50 HP)
    // -------------------------------------------------------------
    println!("\n--- [CENÁRIO 1] KARTHUS AINDA ESTÁ VIVO (50 HP) ---");
    let caster_vivo = TargetProxy::new("Karthus, a Voz da Morte", 185, 17);
    let target = TargetProxy::new("Paladino Atacante", 100, 18);
    let mut ctx1 = CombatContext::new();
    ctx1.add_secondary_target(TargetProxy::new("Ladino Aliado", 40, 14));

    let mut scope1 = rhai::Scope::new();
    scope1.push("caster", caster_vivo);
    scope1.push("target", target.clone());
    scope1.push("ctx", ctx1.clone());

    let full_script1 = format!("{}\ntarget = cast_spell(caster, target, ctx);\n[target, ctx]", rhai_code);
    let _ = engine.eval_with_scope::<rhai::Array>(&mut scope1, &full_script1)?;

    // -------------------------------------------------------------
    // CENÁRIO 2: O Paladino acerta um golpe fatal e Karthus cai para 0 HP!
    // -------------------------------------------------------------
    println!("\n--- [CENÁRIO 2] KARTHUS SOFRE DANO FATAL E ATINGE 0 HP! ---");
    let mut caster_morto = TargetProxy::new("Karthus, a Voz da Morte", 185, 17);
    caster_morto.current_hp = 0; // MORREU! 0 PV!

    let target2 = TargetProxy::new("Paladino Atacante", 100, 18);
    let mut ctx2 = CombatContext::new();
    ctx2.add_secondary_target(TargetProxy::new("Ladino Aliado", 40, 14));
    ctx2.add_secondary_target(TargetProxy::new("Clérigo Aliado", 45, 16));

    let mut scope2 = rhai::Scope::new();
    scope2.push("caster", caster_morto);
    scope2.push("target", target2.clone());
    scope2.push("ctx", ctx2.clone());

    let full_script2 = format!("{}\ntarget = cast_spell(caster, target, ctx);\n[target, ctx]", rhai_code);
    let res2: rhai::Array = engine.eval_with_scope::<rhai::Array>(&mut scope2, &full_script2)?;

    let final_target: TargetProxy = res2[0].clone().cast::<TargetProxy>();
    let final_ctx: CombatContext = res2[1].clone().cast::<CombatContext>();

    println!("\n📊 ESTADO FINAL DO COMBATE APÓS O DISPARO DA PASSIVA:");
    println!("  * Alvo Principal ({}): {}/{} PV", final_target.name, final_target.current_hp, final_target.max_hp);
    for st in &final_ctx.secondary_targets {
        println!("  * Alvo Secundário ({}): {}/{} PV", st.name, st.current_hp, st.max_hp);
    }

    Ok(())
}
