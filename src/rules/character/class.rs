use super::attributes::Ability;
use super::multiclass::multiclass_spell_slots_table;
use crate::rules::spells::spellcaster::SpellSlots;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Bônus de proficiência SRD 5.1 (nível 1–20): +2..+6
pub fn srd_proficiency_bonus(level: u8) -> i32 {
    2 + ((level.clamp(1, 20) as i32 - 1) / 4)
}

/// Retorna `(slot_count, slot_level)` de Magia de Pacto (Pact Magic) para Bruxo (Warlock) níveis 1–20.
pub fn srd_pact_magic_for_warlock(level: u8) -> (u8, u8) {
    match level.min(20) {
        0 => (0, 0),
        1 => (1, 1),
        2 => (2, 1),
        3 | 4 => (2, 2),
        5 | 6 => (2, 3),
        7 | 8 => (2, 4),
        9 | 10 => (2, 5),
        11..=16 => (3, 5),
        _ => (4, 5),
    }
}

/// Retorna um mapa `círculo -> quantidade de espaços` segundo a tabela SRD 5.1 para uma classe única (nível 1–20).
pub fn srd_spell_slots_for_class(class_name: &str, level: u8) -> HashMap<u8, u8> {
    let cls = class_name.trim().to_ascii_lowercase();
    let lvl = level.min(20);
    let mut map = HashMap::new();
    if lvl == 0 {
        return map;
    }

    match cls.as_str() {
        "wizard" | "cleric" | "druid" | "bard" | "sorcerer" => {
            if let Some(table) = multiclass_spell_slots_table(lvl) {
                for (idx, s) in table.slots.iter().enumerate() {
                    if s.max > 0 {
                        map.insert((idx + 1) as u8, s.max);
                    }
                }
            }
        }
        "paladin" | "ranger" => {
            if lvl >= 2 {
                let effective = (lvl + 1) / 2;
                if let Some(table) = multiclass_spell_slots_table(effective) {
                    for (idx, s) in table.slots.iter().take(5).enumerate() {
                        if s.max > 0 {
                            map.insert((idx + 1) as u8, s.max);
                        }
                    }
                }
            }
        }
        "warlock" => {
            let (count, slot_lvl) = srd_pact_magic_for_warlock(lvl);
            if count > 0 && slot_lvl > 0 {
                map.insert(slot_lvl, count);
            }
        }
        _ => {}
    }

    map
}

/// Retorna `Option<SpellSlots>` para conjuradores padrão (não-Bruxo) em classe única.
pub fn srd_spell_slots_struct_for_class(class_name: &str, level: u8) -> Option<SpellSlots> {
    let cls = class_name.trim().to_ascii_lowercase();
    let lvl = level.min(20);
    if lvl == 0 {
        return None;
    }
    match cls.as_str() {
        "wizard" | "cleric" | "druid" | "bard" | "sorcerer" => multiclass_spell_slots_table(lvl),
        "paladin" | "ranger" => {
            if lvl < 2 {
                None
            } else {
                multiclass_spell_slots_table((lvl + 1) / 2)
            }
        }
        _ => None,
    }
}

/// Multiplicador de dados/feixes de Truque (Cantrip) por nível total do personagem (1/5/11/17).
pub fn srd_cantrip_dice(level: u8) -> u8 {
    match level {
        0..=4 => 1,
        5..=10 => 2,
        11..=16 => 3,
        _ => 4,
    }
}

/// Bônus de dano da Fúria (Rage) de Bárbaro por nível da classe.
pub fn srd_rage_bonus(level: u8) -> i32 {
    match level {
        0..=8 => 2,
        9..=15 => 3,
        _ => 4,
    }
}

/// Usos de Fúria por descanso longo (20+ = u8::MAX simbolizando ilimitado).
pub fn srd_rage_uses(level: u8) -> u8 {
    match level {
        0 => 0,
        1..=2 => 2,
        3..=5 => 3,
        6..=11 => 4,
        12..=16 => 5,
        17..=19 => 6,
        _ => u8::MAX,
    }
}

pub fn is_rage_unlimited(level: u8) -> bool {
    level >= 20
}

