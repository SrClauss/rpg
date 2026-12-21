use crate::dice::DiceMode;
use crate::narrative::living_scene::{ActionsBudget, LivingScene, TurnParticipant};
use crate::rules::adventuring::{
    calculate_fall_damage, calculate_high_jump_feet, calculate_long_jump_feet,
    max_breath_duration_minutes, suffocation_rounds_remaining, Restable,
};
use crate::rules::character::active_effects::{ActiveEffect, AppliedEffect, DurationType};
use crate::rules::character::attributes::{Ability, AbilityScores};
use crate::rules::character::background::create_acolyte;
use crate::rules::character::class::{ClassVariant, Fighter, Rogue, Wizard};
use crate::rules::character::entity::Entity;
use crate::rules::character::race::{Dwarf, Elf, Halfling, Human, RaceVariant, Size, Tiefling};
use crate::rules::checks::{get_passive_score, roll_ability_check, roll_saving_throw};
use crate::rules::combat::attack::{resolve_attack, DamageAffinity};
use crate::rules::combat::cover::Cover;
use crate::rules::combat::death::{apply_damage_with_instant_death_check, DeathSaveState};
use crate::rules::conditions::Condition;
use crate::rules::equipment::armor::{
    create_breastplate, create_plate_armor, create_scale_mail, create_shield,
};
use crate::rules::equipment::weapons::{
    create_dagger, create_greataxe, create_heavy_crossbow, create_longsword, DamageType, Weapon,
    WeaponCategory, WeaponProperty,
};
use crate::rules::resolver::RulesResolver;
use crate::rules::spells::spellcaster::{ActiveConcentration, SpellSlots};
use crate::state::CampaignState;
use serde_json::json;

fn make_entity(race: RaceVariant, class: ClassVariant, scores: AbilityScores) -> Entity {
    Entity::new("Tester", scores, class, race, create_acolyte())
}

#[test]
fn test_03_darkvision_races() {
    let elf = make_entity(RaceVariant::Elf(Elf), ClassVariant::Rogue(Rogue), AbilityScores::new(10, 14, 12, 10, 10, 10));
    let dwarf = make_entity(RaceVariant::Dwarf(Dwarf), ClassVariant::Fighter(Fighter), AbilityScores::new(14, 10, 14, 10, 10, 10));
    let tiefling = make_entity(RaceVariant::Tiefling(Tiefling), ClassVariant::Wizard(Wizard), AbilityScores::new(8, 12, 12, 14, 10, 14));
    let human = make_entity(RaceVariant::Human(Human), ClassVariant::Fighter(Fighter), AbilityScores::new(14, 12, 12, 10, 10, 10));

    assert!(elf.has_darkvision());
    assert!(dwarf.has_darkvision());
    assert!(tiefling.has_darkvision());
    assert!(!human.has_darkvision());
}

#[test]
fn test_06_07_08_armor_dex_cap_stealth_and_shield() {
    let mut hero = make_entity(
        RaceVariant::Elf(Elf),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(16, 18, 14, 10, 10, 10), // Elf +2 DEX => 20 DEX (+5 mod)
    );

    // Medium armor Breastplate: base 14 + min(DEX +5, 2) = 16
    let breastplate = create_breastplate();
    assert!(!breastplate.stealth_disadvantage);
    hero.equipped_armor = Some(breastplate);
    assert_eq!(hero.get_armor_class(), 16);

    // Equip shield: +2 AC => 18
    hero.equipped_shield = Some(create_shield());
    assert_eq!(hero.get_armor_class(), 18);

    // Scale Mail & Plate impose Stealth disadvantage
    assert!(create_scale_mail().stealth_disadvantage);
    assert!(create_plate_armor().stealth_disadvantage);
}

#[test]
fn test_09_10_11_12_weapon_properties_and_finesse() {
    let dagger = create_dagger();
    assert!(dagger.has_property(WeaponProperty::Finesse));

    let longsword = create_longsword();
    assert!(longsword.has_property(WeaponProperty::Versatile("1d10".to_string())));

    let greataxe = create_greataxe();
    assert!(greataxe.has_property(WeaponProperty::Heavy));
    let halfling = make_entity(
        RaceVariant::Halfling(Halfling),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(14, 14, 12, 10, 10, 10),
    );
    assert_eq!(halfling.size(), Size::Small);

    let xbow = create_heavy_crossbow();
    assert!(xbow.has_property(WeaponProperty::Loading));
    assert!(xbow
        .properties
        .iter()
        .any(|p| matches!(p, WeaponProperty::Ammunition(_, _))));

    // Finesse uses DEX (+5) over STR (+0)
    let mut rogue = make_entity(
        RaceVariant::Elf(Elf),
        ClassVariant::Rogue(Rogue),
        AbilityScores::new(10, 18, 12, 10, 10, 10), // DEX 20 (+5)
    );
    let mut dummy = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 10, 10, 10, 10, 10),
    );
    let res = resolve_attack(&mut rogue, &mut dummy, &dagger, true, DiceMode::Normal, DamageAffinity::Normal);
    // Attack modifier must be +5 (DEX) + 2 (Prof) = +7
    assert_eq!(res.attack_roll.modifier, 7);
}

#[test]
fn test_17_21_24_passive_perception_adv_cancel_and_saves() {
    let mut hero = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(14, 12, 14, 10, 13, 10), // Human +1 => WIS 14 (+2), CON 15 (+2)
    );

    // Passive perception = 10 + 2 (WIS) + 2 (prof) = 14
    assert_eq!(get_passive_score(&hero, Ability::Wisdom, true, DiceMode::Normal), 14);
    assert_eq!(get_passive_score(&hero, Ability::Wisdom, true, DiceMode::Advantage), 19);
    assert_eq!(get_passive_score(&hero, Ability::Wisdom, true, DiceMode::Disadvantage), 9);

    // Advantage + Disadvantage cancel to Normal (1 rolled die)
    hero.add_effect(AppliedEffect {
        source_name: "Blessing".to_string(),
        effect: ActiveEffect::AdvantageOnAbilityCheck(Ability::Strength),
        duration: DurationType::Instantaneous,
    });
    hero.add_effect(AppliedEffect {
        source_name: "Curse".to_string(),
        effect: ActiveEffect::DisadvantageOnAbilityCheck(Ability::Strength),
        duration: DurationType::Instantaneous,
    });
    let check = roll_ability_check(&hero, Ability::Strength, DiceMode::Normal, Some(10));
    assert_eq!(check.roll_result.rolls.len(), 1);

    // Saving throw proficient CON: +2 CON + 2 Prof = +4
    let save = roll_saving_throw(&hero, Ability::Constitution, true, DiceMode::Normal, Some(10));
    assert_eq!(save.roll_result.modifier, 4);
}

