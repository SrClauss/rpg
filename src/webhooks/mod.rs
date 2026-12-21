use hmac::{Hmac, Mac};
use sha2::Sha256;
use std::net::IpAddr;

type HmacSha256 = Hmac<Sha256>;

/// Valida URL de webhook contra SSRF (exige HTTPS e bloqueia IPs privados/loopback/link-local).
pub fn validate_webhook_url(raw_url: &str, allow_local: bool) -> Result<reqwest::Url, String> {
    let url = reqwest::Url::parse(raw_url).map_err(|e| format!("URL inválida: {e}"))?;
    if !allow_local && url.scheme() != "https" {
        return Err("Webhook URL deve usar HTTPS".to_string());
    }
    if url.scheme() != "https" && url.scheme() != "http" {
        return Err("Esquema de URL não suportado".to_string());
    }

    let host = url
        .host_str()
        .ok_or_else(|| "Webhook URL sem host".to_string())?;

    if !allow_local {
        let lower = host.to_lowercase();
        if lower == "localhost" || lower.ends_with(".local") || lower.ends_with(".internal") {
            return Err("Host local/interno bloqueado por SSRF".to_string());
        }
        if let Ok(ip) = host.parse::<IpAddr>() {
            if is_private_or_reserved_ip(ip) {
                return Err("IP privado/reservado bloqueado por SSRF".to_string());
            }
        }
    }

    Ok(url)
}

pub fn is_private_or_reserved_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => {
            v4.is_loopback()
                || v4.is_private()
                || v4.is_link_local()
                || v4.is_multicast()
                || v4.is_unspecified()
                || (v4.octets()[0] == 100 && (v4.octets()[1] & 0b1100_0000) == 64) // 100.64.0.0/10
        }
        IpAddr::V6(v6) => {
            v6.is_loopback()
                || v6.is_unspecified()
                || v6.is_multicast()
                || (v6.segments()[0] & 0xfe00) == 0xfc00 // fc00::/7
                || (v6.segments()[0] & 0xffc0) == 0xfe80 // fe80::/10
        }
    }
}

/// Gera assinatura HMAC-SHA256 (`sha256=<hex>`) para o header `X-RPG-Signature-256`.
pub fn sign_webhook_payload(secret: &str, payload: &[u8]) -> String {
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).expect("HMAC accepts any key size");
    mac.update(payload);
    format!("sha256={}", hex::encode(mac.finalize().into_bytes()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_ssrf_guard_blocks_private_and_http() {
        assert!(validate_webhook_url("http://127.0.0.1:8080/hook", false).is_err());
        assert!(validate_webhook_url("https://169.254.169.254/latest/meta-data/", false).is_err());
        assert!(validate_webhook_url("https://localhost/hook", false).is_err());
        assert!(validate_webhook_url("https://discord.com/api/webhooks/123/abc", false).is_ok());
        assert!(validate_webhook_url("http://127.0.0.1:8080/hook", true).is_ok());
    }

    #[test]
    fn test_sign_webhook_payload() {
        let sig = sign_webhook_payload("my_secret", br#"{"type":"turn.processed"}"#);
        assert!(sig.starts_with("sha256="));
        assert_eq!(sig.len(), 7 + 64);
    }
}
