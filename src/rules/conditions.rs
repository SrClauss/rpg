use serde::{Deserialize, Serialize};

/// Doenças do D&D 5e (SRD 5.1 p. 199-200)
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum Disease {
    /// Febre do Riso (SRD p. 199) - Afeta humanoides exceto gnomos
    CackleFever,
    /// Peste dos Esgotos (SRD p. 199) - Causa fadiga e impede recuperação de exaustão em descanso longo
    SewerPlague,
    /// Apodrecimento da Visão (SRD p. 200) - Reduz visão a cada descanso longo até cegueira completa (estágio 1-5)
    SightRot { stage: u8 },
    /// Doença customizada com nome e descrição de sintomas
    Custom { name: String, description: String },
}

/// Tipos de Loucura no D&D 5e (SRD 5.1 p. 201-202)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum MadnessType {
    /// Curta Duração (1d10 minutos)
    ShortTerm,
    /// Longa Duração (1d10 x 10 horas)
    LongTerm,
    /// Indefinida (Até ser curada por magia como Greater Restoration)
    Indefinite,
}

/// Efeito de Loucura (SRD 5.1 p. 201-202)
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct Madness {
    pub madness_type: MadnessType,
    pub description: String,
    pub duration_minutes: Option<u32>,
}

/// Condições do D&D 5e (Apêndice A do SRD + SRD p. 199-202)
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum Condition {
    Blinded,
    Charmed,
    Deafened,
    Frightened,
    Grappled,
    Incapacitated,
    Invisible,
    Paralyzed,
    Petrified,
    Poisoned,
    Prone,
    Restrained,
    Stunned,
    Unconscious,
    Exhaustion(u8), // Nível de Exaustão (1-6)
    Diseased,
    Madness,
    Berserk,
    Surprised,
    /// Condição ou marcação customizada/homebrew (ex: "Maldição de Shagrilá", "Aura", "Homebrew:...")
    Custom(String),
}

/// Verifica se uma tag textual representa um homebrew/efeito persistente da premissa
/// (que não deve ser apagado automaticamente por descansos normais).
pub fn is_persistent_homebrew_tag(tag: &str) -> bool {
    let trimmed = tag.trim();
    let low = trimmed.to_lowercase();
    if low.is_empty() {
        return false;
    }

    // Marcadores transitórios de combate/estado não são homebrews persistentes
    if low.starts_with("temp_hp:")
        || low.starts_with("temphp:")
        || low.starts_with("temp hp:")
        || low.starts_with("concentrating:")
        || low.starts_with("concentration:")
        || low.starts_with("deathsuccess:")
        || low.starts_with("death_success:")
        || low.starts_with("deathfailure:")
        || low.starts_with("death_failure:")
        || low.starts_with("wildshape:")
        || low.starts_with("wild_shape:")
        || low.starts_with("frightenedof:")
        || low.starts_with("frightened_of:")
        || matches!(
            low.as_str(),
            "raging"
                | "rage"
                | "fúria"
                | "furia"
                | "shieldspell"
                | "shield_spell"
                | "dodge"
                | "dodging"
                | "esquiva"
                | "esquivando"
                | "disengage"
                | "disengaging"
                | "desengajando"
                | "hidden"
                | "escondido"
                | "oculto"
                | "bonusspellcast"
                | "bonus_spell_cast"
                | "helped"
                | "ajudado"
                | "sneakusedthisturn"
                | "sneak_used_this_turn"
                | "stabilized"
                | "estabilizado"
                | "recovered"
                | "dead"
                | "dying"
                | "morto"
                | "morrendo"
        )
    {
        return false;
    }

    // Qualquer condição tipada do SRD (EN/PT, incluindo Exhaustion) não é tag homebrew persistente
    matches!(Condition::from_tag(trimmed), Condition::Custom(_))
}

impl Condition {
    /// Retorna se a condição impede a entidade de tomar ações/reações (Incapacitado)
    pub fn is_incapacitating(&self) -> bool {
        matches!(
            self,
            Condition::Incapacitated
                | Condition::Paralyzed
                | Condition::Petrified
                | Condition::Stunned
                | Condition::Unconscious
        )
    }

    /// Retorna se a condição reduz o deslocamento da criatura a 0 ft (SRD 5.1)
    pub fn is_immobilizing(&self) -> bool {
        matches!(
            self,
            Condition::Grappled
                | Condition::Restrained
                | Condition::Paralyzed
                | Condition::Petrified
                | Condition::Stunned
                | Condition::Unconscious
        )
    }

    /// Retorna se a condição é um marcador homebrew persistente (não deve ser apagado no Long Rest)
    pub fn is_persistent_homebrew(&self) -> bool {
        matches!(self, Condition::Custom(tag) if is_persistent_homebrew_tag(tag))
    }

