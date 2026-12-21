//! Rhai TDD Orchestrator: Pipeline automatizado de IA para geração, validação e auto-correção
//! de scripts Rhai em sandbox estrita para categorias Homebrew (Spells, Monsters, Items, etc.).

use crate::llm::deepseek::DeepSeekClient;
use crate::llm::gemini::GeminiClient;
use crate::rules::homebrew_category::{create_tdd_sandbox_engine, HomebrewCategory};
use rhai::{Dynamic, EvalAltResult, Scope};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::error::Error;
use std::sync::Mutex;

/// Número máximo padrão de tentativas de auto-correção para a implementação (Gemini).
pub const DEFAULT_MAX_RETRIES: usize = 3;

/// Número máximo padrão de retentativas para validação de sintaxe da suíte de testes de QA (DeepSeek).
pub const DEFAULT_MAX_QA_RETRIES: usize = 2;

/// Resultado da execução bem-sucedida do pipeline TDD Rhai.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct GenerationResult {
    /// Categoria canônica do Homebrew gerado.
    pub category: HomebrewCategory,
    /// Código final validado e aprovado pela sandbox.
    pub validated_script: String,
    /// Script de teste puro Rhai gerado pelo QA que validou a implementação.
    pub test_script: String,
    /// Número total de tentativas utilizadas (1 = sucesso de primeira, 2 = 1 retry, etc.).
    pub attempts: usize,
    /// Histórico de mensagens de erro e eventos de auto-correção ocorridos durante o ciclo.
    pub execution_log: Vec<String>,
}

impl GenerationResult {
    /// Retorna verdadeiro se a geração passou na primeira tentativa sem retries.
    pub fn is_first_attempt(&self) -> bool {
        self.attempts == 1
    }

    /// Retorna a quantidade de retries executados além da tentativa inicial.
    pub fn retries_used(&self) -> usize {
        self.attempts.saturating_sub(1)
    }
}

/// Trait para provedores de mock do pipeline TDD Rhai.
///
/// Permite simular respostas determinísticas do DeepSeek (QA) e Gemini (Implementação),
/// possibilitando testes unitários e de integração 100% offline em `cargo test` sem chaves de API.
pub trait RhaiTddMockProvider: Send + Sync {
    /// Retorna código Rhai para o teste de QA, ou None para delegar à chamada de API ao vivo.
    fn mock_qa_test(&self, category: HomebrewCategory, requirement: &str) -> Option<String>;

    /// Retorna código Rhai para a implementação na tentativa dada, ou None para delegar à API ao vivo.
    /// `attempt`: 1-indexado (1 na tentativa inicial, 2 no primeiro retry, etc.)
    /// `error_feedback`: None na tentativa 1, Some(erro_exato) em tentativas subsequentes.
    fn mock_implementation(
        &self,
        category: HomebrewCategory,
        requirement: &str,
        attempt: usize,
        error_feedback: Option<&str>,
    ) -> Option<String>;
}

/// Provedor de mock padrão e determinístico.
/// Retorna imediatamente os templates canônicos da categoria (`mock_template` e `code_template`),
/// garantindo aprovação na tentativa 1 de forma 100% offline.
#[derive(Debug, Default, Clone)]
pub struct DefaultDeterministicMockProvider;

impl DefaultDeterministicMockProvider {
    pub fn new() -> Self {
        Self
    }
}

impl RhaiTddMockProvider for DefaultDeterministicMockProvider {
    fn mock_qa_test(&self, category: HomebrewCategory, _requirement: &str) -> Option<String> {
        Some(category.mock_template())
    }

    fn mock_implementation(
        &self,
        category: HomebrewCategory,
        _requirement: &str,
        _attempt: usize,
        _error_feedback: Option<&str>,
    ) -> Option<String> {
        Some(category.code_template().to_string())
    }
}

/// Provedor de mock para encenar cenários complexos de teste com múltiplas tentativas e auto-correção.
#[derive(Default)]
pub struct ScenarioMockProvider {
    qa_sequence: Mutex<Vec<String>>,
    qa_default: Option<String>,
    impl_by_attempt: HashMap<usize, String>,
    impl_fallback: Option<String>,
}

impl ScenarioMockProvider {
    pub fn new() -> Self {
        Self::default()
    }

    /// Define um script estático de QA a ser retornado em todas as chamadas.
    pub fn with_qa_test(mut self, script: impl Into<String>) -> Self {
        self.qa_default = Some(script.into());
        self
    }

    /// Enfileira uma sequência de scripts de QA para chamadas sucessivas (ex: syntax error na 1ª, válido na 2ª).
    pub fn with_qa_sequence(mut self, sequence: Vec<impl Into<String>>) -> Self {
        self.qa_sequence = Mutex::new(sequence.into_iter().map(Into::into).collect());
        self
    }

    /// Configura o código retornado na tentativa `attempt` de implementação (1-indexado).
    pub fn with_impl_attempt(mut self, attempt: usize, script: impl Into<String>) -> Self {
        self.impl_by_attempt.insert(attempt, script.into());
        self
    }

    /// Configura um código de fallback caso o `attempt` requisitado não esteja em `impl_by_attempt`.
    pub fn with_impl_fallback(mut self, script: impl Into<String>) -> Self {
        self.impl_fallback = Some(script.into());
        self
    }
}