#[test]
fn test_31_32_34_35_36_37_adventuring_jumps_fall_suffocation_and_rests() {
    assert_eq!(calculate_long_jump_feet(16, true), 16);
    assert_eq!(calculate_long_jump_feet(16, false), 8);
    assert_eq!(calculate_high_jump_feet(3, true), 6);
    assert_eq!(calculate_high_jump_feet(3, false), 3);

    // Fall damage: 1d6/10ft (average 3.5/d6), max 20d6 (70 avg), applies Prone >= 10ft
    assert_eq!(calculate_fall_damage(5), (0, false));
    assert_eq!(calculate_fall_damage(30), (10, true));
    assert_eq!(calculate_fall_damage(500), (70, true));

    // Suffocation: 1 + CON mod minutes (min 0.5 min), CON mod rounds (min 1)
    assert_eq!(max_breath_duration_minutes(2), 3.0);
    assert_eq!(max_breath_duration_minutes(-2), 0.5);
    assert_eq!(suffocation_rounds_remaining(2), 2);
    assert_eq!(suffocation_rounds_remaining(0), 1);

    let mut wizard = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Wizard(Wizard),
        AbilityScores::new(8, 14, 13, 15, 10, 10), // CON 14 (+2), max_hp = 6 + 2 = 8
    );
    let mut slots = SpellSlots::new();
    slots.set_slots(1, 2);
    assert!(slots.consume_slot(1));
    assert_eq!(slots.slots[0].current, 1);
    wizard.spell_slots = Some(slots);
    wizard.current_hp = 2;

    // Short rest heals using Hit Die (d6/2 + 1 = 4) + CON (+2) = 6, capped at max_hp 8
    let healed = wizard.short_rest(1).unwrap();
    assert_eq!(healed, 6);
    assert_eq!(wizard.current_hp, 8);

    // Long rest restores HP & all spell slots
    wizard.current_hp = 1;
    wizard.spell_slots.as_mut().unwrap().consume_slot(1);
    wizard.long_rest();
    assert_eq!(wizard.current_hp, wizard.get_max_hp());
    assert_eq!(wizard.spell_slots.as_ref().unwrap().slots[0].current, 2);
}

#[test]
fn test_52_55_melee_reach_and_cover() {
    assert_eq!(Cover::Half.ac_bonus(), 2);
    assert_eq!(Cover::Half.dex_save_bonus(), 2);
    assert_eq!(Cover::ThreeQuarters.ac_bonus(), 5);
    assert_eq!(Cover::ThreeQuarters.dex_save_bonus(), 5);
    assert!(Cover::Total.blocks_direct_target());

    // Melee reach check via RulesResolver: 10ft away fails out_of_range for Longsword, succeeds for Halberd
    let mut camp = CampaignState::with_id_and_room("camp_reach", "RC01");
    let mut scene = LivingScene::new(
        "camp_reach",
        "Arena",
        "Arena",
        1,
        vec![],
        vec![
            TurnParticipant {
                id: "hero_1".to_string(),
                name: "Kaelen".to_string(),
                is_player: true,
                is_hostile: false,
                initiative: 15,
                initiative_roll: 14,
                initiative_modifier: 1,
                current_hp: 40,
                max_hp: 40,
                armor_class: 16,
                is_dead: false,
                actions_budget: ActionsBudget::default(),
                position: Some((10.0, 20.0)),
                token_role: Some("Fighter".to_string()),
                token_image: None,
                sprite_coords: None,
                active_conditions: vec![],
            },
            TurnParticipant {
                id: "enemy_1".to_string(),
                name: "Sentinela".to_string(),
                is_player: false,
                is_hostile: true,
                initiative: 10,
                initiative_roll: 10,
                initiative_modifier: 0,
                current_hp: 30,
                max_hp: 30,
                armor_class: 5,
                is_dead: false,
                actions_budget: ActionsBudget::default(),
                position: Some((20.0, 20.0)), // 10 ft away
                token_role: Some("Inimigo".to_string()),
                token_image: None,
                sprite_coords: None,
                active_conditions: vec![],
            },
        ],
    );

    let sword_payload = json!({
        "action": "attack",
        "actor": "Kaelen",
        "actor_id": "hero_1",
        "action_id": "fighter_longsword_attack",
        "target": "Sentinela",
        "is_spell": false
    });
    let res_sword = RulesResolver::resolve_with_scene(&sword_payload, &mut camp, Some(&mut scene), None);
    assert_eq!(res_sword["status"].as_str(), Some("out_of_range"));

    let halberd_payload = json!({
        "action": "attack",
        "actor": "Kaelen",
        "actor_id": "hero_1",
        "action_id": "fighter_halberd_attack",
        "target": "Sentinela",
        "is_spell": false
    });
    let res_halberd = RulesResolver::resolve_with_scene(&halberd_payload, &mut camp, Some(&mut scene), None);
    assert_eq!(res_halberd["status"].as_str(), Some("success"));
}

#[test]
fn test_72_73_75_79_85_damage_affinities_death_and_conditions() {
    let mut attacker = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(16, 10, 12, 10, 10, 10),
    );
    let mut defender = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 10, 10, 10, 10, 10),
    );
    let fire_blade = Weapon::new(
        "fire_blade",
        "Fire Blade",
        WeaponCategory::MartialMelee,
        "2d6",
        DamageType::Fire,
        0,
        3,
        vec![],
    );

    let res_immune = resolve_attack(&mut attacker, &mut defender, &fire_blade, true, DiceMode::Normal, DamageAffinity::Immune);
    assert_eq!(res_immune.final_damage, 0);

    let res_vuln = resolve_attack(&mut attacker, &mut defender, &fire_blade, true, DiceMode::Normal, DamageAffinity::Vulnerable);
    if res_vuln.is_hit {
        assert_eq!(res_vuln.final_damage, res_vuln.raw_damage * 2);
    }

    // Massive damage instant death: max_hp 10, current_hp 4, damage 14 => excess 10 >= max_hp 10 -> Instant Death!
    let mut victim = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 10, 10, 10, 10, 10),
    );
    victim.current_hp = 4;
    let mut ds = DeathSaveState::new();
    let msg = apply_damage_with_instant_death_check(&mut victim, 14, &mut ds);
    assert!(ds.is_dead, "expected instant death, got: {}", msg);

    assert!(Condition::Paralyzed.is_incapacitating());
    assert!(Condition::Stunned.is_incapacitating());
    assert!(Condition::Unconscious.is_incapacitating());
    assert!(!Condition::Prone.is_incapacitating());
    assert!(!Condition::Blinded.is_incapacitating());
    assert!(!Condition::Poisoned.is_incapacitating());
    assert!(!Condition::Frightened.is_incapacitating());
    assert!(!Condition::Restrained.is_incapacitating());
    assert!(!Condition::Charmed.is_incapacitating());
}