    /// Converte uma tag textual (EN/PT) em uma variante tipada de `Condition`
    pub fn from_tag(tag: &str) -> Condition {
        let trimmed = tag.trim();
        let low = trimmed.to_lowercase();
        if let Some(rest) = low.strip_prefix("exhaustion") {
            let suffix = rest.trim_start_matches(|c: char| c == ':' || c == ' ' || c == '_');
            if suffix.is_empty() || suffix.chars().all(|c| c.is_ascii_digit()) {
                let level = suffix.parse::<u8>().unwrap_or(1).clamp(1, 6);
                return Condition::Exhaustion(level);
            }
        }
        match low.as_str() {
            "blinded" | "cego" | "cega" => Condition::Blinded,
            "charmed" | "enfeitiçado" | "enfeiticado" | "enfeitiçada" | "enfeiticada" => {
                Condition::Charmed
            }
            "deafened" | "surdo" | "surda" => Condition::Deafened,
            "frightened" | "amedrontado" | "amedrontada" => Condition::Frightened,
            "grappled" | "agarrado" | "agarrada" => Condition::Grappled,
            "incapacitated" | "incapacitado" | "incapacitada" => Condition::Incapacitated,
            "invisible" | "invisível" | "invisivel" => Condition::Invisible,
            "paralyzed" | "paralisado" | "paralisada" => Condition::Paralyzed,
            "petrified" | "petrificado" | "petrificada" => Condition::Petrified,
            "poisoned" | "envenenado" | "envenenada" => Condition::Poisoned,
            "prone" | "caído" | "caido" | "caída" | "caida" => Condition::Prone,
            "restrained" | "impedido" | "impedida" | "contido" | "contida" => Condition::Restrained,
            "stunned" | "atordoado" | "atordoada" => Condition::Stunned,
            "unconscious" | "inconsciente" => Condition::Unconscious,
            "diseased" | "doente" => Condition::Diseased,
            "madness" | "loucura" => Condition::Madness,
            "berserk" => Condition::Berserk,
            "surprised" | "surpreso" | "surpresa" => Condition::Surprised,
            _ => Condition::Custom(trimmed.to_string()),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_custom_condition_and_persistent_homebrew_tags() {
        assert!(is_persistent_homebrew_tag("Maldição de Shagrilá"));
        assert!(is_persistent_homebrew_tag("Homebrew: Marca Sombria"));
        assert!(is_persistent_homebrew_tag("Aura de Pavor"));
        assert!(is_persistent_homebrew_tag("Bênção Ancestral"));
        assert!(is_persistent_homebrew_tag("Selo de Sangue"));
        assert!(is_persistent_homebrew_tag("Dívida Ancestral"));
        assert!(is_persistent_homebrew_tag("Marcado por Shagrilá"));
        assert!(is_persistent_homebrew_tag("Homebrew: Pacto"));
        assert!(is_persistent_homebrew_tag("Exhaustion Curse"));

        assert!(!is_persistent_homebrew_tag(""));
        assert!(!is_persistent_homebrew_tag("TempHP:10"));
        assert!(!is_persistent_homebrew_tag("Temp_HP:5"));
        assert!(!is_persistent_homebrew_tag("Concentrating:Bless"));
        assert!(!is_persistent_homebrew_tag("Concentrating: Maldição de Shagrilá"));
        assert!(!is_persistent_homebrew_tag("Raging"));
        assert!(!is_persistent_homebrew_tag("Fúria"));
        assert!(!is_persistent_homebrew_tag("Disengaging"));
        assert!(!is_persistent_homebrew_tag("Dodging"));
        assert!(!is_persistent_homebrew_tag("BonusSpellCast"));
        assert!(!is_persistent_homebrew_tag("Helped"));
        assert!(!is_persistent_homebrew_tag("Recovered"));
        assert!(!is_persistent_homebrew_tag("Dead"));
        assert!(!is_persistent_homebrew_tag("Dying"));
        assert!(!is_persistent_homebrew_tag("FrightenedOf:Dragão"));
        assert!(!is_persistent_homebrew_tag("Prone"));
        assert!(!is_persistent_homebrew_tag("Incapacitado"));
        assert!(!is_persistent_homebrew_tag("Caído"));
        assert!(!is_persistent_homebrew_tag("Petrified"));
        assert!(!is_persistent_homebrew_tag("Exhaustion"));
        assert!(!is_persistent_homebrew_tag("Exhaustion:2"));

        let c = Condition::from_tag("Maldição do Dragão");
        assert!(matches!(c, Condition::Custom(_)));
        assert!(c.is_persistent_homebrew());

        assert!(Condition::from_tag("Selo de Sangue").is_persistent_homebrew());
        assert!(!Condition::from_tag("Dodging").is_persistent_homebrew());
        assert!(!Condition::from_tag("Incapacitado").is_persistent_homebrew());

        assert_eq!(Condition::from_tag("Incapacitado"), Condition::Incapacitated);
        assert_eq!(Condition::from_tag("petrified"), Condition::Petrified);
        assert_eq!(Condition::from_tag("Exhaustion:2"), Condition::Exhaustion(2));
        assert!(matches!(
            Condition::from_tag("Exhaustion Curse"),
            Condition::Custom(_)
        ));
        assert!(Condition::Grappled.is_immobilizing());
        assert!(Condition::Petrified.is_immobilizing());
        assert!(!Condition::Prone.is_immobilizing());
    }
}
