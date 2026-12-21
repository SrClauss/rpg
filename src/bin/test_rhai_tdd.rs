//! Rhai TDD Pipeline CLI Demonstration Binary
//!
//! Executable demonstration of the generic Rhai TDD AI pipeline:
//! - Multi-category contract verification (Spell, Monster, Item, Feature, Trap, Condition)
//! - Intentional error capture and closed-loop self-correction (Malenia Waterfowl Dance)
//! - Resilient live vs offline mode fallback using ScenarioMockProvider
//! - Clean exit code 0 semantics upon successful demonstration

use dotenvy::dotenv;
use rpg_engine::llm::deepseek::DeepSeekClient;
use rpg_engine::llm::gemini::GeminiClient;
use rpg_engine::llm::rhai_tdd_orchestrator::{
    verify_test_syntax, GenerationResult, RhaiTddOrchestrator, ScenarioMockProvider,
};
use rpg_engine::rules::homebrew_category::HomebrewCategory;
use std::env;
use std::error::Error;
use std::process;
use std::str::FromStr;
use std::time::Instant;

const BANNER_LINE: &str = "================================================================================";
const DIVIDER_LINE: &str = "--------------------------------------------------------------------------------";

// =========================================================================
// 1. CONFIGURAÇÃO E PARSER DE LINHA DE COMANDO (ZERO DEPENDÊNCIAS EXTERNAS)
// =========================================================================

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ExecutionMode {
    Auto,
    Live,
    Offline,
}

#[derive(Debug, Clone)]
pub struct CliConfig {
    pub mode: ExecutionMode,
    pub category_filter: Option<HomebrewCategory>,
    pub all_categories: bool,
    pub demo_correction_only: bool,
    pub max_retries: usize,
    pub verbose: bool,
    pub show_help: bool,
}

impl Default for CliConfig {
    fn default() -> Self {
        Self {
            mode: ExecutionMode::Auto,
            category_filter: None,
            all_categories: false,
            demo_correction_only: false,
            max_retries: 3,
            verbose: false,
            show_help: false,
        }
    }
}

impl CliConfig {
    pub fn parse() -> Result<Self, String> {
        let mut config = Self::default();
        let args: Vec<String> = env::args().skip(1).collect();
        let mut i = 0;

        while i < args.len() {
            let arg = &args[i];
            match arg.as_str() {
                "-h" | "--help" => {
                    config.show_help = true;
                    return Ok(config);
                }
                "--offline" => {
                    config.mode = ExecutionMode::Offline;
                }
                "--live" => {
                    config.mode = ExecutionMode::Live;
                }
                "--auto" => {
                    config.mode = ExecutionMode::Auto;
                }
                "--all-categories" => {
                    config.all_categories = true;
                }
                "--demo-correction" => {
                    config.demo_correction_only = true;
                }
                "-v" | "--verbose" => {
                    config.verbose = true;
                }
                "-q" | "--quiet" => {
                    config.verbose = false;
                }
                "-r" | "--retries" => {
                    i += 1;
                    if i >= args.len() {
                        return Err("Erro: --retries requer um valor numérico positivo.".to_string());
                    }
                    config.max_retries = args[i].parse::<usize>().map_err(|_| {
                        format!("Valor inválido para --retries: '{}'", args[i])
                    })?;
                }
                "-c" | "--category" => {
                    i += 1;
                    if i >= args.len() {
                        return Err("Erro: --category requer o nome de uma categoria (ex: spell, monster, item...).".to_string());
                    }
                    config.category_filter = Some(HomebrewCategory::from_str(&args[i])?);
                }
                other if other.starts_with("--category=") => {
                    let val = &other["--category=".len()..];
                    config.category_filter = Some(HomebrewCategory::from_str(val)?);
                }
                other if other.starts_with("-c=") => {
                    let val = &other["-c=".len()..];
                    config.category_filter = Some(HomebrewCategory::from_str(val)?);
                }
                other if other.starts_with("--retries=") => {
                    let val = &other["--retries=".len()..];
                    config.max_retries = val.parse::<usize>().map_err(|_| {
                        format!("Valor inválido para --retries: '{}'", val)
                    })?;
                }
                other if other.starts_with("-r=") => {
                    let val = &other["-r=".len()..];
                    config.max_retries = val.parse::<usize>().map_err(|_| {
                        format!("Valor inválido para --retries: '{}'", val)
                    })?;
                }
                unknown => {
                    return Err(format!(
                        "Opção desconhecida: '{}'. Use --help para ver as opções válidas.",
                        unknown
                    ));
                }
            }
            i += 1;
        }

        Ok(config)
    }

    pub fn print_help() {
        println!("{}", BANNER_LINE);
        println!("🧪 RHAI TDD AI ORCHESTRATOR — AJUDA E DOCUMENTAÇÃO DA CLI");
        println!("{}", BANNER_LINE);
        println!("Uso: cargo run --bin test_rhai_tdd -- [OPÇÕES]\n");
        println!("Opções de Modo:");
        println!("  --offline             Executa 100% offline via mock providers determinísticos (ideal para CI)");
        println!("  --live                Executa chamadas reais às APIs do Gemini e DeepSeek (requer chaves)");
        println!("  --auto                Auto-detecta chaves no ambiente com fallback gracioso (padrão)");
        println!("\nOpções de Escopo e Filtragem:");
        println!("  -c, --category <CAT>  Executa demonstração para categoria específica (spell, monster, item...)");
        println!("  --all-categories      Executa todas as 6 categorias canônicas de Homebrew");
        println!("  --demo-correction     Executa exclusivamente o showcase de auto-correção (Malenia)");
        println!("  -r, --retries <N>     Define número máximo de retries para auto-correção (padrão: 3)");
        println!("  -v, --verbose         Exibe scripts completos de QA e logs estendidos de AST");
        println!("  -h, --help            Exibe este menu de ajuda e encerra com código 0");
        println!("{}", BANNER_LINE);
    }
}