#[test]
fn test_86_93_concentration_check_dc_scales_with_damage() {
    let mut wizard = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Wizard(Wizard),
        AbilityScores::new(8, 14, 14, 16, 10, 10),
    );
    wizard.active_concentration = Some(ActiveConcentration {
        spell_name: "Hold Person".to_string(),
        spell_level: 2,
    });
    // Damage 30 => DC = max(10, 30/2) = 15
    let conc_res = wizard.check_concentration_on_damage(30, false).unwrap();
    assert_eq!(conc_res.dc, Some(15));
}

#[test]
fn test_14_19_20_68_69_adv_disadv_grapple_shove_and_sneak_scaling() {
    let hero = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(16, 12, 14, 10, 10, 10),
    );
    let adv = roll_ability_check(&hero, Ability::Strength, DiceMode::Advantage, Some(10));
    assert_eq!(adv.roll_result.rolls.len(), 2);
    assert_eq!(adv.roll_result.selected_roll, *adv.roll_result.rolls.iter().max().unwrap());

    let disadv = roll_ability_check(&hero, Ability::Strength, DiceMode::Disadvantage, Some(10));
    assert_eq!(disadv.roll_result.rolls.len(), 2);
    assert_eq!(disadv.roll_result.selected_roll, *disadv.roll_result.rolls.iter().min().unwrap());

    // Grapple / Shove contests
    use crate::rules::combat::actions::{resolve_grapple, resolve_shove};
    let att = crate::rules::checks::CheckResult::new(
        crate::dice::RollResult {
            rolls: vec![15],
            selected_roll: 15,
            modifier: 5,
            total: 20,
            is_critical_hit: false,
            is_critical_fail: false,
        },
        None,
    );
    let def = crate::rules::checks::CheckResult::new(
        crate::dice::RollResult {
            rolls: vec![10],
            selected_roll: 10,
            modifier: 2,
            total: 12,
            is_critical_hit: false,
            is_critical_fail: false,
        },
        None,
    );
    assert!(resolve_grapple(att.clone(), def.clone()).is_initiator_winner);
    assert!(resolve_shove(att, def).is_initiator_winner);
}

#[test]
fn test_74_76_77_temp_hp_death_saves_and_damage_at_zero_hp() {
    let mut victim = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 10, 10, 10, 10, 10),
    );
    // Knock to 0 HP (not massive damage)
    let mut ds = DeathSaveState::new();
    let msg1 = apply_damage_with_instant_death_check(&mut victim, 10, &mut ds);
    assert_eq!(victim.current_hp, 0);
    assert!(victim.has_condition(&Condition::Unconscious));
    assert!(!ds.is_dead, "should not instant-die on exact HP: {}", msg1);

    // Taking damage while already at 0 HP adds a death save failure
    let _ = apply_damage_with_instant_death_check(&mut victim, 3, &mut ds);
    assert_eq!(ds.failures, 1);
    let _ = apply_damage_with_instant_death_check(&mut victim, 3, &mut ds);
    assert_eq!(ds.failures, 2);
    let _ = apply_damage_with_instant_death_check(&mut victim, 3, &mut ds);
    assert!(ds.is_dead);
}

#[test]
fn test_86_87_90_sacred_flame_save_and_slot_consumption() {
    use crate::rules::spells::casting::{cast_spell, CastOutcome};
    use crate::rules::spells::registry::SpellRegistry;
    use crate::rules::spells::srd_cantrips::load_cantrips;
    use crate::rules::spells::srd_level1::load_level1_spells;

    let mut reg = SpellRegistry::new();
    load_cantrips(&mut reg);
    load_level1_spells(&mut reg);
    let fire_bolt_spell = SpellRegistry::get_spell("Fire Bolt").unwrap();
    let magic_missile_spell = SpellRegistry::get_spell("Magic Missile").unwrap();

    let mut wizard = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Wizard(Wizard),
        AbilityScores::new(8, 12, 12, 16, 10, 10), // INT 17 (+3)
    );
    let mut slots = SpellSlots::new();
    slots.set_slots(1, 1);
    wizard.spell_slots = Some(slots);

    let mut target = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(14, 10, 12, 10, 10, 10),
    );

    // Cantrip: no slot consumed, Spell Save DC = 8 + 2 (prof) + 3 (INT) = 13
    let cantrip_res = cast_spell(
        &mut wizard,
        Some(&mut target),
        &fire_bolt_spell,
        Ability::Intelligence,
        false,
        DiceMode::Normal,
        DamageAffinity::Normal,
    );
    assert!(!cantrip_res.slot_consumed);
    assert_eq!(cantrip_res.spell_save_dc, 13);

    // Level 1 spell consumes the 1 available slot; second attempt fails with FailedNoSlot
    let mm1 = cast_spell(
        &mut wizard,
        Some(&mut target),
        &magic_missile_spell,
        Ability::Intelligence,
        false,
        DiceMode::Normal,
        DamageAffinity::Normal,
    );
    assert!(mm1.slot_consumed);
    let mm2 = cast_spell(
        &mut wizard,
        Some(&mut target),
        &magic_missile_spell,
        Ability::Intelligence,
        false,
        DiceMode::Normal,
        DamageAffinity::Normal,
    );
    assert!(matches!(mm2.outcome, CastOutcome::FailedNoSlot));

    // Sacred Flame via RulesResolver resolves DEX saving throw
    let mut camp = CampaignState::with_id_and_room("camp_sf", "SF01");
    let mut scene = LivingScene::new(
        "camp_sf",
        "Templo",
        "Templo",
        1,
        vec![],
        vec![
            TurnParticipant {
                id: "cleric_1".to_string(),
                name: "Brom".to_string(),
                is_player: true,
                is_hostile: false,
                initiative: 12,
                initiative_roll: 12,
                initiative_modifier: 0,
                current_hp: 20,
                max_hp: 20,
                armor_class: 16,
                is_dead: false,
                actions_budget: ActionsBudget::default(),
                position: Some((10.0, 10.0)),
                token_role: Some("Cleric".to_string()),
                token_image: None,
                sprite_coords: None,
                active_conditions: vec![],
            },
            TurnParticipant {
                id: "npc_1".to_string(),
                name: "Cultista".to_string(),
                is_player: false,
                is_hostile: true,
                initiative: 10,
                initiative_roll: 10,
                initiative_modifier: 0,
                current_hp: 20,
                max_hp: 20,
                armor_class: 13,
                is_dead: false,
                actions_budget: ActionsBudget::default(),
                position: Some((30.0, 10.0)),
                token_role: Some("Inimigo".to_string()),
                token_image: None,
                sprite_coords: None,
                active_conditions: vec![],
            },
        ],
    );
    let sf_payload = json!({
        "action": "attack",
        "actor": "Brom",
        "actor_id": "cleric_1",
        "action_id": "cleric_sacred_flame",
        "target": "Cultista",
        "is_spell": true
    });
    let sf_res = RulesResolver::resolve_with_scene(&sf_payload, &mut camp, Some(&mut scene), None);
    assert_eq!(sf_res["status"].as_str(), Some("success"));
}

