use rpg_engine::rules::rhai_spell_runtime::{create_spell_rhai_engine, CombatContext, TargetProxy};
use std::error::Error;

pub fn test_waterfowl_dance_script() {
    let rhai_code = r#"
fn cast_spell(caster, target, ctx) {
    ctx.log_msg("Malenia salta no ar com uma elegância macabra, desembainhando sua lâmina e preparando a frenética Dança das Aves Aquáticas (Waterfowl Dance)!");

    let total_healed = 0;

    // 1. Alvo Principal: 3 rajadas consecutivas
    for burst in 1..=3 {
        let dmg = ctx.roll("3d8");
        target.take_damage("Cortante", dmg);
        let heal_amount = dmg / 2;
        caster.heal(heal_amount);
        total_healed = total_healed + heal_amount;
        ctx.log_msg("Rajada " + burst + " atinge " + target.name + " causando " + dmg + " de dano Cortante! (Vampirismo cura Malenia em " + heal_amount + " PV)");
    }
    ctx.log_msg("Malenia absorveu e recuperou um total de " + total_healed + " PV de energia vital!");

    // 2. Alvos Secundários: Onda de choque e cortes ao redor
    let sec_count = ctx.secondary_count();
    if sec_count > 0 {
        ctx.log_msg("A tempestade de lâminas se expande em uma onda de choque mortal por todo o campo de batalha!");
        for i in 0..sec_count {
            let sec_name = ctx.get_secondary_name(i);
            let passed = ctx.roll_save(sec_name, 0, 18);
            let slashing = ctx.roll("4d6");
            let necrotic = ctx.roll("2d6");

            if passed {
                let half_slashing = slashing / 2;
                let half_necrotic = necrotic / 2;
                let total_half = half_slashing + half_necrotic;
                ctx.damage_secondary(i, "Cortante", half_slashing);
                ctx.damage_secondary(i, "Necrotico", half_necrotic);
                ctx.log_msg(sec_name + " reagiu a tempo na Salvaguarda de Destreza (CD 18) e sofreu metade do impacto (" + total_half + " de dano total).");
            } else {
                let total_full = slashing + necrotic;
                ctx.damage_secondary(i, "Cortante", slashing);
                ctx.damage_secondary(i, "Necrotico", necrotic);
                ctx.log_msg(sec_name + " falhou na Salvaguarda de Destreza (CD 18) e foi estraçalhado por " + total_full + " de dano brutal (" + slashing + " Cortante + " + necrotic + " Necrótico)!");
            }
        }
    }

    return [caster, target];
}
"#;

    let engine = create_spell_rhai_engine();
    // Malenia começa ferida (200 PV de 320 max) para testarmos a cura efetiva
    let mut caster = TargetProxy::new("Malenia, Espada de Miquella", 320, 20);
    caster.current_hp = 200;

    let target = TargetProxy::new("Paladino LetMeSoloHer", 120, 18);
    let mut ctx = CombatContext::new();
    ctx.add_secondary_target(TargetProxy::new("Ladino Desavisado", 50, 15));
    ctx.add_secondary_target(TargetProxy::new("Clérigo de Suporte", 65, 17));

    let mut scope = rhai::Scope::new();
    scope.push("caster", caster.clone());
    scope.push("target", target.clone());
    scope.push("ctx", ctx.clone());

    let full_script = format!("{}\nlet res = cast_spell(caster, target, ctx);\ncaster = res[0];\ntarget = res[1];\n[caster, target, ctx]", rhai_code);
    let result_pair: rhai::Array = engine.eval_with_scope::<rhai::Array>(&mut scope, &full_script).expect("Rhai execution failed");

    let final_caster: TargetProxy = result_pair[0].clone().cast::<TargetProxy>();
    let final_target: TargetProxy = result_pair[1].clone().cast::<TargetProxy>();
    let final_ctx: CombatContext = result_pair[2].clone().cast::<CombatContext>();

    println!("\n--- RESULTADOS FINAIS APÓS A WATERFOWL DANCE ---");
    for log in &final_ctx.log {
        println!("{}", log);
    }
    println!("\n📊 ESTADO FINAL:");
    println!("* Malenia (Caster): Início 200 PV -> Fim {}/{} PV", final_caster.current_hp, final_caster.max_hp);
    println!("* Paladino (Target): Início 120 PV -> Fim {}/{} PV", final_target.current_hp, final_target.max_hp);
    assert!(final_caster.current_hp > 200, "Malenia deve ter recuperado PV via vampirismo!");
}

fn main() {
    test_waterfowl_dance_script();
}
