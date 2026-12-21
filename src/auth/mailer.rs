use serde_json::json;

fn app_base_url() -> String {
    std::env::var("APP_BASE_URL").unwrap_or_else(|_| "http://localhost:5173".to_string())
}

async fn send_via_resend_or_log(to: &str, subject: &str, html: &str, dev_link: &str) {
    let api_key = std::env::var("RESEND_API_KEY").unwrap_or_default();
    let from = std::env::var("MAIL_FROM").unwrap_or_else(|_| "Loreia <no-reply@loreia.fun>".to_string());

    if api_key.is_empty() || api_key == "dummy_key" {
        println!(
            ">>> [MAILER:DEV] To: {to} | Subject: {subject}\n>>> [MAILER:DEV] Action Link: {dev_link}"
        );
        return;
    }

    let client = reqwest::Client::new();
    let res = client
        .post("https://api.resend.com/emails")
        .bearer_auth(&api_key)
        .json(&json!({
            "from": from,
            "to": [to],
            "subject": subject,
            "html": html,
        }))
        .send()
        .await;

    if let Err(err) = res {
        eprintln!(">>> [MAILER:ERROR] Failed to send email to {to}: {err}");
    }
}

pub async fn send_verification_email(to: &str, token: &str, locale: &str) {
    let base = app_base_url();
    let link = format!("{}/verify-email?token={}", base.trim_end_matches('/'), token);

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

    send_via_resend_or_log(to, subject, &html, &link).await;
}

pub async fn send_password_reset_email(to: &str, token: &str, locale: &str) {
    let base = app_base_url();
    let link = format!("{}/reset-password?token={}", base.trim_end_matches('/'), token);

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

    send_via_resend_or_log(to, subject, &html, &link).await;
}