struct RollGuard;
impl RollGuard {
    fn new(rolls: &[i32]) -> Self {
        crate::dice::clear_test_rolls();
        crate::dice::push_test_rolls(rolls);
        Self
    }
}
impl Drop for RollGuard {
    fn drop(&mut self) {
        crate::dice::clear_test_rolls();
    }
}

#[test]
fn test_08_11_12_14_15_equipment_heavy_ammo_sneak_and_resources() {
    use crate::rules::combat::attack::{resolve_attack_with_context, AttackContext};
    use crate::rules::equipment::weapons::{create_longbow, create_shortsword};

    // #08 Escudo +2 CA e bloqueio de arma 2M simultânea
    let mut tank = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(16, 12, 14, 10, 10, 10),
    );
    tank.equip_shield(create_shield()).unwrap();
    assert!(tank.equip_weapon(create_greataxe()).is_err());

    let mut two_hander = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(16, 12, 14, 10, 10, 10),
    );
    two_hander.equip_weapon(create_greataxe()).unwrap();
    assert!(two_hander.equip_shield(create_shield()).is_err());

    // #11 Criatura Pequena (Halfling) + Arma Pesada (Greataxe) -> Desvantagem
    // Human (10) -> Halfling (+2 DEX => 12).
    let mut small_hero = make_entity(
        RaceVariant::Halfling(Halfling),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(16, 10, 12, 10, 10, 10),
    );
    let mut dummy = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 10, 10, 10, 10, 10),
    );
    dummy.base_max_hp = 50;
    dummy.current_hp = 50;
    {
        // Desvantagem rola [19, 2] -> escolhe 2 (+5 vs CA 10 = 7 -> ERRA)
        let _g = RollGuard::new(&[19, 2]);
        let res = resolve_attack(
            &mut small_hero,
            &mut dummy,
            &create_greataxe(),
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );
        assert_eq!(res.attack_roll.rolls, vec![19, 2]);
        assert_eq!(res.attack_roll.selected_roll, 2);
        assert!(!res.is_hit);
    }

    // #12 Munição e Recarga (Loading)
    let xbow = create_heavy_crossbow();
    let bow = create_longbow();
    small_hero.set_ammunition("bolts", 1);
    assert!(small_hero.fire_ranged_weapon(&xbow, 2).is_err()); // Loading bloqueia 2º tiro na mesma ação
    assert!(small_hero.fire_ranged_weapon(&xbow, 1).is_ok());
    assert!(small_hero.fire_ranged_weapon(&xbow, 1).is_err()); // Sem virotes
    small_hero.set_ammunition("arrows", 1);
    assert!(small_hero.fire_ranged_weapon(&bow, 1).is_ok());
    assert!(small_hero.fire_ranged_weapon(&bow, 1).is_err());

    // #14 Sneak Attack: 1d6 nv1 com arma Finesse + aliado a 5ft; bloqueia 2x/turno e com Desvantagem
    let mut rogue = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Rogue(Rogue),
        AbilityScores::new(10, 16, 12, 10, 10, 10),
    );
    let finesse = create_shortsword();
    {
        let _g = RollGuard::new(&[15, 4, 6]); // d20=15, d6 arma=4, d6 sneak=6
        let res_hit = resolve_attack_with_context(
            &mut rogue,
            &mut dummy,
            &finesse,
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext {
                ally_within_5ft_of_target: true,
                use_sneak_attack: true,
                ..Default::default()
            },
        );
        assert!(res_hit.is_hit);
        assert_eq!(res_hit.final_damage, 4 + 3 + 6); // 1d6(4) + DES(+3) + Sneak 1d6(6)
    }
    {
        // Já usou no turno -> sem Sneak Attack
        let _g = RollGuard::new(&[15, 4]);
        let res_second = resolve_attack_with_context(
            &mut rogue,
            &mut dummy,
            &finesse,
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext {
                ally_within_5ft_of_target: true,
                use_sneak_attack: true,
                sneak_attack_already_used: true,
                ..Default::default()
            },
        );
        assert_eq!(res_second.final_damage, 4 + 3);
    }

    // #15 Consumo de recurso de classe (Action Surge / Channel Divinity / Bardic Inspiration)
    tank.set_class_resource("action_surge", 1);
    assert_eq!(tank.use_class_resource("action_surge").unwrap(), 0);
    assert!(tank.use_class_resource("action_surge").is_err());
    tank.recharge_class_resources();
    assert!(tank.use_class_resource("action_surge").is_ok());
}