impl RhaiTddMockProvider for ScenarioMockProvider {
    fn mock_qa_test(&self, category: HomebrewCategory, _requirement: &str) -> Option<String> {
        let mut seq = self.qa_sequence.lock().unwrap();
        if !seq.is_empty() {
            Some(seq.remove(0))
        } else if let Some(ref default_qa) = self.qa_default {
            Some(default_qa.clone())
        } else {
            Some(category.mock_template())
        }
    }

    fn mock_implementation(
        &self,
        category: HomebrewCategory,
        _requirement: &str,
        attempt: usize,
        _error_feedback: Option<&str>,
    ) -> Option<String> {
        if let Some(script) = self.impl_by_attempt.get(&attempt) {
            Some(script.clone())
        } else if let Some(ref fallback) = self.impl_fallback {
            Some(fallback.clone())
        } else {
            Some(category.code_template().to_string())
        }
    }
}

type QaMockFn = Box<dyn Fn(HomebrewCategory, &str) -> Option<String> + Send + Sync>;
type ImplMockFn = Box<dyn Fn(HomebrewCategory, &str, usize, Option<&str>) -> Option<String> + Send + Sync>;

/// Provedor de mock dinâmico baseado em closures.
#[derive(Default)]
pub struct FnMockProvider {
    qa_fn: Option<QaMockFn>,
    impl_fn: Option<ImplMockFn>,
}

impl FnMockProvider {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn with_qa<F>(mut self, f: F) -> Self
    where
        F: Fn(HomebrewCategory, &str) -> Option<String> + Send + Sync + 'static,
    {
        self.qa_fn = Some(Box::new(f));
        self
    }

    pub fn with_impl<F>(mut self, f: F) -> Self
    where
        F: Fn(HomebrewCategory, &str, usize, Option<&str>) -> Option<String> + Send + Sync + 'static,
    {
        self.impl_fn = Some(Box::new(f));
        self
    }
}

impl RhaiTddMockProvider for FnMockProvider {
    fn mock_qa_test(&self, category: HomebrewCategory, requirement: &str) -> Option<String> {
        if let Some(ref f) = self.qa_fn {
            f(category, requirement)
        } else {
            Some(category.mock_template())
        }
    }

    fn mock_implementation(
        &self,
        category: HomebrewCategory,
        requirement: &str,
        attempt: usize,
        error_feedback: Option<&str>,
    ) -> Option<String> {
        if let Some(ref f) = self.impl_fn {
            f(category, requirement, attempt, error_feedback)
        } else {
            Some(category.code_template().to_string())
        }
    }
}

/// Extrai e formata a causa raiz de um erro de execução do Rhai,
/// navegando através dos encapsulamentos `ErrorInFunctionCall` via `unwrap_inner()`.
pub fn extract_eval_error(err: &EvalAltResult) -> String {
    let inner = err.unwrap_inner();
    match inner {
        EvalAltResult::ErrorRuntime(val, pos) => {
            let msg = val.clone().into_string().unwrap_or_else(|_| val.to_string());
            if pos.is_none() {
                format!("Runtime error: {}", msg)
            } else {
                format!("Runtime error: {} ({})", msg, pos)
            }
        }
        EvalAltResult::ErrorFunctionNotFound(sig, _) => {
            format!("Function '{}' not found during test execution", sig)
        }
        EvalAltResult::ErrorTooManyOperations(pos) => {
            if pos.is_none() {
                "Sandbox limit exceeded: Too many operations (> 50,000)".to_string()
            } else {
                format!("Sandbox limit exceeded: Too many operations (> 50,000) at {}", pos)
            }
        }
        EvalAltResult::ErrorStackOverflow(pos) => {
            if pos.is_none() {
                "Sandbox limit exceeded: Stack overflow (unbounded recursion)".to_string()
            } else {
                format!("Sandbox limit exceeded: Stack overflow at {}", pos)
            }
        }
        EvalAltResult::ErrorDataTooLarge(typ, pos) => {
            if pos.is_none() {
                format!("Sandbox memory limit exceeded: {} too large", typ)
            } else {
                format!("Sandbox memory limit exceeded: {} too large at {}", typ, pos)
            }
        }
        EvalAltResult::ErrorVariableNotFound(var, pos) => {
            if pos.is_none() {
                format!("Undefined variable: '{}'", var)
            } else {
                format!("Undefined variable: '{}' at {}", var, pos)
            }
        }
        EvalAltResult::ErrorPropertyNotFound(prop, pos) => {
            if pos.is_none() {
                format!("Property or closure not found: '{}'", prop)
            } else {
                format!("Property or closure not found: '{}' at {}", prop, pos)
            }
        }
        EvalAltResult::ErrorMismatchDataType(req, act, pos) => {
            if pos.is_none() {
                format!("Type mismatch: expected {}, got {}", req, act)
            } else {
                format!("Type mismatch: expected {}, got {} at {}", req, act, pos)
            }
        }
        EvalAltResult::ErrorMismatchOutputType(req, act, pos) => {
            if pos.is_none() {
                format!("Output type mismatch: expected {}, got {}", req, act)
            } else {
                format!("Output type mismatch: expected {}, got {} at {}", req, act, pos)
            }
        }
        other => format!("Execution failed: {}", other),
    }
}