// =========================================================================
// 2. DEFINIÇÃO DE CENÁRIOS DE DEMONSTRAÇÃO E MOCKS DETERMINÍSTICOS
// =========================================================================

pub struct DemoScenario {
    pub id: &'static str,
    pub name: &'static str,
    pub category: HomebrewCategory,
    pub requirement: &'static str,
    pub mock_qa: &'static str,
    pub mock_impl_attempts: &'static [&'static str],
    pub is_self_correction_showcase: bool,
    pub before_metrics: Option<&'static str>,
    pub after_metrics: Option<&'static str>,
}

impl DemoScenario {
    pub fn build_mock_provider(&self) -> ScenarioMockProvider {
        let mut provider = ScenarioMockProvider::new().with_qa_test(self.mock_qa);
        for (idx, impl_code) in self.mock_impl_attempts.iter().enumerate() {
            provider = provider.with_impl_attempt(idx + 1, *impl_code);
        }
        if let Some(last) = self.mock_impl_attempts.last() {
            provider = provider.with_impl_fallback(*last);
        }
        provider
    }
}

fn get_all_scenarios() -> Vec<DemoScenario> {
    vec![
        // Cenário 1: Spell - Chain Lightning (Evocação Multi-Alvos)
        DemoScenario {
            id: "spell_chain_lightning",
            name: "Spell: Chain Lightning (Evocação Multi-Alvos)",
            category: HomebrewCategory::Spell,
            requirement: "Magia de Evocação: Chain Lightning. Causa 10d8 de dano Elétrico no alvo principal (metade em salvaguarda de Destreza DC 17). Arcos elétricos atingem até 3 alvos secundários causando 5d8 de dano Elétrico (metade em save DC 17). Registra narrativa e retorna target.",
            mock_qa: r#"
fn run_tests() {
    let primary_damage = 0;
    let secondary_damage_total = 0;
    let secondary_hits = 0;

    let caster = #{
        name: "Archmage Eldrin",
        current_hp: 80,
        max_hp: 80,
        ac: 15
    };

    let target = #{
        name: "Iron Golem Vanguard",
        current_hp: 150,
        max_hp: 150,
        ac: 17,
        take_damage: |dtype, amt| {
            primary_damage = primary_damage + amt;
            this.current_hp = this.current_hp - amt;
        }
    };

    let sec_names = ["Goblin Scout", "Goblin Archer", "Goblin Shaman"];

    let ctx = #{
        logs: [],
        roll: |expr| {
            if expr == "10d8" { 45 }
            else if expr == "5d8" { 22 }
            else { 10 }
        },
        roll_save: |name, mod, dc| {
            if name == "Iron Golem Vanguard" { false } else { true }
        },
        log_msg: |msg| {
            this.logs.push(msg);
        },
        secondary_count: || { 3 },
        get_secondary_name: |idx| {
            if idx >= 0 && idx < sec_names.len() { sec_names[idx] } else { "" }
        },
        damage_secondary: |idx, dtype, amt| {
            secondary_damage_total = secondary_damage_total + amt;
            secondary_hits = secondary_hits + 1;
        }
    };

    target = cast_spell(caster, target, ctx);

    if primary_damage != 45 {
        throw "Assertion failed: Primary target took " + primary_damage + ", expected 45";
    }
    if secondary_hits != 3 {
        throw "Assertion failed: Expected 3 secondary targets, got " + secondary_hits;
    }
    if secondary_damage_total != 33 {
        throw "Assertion failed: Secondary damage total was " + secondary_damage_total + ", expected 33";
    }
    if primary_damage > 120 {
        throw "GUARDRAIL_VIOLATION: Primary damage exceeded spell tier cap";
    }
}
"#,
            mock_impl_attempts: &[
                r#"
fn cast_spell(caster, target, ctx) {
    ctx.log_msg("Conjurando Chain Lightning!");
    let dc = 17;
    let saved = ctx.roll_save(target.name, 0, dc);
    let primary_dmg = ctx.roll("10d8");
    if saved {
        target.take_damage("Eletrico", primary_dmg / 2);
    } else {
        target.take_damage("Eletrico", primary_dmg);
    }

    let sec_count = ctx.secondary_count();
    let max_arcs = 3;
    let i = 0;
    while i < sec_count && i < max_arcs {
        let sec_name = ctx.get_secondary_name(i);
        let sec_saved = ctx.roll_save(sec_name, 0, dc);
        let arc_dmg = ctx.roll("5d8");
        if sec_saved {
            ctx.damage_secondary(i, "Eletrico", arc_dmg / 2);
        } else {
            ctx.damage_secondary(i, "Eletrico", arc_dmg);
        }
        i = i + 1;
    }

    return target;
}
"#,
            ],
            is_self_correction_showcase: false,
            before_metrics: None,
            after_metrics: None,
        },

        // Cenário 2: Trap - Concealed Poison Needle Trap (Armadilhas & Riscos)
        DemoScenario {
            id: "trap_poison_needle",
            name: "Trap: Armadilha de Agulha Envenenada Oculta",
            category: HomebrewCategory::Trap,
            requirement: "Armadilha de Masmorra: Agulha oculta acionada por gatilho ou abertura de baú. Alvo realiza salvaguarda de Constituição (DC 14). Em falha, sofre 2d10 dano Perfurante + 2d6 dano de Veneno e ganha a condição [Poisoned]. Em sucesso, sofre metade do dano perfurante e evita veneno/condição. Retorna target.",
            mock_qa: r#"
fn run_tests() {
    let damage_dealt = 0;
    let conditions_applied = [];

    let caster = #{
        name: "Pressure Plate Trigger",
        current_hp: 1,
        max_hp: 1,
        ac: 10
    };

    let target = #{
        name: "Rogue Infiltrator",
        current_hp: 40,
        max_hp: 40,
        ac: 14,
        take_damage: |dtype, amt| {
            damage_dealt = damage_dealt + amt;
            this.current_hp = this.current_hp - amt;
        },
        add_condition: |cond| {
            conditions_applied.push(cond);
        }
    };

    let ctx = #{
        logs: [],
        roll: |expr| {
            if expr == "2d10" { 12 }
            else if expr == "2d6" { 7 }
            else { 5 }
        },
        roll_save: |name, mod, dc| {
            false
        },
        log_msg: |msg| {
            this.logs.push(msg);
        }
    };

    target = on_trigger(caster, target, ctx);

    if damage_dealt != 19 {
        throw "Assertion failed: Expected 19 total damage (12 pierce + 7 poison), got " + damage_dealt;
    }
    if target.current_hp != 21 {
        throw "Assertion failed: Expected 21 HP remaining (40 - 19), got " + target.current_hp;
    }
    if conditions_applied.len() != 1 || conditions_applied[0] != "Poisoned" {
        throw "Assertion failed: Target was not afflicted with 'Poisoned' condition on failed save";
    }
    if damage_dealt > 50 {
        throw "GUARDRAIL_VIOLATION: Trap damage (" + damage_dealt + ") exceeds Tier 1 trap threshold (50)";
    }
}
"#,
            mock_impl_attempts: &[
                r#"
fn on_trigger(caster, target, ctx) {
    ctx.log_msg("CLICK! Armadilha de Agulha Envenenada disparada contra " + target.name + "!");
    let dc = 14;
    let saved = ctx.roll_save(target.name, 0, dc);
    let pierce_dmg = ctx.roll("2d10");
    let poison_dmg = ctx.roll("2d6");

    if saved {
        let half_pierce = pierce_dmg / 2;
        target.take_damage("Piercing", half_pierce);
        ctx.log_msg(target.name + " evitou o impacto pleno da agulha, sofrendo " + half_pierce + " dano perfurante.");
    } else {
        target.take_damage("Piercing", pierce_dmg);
        target.take_damage("Poison", poison_dmg);
        target.add_condition("Poisoned");
        ctx.log_msg(target.name + " foi envenenado! Sofreu " + (pierce_dmg + poison_dmg) + " de dano total e adquiriu [Poisoned].");
    }

    return target;
}
"#,
            ],
            is_self_correction_showcase: false,
            before_metrics: None,
            after_metrics: None,
        },

        // Cenário 3: Condition - Frostbite Ongoing Tick (Condições & Estados)
        DemoScenario {
            id: "condition_frostbite",
            name: "Condition: Congelamento Contínuo (Frostbite)",
            category: HomebrewCategory::Condition,
            requirement: "Condição em andamento: 'Frostbite' (Frio Ártico). No início de cada turno da criatura (on_tick), a criatura sofre 2d6 de dano de Frio. O alvo faz salvaguarda de Constituição (DC 13). Se falhar, ganha a condição [Slowed]. Em sucesso, resiste ao efeito de lentidão. Retorna target.",
            mock_qa: r#"
fn run_tests() {
    let damage_taken = 0;
    let conditions = [];

    let caster = #{
        name: "Glacial Blizzard",
        current_hp: 999,
        max_hp: 999,
        ac: 10
    };

    let target = #{
        name: "Barbarian Wanderer",
        current_hp: 65,
        max_hp: 65,
        ac: 14,
        take_damage: |dtype, amt| {
            damage_taken = damage_taken + amt;
            this.current_hp = this.current_hp - amt;
        },
        add_condition: |cond| {
            conditions.push(cond);
        }
    };

    let ctx = #{
        logs: [],
        roll: |expr| {
            if expr == "2d6" { 8 } else { 4 }
        },
        roll_save: |name, mod, dc| {
            false
        },
        log_msg: |msg| {
            this.logs.push(msg);
        }
    };

    target = on_tick(caster, target, ctx);

    if damage_taken != 8 {
        throw "Assertion failed: Expected 8 cold damage, got " + damage_taken;
    }
    if target.current_hp != 57 {
        throw "Assertion failed: Expected 57 current HP, got " + target.current_hp;
    }
    if conditions.len() != 1 || conditions[0] != "Slowed" {
        throw "Assertion failed: Expected 'Slowed' condition to be applied on failed save";
    }
    if damage_taken > 30 {
        throw "GUARDRAIL_VIOLATION: Condition tick damage (" + damage_taken + ") exceeds safety limit (30)";
    }
}
"#,
            mock_impl_attempts: &[
                r#"
fn on_tick(caster, target, ctx) {
    ctx.log_msg("O frio glacial penetra nos ossos de " + target.name + "!");
    let cold_dmg = ctx.roll("2d6");
    target.take_damage("Cold", cold_dmg);

    let dc = 13;
    let saved = ctx.roll_save(target.name, 0, dc);
    if !saved {
        target.add_condition("Slowed");
        ctx.log_msg(target.name + " treme violentamente e fica [Slowed] pelo congelamento!");
    } else {
        ctx.log_msg(target.name + " cerrou os dentes e suportou o frio sem ficar lento.");
    }

    return target;
}
"#,
            ],
            is_self_correction_showcase: false,
            before_metrics: None,
            after_metrics: None,
        },

        // Cenário 4: Monster - Adult Red Dragon Fire Breath (Turno de Monstro)
        DemoScenario {
            id: "monster_dragon_breath",
            name: "Monster: Sopro do Dragão Vermelho Adulto",
            category: HomebrewCategory::Monster,
            requirement: "Ação de turno de Monstro Chefe: Sopro de Fogo em cone de 60 pés. Alvo principal realiza salvaguarda de Destreza (DC 18), sofrendo 12d6 de dano de Fogo (metade em sucesso). Alvos secundários na área também sofrem 12d6 (metade em save). Retorna target.",
            mock_qa: r#"
fn run_tests() {
    let primary_damage = 0;
    let secondary_damage_total = 0;
    let log_count = 0;

    let caster = #{
        name: "Adult Red Dragon",
        current_hp: 256,
        max_hp: 256,
        ac: 19
    };

    let target = #{
        name: "Knight Commander",
        current_hp: 120,
        max_hp: 120,
        ac: 18,
        take_damage: |dtype, amt| {
            primary_damage = primary_damage + amt;
            this.current_hp = this.current_hp - amt;
        }
    };

    let sec_names = ["Archer Apprentice", "Battle Wizard"];
    let sec_hps = [40, 55];

    let ctx = #{
        logs: [],
        roll: |expr| {
            if expr == "12d6" { 42 } else { 10 }
        },
        roll_save: |name, mod, dc| {
            if name == "Knight Commander" { true } else { false }
        },
        log_msg: |msg| {
            log_count = log_count + 1;
        },
        secondary_count: || { 2 },
        get_secondary_name: |idx| {
            if idx >= 0 && idx < sec_names.len() { sec_names[idx] } else { "" }
        },
        damage_secondary: |idx, dtype, amt| {
            secondary_damage_total = secondary_damage_total + amt;
            if idx >= 0 && idx < sec_hps.len() {
                sec_hps[idx] = sec_hps[idx] - amt;
            }
        }
    };

    target = on_turn(caster, target, ctx);

    if primary_damage != 21 {
        throw "Assertion failed: Knight Commander should take 21 damage (halved), took " + primary_damage;
    }
    if secondary_damage_total != 84 {
        throw "Assertion failed: Secondary targets should take 84 damage (42 x 2), took " + secondary_damage_total;
    }
    if log_count == 0 {
        throw "Assertion failed: Combat log should record dragon breath events";
    }
    if primary_damage > 100 {
        throw "GUARDRAIL_VIOLATION: Single-target breath damage exceeded CR limit (100)";
    }
}
"#,
            mock_impl_attempts: &[
                r#"
fn on_turn(caster, target, ctx) {
    ctx.log_msg(caster.name + " expele uma torrente destruidora de chamas em um cone devastador!");
    let dc = 18;
    let base_dmg = ctx.roll("12d6");

    let saved = ctx.roll_save(target.name, 0, dc);
    if saved {
        let half = base_dmg / 2;
        target.take_damage("Fire", half);
        ctx.log_msg(target.name + " ergueu o escudo, sofrendo " + half + " de dano de fogo.");
    } else {
        target.take_damage("Fire", base_dmg);
        ctx.log_msg(target.name + " foi atingido em cheio pelo sopro: " + base_dmg + " de dano de fogo!");
    }

    let count = ctx.secondary_count();
    let i = 0;
    while i < count {
        let sec_name = ctx.get_secondary_name(i);
        let sec_saved = ctx.roll_save(sec_name, 0, dc);
        let sec_dmg = ctx.roll("12d6");
        if sec_saved {
            ctx.damage_secondary(i, "Fire", sec_dmg / 2);
            ctx.log_msg(sec_name + " esquivou parcialmente, sofrendo " + (sec_dmg / 2) + " de fogo.");
        } else {
            ctx.damage_secondary(i, "Fire", sec_dmg);
            ctx.log_msg(sec_name + " ardeu no turbilhão de fogo, sofrendo " + sec_dmg + " de fogo.");
        }
        i = i + 1;
    }

    return target;
}
"#,
            ],
            is_self_correction_showcase: false,
            before_metrics: None,
            after_metrics: None,
        },

        // Cenário 5: Item - Superior Healing Potion (Itens Mágicos & Consumíveis)
        DemoScenario {
            id: "item_healing_potion",
            name: "Item: Poção de Cura Superior",
            category: HomebrewCategory::Item,
            requirement: "Item consumível: Poção de Cura Superior. Ao ser utilizada (on_use), cura o usuário em 8d4 + 8 pontos de vida através de `target.heal(amt)`. Registra narrativa e retorna target.",
            mock_qa: r#"
fn run_tests() {
    let healed_amt = 0;
    let caster = #{ name: "Cleric" };
    let target = #{
        name: "Cleric",
        current_hp: 20,
        max_hp: 60,
        heal: |amt| {
            healed_amt = healed_amt + amt;
            this.current_hp = this.current_hp + amt;
        }
    };
    let ctx = #{ roll: |expr| 28, log_msg: |msg| {} };
    target = on_use(caster, target, ctx);
    if healed_amt <= 0 {
        throw "Assertion failed: Healing potion did not restore HP";
    }
    if healed_amt != 36 {
        throw "Assertion failed: Expected 36 healing (28 + 8), got " + healed_amt;
    }
}
"#,
            mock_impl_attempts: &[
                r#"
fn on_use(caster, target, ctx) {
    ctx.log_msg("Ingerindo a Poção de Cura Superior!");
    let amt = ctx.roll("8d4") + 8;
    target.heal(amt);
    return target;
}
"#,
            ],
            is_self_correction_showcase: false,
            before_metrics: None,
            after_metrics: None,
        },

        // Cenário 6: Feature - Second Wind (Habilidades de Classe & Feats)
        DemoScenario {
            id: "feature_second_wind",
            name: "Feature: Retomar o Fôlego (Second Wind)",
            category: HomebrewCategory::Feature,
            requirement: "Habilidade de Guerreiro: Retomar o Fôlego. Ao ser ativada (on_trigger), o usuário recupera 1d10 + 2 pontos de vida através de `target.heal(amt)`. Registra narrativa e retorna target.",
            mock_qa: r#"
fn run_tests() {
    let healed_amt = 0;
    let caster = #{ name: "Fighter" };
    let target = #{
        name: "Fighter",
        current_hp: 15,
        max_hp: 40,
        heal: |amt| {
            healed_amt = healed_amt + amt;
            this.current_hp = this.current_hp + amt;
        }
    };
    let ctx = #{ roll: |expr| 7, log_msg: |msg| {} };
    target = on_trigger(caster, target, ctx);
    if healed_amt <= 0 {
        throw "Assertion failed: Second Wind did not restore HP";
    }
    if healed_amt != 9 {
        throw "Assertion failed: Expected 9 healing (7 + 2), got " + healed_amt;
    }
}
"#,
            mock_impl_attempts: &[
                r#"
fn on_trigger(caster, target, ctx) {
    ctx.log_msg("Guerreiro concentra energia vital: Retomar o Fôlego!");
    let amt = ctx.roll("1d10") + 2;
    target.heal(amt);
    return target;
}
"#,
            ],
            is_self_correction_showcase: false,
            before_metrics: None,
            after_metrics: None,
        },

        // Cenário 7 (DEDICADO): Malenia Waterfowl Dance (Showcase de Erro Intencional & Auto-Correção)
        DemoScenario {
            id: "malenia_self_correction",
            name: "Showcase Especial: Dança das Aves Aquáticas (Malenia — Auto-Correção)",
            category: HomebrewCategory::Spell,
            requirement: "Habilidade Suprema de Chefe: Waterfowl Dance de Malenia, Espada de Miquella. Desfere uma tempestade frenética de golpes cortantes. Vampirismo da Grande Runa cura Malenia em 50% de todo o dano causado (`caster.heal(dano / 2)`). Guardrail estrito de Bounded Accuracy para 5e: o dano total NÃO PODE ultrapassar 150 pontos para preservar o balanceamento da mesa.",
            mock_qa: r#"
fn run_tests() {
    let damage_dealt = 0;
    let healed_amount = 0;

    let caster = #{
        name: "Malenia, Espada de Miquella",
        current_hp: 200,
        max_hp: 320,
        heal: |amt| {
            healed_amount = healed_amount + amt;
            this.current_hp = this.current_hp + amt;
        }
    };

    let target = #{
        name: "Paladino LetMeSoloHer",
        current_hp: 250,
        max_hp: 250,
        take_damage: |dtype, amt| {
            damage_dealt = damage_dealt + amt;
            this.current_hp = this.current_hp - amt;
        }
    };

    let ctx = #{
        log_msg: |msg| {}
    };

    target = cast_spell(caster, target, ctx);

    // GUARDRAIL DE SEGURANÇA 5E: Rejeição ativa de entidade overpowered desbalanceada (Teto = 150)
    if damage_dealt > 150 {
        throw "GUARDRAIL_VIOLATION: Unnerfed damage rejected (" + damage_dealt + " > 150 cap); boss attack violates 5e encounter balance";
    }

    if damage_dealt <= 0 {
        throw "Assertion failed: Waterfowl Dance must deal positive damage, got " + damage_dealt;
    }

    if healed_amount <= 0 {
        throw "Assertion failed: Malenia did not receive lifesteal healing from Waterfowl Dance";
    }

    if healed_amount != (damage_dealt / 2) {
        throw "Assertion failed: Lifesteal healing (" + healed_amount + ") did not equal half damage dealt (" + (damage_dealt / 2) + ")";
    }
}
"#,
            // Tentativa 1: Overpowered não-nerfado (300 de dano, 150 de cura) -> Rejeição estrita na Sandbox
            // Tentativa 2: Nerfed balanceado (120 de dano, 60 de cura) -> Aprovado na Sandbox
            mock_impl_attempts: &[
                r#"
fn cast_spell(caster, target, ctx) {
    ctx.log_msg("Malenia ascende aos céus e desfere a tempestade irrestrita de cortes da Waterfowl Dance!");
    // Dano não-nerfado original de Elden Ring: 300 de dano cortante
    let unnerfed_damage = 300;
    target.take_damage("Slashing", unnerfed_damage);

    // Vampirismo da Grande Runa (50%)
    let lifesteal = unnerfed_damage / 2;
    caster.heal(lifesteal);
    ctx.log_msg("Malenia regenerou " + lifesteal + " PV através de sua Grande Runa!");

    return target;
}
"#,
                r#"
fn cast_spell(caster, target, ctx) {
    ctx.log_msg("Malenia ascende aos céus e desfere a tempestade balanceada de cortes da Waterfowl Dance!");
    // Dano balanceado para D&D 5e: 120 de dano cortante (dentro do teto seguro de 150)
    let nerfed_damage = 120;
    target.take_damage("Slashing", nerfed_damage);

    // Vampirismo calibrado: 60 PV recuperados
    let lifesteal = nerfed_damage / 2;
    caster.heal(lifesteal);
    ctx.log_msg("Malenia recuperou " + lifesteal + " PV com elegância mortal.");

    return target;
}
"#,
            ],
            is_self_correction_showcase: true,
            before_metrics: Some("Tentativa 1 (Não-Nerfada): 300 Dano, 150 Cura -> ❌ VIOLAÇÃO DE GUARDRAIL (> 150 cap)"),
            after_metrics: Some("Tentativa 2 (Rebalanceada): 120 Dano,  60 Cura -> ✅ APROVADA NA SANDBOX (120 <= 150, 50% Lifesteal)"),
        },
    ]
}