#[test]
fn test_18_22_23_25_27_28_skills_expertise_contest_help_and_crits() {
    use crate::rules::character::skills::Skill;
    use crate::rules::checks::{help_out_of_combat, roll_contest, roll_skill_check};

    // #18 Expertise dobra bônus de proficiência
    let mut rogue = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Rogue(Rogue),
        AbilityScores::new(10, 14, 10, 12, 12, 12), // Human +1 => DEX 15 (+2), INT 13 (+1), WIS 13 (+1), CHA 13 (+1)
    );
    rogue.add_expertise(Skill::Stealth);
    {
        let _g = RollGuard::new(&[10]);
        let res = roll_skill_check(&rogue, Skill::Stealth, true, DiceMode::Normal, Some(15));
        assert_eq!(res.roll_result.modifier, 2 + 4); // +2 DEX + 2*2 prof
        assert_eq!(res.roll_result.total, 16);
    }

    // #22 Contest empate mantém estado anterior (is_initiator_winner == false)
    let opponent = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(14, 12, 10, 10, 10, 12),
    );
    {
        let _g = RollGuard::new(&[10, 10]);
        let a = roll_skill_check(&rogue, Skill::Insight, true, DiceMode::Normal, None); // 10 + 1 + 2 = 13
        let b = roll_skill_check(&opponent, Skill::Deception, true, DiceMode::Normal, None); // 10 + 1 + 2 = 13
        let contest = roll_contest(a, b);
        assert!(!contest.is_initiator_winner); // empate mantém estado anterior
    }

    // #23 Ajudar fora de combate
    assert_eq!(help_out_of_combat(true), DiceMode::Advantage);
    assert_eq!(help_out_of_combat(false), DiceMode::Normal);

    // #25 1 natural / 20 natural em perícia NÃO gera crítico automático
    rogue.level = 5; // prof = +3 -> Expertise Stealth = +6 + 2 = +8
    {
        let _g = RollGuard::new(&[1]);
        let nat1_pass = roll_skill_check(&rogue, Skill::Stealth, true, DiceMode::Normal, Some(9));
        assert_eq!(nat1_pass.roll_result.total, 9);
        assert_eq!(nat1_pass.is_success, Some(true)); // 1 + 8 >= 9 passa!
    }
    {
        let _g = RollGuard::new(&[20]);
        let nat20_fail =
            roll_skill_check(&opponent, Skill::Investigation, false, DiceMode::Normal, Some(25));
        assert_eq!(nat20_fail.roll_result.total, 20);
        assert_eq!(nat20_fail.is_success, Some(false)); // 20 + 0 < 25 falha!
    }

    // #27 Investigação (INT) vs Percepção (SAB)
    assert_eq!(Skill::Investigation.base_ability(), Ability::Intelligence);
    assert_eq!(Skill::Perception.base_ability(), Ability::Wisdom);

    // #28 Intuição (SAB Insight) vs Enganação (CAR Deception)
    {
        let _g = RollGuard::new(&[17, 6]);
        let insight = roll_skill_check(&rogue, Skill::Insight, true, DiceMode::Normal, None);
        let deception = roll_skill_check(&opponent, Skill::Deception, false, DiceMode::Normal, None);
        assert!(roll_contest(insight, deception).is_initiator_winner);
    }
}

#[test]
fn test_30_38_39_40_lighting_interrupted_rest_trap_and_potion() {
    use crate::rules::adventuring::{
        drink_healing_potion, long_rest_with_interruption, EnvironmentTrap,
    };
    use crate::rules::checks::{evaluate_lighting_perception, LightingLevel};

    let mut human = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 14, 10, 10, 14, 10),
    );
    let elf = make_entity(
        RaceVariant::Elf(Elf),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 14, 10, 10, 14, 10),
    );

    // #30 Luz e Obscuridade
    assert_eq!(
        evaluate_lighting_perception(&human, LightingLevel::Dim),
        (DiceMode::Disadvantage, false)
    );
    assert_eq!(
        evaluate_lighting_perception(&human, LightingLevel::Darkness),
        (DiceMode::Disadvantage, true) // Humano cego na escuridão
    );
    assert_eq!(
        evaluate_lighting_perception(&elf, LightingLevel::Darkness),
        (DiceMode::Disadvantage, false) // Elfo com Darkvision trata como penumbra (não cego)
    );

    // #38 Interrupção de descanso longo (>= 1h cancela; < 1h permite)
    human.current_hp = 3;
    assert!(long_rest_with_interruption(&mut human, 1.0).is_err());
    assert_eq!(human.current_hp, 3);
    assert!(long_rest_with_interruption(&mut human, 0.5).is_ok());
    assert_eq!(human.current_hp, human.get_max_hp());

    // #39 Armadilha de ambiente: detectar, desarmar e salvaguarda de DES
    let mut trap = EnvironmentTrap {
        name: "Lâmina de Pêndulo".to_string(),
        detect_dc: 14,
        disarm_dc: 13,
        save_dc: 15,
        damage_dice: "2d6".to_string(),
        detected: false,
        disarmed: false,
    };
    {
        let _g = RollGuard::new(&[15]);
        assert!(trap.try_detect(&human, true));
    }
    {
        // Falha no save de DES (roll 5 + 2 < 15) -> dano completo (3+5=8)
        let _g = RollGuard::new(&[5, 3, 5]);
        human.current_hp = 10;
        let (passed, dmg) = trap.trigger_dex_save(&mut human, false);
        assert!(!passed);
        assert_eq!(dmg, 8);
        assert_eq!(human.current_hp, 2);
    }
    {
        let _g = RollGuard::new(&[14]);
        assert!(trap.try_disarm(&human, true));
        let (passed, dmg) = trap.trigger_dex_save(&mut human, false);
        assert!(passed);
        assert_eq!(dmg, 0);
    }

    // #40 Poção de Cura recupera 2d4 + 2 limitado ao max_hp
    human.base_max_hp = 20;
    human.current_hp = 5;
    {
        let _g = RollGuard::new(&[3, 4]); // 3 + 4 + 2 = 9 PV
        let healed = drink_healing_potion(&mut human);
        assert_eq!(healed, 9);
        assert_eq!(human.current_hp, 14);
    }
    {
        let _g = RollGuard::new(&[4, 4]); // 10 PV, mas teto é 20 -> cura 6
        let healed = drink_healing_potion(&mut human);
        assert_eq!(healed, 6);
        assert_eq!(human.current_hp, 20);
    }
}