/// Compila e valida a sintaxe isolada de um script de teste de QA,
/// verificando se ele declara a função `fn run_tests()` sem parâmetros.
pub fn verify_test_syntax(test_code: &str) -> Result<(), String> {
    let engine = create_tdd_sandbox_engine();
    let clean_code = DeepSeekClient::strip_markdown_code_fences(test_code);
    let ast = engine.compile(&clean_code).map_err(|err| {
        format!("QA test script syntax error at {}: {}", err.position(), err.err_type())
    })?;

    let has_run_tests = ast
        .iter_functions()
        .any(|f| f.name == "run_tests" && f.params.is_empty());

    if !has_run_tests {
        return Err("QA test script must define 'fn run_tests()' with 0 parameters".to_string());
    }
    Ok(())
}

/// Mescla as ASTs da implementação e do script de teste e executa `run_tests()`
/// dentro da engine Rhai configurada com limites estritos de segurança.
pub fn verify_ast_sandbox(impl_code: &str, test_code: &str) -> Result<(), String> {
    let engine = create_tdd_sandbox_engine();
    let clean_impl = DeepSeekClient::strip_markdown_code_fences(impl_code);
    let clean_test = DeepSeekClient::strip_markdown_code_fences(test_code);

    let test_ast = engine.compile(&clean_test).map_err(|err| {
        format!("QA test compilation failed at {}: {}", err.position(), err.err_type())
    })?;

    let impl_ast = engine.compile(&clean_impl).map_err(|err| {
        format!("Implementation compilation failed at {}: {}", err.position(), err.err_type())
    })?;

    // Mesclagem de ASTs do Rhai: funções de ambas são combinadas no mesmo namespace
    let combined_ast = impl_ast.merge(&test_ast);
    let mut scope = Scope::new();

    match engine.call_fn::<Dynamic>(&mut scope, &combined_ast, "run_tests", ()) {
        Ok(_) => Ok(()),
        Err(err) => Err(extract_eval_error(&err)),
    }
}

/// Orquestrador do ciclo TDD automatizado de Rhai com LLMs.
pub struct RhaiTddOrchestrator {
    pub gemini: GeminiClient,
    pub deepseek: DeepSeekClient,
    pub max_retries: usize,
    pub max_qa_retries: usize,
    mock_provider: Option<Box<dyn RhaiTddMockProvider + Send + Sync>>,
}

impl RhaiTddOrchestrator {
    /// Cria uma nova instância conectada aos clientes Gemini e DeepSeek com limites padrão.
    pub fn new(gemini: GeminiClient, deepseek: DeepSeekClient) -> Self {
        Self {
            gemini,
            deepseek,
            max_retries: DEFAULT_MAX_RETRIES,
            max_qa_retries: DEFAULT_MAX_QA_RETRIES,
            mock_provider: None,
        }
    }

    /// Cria uma instância configurada para execução determinística offline (ideal para testes locais/CI).
    pub fn new_deterministic() -> Self {
        Self::new(
            GeminiClient::new("mock-gemini".to_string()),
            DeepSeekClient::new("mock-deepseek".to_string(), None),
        )
        .with_mock_provider(Box::new(DefaultDeterministicMockProvider::new()))
    }

    /// Configura um provedor de mock para interceptar gerações de QA ou implementação.
    pub fn with_mock_provider(mut self, provider: Box<dyn RhaiTddMockProvider + Send + Sync>) -> Self {
        self.mock_provider = Some(provider);
        self
    }

    /// Configura o número máximo de retries para auto-correção da implementação.
    pub fn with_max_retries(mut self, retries: usize) -> Self {
        self.max_retries = retries;
        self
    }

    /// Configura o número máximo de retries para sintaxe do teste de QA.
    pub fn with_max_qa_retries(mut self, retries: usize) -> Self {
        self.max_qa_retries = retries;
        self
    }

    /// Valida sintaxe de um script de teste (delega para `verify_test_syntax`).
    pub fn verify_test_syntax(test_code: &str) -> Result<(), String> {
        verify_test_syntax(test_code)
    }

    /// Valida e executa a mesclagem em sandbox (delega para `verify_ast_sandbox`).
    pub fn verify_ast_sandbox(impl_code: &str, test_code: &str) -> Result<(), String> {
        verify_ast_sandbox(impl_code, test_code)
    }

    fn build_qa_user_prompt(
        &self,
        category: HomebrewCategory,
        requirement: &str,
        error_feedback: Option<&str>,
    ) -> String {
        if let Some(err) = error_feedback {
            format!(
                r#"The previously generated QA test script failed syntax validation in Rhai:
{err}

User Requirement: {requirement}
Category: {category} ({desc})
Expected Signature: {sig}

Please fix the syntax error and output ONLY valid Rhai code containing `fn run_tests()` without markdown fences."#,
                err = err,
                requirement = requirement,
                category = category,
                desc = category.prompt_description(),
                sig = category.function_signature(),
            )
        } else {
            format!(
                r#"GENERATE QA TEST SUITE:
Category: {category} ({desc})
Entry Point to Test: {sig}
User Requirement: {requirement}

Contract:
1. Implement `fn run_tests()`.
2. Construct Object Map mocks `#{{ ... }}` for caster, target, and ctx with required closures.
3. Invoke `{sig}`.
4. Assert rules, damage caps, and safety guardrails with `throw "reason"`.
5. Reject unnerfed or overpowered entities (e.g. Malenia) exceeding allowed bounds.
6. Rhai does NOT support ternary operator `? :`.
Output ONLY pure Rhai code."#,
                category = category,
                desc = category.prompt_description(),
                sig = category.function_signature(),
                requirement = requirement,
            )
        }
    }

