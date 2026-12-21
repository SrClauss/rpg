/**
 * bossLair.ts
 * Demo Scenario 3: Boss Lair (Câmara do Trono Carmesim).
 * Location: src/scenarios/bossLair.ts
 *
 * Characteristics:
 * - Biome: 'dungeon'
 * - Mode: 'combat' (in_combat: true)
 * - Legendary Boss: Karthus / Malakor ('K') with CR 7, AC 19, HP 145,
 *   Multiattack, Legendary Actions (3/round), and Recharge 5-6 trigger.
 * - Scenery: Stone runic pillars (3/4 cover), magma chasm hazard, magic circle.
 * - Hero Tokens: Valeros ('V'), Lyra ('L')
 * - Verified single-letter initials ('K', 'L', 'V')
 */

import type { LivingScene, WorldEntitySheet } from '../types';

export const bossLairScenario: LivingScene = {
  scene_id: 'scene_boss_lair',
  campaign_id: 'campaign_alpha',
  title: 'Câmara do Trono Carmesim',
  location: 'Profundezas da Cidadela Esquecida',
  chapter: 3,
  is_active: true,
  in_combat: true,
  biome: 'dungeon',
  grid_cols: 30,
  grid_rows: 20,
  cell_size: 36,
  round_number: 1,
  current_participant_index: 0,
  opening_narration:
    'Vapor sulfuroso emerge das fendas no piso de mármore rachado. No trono de obsidiana, Karthus o Arquimago Devorador ergue sua lâmina fumegante rodeado por glifos arcanos pulsantes!',
  objectives: [
    {
      id: 'obj_boss_1',
      description: 'Derrotar Karthus o Devorador antes que o ritual das sombras se complete.',
      completed: false,
    },
    {
      id: 'obj_boss_2',
      description: 'Destruir ou desativar os pilares rúnicos que canalizam a energia profana.',
      completed: false,
    },
  ],
  participants: [
    {
      id: 'boss_malakor',
      name: 'Karthus, o Devorador',
      is_player: false,
      is_hostile: true,
      initiative: 20,
      current_hp: 145,
      max_hp: 145,
      armor_class: 19,
      is_dead: false,
      position: [45, 20],
      token_role: 'Chefe',
      level_or_cr: 'CR 7',
      sprite_coords: { row: 2, col: 0 },
      token_image: '/assets/tokens/lotes/lote_59_tokens/monster_archmage.webp',
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 40,
      },
    },
    {
      id: 'hero_valeros',
      name: 'Valeros, o Guardião',
      is_player: true,
      is_hostile: false,
      initiative: 17,
      current_hp: 28,
      max_hp: 28,
      armor_class: 18,
      is_dead: false,
      position: [15, 15],
      token_role: 'Paladin',
      level_or_cr: 'Nível 3',
      sprite_coords: { row: 0, col: 0 },
      token_image: '/assets/tokens/lotes/lote_01_tokens/human_male_paladin.webp',
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    },
    {
      id: 'hero_lyra',
      name: 'Lyra Cantassol',
      is_player: true,
      is_hostile: false,
      initiative: 14,
      current_hp: 22,
      max_hp: 22,
      armor_class: 14,
      is_dead: false,
      position: [15, 25],
      token_role: 'Bard',
      level_or_cr: 'Nível 3',
      sprite_coords: { row: 0, col: 1 },
      token_image: '/assets/tokens/lotes/lote_01_tokens/human_female_bard.webp',
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    },
  ],
  obstacles: [
    {
      id: 'obs_pillar_1',
      name: 'Pilar Rúnico Norte',
      obstacle_type: 'cover',
      x: 30,
      y: 10,
      radius_ft: 5,
      mechanical_effect: '+5 CA (Cobertura Três Quartos)',
      blocks_movement: true,
      blocks_sight: true,
      cover: 'three_quarters',
      asset_id: 'runic_pillar',
    },
    {
      id: 'obs_pillar_2',
      name: 'Pilar Rúnico Sul',
      obstacle_type: 'cover',
      x: 30,
      y: 30,
      radius_ft: 5,
      mechanical_effect: '+5 CA (Cobertura Três Quartos)',
      blocks_movement: true,
      blocks_sight: true,
      cover: 'three_quarters',
      asset_id: 'runic_pillar',
    },
    {
      id: 'obs_lava_chasm',
      name: 'Fenda de Magma Abissal',
      obstacle_type: 'hazard',
      x: 35,
      y: 20,
      radius_ft: 5,
      mechanical_effect: 'Dano de Fogo 2d6 ao cruzar (Salvaguarda DES CD 13)',
      blocks_movement: false,
      blocks_sight: false,
      cover: 'none',
      asset_id: 'magma_chasm',
    },
    {
      id: 'obs_necrotic_mist',
      name: 'Névoa Sulfurosa e Cinzas',
      obstacle_type: 'difficult_terrain',
      x: 25,
      y: 35,
      radius_ft: 10,
      mechanical_effect: 'Terreno Difícil (Custo de movimento dobrado)',
      blocks_movement: false,
      blocks_sight: false,
      cover: 'none',
      asset_id: 'thorny_bushes',
    },
    {
      id: 'obs_altar',
      name: 'Pedestal do Trono de Obsidiana',
      obstacle_type: 'cover',
      x: 55,
      y: 20,
      radius_ft: 5,
      mechanical_effect: '+2 CA (Meia Cobertura)',
      blocks_movement: true,
      blocks_sight: false,
      cover: 'half',
      asset_id: 'stone_wall',
    },
  ],
  turn_history: [],
  resolution: null,
  summary: null,
  scene_loot: [
    {
      id: 'loot_relic',
      name: 'Orbe do Olho Carmesim',
      item_type: 'Relíquia',
      description: 'Um artefato ancestral pulsando com energia arcana concentrada.',
      rarity: 'VeryRare',
      location_hint: 'Incrustado no pedestal do trono.',
      is_claimed: false,
    },
  ],
};

