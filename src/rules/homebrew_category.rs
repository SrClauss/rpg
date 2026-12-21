use rhai::Engine;
use serde::{Deserialize, Serialize};
use std::fmt;
use std::str::FromStr;
use crate::rules::rhai_spell_runtime::{CombatContext, TargetProxy};

/// Representa as 6 categorias canônicas de scripts Homebrew suportadas pelo pipeline TDD.
///
/// Cada categoria define seu próprio ponto de entrada e semântica no motor D&D 5e,
/// mas todas compartilham a mesma assinatura de 3 parâmetros `(caster, target, ctx)`
/// e a convenção unificada de testes `fn run_tests()`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize)]
pub enum HomebrewCategory {
    Spell,
    Monster,
    Item,
    Feature,
    Trap,
    Condition,
}

impl<'de> Deserialize<'de> for HomebrewCategory {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: serde::Deserializer<'de>,
    {
        let s = String::deserialize(deserializer)?;
        Self::from_str(&s).map_err(serde::de::Error::custom)
    }
}

impl HomebrewCategory {
    /// Lista estática contendo todas as 6 variantes da enum.
    pub const ALL: [HomebrewCategory; 6] = [
        HomebrewCategory::Spell,
        HomebrewCategory::Monster,
        HomebrewCategory::Item,
        HomebrewCategory::Feature,
        HomebrewCategory::Trap,
        HomebrewCategory::Condition,
    ];

    /// Infere a categoria canônica de uma homebrew a partir da sua descrição textual
    /// (ex.: auras/maldições passivas -> `Condition`, armadilhas -> `Trap`, etc.).
    pub fn infer_from_text(text: &str) -> Self {
        let s = text.to_lowercase();
        let has_any = |words: &[&str]| words.iter().any(|w| s.contains(w));

        if has_any(&[
            "maldição", "maldicao", "curse", "aura persistente", "aura passiva",
            "condição", "condicao", "condition", "doença", "doenca", "disease",
            "praga", "veneno contínuo", "efeito contínuo", "tick", "fenômeno místico",
            "fenomeno mistico",
        ]) {
            Self::Condition
        } else if has_any(&[
            "armadilha", "trap", "alçapão", "alcapao", "dardo", "lair", "perigo ambiental",
        ]) {
            Self::Trap
        } else if has_any(&[
            "item", "espada", "sword", "adaga", "poção", "pocao", "potion",
            "anel", "ring", "amuleto", "armadura", "armor", "escudo", "shield",
            "relíquia", "reliquia", "arma", "weapon", "artefato",
        ]) {
            Self::Item
        } else if has_any(&[
            "habilidade", "talento", "feat", "feature", "passiva", "passive",
            "traço", "traco", "surto", "reação", "reacao", "classe",
        ]) {
            Self::Feature
        } else if has_any(&[
            "magia", "feitiço", "feitico", "spell", "encantamento", "ritual",
            "truque", "cantrip", "conjura", "bola de fogo", "fireball",
        ]) {
            Self::Spell
        } else if has_any(&[
            "monstro", "monster", "boss", "chefe", "dragão", "dragao", "dragon",
            "demônio", "demonio", "ogro", "lich", "vampiro", "vampire", "besta",
        ]) {
            Self::Monster
        } else {
            Self::Spell
        }
    }