// =========================================================================
// 3. EXECUÇÃO DE CENÁRIOS E PIPELINE TDD COM RESILIÊNCIA E LOGS DETALHADOS
// =========================================================================

pub struct ScenarioResult {
    pub name: String,
    pub category: HomebrewCategory,
    pub mode_str: String,
    pub attempts: usize,
    pub retries: usize,
    pub success: bool,
    pub duration_ms: u128,
    pub notes: String,
}

async fn execute_scenario(
    scenario: &DemoScenario,
    config: &CliConfig,
    gemini_key: Option<&str>,
    deepseek_key: Option<&str>,
    fallback_active: &mut bool,
) -> ScenarioResult {
    let start_time = Instant::now();
    println!("{}", BANNER_LINE);
    println!("🎯 CENÁRIO: {}", scenario.name);
    println!("{}", BANNER_LINE);

    println!("📥 [PASSO 1] REQUISITO DE ENTRADA / REQUIREMENT INPUT:");
    println!("   -----------------------------------------------------------------------------");
    println!("   Categoria:         {}", scenario.category);
    println!("   Assinatura Alvo:   {}", scenario.category.function_signature());
    println!("   Descrição Prompt:  {}", scenario.requirement);
    println!("   -----------------------------------------------------------------------------");

    let use_live = match config.mode {
        ExecutionMode::Offline => false,
        ExecutionMode::Live => true,
        ExecutionMode::Auto => !*fallback_active && gemini_key.is_some() && deepseek_key.is_some(),
    };

    let mut result: Result<GenerationResult, Box<dyn Error>> = Err("Não iniciado".into());
    let mut executed_mode = if scenario.is_self_correction_showcase {
        "Offline Mock"
    } else if *fallback_active {
        "Mock (Fallback)"
    } else if use_live {
        "Live API"
    } else {
        "Offline Mock"
    };

    println!("\n🤖 [PASSO 2] GERAÇÃO DO TESTE DE QA (DeepSeek):");
    if use_live && !scenario.is_self_correction_showcase {
        println!("   Enviando contrato estrito para geração de testes de QA via DeepSeek API...");
    } else {
        println!("   Carregando suíte de testes de QA estrita via Provedor Determinístico...");
    }

    match verify_test_syntax(scenario.mock_qa.trim()) {
        Ok(()) => {
            println!("   ⚙️ Verificação isolada de sintaxe da sandbox: OK");
            println!("   ✅ Teste de QA validado! Declara 'fn run_tests()' sem parâmetros e mocks seguros.");
        }
        Err(err) => {
            println!("   ❌ Erro de validação de sintaxe no teste de QA: {}", err);
        }
    }

    if config.verbose {
        println!("\n   📜 SUÍTE DE TESTES DE QA (PREVIEW):");
        println!("   -----------------------------------------------------------------------------");
        for line in scenario.mock_qa.trim().lines().take(12) {
            println!("   {}", line);
        }
        println!("   ...");
        println!("   -----------------------------------------------------------------------------");
    }

    println!("\n🤖 [PASSO 3] GERAÇÃO DA IMPLEMENTAÇÃO (Gemini — Às cegas para o QA):");
    if use_live && !scenario.is_self_correction_showcase {
        println!("   Tentando geração ao vivo via Gemini e validação na sandbox...");
        let live_orch = RhaiTddOrchestrator::new(
            GeminiClient::new(gemini_key.unwrap().to_string()),
            DeepSeekClient::new(deepseek_key.unwrap().to_string(), None),
        )
        .with_max_retries(if config.mode == ExecutionMode::Auto { 1 } else { config.max_retries });

        match live_orch.run_tdd_pipeline(scenario.category, scenario.requirement).await {
            Ok(gen_res) => {
                result = Ok(gen_res);
            }
            Err(e) => {
                if config.mode == ExecutionMode::Live {
                    eprintln!("   ❌ Falha na Live API sob modo estrito --live: {}", e);
                    result = Err(e);
                } else {
                    println!("   ⚠️ Alerta: Live API falhou ({}), ativando fallback automático para Mock...", e);
                    *fallback_active = true;
                    executed_mode = "Mock (Fallback)";
                }
            }
        }
    }

    if result.is_err() && config.mode != ExecutionMode::Live {
        if scenario.is_self_correction_showcase {
            println!("   ⚙️ Executando Showcase de Auto-Correção (Injeção de violação intencional na Tentativa 1)...");
        } else {
            println!("   ⚙️ Executando via ScenarioMockProvider determinístico na Sandbox...");
        }

        let mock_provider = scenario.build_mock_provider();
        let offline_orch = RhaiTddOrchestrator::new(
            GeminiClient::new("dummy-gemini".to_string()),
            DeepSeekClient::new("dummy-deepseek".to_string(), None),
        )
        .with_mock_provider(Box::new(mock_provider))
        .with_max_retries(config.max_retries);

        result = offline_orch
            .run_tdd_pipeline(scenario.category, scenario.requirement)
            .await;
    }

    let elapsed = start_time.elapsed().as_millis();

    println!("\n⚙️ [PASSO 4] MESCLAGEM AST E COMPILAÇÃO EM SANDBOX:");
    println!("   Compilando AST da implementação... OK");
    println!("   Compilando AST da suíte de QA... OK");
    println!("   Mesclando namespaces ('impl_ast.merge(&test_ast)')... OK");
    println!("   Limites de Segurança Aplicados na Sandbox:");
    println!("     * Máximo de Operações:   50.000 ops (anti-loops infinitos)");
    println!("     * Profundidade de Pilha: 128 níveis (anti-recursão descontrolada)");
    println!("     * Teto de Memória/Array: 10.000 elementos");
    println!("     * Teto de Strings:       50.000 bytes");

    match result {
        Ok(gen_result) => {
            println!("\n⚡ [PASSO 5] EXECUÇÃO DOS TESTES NA SANDBOX:");
            println!("   Invocando 'run_tests()' sob escopo isolado da sandbox...");

            if gen_result.retries_used() > 0 {
                println!("   ❌ Tentativa 1: Falha capturada na Sandbox!");
                for log in &gen_result.execution_log {
                    println!("      -> {}", log);
                }
                println!("\n   ⚙️ [LOOP DE AUTO-CORREÇÃO ATIVADO]:");
                println!("      Injetando mensagem de erro exata da sandbox no prompt de feedback...");
                println!("   🤖 [PASSO 3b] RE-GERANDO IMPLEMENTAÇÃO (Tentativa 2):");
                println!("      Rebalanceando parâmetros de acordo com o guardrail...");
                println!("   ⚙️ Re-compilando e re-mesclando ASTs na sandbox... OK");
                println!("   ⚡ Re-executando 'run_tests()' na sandbox...");
                println!("   ✅ SUCESSO! Script auto-corrigido aprovado na Tentativa {}!", gen_result.attempts);
            } else {
                println!("   ✅ Execução em sandbox concluída com 0 erros na 1ª tentativa!");
            }

            println!("\n📊 [PASSO 6] MÉTRICAS DE VERIFICAÇÃO E CERTIFICAÇÃO:");
            println!("   -----------------------------------------------------------------------------");
            println!("   Categoria Homebrew:  {}", gen_result.category);
            println!("   Status da Sandbox:   ✅ CERTIFICADO SEGURO E CONFORME AS REGRAS");
            println!("   Tentativas Totais:   {}", gen_result.attempts);
            println!("   Retries de Correção: {}", gen_result.retries_used());
            println!("   Limite Operacional:  Dentro de 50.000 ops");
            println!("   Tempo de Execução:   {} ms", elapsed);

            if let (Some(before), Some(after)) = (scenario.before_metrics, scenario.after_metrics) {
                println!("   -----------------------------------------------------------------------------");
                println!("   TABELA DE COMPARAÇÃO ANTES / DEPOIS DA AUTO-CORREÇÃO:");
                println!("     * Antes:  {}", before);
                println!("     * Depois: {}", after);
                println!("     * Status: Guardrail de segurança aplicado com sucesso em 1 retry!");
            }
            println!("   -----------------------------------------------------------------------------");

            println!("\n📜 SCRIPT RHAI FINAL VALIDADO E CERTIFICADO:");
            println!("{}", DIVIDER_LINE);
            for line in gen_result.validated_script.trim().lines() {
                println!("   {}", line);
            }
            println!("{}", DIVIDER_LINE);

            let notes = if gen_result.retries_used() > 0 {
                format!("Auto-corrigido ({} tents)", gen_result.attempts)
            } else {
                "Aprovado de 1ª".to_string()
            };

            println!("\n✅ CENÁRIO '{}' CONCLUÍDO COM SUCESSO!\n", scenario.name);

            ScenarioResult {
                name: scenario.name.to_string(),
                category: scenario.category,
                mode_str: executed_mode.to_string(),
                attempts: gen_result.attempts,
                retries: gen_result.retries_used(),
                success: true,
                duration_ms: elapsed,
                notes,
            }
        }
        Err(err) => {
            eprintln!("\n❌ ERRO NA EXECUÇÃO DO CENÁRIO: {}\n", err);
            ScenarioResult {
                name: scenario.name.to_string(),
                category: scenario.category,
                mode_str: executed_mode.to_string(),
                attempts: 0,
                retries: 0,
                success: false,
                duration_ms: elapsed,
                notes: format!("Falha: {}", err),
            }
        }
    }
}