#[test]
fn test_41_49_50_58_59_60_61_67_surprise_movement_fumble_twf_range_ready() {
    use crate::map::movement::{crawl_cost_ft, stand_up_from_prone};
    use crate::rules::combat::actions::{can_act_when_surprised, CombatAction, ReadyAction};
    use crate::rules::combat::attack::{resolve_attack_with_context, AttackContext};
    use crate::rules::equipment::weapons::create_longbow;

    // #41 Surpresa bloqueia ações/reações no 1º turno e limpa no fim do turno
    let mut surprised_hero = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(16, 16, 12, 10, 10, 10),
    );
    surprised_hero.add_condition(Condition::Surprised);
    assert!(!can_act_when_surprised(&surprised_hero));
    let mut ready = ReadyAction::prepare(
        &mut surprised_hero,
        "Quando o goblin entrar",
        CombatAction::Attack,
        None,
    );
    assert!(ready.trigger_reaction(&mut surprised_hero).is_err());
    surprised_hero.process_end_of_turn();
    assert!(can_act_when_surprised(&surprised_hero));

    // #67 Ação Preparar (Ready) com magia ativa Concentração e consome Reação no disparo
    let mut ready_spell = ReadyAction::prepare(
        &mut surprised_hero,
        "Quando porta abrir",
        CombatAction::CastSpell,
        Some("Hold Person"),
    );
    assert!(surprised_hero.active_concentration.is_some());
    assert_eq!(
        ready_spell.trigger_reaction(&mut surprised_hero).unwrap(),
        CombatAction::CastSpell
    );
    assert!(ready_spell.trigger_reaction(&mut surprised_hero).is_err());

    // #49 Levantar de Caído custa metade do deslocamento (15 ft de 30 ft)
    let mut rem_speed = 30u32;
    assert_eq!(stand_up_from_prone(&mut rem_speed, 30).unwrap(), 15);
    assert_eq!(rem_speed, 15);
    let mut low_speed = 10u32;
    assert!(stand_up_from_prone(&mut low_speed, 30).is_err());

    // #50 Rastejar custa dobro (e triplo em terreno difícil)
    assert_eq!(crawl_cost_ft(10, false), 20);
    assert_eq!(crawl_cost_ft(10, true), 30);

    // #58 1 natural sempre erra mesmo vs CA 5
    let mut target = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 10, 10, 10, 10, 10),
    );
    target.base_max_hp = 50;
    target.current_hp = 50;
    {
        let _g = RollGuard::new(&[1]);
        let fumble = resolve_attack(
            &mut surprised_hero,
            &mut target,
            &create_dagger(),
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
        );
        assert!(fumble.is_critical_fail);
        assert!(!fumble.is_hit);
    }

    // #59 Combate com Duas Armas: ataque na mão inábil NÃO soma modificador positivo (+3) ao dano
    {
        let _g = RollGuard::new(&[15, 3]); // acerta e rola 3 na adaga
        let offhand = resolve_attack_with_context(
            &mut surprised_hero,
            &mut target,
            &create_dagger(),
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext {
                is_offhand_two_weapon: true,
                ..Default::default()
            },
        );
        assert!(offhand.is_hit);
        assert_eq!(offhand.final_damage, 3); // Sem +3 de FOR/DES
    }

    // #60 Ataque à distância em alcance longo tem Desvantagem
    let bow = create_longbow();
    {
        let _g = RollGuard::new(&[18, 2]);
        let long_rng = resolve_attack_with_context(
            &mut surprised_hero,
            &mut target,
            &bow,
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext {
                within_5ft: false,
                is_long_range: true,
                ..Default::default()
            },
        );
        assert_eq!(long_rng.attack_roll.rolls, vec![18, 2]);
        assert_eq!(long_rng.attack_roll.selected_roll, 2);
        assert!(!long_rng.is_hit);
    }

    // #61 Ataque à distância com inimigo adjacente a 5 ft tem Desvantagem
    {
        let _g = RollGuard::new(&[19, 3]);
        let adj_rng = resolve_attack_with_context(
            &mut surprised_hero,
            &mut target,
            &bow,
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext {
                within_5ft: false,
                hostile_within_5ft_of_ranged: true,
                ..Default::default()
            },
        );
        assert_eq!(adj_rng.attack_roll.rolls, vec![19, 3]);
        assert_eq!(adj_rng.attack_roll.selected_roll, 3);
        assert!(!adj_rng.is_hit);
    }
}

#[test]
fn test_74_76_78_temp_hp_death_saves_thresholds_and_stabilize() {
    use crate::rules::combat::death::stabilize_creature;

    let mut hero = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 10, 10, 10, 12, 10),
    );
    let mut ds = DeathSaveState::new();

    // #74 Temp HP não acumula (fica maior), absorve dano antes do HP e não levanta de 0 PV
    hero.grant_temp_hp(5);
    hero.grant_temp_hp(8);
    assert_eq!(hero.temp_hp, 8);
    hero.grant_temp_hp(4);
    assert_eq!(hero.temp_hp, 8);
    let _msg = apply_damage_with_instant_death_check(&mut hero, 6, &mut ds);
    assert_eq!(hero.temp_hp, 2);
    assert_eq!(hero.current_hp, hero.get_max_hp());

    // Em 0 PV, ganhar Temp HP não acorda o personagem (current_hp continua 0)
    hero.temp_hp = 0;
    hero.current_hp = 0;
    hero.add_condition(Condition::Unconscious);
    hero.grant_temp_hp(5);
    assert_eq!(hero.current_hp, 0);
    assert!(hero.has_condition(&Condition::Unconscious));

    // #76 Testes de Salvaguarda Contra a Morte (1 = 2 falhas, <10 = 1 falha, >=10 = 1 sucesso, 20 = 1 PV)
    {
        let _g = RollGuard::new(&[9, 10, 1]);
        ds.roll_death_save(&mut hero);
        assert_eq!(ds.failures, 1);
        ds.roll_death_save(&mut hero);
        assert_eq!(ds.successes, 1);
        ds.roll_death_save(&mut hero);
        assert_eq!(ds.failures, 3);
        assert!(ds.is_dead);
    }

    let mut ds2 = DeathSaveState::new();
    {
        let _g = RollGuard::new(&[20]);
        ds2.roll_death_save(&mut hero);
        assert_eq!(hero.current_hp, 1);
        assert!(!hero.has_condition(&Condition::Unconscious));
        assert!(ds2.is_stable);
    }

    // #78 Estabilizar com Spare the Dying e com Medicina CD 10
    hero.current_hp = 0;
    let mut ds3 = DeathSaveState::new();
    let healer = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 10, 10, 10, 14, 10),
    );
    assert!(stabilize_creature(&healer, &hero, &mut ds3, false, true).0);
    assert!(ds3.is_stable);

    let mut ds4 = DeathSaveState::new();
    {
        let _g = RollGuard::new(&[8]); // 8 + 2 = 10 >= DC 10
        assert!(stabilize_creature(&healer, &hero, &mut ds4, false, false).0);
        assert!(ds4.is_stable);
    }
}