    /// Retorna uma fatia de referência para todas as categorias disponíveis.
    pub fn all() -> &'static [HomebrewCategory] {
        &Self::ALL
    }

    /// Retorna o nome da função ponto de entrada primário no script Rhai.
    pub fn entry_point_name(&self) -> &'static str {
        match self {
            Self::Spell => "cast_spell",
            Self::Monster => "on_turn",
            Self::Item => "on_use",
            Self::Feature => "on_trigger",
            Self::Trap => "on_trigger",
            Self::Condition => "on_tick",
        }
    }

    /// Retorna todos os nomes de ponto de entrada válidos para a categoria.
    /// Para `Item`, são aceitos tanto `"on_use"` quanto `"on_hit"`.
    pub fn valid_entry_points(&self) -> &'static [&'static str] {
        match self {
            Self::Spell => &["cast_spell"],
            Self::Monster => &["on_turn"],
            Self::Item => &["on_use", "on_hit"],
            Self::Feature => &["on_trigger"],
            Self::Trap => &["on_trigger"],
            Self::Condition => &["on_tick"],
        }
    }

    /// Verifica se uma função dada é um ponto de entrada reconhecido para a categoria.
    pub fn is_valid_entry_point(&self, name: &str) -> bool {
        self.valid_entry_points().contains(&name)
    }

    /// Retorna a assinatura completa da função Rhai com os 3 parâmetros padrão.
    pub fn function_signature(&self) -> &'static str {
        match self {
            Self::Spell => "fn cast_spell(caster, target, ctx)",
            Self::Monster => "fn on_turn(caster, target, ctx)",
            Self::Item => "fn on_use(caster, target, ctx)",
            Self::Feature => "fn on_trigger(caster, target, ctx)",
            Self::Trap => "fn on_trigger(caster, target, ctx)",
            Self::Condition => "fn on_tick(caster, target, ctx)",
        }
    }

    /// Retorna os nomes formais dos parâmetros esperados: `["caster", "target", "ctx"]`.
    pub fn parameters(&self) -> [&'static str; 3] {
        ["caster", "target", "ctx"]
    }

    /// Retorna o nome da função ponto de entrada para a suíte de testes unitários.
    pub fn test_entry_point(&self) -> &'static str {
        "run_tests"
    }

    /// Retorna a assinatura completa da função de teste unitário em Rhai.
    pub fn test_function_signature(&self) -> &'static str {
        "fn run_tests()"
    }

    /// Retorna uma descrição textual da categoria para ser inserida em prompts de IA e UIs.
    pub fn prompt_description(&self) -> &'static str {
        match self {
            Self::Spell => "Spells & magical incantations (e.g. Fireball, Healing Word, Waterfowl Dance)",
            Self::Monster => "Monster turn actions & legendary boss behaviors (e.g. dragon breath, boss attack routine)",
            Self::Item => "Magic items, weapons, and consumable activations (e.g. potion of healing, sword on-use/on-hit)",
            Self::Feature => "Class features, feats, and passive/active abilities (e.g. Action Surge, Sneak Attack trigger)",
            Self::Trap => "Dungeon traps, environmental hazards, and lair triggers (e.g. pit trap, poison dart trigger)",
            Self::Condition => "Ongoing conditions, curses, diseases, and periodic tick effects (e.g. poison damage tick)",
        }
    }

    /// Constrói o System Prompt estrito para o gerador de testes de QA (DeepSeek).
    pub fn qa_system_instruction(&self) -> String {
        format!(
            r#"You are a Senior D&D 5e Rules Architect and strict Rhai QA Test Engineer.
Your mission is to generate a comprehensive, hermetic Rhai unit test script for a Homebrew {category} ({desc}).

STRICT SCRIPT CONTRACT:
1. You MUST implement a test suite entry point named `fn run_tests()`.
2. Inside `run_tests()`, you MUST invoke `{sig}`.
3. You MUST construct strict mocks for `caster`, `target`, and `ctx` using Rhai Object Maps `#{{ ... }}` and closures.
4. Mocks must ONLY use the allowed Rust API methods without hallucinating methods:
   - `target` / `caster` methods:
     * `target.name` (String)
     * `target.current_hp` (i64)
     * `target.max_hp` (i64)
     * `target.ac` (i64)
     * `target.take_damage(damage_type, amount)`
     * `target.heal(amount)`
     * `target.add_condition(condition_name)`
   - `ctx` methods:
     * `ctx.roll(dice_expr)` -> i64
     * `ctx.roll_save(target_name, ability_mod, dc)` -> bool
     * `ctx.get_mod(target_name, ability_name)` -> i64
     * `ctx.log_msg(message)`
     * `ctx.secondary_count()` -> i64
     * `ctx.get_secondary_name(index)` -> String
     * `ctx.damage_secondary(index, damage_type, amount)`
5. ASSERTIONS & SAFETY GUARDRAILS:
   - Use `throw "Assertion failed: <reason>"` for failed assertions.
   - Guardrails: actively assert damage caps, valid HP transitions, and guard against overpowered or unnerfed entities (e.g. Malenia). If an entity exceeds allowed thresholds, throw an error.
6. RHAI LANGUAGE RESTRICTIONS:
   - PROHIBITED: Ternary operator `? :` is NOT supported in Rhai. ALWAYS use `if cond {{ a }} else {{ b }}`.
7. Output ONLY the pure Rhai code containing `fn run_tests()`. No markdown fences, no explanations."#,
            category = self,
            desc = self.prompt_description(),
            sig = self.function_signature(),
        )
    }

    /// Constrói o System Prompt estrito para o gerador de implementação (Gemini).
    pub fn generator_system_instruction(&self) -> String {
        format!(
            r#"You are an expert Rhai script developer for a D&D 5e Rust rules engine.
Your mission is to write the implementation function for a Homebrew {category} ({desc}).

STRICT SCRIPT CONTRACT:
1. You MUST define the exact entry point:
   `{sig}`
2. The function parameters are:
   - `caster`: TargetProxy representing the acting entity
   - `target`: TargetProxy representing the recipient entity
   - `ctx`: CombatContext representing the game environment and dice mechanics
3. Available API:
   - `target.take_damage(damage_type, amount)`
   - `target.heal(amount)`
   - `target.add_condition(condition_name)`
   - `ctx.roll(dice_expr)` -> i64
   - `ctx.roll_save(target_name, ability_mod, dc)` -> bool
   - `ctx.log_msg(message)`
   - `ctx.secondary_count()` -> i64
   - `ctx.get_secondary_name(index)` -> String
   - `ctx.damage_secondary(index, damage_type, amount)`
4. Rules:
   - Apply D&D 5e mechanics (saving throws halve or negate damage, damage types, etc.).
   - PROHIBITED: Rhai does NOT support ternary operator `? :`. ALWAYS use `if cond {{ a }} else {{ b }}`.
   - At the end of the function, ALWAYS return `target`: `return target;`.
5. Output ONLY the pure Rhai function code without markdown fences or outside commentary."#,
            category = self,
            desc = self.prompt_description(),
            sig = self.function_signature(),
        )
    }

    /// Retorna um código boilerplate Rhai compilável para a categoria.
    pub fn code_template(&self) -> &'static str {
        match self {
            Self::Spell => {
                "fn cast_spell(caster, target, ctx) {\n    ctx.log_msg(\"Casting spell\");\n    let dmg = ctx.roll(\"1d6\");\n    target.take_damage(\"Force\", dmg);\n    return target;\n}"
            }
            Self::Monster => {
                "fn on_turn(caster, target, ctx) {\n    ctx.log_msg(\"Monster acting\");\n    let dmg = ctx.roll(\"1d8\");\n    target.take_damage(\"Slashing\", dmg);\n    return target;\n}"
            }
            Self::Item => {
                "fn on_use(caster, target, ctx) {\n    ctx.log_msg(\"Using item\");\n    let heal_amt = ctx.roll(\"2d4+2\");\n    target.heal(heal_amt);\n    return target;\n}"
            }
            Self::Feature => {
                "fn on_trigger(caster, target, ctx) {\n    ctx.log_msg(\"Triggering feature\");\n    let bonus = ctx.roll(\"1d4\");\n    caster.heal(bonus);\n    return target;\n}"
            }
            Self::Trap => {
                "fn on_trigger(caster, target, ctx) {\n    ctx.log_msg(\"Trap triggered!\");\n    let saved = ctx.roll_save(target.name, 0, 13);\n    let dmg = ctx.roll(\"2d10\");\n    if saved {\n        target.take_damage(\"Piercing\", dmg / 2);\n    } else {\n        target.take_damage(\"Piercing\", dmg);\n    }\n    return target;\n}"
            }
            Self::Condition => {
                "fn on_tick(caster, target, ctx) {\n    ctx.log_msg(\"Condition tick\");\n    target.take_damage(\"Poison\", 3);\n    return target;\n}"
            }
        }
    }

    /// Gera uma suíte de testes `fn run_tests()` hermética e compilável para a categoria.
    pub fn mock_template(&self) -> String {
        let entry_call = match self {
            Self::Spell => "target = cast_spell(caster, target, ctx);",
            Self::Monster => "target = on_turn(caster, target, ctx);",
            Self::Item => "if is_def_fn(\"on_hit\", 3) { target = on_hit(caster, target, ctx); } else { target = on_use(caster, target, ctx); }",
            Self::Feature => "target = on_trigger(caster, target, ctx);",
            Self::Trap => "target = on_trigger(caster, target, ctx);",
            Self::Condition => "target = on_tick(caster, target, ctx);",
        };

        format!(
            r#"fn run_tests() {{
    let damage_dealt = 0;
    let healed_amount = 0;

    let caster = #{{
        name: "Mock Caster",
        current_hp: 100,
        max_hp: 100,
        ac: 15,
        heal: |amt| {{
            healed_amount = healed_amount + amt;
            this.current_hp = this.current_hp + amt;
            if this.current_hp > this.max_hp {{
                this.current_hp = this.max_hp;
            }}
        }}
    }};

    let target = #{{
        name: "Mock Target",
        current_hp: 50,
        max_hp: 50,
        ac: 12,
        conditions: [],
        take_damage: |dtype, amt| {{
            damage_dealt = damage_dealt + amt;
            this.current_hp = this.current_hp - amt;
            if this.current_hp < 0 {{
                this.current_hp = 0;
            }}
        }},
        heal: |amt| {{
            this.current_hp = this.current_hp + amt;
            if this.current_hp > this.max_hp {{
                this.current_hp = this.max_hp;
            }}
        }},
        add_condition: |cond| {{
            this.conditions.push(cond);
        }}
    }};

    let ctx = #{{
        logs: [],
        roll: |expr| {{ 6 }},
        roll_save: |name, ability_mod, dc| {{ false }},
        get_mod: |name, ability| {{ 2 }},
        log_msg: |msg| {{ this.logs.push(msg); }},
        secondary_count: || {{ 0 }},
        get_secondary_name: |idx| {{ "" }},
        damage_secondary: |idx, dtype, amt| {{}}
    }};

    {entry_call}

    if damage_dealt > 150 {{
        throw "Safety guardrail violated: Damage exceeded threshold";
    }}
}}"#,
            entry_call = entry_call
        )
    }
}