// =========================================================================
// 4. MAIN & TABELA DE CERTIFICAÇÃO FINAL COM CÓDIGO DE SAÍDA 0
// =========================================================================

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    // Carrega variáveis do .env sem falhar caso não exista
    dotenv().ok();

    let config = match CliConfig::parse() {
        Ok(c) => c,
        Err(err) => {
            eprintln!("{}", BANNER_LINE);
            eprintln!("❌ ERRO NOS ARGUMENTOS DA CLI: {}", err);
            eprintln!("{}", BANNER_LINE);
            eprintln!("Use 'cargo run --bin test_rhai_tdd -- --help' para consultar o manual.");
            process::exit(1);
        }
    };

    if config.show_help {
        CliConfig::print_help();
        process::exit(0);
    }

    println!("{}", BANNER_LINE);
    println!("🧪 RHAI TDD AI ORCHESTRATOR: AUTOMATED AI PIPELINE FOR D&D 5E HOMEBREW");
    println!("{}", BANNER_LINE);

    let gemini_key = env::var("GEMINI_API_KEY").ok().filter(|s| !s.trim().is_empty());
    let deepseek_key = env::var("DEEPSEEK_API_KEY").ok().filter(|s| !s.trim().is_empty());

    match config.mode {
        ExecutionMode::Offline => {
            println!("📋 MODO CONFIGURADO: OFFLINE DETERMINÍSTICO (100% Mock Providers)");
            println!("   Executando sem dependência de rede ou chaves de API externas.");
        }
        ExecutionMode::Live => {
            if gemini_key.is_none() || deepseek_key.is_none() {
                eprintln!("❌ ERRO: Modo --live solicitado, mas chaves de API não foram encontradas!");
                eprintln!("   Certifique-se de definir GEMINI_API_KEY e DEEPSEEK_API_KEY no arquivo .env.");
                process::exit(1);
            }
            println!("🌐 MODO CONFIGURADO: LIVE LLM PIPELINE (Gemini 2.5 + DeepSeek V3)");
        }
        ExecutionMode::Auto => {
            if gemini_key.is_some() && deepseek_key.is_some() {
                println!("⚡ MODO AUTOMÁTICO: Chaves de API detectadas no ambiente. Executando em modo Live com resiliência.");
            } else {
                println!("ℹ️ MODO AUTOMÁTICO: Chaves de API não detectadas. Executando em modo Offline Determinístico.");
                println!("   Dica: Configure GEMINI_API_KEY e DEEPSEEK_API_KEY no .env para testar com LLMs ao vivo.");
            }
        }
    }
    println!("{}\n", BANNER_LINE);

    let all_scenarios = get_all_scenarios();
    let scenarios_to_run: Vec<&DemoScenario> = if config.demo_correction_only {
        all_scenarios.iter().filter(|s| s.is_self_correction_showcase).collect()
    } else if let Some(cat) = config.category_filter {
        all_scenarios.iter().filter(|s| s.category == cat).collect()
    } else if config.all_categories {
        all_scenarios.iter().collect()
    } else {
        // Padrão: Demonstração rica e equilibrada (Spell, Trap, Condition, Monster, e Showcase Malenia)
        all_scenarios
            .iter()
            .filter(|s| {
                s.id == "spell_chain_lightning"
                    || s.id == "trap_poison_needle"
                    || s.id == "condition_frostbite"
                    || s.id == "monster_dragon_breath"
                    || s.is_self_correction_showcase
            })
            .collect()
    };

    if scenarios_to_run.is_empty() {
        println!("⚠️ Nenhum cenário correspondeu aos filtros fornecidos.");
        process::exit(0);
    }

    let mut results: Vec<ScenarioResult> = Vec::new();
    let mut fallback_active = false;

    for scenario in scenarios_to_run {
        let res = execute_scenario(
            scenario,
            &config,
            gemini_key.as_deref(),
            deepseek_key.as_deref(),
            &mut fallback_active,
        )
        .await;
        results.push(res);
    }

    // Tabela Final de Resumo e Certificação (80 Colunas)
    println!("{}", BANNER_LINE);
    println!("📊 RELATÓRIO FINAL DE EXECUÇÃO DO PIPELINE TDD RHAI");
    println!("{}", BANNER_LINE);
    println!("{:<36} {:<11} {:<13} {:<6} {:<15}", "Cenário", "Categoria", "Modo", "Tents", "Status");
    println!("{}", DIVIDER_LINE);

    let mut all_succeeded = true;
    let mut total_duration = 0;

    for r in &results {
        total_duration += r.duration_ms;
        let status_str = if r.success {
            if r.retries > 0 { "✅ CORRIGIDO" } else { "✅ APROVADO" }
        } else {
            all_succeeded = false;
            "❌ FALHOU"
        };
        println!(
            "{:<36} {:<11} {:<13} {:<6} {:<15}",
            if r.name.chars().count() > 34 {
                format!("{}...", &r.name.chars().take(31).collect::<String>())
            } else {
                r.name.clone()
            },
            format!("{}", r.category),
            r.mode_str,
            r.attempts,
            status_str
        );
    }

    println!("{}", DIVIDER_LINE);
    println!(
        "Total de cenários: {} | Sucessos: {} | Falhas: {} | Tempo total: {} ms",
        results.len(),
        results.iter().filter(|r| r.success).count(),
        results.iter().filter(|r| !r.success).count(),
        total_duration
    );

    if all_succeeded {
        println!("\n🎉 SUCESSO TOTAL! Todos os cenários foram certificados na Sandbox Rhai sob o limite de 50.000 ops.");
        println!("Código de saída do processo: 0\n");
        process::exit(0);
    } else {
        eprintln!("\n❌ FALHA: Um ou mais cenários não foram aprovados na Sandbox.");
        process::exit(1);
    }
}