#[test]
fn test_79_80_81_82_83_84_85_all_conditions_mechanics() {
    use crate::rules::character::skills::Skill;
    use crate::rules::checks::{
        can_move_with_frightened, roll_skill_check, roll_social_check_vs_charmed,
    };
    use crate::rules::combat::attack::{resolve_attack_with_context, AttackContext};

    let base_scores = AbilityScores::new(14, 14, 12, 10, 12, 14);
    let mut actor = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        base_scores.clone(),
    );
    let mut target = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        base_scores,
    );
    target.base_max_hp = 60;
    target.current_hp = 60;

    // #79 Blinded: atacante com desvantagem; ataques contra ele com vantagem
    actor.add_condition(Condition::Blinded);
    {
        let _g = RollGuard::new(&[19, 3]);
        let r = resolve_attack(&mut actor, &mut target, &create_dagger(), true, DiceMode::Normal, DamageAffinity::Normal);
        assert_eq!(r.attack_roll.selected_roll, 3);
    }
    actor.remove_condition(&Condition::Blinded);
    target.add_condition(Condition::Blinded);
    {
        let _g = RollGuard::new(&[3, 18, 4]);
        let r = resolve_attack(&mut actor, &mut target, &create_dagger(), true, DiceMode::Normal, DamageAffinity::Normal);
        assert_eq!(r.attack_roll.selected_roll, 18);
    }
    target.remove_condition(&Condition::Blinded);

    // #80 Charmed: bloqueia ataque contra o encantador e dá Vantagem social ao encantador
    actor.add_condition(Condition::Charmed);
    actor.charmed_by = Some(target.name.clone());
    let charmed_atk = resolve_attack(&mut actor, &mut target, &create_dagger(), true, DiceMode::Normal, DamageAffinity::Normal);
    assert!(!charmed_atk.is_hit);
    assert_eq!(charmed_atk.attack_roll.rolls.len(), 0);
    {
        let _g = RollGuard::new(&[4, 17]);
        let social = roll_social_check_vs_charmed(&target, Skill::Persuasion, true, &actor, Some(15));
        assert_eq!(social.roll_result.selected_roll, 17);
        assert_eq!(social.is_success, Some(true));
    }
    actor.remove_condition(&Condition::Charmed);
    actor.charmed_by = None;

    // #81 Frightened: desvantagem em ataques e testes + não se aproxima da fonte do medo
    actor.add_condition(Condition::Frightened);
    actor.frightened_of = Some("Dragão".to_string());
    assert!(!can_move_with_frightened(&actor, "Dragão", true, 30.0, 20.0));
    assert!(can_move_with_frightened(&actor, "Dragão", true, 30.0, 40.0));
    {
        let _g = RollGuard::new(&[18, 4]);
        let chk = roll_ability_check(&actor, Ability::Strength, DiceMode::Normal, None);
        assert_eq!(chk.roll_result.selected_roll, 4);
    }
    actor.remove_condition(&Condition::Frightened);
    actor.frightened_of = None;

    // #82 Paralyzed: falha automática em FOR/DES + crítico automático em ataque corpo a corpo a 5ft
    target.add_condition(Condition::Paralyzed);
    assert!(target.is_incapacitated());
    assert_eq!(roll_saving_throw(&target, Ability::Strength, true, DiceMode::Normal, Some(5)).is_success, Some(false));
    assert_eq!(roll_saving_throw(&target, Ability::Dexterity, true, DiceMode::Normal, Some(5)).is_success, Some(false));
    {
        let _g = RollGuard::new(&[14, 16, 4, 4]); // 16 acerta CA 13 e vira crítico automático (2d4+mod)
        let para_atk = resolve_attack_with_context(
            &mut actor,
            &mut target,
            &create_dagger(),
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext { within_5ft: true, ..Default::default() },
        );
        assert!(para_atk.is_hit);
        assert!(para_atk.is_critical_hit);
        assert_eq!(para_atk.final_damage, 4 + 4 + 2);
    }
    target.remove_condition(&Condition::Paralyzed);

    // #83 Poisoned: desvantagem em ataques e testes de perícia/atributo
    actor.add_condition(Condition::Poisoned);
    {
        let _g = RollGuard::new(&[20, 2]);
        let r = roll_skill_check(&actor, Skill::Athletics, true, DiceMode::Normal, None);
        assert_eq!(r.roll_result.selected_roll, 2);
    }
    actor.remove_condition(&Condition::Poisoned);

    // #84 Prone: atacante caído tem desvantagem; alvo caído dá vantagem a 5ft e desvantagem à distância
    target.add_condition(Condition::Prone);
    {
        let _g = RollGuard::new(&[4, 18, 3]);
        let melee_prone = resolve_attack_with_context(
            &mut actor,
            &mut target,
            &create_dagger(),
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext { within_5ft: true, ..Default::default() },
        );
        assert_eq!(melee_prone.attack_roll.selected_roll, 18);
    }
    {
        let _g = RollGuard::new(&[19, 3]);
        let ranged_prone = resolve_attack_with_context(
            &mut actor,
            &mut target,
            &crate::rules::equipment::weapons::create_longbow(),
            true,
            DiceMode::Normal,
            DamageAffinity::Normal,
            AttackContext { within_5ft: false, ..Default::default() },
        );
        assert_eq!(ranged_prone.attack_roll.selected_roll, 3);
    }
    target.remove_condition(&Condition::Prone);

    // #85 Stunned (incapacitado, falha FOR/DES) e Restrained (desvantagem em DES save e vantagem contra)
    target.add_condition(Condition::Stunned);
    assert!(target.is_incapacitated());
    assert_eq!(roll_saving_throw(&target, Ability::Dexterity, true, DiceMode::Normal, Some(5)).is_success, Some(false));
    target.remove_condition(&Condition::Stunned);

    target.add_condition(Condition::Restrained);
    {
        let _g = RollGuard::new(&[19, 2]);
        let dex_save = roll_saving_throw(&target, Ability::Dexterity, false, DiceMode::Normal, None);
        assert_eq!(dex_save.roll_result.selected_roll, 2);
    }
}

