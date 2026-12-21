use hmac::{Hmac, Mac};
use sha2::Sha256;

type HmacSha256 = Hmac<Sha256>;

/// Verifica o cabeçalho `Stripe-Signature` (`t=<ts>,v1=<hex>`) com janela de 300s.
pub fn verify_stripe_signature(
    header: &str,
    raw_body: &[u8],
    secret: &str,
    now_unix: i64,
) -> Result<(), String> {
    let mut timestamp: Option<i64> = None;
    let mut signatures: Vec<String> = Vec::new();

    for part in header.split(',') {
        let mut kv = part.trim().splitn(2, '=');
        if let (Some(k), Some(v)) = (kv.next(), kv.next()) {
            match k {
                "t" => timestamp = v.parse::<i64>().ok(),
                "v1" => signatures.push(v.to_string()),
                _ => {}
            }
        }
    }

    let ts = timestamp.ok_or_else(|| "Missing timestamp in Stripe-Signature".to_string())?;
    if (now_unix - ts).abs() > 300 {
        return Err("Expired Stripe-Signature timestamp".to_string());
    }
    if signatures.is_empty() {
        return Err("Missing v1 signature in Stripe-Signature".to_string());
    }

    let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
        .map_err(|e| format!("Invalid HMAC key: {e}"))?;
    mac.update(ts.to_string().as_bytes());
    mac.update(b".");
    mac.update(raw_body);
    let expected = hex::encode(mac.finalize().into_bytes());

    if signatures.iter().any(|sig| constant_time_eq(sig.as_bytes(), expected.as_bytes())) {
        Ok(())
    } else {
        Err("Invalid Stripe-Signature".to_string())
    }
}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_stripe_signature_verification() {
        let secret = "whsec_test_secret";
        let body = br#"{"id":"evt_123","type":"checkout.session.completed"}"#;
        let ts = 1_700_000_000i64;

        let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).unwrap();
        mac.update(ts.to_string().as_bytes());
        mac.update(b".");
        mac.update(body);
        let sig = hex::encode(mac.finalize().into_bytes());
        let header = format!("t={ts},v1={sig}");

        assert!(verify_stripe_signature(&header, body, secret, ts + 10).is_ok());
        assert!(verify_stripe_signature(&header, body, secret, ts + 400).is_err());
        assert!(verify_stripe_signature("t=1700000000,v1=deadbeef", body, secret, ts + 10).is_err());
    }
}