export const bossLairEntities: Record<string, WorldEntitySheet> = {
  boss_malakor: {
    id: 'boss_malakor',
    name: 'Karthus, o Devorador',
    entity_type: 'Npc',
    description: 'Arquimago abissal em armadura negra de obsidiana, canalizador do Fogo Profano.',
    dnd_stats: {
      armor_class: 19,
      max_hp: 145,
      current_hp: 145,
      temporary_hp: 0,
      ability_scores: {
        STR: 18,
        DEX: 14,
        CON: 18,
        INT: 12,
        WIS: 14,
        CHA: 16,
      },
      proficiencies: [
        'Salvaguarda CON +7',
        'Salvaguarda CAR +6',
        'Intimidação +6',
        'Percepção +5',
      ],
      spell_slots_total: {},
      spell_slots_used: {},
      conditions: [],
      class_resources: { acoes_lendarias: 3 },
    },
    memory_impacts: [],
    custom_flags: {
      boss: true,
      legendary: true,
      token_image: '/assets/tokens/lotes/lote_59_tokens/monster_archmage.webp',
    },
    monster_data: {
      id: 'boss_malakor',
      name: 'Karthus, o Devorador',
      creature_type: 'Fiend',
      size: 'Medium',
      challenge_rating: 7,
      xp_reward: 2900,
      senses: [
        { type: 'Darkvision', range_feet: 120 },
        { type: 'PassivePerception', value: 15 },
      ],
      resistances: {
        damage_vulnerabilities: ['Radiant'],
        damage_resistances: ['Cold', 'Fire', 'Lightning'],
        damage_immunities: ['Poison', 'Necrotic'],
        condition_immunities: ['Poisoned', 'Frightened'],
        nonmagical_physical_resistance: true,
        nonmagical_physical_immunity: false,
      },
      traits: [
        {
          name: 'Aura de Desolação',
          description:
            'Qualquer criatura que comece seu turno a até 10 pés do chefe sofre 5 de dano necrótico.',
        },
        {
          name: 'Resistência Mágica',
          description:
            'O chefe tem vantagem em testes de resistência contra magias e outros efeitos mágicos.',
        },
        {
          name: 'Resistência Lendária (3/Dia)',
          description:
            'Se o chefe falhar em um teste de resistência, ele pode optar por ter sucesso em seu lugar.',
        },
      ],
      actions: [
        {
          name: 'Ataque Múltiplo',
          action_type: 'Action',
          description:
            'O lorde desfere três ataques: dois com sua Lâmina Fumegante e um com Olhar Desolador.',
          usage: 'AtWill',
        },
        {
          name: 'Lâmina Fumegante',
          action_type: 'Action',
          description:
            'Ataque com Arma Corpo a Corpo: +8 para acertar, alcance 5 ft., um alvo. Acerto: 15 (2d8 + 4) cortante mais 7 (2d6) fogo.',
          usage: 'AtWill',
          attack_bonus: 8,
          damage: '2d8+4 cortante + 2d6 fogo',
        },
        {
          name: 'Sopro de Chamas Abissais',
          action_type: 'Action',
          description:
            'O chefe exala chamas sombrias em um cone de 30 pés. Cada criatura na área deve fazer uma salvaguarda de Destreza CD 15, sofrendo 31 (7d8) de dano de fogo e necrótico em uma falha, ou metade no sucesso.',
          usage: {
            type: 'recharge',
            min_roll: 5,
            is_charged: true,
          },
          save_dc: 15,
          damage: '7d8 fogo/necrótico',
        },
        {
          name: 'Teleporte Sombrio (Custa 1 Ação Lendária)',
          action_type: { LegendaryAction: { cost: 1 } },
          description:
            'O chefe se teleporta magicamente até 30 pés para um espaço desocupado que possa ver.',
          usage: 'AtWill',
        },
        {
          name: 'Golpe Vorpal (Custa 1 Ação Lendária)',
          action_type: { LegendaryAction: { cost: 1 } },
          description:
            'Ataque com a Lâmina Fumegante: +8 para acertar, alcance 5 ft. Acerto: 15 (2d8+4) de dano cortante.',
          usage: 'AtWill',
          attack_bonus: 8,
          damage: '2d8+4 cortante',
        },
        {
          name: 'Onda de Choque Rúnica (Custa 2 Ações Lendárias)',
          action_type: { LegendaryAction: { cost: 2 } },
          description:
            'Detonação mística em raio de 15 pés. Criaturas devem ser bem-sucedidas em salvaguarda de Constituição CD 15 ou sofrem 14 (4d6) dano de força e caem no chão (Prone).',
          usage: 'AtWill',
          save_dc: 15,
          damage: '4d6 força',
        },
      ],
      legendary: {
        max_legendary_actions: 3,
        current_legendary_actions: 3,
        lair_description:
          'A câmara do trono pulsa com energia profana e tremor sísmico a cada rodada.',
        regional_effects: [
          'Névoa sulfurosa obscurece a visão além de 60 pés na masmorra.',
          'Chamas mundanas queimam em tons arcanos de púrpura e verde espectral.',
        ],
      },
    },
  },
  hero_valeros: {
    id: 'hero_valeros',
    name: 'Valeros, o Guardião',
    entity_type: 'Player',
    description: 'Paladino Humano veterano e destemido, juramentado à Ordem da Alvorada Sagrada.',
    dnd_stats: {
      armor_class: 18,
      max_hp: 28,
      current_hp: 28,
      temporary_hp: 0,
      ability_scores: { STR: 16, DEX: 10, CON: 14, INT: 10, WIS: 12, CHA: 14 },
      proficiencies: ['Atletismo +5', 'Persuasão +4', 'Religião +2'],
      spell_slots_total: { 1: 3 },
      spell_slots_used: { 1: 0 },
      conditions: [],
      class_resources: { cura_pelas_maos: 15 },
    },
    memory_impacts: [],
    custom_flags: {
      class: 'Paladino',
      level: 3,
      token_image: '/assets/tokens/lotes/lote_01_tokens/human_male_paladin.webp',
    },
  },
  hero_lyra: {
    id: 'hero_lyra',
    name: 'Lyra Cantassol',
    entity_type: 'Player',
    description: 'Barda Meio-Elfa perspicaz e carismática do Colégio do Conhecimento.',
    dnd_stats: {
      armor_class: 14,
      max_hp: 22,
      current_hp: 22,
      temporary_hp: 0,
      ability_scores: { STR: 10, DEX: 16, CON: 12, INT: 12, WIS: 10, CHA: 16 },
      proficiencies: ['Acrobacia +5', 'Enganação +5', 'Atuação +5', 'Furtividade +5'],
      spell_slots_total: { 1: 4, 2: 2 },
      spell_slots_used: { 1: 1, 2: 0 },
      conditions: [],
      class_resources: { inspiracao_bardica: 3 },
    },
    memory_impacts: [],
    custom_flags: {
      class: 'Barda',
      level: 3,
      token_image: '/assets/tokens/lotes/lote_01_tokens/human_female_bard.webp',
    },
  },
};