/// Dado de Artes Marciais do Monge (d4/d6/d8/d10).
pub fn srd_martial_arts_die(level: u8) -> u8 {
    match level {
        0..=4 => 4,
        5..=10 => 6,
        11..=16 => 8,
        _ => 10,
    }
}

/// Dado de Inspiração Bárdica (d6/d8/d10/d12).
pub fn srd_bardic_inspiration_die(level: u8) -> u8 {
    match level {
        0..=4 => 6,
        5..=9 => 8,
        10..=14 => 10,
        _ => 12,
    }
}

/// Quantidade de dados (d6) de Ataque Furtivo do Ladino (1d6..10d6).
pub fn srd_sneak_attack_dice(rogue_level: u8) -> u8 {
    if rogue_level == 0 {
        0
    } else {
        (rogue_level.min(20) + 1) / 2
    }
}

/// Quantidade de ataques por Ação de Ataque segundo a classe e nível na classe.
pub fn srd_extra_attacks(class_name: &str, class_level: u8) -> u8 {
    match class_name.trim().to_ascii_lowercase().as_str() {
        "fighter" => {
            if class_level >= 20 {
                4
            } else if class_level >= 11 {
                3
            } else if class_level >= 5 {
                2
            } else {
                1
            }
        }
        "barbarian" | "paladin" | "ranger" | "monk" => {
            if class_level >= 5 {
                2
            } else {
                1
            }
        }
        _ => 1,
    }
}

/// Níveis que concedem Aumento no Valor de Habilidade (ASI) por classe.
pub fn srd_asi_levels(class_name: &str) -> &'static [u8] {
    match class_name.trim().to_ascii_lowercase().as_str() {
        "fighter" => &[4, 6, 8, 12, 14, 16, 19],
        "rogue" => &[4, 8, 10, 12, 16, 19],
        _ => &[4, 8, 12, 16, 19],
    }
}

/// Dado de Vida da classe (Hit Dice)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum HitDice {
    D6 = 6,
    D8 = 8,
    D10 = 10,
    D12 = 12,
}

/// Interface genérica que toda classe deve implementar
pub trait CharacterClass {
    fn get_name(&self) -> &str;
    fn get_hit_dice(&self) -> HitDice;
    fn get_primary_abilities(&self) -> Vec<Ability>;
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability>;
    fn get_class_features_summary(&self, level: u8) -> Vec<String>;
}

/// Estrutura Fixa: Bárbaro
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Barbarian;

impl CharacterClass for Barbarian {
    fn get_name(&self) -> &str {
        "Barbarian"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D12
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Strength]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Strength, Ability::Constitution]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Fúria (Rage)".to_string(),
            "Defesa sem Armadura (10 + Mod. DES + Mod. CON)".to_string(),
        ];
        if lvl >= 2 {
            features.push("Ataque Descuidado (Reckless Attack)".to_string());
            features.push("Sentido de Perigo (Danger Sense)".to_string());
        }
        if lvl >= 3 {
            features.push("Caminho Primitivo (Primal Path)".to_string());
        }
        for &asi in srd_asi_levels("barbarian") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 5 {
            features.push("Ataque Extra (2x)".to_string());
            features.push("Movimento Rápido (+10 ft)".to_string());
        }
        if lvl >= 7 {
            features.push("Instinto Feral (Feral Instinct)".to_string());
        }
        if lvl >= 9 {
            let brutal = if lvl >= 17 { 3 } else if lvl >= 13 { 2 } else { 1 };
            features.push(format!("Crítico Brutal (+{} dados)", brutal));
        }
        if lvl >= 11 {
            features.push("Fúria Implacável (Relentless Rage)".to_string());
        }
        if lvl >= 15 {
            features.push("Fúria Persistente (Persistent Rage)".to_string());
        }
        if lvl >= 18 {
            features.push("Força Indomável (Indomitable Might)".to_string());
        }
        if lvl >= 20 {
            features.push("Campeão Primitivo (+4 FOR/CON até 24, Fúria ilimitada)".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Guerreiro
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Fighter;

impl CharacterClass for Fighter {
    fn get_name(&self) -> &str {
        "Fighter"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D10
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Strength, Ability::Dexterity]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Strength, Ability::Constitution]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Estilo de Luta (Fighting Style)".to_string(),
            "Retomada de Fôlego (Second Wind - Cura 1d10 + Nível)".to_string(),
        ];
        if lvl >= 2 {
            features.push(if lvl >= 17 {
                "Surto de Ação (Action Surge 2x)".to_string()
            } else {
                "Surto de Ação (Action Surge)".to_string()
            });
        }
        if lvl >= 3 {
            features.push("Arquétipo Marcial (Martial Archetype)".to_string());
        }
        for &asi in srd_asi_levels("fighter") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 5 {
            let attacks = srd_extra_attacks("fighter", lvl);
            features.push(format!("Ataque Extra ({}x)", attacks));
        }
        if lvl >= 9 {
            let indom = if lvl >= 17 { 3 } else if lvl >= 13 { 2 } else { 1 };
            features.push(format!("Indomável (Indomitable {}x)", indom));
        }
        features
    }
}