#[test]
fn test_88_92_94_95_96_97_upcasting_conc_aoe_ritual_vsm_reactions() {
    use crate::rules::spells::casting::{
        cast_aoe_spell, cast_reaction_counterspell, cast_reaction_shield, cast_ritual_spell,
        cast_spell_upcast, validate_spell_components, CastOutcome,
    };
    use crate::rules::spells::spell::{
        create_cure_wounds, create_fireball, Components, Spell, SpellEffect, SpellSchool,
    };

    let mut wizard = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Wizard(Wizard),
        AbilityScores::new(8, 12, 12, 16, 10, 10), // INT 17 (+3)
    );
    let mut slots = SpellSlots::new();
    slots.set_slots(1, 2);
    slots.set_slots(3, 4);
    wizard.spell_slots = Some(slots);

    // #88 Upcasting (Curar Ferimentos em 3º círculo = 3d8 + mod)
    let mut ally = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(14, 10, 14, 10, 10, 10),
    );
    ally.base_max_hp = 40;
    ally.current_hp = 5;
    {
        let _g = RollGuard::new(&[6, 7, 8]); // 3d8 = 21 + 3 = 24
        let up = cast_spell_upcast(
            &mut wizard,
            Some(&mut ally),
            &create_cure_wounds(),
            3,
            Ability::Intelligence,
            false,
            DiceMode::Normal,
            DamageAffinity::Normal,
        )
        .unwrap();
        assert!(up.slot_consumed);
        assert_eq!(up.spell_level, 3);
        if let CastOutcome::Healed { amount } = up.outcome {
            assert_eq!(amount, 24);
        } else {
            panic!("Esperava CastOutcome::Healed no upcasting");
        }
        assert_eq!(ally.current_hp, 29);
    }

    // #92 Concentração (exclusividade): 2ª magia encerra imediatamente a 1ª
    assert_eq!(wizard.start_concentration("Bless", 1), None);
    let ended = wizard.start_concentration("Hold Person", 2);
    assert_eq!(ended.as_deref(), Some("Bless"));
    assert_eq!(
        wizard.active_concentration.as_ref().unwrap().spell_name,
        "Hold Person"
    );

    // #94 AoE + Fogo Amigo: Bola de Fogo atinge inimigo e aliado; quem passa toma metade, quem falha toma inteiro
    let mut enemy = make_entity(
        RaceVariant::Human(Human),
        ClassVariant::Fighter(Fighter),
        AbilityScores::new(10, 10, 10, 10, 10, 10),
    );
    enemy.base_max_hp = 50;
    enemy.current_hp = 50;
    ally.current_hp = 40;
    {
        // SRD 5.1: AoE rola o dano (8d6 = [2; 8] = 16) UMA única vez para toda a área;
        // Enemy salva (d20=19 vs DC 13 -> metade = 8), Ally falha (d20=3 vs DC 13 -> inteiro = 16)
        let _g = RollGuard::new(&[2, 2, 2, 2, 2, 2, 2, 2, 19, 3]);
        let aoe_res = cast_aoe_spell(
            &mut wizard,
            vec![
                (&mut enemy, false, DamageAffinity::Normal),
                (&mut ally, false, DamageAffinity::Normal),
            ],
            &create_fireball(),
            Ability::Intelligence,
            DiceMode::Normal,
        )
        .unwrap();
        assert_eq!(aoe_res.len(), 2);
        assert_eq!(enemy.current_hp, 50 - 8);
        assert_eq!(ally.current_hp, 40 - 16);
    }

    // #95 Conjuração como Ritual não consome slot fora de combate, bloqueia em combate
    let ritual_spell = Spell {
        name: "Detect Magic".to_string(),
        level: 1,
        school: SpellSchool::Divination,
        casting_time: "1 action".to_string(),
        range_feet: 0,
        components: Components::vs(),
        duration: "Concentration, up to 10 minutes".to_string(),
        requires_concentration: true,
        is_ritual: true,
        effect: SpellEffect::Utility {
            description: "Detecta auras mágicas a 30 ft".to_string(),
        },
    };
    let slots_before = wizard.spell_slots.as_ref().unwrap().slots[0].current;
    assert!(cast_ritual_spell(
        &mut wizard,
        None,
        &ritual_spell,
        Ability::Intelligence,
        false,
        DiceMode::Normal,
        DamageAffinity::Normal,
        true
    )
    .is_err());
    let rit_ok = cast_ritual_spell(
        &mut wizard,
        None,
        &ritual_spell,
        Ability::Intelligence,
        false,
        DiceMode::Normal,
        DamageAffinity::Normal,
        false,
    )
    .unwrap();
    assert!(!rit_ok.slot_consumed);
    assert_eq!(
        wizard.spell_slots.as_ref().unwrap().slots[0].current,
        slots_before
    );

    // #96 Componentes V, S, M e Silêncio
    let vsm_spell = Spell {
        name: "Bola de Fogo".to_string(),
        level: 3,
        school: SpellSchool::Evocation,
        casting_time: "1 action".to_string(),
        range_feet: 150,
        components: Components::vsm("Enxofre"),
        duration: "Instantaneous".to_string(),
        requires_concentration: false,
        is_ritual: false,
        effect: SpellEffect::Utility {
            description: "Explosão".to_string(),
        },
    };
    assert!(validate_spell_components(&vsm_spell, true, true, true).is_err()); // Silêncio bloqueia V
    assert!(validate_spell_components(&vsm_spell, false, false, true).is_err()); // Mãos ocupadas bloqueiam S
    assert!(validate_spell_components(&vsm_spell, false, true, false).is_err()); // Falta M
    assert!(validate_spell_components(&vsm_spell, false, true, true).is_ok());

    // #97 Shield (+5 CA e anula Mísseis Mágicos) e Counterspell
    // Wizard base AC = 10 + 1(DEX 12) = 11 -> com Shield = 16
    let (hits_15, new_ac) = cast_reaction_shield(&mut wizard, 15, false).unwrap();
    assert_eq!(new_ac, 16);
    assert!(!hits_15); // 15 < 16 erra!
    let (hits_mm, _) = cast_reaction_shield(&mut wizard, 99, true).unwrap();
    assert!(!hits_mm); // Anula Magic Missile!

    assert!(cast_reaction_counterspell(&mut wizard, 3, Ability::Intelligence).unwrap()); // <= 3 automático
    {
        let _g = RollGuard::new(&[13]); // 13 + 3(INT) = 16 vs CD 15 (círculo 5)
        assert!(cast_reaction_counterspell(&mut wizard, 5, Ability::Intelligence).unwrap());
    }
}