impl fmt::Display for HomebrewCategory {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Spell => write!(f, "Spell"),
            Self::Monster => write!(f, "Monster"),
            Self::Item => write!(f, "Item"),
            Self::Feature => write!(f, "Feature"),
            Self::Trap => write!(f, "Trap"),
            Self::Condition => write!(f, "Condition"),
        }
    }
}

impl FromStr for HomebrewCategory {
    type Err = String;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        let normalized = s.trim().to_lowercase();
        match normalized.as_str() {
            "spell" | "spells" => Ok(Self::Spell),
            "monster" | "monsters" | "creature" | "boss" => Ok(Self::Monster),
            "item" | "items" | "magic_item" | "weapon" | "armor" => Ok(Self::Item),
            "feature" | "features" | "feat" | "feats" | "class_feature" => Ok(Self::Feature),
            "trap" | "traps" | "hazard" | "hazards" => Ok(Self::Trap),
            "condition" | "conditions" | "curse" | "curses" | "disease" | "diseases" => Ok(Self::Condition),
            _ => Err(format!(
                "Unknown HomebrewCategory: '{}'. Expected one of: spell, monster, item, feature, trap, condition",
                s
            )),
        }
    }
}

/// Cria uma engine Rhai segura e isolada (sandbox) para o pipeline TDD.
///
/// Configurações de Segurança:
/// 1. `set_max_expr_depths(128, 128)`: Limita a profundidade de expressão para prevenir estouro
///    de pilha nativa do Rust (SIGABRT em profundidades >= 350), mantendo margem ampla para mocks
///    aninhados (que usam tipicamente profundidade 5 a 20, suportando até 41 níveis de Object Maps).
/// 2. `set_max_operations(50_000)`: Limita o número de operações a 50.000 para
///    prevenir loops infinitos, recursão desgovernada ou scripts maliciosos.
/// 3. `set_max_array_size(10_000)`: Impede ataques de evasão de memória via duplicação de arrays.
/// 4. `set_max_string_size(50_000)`: Impede ataques de evasão de memória via concatenação de strings.
/// 5. `set_max_map_size(1_000)`: Impede criação ou mesclagem descontrolada de Object Maps.
/// 6. Registro de Tipos: Registra `TargetProxy` e `CombatContext` garantindo compatibilidade
///    dupla — o motor executa tanto mocks puros em Object Maps do Rhai quanto structs reais do Rust.
pub fn create_tdd_sandbox_engine() -> Engine {
    let mut engine = Engine::new();
    engine.set_max_expr_depths(128, 128);
    engine.set_max_operations(50_000);
    engine.set_max_array_size(10_000);
    engine.set_max_string_size(50_000);
    engine.set_max_map_size(1_000);
    engine.build_type::<TargetProxy>();
    engine.build_type::<CombatContext>();
    engine
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_all_variants_count() {
        assert_eq!(HomebrewCategory::ALL.len(), 6);
        assert_eq!(HomebrewCategory::all().len(), 6);
    }

    #[test]
    fn test_entry_point_names() {
        assert_eq!(HomebrewCategory::Spell.entry_point_name(), "cast_spell");
        assert_eq!(HomebrewCategory::Monster.entry_point_name(), "on_turn");
        assert_eq!(HomebrewCategory::Item.entry_point_name(), "on_use");
        assert_eq!(HomebrewCategory::Feature.entry_point_name(), "on_trigger");
        assert_eq!(HomebrewCategory::Trap.entry_point_name(), "on_trigger");
        assert_eq!(HomebrewCategory::Condition.entry_point_name(), "on_tick");
    }

    #[test]
    fn test_valid_entry_points_and_is_valid() {
        assert!(HomebrewCategory::Spell.is_valid_entry_point("cast_spell"));
        assert!(!HomebrewCategory::Spell.is_valid_entry_point("on_use"));

        assert!(HomebrewCategory::Monster.is_valid_entry_point("on_turn"));
        assert!(!HomebrewCategory::Monster.is_valid_entry_point("cast_spell"));

        // Item aceita tanto on_use quanto on_hit
        assert!(HomebrewCategory::Item.is_valid_entry_point("on_use"));
        assert!(HomebrewCategory::Item.is_valid_entry_point("on_hit"));
        assert!(!HomebrewCategory::Item.is_valid_entry_point("cast_spell"));

        assert!(HomebrewCategory::Feature.is_valid_entry_point("on_trigger"));
        assert!(HomebrewCategory::Trap.is_valid_entry_point("on_trigger"));
        assert!(HomebrewCategory::Condition.is_valid_entry_point("on_tick"));
    }

    #[test]
    fn test_function_signatures() {
        assert_eq!(
            HomebrewCategory::Spell.function_signature(),
            "fn cast_spell(caster, target, ctx)"
        );
        assert_eq!(
            HomebrewCategory::Monster.function_signature(),
            "fn on_turn(caster, target, ctx)"
        );
        assert_eq!(
            HomebrewCategory::Item.function_signature(),
            "fn on_use(caster, target, ctx)"
        );
        assert_eq!(
            HomebrewCategory::Feature.function_signature(),
            "fn on_trigger(caster, target, ctx)"
        );
        assert_eq!(
            HomebrewCategory::Trap.function_signature(),
            "fn on_trigger(caster, target, ctx)"
        );
        assert_eq!(
            HomebrewCategory::Condition.function_signature(),
            "fn on_tick(caster, target, ctx)"
        );
    }

    #[test]
    fn test_parameters() {
        for category in HomebrewCategory::all() {
            assert_eq!(category.parameters(), ["caster", "target", "ctx"]);
            assert_eq!(category.test_entry_point(), "run_tests");
            assert_eq!(category.test_function_signature(), "fn run_tests()");
        }
    }

    #[test]
    fn test_display_trait() {
        assert_eq!(HomebrewCategory::Spell.to_string(), "Spell");
        assert_eq!(HomebrewCategory::Monster.to_string(), "Monster");
        assert_eq!(HomebrewCategory::Item.to_string(), "Item");
        assert_eq!(HomebrewCategory::Feature.to_string(), "Feature");
        assert_eq!(HomebrewCategory::Trap.to_string(), "Trap");
        assert_eq!(HomebrewCategory::Condition.to_string(), "Condition");
    }

    #[test]
    fn test_from_str_trait() {
        assert_eq!("Spell".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Spell);
        assert_eq!("spell".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Spell);
        assert_eq!("SPELL".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Spell);
        assert_eq!("spells".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Spell);

        assert_eq!("monster".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Monster);
        assert_eq!("boss".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Monster);

        assert_eq!("item".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Item);
        assert_eq!("magic_item".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Item);

        assert_eq!("feature".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Feature);
        assert_eq!("feat".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Feature);

        assert_eq!("trap".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Trap);
        assert_eq!("hazard".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Trap);

        assert_eq!("condition".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Condition);
        assert_eq!("curse".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Condition);

        assert!("invalid_category".parse::<HomebrewCategory>().is_err());
    }

    #[test]
    fn test_serde_json_roundtrip() {
        for category in HomebrewCategory::all() {
            let serialized = serde_json::to_string(category).expect("Falha ao serializar");
            let deserialized: HomebrewCategory =
                serde_json::from_str(&serialized).expect("Falha ao desserializar");
            assert_eq!(*category, deserialized);
        }
    }

    #[test]
    fn test_serde_json_aliases() {
        let cat: HomebrewCategory = serde_json::from_str("\"spell\"").unwrap();
        assert_eq!(cat, HomebrewCategory::Spell);

        let cat: HomebrewCategory = serde_json::from_str("\"monster\"").unwrap();
        assert_eq!(cat, HomebrewCategory::Monster);

        let cat: HomebrewCategory = serde_json::from_str("\"feat\"").unwrap();
        assert_eq!(cat, HomebrewCategory::Feature);

        let cat: HomebrewCategory = serde_json::from_str("\"hazard\"").unwrap();
        assert_eq!(cat, HomebrewCategory::Trap);

        let cat: HomebrewCategory = serde_json::from_str("\"curse\"").unwrap();
        assert_eq!(cat, HomebrewCategory::Condition);
    }

    #[test]
    fn test_prompt_helpers_content() {
        for category in HomebrewCategory::all() {
            let desc = category.prompt_description();
            assert!(!desc.is_empty());

            let qa = category.qa_system_instruction();
            assert!(qa.contains("fn run_tests()"));
            assert!(qa.contains(category.entry_point_name()));
            assert!(qa.contains("caster, target, ctx"));
            assert!(qa.contains("throw "));

            let gen = category.generator_system_instruction();
            assert!(gen.contains(category.entry_point_name()));
            assert!(gen.contains("return target;"));
            assert!(gen.contains("caster, target, ctx"));
        }
    }

    #[test]
    fn test_rhai_templates_compile_and_execute() {
        let engine = create_tdd_sandbox_engine();

        for category in HomebrewCategory::all() {
            let code = category.code_template();
            let mock = category.mock_template();

            // Compila implementação e mock separadamente
            let impl_ast = engine.compile(code).expect("Falha ao compilar code_template");
            let mock_ast = engine.compile(&mock).expect("Falha ao compilar mock_template");

            // Une as duas ASTs
            let combined_ast = impl_ast.merge(&mock_ast);

            // Executa run_tests() no sandbox
            let mut scope = rhai::Scope::new();
            let result = engine.call_fn::<()>(&mut scope, &combined_ast, "run_tests", ());
            assert!(
                result.is_ok(),
                "Falha ao executar run_tests para {}: {:?}",
                category,
                result.err()
            );
        }
    }

    #[test]
    fn test_sandbox_max_operations_infinite_loop() {
        let engine = create_tdd_sandbox_engine();
        let loop_script = "let i = 0; while true { i += 1; }";
        let err = engine.run(loop_script).expect_err("Infinite loop must abort");
        assert!(
            err.to_string().contains("Too many operations"),
            "Expected 'Too many operations', got: {}",
            err
        );
    }

    #[test]
    fn test_sandbox_max_operations_unbounded_recursion() {
        let engine = create_tdd_sandbox_engine();
        let rec_script = "fn rec(n) { rec(n + 1); } rec(0);";
        let err = engine.run(rec_script).expect_err("Unbounded recursion must abort");
        assert!(
            err.to_string().contains("Too many operations") || err.to_string().contains("Stack overflow"),
            "Expected operations or stack overflow limit, got: {}",
            err
        );
    }

    #[test]
    fn test_sandbox_expression_depth_limit_disabled() {
        let engine = create_tdd_sandbox_engine();
        let deep_script = r#"
            let x = #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: 42 } } } } } } } } } };
            if x.a.a.a.a.a.a.a.a.a.a != 42 { throw "Depth assertion failed"; }
        "#;
        engine.run(deep_script).expect("Deeply nested expression must compile and run cleanly");
    }

    #[test]
    fn test_sandbox_memory_evasion_array_doubling_prevented() {
        let engine = create_tdd_sandbox_engine();
        let script = "let arr = [1, 2, 3, 4]; for i in 0..25 { arr = arr + arr; }";
        let err = engine.run(script).expect_err("Array doubling bomb must be aborted");
        assert!(
            err.to_string().contains("Size of array/BLOB too large"),
            "Expected array size error, got: {}",
            err
        );
    }

    #[test]
    fn test_sandbox_memory_evasion_string_doubling_prevented() {
        let engine = create_tdd_sandbox_engine();
        let script = "let s = \"0123456789\"; for i in 0..25 { s = s + s; }";
        let err = engine.run(script).expect_err("String doubling bomb must be aborted");
        assert!(
            err.to_string().contains("Length of string too large"),
            "Expected string size error, got: {}",
            err
        );
    }

    #[test]
    fn test_sandbox_expression_depth_limit_enforced_against_stack_overflow() {
        let engine = create_tdd_sandbox_engine();
        let mut deep_expr = String::new();
        for _ in 0..150 { deep_expr.push_str("(1 + "); }
        deep_expr.push_str("1");
        for _ in 0..150 { deep_expr.push_str(")"); }
        let err = engine.run(&deep_expr).expect_err("Expression depth > 128 must fail compilation");
        assert!(
            err.to_string().contains("Expression exceeds maximum complexity"),
            "Expected expression complexity error, got: {}",
            err
        );
    }

    #[test]
    fn test_sandbox_object_map_size_limit_enforced() {
        let engine = create_tdd_sandbox_engine();
        let mut script = String::from("let m1 = #{");
        for i in 0..600 { script.push_str(&format!("k_{}: {},", i, i)); }
        script.push_str("};\nlet m2 = #{");
        for i in 600..1200 { script.push_str(&format!("k_{}: {},", i, i)); }
        script.push_str("};\nm1 += m2;\n");
        let err = engine.run(&script).expect_err("Map exceeding 1,000 entries must fail");
        assert!(
            err.to_string().contains("Size of object map too large"),
            "Expected object map size error, got: {}",
            err
        );
    }

    #[test]
    fn test_sandbox_object_map_mocking_and_closure_mutation() {
        let engine = create_tdd_sandbox_engine();
        let mock_script = r#"
            let captured_dmg = 0;
            let captured_cond = [];
            let target = #{
                name: "Training Dummy",
                current_hp: 100,
                max_hp: 100,
                ac: 15,
                take_damage: |dtype, amt| {
                    captured_dmg += amt;
                    this.current_hp -= amt;
                },
                add_condition: |c| {
                    captured_cond.push(c);
                }
            };

            target.take_damage("Fire", 35);
            target.add_condition("Burning");

            if captured_dmg != 35 { throw "Damage capture failed"; }
            if target.current_hp != 65 { throw "HP mutation failed"; }
            if captured_cond.len() != 1 { throw "Condition capture failed"; }
        "#;
        engine.run(mock_script).expect("Object Map mocking and closure mutation must succeed");
    }

    #[test]
    fn test_sandbox_ast_merge_and_call_fn() {
        let engine = create_tdd_sandbox_engine();
        let impl_code = r#"
            fn on_turn(caster, target, ctx) {
                target.take_damage("Necrotic", 25);
                return target;
            }
        "#;
        let test_code = r#"
            fn run_tests() {
                let dmg = 0;
                let target = #{
                    current_hp: 50,
                    take_damage: |dtype, amt| {
                        dmg += amt;
                        this.current_hp -= amt;
                    }
                };
                let caster = #{};
                let ctx = #{};
                on_turn(caster, target, ctx);
                if dmg != 25 {
                    throw "Expected 25 necrotic damage, got " + dmg;
                }
            }
        "#;
        let impl_ast = engine.compile(impl_code).expect("impl compile failed");
        let test_ast = engine.compile(test_code).expect("test compile failed");
        let combined_ast = impl_ast.merge(&test_ast);

        let mut scope = rhai::Scope::new();
        engine.call_fn::<()>(&mut scope, &combined_ast, "run_tests", ())
            .expect("Merged AST run_tests() execution failed");
    }

    #[test]
    fn test_sandbox_qa_throw_runtime_error_captured() {
        let engine = create_tdd_sandbox_engine();
        let impl_code = r#"
            fn cast_spell(caster, target, ctx) {
                target.take_damage("Slashing", 300);
            }
        "#;
        let qa_test_code = r#"
            fn run_tests() {
                let total_dmg = 0;
                let target = #{
                    take_damage: |dtype, amt| { total_dmg += amt; }
                };
                cast_spell(#{}, target, #{});
                if total_dmg > 100 {
                    throw "GUARDRAIL_VIOLATION: Unnerfed damage (" + total_dmg + " > 100) rejected by QA suite";
                }
            }
        "#;
        let impl_ast = engine.compile(impl_code).expect("impl compile failed");
        let test_ast = engine.compile(qa_test_code).expect("test compile failed");
        let combined_ast = impl_ast.merge(&test_ast);

        let mut scope = rhai::Scope::new();
        let err = engine.call_fn::<()>(&mut scope, &combined_ast, "run_tests", ())
            .expect_err("Guardrail violation must throw error");
        let err_msg = err.to_string();
        assert!(
            err_msg.contains("GUARDRAIL_VIOLATION"),
            "Expected GUARDRAIL_VIOLATION in error, got: {}",
            err_msg
        );
    }

    #[test]
    fn test_sandbox_custom_type_dual_compatibility() {
        let engine = create_tdd_sandbox_engine();
        let script = r#"
            fn on_use(caster, target, ctx) {
                target.take_damage("Acid", 10);
                return target;
            }
        "#;
        let ast = engine.compile(script).expect("compile failed");

        // 1. Real Rust TargetProxy execution
        let real_target = TargetProxy::new("Ogre", 60, 11);
        let real_caster = TargetProxy::new("Alchemist", 30, 12);
        let real_ctx = CombatContext::new();
        let mut scope = rhai::Scope::new();
        let res: TargetProxy = engine.call_fn(&mut scope, &ast, "on_use", (real_caster, real_target, real_ctx))
            .expect("Real proxy execution failed");
        assert_eq!(res.current_hp, 50);

        // 2. Pure Rhai Object Map mock execution in same engine
        let map_test = r#"
            fn test_map() {
                let damaged = 0;
                let mock_target = #{ take_damage: |dtype, amt| { damaged += amt; } };
                on_use(#{}, mock_target, #{});
                if damaged != 10 { throw "Mock failed"; }
            }
        "#;
        let map_ast = engine.compile(map_test).expect("map compile failed");
        let combined = ast.merge(&map_ast);
        let mut scope2 = rhai::Scope::new();
        engine.call_fn::<()>(&mut scope2, &combined, "test_map", ())
            .expect("Object Map execution failed");
    }

    #[test]
    fn test_sandbox_operation_count_normal_execution() {
        let engine = create_tdd_sandbox_engine();
        let loop_script = r#"
            let sum = 0;
            for i in 0..100 {
                sum += i;
            }
            if sum != 4950 { throw "Calculation failed"; }
        "#;
        engine.run(loop_script).expect("Normal execution well below 50,000 operations should succeed");
    }

    #[test]
    fn test_item_on_hit_and_on_use_mock_template_execution() {
        let engine = create_tdd_sandbox_engine();
        let mock = HomebrewCategory::Item.mock_template();
        let mock_ast = engine.compile(&mock).expect("Item mock_template must compile");

        // Case 1: Item with `on_hit` entry point (fixes Challenger 1 finding 1.1)
        let on_hit_script = r#"
            fn on_hit(caster, target, ctx) {
                ctx.log_msg("Flametongue struck target");
                target.take_damage("Fire", 14);
                return target;
            }
        "#;
        let on_hit_ast = engine.compile(on_hit_script).expect("Item on_hit script must compile");
        let combined_on_hit = on_hit_ast.merge(&mock_ast);
        let mut scope1 = rhai::Scope::new();
        let res_on_hit = engine.call_fn::<()>(&mut scope1, &combined_on_hit, "run_tests", ());
        assert!(
            res_on_hit.is_ok(),
            "Item implementing on_hit must succeed with mock_template, got: {:?}",
            res_on_hit.err()
        );

        // Case 2: Item with `on_use` entry point (regression prevention)
        let on_use_script = r#"
            fn on_use(caster, target, ctx) {
                ctx.log_msg("Potion consumed");
                target.heal(12);
                return target;
            }
        "#;
        let on_use_ast = engine.compile(on_use_script).expect("Item on_use script must compile");
        let combined_on_use = on_use_ast.merge(&mock_ast);
        let mut scope2 = rhai::Scope::new();
        let res_on_use = engine.call_fn::<()>(&mut scope2, &combined_on_use, "run_tests", ());
        assert!(
            res_on_use.is_ok(),
            "Item implementing on_use must succeed with mock_template, got: {:?}",
            res_on_use.err()
        );
    }

    #[test]
    fn test_serde_json_lenient_deserialization() {
        let cases = [
            // Whitespace padding & trims
            ("\"  spell  \"", HomebrewCategory::Spell),
            ("\"\\tmonster\\n\"", HomebrewCategory::Monster),
            ("\"  item\\r\\n\"", HomebrewCategory::Item),
            ("\" feature \"", HomebrewCategory::Feature),
            ("\"  trap \"", HomebrewCategory::Trap),
            ("\" condition \"", HomebrewCategory::Condition),

            // Uppercase
            ("\"SPELL\"", HomebrewCategory::Spell),
            ("\"MONSTER\"", HomebrewCategory::Monster),
            ("\"ITEM\"", HomebrewCategory::Item),
            ("\"FEATURE\"", HomebrewCategory::Feature),
            ("\"TRAP\"", HomebrewCategory::Trap),
            ("\"CONDITION\"", HomebrewCategory::Condition),

            // Mixed case
            ("\"sPeLL\"", HomebrewCategory::Spell),
            ("\"mOnStEr\"", HomebrewCategory::Monster),
            ("\"iTeM\"", HomebrewCategory::Item),
            ("\"FeAtUrE\"", HomebrewCategory::Feature),
            ("\"tRaP\"", HomebrewCategory::Trap),
            ("\"cOnDiTiOn\"", HomebrewCategory::Condition),

            // Plural forms
            ("\"spells\"", HomebrewCategory::Spell),
            ("\"monsters\"", HomebrewCategory::Monster),
            ("\"items\"", HomebrewCategory::Item),
            ("\"features\"", HomebrewCategory::Feature),
            ("\"feats\"", HomebrewCategory::Feature),
            ("\"traps\"", HomebrewCategory::Trap),
            ("\"hazards\"", HomebrewCategory::Trap),
            ("\"conditions\"", HomebrewCategory::Condition),
            ("\"curses\"", HomebrewCategory::Condition),
            ("\"diseases\"", HomebrewCategory::Condition),

            // Domain synonyms
            ("\"creature\"", HomebrewCategory::Monster),
            ("\"boss\"", HomebrewCategory::Monster),
            ("\"magic_item\"", HomebrewCategory::Item),
            ("\"weapon\"", HomebrewCategory::Item),
            ("\"armor\"", HomebrewCategory::Item),
            ("\"feat\"", HomebrewCategory::Feature),
            ("\"class_feature\"", HomebrewCategory::Feature),
            ("\"hazard\"", HomebrewCategory::Trap),
            ("\"curse\"", HomebrewCategory::Condition),
            ("\"disease\"", HomebrewCategory::Condition),
        ];

        for (json_str, expected) in cases {
            let deserialized: Result<HomebrewCategory, _> = serde_json::from_str(json_str);
            assert_eq!(
                deserialized.ok(),
                Some(expected),
                "Failed to deserialize {} into {:?}",
                json_str,
                expected
            );
        }

        // Invalid variants must fail cleanly
        let invalid_cases = [
            "\"unknown\"",
            "\"invalid_category\"",
            "\"\"",
            "\"   \"",
            "\"123\"",
            "\"weaponry\"",
        ];
        for json_str in invalid_cases {
            let res: Result<HomebrewCategory, _> = serde_json::from_str(json_str);
            assert!(
                res.is_err(),
                "Expected deserialization error for {}, but got: {:?}",
                json_str,
                res
            );
        }
    }

    #[test]
    fn test_from_str_diseases_and_plurals() {
        assert_eq!("diseases".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Condition);
        assert_eq!("disease".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Condition);
        assert_eq!("hazards".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Trap);
        assert_eq!("feats".parse::<HomebrewCategory>().unwrap(), HomebrewCategory::Feature);
    }

    #[test]
    fn test_sandbox_memory_caps_fail_with_rhai_errors() {
        let engine = create_tdd_sandbox_engine();

        // 1. Array cap (> 10,000): Doubling bomb creates 20,480 elements in 11 ops
        let arr_bomb = r#"
            let arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
            for i in 0..11 {
                arr = arr + arr;
            }
            arr.len()
        "#;
        let arr_err = engine.eval::<i64>(arr_bomb).expect_err("Array > 10,000 must abort");
        assert!(
            arr_err.to_string().contains("Size of array/BLOB too large"),
            "Expected array size error, got: {}",
            arr_err
        );

        // Array safe size (5,120 <= 10,000) passes
        let arr_safe = r#"
            let arr = [1, 2, 3, 4, 5];
            for i in 0..10 {
                arr = arr + arr;
            }
            arr.len()
        "#;
        let safe_arr_len: i64 = engine.eval(arr_safe).expect("5,120 elements must be allowed");
        assert_eq!(safe_arr_len, 5120);

        // 2. String cap (> 50,000): Doubling bomb creates 81,920 chars in 13 ops
        let str_bomb = r#"
            let s = "0123456789";
            for i in 0..13 {
                s = s + s;
            }
            s.len()
        "#;
        let str_err = engine.eval::<i64>(str_bomb).expect_err("String > 50,000 must abort");
        assert!(
            str_err.to_string().contains("Length of string too large"),
            "Expected string size error, got: {}",
            str_err
        );

        // String safe size (40,960 <= 50,000) passes
        let str_safe = r#"
            let s = "0123456789";
            for i in 0..12 {
                s = s + s;
            }
            s.len()
        "#;
        let safe_str_len: i64 = engine.eval(str_safe).expect("40,960 chars must be allowed");
        assert_eq!(safe_str_len, 40960);

        // 3. Map cap (> 1,000): Merging two 600-entry maps creates 1,200 entries
        let mut map_bomb = String::from("let m1 = #{");
        for i in 0..600 {
            map_bomb.push_str(&format!("k_{}: {},", i, i));
        }
        map_bomb.push_str("};\nlet m2 = #{");
        for i in 600..1200 {
            map_bomb.push_str(&format!("k_{}: {},", i, i));
        }
        map_bomb.push_str("};\nm1 += m2;\nm1.len()");
        let map_err = engine.eval::<i64>(&map_bomb).expect_err("Map > 1,000 entries must abort");
        assert!(
            map_err.to_string().contains("Size of object map too large"),
            "Expected map size error, got: {}",
            map_err
        );

        // Map safe size (600 <= 1,000) passes
        let mut map_safe = String::from("let m = #{");
        for i in 0..600 {
            map_safe.push_str(&format!("k_{}: {},", i, i));
        }
        map_safe.push_str("};\nm.len()");
        let safe_map_len: i64 = engine.eval(&map_safe).expect("600 map entries must be allowed");
        assert_eq!(safe_map_len, 600);
    }

    #[test]
    fn test_sandbox_expression_depth_limit() {
        let engine = create_tdd_sandbox_engine();

        // 1. Pathological nesting (depth 150 > 128 limit) fails compile time with ExprTooDeep
        let mut pathological = String::new();
        for _ in 0..150 {
            pathological.push_str("(1 + ");
        }
        pathological.push_str("1");
        for _ in 0..150 {
            pathological.push_str(")");
        }
        let parse_err = engine.compile(&pathological).expect_err("Expression depth 150 must fail compilation");
        assert_eq!(
            parse_err.err_type(),
            &rhai::ParseErrorType::ExprTooDeep,
            "Expected ParseErrorType::ExprTooDeep"
        );
        assert!(
            parse_err.to_string().contains("Expression exceeds maximum complexity"),
            "Expected 'Expression exceeds maximum complexity', got: {}",
            parse_err
        );

        // 2. Realistic deep mock (nested 20 levels of Object Maps) succeeds cleanly
        let mut deep_mock = String::from("let x = ");
        for _ in 0..20 {
            deep_mock.push_str("#{ child: ");
        }
        deep_mock.push_str("42");
        for _ in 0..20 {
            deep_mock.push_str(" }");
        }
        deep_mock.push_str(";\n");

        let mut access = String::from("x");
        for _ in 0..20 {
            access.push_str(".child");
        }
        deep_mock.push_str(&format!("if {} != 42 {{ throw \"Depth check failed\"; }}\n", access));
        deep_mock.push_str(&format!("{}", access));

        let res: i64 = engine.eval(&deep_mock).expect("Nested Object Map depth 20 must compile and evaluate");
        assert_eq!(res, 42);

        // 3. Existing test check: depth 10 Object Map still succeeds cleanly
        let depth_10_script = r#"
            let x = #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: #{ a: 42 } } } } } } } } } };
            if x.a.a.a.a.a.a.a.a.a.a != 42 { throw "Depth assertion failed"; }
            x.a.a.a.a.a.a.a.a.a.a
        "#;
        let res_10: i64 = engine.eval(depth_10_script).expect("Depth 10 mock must evaluate");
        assert_eq!(res_10, 42);
    }

    #[test]
    fn test_infer_from_text() {
        assert_eq!(
            HomebrewCategory::infer_from_text(
                "Maldição de Shagrilá: aura persistente (passiva, fora de batalha), alcance de 3m"
            ),
            HomebrewCategory::Condition
        );
        assert_eq!(
            HomebrewCategory::infer_from_text("Armadilha de dardos envenenados no corredor"),
            HomebrewCategory::Trap
        );
        assert_eq!(
            HomebrewCategory::infer_from_text("Espada flamejante +1 que causa dano de fogo"),
            HomebrewCategory::Item
        );
        assert_eq!(
            HomebrewCategory::infer_from_text("Habilidade passiva de reação tática"),
            HomebrewCategory::Feature
        );
        assert_eq!(
            HomebrewCategory::infer_from_text("Magia de evocação: Bola de Fogo"),
            HomebrewCategory::Spell
        );
        assert_eq!(
            HomebrewCategory::infer_from_text("Monstro lendário dragão vermelho ancião"),
            HomebrewCategory::Monster
        );
    }
}

