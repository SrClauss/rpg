use serde_json::json;
use std::sync::OnceLock;
use std::time::Duration;

fn http_client() -> &'static reqwest::Client {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        reqwest::Client::builder()
            .timeout(Duration::from_secs(10))
            .build()
            .unwrap_or_else(|_| reqwest::Client::new())
    })
}

fn app_base_url() -> (String, bool) {
    match std::env::var("APP_BASE_URL") {
        Ok(val) if !val.trim().is_empty() => (val.trim().trim_end_matches('/').to_string(), true),
        _ => ("http://localhost:5173".to_string(), false),
    }
}

/// Envia e-mail via Resend API.
/// Retorna:
/// - `Ok(true)` se enviado com sucesso pela API Resend;
/// - `Ok(false)` se em modo DEV (sem `RESEND_API_KEY` configurada — apenas logado no stdout);
/// - `Err(msg)` se houve erro de rede ou resposta HTTP não-2xx do provedor.
async fn send_via_resend_or_log(
    to: &str,
    subject: &str,
    html: &str,
    dev_link: &str,
) -> Result<bool, String> {
    let api_key = std::env::var("RESEND_API_KEY")
        .unwrap_or_default()
        .trim()
        .to_string();
    let from = std::env::var("MAIL_FROM")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "Loreia <no-reply@loreia.fun>".to_string());

    if api_key.is_empty() || api_key == "dummy_key" {
        println!(
            ">>> [MAILER:DEV] To: {to} | Subject: {subject}\n>>> [MAILER:DEV] Action Link: {dev_link}"
        );
        return Ok(false);
    }

    let (_, has_base_url) = app_base_url();
    if !has_base_url {
        eprintln!(
            ">>> [MAILER:WARN] RESEND_API_KEY configurada, mas APP_BASE_URL está ausente; links apontarão para http://localhost:5173"
        );
    }

    let resp = http_client()
        .post("https://api.resend.com/emails")
        .bearer_auth(&api_key)
        .json(&json!({
            "from": from,
            "to": [to],
            "subject": subject,
            "html": html,
        }))
        .send()
        .await
        .map_err(|err| {
            let msg = format!("Falha de rede ao conectar ao serviço de e-mail: {err}");
            eprintln!(">>> [MAILER:ERROR] To: {to} | {msg}");
            msg
        })?;

    let status = resp.status();
    if !status.is_success() {
        let body = resp.text().await.unwrap_or_default();
        eprintln!(
            ">>> [MAILER:ERROR] Resend rejeitou envio para {to} (HTTP {status}): {body}"
        );
        return Err(format!(
            "Serviço de e-mail recusou o envio (HTTP {}). Tente novamente mais tarde.",
            status.as_u16()
        ));
    }

    Ok(true)
}

pub async fn send_verification_email(
    to: &str,
    token: &str,
    locale: &str,
) -> Result<bool, String> {
    let (base, _) = app_base_url();
    let link = format!("{base}/verify-email?token={token}");

    let (subject, html) = match locale {
        "en" => (
            "Verify your email to unlock 25 Mission Tokens",
            format!(
                "<p>Welcome! Click the link below to verify your email and unlock your <strong>25 free Mission Tokens</strong>:</p><p><a href=\"{link}\">{link}</a></p>"
            ),
        ),
        "es" => (
            "Verifica tu correo para desbloquear 25 Mission Tokens",
            format!(
                "<p>¡Bienvenido! Haz clic en el enlace para verificar tu correo y liberar tus <strong>25 Mission Tokens gratis</strong>:</p><p><a href=\"{link}\">{link}</a></p>"
            ),
        ),
        _ => (
            "Confirme seu e-mail para liberar 25 Mission Tokens",
            format!(
                "<p>Boas-vindas! Clique no link abaixo para confirmar seu e-mail e liberar seus <strong>25 Mission Tokens grátis</strong>:</p><p><a href=\"{link}\">{link}</a></p>"
            ),
        ),
    };

    send_via_resend_or_log(to, subject, &html, &link).await
}

pub async fn send_password_reset_email(
    to: &str,
    token: &str,
    locale: &str,
) -> Result<bool, String> {
    let (base, _) = app_base_url();
    let link = format!("{base}/reset-password?token={token}");

    let (subject, html) = match locale {
        "en" => (
            "Reset your password",
            format!("<p>Use the link below to reset your password:</p><p><a href=\"{link}\">{link}</a></p>"),
        ),
        "es" => (
            "Restablece tu contraseña",
            format!("<p>Usa el siguiente enlace para restablecer tu contraseña:</p><p><a href=\"{link}\">{link}</a></p>"),
        ),
        _ => (
            "Redefinição de senha",
            format!("<p>Use o link abaixo para redefinir sua senha:</p><p><a href=\"{link}\">{link}</a></p>"),
        ),
    };

    send_via_resend_or_log(to, subject, &html, &link).await
}