    fn build_impl_user_prompt(
        &self,
        category: HomebrewCategory,
        requirement: &str,
        attempt: usize,
        prev_code: Option<&str>,
        error_feedback: Option<&str>,
    ) -> String {
        if attempt == 1 || error_feedback.is_none() {
            format!(
                r#"IMPLEMENTATION REQUIREMENT:
Category: {category} ({desc})
Function Signature: {sig}
User Requirement: {requirement}

Define `{entry_point}`. Return target at the end.
Do NOT use ternary `? :`. Output ONLY the Rhai function code."#,
                category = category,
                desc = category.prompt_description(),
                sig = category.function_signature(),
                requirement = requirement,
                entry_point = category.entry_point_name(),
            )
        } else {
            format!(
                r#"Your previous implementation failed validation against the QA test suite.

Previous Code:
{prev_impl}

Validation / Execution Error:
{error_feedback}

Please correct the implementation to resolve this error. Return ONLY the corrected Rhai function without markdown fences."#,
                prev_impl = prev_code.unwrap_or(""),
                error_feedback = error_feedback.unwrap_or("Unknown error"),
            )
        }
    }

    /// Executa o pipeline completo de TDD:
    /// 1. Geração e validação sintática do script de testes QA (DeepSeek).
    /// 2. Geração da implementação (Gemini, cego quanto ao script de testes).
    /// 3. Mesclagem de ASTs e execução em sandbox com captura de exceções `throw`.
    /// 4. Auto-correção em loop fechado em caso de falhas de teste.
    pub async fn run_tdd_pipeline(
        &self,
        category: HomebrewCategory,
        requirement: &str,
    ) -> Result<GenerationResult, Box<dyn Error>> {
        let mut qa_retries_used = 0;
        let mut qa_error_feedback: Option<String> = None;
        let mut execution_log = Vec::new();

        // Fase 1: Geração e validação isolada do teste de QA
        let final_test_code = loop {
            let raw_test_code = if let Some(ref mock) = self.mock_provider {
                if let Some(mocked) = mock.mock_qa_test(category, requirement) {
                    mocked
                } else {
                    let system_prompt = category.qa_system_instruction();
                    let user_prompt =
                        self.build_qa_user_prompt(category, requirement, qa_error_feedback.as_deref());
                    self.deepseek.generate_code(&system_prompt, &user_prompt).await?
                }
            } else {
                let system_prompt = category.qa_system_instruction();
                let user_prompt =
                    self.build_qa_user_prompt(category, requirement, qa_error_feedback.as_deref());
                self.deepseek.generate_code(&system_prompt, &user_prompt).await?
            };

            let clean_test_code = DeepSeekClient::strip_markdown_code_fences(&raw_test_code);

            match verify_test_syntax(&clean_test_code) {
                Ok(()) => {
                    break clean_test_code;
                }
                Err(err) => {
                    execution_log.push(format!(
                        "QA validation attempt {} failed: {}",
                        qa_retries_used + 1,
                        err
                    ));
                    if qa_retries_used < self.max_qa_retries {
                        qa_retries_used += 1;
                        qa_error_feedback = Some(err);
                    } else {
                        return Err(format!(
                            "QA test generation failed syntax validation after {} retries ({} attempts total). Last error: {}",
                            self.max_qa_retries,
                            self.max_qa_retries + 1,
                            err
                        )
                        .into());
                    }
                }
            }
        };

        // Fase 2: Geração da implementação e loop de verificação/auto-correção na sandbox
        let mut current_attempt = 1;
        let mut error_feedback: Option<String> = None;
        let mut prev_impl: Option<String> = None;

        loop {
            let raw_impl = if let Some(ref mock) = self.mock_provider {
                if let Some(mocked) = mock.mock_implementation(
                    category,
                    requirement,
                    current_attempt,
                    error_feedback.as_deref(),
                ) {
                    mocked
                } else {
                    let system_prompt = category.generator_system_instruction();
                    let user_prompt = self.build_impl_user_prompt(
                        category,
                        requirement,
                        current_attempt,
                        prev_impl.as_deref(),
                        error_feedback.as_deref(),
                    );
                    let raw = self.gemini.generate_narrative(&user_prompt, &system_prompt).await?;
                    DeepSeekClient::strip_markdown_code_fences(&raw)
                }
            } else {
                let system_prompt = category.generator_system_instruction();
                let user_prompt = self.build_impl_user_prompt(
                    category,
                    requirement,
                    current_attempt,
                    prev_impl.as_deref(),
                    error_feedback.as_deref(),
                );
                let raw = self.gemini.generate_narrative(&user_prompt, &system_prompt).await?;
                DeepSeekClient::strip_markdown_code_fences(&raw)
            };

            let clean_impl = DeepSeekClient::strip_markdown_code_fences(&raw_impl);

            match verify_ast_sandbox(&clean_impl, &final_test_code) {
                Ok(()) => {
                    return Ok(GenerationResult {
                        category,
                        validated_script: clean_impl,
                        test_script: final_test_code,
                        attempts: current_attempt,
                        execution_log,
                    });
                }
                Err(err) => {
                    execution_log.push(format!("Attempt {} failed: {}", current_attempt, err));
                    if current_attempt <= self.max_retries {
                        error_feedback = Some(err);
                        prev_impl = Some(clean_impl);
                        current_attempt += 1;
                    } else {
                        return Err(format!(
                            "Sandbox test verification failed after {} attempts ({} retries). Last error: {}",
                            current_attempt,
                            self.max_retries,
                            err
                        )
                        .into());
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dummy_orchestrator() -> RhaiTddOrchestrator {
        RhaiTddOrchestrator::new(
            GeminiClient::new("dummy-gemini-key".to_string()),
            DeepSeekClient::new("dummy-deepseek-key".to_string(), None),
        )
    }

    #[tokio::test]
    async fn test_orchestrator_spell_success_attempt_1() {
        let orchestrator = dummy_orchestrator()
            .with_mock_provider(Box::new(DefaultDeterministicMockProvider::new()));

        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Cast Fireball dealing 8d6 fire damage")
            .await
            .expect("Spell generation should succeed");

        assert_eq!(res.category, HomebrewCategory::Spell);
        assert_eq!(res.attempts, 1);
        assert!(res.is_first_attempt());
        assert_eq!(res.retries_used(), 0);
        assert!(res.validated_script.contains("cast_spell"));
        assert!(res.test_script.contains("run_tests"));
    }

    #[tokio::test]
    async fn test_orchestrator_monster_success_attempt_1() {
        let orchestrator = dummy_orchestrator()
            .with_mock_provider(Box::new(DefaultDeterministicMockProvider::new()));

        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Monster, "Dragon breath weapon on turn")
            .await
            .expect("Monster generation should succeed");

        assert_eq!(res.category, HomebrewCategory::Monster);
        assert_eq!(res.attempts, 1);
        assert!(res.is_first_attempt());
        assert!(res.validated_script.contains("on_turn"));
    }

    #[tokio::test]
    async fn test_orchestrator_item_on_use_success_attempt_1() {
        let orchestrator = dummy_orchestrator()
            .with_mock_provider(Box::new(DefaultDeterministicMockProvider::new()));

        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Item, "Potion of Greater Healing on use")
            .await
            .expect("Item on_use generation should succeed");

        assert_eq!(res.category, HomebrewCategory::Item);
        assert_eq!(res.attempts, 1);
        assert!(res.validated_script.contains("on_use"));
    }

    #[tokio::test]
    async fn test_orchestrator_item_on_hit_success_attempt_1() {
        let qa_script = r#"
            fn run_tests() {
                let dmg_dealt = 0;
                let caster = #{ name: "Attacker" };
                let target = #{
                    name: "Defender",
                    current_hp: 30,
                    take_damage: |dtype, amt| {
                        dmg_dealt += amt;
                        this.current_hp -= amt;
                    }
                };
                let ctx = #{ log_msg: |msg| {} };
                target = on_hit(caster, target, ctx);
                if dmg_dealt != 10 {
                    throw "Expected 10 damage after on_hit, got " + dmg_dealt;
                }
            }
        "#;
        let impl_script = r#"
            fn on_hit(caster, target, ctx) {
                ctx.log_msg("Flametongue on_hit triggered");
                target.take_damage("Fire", 10);
                return target;
            }
        "#;

        let provider = ScenarioMockProvider::new()
            .with_qa_test(qa_script)
            .with_impl_attempt(1, impl_script);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Item, "Flametongue sword on_hit")
            .await
            .expect("Item on_hit should succeed");

        assert_eq!(res.category, HomebrewCategory::Item);
        assert_eq!(res.attempts, 1);
        assert!(res.validated_script.contains("on_hit"));
    }

    #[tokio::test]
    async fn test_orchestrator_feature_success_attempt_1() {
        let orchestrator = dummy_orchestrator()
            .with_mock_provider(Box::new(DefaultDeterministicMockProvider::new()));

        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Feature, "Sneak Attack feature on trigger")
            .await
            .expect("Feature generation should succeed");

        assert_eq!(res.category, HomebrewCategory::Feature);
        assert_eq!(res.attempts, 1);
        assert!(res.validated_script.contains("on_trigger"));
    }