/// Estrutura Fixa: Monge
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Monk;

impl CharacterClass for Monk {
    fn get_name(&self) -> &str {
        "Monk"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D8
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Dexterity, Ability::Wisdom]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Strength, Ability::Dexterity]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Defesa sem Armadura (10 + Mod. DES + Mod. SAB)".to_string(),
            format!("Artes Marciais (Martial Arts d{})", srd_martial_arts_die(lvl)),
        ];
        if lvl >= 2 {
            features.push(format!("Ki ({} pontos)", lvl));
            features.push("Movimento sem Armadura (Unarmored Movement)".to_string());
        }
        if lvl >= 3 {
            features.push("Tradição Monástica (Monastic Tradition)".to_string());
            features.push("Desviar Projéteis (Deflect Missiles)".to_string());
        }
        if lvl >= 4 {
            features.push("Queda Lenta (Slow Fall)".to_string());
        }
        for &asi in srd_asi_levels("monk") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 5 {
            features.push("Ataque Extra (2x)".to_string());
            features.push("Golpe Atordoante (Stunning Strike)".to_string());
        }
        if lvl >= 6 {
            features.push("Golpes Potencializados por Ki (Ki-Empowered Strikes)".to_string());
        }
        if lvl >= 7 {
            features.push("Evasão (Evasion)".to_string());
            features.push("Quietude Mental (Stillness of Mind)".to_string());
        }
        if lvl >= 10 {
            features.push("Pureza Corporal (Purity of Body)".to_string());
        }
        if lvl >= 14 {
            features.push("Alma de Diamante (Diamond Soul - Proficiência em todas as salvaguardas)".to_string());
        }
        if lvl >= 15 {
            features.push("Corpo Atemporal (Timeless Body)".to_string());
        }
        if lvl >= 18 {
            features.push("Corpo Vazio (Empty Body)".to_string());
        }
        if lvl >= 20 {
            features.push("Eu Perfeito (Perfect Self)".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Ladino
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Rogue;

impl CharacterClass for Rogue {
    fn get_name(&self) -> &str {
        "Rogue"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D8
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Dexterity]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Dexterity, Ability::Intelligence]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Especialização (Expertise)".to_string(),
            format!("Ataque Furtivo (Sneak Attack {}d6)", srd_sneak_attack_dice(lvl)),
            "Gíria de Ladrão (Thieves' Cant)".to_string(),
        ];
        if lvl >= 2 {
            features.push("Ação Ardilosa (Cunning Action)".to_string());
        }
        if lvl >= 3 {
            features.push("Arquétipo de Ladino (Roguish Archetype)".to_string());
        }
        for &asi in srd_asi_levels("rogue") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 5 {
            features.push("Esquiva Sobrenatural (Uncanny Dodge)".to_string());
        }
        if lvl >= 6 {
            features.push("Especialização (2 perícias extras)".to_string());
        }
        if lvl >= 7 {
            features.push("Evasão (Evasion)".to_string());
        }
        if lvl >= 11 {
            features.push("Talento Confiável (Reliable Talent)".to_string());
        }
        if lvl >= 14 {
            features.push("Sentido às Cegas (Blindsense)".to_string());
        }
        if lvl >= 15 {
            features.push("Mente Escorregadia (Slippery Mind - Salvaguarda SAB)".to_string());
        }
        if lvl >= 18 {
            features.push("Elusivo (Elusive)".to_string());
        }
        if lvl >= 20 {
            features.push("Golpe de Sorte (Stroke of Luck)".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Clérigo
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cleric;

impl CharacterClass for Cleric {
    fn get_name(&self) -> &str {
        "Cleric"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D8
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Wisdom]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Wisdom, Ability::Charisma]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Conjuração Divina (Spellcasting)".to_string(),
            "Domínio Divino (Divine Domain)".to_string(),
        ];
        if lvl >= 2 {
            let cd = if lvl >= 18 { 3 } else if lvl >= 6 { 2 } else { 1 };
            features.push(format!("Canalizar Divindade (Channel Divinity {}x)", cd));
        }
        for &asi in srd_asi_levels("cleric") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 5 {
            let cr = if lvl >= 17 {
                "4"
            } else if lvl >= 14 {
                "3"
            } else if lvl >= 11 {
                "2"
            } else if lvl >= 8 {
                "1"
            } else {
                "1/2"
            };
            features.push(format!("Destruir Mortos-Vivos (CR {})", cr));
        }
        if lvl >= 10 {
            features.push("Intervenção Divina (Divine Intervention)".to_string());
        }
        if lvl >= 20 {
            features.push("Intervenção Divina Garantida".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Druida
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Druid;

impl CharacterClass for Druid {
    fn get_name(&self) -> &str {
        "Druid"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D8
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Wisdom]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Intelligence, Ability::Wisdom]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Druídico (Druidic)".to_string(),
            "Conjuração da Natureza (Spellcasting)".to_string(),
        ];
        if lvl >= 2 {
            features.push("Forma Selvagem (Wild Shape)".to_string());
            features.push("Círculo Druídico (Druid Circle)".to_string());
        }
        for &asi in srd_asi_levels("druid") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 18 {
            features.push("Corpo Atemporal (Timeless Body)".to_string());
            features.push("Magias da Besta (Beast Spells)".to_string());
        }
        if lvl >= 20 {
            features.push("Arquidruida (Archdruid - Wild Shape ilimitado)".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Feiticeiro
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Sorcerer;

impl CharacterClass for Sorcerer {
    fn get_name(&self) -> &str {
        "Sorcerer"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D6
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Charisma]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Constitution, Ability::Charisma]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Conjuração Inata (Spellcasting)".to_string(),
            "Origem Feiticeira (Sorcerous Origin)".to_string(),
        ];
        if lvl >= 2 {
            features.push("Fonte de Magia & Pontos de Feitiçaria (Font of Magic)".to_string());
        }
        if lvl >= 3 {
            features.push("Metamagia (Metamagic)".to_string());
        }
        for &asi in srd_asi_levels("sorcerer") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 20 {
            features.push("Restauração Feiticeira (Sorcerous Restoration - +4 SP/descanso curto)".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Bardo
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bard;

impl CharacterClass for Bard {
    fn get_name(&self) -> &str {
        "Bard"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D8
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Charisma]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Dexterity, Ability::Charisma]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Conjuração Bárdica (Spellcasting)".to_string(),
            format!("Inspiração Bárdica (Bardic Inspiration d{})", srd_bardic_inspiration_die(lvl)),
        ];
        if lvl >= 2 {
            features.push("Pau pra Toda Obra (Jack of All Trades)".to_string());
            features.push("Canção de Descanso (Song of Rest)".to_string());
        }
        if lvl >= 3 {
            features.push("Colégio Bárdico (Bard College)".to_string());
            features.push("Especialização (Expertise)".to_string());
        }
        for &asi in srd_asi_levels("bard") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 5 {
            features.push("Fonte de Inspiração (descanso curto)".to_string());
        }
        if lvl >= 6 {
            features.push("Contraencanto (Countercharm)".to_string());
        }
        if lvl >= 10 {
            features.push("Segredos Mágicos (Magical Secrets nv.10)".to_string());
        }
        if lvl >= 14 {
            features.push("Segredos Mágicos (Magical Secrets nv.14)".to_string());
        }
        if lvl >= 18 {
            features.push("Segredos Mágicos (Magical Secrets nv.18)".to_string());
        }
        if lvl >= 20 {
            features.push("Inspiração Superior (Superior Inspiration)".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Paladino
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Paladin;

impl CharacterClass for Paladin {
    fn get_name(&self) -> &str {
        "Paladin"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D10
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Strength, Ability::Charisma]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Wisdom, Ability::Charisma]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Sentido Divino (Divine Sense)".to_string(),
            format!("Imposição de Mãos (Lay on Hands {} PV)", 5 * lvl as u16),
        ];
        if lvl >= 2 {
            features.push("Estilo de Luta (Fighting Style)".to_string());
            features.push("Conjuração (Spellcasting)".to_string());
            features.push("Destruição Divina (Divine Smite)".to_string());
        }
        if lvl >= 3 {
            features.push("Juramento Sagrado (Sacred Oath)".to_string());
            features.push("Saúde Divina (Divine Health)".to_string());
        }
        for &asi in srd_asi_levels("paladin") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 5 {
            features.push("Ataque Extra (2x)".to_string());
        }
        if lvl >= 6 {
            features.push("Aura de Proteção (+CAR em salvaguardas)".to_string());
        }
        if lvl >= 10 {
            features.push("Aura de Coragem (Aura of Courage)".to_string());
        }
        if lvl >= 11 {
            features.push("Destruição Divina Aprimorada (+1d8 radiante)".to_string());
        }
        if lvl >= 14 {
            features.push("Toque Purificador (Cleansing Touch)".to_string());
        }
        if lvl >= 18 {
            features.push("Auras Expandidas (30 ft)".to_string());
        }
        if lvl >= 20 {
            features.push("Avatar do Juramento (Capstone)".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Patrulheiro (Ranger)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Ranger;

impl CharacterClass for Ranger {
    fn get_name(&self) -> &str {
        "Ranger"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D10
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Dexterity, Ability::Wisdom]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Strength, Ability::Dexterity]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Inimigo Favorito (Favored Enemy)".to_string(),
            "Explorador Natural (Natural Explorer)".to_string(),
        ];
        if lvl >= 2 {
            features.push("Estilo de Luta (Fighting Style)".to_string());
            features.push("Conjuração (Spellcasting)".to_string());
        }
        if lvl >= 3 {
            features.push("Arquétipo de Patrulheiro (Ranger Archetype)".to_string());
            features.push("Consciência Primitiva (Primeval Awareness)".to_string());
        }
        for &asi in srd_asi_levels("ranger") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 5 {
            features.push("Ataque Extra (2x)".to_string());
        }
        if lvl >= 8 {
            features.push("Passo na Terra (Land's Stride)".to_string());
        }
        if lvl >= 10 {
            features.push("Esconder-se à Vista (Hide in Plain Sight)".to_string());
        }
        if lvl >= 14 {
            features.push("Desaparecer (Vanish)".to_string());
        }
        if lvl >= 18 {
            features.push("Sentidos Ferais (Feral Senses)".to_string());
        }
        if lvl >= 20 {
            features.push("Matador de Inimigos (Foe Slayer)".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Bruxo (Warlock)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Warlock;

impl CharacterClass for Warlock {
    fn get_name(&self) -> &str {
        "Warlock"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D8
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Charisma]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Wisdom, Ability::Charisma]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Patrono Ultramundano (Otherworldly Patron)".to_string(),
            "Magia de Pacto (Pact Magic)".to_string(),
        ];
        if lvl >= 2 {
            features.push("Invocações Místicas (Eldritch Invocations)".to_string());
        }
        if lvl >= 3 {
            features.push("Dádiva do Pacto (Pact Boon)".to_string());
        }
        for &asi in srd_asi_levels("warlock") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 11 {
            features.push("Arcano Místico (Mystic Arcanum 6º)".to_string());
        }
        if lvl >= 13 {
            features.push("Arcano Místico (Mystic Arcanum 7º)".to_string());
        }
        if lvl >= 15 {
            features.push("Arcano Místico (Mystic Arcanum 8º)".to_string());
        }
        if lvl >= 17 {
            features.push("Arcano Místico (Mystic Arcanum 9º)".to_string());
        }
        if lvl >= 20 {
            features.push("Mestre Místico (Eldritch Master)".to_string());
        }
        features
    }
}

/// Estrutura Fixa: Mago
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Wizard;

impl CharacterClass for Wizard {
    fn get_name(&self) -> &str {
        "Wizard"
    }
    fn get_hit_dice(&self) -> HitDice {
        HitDice::D6
    }
    fn get_primary_abilities(&self) -> Vec<Ability> {
        vec![Ability::Intelligence]
    }
    fn get_saving_throw_proficiencies(&self) -> Vec<Ability> {
        vec![Ability::Intelligence, Ability::Wisdom]
    }
    fn get_class_features_summary(&self, level: u8) -> Vec<String> {
        let lvl = level.clamp(1, 20);
        let mut features = vec![
            "Conjuração Arcana (Spellcasting)".to_string(),
            "Recuperação Arcana (Arcane Recovery)".to_string(),
        ];
        if lvl >= 2 {
            features.push("Tradição Arcana (Arcane Tradition)".to_string());
        }
        for &asi in srd_asi_levels("wizard") {
            if lvl >= asi {
                features.push(format!("Aumento no Valor de Habilidade (ASI nv.{})", asi));
            }
        }
        if lvl >= 18 {
            features.push("Maestria em Magias (Spell Mastery)".to_string());
        }
        if lvl >= 20 {
            features.push("Magias Assinadas (Signature Spells)".to_string());
        }
        features
    }
}

/// A Variante Única de Classe (Abrange todas as 12 Classes Oficiais do SRD 5.1)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ClassVariant {
    Barbarian(Barbarian),
    Bard(Bard),
    Cleric(Cleric),
    Druid(Druid),
    Fighter(Fighter),
    Monk(Monk),
    Paladin(Paladin),
    Ranger(Ranger),
    Rogue(Rogue),
    Sorcerer(Sorcerer),
    Warlock(Warlock),
    Wizard(Wizard),
}

impl ClassVariant {
    pub fn as_trait(&self) -> &dyn CharacterClass {
        match self {
            ClassVariant::Barbarian(b) => b,
            ClassVariant::Bard(bd) => bd,
            ClassVariant::Cleric(c) => c,
            ClassVariant::Druid(d) => d,
            ClassVariant::Fighter(f) => f,
            ClassVariant::Monk(m) => m,
            ClassVariant::Paladin(p) => p,
            ClassVariant::Ranger(rg) => rg,
            ClassVariant::Rogue(r) => r,
            ClassVariant::Sorcerer(s) => s,
            ClassVariant::Warlock(w) => w,
            ClassVariant::Wizard(wz) => wz,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_all_12_srd_classes() {
        let classes = vec![
            ClassVariant::Barbarian(Barbarian),
            ClassVariant::Bard(Bard),
            ClassVariant::Cleric(Cleric),
            ClassVariant::Druid(Druid),
            ClassVariant::Fighter(Fighter),
            ClassVariant::Monk(Monk),
            ClassVariant::Paladin(Paladin),
            ClassVariant::Ranger(Ranger),
            ClassVariant::Rogue(Rogue),
            ClassVariant::Sorcerer(Sorcerer),
            ClassVariant::Warlock(Warlock),
            ClassVariant::Wizard(Wizard),
        ];

        assert_eq!(classes.len(), 12);

        // Testa Bárbaro
        assert_eq!(classes[0].as_trait().get_name(), "Barbarian");
        assert_eq!(classes[0].as_trait().get_hit_dice(), HitDice::D12);

        // Testa Bardo
        assert_eq!(classes[1].as_trait().get_name(), "Bard");
        assert_eq!(classes[1].as_trait().get_hit_dice(), HitDice::D8);

        // Testa Paladino
        assert_eq!(classes[6].as_trait().get_name(), "Paladin");
        assert_eq!(classes[6].as_trait().get_hit_dice(), HitDice::D10);

        // Testa Mago
        assert_eq!(classes[11].as_trait().get_name(), "Wizard");
        assert_eq!(classes[11].as_trait().get_hit_dice(), HitDice::D6);

        // Todos possuem marcos de nível 20
        for cls in &classes {
            let l1 = cls.as_trait().get_class_features_summary(1);
            let l20 = cls.as_trait().get_class_features_summary(20);
            assert!(l20.len() > l1.len(), "Class {} should gain features up to L20", cls.as_trait().get_name());
        }
    }

    #[test]
    fn test_srd_progression_helpers() {
        assert_eq!(srd_proficiency_bonus(1), 2);
        assert_eq!(srd_proficiency_bonus(5), 3);
        assert_eq!(srd_proficiency_bonus(9), 4);
        assert_eq!(srd_proficiency_bonus(13), 5);
        assert_eq!(srd_proficiency_bonus(17), 6);
        assert_eq!(srd_proficiency_bonus(20), 6);

        assert_eq!(srd_pact_magic_for_warlock(1), (1, 1));
        assert_eq!(srd_pact_magic_for_warlock(5), (2, 3));
        assert_eq!(srd_pact_magic_for_warlock(11), (3, 5));
        assert_eq!(srd_pact_magic_for_warlock(20), (4, 5));

        let wiz20 = srd_spell_slots_for_class("Wizard", 20);
        assert_eq!(wiz20.get(&1), Some(&4));
        assert_eq!(wiz20.get(&9), Some(&1));

        assert!(srd_spell_slots_for_class("Paladin", 1).is_empty());
        let pal20 = srd_spell_slots_for_class("Paladin", 20);
        assert_eq!(pal20.get(&5), Some(&2));
        assert_eq!(pal20.get(&6), None);

        assert_eq!(srd_cantrip_dice(1), 1);
        assert_eq!(srd_cantrip_dice(5), 2);
        assert_eq!(srd_cantrip_dice(11), 3);
        assert_eq!(srd_cantrip_dice(17), 4);

        assert_eq!(srd_extra_attacks("Fighter", 20), 4);
        assert_eq!(srd_extra_attacks("Barbarian", 5), 2);
        assert_eq!(srd_sneak_attack_dice(20), 10);
        assert_eq!(srd_rage_uses(20), u8::MAX);
        assert_eq!(srd_rage_bonus(16), 4);
        assert_eq!(srd_martial_arts_die(17), 10);
        assert_eq!(srd_bardic_inspiration_die(15), 12);
    }

    #[test]
    fn test_l2_l3_feature_summary_gating() {
        let cleric_l1 = Cleric.get_class_features_summary(1).join(" | ");
        let cleric_l2 = Cleric.get_class_features_summary(2).join(" | ");
        assert!(!cleric_l1.contains("Channel Divinity"));
        assert!(cleric_l2.contains("Channel Divinity"));

        let druid_l1 = Druid.get_class_features_summary(1).join(" | ");
        let druid_l2 = Druid.get_class_features_summary(2).join(" | ");
        assert!(!druid_l1.contains("Wild Shape"));
        assert!(druid_l2.contains("Wild Shape"));

        let sorc_l1 = Sorcerer.get_class_features_summary(1).join(" | ");
        let sorc_l2 = Sorcerer.get_class_features_summary(2).join(" | ");
        let sorc_l3 = Sorcerer.get_class_features_summary(3).join(" | ");
        assert!(!sorc_l1.contains("Font of Magic"));
        assert!(!sorc_l1.contains("Metamagic"));
        assert!(sorc_l2.contains("Font of Magic"));
        assert!(!sorc_l2.contains("Metamagic"));
        assert!(sorc_l3.contains("Metamagic"));

        let bard_l1 = Bard.get_class_features_summary(1).join(" | ");
        let bard_l2 = Bard.get_class_features_summary(2).join(" | ");
        assert!(!bard_l1.contains("Jack of All Trades"));
        assert!(bard_l2.contains("Jack of All Trades"));

        let pal_l1 = Paladin.get_class_features_summary(1).join(" | ");
        let pal_l2 = Paladin.get_class_features_summary(2).join(" | ");
        assert!(!pal_l1.contains("Divine Smite"));
        assert!(pal_l2.contains("Divine Smite"));

        let ran_l1 = Ranger.get_class_features_summary(1).join(" | ");
        let ran_l2 = Ranger.get_class_features_summary(2).join(" | ");
        assert!(!ran_l1.contains("Fighting Style"));
        assert!(ran_l2.contains("Fighting Style"));

        let lock_l1 = Warlock.get_class_features_summary(1).join(" | ");
        let lock_l2 = Warlock.get_class_features_summary(2).join(" | ");
        assert!(!lock_l1.contains("Eldritch Invocations"));
        assert!(lock_l2.contains("Eldritch Invocations"));
    }
}