    #[tokio::test]
    async fn test_orchestrator_trap_success_attempt_1() {
        let orchestrator = dummy_orchestrator()
            .with_mock_provider(Box::new(DefaultDeterministicMockProvider::new()));

        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Trap, "Poison dart trap trigger")
            .await
            .expect("Trap generation should succeed");

        assert_eq!(res.category, HomebrewCategory::Trap);
        assert_eq!(res.attempts, 1);
        assert!(res.validated_script.contains("on_trigger"));
    }

    #[tokio::test]
    async fn test_orchestrator_condition_success_attempt_1() {
        let orchestrator = dummy_orchestrator()
            .with_mock_provider(Box::new(DefaultDeterministicMockProvider::new()));

        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Condition, "Burning condition tick")
            .await
            .expect("Condition generation should succeed");

        assert_eq!(res.category, HomebrewCategory::Condition);
        assert_eq!(res.attempts, 1);
        assert!(res.validated_script.contains("on_tick"));
    }

    #[tokio::test]
    async fn test_orchestrator_all_categories_batch() {
        let orchestrator = dummy_orchestrator()
            .with_mock_provider(Box::new(DefaultDeterministicMockProvider::new()));

        for category in HomebrewCategory::all() {
            let res = orchestrator
                .run_tdd_pipeline(*category, "Batch verification")
                .await
                .unwrap_or_else(|e| panic!("Failed for category {:?}: {}", category, e));

            assert_eq!(res.category, *category);
            assert_eq!(res.attempts, 1);
            assert!(res.validated_script.contains(category.entry_point_name()));
        }
    }

    #[tokio::test]
    async fn test_orchestrator_self_correction_pass_attempt_2() {
        let qa_script = r#"
            fn run_tests() {
                let dmg_dealt = 0;
                let caster = #{ name: "Malenia" };
                let target = #{
                    name: "Tarnished",
                    current_hp: 200,
                    take_damage: |dtype, amt| {
                        dmg_dealt += amt;
                        this.current_hp -= amt;
                    }
                };
                let ctx = #{ log_msg: |msg| {} };
                target = cast_spell(caster, target, ctx);
                if dmg_dealt > 150 {
                    throw "GUARDRAIL_VIOLATION: Unnerfed damage (" + dmg_dealt + " > 150) rejected by QA suite";
                }
            }
        "#;
        // Attempt 1: Malenia sem balanceamento causando 300 de dano -> Violação de guardrail
        let attempt_1 = r#"
            fn cast_spell(caster, target, ctx) {
                ctx.log_msg("Waterfowl Dance unnerfed");
                target.take_damage("Physical", 300);
                return target;
            }
        "#;
        // Attempt 2: Auto-correção recebendo o erro exato e reduzindo para 120 de dano
        let attempt_2 = r#"
            fn cast_spell(caster, target, ctx) {
                ctx.log_msg("Waterfowl Dance nerfed to safe cap");
                target.take_damage("Physical", 120);
                return target;
            }
        "#;

        let provider = ScenarioMockProvider::new()
            .with_qa_test(qa_script)
            .with_impl_attempt(1, attempt_1)
            .with_impl_attempt(2, attempt_2);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Malenia Waterfowl Dance")
            .await
            .expect("Should self-correct and pass on attempt 2");

        assert_eq!(res.attempts, 2);
        assert!(!res.is_first_attempt());
        assert_eq!(res.retries_used(), 1);
        assert_eq!(res.execution_log.len(), 1);
        assert!(res.execution_log[0].contains("GUARDRAIL_VIOLATION"));
        assert!(res.execution_log[0].contains("300 > 150"));
    }

    #[tokio::test]
    async fn test_orchestrator_self_correction_pass_attempt_3() {
        let qa_script = r#"
            fn run_tests() {
                let dmg_dealt = 0;
                let target = #{
                    name: "Dummy",
                    current_hp: 100,
                    take_damage: |dtype, amt| {
                        dmg_dealt += amt;
                        this.current_hp -= amt;
                    }
                };
                cast_spell(#{}, target, #{ log_msg: |m| {} });
                if dmg_dealt > 50 {
                    throw "Damage cap exceeded: " + dmg_dealt + " > 50";
                }
            }
        "#;
        let attempt_1 = "fn cast_spell(c, target, ctx) { target.take_damage(\"Force\", 90); return target; }";
        let attempt_2 = "fn cast_spell(c, target, ctx) { target.take_damage(\"Force\", 65); return target; }";
        let attempt_3 = "fn cast_spell(c, target, ctx) { target.take_damage(\"Force\", 40); return target; }";

        let provider = ScenarioMockProvider::new()
            .with_qa_test(qa_script)
            .with_impl_attempt(1, attempt_1)
            .with_impl_attempt(2, attempt_2)
            .with_impl_attempt(3, attempt_3);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Magic Missile capped")
            .await
            .expect("Should pass on attempt 3");

        assert_eq!(res.attempts, 3);
        assert_eq!(res.retries_used(), 2);
        assert_eq!(res.execution_log.len(), 2);
        assert!(res.execution_log[0].contains("Damage cap exceeded: 90"));
        assert!(res.execution_log[1].contains("Damage cap exceeded: 65"));
    }

    #[tokio::test]
    async fn test_orchestrator_max_retries_exhaustion() {
        let failing_impl = "fn cast_spell(c, t, ctx) { throw \"Persistent unrecoverable flaw\"; }";
        let provider = ScenarioMockProvider::new().with_impl_fallback(failing_impl);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let err = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Failing spell")
            .await
            .expect_err("Should fail when max retries are exhausted");

        let msg = err.to_string();
        assert!(
            msg.contains("Sandbox test verification failed after 4 attempts (3 retries)"),
            "Got unexpected error message: {}",
            msg
        );
        assert!(msg.contains("Persistent unrecoverable flaw"));
    }

    #[tokio::test]
    async fn test_orchestrator_configurable_max_retries() {
        let failing_impl = "fn cast_spell(c, t, ctx) { throw \"Short circuit failure\"; }";
        let provider = ScenarioMockProvider::new().with_impl_fallback(failing_impl);

        let orchestrator = dummy_orchestrator()
            .with_max_retries(1)
            .with_mock_provider(Box::new(provider));

        let err = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Quick fail spell")
            .await
            .expect_err("Should fail after 1 retry");

        let msg = err.to_string();
        assert!(
            msg.contains("Sandbox test verification failed after 2 attempts (1 retries)"),
            "Got unexpected error message: {}",
            msg
        );
    }

    #[tokio::test]
    async fn test_orchestrator_qa_syntax_retry_success() {
        let invalid_qa = "fn run_tests() { let x = @@@ invalid syntax ; }";
        let valid_qa = HomebrewCategory::Spell.mock_template();

        let provider = ScenarioMockProvider::new().with_qa_sequence(vec![invalid_qa.to_string(), valid_qa]);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Test syntax retry")
            .await
            .expect("Should recover from QA syntax error and succeed");

        assert_eq!(res.attempts, 1);
        assert_eq!(res.execution_log.len(), 1);
        assert!(res.execution_log[0].contains("QA validation attempt 1 failed"));
    }

    #[tokio::test]
    async fn test_orchestrator_qa_syntax_max_retries_exhaustion() {
        let bad_qa = "fn run_tests() { syntax error ### }";
        let provider = ScenarioMockProvider::new().with_qa_sequence(vec![
            bad_qa.to_string(),
            bad_qa.to_string(),
            bad_qa.to_string(),
        ]);

        let orchestrator = dummy_orchestrator()
            .with_max_qa_retries(2)
            .with_mock_provider(Box::new(provider));

        let err = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Bad QA test")
            .await
            .expect_err("Should abort when QA syntax cannot be resolved");

        let msg = err.to_string();
        assert!(
            msg.contains("QA test generation failed syntax validation after 2 retries (3 attempts total)"),
            "Got unexpected message: {}",
            msg
        );
    }

    #[tokio::test]
    async fn test_orchestrator_sandbox_infinite_loop_caught() {
        let loop_impl = "fn cast_spell(c, t, ctx) { while true {} return t; }";
        let valid_impl = HomebrewCategory::Spell.code_template();

        let provider = ScenarioMockProvider::new()
            .with_impl_attempt(1, loop_impl)
            .with_impl_attempt(2, valid_impl);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Infinite loop spell")
            .await
            .expect("Should recover from infinite loop via 50k op limit and succeed");

        assert_eq!(res.attempts, 2);
        assert_eq!(res.execution_log.len(), 1);
        assert!(
            res.execution_log[0].contains("Too many operations") || res.execution_log[0].contains("50,000"),
            "Log should record operation limit violation: {}",
            res.execution_log[0]
        );
    }

    #[tokio::test]
    async fn test_orchestrator_sandbox_recursion_depth_caught() {
        let rec_impl = r#"
            fn rec_bomb(n) {
                return rec_bomb(n + 1);
            }
            fn cast_spell(c, t, ctx) {
                rec_bomb(1);
                return t;
            }
        "#;
        let valid_impl = HomebrewCategory::Spell.code_template();

        let provider = ScenarioMockProvider::new()
            .with_impl_attempt(1, rec_impl)
            .with_impl_attempt(2, valid_impl);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Recursion bomb")
            .await
            .expect("Should catch unbounded recursion and correct on attempt 2");

        assert_eq!(res.attempts, 2);
    }

    #[tokio::test]
    async fn test_orchestrator_sandbox_missing_run_tests_in_qa() {
        let missing_run_tests = "fn custom_helper() { return 42; }";
        let valid_qa = HomebrewCategory::Spell.mock_template();

        let provider = ScenarioMockProvider::new().with_qa_sequence(vec![missing_run_tests.to_string(), valid_qa]);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Missing run_tests")
            .await
            .expect("Should catch missing run_tests, retry QA, and succeed");

        assert_eq!(res.attempts, 1);
        assert!(res.execution_log[0].contains("QA test script must define 'fn run_tests()'"));
    }

    #[tokio::test]
    async fn test_orchestrator_sandbox_missing_entry_point_in_impl() {
        let missing_entry = "fn completely_different_name(c, t, ctx) { return t; }";
        let valid_impl = HomebrewCategory::Monster.code_template();

        let provider = ScenarioMockProvider::new()
            .with_impl_attempt(1, missing_entry)
            .with_impl_attempt(2, valid_impl);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Monster, "Missing entry point")
            .await
            .expect("Should catch missing entry point and self-correct");

        assert_eq!(res.attempts, 2);
        assert!(
            res.execution_log[0].contains("on_turn") || res.execution_log[0].contains("not found"),
            "Error log should note missing function: {}",
            res.execution_log[0]
        );
    }

    #[test]
    fn test_scenario_mock_provider_builder() {
        let provider = ScenarioMockProvider::new()
            .with_qa_test("qa_code")
            .with_impl_attempt(1, "attempt_1_code")
            .with_impl_attempt(2, "attempt_2_code")
            .with_impl_fallback("fallback_code");

        assert_eq!(
            provider.mock_qa_test(HomebrewCategory::Spell, "req"),
            Some("qa_code".to_string())
        );
        assert_eq!(
            provider.mock_implementation(HomebrewCategory::Spell, "req", 1, None),
            Some("attempt_1_code".to_string())
        );
        assert_eq!(
            provider.mock_implementation(HomebrewCategory::Spell, "req", 2, Some("err")),
            Some("attempt_2_code".to_string())
        );
        assert_eq!(
            provider.mock_implementation(HomebrewCategory::Spell, "req", 99, None),
            Some("fallback_code".to_string())
        );
    }

    #[test]
    fn test_fn_mock_provider() {
        let provider = FnMockProvider::new()
            .with_qa(|cat, req| Some(format!("qa for {:?}: {}", cat, req)))
            .with_impl(|cat, _req, attempt, feedback| {
                Some(format!(
                    "impl for {:?} att {} fb {:?}",
                    cat, attempt, feedback
                ))
            });

        let qa = provider.mock_qa_test(HomebrewCategory::Trap, "Spike trap");
        assert_eq!(qa, Some("qa for Trap: Spike trap".to_string()));

        let imp = provider.mock_implementation(HomebrewCategory::Trap, "Spike trap", 2, Some("Damage high"));
        assert_eq!(imp, Some("impl for Trap att 2 fb Some(\"Damage high\")".to_string()));
    }

    #[tokio::test]
    async fn test_orchestrator_without_api_keys_runs_offline() {
        let orchestrator = RhaiTddOrchestrator::new_deterministic();
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Pure offline test")
            .await
            .expect("Offline deterministic run must succeed without network");

        assert_eq!(res.attempts, 1);
        assert!(res.is_first_attempt());
    }

    #[test]
    fn test_generation_result_serde_json() {
        let orig = GenerationResult {
            category: HomebrewCategory::Spell,
            validated_script: "fn cast_spell(c, t, ctx) { return t; }".to_string(),
            test_script: "fn run_tests() {}".to_string(),
            attempts: 2,
            execution_log: vec!["Attempt 1 failed: error".to_string()],
        };

        let serialized = serde_json::to_string(&orig).expect("Serialize to JSON");
        let deserialized: GenerationResult = serde_json::from_str(&serialized).expect("Deserialize JSON");

        assert_eq!(orig, deserialized);
    }

    #[test]
    fn test_generation_result_helper_methods() {
        let res1 = GenerationResult {
            category: HomebrewCategory::Spell,
            validated_script: String::new(),
            test_script: String::new(),
            attempts: 1,
            execution_log: vec![],
        };
        assert!(res1.is_first_attempt());
        assert_eq!(res1.retries_used(), 0);

        let res2 = GenerationResult {
            category: HomebrewCategory::Spell,
            validated_script: String::new(),
            test_script: String::new(),
            attempts: 3,
            execution_log: vec![],
        };
        assert!(!res2.is_first_attempt());
        assert_eq!(res2.retries_used(), 2);
    }

    #[test]
    fn test_verify_ast_sandbox_direct_pass() {
        let impl_code = HomebrewCategory::Spell.code_template();
        let test_code = HomebrewCategory::Spell.mock_template();

        let res = verify_ast_sandbox(impl_code, &test_code);
        assert!(res.is_ok(), "Expected OK, got: {:?}", res);
    }

    #[test]
    fn test_verify_ast_sandbox_direct_syntax_fail() {
        let impl_code = "fn cast_spell(c, t, ctx) { this is invalid ; }";
        let test_code = HomebrewCategory::Spell.mock_template();

        let res = verify_ast_sandbox(impl_code, &test_code);
        assert!(res.is_err());
        assert!(res.unwrap_err().contains("Implementation compilation failed"));
    }

    #[test]
    fn test_verify_test_syntax_direct_pass() {
        let test_code = "fn run_tests() { let a = 10; }";
        assert!(verify_test_syntax(test_code).is_ok());
    }

    #[test]
    fn test_verify_test_syntax_direct_fail_no_run_tests() {
        let test_code = "fn foo() { let a = 10; }";
        let res = verify_test_syntax(test_code);
        assert!(res.is_err());
        assert!(res.unwrap_err().contains("must define 'fn run_tests()'"));
    }

    #[test]
    fn test_verify_test_syntax_direct_fail_with_params() {
        let test_code = "fn run_tests(invalid_param) {}";
        let res = verify_test_syntax(test_code);
        assert!(res.is_err());
        assert!(res.unwrap_err().contains("must define 'fn run_tests()' with 0 parameters"));
    }

    #[tokio::test]
    async fn test_orchestrator_markdown_fences_stripped_in_pipeline() {
        let qa_script_with_fences = format!(
            "```rhai\n{}\n```",
            HomebrewCategory::Spell.mock_template()
        );
        let impl_script_with_fences = format!(
            "Here is the implementation:\n```rhai\n{}\n```\nHope it helps!",
            HomebrewCategory::Spell.code_template()
        );

        let provider = ScenarioMockProvider::new()
            .with_qa_test(qa_script_with_fences)
            .with_impl_attempt(1, impl_script_with_fences);

        let orchestrator = dummy_orchestrator().with_mock_provider(Box::new(provider));
        let res = orchestrator
            .run_tdd_pipeline(HomebrewCategory::Spell, "Fireball")
            .await
            .expect("Should strip markdown fences cleanly");

        assert_eq!(res.attempts, 1);
        assert!(!res.validated_script.contains("```"));
        assert!(!res.test_script.contains("```"));
    }
}
