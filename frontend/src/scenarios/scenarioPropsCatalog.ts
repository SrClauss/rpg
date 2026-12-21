/**
 * scenarioPropsCatalog.ts
 * Catálogo de assets/props 2D 90º Zenith para uso na construção de cenários.
 */

export interface ScenarioPropItem {
  id: string;
  name: string;
  theme: string;
  full_prompt: string;
  lote: number;
  image_url: string;
  grid_size: { width: number; height: number };
}

export const scenarioPropsCatalog: Record<string, ScenarioPropItem> = {
  "prop_lote001_campfire_with_glowing_embers_and_circle_of_stones": {
      "id": "prop_lote001_campfire_with_glowing_embers_and_circle_of_stones",
      "name": "Campfire with glowing embers and circle of stones",
      "theme": "Acampamento & Sobrevivencia 1",
      "full_prompt": "Campfire with glowing embers and circle of stones, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 1,
      "image_url": "/assets/props/lote_001/campfire_with_glowing_embers_and_circle_of_stones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote001_bedroll_made_of_fur_and_thick_wool_laid_out": {
      "id": "prop_lote001_bedroll_made_of_fur_and_thick_wool_laid_out",
      "name": "Bedroll made of fur and thick wool laid out",
      "theme": "Acampamento & Sobrevivencia 1",
      "full_prompt": "Bedroll made of fur and thick wool laid out, flat architectural plan view of upper surface spread on floor",
      "lote": 1,
      "image_url": "/assets/props/lote_001/bedroll_made_of_fur_and_thick_wool_laid_out.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote001_small_adventurers_canvas_tent_pegged_to_ground": {
      "id": "prop_lote001_small_adventurers_canvas_tent_pegged_to_ground",
      "name": "Small adventurers canvas tent pegged to ground",
      "theme": "Acampamento & Sobrevivencia 1",
      "full_prompt": "Small adventurers canvas tent pegged to ground, flat architectural plan view of upper surface spread on floor",
      "lote": 1,
      "image_url": "/assets/props/lote_001/small_adventurers_canvas_tent_pegged_to_ground.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote001_large_pavilion_tent_with_colored_heraldry_ropes": {
      "id": "prop_lote001_large_pavilion_tent_with_colored_heraldry_ropes",
      "name": "Large pavilion tent with colored heraldry ropes",
      "theme": "Acampamento & Sobrevivencia 1",
      "full_prompt": "Large pavilion tent with colored heraldry ropes, flat architectural plan view of upper surface spread on floor",
      "lote": 1,
      "image_url": "/assets/props/lote_001/large_pavilion_tent_with_colored_heraldry_ropes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote001_spit_roast_with_boar_meat_cooking_over_fire": {
      "id": "prop_lote001_spit_roast_with_boar_meat_cooking_over_fire",
      "name": "Spit roast with boar meat cooking over fire",
      "theme": "Acampamento & Sobrevivencia 1",
      "full_prompt": "Spit roast with boar meat cooking over fire, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 1,
      "image_url": "/assets/props/lote_001/spit_roast_with_boar_meat_cooking_over_fire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote001_camp_kettle_pot_on_iron_tripod_hanging_over_fire": {
      "id": "prop_lote001_camp_kettle_pot_on_iron_tripod_hanging_over_fire",
      "name": "Camp kettle pot on iron tripod hanging over fire",
      "theme": "Acampamento & Sobrevivencia 1",
      "full_prompt": "Camp kettle pot on iron tripod hanging over fire, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 1,
      "image_url": "/assets/props/lote_001/camp_kettle_pot_on_iron_tripod_hanging_over_fire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote001_backpack_and_bedroll_propped_with_walking_staff": {
      "id": "prop_lote001_backpack_and_bedroll_propped_with_walking_staff",
      "name": "Backpack and bedroll propped with walking staff",
      "theme": "Acampamento & Sobrevivencia 1",
      "full_prompt": "Backpack and bedroll propped with walking staff, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 1,
      "image_url": "/assets/props/lote_001/backpack_and_bedroll_propped_with_walking_staff.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote001_pouch_of_kindling_wood_and_chopped_firewood_pile": {
      "id": "prop_lote001_pouch_of_kindling_wood_and_chopped_firewood_pile",
      "name": "Pouch of kindling wood and chopped firewood pile",
      "theme": "Acampamento & Sobrevivencia 1",
      "full_prompt": "Pouch of kindling wood and chopped firewood pile, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 1,
      "image_url": "/assets/props/lote_001/pouch_of_kindling_wood_and_chopped_firewood_pile.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote001_bucket_of_water_with_wooden_ladle_and_towel": {
      "id": "prop_lote001_bucket_of_water_with_wooden_ladle_and_towel",
      "name": "Bucket of water with wooden ladle and towel",
      "theme": "Acampamento & Sobrevivencia 1",
      "full_prompt": "Bucket of water with wooden ladle and towel, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 1,
      "image_url": "/assets/props/lote_001/bucket_of_water_with_wooden_ladle_and_towel.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote002_smoking_fire_pit_extinguished_with_dirt_and_ashes": {
      "id": "prop_lote002_smoking_fire_pit_extinguished_with_dirt_and_ashes",
      "name": "Smoking fire pit extinguished with dirt and ashes",
      "theme": "Acampamento & Sobrevivencia 2",
      "full_prompt": "Smoking fire pit extinguished with dirt and ashes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 2,
      "image_url": "/assets/props/lote_002/smoking_fire_pit_extinguished_with_dirt_and_ashes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote002_improvised_lean_to_shelter_made_of_pine_branches": {
      "id": "prop_lote002_improvised_lean_to_shelter_made_of_pine_branches",
      "name": "Improvised lean-to shelter made of pine branches",
      "theme": "Acampamento & Sobrevivencia 2",
      "full_prompt": "Improvised lean-to shelter made of pine branches, flat architectural plan view of upper surface spread on floor",
      "lote": 2,
      "image_url": "/assets/props/lote_002/improvised_lean_to_shelter_made_of_pine_branches.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote002_sleeping_hammock_strung_between_two_support_pegs": {
      "id": "prop_lote002_sleeping_hammock_strung_between_two_support_pegs",
      "name": "Sleeping hammock strung between two support pegs",
      "theme": "Acampamento & Sobrevivencia 2",
      "full_prompt": "Sleeping hammock strung between two support pegs, flat architectural plan view of upper surface spread on floor",
      "lote": 2,
      "image_url": "/assets/props/lote_002/sleeping_hammock_strung_between_two_support_pegs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote002_camp_stool_three_legged_wooden_collapsible": {
      "id": "prop_lote002_camp_stool_three_legged_wooden_collapsible",
      "name": "Camp stool three-legged wooden collapsible",
      "theme": "Acampamento & Sobrevivencia 2",
      "full_prompt": "Camp stool three-legged wooden collapsible, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 2,
      "image_url": "/assets/props/lote_002/camp_stool_three_legged_wooden_collapsible.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote002_tied_bundle_of_torches_and_tar_pitch_pot": {
      "id": "prop_lote002_tied_bundle_of_torches_and_tar_pitch_pot",
      "name": "Tied bundle of torches and tar pitch pot",
      "theme": "Acampamento & Sobrevivencia 2",
      "full_prompt": "Tied bundle of torches and tar pitch pot, circular top rim and top center flame circle seen strictly from above",
      "lote": 2,
      "image_url": "/assets/props/lote_002/tied_bundle_of_torches_and_tar_pitch_pot.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote002_leather_waterskin_and_iron_cooking_skillet_on_log": {
      "id": "prop_lote002_leather_waterskin_and_iron_cooking_skillet_on_log",
      "name": "Leather waterskin and iron cooking skillet on log",
      "theme": "Acampamento & Sobrevivencia 2",
      "full_prompt": "Leather waterskin and iron cooking skillet on log, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 2,
      "image_url": "/assets/props/lote_002/leather_waterskin_and_iron_cooking_skillet_on_log.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote002_drying_rack_with_salted_meat_strips_on_strings": {
      "id": "prop_lote002_drying_rack_with_salted_meat_strips_on_strings",
      "name": "Drying rack with salted meat strips on strings",
      "theme": "Acampamento & Sobrevivencia 2",
      "full_prompt": "Drying rack with salted meat strips on strings, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 2,
      "image_url": "/assets/props/lote_002/drying_rack_with_salted_meat_strips_on_strings.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote002_crate_of_dried_rations_biscuits_and_cheese_wheels": {
      "id": "prop_lote002_crate_of_dried_rations_biscuits_and_cheese_wheels",
      "name": "Crate of dried rations biscuits and cheese wheels",
      "theme": "Acampamento & Sobrevivencia 2",
      "full_prompt": "Crate of dried rations biscuits and cheese wheels, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 2,
      "image_url": "/assets/props/lote_002/crate_of_dried_rations_biscuits_and_cheese_wheels.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote002_bear_trap_set_on_the_ground_with_open_steel_jaws": {
      "id": "prop_lote002_bear_trap_set_on_the_ground_with_open_steel_jaws",
      "name": "Bear trap set on the ground with open steel jaws",
      "theme": "Acampamento & Sobrevivencia 2",
      "full_prompt": "Bear trap set on the ground with open steel jaws, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 2,
      "image_url": "/assets/props/lote_002/bear_trap_set_on_the_ground_with_open_steel_jaws.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote003_broken_four_wheeled_merchant_wagon_missing_a_wheel": {
      "id": "prop_lote003_broken_four_wheeled_merchant_wagon_missing_a_wheel",
      "name": "Broken four-wheeled merchant wagon missing a wheel",
      "theme": "Estrada & Viagem 1",
      "full_prompt": "Broken four-wheeled merchant wagon missing a wheel, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 3,
      "image_url": "/assets/props/lote_003/broken_four_wheeled_merchant_wagon_missing_a_wheel.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote003_intact_wooden_handcart_with_two_wheels_and_push_bar": {
      "id": "prop_lote003_intact_wooden_handcart_with_two_wheels_and_push_bar",
      "name": "Intact wooden handcart with two wheels and push bar",
      "theme": "Estrada & Viagem 1",
      "full_prompt": "Intact wooden handcart with two wheels and push bar, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 3,
      "image_url": "/assets/props/lote_003/intact_wooden_handcart_with_two_wheels_and_push_bar.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote003_overturned_hay_wagon_with_spilled_golden_straw": {
      "id": "prop_lote003_overturned_hay_wagon_with_spilled_golden_straw",
      "name": "Overturned hay wagon with spilled golden straw",
      "theme": "Estrada & Viagem 1",
      "full_prompt": "Overturned hay wagon with spilled golden straw, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 3,
      "image_url": "/assets/props/lote_003/overturned_hay_wagon_with_spilled_golden_straw.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote003_wooden_roadside_mile_marker_post_with_carved_runes": {
      "id": "prop_lote003_wooden_roadside_mile_marker_post_with_carved_runes",
      "name": "Wooden roadside mile marker post with carved runes",
      "theme": "Estrada & Viagem 1",
      "full_prompt": "Wooden roadside mile marker post with carved runes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 3,
      "image_url": "/assets/props/lote_003/wooden_roadside_mile_marker_post_with_carved_runes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote003_wooden_crossroads_signpost_pointing_four_directions": {
      "id": "prop_lote003_wooden_crossroads_signpost_pointing_four_directions",
      "name": "Wooden crossroads signpost pointing four directions",
      "theme": "Estrada & Viagem 1",
      "full_prompt": "Wooden crossroads signpost pointing four directions, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 3,
      "image_url": "/assets/props/lote_003/wooden_crossroads_signpost_pointing_four_directions.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote003_pile_of_loose_river_rocks_marking_trail_cairn": {
      "id": "prop_lote003_pile_of_loose_river_rocks_marking_trail_cairn",
      "name": "Pile of loose river rocks marking trail cairn",
      "theme": "Estrada & Viagem 1",
      "full_prompt": "Pile of loose river rocks marking trail cairn, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 3,
      "image_url": "/assets/props/lote_003/pile_of_loose_river_rocks_marking_trail_cairn.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote003_discarded_iron_horse_shoe_and_broken_leather_bridle": {
      "id": "prop_lote003_discarded_iron_horse_shoe_and_broken_leather_bridle",
      "name": "Discarded iron horse shoe and broken leather bridle",
      "theme": "Estrada & Viagem 1",
      "full_prompt": "Discarded iron horse shoe and broken leather bridle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 3,
      "image_url": "/assets/props/lote_003/discarded_iron_horse_shoe_and_broken_leather_bridle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote003_shallow_muddy_wagon_wheel_rut_puddle": {
      "id": "prop_lote003_shallow_muddy_wagon_wheel_rut_puddle",
      "name": "Shallow muddy wagon wheel rut puddle",
      "theme": "Estrada & Viagem 1",
      "full_prompt": "Shallow muddy wagon wheel rut puddle, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 3,
      "image_url": "/assets/props/lote_003/shallow_muddy_wagon_wheel_rut_puddle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote003_covered_canvas_wagon_with_driver_bench": {
      "id": "prop_lote003_covered_canvas_wagon_with_driver_bench",
      "name": "Covered canvas wagon with driver bench",
      "theme": "Estrada & Viagem 1",
      "full_prompt": "Covered canvas wagon with driver bench, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 3,
      "image_url": "/assets/props/lote_003/covered_canvas_wagon_with_driver_bench.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote004_toll_gate_wooden_boom_barrier_lowered_across_path": {
      "id": "prop_lote004_toll_gate_wooden_boom_barrier_lowered_across_path",
      "name": "Toll gate wooden boom barrier lowered across path",
      "theme": "Estrada & Viagem 2",
      "full_prompt": "Toll gate wooden boom barrier lowered across path, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 4,
      "image_url": "/assets/props/lote_004/toll_gate_wooden_boom_barrier_lowered_across_path.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote004_roadside_wooden_hitching_post_with_leather_lead_rope": {
      "id": "prop_lote004_roadside_wooden_hitching_post_with_leather_lead_rope",
      "name": "Roadside wooden hitching post with leather lead rope",
      "theme": "Estrada & Viagem 2",
      "full_prompt": "Roadside wooden hitching post with leather lead rope, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 4,
      "image_url": "/assets/props/lote_004/roadside_wooden_hitching_post_with_leather_lead_rope.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote004_horse_trough_made_of_hollowed_log_filled_with_water": {
      "id": "prop_lote004_horse_trough_made_of_hollowed_log_filled_with_water",
      "name": "Horse trough made of hollowed log filled with water",
      "theme": "Estrada & Viagem 2",
      "full_prompt": "Horse trough made of hollowed log filled with water, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 4,
      "image_url": "/assets/props/lote_004/horse_trough_made_of_hollowed_log_filled_with_water.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote004_sack_of_oats_and_spilled_grain_on_cobblestone": {
      "id": "prop_lote004_sack_of_oats_and_spilled_grain_on_cobblestone",
      "name": "Sack of oats and spilled grain on cobblestone",
      "theme": "Estrada & Viagem 2",
      "full_prompt": "Sack of oats and spilled grain on cobblestone, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 4,
      "image_url": "/assets/props/lote_004/sack_of_oats_and_spilled_grain_on_cobblestone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote004_wooden_wheelbarrow_with_iron_rim_filled_with_dirt": {
      "id": "prop_lote004_wooden_wheelbarrow_with_iron_rim_filled_with_dirt",
      "name": "Wooden wheelbarrow with iron rim filled with dirt",
      "theme": "Estrada & Viagem 2",
      "full_prompt": "Wooden wheelbarrow with iron rim filled with dirt, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 4,
      "image_url": "/assets/props/lote_004/wooden_wheelbarrow_with_iron_rim_filled_with_dirt.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote004_broken_wooden_barrel_with_iron_hoops_popped_loose": {
      "id": "prop_lote004_broken_wooden_barrel_with_iron_hoops_popped_loose",
      "name": "Broken wooden barrel with iron hoops popped loose",
      "theme": "Estrada & Viagem 2",
      "full_prompt": "Broken wooden barrel with iron hoops popped loose, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 4,
      "image_url": "/assets/props/lote_004/broken_wooden_barrel_with_iron_hoops_popped_loose.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote004_roadside_shrine_to_the_traveler_deity_with_flowers": {
      "id": "prop_lote004_roadside_shrine_to_the_traveler_deity_with_flowers",
      "name": "Roadside shrine to the traveler deity with flowers",
      "theme": "Estrada & Viagem 2",
      "full_prompt": "Roadside shrine to the traveler deity with flowers, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 4,
      "image_url": "/assets/props/lote_004/roadside_shrine_to_the_traveler_deity_with_flowers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote004_stone_bench_beside_road_carved_with_tree_motifs": {
      "id": "prop_lote004_stone_bench_beside_road_carved_with_tree_motifs",
      "name": "Stone bench beside road carved with tree motifs",
      "theme": "Estrada & Viagem 2",
      "full_prompt": "Stone bench beside road carved with tree motifs, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 4,
      "image_url": "/assets/props/lote_004/stone_bench_beside_road_carved_with_tree_motifs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote004_fallen_oak_log_blocking_half_the_roadway": {
      "id": "prop_lote004_fallen_oak_log_blocking_half_the_roadway",
      "name": "Fallen oak log blocking half the roadway",
      "theme": "Estrada & Viagem 2",
      "full_prompt": "Fallen oak log blocking half the roadway, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 4,
      "image_url": "/assets/props/lote_004/fallen_oak_log_blocking_half_the_roadway.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote005_ancient_mossy_tree_stump_with_glowing_green_mushrooms": {
      "id": "prop_lote005_ancient_mossy_tree_stump_with_glowing_green_mushrooms",
      "name": "Ancient mossy tree stump with glowing green mushrooms",
      "theme": "Floresta Selvagem & Bosque 1",
      "full_prompt": "Ancient mossy tree stump with glowing green mushrooms, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 5,
      "image_url": "/assets/props/lote_005/ancient_mossy_tree_stump_with_glowing_green_mushrooms.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote005_giant_hollow_hollowed_tree_trunk_lying_on_moss": {
      "id": "prop_lote005_giant_hollow_hollowed_tree_trunk_lying_on_moss",
      "name": "Giant hollow hollowed tree trunk lying on moss",
      "theme": "Floresta Selvagem & Bosque 1",
      "full_prompt": "Giant hollow hollowed tree trunk lying on moss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 5,
      "image_url": "/assets/props/lote_005/giant_hollow_hollowed_tree_trunk_lying_on_moss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote005_dense_thorny_blackberry_bramble_bush_patch": {
      "id": "prop_lote005_dense_thorny_blackberry_bramble_bush_patch",
      "name": "Dense thorny blackberry bramble bush patch",
      "theme": "Floresta Selvagem & Bosque 1",
      "full_prompt": "Dense thorny blackberry bramble bush patch, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 5,
      "image_url": "/assets/props/lote_005/dense_thorny_blackberry_bramble_bush_patch.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote005_cluster_of_fairy_ring_bioluminescent_blue_mushrooms": {
      "id": "prop_lote005_cluster_of_fairy_ring_bioluminescent_blue_mushrooms",
      "name": "Cluster of fairy ring bioluminescent blue mushrooms",
      "theme": "Floresta Selvagem & Bosque 1",
      "full_prompt": "Cluster of fairy ring bioluminescent blue mushrooms, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 5,
      "image_url": "/assets/props/lote_005/cluster_of_fairy_ring_bioluminescent_blue_mushrooms.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote005_granite_boulder_covered_in_lichen_and_creeping_ivy": {
      "id": "prop_lote005_granite_boulder_covered_in_lichen_and_creeping_ivy",
      "name": "Granite boulder covered in lichen and creeping ivy",
      "theme": "Floresta Selvagem & Bosque 1",
      "full_prompt": "Granite boulder covered in lichen and creeping ivy, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 5,
      "image_url": "/assets/props/lote_005/granite_boulder_covered_in_lichen_and_creeping_ivy.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote005_fallen_decaying_log_sprouting_polypore_shelf_fungi": {
      "id": "prop_lote005_fallen_decaying_log_sprouting_polypore_shelf_fungi",
      "name": "Fallen decaying log sprouting polypore shelf fungi",
      "theme": "Floresta Selvagem & Bosque 1",
      "full_prompt": "Fallen decaying log sprouting polypore shelf fungi, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 5,
      "image_url": "/assets/props/lote_005/fallen_decaying_log_sprouting_polypore_shelf_fungi.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote005_natural_woodland_dirt_mound_with_badger_burrow_hole": {
      "id": "prop_lote005_natural_woodland_dirt_mound_with_badger_burrow_hole",
      "name": "Natural woodland dirt mound with badger burrow hole",
      "theme": "Floresta Selvagem & Bosque 1",
      "full_prompt": "Natural woodland dirt mound with badger burrow hole, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 5,
      "image_url": "/assets/props/lote_005/natural_woodland_dirt_mound_with_badger_burrow_hole.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote005_pool_of_stagnant_forest_rainwater_with_floating_leaves": {
      "id": "prop_lote005_pool_of_stagnant_forest_rainwater_with_floating_leaves",
      "name": "Pool of stagnant forest rainwater with floating leaves",
      "theme": "Floresta Selvagem & Bosque 1",
      "full_prompt": "Pool of stagnant forest rainwater with floating leaves, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 5,
      "image_url": "/assets/props/lote_005/pool_of_stagnant_forest_rainwater_with_floating_leaves.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote005_patch_of_wild_carnivorous_pitcher_plants": {
      "id": "prop_lote005_patch_of_wild_carnivorous_pitcher_plants",
      "name": "Patch of wild carnivorous pitcher plants",
      "theme": "Floresta Selvagem & Bosque 1",
      "full_prompt": "Patch of wild carnivorous pitcher plants, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 5,
      "image_url": "/assets/props/lote_005/patch_of_wild_carnivorous_pitcher_plants.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote006_giant_spider_egg_sac_webbed_between_tree_roots": {
      "id": "prop_lote006_giant_spider_egg_sac_webbed_between_tree_roots",
      "name": "Giant spider egg sac webbed between tree roots",
      "theme": "Floresta Selvagem & Bosque 2",
      "full_prompt": "Giant spider egg sac webbed between tree roots, flat architectural plan view of upper surface spread on floor",
      "lote": 6,
      "image_url": "/assets/props/lote_006/giant_spider_egg_sac_webbed_between_tree_roots.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote006_overgrown_ancient_elven_boundary_stone_with_moss": {
      "id": "prop_lote006_overgrown_ancient_elven_boundary_stone_with_moss",
      "name": "Overgrown ancient elven boundary stone with moss",
      "theme": "Floresta Selvagem & Bosque 2",
      "full_prompt": "Overgrown ancient elven boundary stone with moss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 6,
      "image_url": "/assets/props/lote_006/overgrown_ancient_elven_boundary_stone_with_moss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote006_pile_of_dried_autumn_leaves_hiding_sharp_pit_trap": {
      "id": "prop_lote006_pile_of_dried_autumn_leaves_hiding_sharp_pit_trap",
      "name": "Pile of dried autumn leaves hiding sharp pit trap",
      "theme": "Floresta Selvagem & Bosque 2",
      "full_prompt": "Pile of dried autumn leaves hiding sharp pit trap, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 6,
      "image_url": "/assets/props/lote_006/pile_of_dried_autumn_leaves_hiding_sharp_pit_trap.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote006_hunters_camouflaged_pitfall_trap_covered_in_foliage": {
      "id": "prop_lote006_hunters_camouflaged_pitfall_trap_covered_in_foliage",
      "name": "Hunters camouflaged pitfall trap covered in foliage",
      "theme": "Floresta Selvagem & Bosque 2",
      "full_prompt": "Hunters camouflaged pitfall trap covered in foliage, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 6,
      "image_url": "/assets/props/lote_006/hunters_camouflaged_pitfall_trap_covered_in_foliage.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote006_druidic_natural_altar_of_unworked_river_stones": {
      "id": "prop_lote006_druidic_natural_altar_of_unworked_river_stones",
      "name": "Druidic natural altar of unworked river stones",
      "theme": "Floresta Selvagem & Bosque 2",
      "full_prompt": "Druidic natural altar of unworked river stones, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 6,
      "image_url": "/assets/props/lote_006/druidic_natural_altar_of_unworked_river_stones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote006_hollow_stump_bee_hive_dripping_wild_golden_honey": {
      "id": "prop_lote006_hollow_stump_bee_hive_dripping_wild_golden_honey",
      "name": "Hollow stump bee hive dripping wild golden honey",
      "theme": "Floresta Selvagem & Bosque 2",
      "full_prompt": "Hollow stump bee hive dripping wild golden honey, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 6,
      "image_url": "/assets/props/lote_006/hollow_stump_bee_hive_dripping_wild_golden_honey.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote006_cluster_of_tall_ferns_and_wild_purple_foxglove": {
      "id": "prop_lote006_cluster_of_tall_ferns_and_wild_purple_foxglove",
      "name": "Cluster of tall ferns and wild purple foxglove",
      "theme": "Floresta Selvagem & Bosque 2",
      "full_prompt": "Cluster of tall ferns and wild purple foxglove, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 6,
      "image_url": "/assets/props/lote_006/cluster_of_tall_ferns_and_wild_purple_foxglove.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote006_shed_antler_of_a_giant_stag_half_buried_in_leaves": {
      "id": "prop_lote006_shed_antler_of_a_giant_stag_half_buried_in_leaves",
      "name": "Shed antler of a giant stag half-buried in leaves",
      "theme": "Floresta Selvagem & Bosque 2",
      "full_prompt": "Shed antler of a giant stag half-buried in leaves, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 6,
      "image_url": "/assets/props/lote_006/shed_antler_of_a_giant_stag_half_buried_in_leaves.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote006_mossy_ancient_stone_sundial_broken_in_woodland": {
      "id": "prop_lote006_mossy_ancient_stone_sundial_broken_in_woodland",
      "name": "Mossy ancient stone sundial broken in woodland",
      "theme": "Floresta Selvagem & Bosque 2",
      "full_prompt": "Mossy ancient stone sundial broken in woodland, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 6,
      "image_url": "/assets/props/lote_006/mossy_ancient_stone_sundial_broken_in_woodland.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote007_bubbling_deep_mud_sinkhole_with_noxious_gas_vapors": {
      "id": "prop_lote007_bubbling_deep_mud_sinkhole_with_noxious_gas_vapors",
      "name": "Bubbling deep mud sinkhole with noxious gas vapors",
      "theme": "Pantano & Charco 1",
      "full_prompt": "Bubbling deep mud sinkhole with noxious gas vapors, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 7,
      "image_url": "/assets/props/lote_007/bubbling_deep_mud_sinkhole_with_noxious_gas_vapors.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote007_patch_of_swamp_cattails_and_tall_marsh_reeds": {
      "id": "prop_lote007_patch_of_swamp_cattails_and_tall_marsh_reeds",
      "name": "Patch of swamp cattails and tall marsh reeds",
      "theme": "Pantano & Charco 1",
      "full_prompt": "Patch of swamp cattails and tall marsh reeds, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 7,
      "image_url": "/assets/props/lote_007/patch_of_swamp_cattails_and_tall_marsh_reeds.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote007_rotting_sunken_rowboat_filled_with_green_pond_scum": {
      "id": "prop_lote007_rotting_sunken_rowboat_filled_with_green_pond_scum",
      "name": "Rotting sunken rowboat filled with green pond scum",
      "theme": "Pantano & Charco 1",
      "full_prompt": "Rotting sunken rowboat filled with green pond scum, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 7,
      "image_url": "/assets/props/lote_007/rotting_sunken_rowboat_filled_with_green_pond_scum.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote007_cluster_of_glowing_swamp_will_o_wisp_marsh_lanterns": {
      "id": "prop_lote007_cluster_of_glowing_swamp_will_o_wisp_marsh_lanterns",
      "name": "Cluster of glowing swamp will-o-wisp marsh lanterns",
      "theme": "Pantano & Charco 1",
      "full_prompt": "Cluster of glowing swamp will-o-wisp marsh lanterns, circular top rim and top center flame circle seen strictly from above",
      "lote": 7,
      "image_url": "/assets/props/lote_007/cluster_of_glowing_swamp_will_o_wisp_marsh_lanterns.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote007_crocodile_nest_of_mounded_mud_and_hatched_eggshells": {
      "id": "prop_lote007_crocodile_nest_of_mounded_mud_and_hatched_eggshells",
      "name": "Crocodile nest of mounded mud and hatched eggshells",
      "theme": "Pantano & Charco 1",
      "full_prompt": "Crocodile nest of mounded mud and hatched eggshells, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 7,
      "image_url": "/assets/props/lote_007/crocodile_nest_of_mounded_mud_and_hatched_eggshells.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote007_half_submerged_bog_oak_log_with_resting_turtle": {
      "id": "prop_lote007_half_submerged_bog_oak_log_with_resting_turtle",
      "name": "Half-submerged bog oak log with resting turtle",
      "theme": "Pantano & Charco 1",
      "full_prompt": "Half-submerged bog oak log with resting turtle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 7,
      "image_url": "/assets/props/lote_007/half_submerged_bog_oak_log_with_resting_turtle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote007_stagnant_swamp_water_hole_covered_in_thick_duckweed": {
      "id": "prop_lote007_stagnant_swamp_water_hole_covered_in_thick_duckweed",
      "name": "Stagnant swamp water hole covered in thick duckweed",
      "theme": "Pantano & Charco 1",
      "full_prompt": "Stagnant swamp water hole covered in thick duckweed, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 7,
      "image_url": "/assets/props/lote_007/stagnant_swamp_water_hole_covered_in_thick_duckweed.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote007_decaying_animal_carcass_half_eaten_in_shallow_mud": {
      "id": "prop_lote007_decaying_animal_carcass_half_eaten_in_shallow_mud",
      "name": "Decaying animal carcass half-eaten in shallow mud",
      "theme": "Pantano & Charco 1",
      "full_prompt": "Decaying animal carcass half-eaten in shallow mud, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 7,
      "image_url": "/assets/props/lote_007/decaying_animal_carcass_half_eaten_in_shallow_mud.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote007_wooden_wooden_swamp_boardwalk_section_with_moss": {
      "id": "prop_lote007_wooden_wooden_swamp_boardwalk_section_with_moss",
      "name": "Wooden wooden swamp boardwalk section with moss",
      "theme": "Pantano & Charco 1",
      "full_prompt": "Wooden wooden swamp boardwalk section with moss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 7,
      "image_url": "/assets/props/lote_007/wooden_wooden_swamp_boardwalk_section_with_moss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote008_hag_cauldron_on_twisted_iron_stand_with_green_broth": {
      "id": "prop_lote008_hag_cauldron_on_twisted_iron_stand_with_green_broth",
      "name": "Hag cauldron on twisted iron stand with green broth",
      "theme": "Pantano & Charco 2",
      "full_prompt": "Hag cauldron on twisted iron stand with green broth, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 8,
      "image_url": "/assets/props/lote_008/hag_cauldron_on_twisted_iron_stand_with_green_broth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote008_totem_made_of_animal_bones_and_woven_willow_sticks": {
      "id": "prop_lote008_totem_made_of_animal_bones_and_woven_willow_sticks",
      "name": "Totem made of animal bones and woven willow sticks",
      "theme": "Pantano & Charco 2",
      "full_prompt": "Totem made of animal bones and woven willow sticks, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 8,
      "image_url": "/assets/props/lote_008/totem_made_of_animal_bones_and_woven_willow_sticks.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote008_witch_hex_bundle_of_feathers": {
      "id": "prop_lote008_witch_hex_bundle_of_feathers",
      "name": "Witch hex bundle of feathers",
      "theme": "Pantano & Charco 2",
      "full_prompt": "Witch hex bundle of feathers, beads and crow skulls, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 8,
      "image_url": "/assets/props/lote_008/witch_hex_bundle_of_feathers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote008_patch_of_quaking_bog_deep_peat_moss_hazard": {
      "id": "prop_lote008_patch_of_quaking_bog_deep_peat_moss_hazard",
      "name": "Patch of quaking bog deep peat moss hazard",
      "theme": "Pantano & Charco 2",
      "full_prompt": "Patch of quaking bog deep peat moss hazard, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 8,
      "image_url": "/assets/props/lote_008/patch_of_quaking_bog_deep_peat_moss_hazard.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote008_swamp_cypress_tree_knees_roots_protruding_from_water": {
      "id": "prop_lote008_swamp_cypress_tree_knees_roots_protruding_from_water",
      "name": "Swamp cypress tree knees roots protruding from water",
      "theme": "Pantano & Charco 2",
      "full_prompt": "Swamp cypress tree knees roots protruding from water, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 8,
      "image_url": "/assets/props/lote_008/swamp_cypress_tree_knees_roots_protruding_from_water.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote008_rusty_iron_manacle_attached_to_sunken_swamp_root": {
      "id": "prop_lote008_rusty_iron_manacle_attached_to_sunken_swamp_root",
      "name": "Rusty iron manacle attached to sunken swamp root",
      "theme": "Pantano & Charco 2",
      "full_prompt": "Rusty iron manacle attached to sunken swamp root, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 8,
      "image_url": "/assets/props/lote_008/rusty_iron_manacle_attached_to_sunken_swamp_root.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote008_clay_jar_sealed_with_wax_floating_in_murky_marsh": {
      "id": "prop_lote008_clay_jar_sealed_with_wax_floating_in_murky_marsh",
      "name": "Clay jar sealed with wax floating in murky marsh",
      "theme": "Pantano & Charco 2",
      "full_prompt": "Clay jar sealed with wax floating in murky marsh, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 8,
      "image_url": "/assets/props/lote_008/clay_jar_sealed_with_wax_floating_in_murky_marsh.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote008_hollow_willow_tree_with_carved_weeping_face": {
      "id": "prop_lote008_hollow_willow_tree_with_carved_weeping_face",
      "name": "Hollow willow tree with carved weeping face",
      "theme": "Pantano & Charco 2",
      "full_prompt": "Hollow willow tree with carved weeping face, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 8,
      "image_url": "/assets/props/lote_008/hollow_willow_tree_with_carved_weeping_face.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote008_sunken_stone_altar_covered_in_marsh_algae": {
      "id": "prop_lote008_sunken_stone_altar_covered_in_marsh_algae",
      "name": "Sunken stone altar covered in marsh algae",
      "theme": "Pantano & Charco 2",
      "full_prompt": "Sunken stone altar covered in marsh algae, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 8,
      "image_url": "/assets/props/lote_008/sunken_stone_altar_covered_in_marsh_algae.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote009_carved_granite_standing_headstone_with_worn_epitaph": {
      "id": "prop_lote009_carved_granite_standing_headstone_with_worn_epitaph",
      "name": "Carved granite standing headstone with worn epitaph",
      "theme": "Cemiterio & Tumulos 1",
      "full_prompt": "Carved granite standing headstone with worn epitaph, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 9,
      "image_url": "/assets/props/lote_009/carved_granite_standing_headstone_with_worn_epitaph.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote009_tilting_crooked_slate_tombstone_covered_in_dark_moss": {
      "id": "prop_lote009_tilting_crooked_slate_tombstone_covered_in_dark_moss",
      "name": "Tilting crooked slate tombstone covered in dark moss",
      "theme": "Cemiterio & Tumulos 1",
      "full_prompt": "Tilting crooked slate tombstone covered in dark moss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 9,
      "image_url": "/assets/props/lote_009/tilting_crooked_slate_tombstone_covered_in_dark_moss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote009_open_freshly_dug_grave_pit_with_pile_of_dark_loam": {
      "id": "prop_lote009_open_freshly_dug_grave_pit_with_pile_of_dark_loam",
      "name": "Open freshly dug grave pit with pile of dark loam",
      "theme": "Cemiterio & Tumulos 1",
      "full_prompt": "Open freshly dug grave pit with pile of dark loam, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 9,
      "image_url": "/assets/props/lote_009/open_freshly_dug_grave_pit_with_pile_of_dark_loam.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote009_gravediggers_shovel_and_pickaxe_stuck_in_dirt_pile": {
      "id": "prop_lote009_gravediggers_shovel_and_pickaxe_stuck_in_dirt_pile",
      "name": "Gravediggers shovel and pickaxe stuck in dirt pile",
      "theme": "Cemiterio & Tumulos 1",
      "full_prompt": "Gravediggers shovel and pickaxe stuck in dirt pile, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 9,
      "image_url": "/assets/props/lote_009/gravediggers_shovel_and_pickaxe_stuck_in_dirt_pile.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote009_stone_sarcophagus_with_heavy_carved_effigy_lid_intact": {
      "id": "prop_lote009_stone_sarcophagus_with_heavy_carved_effigy_lid_intact",
      "name": "Stone sarcophagus with heavy carved effigy lid intact",
      "theme": "Cemiterio & Tumulos 1",
      "full_prompt": "Stone sarcophagus with heavy carved effigy lid intact, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 9,
      "image_url": "/assets/props/lote_009/stone_sarcophagus_with_heavy_carved_effigy_lid_intact.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote009_stone_sarcophagus_with_broken_cracked_lid_revealing_skull": {
      "id": "prop_lote009_stone_sarcophagus_with_broken_cracked_lid_revealing_skull",
      "name": "Stone sarcophagus with broken cracked lid revealing skull",
      "theme": "Cemiterio & Tumulos 1",
      "full_prompt": "Stone sarcophagus with broken cracked lid revealing skull, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 9,
      "image_url": "/assets/props/lote_009/stone_sarcophagus_with_broken_cracked_lid_revealing_skull.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote009_iron_cemetery_fence_gate_rusted_ajar_with_spikes": {
      "id": "prop_lote009_iron_cemetery_fence_gate_rusted_ajar_with_spikes",
      "name": "Iron cemetery fence gate rusted ajar with spikes",
      "theme": "Cemiterio & Tumulos 1",
      "full_prompt": "Iron cemetery fence gate rusted ajar with spikes, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 9,
      "image_url": "/assets/props/lote_009/iron_cemetery_fence_gate_rusted_ajar_with_spikes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote009_grave_mound_covered_in_dried_dead_funeral_flowers": {
      "id": "prop_lote009_grave_mound_covered_in_dried_dead_funeral_flowers",
      "name": "Grave mound covered in dried dead funeral flowers",
      "theme": "Cemiterio & Tumulos 1",
      "full_prompt": "Grave mound covered in dried dead funeral flowers, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 9,
      "image_url": "/assets/props/lote_009/grave_mound_covered_in_dried_dead_funeral_flowers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote009_mausoleum_heavy_iron_double_doors_set_in_stone_frame": {
      "id": "prop_lote009_mausoleum_heavy_iron_double_doors_set_in_stone_frame",
      "name": "Mausoleum heavy iron double doors set in stone frame",
      "theme": "Cemiterio & Tumulos 1",
      "full_prompt": "Mausoleum heavy iron double doors set in stone frame, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 9,
      "image_url": "/assets/props/lote_009/mausoleum_heavy_iron_double_doors_set_in_stone_frame.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote010_stone_angel_funerary_monument_with_broken_weeping_wings": {
      "id": "prop_lote010_stone_angel_funerary_monument_with_broken_weeping_wings",
      "name": "Stone angel funerary monument with broken weeping wings",
      "theme": "Cemiterio & Tumulos 2",
      "full_prompt": "Stone angel funerary monument with broken weeping wings, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 10,
      "image_url": "/assets/props/lote_010/stone_angel_funerary_monument_with_broken_weeping_wings.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote010_wrought_iron_cemetery_lantern_post_with_cracked_glass": {
      "id": "prop_lote010_wrought_iron_cemetery_lantern_post_with_cracked_glass",
      "name": "Wrought iron cemetery lantern post with cracked glass",
      "theme": "Cemiterio & Tumulos 2",
      "full_prompt": "Wrought iron cemetery lantern post with cracked glass, circular top rim and top center flame circle seen strictly from above",
      "lote": 10,
      "image_url": "/assets/props/lote_010/wrought_iron_cemetery_lantern_post_with_cracked_glass.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote010_cenotaph_stone_monument_carved_with_sword_and_shield": {
      "id": "prop_lote010_cenotaph_stone_monument_carved_with_sword_and_shield",
      "name": "Cenotaph stone monument carved with sword and shield",
      "theme": "Cemiterio & Tumulos 2",
      "full_prompt": "Cenotaph stone monument carved with sword and shield, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 10,
      "image_url": "/assets/props/lote_010/cenotaph_stone_monument_carved_with_sword_and_shield.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote010_pile_of_exhumed_human_skulls_and_femurs": {
      "id": "prop_lote010_pile_of_exhumed_human_skulls_and_femurs",
      "name": "Pile of exhumed human skulls and femurs",
      "theme": "Cemiterio & Tumulos 2",
      "full_prompt": "Pile of exhumed human skulls and femurs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 10,
      "image_url": "/assets/props/lote_010/pile_of_exhumed_human_skulls_and_femurs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote010_small_crypt_stone_entrance_hatch_with_iron_pull_ring": {
      "id": "prop_lote010_small_crypt_stone_entrance_hatch_with_iron_pull_ring",
      "name": "Small crypt stone entrance hatch with iron pull ring",
      "theme": "Cemiterio & Tumulos 2",
      "full_prompt": "Small crypt stone entrance hatch with iron pull ring, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 10,
      "image_url": "/assets/props/lote_010/small_crypt_stone_entrance_hatch_with_iron_pull_ring.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote010_stone_gargoyle_perching_low_on_grave_pillar_base": {
      "id": "prop_lote010_stone_gargoyle_perching_low_on_grave_pillar_base",
      "name": "Stone gargoyle perching low on grave pillar base",
      "theme": "Cemiterio & Tumulos 2",
      "full_prompt": "Stone gargoyle perching low on grave pillar base, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 10,
      "image_url": "/assets/props/lote_010/stone_gargoyle_perching_low_on_grave_pillar_base.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote010_grave_marker_cross_made_of_tied_decaying_timber": {
      "id": "prop_lote010_grave_marker_cross_made_of_tied_decaying_timber",
      "name": "Grave marker cross made of tied decaying timber",
      "theme": "Cemiterio & Tumulos 2",
      "full_prompt": "Grave marker cross made of tied decaying timber, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 10,
      "image_url": "/assets/props/lote_010/grave_marker_cross_made_of_tied_decaying_timber.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote010_funeral_bier_draped_in_torn_black_velvet_cloth": {
      "id": "prop_lote010_funeral_bier_draped_in_torn_black_velvet_cloth",
      "name": "Funeral bier draped in torn black velvet cloth",
      "theme": "Cemiterio & Tumulos 2",
      "full_prompt": "Funeral bier draped in torn black velvet cloth, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 10,
      "image_url": "/assets/props/lote_010/funeral_bier_draped_in_torn_black_velvet_cloth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote010_stone_urn_overflowing_with_ancestral_cremated_ashes": {
      "id": "prop_lote010_stone_urn_overflowing_with_ancestral_cremated_ashes",
      "name": "Stone urn overflowing with ancestral cremated ashes",
      "theme": "Cemiterio & Tumulos 2",
      "full_prompt": "Stone urn overflowing with ancestral cremated ashes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 10,
      "image_url": "/assets/props/lote_010/stone_urn_overflowing_with_ancestral_cremated_ashes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote011_wall_alcove_filled_with_neatly_stacked_human_skulls": {
      "id": "prop_lote011_wall_alcove_filled_with_neatly_stacked_human_skulls",
      "name": "Wall alcove filled with neatly stacked human skulls",
      "theme": "Catacumba & Ossuario 1",
      "full_prompt": "Wall alcove filled with neatly stacked human skulls, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 11,
      "image_url": "/assets/props/lote_011/wall_alcove_filled_with_neatly_stacked_human_skulls.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote011_bone_chandelier_holding_half_melted_tallow_candles": {
      "id": "prop_lote011_bone_chandelier_holding_half_melted_tallow_candles",
      "name": "Bone chandelier holding half-melted tallow candles",
      "theme": "Catacumba & Ossuario 1",
      "full_prompt": "Bone chandelier holding half-melted tallow candles, circular top rim and top center flame circle seen strictly from above",
      "lote": 11,
      "image_url": "/assets/props/lote_011/bone_chandelier_holding_half_melted_tallow_candles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote011_stone_embalming_table_with_blood_drainage_grooves": {
      "id": "prop_lote011_stone_embalming_table_with_blood_drainage_grooves",
      "name": "Stone embalming table with blood drainage grooves",
      "theme": "Catacumba & Ossuario 1",
      "full_prompt": "Stone embalming table with blood drainage grooves, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 11,
      "image_url": "/assets/props/lote_011/stone_embalming_table_with_blood_drainage_grooves.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote011_ceramic_canopic_jars_set_of_four_with_animal_lids": {
      "id": "prop_lote011_ceramic_canopic_jars_set_of_four_with_animal_lids",
      "name": "Ceramic canopic jars set of four with animal lids",
      "theme": "Catacumba & Ossuario 1",
      "full_prompt": "Ceramic canopic jars set of four with animal lids, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 11,
      "image_url": "/assets/props/lote_011/ceramic_canopic_jars_set_of_four_with_animal_lids.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote011_pile_of_dusty_funeral_shrouds_and_rotting_linen_wrappings": {
      "id": "prop_lote011_pile_of_dusty_funeral_shrouds_and_rotting_linen_wrappings",
      "name": "Pile of dusty funeral shrouds and rotting linen wrappings",
      "theme": "Catacumba & Ossuario 1",
      "full_prompt": "Pile of dusty funeral shrouds and rotting linen wrappings, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 11,
      "image_url": "/assets/props/lote_011/pile_of_dusty_funeral_shrouds_and_rotting_linen_wrappings.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote011_brass_incense_thurible_burner_hanging_on_chains": {
      "id": "prop_lote011_brass_incense_thurible_burner_hanging_on_chains",
      "name": "Brass incense thurible burner hanging on chains",
      "theme": "Catacumba & Ossuario 1",
      "full_prompt": "Brass incense thurible burner hanging on chains, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 11,
      "image_url": "/assets/props/lote_011/brass_incense_thurible_burner_hanging_on_chains.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote011_wall_niche_with_mummified_ancestor_standing_upright": {
      "id": "prop_lote011_wall_niche_with_mummified_ancestor_standing_upright",
      "name": "Wall niche with mummified ancestor standing upright",
      "theme": "Catacumba & Ossuario 1",
      "full_prompt": "Wall niche with mummified ancestor standing upright, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 11,
      "image_url": "/assets/props/lote_011/wall_niche_with_mummified_ancestor_standing_upright.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote011_stone_ossuary_sarcophagus_slab_with_carved_skeletal_reliefs": {
      "id": "prop_lote011_stone_ossuary_sarcophagus_slab_with_carved_skeletal_reliefs",
      "name": "Stone ossuary sarcophagus slab with carved skeletal reliefs",
      "theme": "Catacumba & Ossuario 1",
      "full_prompt": "Stone ossuary sarcophagus slab with carved skeletal reliefs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 11,
      "image_url": "/assets/props/lote_011/stone_ossuary_sarcophagus_slab_with_carved_skeletal_reliefs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote011_iron_maiden_torture_cabinet_closed_with_cruel_spikes": {
      "id": "prop_lote011_iron_maiden_torture_cabinet_closed_with_cruel_spikes",
      "name": "Iron maiden torture cabinet closed with cruel spikes",
      "theme": "Catacumba & Ossuario 1",
      "full_prompt": "Iron maiden torture cabinet closed with cruel spikes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 11,
      "image_url": "/assets/props/lote_011/iron_maiden_torture_cabinet_closed_with_cruel_spikes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote012_stone_altar_dedicated_to_the_reaper_deity_with_scythe_carving": {
      "id": "prop_lote012_stone_altar_dedicated_to_the_reaper_deity_with_scythe_carving",
      "name": "Stone altar dedicated to the reaper deity with scythe carving",
      "theme": "Catacumba & Ossuario 2",
      "full_prompt": "Stone altar dedicated to the reaper deity with scythe carving, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 12,
      "image_url": "/assets/props/lote_012/stone_altar_dedicated_to_the_reaper_deity_with_scythe_carving.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote012_chalk_drawn_circle_of_necrotic_necromancy_runes": {
      "id": "prop_lote012_chalk_drawn_circle_of_necrotic_necromancy_runes",
      "name": "Chalk-drawn circle of necrotic necromancy runes",
      "theme": "Catacumba & Ossuario 2",
      "full_prompt": "Chalk-drawn circle of necrotic necromancy runes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 12,
      "image_url": "/assets/props/lote_012/chalk_drawn_circle_of_necrotic_necromancy_runes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote012_bronze_brazier_burning_sickly_green_spectral_flame": {
      "id": "prop_lote012_bronze_brazier_burning_sickly_green_spectral_flame",
      "name": "Bronze brazier burning sickly green spectral flame",
      "theme": "Catacumba & Ossuario 2",
      "full_prompt": "Bronze brazier burning sickly green spectral flame, circular top rim and top center flame circle seen strictly from above",
      "lote": 12,
      "image_url": "/assets/props/lote_012/bronze_brazier_burning_sickly_green_spectral_flame.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote012_rusty_iron_cage_suspended_low_containing_skeletal_remains": {
      "id": "prop_lote012_rusty_iron_cage_suspended_low_containing_skeletal_remains",
      "name": "Rusty iron cage suspended low containing skeletal remains",
      "theme": "Catacumba & Ossuario 2",
      "full_prompt": "Rusty iron cage suspended low containing skeletal remains, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 12,
      "image_url": "/assets/props/lote_012/rusty_iron_cage_suspended_low_containing_skeletal_remains.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote012_mortuary_slab_of_cold_granite_with_leather_restraint_straps": {
      "id": "prop_lote012_mortuary_slab_of_cold_granite_with_leather_restraint_straps",
      "name": "Mortuary slab of cold granite with leather restraint straps",
      "theme": "Catacumba & Ossuario 2",
      "full_prompt": "Mortuary slab of cold granite with leather restraint straps, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 12,
      "image_url": "/assets/props/lote_012/mortuary_slab_of_cold_granite_with_leather_restraint_straps.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote012_pile_of_rusted_burial_coins_and_tarnished_silver_talismans": {
      "id": "prop_lote012_pile_of_rusted_burial_coins_and_tarnished_silver_talismans",
      "name": "Pile of rusted burial coins and tarnished silver talismans",
      "theme": "Catacumba & Ossuario 2",
      "full_prompt": "Pile of rusted burial coins and tarnished silver talismans, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 12,
      "image_url": "/assets/props/lote_012/pile_of_rusted_burial_coins_and_tarnished_silver_talismans.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote012_stone_lectern_supporting_a_heavy_tome_bound_in_flesh": {
      "id": "prop_lote012_stone_lectern_supporting_a_heavy_tome_bound_in_flesh",
      "name": "Stone lectern supporting a heavy tome bound in flesh",
      "theme": "Catacumba & Ossuario 2",
      "full_prompt": "Stone lectern supporting a heavy tome bound in flesh, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 12,
      "image_url": "/assets/props/lote_012/stone_lectern_supporting_a_heavy_tome_bound_in_flesh.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote012_cracked_clay_urn_leaking_thick_black_embalming_resin": {
      "id": "prop_lote012_cracked_clay_urn_leaking_thick_black_embalming_resin",
      "name": "Cracked clay urn leaking thick black embalming resin",
      "theme": "Catacumba & Ossuario 2",
      "full_prompt": "Cracked clay urn leaking thick black embalming resin, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 12,
      "image_url": "/assets/props/lote_012/cracked_clay_urn_leaking_thick_black_embalming_resin.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote012_pair_of_wrought_iron_funeral_candelabras_with_black_wax": {
      "id": "prop_lote012_pair_of_wrought_iron_funeral_candelabras_with_black_wax",
      "name": "Pair of wrought iron funeral candelabras with black wax",
      "theme": "Catacumba & Ossuario 2",
      "full_prompt": "Pair of wrought iron funeral candelabras with black wax, circular top rim and top center flame circle seen strictly from above",
      "lote": 12,
      "image_url": "/assets/props/lote_012/pair_of_wrought_iron_funeral_candelabras_with_black_wax.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote013_heavy_wooden_pillory_stocks_with_neck_and_wrist_holes": {
      "id": "prop_lote013_heavy_wooden_pillory_stocks_with_neck_and_wrist_holes",
      "name": "Heavy wooden pillory stocks with neck and wrist holes",
      "theme": "Masmorra & Prisao 1",
      "full_prompt": "Heavy wooden pillory stocks with neck and wrist holes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 13,
      "image_url": "/assets/props/lote_013/heavy_wooden_pillory_stocks_with_neck_and_wrist_holes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote013_wooden_torture_rack_with_wooden_rollers_and_crank_wheels": {
      "id": "prop_lote013_wooden_torture_rack_with_wooden_rollers_and_crank_wheels",
      "name": "Wooden torture rack with wooden rollers and crank wheels",
      "theme": "Masmorra & Prisao 1",
      "full_prompt": "Wooden torture rack with wooden rollers and crank wheels, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 13,
      "image_url": "/assets/props/lote_013/wooden_torture_rack_with_wooden_rollers_and_crank_wheels.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote013_iron_gibbet_cage_hanging_empty_with_swinging_chains": {
      "id": "prop_lote013_iron_gibbet_cage_hanging_empty_with_swinging_chains",
      "name": "Iron gibbet cage hanging empty with swinging chains",
      "theme": "Masmorra & Prisao 1",
      "full_prompt": "Iron gibbet cage hanging empty with swinging chains, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 13,
      "image_url": "/assets/props/lote_013/iron_gibbet_cage_hanging_empty_with_swinging_chains.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote013_prisoner_cot_wooden_bunk_with_moldy_straw_mattress": {
      "id": "prop_lote013_prisoner_cot_wooden_bunk_with_moldy_straw_mattress",
      "name": "Prisoner cot wooden bunk with moldy straw mattress",
      "theme": "Masmorra & Prisao 1",
      "full_prompt": "Prisoner cot wooden bunk with moldy straw mattress, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 13,
      "image_url": "/assets/props/lote_013/prisoner_cot_wooden_bunk_with_moldy_straw_mattress.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote013_wall_iron_shackle_ring_anchored_into_dungeon_stone": {
      "id": "prop_lote013_wall_iron_shackle_ring_anchored_into_dungeon_stone",
      "name": "Wall iron shackle ring anchored into dungeon stone",
      "theme": "Masmorra & Prisao 1",
      "full_prompt": "Wall iron shackle ring anchored into dungeon stone, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 13,
      "image_url": "/assets/props/lote_013/wall_iron_shackle_ring_anchored_into_dungeon_stone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote013_iron_ball_and_chain_weight_resting_on_flagstones": {
      "id": "prop_lote013_iron_ball_and_chain_weight_resting_on_flagstones",
      "name": "Iron ball and chain weight resting on flagstones",
      "theme": "Masmorra & Prisao 1",
      "full_prompt": "Iron ball and chain weight resting on flagstones, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 13,
      "image_url": "/assets/props/lote_013/iron_ball_and_chain_weight_resting_on_flagstones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote013_iron_dungeon_cell_door_heavy_bars_with_keyhole_latch": {
      "id": "prop_lote013_iron_dungeon_cell_door_heavy_bars_with_keyhole_latch",
      "name": "Iron dungeon cell door heavy bars with keyhole latch",
      "theme": "Masmorra & Prisao 1",
      "full_prompt": "Iron dungeon cell door heavy bars with keyhole latch, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 13,
      "image_url": "/assets/props/lote_013/iron_dungeon_cell_door_heavy_bars_with_keyhole_latch.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote013_cast_iron_brazier_with_red_hot_branding_irons": {
      "id": "prop_lote013_cast_iron_brazier_with_red_hot_branding_irons",
      "name": "Cast iron brazier with red hot branding irons",
      "theme": "Masmorra & Prisao 1",
      "full_prompt": "Cast iron brazier with red hot branding irons, circular top rim and top center flame circle seen strictly from above",
      "lote": 13,
      "image_url": "/assets/props/lote_013/cast_iron_brazier_with_red_hot_branding_irons.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote013_torturers_wooden_workbench_with_pincers": {
      "id": "prop_lote013_torturers_wooden_workbench_with_pincers",
      "name": "Torturers wooden workbench with pincers",
      "theme": "Masmorra & Prisao 1",
      "full_prompt": "Torturers wooden workbench with pincers, tongs and blades, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 13,
      "image_url": "/assets/props/lote_013/torturers_wooden_workbench_with_pincers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote014_guards_wooden_gaming_table_with_dice_cup_and_ale_mug": {
      "id": "prop_lote014_guards_wooden_gaming_table_with_dice_cup_and_ale_mug",
      "name": "Guards wooden gaming table with dice cup and ale mug",
      "theme": "Masmorra & Prisao 2",
      "full_prompt": "Guards wooden gaming table with dice cup and ale mug, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 14,
      "image_url": "/assets/props/lote_014/guards_wooden_gaming_table_with_dice_cup_and_ale_mug.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote014_iron_weapon_rack_holding_two_rusty_halberds_and_clubs": {
      "id": "prop_lote014_iron_weapon_rack_holding_two_rusty_halberds_and_clubs",
      "name": "Iron weapon rack holding two rusty halberds and clubs",
      "theme": "Masmorra & Prisao 2",
      "full_prompt": "Iron weapon rack holding two rusty halberds and clubs, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 14,
      "image_url": "/assets/props/lote_014/iron_weapon_rack_holding_two_rusty_halberds_and_clubs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote014_iron_key_ring_on_hook_with_heavy_jailers_keys": {
      "id": "prop_lote014_iron_key_ring_on_hook_with_heavy_jailers_keys",
      "name": "Iron key ring on hook with heavy jailers keys",
      "theme": "Masmorra & Prisao 2",
      "full_prompt": "Iron key ring on hook with heavy jailers keys, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 14,
      "image_url": "/assets/props/lote_014/iron_key_ring_on_hook_with_heavy_jailers_keys.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote014_bucket_dungeon_toilet_chamber_pot_on_stone_floor": {
      "id": "prop_lote014_bucket_dungeon_toilet_chamber_pot_on_stone_floor",
      "name": "Bucket dungeon toilet chamber pot on stone floor",
      "theme": "Masmorra & Prisao 2",
      "full_prompt": "Bucket dungeon toilet chamber pot on stone floor, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 14,
      "image_url": "/assets/props/lote_014/bucket_dungeon_toilet_chamber_pot_on_stone_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote014_pile_of_damp_mildewed_straw_bedding_on_dungeon_floor": {
      "id": "prop_lote014_pile_of_damp_mildewed_straw_bedding_on_dungeon_floor",
      "name": "Pile of damp mildewed straw bedding on dungeon floor",
      "theme": "Masmorra & Prisao 2",
      "full_prompt": "Pile of damp mildewed straw bedding on dungeon floor, flat architectural plan view of upper surface spread on floor",
      "lote": 14,
      "image_url": "/assets/props/lote_014/pile_of_damp_mildewed_straw_bedding_on_dungeon_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote014_heavy_oak_spiked_iron_reinforced_dungeon_portcullis": {
      "id": "prop_lote014_heavy_oak_spiked_iron_reinforced_dungeon_portcullis",
      "name": "Heavy oak spiked iron-reinforced dungeon portcullis",
      "theme": "Masmorra & Prisao 2",
      "full_prompt": "Heavy oak spiked iron-reinforced dungeon portcullis, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 14,
      "image_url": "/assets/props/lote_014/heavy_oak_spiked_iron_reinforced_dungeon_portcullis.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote014_spiked_pit_trap_floor_grate_made_of_rusted_iron_bars": {
      "id": "prop_lote014_spiked_pit_trap_floor_grate_made_of_rusted_iron_bars",
      "name": "Spiked pit trap floor grate made of rusted iron bars",
      "theme": "Masmorra & Prisao 2",
      "full_prompt": "Spiked pit trap floor grate made of rusted iron bars, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 14,
      "image_url": "/assets/props/lote_014/spiked_pit_trap_floor_grate_made_of_rusted_iron_bars.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote014_iron_wall_sconce_with_guttering_smoky_pitch_torch": {
      "id": "prop_lote014_iron_wall_sconce_with_guttering_smoky_pitch_torch",
      "name": "Iron wall sconce with guttering smoky pitch torch",
      "theme": "Masmorra & Prisao 2",
      "full_prompt": "Iron wall sconce with guttering smoky pitch torch, circular top rim and top center flame circle seen strictly from above",
      "lote": 14,
      "image_url": "/assets/props/lote_014/iron_wall_sconce_with_guttering_smoky_pitch_torch.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote014_dungeon_drain_circular_floor_grate_with_trickling_slime": {
      "id": "prop_lote014_dungeon_drain_circular_floor_grate_with_trickling_slime",
      "name": "Dungeon drain circular floor grate with trickling slime",
      "theme": "Masmorra & Prisao 2",
      "full_prompt": "Dungeon drain circular floor grate with trickling slime, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 14,
      "image_url": "/assets/props/lote_014/dungeon_drain_circular_floor_grate_with_trickling_slime.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote015_alchemists_workbench_covered_in_glass_retorts_and_tubes": {
      "id": "prop_lote015_alchemists_workbench_covered_in_glass_retorts_and_tubes",
      "name": "Alchemists workbench covered in glass retorts and tubes",
      "theme": "Laboratorio Proibido 1",
      "full_prompt": "Alchemists workbench covered in glass retorts and tubes, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 15,
      "image_url": "/assets/props/lote_015/alchemists_workbench_covered_in_glass_retorts_and_tubes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote015_large_glass_specimen_vat_with_mutated_embryo_inside": {
      "id": "prop_lote015_large_glass_specimen_vat_with_mutated_embryo_inside",
      "name": "Large glass specimen vat with mutated embryo inside",
      "theme": "Laboratorio Proibido 1",
      "full_prompt": "Large glass specimen vat with mutated embryo inside, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 15,
      "image_url": "/assets/props/lote_015/large_glass_specimen_vat_with_mutated_embryo_inside.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote015_dissecting_table_with_copper_gutters_and_restraint_clamps": {
      "id": "prop_lote015_dissecting_table_with_copper_gutters_and_restraint_clamps",
      "name": "Dissecting table with copper gutters and restraint clamps",
      "theme": "Laboratorio Proibido 1",
      "full_prompt": "Dissecting table with copper gutters and restraint clamps, circular top rim and top center flame circle seen strictly from above",
      "lote": 15,
      "image_url": "/assets/props/lote_015/dissecting_table_with_copper_gutters_and_restraint_clamps.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote015_distillation_apparatus_with_brass_coils_and_bubbling_flask": {
      "id": "prop_lote015_distillation_apparatus_with_brass_coils_and_bubbling_flask",
      "name": "Distillation apparatus with brass coils and bubbling flask",
      "theme": "Laboratorio Proibido 1",
      "full_prompt": "Distillation apparatus with brass coils and bubbling flask, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 15,
      "image_url": "/assets/props/lote_015/distillation_apparatus_with_brass_coils_and_bubbling_flask.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote015_wooden_bookshelf_stacked_with_esoteric_grimoires_and_jars": {
      "id": "prop_lote015_wooden_bookshelf_stacked_with_esoteric_grimoires_and_jars",
      "name": "Wooden bookshelf stacked with esoteric grimoires and jars",
      "theme": "Laboratorio Proibido 1",
      "full_prompt": "Wooden bookshelf stacked with esoteric grimoires and jars, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 15,
      "image_url": "/assets/props/lote_015/wooden_bookshelf_stacked_with_esoteric_grimoires_and_jars.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote015_mortar_and_pestle_grinding_luminous_purple_crystal_dust": {
      "id": "prop_lote015_mortar_and_pestle_grinding_luminous_purple_crystal_dust",
      "name": "Mortar and pestle grinding luminous purple crystal dust",
      "theme": "Laboratorio Proibido 1",
      "full_prompt": "Mortar and pestle grinding luminous purple crystal dust, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 15,
      "image_url": "/assets/props/lote_015/mortar_and_pestle_grinding_luminous_purple_crystal_dust.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote015_alchemical_scale_brass_balance_measuring_powder_grains": {
      "id": "prop_lote015_alchemical_scale_brass_balance_measuring_powder_grains",
      "name": "Alchemical scale brass balance measuring powder grains",
      "theme": "Laboratorio Proibido 1",
      "full_prompt": "Alchemical scale brass balance measuring powder grains, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 15,
      "image_url": "/assets/props/lote_015/alchemical_scale_brass_balance_measuring_powder_grains.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote015_cabinet_of_pickled_organs_and_monstrosity_eyes_in_brine": {
      "id": "prop_lote015_cabinet_of_pickled_organs_and_monstrosity_eyes_in_brine",
      "name": "Cabinet of pickled organs and monstrosity eyes in brine",
      "theme": "Laboratorio Proibido 1",
      "full_prompt": "Cabinet of pickled organs and monstrosity eyes in brine, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 15,
      "image_url": "/assets/props/lote_015/cabinet_of_pickled_organs_and_monstrosity_eyes_in_brine.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote015_shattered_glass_beaker_with_smoking_acidic_green_puddle": {
      "id": "prop_lote015_shattered_glass_beaker_with_smoking_acidic_green_puddle",
      "name": "Shattered glass beaker with smoking acidic green puddle",
      "theme": "Laboratorio Proibido 1",
      "full_prompt": "Shattered glass beaker with smoking acidic green puddle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 15,
      "image_url": "/assets/props/lote_015/shattered_glass_beaker_with_smoking_acidic_green_puddle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote016_homunculus_incubation_jar_bubbling_with_pink_nutrient_fluid": {
      "id": "prop_lote016_homunculus_incubation_jar_bubbling_with_pink_nutrient_fluid",
      "name": "Homunculus incubation jar bubbling with pink nutrient fluid",
      "theme": "Laboratorio Proibido 2",
      "full_prompt": "Homunculus incubation jar bubbling with pink nutrient fluid, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 16,
      "image_url": "/assets/props/lote_016/homunculus_incubation_jar_bubbling_with_pink_nutrient_fluid.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote016_ley_line_arcane_focal_crystal_glowing_with_blue_lightning": {
      "id": "prop_lote016_ley_line_arcane_focal_crystal_glowing_with_blue_lightning",
      "name": "Ley line arcane focal crystal glowing with blue lightning",
      "theme": "Laboratorio Proibido 2",
      "full_prompt": "Ley line arcane focal crystal glowing with blue lightning, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 16,
      "image_url": "/assets/props/lote_016/ley_line_arcane_focal_crystal_glowing_with_blue_lightning.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote016_chalk_transmutation_circle_drawn_with_planetary_sigils": {
      "id": "prop_lote016_chalk_transmutation_circle_drawn_with_planetary_sigils",
      "name": "Chalk transmutation circle drawn with planetary sigils",
      "theme": "Laboratorio Proibido 2",
      "full_prompt": "Chalk transmutation circle drawn with planetary sigils, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 16,
      "image_url": "/assets/props/lote_016/chalk_transmutation_circle_drawn_with_planetary_sigils.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote016_small_brass_alembic_furnace_with_glowing_charcoal_embers": {
      "id": "prop_lote016_small_brass_alembic_furnace_with_glowing_charcoal_embers",
      "name": "Small brass alembic furnace with glowing charcoal embers",
      "theme": "Laboratorio Proibido 2",
      "full_prompt": "Small brass alembic furnace with glowing charcoal embers, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 16,
      "image_url": "/assets/props/lote_016/small_brass_alembic_furnace_with_glowing_charcoal_embers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote016_iron_vivisection_tool_set_in_rolled_velvet_pouch": {
      "id": "prop_lote016_iron_vivisection_tool_set_in_rolled_velvet_pouch",
      "name": "Iron vivisection tool set in rolled velvet pouch",
      "theme": "Laboratorio Proibido 2",
      "full_prompt": "Iron vivisection tool set in rolled velvet pouch, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 16,
      "image_url": "/assets/props/lote_016/iron_vivisection_tool_set_in_rolled_velvet_pouch.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote016_jar_of_dried_mandrake_roots_shaped_like_shrieking_humans": {
      "id": "prop_lote016_jar_of_dried_mandrake_roots_shaped_like_shrieking_humans",
      "name": "Jar of dried mandrake roots shaped like shrieking humans",
      "theme": "Laboratorio Proibido 2",
      "full_prompt": "Jar of dried mandrake roots shaped like shrieking humans, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 16,
      "image_url": "/assets/props/lote_016/jar_of_dried_mandrake_roots_shaped_like_shrieking_humans.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote016_astronomical_astrolabe_on_heavy_brass_tripod_mount": {
      "id": "prop_lote016_astronomical_astrolabe_on_heavy_brass_tripod_mount",
      "name": "Astronomical astrolabe on heavy brass tripod mount",
      "theme": "Laboratorio Proibido 2",
      "full_prompt": "Astronomical astrolabe on heavy brass tripod mount, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 16,
      "image_url": "/assets/props/lote_016/astronomical_astrolabe_on_heavy_brass_tripod_mount.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote016_spellbook_open_on_obsidian_pedestal_with_drifting_arcane_sparks": {
      "id": "prop_lote016_spellbook_open_on_obsidian_pedestal_with_drifting_arcane_sparks",
      "name": "Spellbook open on obsidian pedestal with drifting arcane sparks",
      "theme": "Laboratorio Proibido 2",
      "full_prompt": "Spellbook open on obsidian pedestal with drifting arcane sparks, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 16,
      "image_url": "/assets/props/lote_016/spellbook_open_on_obsidian_pedestal_with_drifting_arcane_sparks.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote016_ruptured_containment_sphere_with_leaked_purple_sludge": {
      "id": "prop_lote016_ruptured_containment_sphere_with_leaked_purple_sludge",
      "name": "Ruptured containment sphere with leaked purple sludge",
      "theme": "Laboratorio Proibido 2",
      "full_prompt": "Ruptured containment sphere with leaked purple sludge, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 16,
      "image_url": "/assets/props/lote_016/ruptured_containment_sphere_with_leaked_purple_sludge.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote017_gilded_royal_throne_with_crimson_velvet_high_backrest": {
      "id": "prop_lote017_gilded_royal_throne_with_crimson_velvet_high_backrest",
      "name": "Gilded royal throne with crimson velvet high backrest",
      "theme": "Salao do Trono & Nobreza 1",
      "full_prompt": "Gilded royal throne with crimson velvet high backrest, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 17,
      "image_url": "/assets/props/lote_017/gilded_royal_throne_with_crimson_velvet_high_backrest.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote017_ornate_red_velvet_runner_carpet_with_gold_embroidered_trim": {
      "id": "prop_lote017_ornate_red_velvet_runner_carpet_with_gold_embroidered_trim",
      "name": "Ornate red velvet runner carpet with gold embroidered trim",
      "theme": "Salao do Trono & Nobreza 1",
      "full_prompt": "Ornate red velvet runner carpet with gold embroidered trim, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 17,
      "image_url": "/assets/props/lote_017/ornate_red_velvet_runner_carpet_with_gold_embroidered_trim.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote017_royal_banquet_table_laid_with_silver_platters_and_crystal_goblets": {
      "id": "prop_lote017_royal_banquet_table_laid_with_silver_platters_and_crystal_goblets",
      "name": "Royal banquet table laid with silver platters and crystal goblets",
      "theme": "Salao do Trono & Nobreza 1",
      "full_prompt": "Royal banquet table laid with silver platters and crystal goblets, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 17,
      "image_url": "/assets/props/lote_017/royal_banquet_table_laid_with_silver_platters_and_crystal_goblets.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote017_high_backed_carved_oak_lordly_dining_chair": {
      "id": "prop_lote017_high_backed_carved_oak_lordly_dining_chair",
      "name": "High backed carved oak lordly dining chair",
      "theme": "Salao do Trono & Nobreza 1",
      "full_prompt": "High backed carved oak lordly dining chair, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 17,
      "image_url": "/assets/props/lote_017/high_backed_carved_oak_lordly_dining_chair.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote017_grand_marble_fireplace_with_burning_birch_logs_and_mantelpiece": {
      "id": "prop_lote017_grand_marble_fireplace_with_burning_birch_logs_and_mantelpiece",
      "name": "Grand marble fireplace with burning birch logs and mantelpiece",
      "theme": "Salao do Trono & Nobreza 1",
      "full_prompt": "Grand marble fireplace with burning birch logs and mantelpiece, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 17,
      "image_url": "/assets/props/lote_017/grand_marble_fireplace_with_burning_birch_logs_and_mantelpiece.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote017_large_heraldic_wall_tapestry_depicting_lion_and_crown": {
      "id": "prop_lote017_large_heraldic_wall_tapestry_depicting_lion_and_crown",
      "name": "Large heraldic wall tapestry depicting lion and crown",
      "theme": "Salao do Trono & Nobreza 1",
      "full_prompt": "Large heraldic wall tapestry depicting lion and crown, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 17,
      "image_url": "/assets/props/lote_017/large_heraldic_wall_tapestry_depicting_lion_and_crown.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote017_full_suit_of_plate_armor_standing_display_with_halberd": {
      "id": "prop_lote017_full_suit_of_plate_armor_standing_display_with_halberd",
      "name": "Full suit of plate armor standing display with halberd",
      "theme": "Salao do Trono & Nobreza 1",
      "full_prompt": "Full suit of plate armor standing display with halberd, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 17,
      "image_url": "/assets/props/lote_017/full_suit_of_plate_armor_standing_display_with_halberd.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote017_ornate_brass_standing_candelabra_holding_12_beeswax_candles": {
      "id": "prop_lote017_ornate_brass_standing_candelabra_holding_12_beeswax_candles",
      "name": "Ornate brass standing candelabra holding 12 beeswax candles",
      "theme": "Salao do Trono & Nobreza 1",
      "full_prompt": "Ornate brass standing candelabra holding 12 beeswax candles, circular top rim and top center flame circle seen strictly from above",
      "lote": 17,
      "image_url": "/assets/props/lote_017/ornate_brass_standing_candelabra_holding_12_beeswax_candles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote017_carved_marble_pedestal_supporting_a_golden_royal_bust": {
      "id": "prop_lote017_carved_marble_pedestal_supporting_a_golden_royal_bust",
      "name": "Carved marble pedestal supporting a golden royal bust",
      "theme": "Salao do Trono & Nobreza 1",
      "full_prompt": "Carved marble pedestal supporting a golden royal bust, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 17,
      "image_url": "/assets/props/lote_017/carved_marble_pedestal_supporting_a_golden_royal_bust.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote018_pile_of_loose_gold_ingots_and_silver_coins_on_royal_carpet": {
      "id": "prop_lote018_pile_of_loose_gold_ingots_and_silver_coins_on_royal_carpet",
      "name": "Pile of loose gold ingots and silver coins on royal carpet",
      "theme": "Salao do Trono & Nobreza 2",
      "full_prompt": "Pile of loose gold ingots and silver coins on royal carpet, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 18,
      "image_url": "/assets/props/lote_018/pile_of_loose_gold_ingots_and_silver_coins_on_royal_carpet.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote018_lordly_throne_footstool_cushioned_in_crimson_velvet_and_gold_trim": {
      "id": "prop_lote018_lordly_throne_footstool_cushioned_in_crimson_velvet_and_gold_trim",
      "name": "Lordly throne footstool cushioned in crimson velvet and gold trim",
      "theme": "Salao do Trono & Nobreza 2",
      "full_prompt": "Lordly throne footstool cushioned in crimson velvet and gold trim, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 18,
      "image_url": "/assets/props/lote_018/lordly_throne_footstool_cushioned_in_crimson_velvet_and_gold_trim.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote018_royal_strategy_map_table_with_miniature_wooden_army_markers": {
      "id": "prop_lote018_royal_strategy_map_table_with_miniature_wooden_army_markers",
      "name": "Royal strategy map table with miniature wooden army markers",
      "theme": "Salao do Trono & Nobreza 2",
      "full_prompt": "Royal strategy map table with miniature wooden army markers, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 18,
      "image_url": "/assets/props/lote_018/royal_strategy_map_table_with_miniature_wooden_army_markers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote018_ornate_carved_wooden_wardrobe_wardrobe_with_gold_leaf_handles": {
      "id": "prop_lote018_ornate_carved_wooden_wardrobe_wardrobe_with_gold_leaf_handles",
      "name": "Ornate carved wooden wardrobe wardrobe with gold leaf handles",
      "theme": "Salao do Trono & Nobreza 2",
      "full_prompt": "Ornate carved wooden wardrobe wardrobe with gold leaf handles, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 18,
      "image_url": "/assets/props/lote_018/ornate_carved_wooden_wardrobe_wardrobe_with_gold_leaf_handles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote018_velvet_royal_canopy_bed_with_gold_tasseled_valance": {
      "id": "prop_lote018_velvet_royal_canopy_bed_with_gold_tasseled_valance",
      "name": "Velvet royal canopy bed with gold tasseled valance",
      "theme": "Salao do Trono & Nobreza 2",
      "full_prompt": "Velvet royal canopy bed with gold tasseled valance, flat architectural plan view of upper surface spread on floor",
      "lote": 18,
      "image_url": "/assets/props/lote_018/velvet_royal_canopy_bed_with_gold_tasseled_valance.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote018_lordly_writing_desk_with_quill": {
      "id": "prop_lote018_lordly_writing_desk_with_quill",
      "name": "Lordly writing desk with quill",
      "theme": "Salao do Trono & Nobreza 2",
      "full_prompt": "Lordly writing desk with quill, inkpot and wax seal stamp, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 18,
      "image_url": "/assets/props/lote_018/lordly_writing_desk_with_quill.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote018_gilded_harp_with_mother_of_pearl_inlay_on_wooden_stand": {
      "id": "prop_lote018_gilded_harp_with_mother_of_pearl_inlay_on_wooden_stand",
      "name": "Gilded harp with mother-of-pearl inlay on wooden stand",
      "theme": "Salao do Trono & Nobreza 2",
      "full_prompt": "Gilded harp with mother-of-pearl inlay on wooden stand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 18,
      "image_url": "/assets/props/lote_018/gilded_harp_with_mother_of_pearl_inlay_on_wooden_stand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote018_decorative_ceramic_royal_vase_with_painted_mythical_beasts": {
      "id": "prop_lote018_decorative_ceramic_royal_vase_with_painted_mythical_beasts",
      "name": "Decorative ceramic royal vase with painted mythical beasts",
      "theme": "Salao do Trono & Nobreza 2",
      "full_prompt": "Decorative ceramic royal vase with painted mythical beasts, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 18,
      "image_url": "/assets/props/lote_018/decorative_ceramic_royal_vase_with_painted_mythical_beasts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote018_bearskin_rug_with_realistic_head_laid_across_stone_floor": {
      "id": "prop_lote018_bearskin_rug_with_realistic_head_laid_across_stone_floor",
      "name": "Bearskin rug with realistic head laid across stone floor",
      "theme": "Salao do Trono & Nobreza 2",
      "full_prompt": "Bearskin rug with realistic head laid across stone floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 18,
      "image_url": "/assets/props/lote_018/bearskin_rug_with_realistic_head_laid_across_stone_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote019_heavy_oak_weapon_rack_holding_five_longswords_and_scabbards": {
      "id": "prop_lote019_heavy_oak_weapon_rack_holding_five_longswords_and_scabbards",
      "name": "Heavy oak weapon rack holding five longswords and scabbards",
      "theme": "Armaria & Guarda do Castelo 1",
      "full_prompt": "Heavy oak weapon rack holding five longswords and scabbards, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 19,
      "image_url": "/assets/props/lote_019/heavy_oak_weapon_rack_holding_five_longswords_and_scabbards.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote019_shield_rack_holding_three_painted_kite_shields_and_heaters": {
      "id": "prop_lote019_shield_rack_holding_three_painted_kite_shields_and_heaters",
      "name": "Shield rack holding three painted kite shields and heaters",
      "theme": "Armaria & Guarda do Castelo 1",
      "full_prompt": "Shield rack holding three painted kite shields and heaters, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 19,
      "image_url": "/assets/props/lote_019/shield_rack_holding_three_painted_kite_shields_and_heaters.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote019_archers_fletching_workbench_with_arrow_bundles_and_feathers": {
      "id": "prop_lote019_archers_fletching_workbench_with_arrow_bundles_and_feathers",
      "name": "Archers fletching workbench with arrow bundles and feathers",
      "theme": "Armaria & Guarda do Castelo 1",
      "full_prompt": "Archers fletching workbench with arrow bundles and feathers, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 19,
      "image_url": "/assets/props/lote_019/archers_fletching_workbench_with_arrow_bundles_and_feathers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote019_barrel_filled_with_forty_bodkin_point_iron_tipped_arrows": {
      "id": "prop_lote019_barrel_filled_with_forty_bodkin_point_iron_tipped_arrows",
      "name": "Barrel filled with forty bodkin point iron-tipped arrows",
      "theme": "Armaria & Guarda do Castelo 1",
      "full_prompt": "Barrel filled with forty bodkin point iron-tipped arrows, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 19,
      "image_url": "/assets/props/lote_019/barrel_filled_with_forty_bodkin_point_iron_tipped_arrows.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote019_archery_practice_straw_target_on_wooden_tripod_stand": {
      "id": "prop_lote019_archery_practice_straw_target_on_wooden_tripod_stand",
      "name": "Archery practice straw target on wooden tripod stand",
      "theme": "Armaria & Guarda do Castelo 1",
      "full_prompt": "Archery practice straw target on wooden tripod stand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 19,
      "image_url": "/assets/props/lote_019/archery_practice_straw_target_on_wooden_tripod_stand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote019_straw_archery_target_riddled_with_five_lodged_arrows": {
      "id": "prop_lote019_straw_archery_target_riddled_with_five_lodged_arrows",
      "name": "Straw archery target riddled with five lodged arrows",
      "theme": "Armaria & Guarda do Castelo 1",
      "full_prompt": "Straw archery target riddled with five lodged arrows, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 19,
      "image_url": "/assets/props/lote_019/straw_archery_target_riddled_with_five_lodged_arrows.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote019_wooden_armor_stand_holding_a_chainmail_hauberk_and_coif": {
      "id": "prop_lote019_wooden_armor_stand_holding_a_chainmail_hauberk_and_coif",
      "name": "Wooden armor stand holding a chainmail hauberk and coif",
      "theme": "Armaria & Guarda do Castelo 1",
      "full_prompt": "Wooden armor stand holding a chainmail hauberk and coif, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 19,
      "image_url": "/assets/props/lote_019/wooden_armor_stand_holding_a_chainmail_hauberk_and_coif.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote019_armorer_whetstone_grindstone_wheel_with_foot_pedal_treadle": {
      "id": "prop_lote019_armorer_whetstone_grindstone_wheel_with_foot_pedal_treadle",
      "name": "Armorer whetstone grindstone wheel with foot pedal treadle",
      "theme": "Armaria & Guarda do Castelo 1",
      "full_prompt": "Armorer whetstone grindstone wheel with foot pedal treadle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 19,
      "image_url": "/assets/props/lote_019/armorer_whetstone_grindstone_wheel_with_foot_pedal_treadle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote019_blacksmiths_heavy_iron_anvil_mounted_on_oak_tree_log": {
      "id": "prop_lote019_blacksmiths_heavy_iron_anvil_mounted_on_oak_tree_log",
      "name": "Blacksmiths heavy iron anvil mounted on oak tree log",
      "theme": "Armaria & Guarda do Castelo 1",
      "full_prompt": "Blacksmiths heavy iron anvil mounted on oak tree log, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 19,
      "image_url": "/assets/props/lote_019/blacksmiths_heavy_iron_anvil_mounted_on_oak_tree_log.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote020_forge_hearth_with_glowing_red_coals_and_bellows": {
      "id": "prop_lote020_forge_hearth_with_glowing_red_coals_and_bellows",
      "name": "Forge hearth with glowing red coals and bellows",
      "theme": "Armaria & Guarda do Castelo 2",
      "full_prompt": "Forge hearth with glowing red coals and bellows, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 20,
      "image_url": "/assets/props/lote_020/forge_hearth_with_glowing_red_coals_and_bellows.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote020_blacksmith_water_cooling_quenching_barrel_with_tongs": {
      "id": "prop_lote020_blacksmith_water_cooling_quenching_barrel_with_tongs",
      "name": "Blacksmith water cooling quenching barrel with tongs",
      "theme": "Armaria & Guarda do Castelo 2",
      "full_prompt": "Blacksmith water cooling quenching barrel with tongs, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 20,
      "image_url": "/assets/props/lote_020/blacksmith_water_cooling_quenching_barrel_with_tongs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote020_pike_stand_holding_six_upright_steel_tipped_polearms": {
      "id": "prop_lote020_pike_stand_holding_six_upright_steel_tipped_polearms",
      "name": "Pike stand holding six upright steel-tipped polearms",
      "theme": "Armaria & Guarda do Castelo 2",
      "full_prompt": "Pike stand holding six upright steel-tipped polearms, circular top rim and top center flame circle seen strictly from above",
      "lote": 20,
      "image_url": "/assets/props/lote_020/pike_stand_holding_six_upright_steel_tipped_polearms.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote020_barrel_of_wooden_crossbow_bolts_and_iron_cocking_levers": {
      "id": "prop_lote020_barrel_of_wooden_crossbow_bolts_and_iron_cocking_levers",
      "name": "Barrel of wooden crossbow bolts and iron cocking levers",
      "theme": "Armaria & Guarda do Castelo 2",
      "full_prompt": "Barrel of wooden crossbow bolts and iron cocking levers, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 20,
      "image_url": "/assets/props/lote_020/barrel_of_wooden_crossbow_bolts_and_iron_cocking_levers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote020_heavy_siege_crossbow_ballista_on_swiveling_wheeled_carriage": {
      "id": "prop_lote020_heavy_siege_crossbow_ballista_on_swiveling_wheeled_carriage",
      "name": "Heavy siege crossbow ballista on swiveling wheeled carriage",
      "theme": "Armaria & Guarda do Castelo 2",
      "full_prompt": "Heavy siege crossbow ballista on swiveling wheeled carriage, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 20,
      "image_url": "/assets/props/lote_020/heavy_siege_crossbow_ballista_on_swiveling_wheeled_carriage.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote020_small_fortress_mortar_catapult_with_pile_of_round_stones": {
      "id": "prop_lote020_small_fortress_mortar_catapult_with_pile_of_round_stones",
      "name": "Small fortress mortar catapult with pile of round stones",
      "theme": "Armaria & Guarda do Castelo 2",
      "full_prompt": "Small fortress mortar catapult with pile of round stones, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 20,
      "image_url": "/assets/props/lote_020/small_fortress_mortar_catapult_with_pile_of_round_stones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote020_stack_of_ten_iron_cannonballs_pyramided_together": {
      "id": "prop_lote020_stack_of_ten_iron_cannonballs_pyramided_together",
      "name": "Stack of ten iron cannonballs pyramided together",
      "theme": "Armaria & Guarda do Castelo 2",
      "full_prompt": "Stack of ten iron cannonballs pyramided together, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 20,
      "image_url": "/assets/props/lote_020/stack_of_ten_iron_cannonballs_pyramided_together.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote020_wooden_barricade_palisade_hurdle_with_angled_spikes": {
      "id": "prop_lote020_wooden_barricade_palisade_hurdle_with_angled_spikes",
      "name": "Wooden barricade palisade hurdle with angled spikes",
      "theme": "Armaria & Guarda do Castelo 2",
      "full_prompt": "Wooden barricade palisade hurdle with angled spikes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 20,
      "image_url": "/assets/props/lote_020/wooden_barricade_palisade_hurdle_with_angled_spikes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote020_heavy_wooden_war_horn_mounted_on_iron_tabletop_stand": {
      "id": "prop_lote020_heavy_wooden_war_horn_mounted_on_iron_tabletop_stand",
      "name": "Heavy wooden war horn mounted on iron tabletop stand",
      "theme": "Armaria & Guarda do Castelo 2",
      "full_prompt": "Heavy wooden war horn mounted on iron tabletop stand, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 20,
      "image_url": "/assets/props/lote_020/heavy_wooden_war_horn_mounted_on_iron_tabletop_stand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote021_tall_oak_bookshelf_packed_with_leather_bound_ancient_tomes": {
      "id": "prop_lote021_tall_oak_bookshelf_packed_with_leather_bound_ancient_tomes",
      "name": "Tall oak bookshelf packed with leather-bound ancient tomes",
      "theme": "Biblioteca Arcana & Scriptorio 1",
      "full_prompt": "Tall oak bookshelf packed with leather-bound ancient tomes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 21,
      "image_url": "/assets/props/lote_021/tall_oak_bookshelf_packed_with_leather_bound_ancient_tomes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote021_double_sided_library_bookcase_with_illuminated_manuscripts": {
      "id": "prop_lote021_double_sided_library_bookcase_with_illuminated_manuscripts",
      "name": "Double-sided library bookcase with illuminated manuscripts",
      "theme": "Biblioteca Arcana & Scriptorio 1",
      "full_prompt": "Double-sided library bookcase with illuminated manuscripts, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 21,
      "image_url": "/assets/props/lote_021/double_sided_library_bookcase_with_illuminated_manuscripts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote021_scholars_wooden_study_carrel_desk_with_candle_and_open_book": {
      "id": "prop_lote021_scholars_wooden_study_carrel_desk_with_candle_and_open_book",
      "name": "Scholars wooden study carrel desk with candle and open book",
      "theme": "Biblioteca Arcana & Scriptorio 1",
      "full_prompt": "Scholars wooden study carrel desk with candle and open book, circular top rim and top center flame circle seen strictly from above",
      "lote": 21,
      "image_url": "/assets/props/lote_021/scholars_wooden_study_carrel_desk_with_candle_and_open_book.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote021_scriptorium_inclined_writing_desk_with_parchment_scrolls": {
      "id": "prop_lote021_scriptorium_inclined_writing_desk_with_parchment_scrolls",
      "name": "Scriptorium inclined writing desk with parchment scrolls",
      "theme": "Biblioteca Arcana & Scriptorio 1",
      "full_prompt": "Scriptorium inclined writing desk with parchment scrolls, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 21,
      "image_url": "/assets/props/lote_021/scriptorium_inclined_writing_desk_with_parchment_scrolls.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote021_brass_planetary_armillary_sphere_rotating_on_wooden_pedestal": {
      "id": "prop_lote021_brass_planetary_armillary_sphere_rotating_on_wooden_pedestal",
      "name": "Brass planetary armillary sphere rotating on wooden pedestal",
      "theme": "Biblioteca Arcana & Scriptorio 1",
      "full_prompt": "Brass planetary armillary sphere rotating on wooden pedestal, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 21,
      "image_url": "/assets/props/lote_021/brass_planetary_armillary_sphere_rotating_on_wooden_pedestal.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote021_large_wooden_globe_of_the_world_painted_with_uncharted_seas": {
      "id": "prop_lote021_large_wooden_globe_of_the_world_painted_with_uncharted_seas",
      "name": "Large wooden globe of the world painted with uncharted seas",
      "theme": "Biblioteca Arcana & Scriptorio 1",
      "full_prompt": "Large wooden globe of the world painted with uncharted seas, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 21,
      "image_url": "/assets/props/lote_021/large_wooden_globe_of_the_world_painted_with_uncharted_seas.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote021_scroll_rack_cubbyhole_wall_shelf_filled_with_rolled_parchments": {
      "id": "prop_lote021_scroll_rack_cubbyhole_wall_shelf_filled_with_rolled_parchments",
      "name": "Scroll rack cubbyhole wall shelf filled with rolled parchments",
      "theme": "Biblioteca Arcana & Scriptorio 1",
      "full_prompt": "Scroll rack cubbyhole wall shelf filled with rolled parchments, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 21,
      "image_url": "/assets/props/lote_021/scroll_rack_cubbyhole_wall_shelf_filled_with_rolled_parchments.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote021_rolling_library_wooden_ladder_with_brass_track_wheels": {
      "id": "prop_lote021_rolling_library_wooden_ladder_with_brass_track_wheels",
      "name": "Rolling library wooden ladder with brass track wheels",
      "theme": "Biblioteca Arcana & Scriptorio 1",
      "full_prompt": "Rolling library wooden ladder with brass track wheels, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 21,
      "image_url": "/assets/props/lote_021/rolling_library_wooden_ladder_with_brass_track_wheels.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote021_grand_wooden_reading_table_with_open_atlas_map_spread_out": {
      "id": "prop_lote021_grand_wooden_reading_table_with_open_atlas_map_spread_out",
      "name": "Grand wooden reading table with open atlas map spread out",
      "theme": "Biblioteca Arcana & Scriptorio 1",
      "full_prompt": "Grand wooden reading table with open atlas map spread out, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 21,
      "image_url": "/assets/props/lote_021/grand_wooden_reading_table_with_open_atlas_map_spread_out.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote022_hourglass_brass_frame_with_flowing_blue_luminous_sand": {
      "id": "prop_lote022_hourglass_brass_frame_with_flowing_blue_luminous_sand",
      "name": "Hourglass brass frame with flowing blue luminous sand",
      "theme": "Biblioteca Arcana & Scriptorio 2",
      "full_prompt": "Hourglass brass frame with flowing blue luminous sand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 22,
      "image_url": "/assets/props/lote_022/hourglass_brass_frame_with_flowing_blue_luminous_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote022_magnifying_glass_on_articulated_brass_arm_over_desk": {
      "id": "prop_lote022_magnifying_glass_on_articulated_brass_arm_over_desk",
      "name": "Magnifying glass on articulated brass arm over desk",
      "theme": "Biblioteca Arcana & Scriptorio 2",
      "full_prompt": "Magnifying glass on articulated brass arm over desk, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 22,
      "image_url": "/assets/props/lote_022/magnifying_glass_on_articulated_brass_arm_over_desk.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote022_cabinet_of_mineral_specimens_and_labeled_gemstone_geodes": {
      "id": "prop_lote022_cabinet_of_mineral_specimens_and_labeled_gemstone_geodes",
      "name": "Cabinet of mineral specimens and labeled gemstone geodes",
      "theme": "Biblioteca Arcana & Scriptorio 2",
      "full_prompt": "Cabinet of mineral specimens and labeled gemstone geodes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 22,
      "image_url": "/assets/props/lote_022/cabinet_of_mineral_specimens_and_labeled_gemstone_geodes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote022_stuffed_owl_taxidermy_perched_on_small_walnut_pedestal": {
      "id": "prop_lote022_stuffed_owl_taxidermy_perched_on_small_walnut_pedestal",
      "name": "Stuffed owl taxidermy perched on small walnut pedestal",
      "theme": "Biblioteca Arcana & Scriptorio 2",
      "full_prompt": "Stuffed owl taxidermy perched on small walnut pedestal, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 22,
      "image_url": "/assets/props/lote_022/stuffed_owl_taxidermy_perched_on_small_walnut_pedestal.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote022_lead_lined_arcane_lockbox_pedestal_with_glowing_containment_runes": {
      "id": "prop_lote022_lead_lined_arcane_lockbox_pedestal_with_glowing_containment_runes",
      "name": "Lead-lined arcane lockbox pedestal with glowing containment runes",
      "theme": "Biblioteca Arcana & Scriptorio 2",
      "full_prompt": "Lead-lined arcane lockbox pedestal with glowing containment runes, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 22,
      "image_url": "/assets/props/lote_022/lead_lined_arcane_lockbox_pedestal_with_glowing_containment_runes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote022_pile_of_loose_parchment_pages_scattered_across_stone_floor": {
      "id": "prop_lote022_pile_of_loose_parchment_pages_scattered_across_stone_floor",
      "name": "Pile of loose parchment pages scattered across stone floor",
      "theme": "Biblioteca Arcana & Scriptorio 2",
      "full_prompt": "Pile of loose parchment pages scattered across stone floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 22,
      "image_url": "/assets/props/lote_022/pile_of_loose_parchment_pages_scattered_across_stone_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote022_stone_gargoyle_bookend_holding_heavy_leather_folios": {
      "id": "prop_lote022_stone_gargoyle_bookend_holding_heavy_leather_folios",
      "name": "Stone gargoyle bookend holding heavy leather folios",
      "theme": "Biblioteca Arcana & Scriptorio 2",
      "full_prompt": "Stone gargoyle bookend holding heavy leather folios, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 22,
      "image_url": "/assets/props/lote_022/stone_gargoyle_bookend_holding_heavy_leather_folios.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote022_wax_candle_melting_profusely_over_stacked_ancient_codices": {
      "id": "prop_lote022_wax_candle_melting_profusely_over_stacked_ancient_codices",
      "name": "Wax candle melting profusely over stacked ancient codices",
      "theme": "Biblioteca Arcana & Scriptorio 2",
      "full_prompt": "Wax candle melting profusely over stacked ancient codices, circular top rim and top center flame circle seen strictly from above",
      "lote": 22,
      "image_url": "/assets/props/lote_022/wax_candle_melting_profusely_over_stacked_ancient_codices.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote022_pedestal_with_glowing_floating_crystal_prism_casting_rainbows": {
      "id": "prop_lote022_pedestal_with_glowing_floating_crystal_prism_casting_rainbows",
      "name": "Pedestal with glowing floating crystal prism casting rainbows",
      "theme": "Biblioteca Arcana & Scriptorio 2",
      "full_prompt": "Pedestal with glowing floating crystal prism casting rainbows, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 22,
      "image_url": "/assets/props/lote_022/pedestal_with_glowing_floating_crystal_prism_casting_rainbows.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote023_carved_white_marble_high_altar_draped_in_gold_fringed_linen": {
      "id": "prop_lote023_carved_white_marble_high_altar_draped_in_gold_fringed_linen",
      "name": "Carved white marble high altar draped in gold-fringed linen",
      "theme": "Templo Sagrado & Capela 1",
      "full_prompt": "Carved white marble high altar draped in gold-fringed linen, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 23,
      "image_url": "/assets/props/lote_023/carved_white_marble_high_altar_draped_in_gold_fringed_linen.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote023_holy_water_baptismal_font_carved_with_angelic_motifs": {
      "id": "prop_lote023_holy_water_baptismal_font_carved_with_angelic_motifs",
      "name": "Holy water baptismal font carved with angelic motifs",
      "theme": "Templo Sagrado & Capela 1",
      "full_prompt": "Holy water baptismal font carved with angelic motifs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 23,
      "image_url": "/assets/props/lote_023/holy_water_baptismal_font_carved_with_angelic_motifs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote023_rows_of_polished_dark_oak_church_pews_bench": {
      "id": "prop_lote023_rows_of_polished_dark_oak_church_pews_bench",
      "name": "Rows of polished dark oak church pews bench",
      "theme": "Templo Sagrado & Capela 1",
      "full_prompt": "Rows of polished dark oak church pews bench, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 23,
      "image_url": "/assets/props/lote_023/rows_of_polished_dark_oak_church_pews_bench.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote023_ornate_pulpit_wooden_podium_carved_with_holy_scripture": {
      "id": "prop_lote023_ornate_pulpit_wooden_podium_carved_with_holy_scripture",
      "name": "Ornate pulpit wooden podium carved with holy scripture",
      "theme": "Templo Sagrado & Capela 1",
      "full_prompt": "Ornate pulpit wooden podium carved with holy scripture, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 23,
      "image_url": "/assets/props/lote_023/ornate_pulpit_wooden_podium_carved_with_holy_scripture.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote023_incense_standing_burner_pot_wafting_white_fragrant_smoke": {
      "id": "prop_lote023_incense_standing_burner_pot_wafting_white_fragrant_smoke",
      "name": "Incense standing burner pot wafting white fragrant smoke",
      "theme": "Templo Sagrado & Capela 1",
      "full_prompt": "Incense standing burner pot wafting white fragrant smoke, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 23,
      "image_url": "/assets/props/lote_023/incense_standing_burner_pot_wafting_white_fragrant_smoke.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote023_gilded_holy_sun_icon_mounted_on_high_marble_plinth": {
      "id": "prop_lote023_gilded_holy_sun_icon_mounted_on_high_marble_plinth",
      "name": "Gilded holy sun icon mounted on high marble plinth",
      "theme": "Templo Sagrado & Capela 1",
      "full_prompt": "Gilded holy sun icon mounted on high marble plinth, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 23,
      "image_url": "/assets/props/lote_023/gilded_holy_sun_icon_mounted_on_high_marble_plinth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote023_stained_glass_floor_pattern_illuminated_by_colorful_light": {
      "id": "prop_lote023_stained_glass_floor_pattern_illuminated_by_colorful_light",
      "name": "Stained glass floor pattern illuminated by colorful light",
      "theme": "Templo Sagrado & Capela 1",
      "full_prompt": "Stained glass floor pattern illuminated by colorful light, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 23,
      "image_url": "/assets/props/lote_023/stained_glass_floor_pattern_illuminated_by_colorful_light.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote023_pair_of_golden_chalices_and_communion_wafer_paten": {
      "id": "prop_lote023_pair_of_golden_chalices_and_communion_wafer_paten",
      "name": "Pair of golden chalices and communion wafer paten",
      "theme": "Templo Sagrado & Capela 1",
      "full_prompt": "Pair of golden chalices and communion wafer paten, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 23,
      "image_url": "/assets/props/lote_023/pair_of_golden_chalices_and_communion_wafer_paten.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote023_candelabra_tree_with_seven_branches_holding_white_votive_candles": {
      "id": "prop_lote023_candelabra_tree_with_seven_branches_holding_white_votive_candles",
      "name": "Candelabra tree with seven branches holding white votive candles",
      "theme": "Templo Sagrado & Capela 1",
      "full_prompt": "Candelabra tree with seven branches holding white votive candles, circular top rim and top center flame circle seen strictly from above",
      "lote": 23,
      "image_url": "/assets/props/lote_023/candelabra_tree_with_seven_branches_holding_white_votive_candles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote024_kneeling_prayer_stool_prie_dieu_with_velvet_cushion": {
      "id": "prop_lote024_kneeling_prayer_stool_prie_dieu_with_velvet_cushion",
      "name": "Kneeling prayer stool prie-dieu with velvet cushion",
      "theme": "Templo Sagrado & Capela 2",
      "full_prompt": "Kneeling prayer stool prie-dieu with velvet cushion, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 24,
      "image_url": "/assets/props/lote_024/kneeling_prayer_stool_prie_dieu_with_velvet_cushion.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote024_large_church_bronze_bell_resting_on_wooden_floor_beam": {
      "id": "prop_lote024_large_church_bronze_bell_resting_on_wooden_floor_beam",
      "name": "Large church bronze bell resting on wooden floor beam",
      "theme": "Templo Sagrado & Capela 2",
      "full_prompt": "Large church bronze bell resting on wooden floor beam, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 24,
      "image_url": "/assets/props/lote_024/large_church_bronze_bell_resting_on_wooden_floor_beam.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote024_statue_of_saint_holding_silver_scales_and_drawn_sword": {
      "id": "prop_lote024_statue_of_saint_holding_silver_scales_and_drawn_sword",
      "name": "Statue of saint holding silver scales and drawn sword",
      "theme": "Templo Sagrado & Capela 2",
      "full_prompt": "Statue of saint holding silver scales and drawn sword, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 24,
      "image_url": "/assets/props/lote_024/statue_of_saint_holding_silver_scales_and_drawn_sword.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote024_offering_donation_box_heavy_oak_with_iron_coin_slot": {
      "id": "prop_lote024_offering_donation_box_heavy_oak_with_iron_coin_slot",
      "name": "Offering donation box heavy oak with iron coin slot",
      "theme": "Templo Sagrado & Capela 2",
      "full_prompt": "Offering donation box heavy oak with iron coin slot, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 24,
      "image_url": "/assets/props/lote_024/offering_donation_box_heavy_oak_with_iron_coin_slot.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote024_alms_basket_woven_willow_with_copper_and_silver_coins": {
      "id": "prop_lote024_alms_basket_woven_willow_with_copper_and_silver_coins",
      "name": "Alms basket woven willow with copper and silver coins",
      "theme": "Templo Sagrado & Capela 2",
      "full_prompt": "Alms basket woven willow with copper and silver coins, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 24,
      "image_url": "/assets/props/lote_024/alms_basket_woven_willow_with_copper_and_silver_coins.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote024_tapestry_depicting_deity_banishing_demons_to_the_abyss": {
      "id": "prop_lote024_tapestry_depicting_deity_banishing_demons_to_the_abyss",
      "name": "Tapestry depicting deity banishing demons to the abyss",
      "theme": "Templo Sagrado & Capela 2",
      "full_prompt": "Tapestry depicting deity banishing demons to the abyss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 24,
      "image_url": "/assets/props/lote_024/tapestry_depicting_deity_banishing_demons_to_the_abyss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote024_reliquary_casket_gold_filigree_containing_holy_martyr_bone": {
      "id": "prop_lote024_reliquary_casket_gold_filigree_containing_holy_martyr_bone",
      "name": "Reliquary casket gold filigree containing holy martyr bone",
      "theme": "Templo Sagrado & Capela 2",
      "full_prompt": "Reliquary casket gold filigree containing holy martyr bone, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 24,
      "image_url": "/assets/props/lote_024/reliquary_casket_gold_filigree_containing_holy_martyr_bone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote024_priestly_vestment_wooden_wardrobe_hanging_ceremonial_embroidered_stoles": {
      "id": "prop_lote024_priestly_vestment_wooden_wardrobe_hanging_ceremonial_embroidered_stoles",
      "name": "Priestly vestment wooden wardrobe hanging ceremonial embroidered stoles",
      "theme": "Templo Sagrado & Capela 2",
      "full_prompt": "Priestly vestment wooden wardrobe hanging ceremonial embroidered stoles, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 24,
      "image_url": "/assets/props/lote_024/priestly_vestment_wooden_wardrobe_hanging_ceremonial_embroidered_stoles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote024_processional_cross_on_tall_gilded_wooden_carrying_staff": {
      "id": "prop_lote024_processional_cross_on_tall_gilded_wooden_carrying_staff",
      "name": "Processional cross on tall gilded wooden carrying staff",
      "theme": "Templo Sagrado & Capela 2",
      "full_prompt": "Processional cross on tall gilded wooden carrying staff, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 24,
      "image_url": "/assets/props/lote_024/processional_cross_on_tall_gilded_wooden_carrying_staff.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote025_bloodstained_obsidian_dark_altar_with_sacrificial_grooves": {
      "id": "prop_lote025_bloodstained_obsidian_dark_altar_with_sacrificial_grooves",
      "name": "Bloodstained obsidian dark altar with sacrificial grooves",
      "theme": "Templo Profano & Altar Maldito 1",
      "full_prompt": "Bloodstained obsidian dark altar with sacrificial grooves, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 25,
      "image_url": "/assets/props/lote_025/bloodstained_obsidian_dark_altar_with_sacrificial_grooves.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote025_idol_statue_of_demonic_horned_goat_lord_with_ruby_eyes": {
      "id": "prop_lote025_idol_statue_of_demonic_horned_goat_lord_with_ruby_eyes",
      "name": "Idol statue of demonic horned goat lord with ruby eyes",
      "theme": "Templo Profano & Altar Maldito 1",
      "full_prompt": "Idol statue of demonic horned goat lord with ruby eyes, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 25,
      "image_url": "/assets/props/lote_025/idol_statue_of_demonic_horned_goat_lord_with_ruby_eyes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote025_unholy_braziers_flaming_with_sickening_violet_sulfur_fire": {
      "id": "prop_lote025_unholy_braziers_flaming_with_sickening_violet_sulfur_fire",
      "name": "Unholy braziers flaming with sickening violet sulfur fire",
      "theme": "Templo Profano & Altar Maldito 1",
      "full_prompt": "Unholy braziers flaming with sickening violet sulfur fire, circular top rim and top center flame circle seen strictly from above",
      "lote": 25,
      "image_url": "/assets/props/lote_025/unholy_braziers_flaming_with_sickening_violet_sulfur_fire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote025_pentagram_carved_into_stone_floor_filled_with_crimson_blood": {
      "id": "prop_lote025_pentagram_carved_into_stone_floor_filled_with_crimson_blood",
      "name": "Pentagram carved into stone floor filled with crimson blood",
      "theme": "Templo Profano & Altar Maldito 1",
      "full_prompt": "Pentagram carved into stone floor filled with crimson blood, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 25,
      "image_url": "/assets/props/lote_025/pentagram_carved_into_stone_floor_filled_with_crimson_blood.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote025_pile_of_desecrated_holy_symbols_and_shattered_silver_crosses": {
      "id": "prop_lote025_pile_of_desecrated_holy_symbols_and_shattered_silver_crosses",
      "name": "Pile of desecrated holy symbols and shattered silver crosses",
      "theme": "Templo Profano & Altar Maldito 1",
      "full_prompt": "Pile of desecrated holy symbols and shattered silver crosses, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 25,
      "image_url": "/assets/props/lote_025/pile_of_desecrated_holy_symbols_and_shattered_silver_crosses.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote025_unholy_book_of_shadows_on_bone_pedestal_bound_in_human_skin": {
      "id": "prop_lote025_unholy_book_of_shadows_on_bone_pedestal_bound_in_human_skin",
      "name": "Unholy book of shadows on bone pedestal bound in human skin",
      "theme": "Templo Profano & Altar Maldito 1",
      "full_prompt": "Unholy book of shadows on bone pedestal bound in human skin, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 25,
      "image_url": "/assets/props/lote_025/unholy_book_of_shadows_on_bone_pedestal_bound_in_human_skin.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote025_vial_of_black_demonic_bile_dripping_onto_stone_pavers": {
      "id": "prop_lote025_vial_of_black_demonic_bile_dripping_onto_stone_pavers",
      "name": "Vial of black demonic bile dripping onto stone pavers",
      "theme": "Templo Profano & Altar Maldito 1",
      "full_prompt": "Vial of black demonic bile dripping onto stone pavers, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 25,
      "image_url": "/assets/props/lote_025/vial_of_black_demonic_bile_dripping_onto_stone_pavers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote025_braided_cord_scourge_whip_resting_on_torture_altar": {
      "id": "prop_lote025_braided_cord_scourge_whip_resting_on_torture_altar",
      "name": "Braided cord scourge whip resting on torture altar",
      "theme": "Templo Profano & Altar Maldito 1",
      "full_prompt": "Braided cord scourge whip resting on torture altar, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 25,
      "image_url": "/assets/props/lote_025/braided_cord_scourge_whip_resting_on_torture_altar.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote025_chalice_carved_from_a_giant_ogre_skull_filled_with_dark_wine": {
      "id": "prop_lote025_chalice_carved_from_a_giant_ogre_skull_filled_with_dark_wine",
      "name": "Chalice carved from a giant ogre skull filled with dark wine",
      "theme": "Templo Profano & Altar Maldito 1",
      "full_prompt": "Chalice carved from a giant ogre skull filled with dark wine, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 25,
      "image_url": "/assets/props/lote_025/chalice_carved_from_a_giant_ogre_skull_filled_with_dark_wine.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote026_candelabra_made_of_fused_human_ribcages_holding_black_candles": {
      "id": "prop_lote026_candelabra_made_of_fused_human_ribcages_holding_black_candles",
      "name": "Candelabra made of fused human ribcages holding black candles",
      "theme": "Templo Profano & Altar Maldito 2",
      "full_prompt": "Candelabra made of fused human ribcages holding black candles, circular top rim and top center flame circle seen strictly from above",
      "lote": 26,
      "image_url": "/assets/props/lote_026/candelabra_made_of_fused_human_ribcages_holding_black_candles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote026_iron_ritual_cauldron_bubbling_with_murky_crimson_liquid": {
      "id": "prop_lote026_iron_ritual_cauldron_bubbling_with_murky_crimson_liquid",
      "name": "Iron ritual cauldron bubbling with murky crimson liquid",
      "theme": "Templo Profano & Altar Maldito 2",
      "full_prompt": "Iron ritual cauldron bubbling with murky crimson liquid, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 26,
      "image_url": "/assets/props/lote_026/iron_ritual_cauldron_bubbling_with_murky_crimson_liquid.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote026_cultist_ceremonial_dagger_with_serrated_obsidian_blade": {
      "id": "prop_lote026_cultist_ceremonial_dagger_with_serrated_obsidian_blade",
      "name": "Cultist ceremonial dagger with serrated obsidian blade",
      "theme": "Templo Profano & Altar Maldito 2",
      "full_prompt": "Cultist ceremonial dagger with serrated obsidian blade, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 26,
      "image_url": "/assets/props/lote_026/cultist_ceremonial_dagger_with_serrated_obsidian_blade.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote026_pillar_wrapped_in_iron_chains_and_barbed_wire": {
      "id": "prop_lote026_pillar_wrapped_in_iron_chains_and_barbed_wire",
      "name": "Pillar wrapped in iron chains and barbed wire",
      "theme": "Templo Profano & Altar Maldito 2",
      "full_prompt": "Pillar wrapped in iron chains and barbed wire, flat architectural plan view of upper surface spread on floor",
      "lote": 26,
      "image_url": "/assets/props/lote_026/pillar_wrapped_in_iron_chains_and_barbed_wire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote026_broken_angelic_statue_decapitated_with_demonic_runes_etched": {
      "id": "prop_lote026_broken_angelic_statue_decapitated_with_demonic_runes_etched",
      "name": "Broken angelic statue decapitated with demonic runes etched",
      "theme": "Templo Profano & Altar Maldito 2",
      "full_prompt": "Broken angelic statue decapitated with demonic runes etched, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 26,
      "image_url": "/assets/props/lote_026/broken_angelic_statue_decapitated_with_demonic_runes_etched.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote026_circle_of_black_candles_burning_with_inverted_shadows": {
      "id": "prop_lote026_circle_of_black_candles_burning_with_inverted_shadows",
      "name": "Circle of black candles burning with inverted shadows",
      "theme": "Templo Profano & Altar Maldito 2",
      "full_prompt": "Circle of black candles burning with inverted shadows, circular top rim and top center flame circle seen strictly from above",
      "lote": 26,
      "image_url": "/assets/props/lote_026/circle_of_black_candles_burning_with_inverted_shadows.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote026_incense_thurible_wafting_choking_sulfurous_black_smoke": {
      "id": "prop_lote026_incense_thurible_wafting_choking_sulfurous_black_smoke",
      "name": "Incense thurible wafting choking sulfurous black smoke",
      "theme": "Templo Profano & Altar Maldito 2",
      "full_prompt": "Incense thurible wafting choking sulfurous black smoke, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 26,
      "image_url": "/assets/props/lote_026/incense_thurible_wafting_choking_sulfurous_black_smoke.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote026_stone_sacrifice_well_yawning_deep_into_bottomless_darkness": {
      "id": "prop_lote026_stone_sacrifice_well_yawning_deep_into_bottomless_darkness",
      "name": "Stone sacrifice well yawning deep into bottomless darkness",
      "theme": "Templo Profano & Altar Maldito 2",
      "full_prompt": "Stone sacrifice well yawning deep into bottomless darkness, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 26,
      "image_url": "/assets/props/lote_026/stone_sacrifice_well_yawning_deep_into_bottomless_darkness.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote026_wall_niche_containing_dark_crystal_pulsating_with_unholy_malice": {
      "id": "prop_lote026_wall_niche_containing_dark_crystal_pulsating_with_unholy_malice",
      "name": "Wall niche containing dark crystal pulsating with unholy malice",
      "theme": "Templo Profano & Altar Maldito 2",
      "full_prompt": "Wall niche containing dark crystal pulsating with unholy malice, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 26,
      "image_url": "/assets/props/lote_026/wall_niche_containing_dark_crystal_pulsating_with_unholy_malice.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote027_long_tavern_wooden_bar_counter_with_brass_beer_taps": {
      "id": "prop_lote027_long_tavern_wooden_bar_counter_with_brass_beer_taps",
      "name": "Long tavern wooden bar counter with brass beer taps",
      "theme": "Taverna & Cervejaria 1",
      "full_prompt": "Long tavern wooden bar counter with brass beer taps, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 27,
      "image_url": "/assets/props/lote_027/long_tavern_wooden_bar_counter_with_brass_beer_taps.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote027_round_tavern_wooden_table_surrounded_by_four_wooden_stools": {
      "id": "prop_lote027_round_tavern_wooden_table_surrounded_by_four_wooden_stools",
      "name": "Round tavern wooden table surrounded by four wooden stools",
      "theme": "Taverna & Cervejaria 1",
      "full_prompt": "Round tavern wooden table surrounded by four wooden stools, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 27,
      "image_url": "/assets/props/lote_027/round_tavern_wooden_table_surrounded_by_four_wooden_stools.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote027_square_wooden_tavern_table_with_half_eaten_stew_and_bread": {
      "id": "prop_lote027_square_wooden_tavern_table_with_half_eaten_stew_and_bread",
      "name": "Square wooden tavern table with half-eaten stew and bread",
      "theme": "Taverna & Cervejaria 1",
      "full_prompt": "Square wooden tavern table with half-eaten stew and bread, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 27,
      "image_url": "/assets/props/lote_027/square_wooden_tavern_table_with_half_eaten_stew_and_bread.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote027_massive_wooden_beer_tun_vat_with_brass_hoop_bands": {
      "id": "prop_lote027_massive_wooden_beer_tun_vat_with_brass_hoop_bands",
      "name": "Massive wooden beer tun vat with brass hoop bands",
      "theme": "Taverna & Cervejaria 1",
      "full_prompt": "Massive wooden beer tun vat with brass hoop bands, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 27,
      "image_url": "/assets/props/lote_027/massive_wooden_beer_tun_vat_with_brass_hoop_bands.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote027_wooden_ale_keg_on_cradle_stand_with_wooden_spigot": {
      "id": "prop_lote027_wooden_ale_keg_on_cradle_stand_with_wooden_spigot",
      "name": "Wooden ale keg on cradle stand with wooden spigot",
      "theme": "Taverna & Cervejaria 1",
      "full_prompt": "Wooden ale keg on cradle stand with wooden spigot, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 27,
      "image_url": "/assets/props/lote_027/wooden_ale_keg_on_cradle_stand_with_wooden_spigot.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote027_pile_of_four_wooden_beer_barrels_stacked_on_floor": {
      "id": "prop_lote027_pile_of_four_wooden_beer_barrels_stacked_on_floor",
      "name": "Pile of four wooden beer barrels stacked on floor",
      "theme": "Taverna & Cervejaria 1",
      "full_prompt": "Pile of four wooden beer barrels stacked on floor, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 27,
      "image_url": "/assets/props/lote_027/pile_of_four_wooden_beer_barrels_stacked_on_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote027_stone_tavern_cooking_hearth_with_roaring_fire_and_spit": {
      "id": "prop_lote027_stone_tavern_cooking_hearth_with_roaring_fire_and_spit",
      "name": "Stone tavern cooking hearth with roaring fire and spit",
      "theme": "Taverna & Cervejaria 1",
      "full_prompt": "Stone tavern cooking hearth with roaring fire and spit, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 27,
      "image_url": "/assets/props/lote_027/stone_tavern_cooking_hearth_with_roaring_fire_and_spit.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote027_bards_wooden_lute_resting_on_plush_tavern_bench": {
      "id": "prop_lote027_bards_wooden_lute_resting_on_plush_tavern_bench",
      "name": "Bards wooden lute resting on plush tavern bench",
      "theme": "Taverna & Cervejaria 1",
      "full_prompt": "Bards wooden lute resting on plush tavern bench, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 27,
      "image_url": "/assets/props/lote_027/bards_wooden_lute_resting_on_plush_tavern_bench.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote027_dartboard_mounted_on_pine_plank_with_three_lodged_darts": {
      "id": "prop_lote027_dartboard_mounted_on_pine_plank_with_three_lodged_darts",
      "name": "Dartboard mounted on pine plank with three lodged darts",
      "theme": "Taverna & Cervejaria 1",
      "full_prompt": "Dartboard mounted on pine plank with three lodged darts, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 27,
      "image_url": "/assets/props/lote_027/dartboard_mounted_on_pine_plank_with_three_lodged_darts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote028_tavern_wooden_bench_long_church_style_with_backrest": {
      "id": "prop_lote028_tavern_wooden_bench_long_church_style_with_backrest",
      "name": "Tavern wooden bench long church-style with backrest",
      "theme": "Taverna & Cervejaria 2",
      "full_prompt": "Tavern wooden bench long church-style with backrest, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 28,
      "image_url": "/assets/props/lote_028/tavern_wooden_bench_long_church_style_with_backrest.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote028_wooden_high_chair_tavern_barstool_with_round_cushion": {
      "id": "prop_lote028_wooden_high_chair_tavern_barstool_with_round_cushion",
      "name": "Wooden high-chair tavern barstool with round cushion",
      "theme": "Taverna & Cervejaria 2",
      "full_prompt": "Wooden high-chair tavern barstool with round cushion, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 28,
      "image_url": "/assets/props/lote_028/wooden_high_chair_tavern_barstool_with_round_cushion.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote028_pint_mugs_pewter_tankards_cluster_of_four_on_counter": {
      "id": "prop_lote028_pint_mugs_pewter_tankards_cluster_of_four_on_counter",
      "name": "Pint mugs pewter tankards cluster of four on counter",
      "theme": "Taverna & Cervejaria 2",
      "full_prompt": "Pint mugs pewter tankards cluster of four on counter, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 28,
      "image_url": "/assets/props/lote_028/pint_mugs_pewter_tankards_cluster_of_four_on_counter.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote028_spilled_beer_mug_foaming_over_wooden_table_puddle": {
      "id": "prop_lote028_spilled_beer_mug_foaming_over_wooden_table_puddle",
      "name": "Spilled beer mug foaming over wooden table puddle",
      "theme": "Taverna & Cervejaria 2",
      "full_prompt": "Spilled beer mug foaming over wooden table puddle, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 28,
      "image_url": "/assets/props/lote_028/spilled_beer_mug_foaming_over_wooden_table_puddle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote028_gambling_table_with_cards": {
      "id": "prop_lote028_gambling_table_with_cards",
      "name": "Gambling table with cards",
      "theme": "Taverna & Cervejaria 2",
      "full_prompt": "Gambling table with cards, dice cup and copper coin stacks, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 28,
      "image_url": "/assets/props/lote_028/gambling_table_with_cards.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote028_tavern_wooden_coat_rack_peg_stand_with_wool_cloaks": {
      "id": "prop_lote028_tavern_wooden_coat_rack_peg_stand_with_wool_cloaks",
      "name": "Tavern wooden coat rack peg stand with wool cloaks",
      "theme": "Taverna & Cervejaria 2",
      "full_prompt": "Tavern wooden coat rack peg stand with wool cloaks, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 28,
      "image_url": "/assets/props/lote_028/tavern_wooden_coat_rack_peg_stand_with_wool_cloaks.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote028_tavern_wooden_cellar_trapdoor_flush_with_wooden_plank_floor": {
      "id": "prop_lote028_tavern_wooden_cellar_trapdoor_flush_with_wooden_plank_floor",
      "name": "Tavern wooden cellar trapdoor flush with wooden plank floor",
      "theme": "Taverna & Cervejaria 2",
      "full_prompt": "Tavern wooden cellar trapdoor flush with wooden plank floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 28,
      "image_url": "/assets/props/lote_028/tavern_wooden_cellar_trapdoor_flush_with_wooden_plank_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote028_wooden_rack_filled_with_dusty_bottles_of_aged_red_wine": {
      "id": "prop_lote028_wooden_rack_filled_with_dusty_bottles_of_aged_red_wine",
      "name": "Wooden rack filled with dusty bottles of aged red wine",
      "theme": "Taverna & Cervejaria 2",
      "full_prompt": "Wooden rack filled with dusty bottles of aged red wine, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 28,
      "image_url": "/assets/props/lote_028/wooden_rack_filled_with_dusty_bottles_of_aged_red_wine.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote028_basket_of_freshly_baked_crusty_sourdough_bread_rolls": {
      "id": "prop_lote028_basket_of_freshly_baked_crusty_sourdough_bread_rolls",
      "name": "Basket of freshly baked crusty sourdough bread rolls",
      "theme": "Taverna & Cervejaria 2",
      "full_prompt": "Basket of freshly baked crusty sourdough bread rolls, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 28,
      "image_url": "/assets/props/lote_028/basket_of_freshly_baked_crusty_sourdough_bread_rolls.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote029_striped_canvas_market_stall_booth_with_wooden_display_counter": {
      "id": "prop_lote029_striped_canvas_market_stall_booth_with_wooden_display_counter",
      "name": "Striped canvas market stall booth with wooden display counter",
      "theme": "Mercado & Feira 1",
      "full_prompt": "Striped canvas market stall booth with wooden display counter, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 29,
      "image_url": "/assets/props/lote_029/striped_canvas_market_stall_booth_with_wooden_display_counter.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote029_fruit_vendor_wooden_crate_overflowing_with_red_apples": {
      "id": "prop_lote029_fruit_vendor_wooden_crate_overflowing_with_red_apples",
      "name": "Fruit vendor wooden crate overflowing with red apples",
      "theme": "Mercado & Feira 1",
      "full_prompt": "Fruit vendor wooden crate overflowing with red apples, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 29,
      "image_url": "/assets/props/lote_029/fruit_vendor_wooden_crate_overflowing_with_red_apples.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote029_vegetable_basket_containing_orange_carrots_and_leafy_cabbages": {
      "id": "prop_lote029_vegetable_basket_containing_orange_carrots_and_leafy_cabbages",
      "name": "Vegetable basket containing orange carrots and leafy cabbages",
      "theme": "Mercado & Feira 1",
      "full_prompt": "Vegetable basket containing orange carrots and leafy cabbages, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 29,
      "image_url": "/assets/props/lote_029/vegetable_basket_containing_orange_carrots_and_leafy_cabbages.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote029_fishmongers_wooden_table_covered_in_crushed_ice_and_fresh_fish": {
      "id": "prop_lote029_fishmongers_wooden_table_covered_in_crushed_ice_and_fresh_fish",
      "name": "Fishmongers wooden table covered in crushed ice and fresh fish",
      "theme": "Mercado & Feira 1",
      "full_prompt": "Fishmongers wooden table covered in crushed ice and fresh fish, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 29,
      "image_url": "/assets/props/lote_029/fishmongers_wooden_table_covered_in_crushed_ice_and_fresh_fish.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote029_butchers_wooden_chopping_block_with_cleaver_and_bone_ham": {
      "id": "prop_lote029_butchers_wooden_chopping_block_with_cleaver_and_bone_ham",
      "name": "Butchers wooden chopping block with cleaver and bone ham",
      "theme": "Mercado & Feira 1",
      "full_prompt": "Butchers wooden chopping block with cleaver and bone ham, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 29,
      "image_url": "/assets/props/lote_029/butchers_wooden_chopping_block_with_cleaver_and_bone_ham.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote029_hanging_rack_with_linked_sausages": {
      "id": "prop_lote029_hanging_rack_with_linked_sausages",
      "name": "Hanging rack with linked sausages",
      "theme": "Mercado & Feira 1",
      "full_prompt": "Hanging rack with linked sausages, cured hams and salami, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 29,
      "image_url": "/assets/props/lote_029/hanging_rack_with_linked_sausages.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote029_baker_display_shelf_stacked_with_baguettes_and_rye_loaves": {
      "id": "prop_lote029_baker_display_shelf_stacked_with_baguettes_and_rye_loaves",
      "name": "Baker display shelf stacked with baguettes and rye loaves",
      "theme": "Mercado & Feira 1",
      "full_prompt": "Baker display shelf stacked with baguettes and rye loaves, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 29,
      "image_url": "/assets/props/lote_029/baker_display_shelf_stacked_with_baguettes_and_rye_loaves.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote029_cheese_wheel_stall_with_gouda": {
      "id": "prop_lote029_cheese_wheel_stall_with_gouda",
      "name": "Cheese wheel stall with gouda",
      "theme": "Mercado & Feira 1",
      "full_prompt": "Cheese wheel stall with gouda, cheddar and wooden knife, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 29,
      "image_url": "/assets/props/lote_029/cheese_wheel_stall_with_gouda.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote029_spice_merchant_stall_with_bowls_of_turmeric": {
      "id": "prop_lote029_spice_merchant_stall_with_bowls_of_turmeric",
      "name": "Spice merchant stall with bowls of turmeric",
      "theme": "Mercado & Feira 1",
      "full_prompt": "Spice merchant stall with bowls of turmeric, saffron and cumin, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 29,
      "image_url": "/assets/props/lote_029/spice_merchant_stall_with_bowls_of_turmeric.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote030_cloth_merchant_bolt_display_stand_with_vibrant_silk_fabrics": {
      "id": "prop_lote030_cloth_merchant_bolt_display_stand_with_vibrant_silk_fabrics",
      "name": "Cloth merchant bolt display stand with vibrant silk fabrics",
      "theme": "Mercado & Feira 2",
      "full_prompt": "Cloth merchant bolt display stand with vibrant silk fabrics, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 30,
      "image_url": "/assets/props/lote_030/cloth_merchant_bolt_display_stand_with_vibrant_silk_fabrics.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote030_pottery_vendor_stall_with_clay_amphorae": {
      "id": "prop_lote030_pottery_vendor_stall_with_clay_amphorae",
      "name": "Pottery vendor stall with clay amphorae",
      "theme": "Mercado & Feira 2",
      "full_prompt": "Pottery vendor stall with clay amphorae, jugs and bowls, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 30,
      "image_url": "/assets/props/lote_030/pottery_vendor_stall_with_clay_amphorae.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote030_jewelers_velvet_display_tray_with_silver_rings_and_cut_gems": {
      "id": "prop_lote030_jewelers_velvet_display_tray_with_silver_rings_and_cut_gems",
      "name": "Jewelers velvet display tray with silver rings and cut gems",
      "theme": "Mercado & Feira 2",
      "full_prompt": "Jewelers velvet display tray with silver rings and cut gems, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 30,
      "image_url": "/assets/props/lote_030/jewelers_velvet_display_tray_with_silver_rings_and_cut_gems.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote030_florist_wooden_buckets_filled_with_sunflowers": {
      "id": "prop_lote030_florist_wooden_buckets_filled_with_sunflowers",
      "name": "Florist wooden buckets filled with sunflowers",
      "theme": "Mercado & Feira 2",
      "full_prompt": "Florist wooden buckets filled with sunflowers, roses and lilies, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 30,
      "image_url": "/assets/props/lote_030/florist_wooden_buckets_filled_with_sunflowers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote030_merchant_scales_brass_balance_weights_and_coin_purse": {
      "id": "prop_lote030_merchant_scales_brass_balance_weights_and_coin_purse",
      "name": "Merchant scales brass balance weights and coin purse",
      "theme": "Mercado & Feira 2",
      "full_prompt": "Merchant scales brass balance weights and coin purse, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 30,
      "image_url": "/assets/props/lote_030/merchant_scales_brass_balance_weights_and_coin_purse.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote030_wooden_cart_piled_high_with_woven_willow_laundry_baskets": {
      "id": "prop_lote030_wooden_cart_piled_high_with_woven_willow_laundry_baskets",
      "name": "Wooden cart piled high with woven willow laundry baskets",
      "theme": "Mercado & Feira 2",
      "full_prompt": "Wooden cart piled high with woven willow laundry baskets, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 30,
      "image_url": "/assets/props/lote_030/wooden_cart_piled_high_with_woven_willow_laundry_baskets.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote030_stack_of_burlap_grain_sacks_stamped_with_merchant_guild_mark": {
      "id": "prop_lote030_stack_of_burlap_grain_sacks_stamped_with_merchant_guild_mark",
      "name": "Stack of burlap grain sacks stamped with merchant guild mark",
      "theme": "Mercado & Feira 2",
      "full_prompt": "Stack of burlap grain sacks stamped with merchant guild mark, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 30,
      "image_url": "/assets/props/lote_030/stack_of_burlap_grain_sacks_stamped_with_merchant_guild_mark.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote030_market_water_pump_cast_iron_handle_with_wooden_bucket": {
      "id": "prop_lote030_market_water_pump_cast_iron_handle_with_wooden_bucket",
      "name": "Market water pump cast iron handle with wooden bucket",
      "theme": "Mercado & Feira 2",
      "full_prompt": "Market water pump cast iron handle with wooden bucket, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 30,
      "image_url": "/assets/props/lote_030/market_water_pump_cast_iron_handle_with_wooden_bucket.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote030_town_criers_wooden_announcement_board_pinned_with_royal_notices": {
      "id": "prop_lote030_town_criers_wooden_announcement_board_pinned_with_royal_notices",
      "name": "Town criers wooden announcement board pinned with royal notices",
      "theme": "Mercado & Feira 2",
      "full_prompt": "Town criers wooden announcement board pinned with royal notices, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 30,
      "image_url": "/assets/props/lote_030/town_criers_wooden_announcement_board_pinned_with_royal_notices.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote031_blacksmiths_massive_steel_double_horn_anvil_on_tree_trunk": {
      "id": "prop_lote031_blacksmiths_massive_steel_double_horn_anvil_on_tree_trunk",
      "name": "Blacksmiths massive steel double-horn anvil on tree trunk",
      "theme": "Oficinas Urbanas: Ferraria & Carpintaria 1",
      "full_prompt": "Blacksmiths massive steel double-horn anvil on tree trunk, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 31,
      "image_url": "/assets/props/lote_031/blacksmiths_massive_steel_double_horn_anvil_on_tree_trunk.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote031_blacksmith_tool_rack_with_hammers": {
      "id": "prop_lote031_blacksmith_tool_rack_with_hammers",
      "name": "Blacksmith tool rack with hammers",
      "theme": "Oficinas Urbanas: Ferraria & Carpintaria 1",
      "full_prompt": "Blacksmith tool rack with hammers, tongs, swages and punches, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 31,
      "image_url": "/assets/props/lote_031/blacksmith_tool_rack_with_hammers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote031_bellows_leather_double_chambered_connected_to_brick_forge": {
      "id": "prop_lote031_bellows_leather_double_chambered_connected_to_brick_forge",
      "name": "Bellows leather double-chambered connected to brick forge",
      "theme": "Oficinas Urbanas: Ferraria & Carpintaria 1",
      "full_prompt": "Bellows leather double-chambered connected to brick forge, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 31,
      "image_url": "/assets/props/lote_031/bellows_leather_double_chambered_connected_to_brick_forge.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote031_tub_of_coal_fuel_with_cast_iron_shovel_and_slag_rake": {
      "id": "prop_lote031_tub_of_coal_fuel_with_cast_iron_shovel_and_slag_rake",
      "name": "Tub of coal fuel with cast iron shovel and slag rake",
      "theme": "Oficinas Urbanas: Ferraria & Carpintaria 1",
      "full_prompt": "Tub of coal fuel with cast iron shovel and slag rake, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 31,
      "image_url": "/assets/props/lote_031/tub_of_coal_fuel_with_cast_iron_shovel_and_slag_rake.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote031_carpenters_heavy_wooden_workbench_with_wooden_vice_clamp": {
      "id": "prop_lote031_carpenters_heavy_wooden_workbench_with_wooden_vice_clamp",
      "name": "Carpenters heavy wooden workbench with wooden vice clamp",
      "theme": "Oficinas Urbanas: Ferraria & Carpintaria 1",
      "full_prompt": "Carpenters heavy wooden workbench with wooden vice clamp, circular top rim and top center flame circle seen strictly from above",
      "lote": 31,
      "image_url": "/assets/props/lote_031/carpenters_heavy_wooden_workbench_with_wooden_vice_clamp.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote031_carpenters_tool_rack_with_hand_planes": {
      "id": "prop_lote031_carpenters_tool_rack_with_hand_planes",
      "name": "Carpenters tool rack with hand planes",
      "theme": "Oficinas Urbanas: Ferraria & Carpintaria 1",
      "full_prompt": "Carpenters tool rack with hand planes, chisels and hand saws, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 31,
      "image_url": "/assets/props/lote_031/carpenters_tool_rack_with_hand_planes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote031_pile_of_fresh_sawn_oak_timber_planks_stacked_on_battens": {
      "id": "prop_lote031_pile_of_fresh_sawn_oak_timber_planks_stacked_on_battens",
      "name": "Pile of fresh sawn oak timber planks stacked on battens",
      "theme": "Oficinas Urbanas: Ferraria & Carpintaria 1",
      "full_prompt": "Pile of fresh sawn oak timber planks stacked on battens, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 31,
      "image_url": "/assets/props/lote_031/pile_of_fresh_sawn_oak_timber_planks_stacked_on_battens.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote031_carpenters_floor_covered_in_curled_blonde_wood_shavings": {
      "id": "prop_lote031_carpenters_floor_covered_in_curled_blonde_wood_shavings",
      "name": "Carpenters floor covered in curled blonde wood shavings",
      "theme": "Oficinas Urbanas: Ferraria & Carpintaria 1",
      "full_prompt": "Carpenters floor covered in curled blonde wood shavings, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 31,
      "image_url": "/assets/props/lote_031/carpenters_floor_covered_in_curled_blonde_wood_shavings.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote031_iron_bands_and_hoops_hanging_on_wall_for_wooden_barrels": {
      "id": "prop_lote031_iron_bands_and_hoops_hanging_on_wall_for_wooden_barrels",
      "name": "Iron bands and hoops hanging on wall for wooden barrels",
      "theme": "Oficinas Urbanas: Ferraria & Carpintaria 1",
      "full_prompt": "Iron bands and hoops hanging on wall for wooden barrels, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 31,
      "image_url": "/assets/props/lote_031/iron_bands_and_hoops_hanging_on_wall_for_wooden_barrels.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote032_tailors_cutting_table_with_wooden_measuring_ruler_and_shears": {
      "id": "prop_lote032_tailors_cutting_table_with_wooden_measuring_ruler_and_shears",
      "name": "Tailors cutting table with wooden measuring ruler and shears",
      "theme": "Oficinas Urbanas: Alquimia & Alfaiataria 2",
      "full_prompt": "Tailors cutting table with wooden measuring ruler and shears, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 32,
      "image_url": "/assets/props/lote_032/tailors_cutting_table_with_wooden_measuring_ruler_and_shears.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote032_dressmakers_mannequin_clothed_in_half_finished_linen_tunic": {
      "id": "prop_lote032_dressmakers_mannequin_clothed_in_half_finished_linen_tunic",
      "name": "Dressmakers mannequin clothed in half-finished linen tunic",
      "theme": "Oficinas Urbanas: Alquimia & Alfaiataria 2",
      "full_prompt": "Dressmakers mannequin clothed in half-finished linen tunic, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 32,
      "image_url": "/assets/props/lote_032/dressmakers_mannequin_clothed_in_half_finished_linen_tunic.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote032_wooden_spinning_wheel_with_spindle_and_sheep_wool_fleece": {
      "id": "prop_lote032_wooden_spinning_wheel_with_spindle_and_sheep_wool_fleece",
      "name": "Wooden spinning wheel with spindle and sheep wool fleece",
      "theme": "Oficinas Urbanas: Alquimia & Alfaiataria 2",
      "full_prompt": "Wooden spinning wheel with spindle and sheep wool fleece, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 32,
      "image_url": "/assets/props/lote_032/wooden_spinning_wheel_with_spindle_and_sheep_wool_fleece.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote032_cobblers_wooden_workbench_with_last": {
      "id": "prop_lote032_cobblers_wooden_workbench_with_last",
      "name": "Cobblers wooden workbench with last",
      "theme": "Oficinas Urbanas: Alquimia & Alfaiataria 2",
      "full_prompt": "Cobblers wooden workbench with last, shoe soles and awls, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 32,
      "image_url": "/assets/props/lote_032/cobblers_wooden_workbench_with_last.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote032_leatherworkers_stretching_rack_with_tanned_cowhide": {
      "id": "prop_lote032_leatherworkers_stretching_rack_with_tanned_cowhide",
      "name": "Leatherworkers stretching rack with tanned cowhide",
      "theme": "Oficinas Urbanas: Alquimia & Alfaiataria 2",
      "full_prompt": "Leatherworkers stretching rack with tanned cowhide, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 32,
      "image_url": "/assets/props/lote_032/leatherworkers_stretching_rack_with_tanned_cowhide.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote032_potters_kick_wheel_with_wet_clay_vase_spinning_on_plinth": {
      "id": "prop_lote032_potters_kick_wheel_with_wet_clay_vase_spinning_on_plinth",
      "name": "Potters kick-wheel with wet clay vase spinning on plinth",
      "theme": "Oficinas Urbanas: Alquimia & Alfaiataria 2",
      "full_prompt": "Potters kick-wheel with wet clay vase spinning on plinth, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 32,
      "image_url": "/assets/props/lote_032/potters_kick_wheel_with_wet_clay_vase_spinning_on_plinth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote032_brick_pottery_kiln_with_pottery_cooling_inside_open_door": {
      "id": "prop_lote032_brick_pottery_kiln_with_pottery_cooling_inside_open_door",
      "name": "Brick pottery kiln with pottery cooling inside open door",
      "theme": "Oficinas Urbanas: Alquimia & Alfaiataria 2",
      "full_prompt": "Brick pottery kiln with pottery cooling inside open door, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 32,
      "image_url": "/assets/props/lote_032/brick_pottery_kiln_with_pottery_cooling_inside_open_door.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote032_weavers_upright_wooden_loom_strung_with_colorful_tapestry": {
      "id": "prop_lote032_weavers_upright_wooden_loom_strung_with_colorful_tapestry",
      "name": "Weavers upright wooden loom strung with colorful tapestry",
      "theme": "Oficinas Urbanas: Alquimia & Alfaiataria 2",
      "full_prompt": "Weavers upright wooden loom strung with colorful tapestry, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 32,
      "image_url": "/assets/props/lote_032/weavers_upright_wooden_loom_strung_with_colorful_tapestry.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote032_glassblowers_glory_hole_reheating_furnace_with_blowpipe": {
      "id": "prop_lote032_glassblowers_glory_hole_reheating_furnace_with_blowpipe",
      "name": "Glassblowers glory hole reheating furnace with blowpipe",
      "theme": "Oficinas Urbanas: Alquimia & Alfaiataria 2",
      "full_prompt": "Glassblowers glory hole reheating furnace with blowpipe, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 32,
      "image_url": "/assets/props/lote_032/glassblowers_glory_hole_reheating_furnace_with_blowpipe.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote033_carved_wooden_double_bed_with_patchwork_quilt_and_pillows": {
      "id": "prop_lote033_carved_wooden_double_bed_with_patchwork_quilt_and_pillows",
      "name": "Carved wooden double bed with patchwork quilt and pillows",
      "theme": "Casas & Mobilia Residencial 1",
      "full_prompt": "Carved wooden double bed with patchwork quilt and pillows, flat architectural plan view of upper surface spread on floor",
      "lote": 33,
      "image_url": "/assets/props/lote_033/carved_wooden_double_bed_with_patchwork_quilt_and_pillows.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote033_small_wooden_single_bed_with_straw_tick_and_wool_blanket": {
      "id": "prop_lote033_small_wooden_single_bed_with_straw_tick_and_wool_blanket",
      "name": "Small wooden single bed with straw tick and wool blanket",
      "theme": "Casas & Mobilia Residencial 1",
      "full_prompt": "Small wooden single bed with straw tick and wool blanket, flat architectural plan view of upper surface spread on floor",
      "lote": 33,
      "image_url": "/assets/props/lote_033/small_wooden_single_bed_with_straw_tick_and_wool_blanket.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote033_wooden_baby_cradle_crib_with_carved_rocking_rockers": {
      "id": "prop_lote033_wooden_baby_cradle_crib_with_carved_rocking_rockers",
      "name": "Wooden baby cradle crib with carved rocking rockers",
      "theme": "Casas & Mobilia Residencial 1",
      "full_prompt": "Wooden baby cradle crib with carved rocking rockers, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 33,
      "image_url": "/assets/props/lote_033/wooden_baby_cradle_crib_with_carved_rocking_rockers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote033_solid_oak_blanket_wooden_trunk_bench_with_carved_backrest": {
      "id": "prop_lote033_solid_oak_blanket_wooden_trunk_bench_with_carved_backrest",
      "name": "Solid oak blanket wooden trunk bench with carved backrest",
      "theme": "Casas & Mobilia Residencial 1",
      "full_prompt": "Solid oak blanket wooden trunk bench with carved backrest, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 33,
      "image_url": "/assets/props/lote_033/solid_oak_blanket_wooden_trunk_bench_with_carved_backrest.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote033_wooden_dining_table_with_four_simple_spindle_back_chairs": {
      "id": "prop_lote033_wooden_dining_table_with_four_simple_spindle_back_chairs",
      "name": "Wooden dining table with four simple spindle-back chairs",
      "theme": "Casas & Mobilia Residencial 1",
      "full_prompt": "Wooden dining table with four simple spindle-back chairs, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 33,
      "image_url": "/assets/props/lote_033/wooden_dining_table_with_four_simple_spindle_back_chairs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote033_corner_cupboard_kitchen_dresser_with_crockery_and_ceramic_plates": {
      "id": "prop_lote033_corner_cupboard_kitchen_dresser_with_crockery_and_ceramic_plates",
      "name": "Corner cupboard kitchen dresser with crockery and ceramic plates",
      "theme": "Casas & Mobilia Residencial 1",
      "full_prompt": "Corner cupboard kitchen dresser with crockery and ceramic plates, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 33,
      "image_url": "/assets/props/lote_033/corner_cupboard_kitchen_dresser_with_crockery_and_ceramic_plates.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote033_cast_iron_cooking_stove_with_stovepipe_and_copper_tea_kettle": {
      "id": "prop_lote033_cast_iron_cooking_stove_with_stovepipe_and_copper_tea_kettle",
      "name": "Cast iron cooking stove with stovepipe and copper tea kettle",
      "theme": "Casas & Mobilia Residencial 1",
      "full_prompt": "Cast iron cooking stove with stovepipe and copper tea kettle, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 33,
      "image_url": "/assets/props/lote_033/cast_iron_cooking_stove_with_stovepipe_and_copper_tea_kettle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote033_round_woven_braided_wool_rug_placed_beside_wooden_bed": {
      "id": "prop_lote033_round_woven_braided_wool_rug_placed_beside_wooden_bed",
      "name": "Round woven braided wool rug placed beside wooden bed",
      "theme": "Casas & Mobilia Residencial 1",
      "full_prompt": "Round woven braided wool rug placed beside wooden bed, flat architectural plan view of upper surface spread on floor",
      "lote": 33,
      "image_url": "/assets/props/lote_033/round_woven_braided_wool_rug_placed_beside_wooden_bed.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote033_wooden_rocking_chair_with_knitted_wool_blanket_on_back": {
      "id": "prop_lote033_wooden_rocking_chair_with_knitted_wool_blanket_on_back",
      "name": "Wooden rocking chair with knitted wool blanket on back",
      "theme": "Casas & Mobilia Residencial 1",
      "full_prompt": "Wooden rocking chair with knitted wool blanket on back, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 33,
      "image_url": "/assets/props/lote_033/wooden_rocking_chair_with_knitted_wool_blanket_on_back.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote034_wooden_vanity_dressing_table_with_oval_mirror_and_hairbrush": {
      "id": "prop_lote034_wooden_vanity_dressing_table_with_oval_mirror_and_hairbrush",
      "name": "Wooden vanity dressing table with oval mirror and hairbrush",
      "theme": "Casas & Mobilia Residencial 2",
      "full_prompt": "Wooden vanity dressing table with oval mirror and hairbrush, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 34,
      "image_url": "/assets/props/lote_034/wooden_vanity_dressing_table_with_oval_mirror_and_hairbrush.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote034_washbasin_porcelain_bowl_and_ceramic_water_pitcher_on_stand": {
      "id": "prop_lote034_washbasin_porcelain_bowl_and_ceramic_water_pitcher_on_stand",
      "name": "Washbasin porcelain bowl and ceramic water pitcher on stand",
      "theme": "Casas & Mobilia Residencial 2",
      "full_prompt": "Washbasin porcelain bowl and ceramic water pitcher on stand, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 34,
      "image_url": "/assets/props/lote_034/washbasin_porcelain_bowl_and_ceramic_water_pitcher_on_stand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote034_wooden_chamber_pot_tucked_under_corner_of_wooden_bed": {
      "id": "prop_lote034_wooden_chamber_pot_tucked_under_corner_of_wooden_bed",
      "name": "Wooden chamber pot tucked under corner of wooden bed",
      "theme": "Casas & Mobilia Residencial 2",
      "full_prompt": "Wooden chamber pot tucked under corner of wooden bed, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 34,
      "image_url": "/assets/props/lote_034/wooden_chamber_pot_tucked_under_corner_of_wooden_bed.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote034_simple_wooden_writing_desk_with_candle_and_drawer": {
      "id": "prop_lote034_simple_wooden_writing_desk_with_candle_and_drawer",
      "name": "Simple wooden writing desk with candle and drawer",
      "theme": "Casas & Mobilia Residencial 2",
      "full_prompt": "Simple wooden writing desk with candle and drawer, circular top rim and top center flame circle seen strictly from above",
      "lote": 34,
      "image_url": "/assets/props/lote_034/simple_wooden_writing_desk_with_candle_and_drawer.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote034_wooden_wall_clock_pendulum_grandfather_clock_against_wall": {
      "id": "prop_lote034_wooden_wall_clock_pendulum_grandfather_clock_against_wall",
      "name": "Wooden wall clock pendulum grandfather clock against wall",
      "theme": "Casas & Mobilia Residencial 2",
      "full_prompt": "Wooden wall clock pendulum grandfather clock against wall, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 34,
      "image_url": "/assets/props/lote_034/wooden_wall_clock_pendulum_grandfather_clock_against_wall.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote034_fireplace_hearth_screen_brass_mesh_with_fire_poker_and_tongs": {
      "id": "prop_lote034_fireplace_hearth_screen_brass_mesh_with_fire_poker_and_tongs",
      "name": "Fireplace hearth screen brass mesh with fire poker and tongs",
      "theme": "Casas & Mobilia Residencial 2",
      "full_prompt": "Fireplace hearth screen brass mesh with fire poker and tongs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 34,
      "image_url": "/assets/props/lote_034/fireplace_hearth_screen_brass_mesh_with_fire_poker_and_tongs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote034_wooden_laundry_tub_washboard_and_wooden_soap_bar": {
      "id": "prop_lote034_wooden_laundry_tub_washboard_and_wooden_soap_bar",
      "name": "Wooden laundry tub washboard and wooden soap bar",
      "theme": "Casas & Mobilia Residencial 2",
      "full_prompt": "Wooden laundry tub washboard and wooden soap bar, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 34,
      "image_url": "/assets/props/lote_034/wooden_laundry_tub_washboard_and_wooden_soap_bar.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote034_small_pet_bowl_with_milk_saucer_and_woven_wicker_cat_bed": {
      "id": "prop_lote034_small_pet_bowl_with_milk_saucer_and_woven_wicker_cat_bed",
      "name": "Small pet bowl with milk saucer and woven wicker cat bed",
      "theme": "Casas & Mobilia Residencial 2",
      "full_prompt": "Small pet bowl with milk saucer and woven wicker cat bed, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 34,
      "image_url": "/assets/props/lote_034/small_pet_bowl_with_milk_saucer_and_woven_wicker_cat_bed.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote034_window_flower_box_planted_with_red_geraniums_and_ivy": {
      "id": "prop_lote034_window_flower_box_planted_with_red_geraniums_and_ivy",
      "name": "Window flower box planted with red geraniums and ivy",
      "theme": "Casas & Mobilia Residencial 2",
      "full_prompt": "Window flower box planted with red geraniums and ivy, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 34,
      "image_url": "/assets/props/lote_034/window_flower_box_planted_with_red_geraniums_and_ivy.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote035_heavy_wooden_dock_pier_planking_with_mooring_bollard_post": {
      "id": "prop_lote035_heavy_wooden_dock_pier_planking_with_mooring_bollard_post",
      "name": "Heavy wooden dock pier planking with mooring bollard post",
      "theme": "Porto, Cais & Nautica 1",
      "full_prompt": "Heavy wooden dock pier planking with mooring bollard post, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 35,
      "image_url": "/assets/props/lote_035/heavy_wooden_dock_pier_planking_with_mooring_bollard_post.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote035_cast_iron_ship_mooring_cleat_with_coiled_hemp_rope": {
      "id": "prop_lote035_cast_iron_ship_mooring_cleat_with_coiled_hemp_rope",
      "name": "Cast iron ship mooring cleat with coiled hemp rope",
      "theme": "Porto, Cais & Nautica 1",
      "full_prompt": "Cast iron ship mooring cleat with coiled hemp rope, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 35,
      "image_url": "/assets/props/lote_035/cast_iron_ship_mooring_cleat_with_coiled_hemp_rope.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote035_stack_of_five_wooden_cargo_shipping_crates_stamped_with_stencil": {
      "id": "prop_lote035_stack_of_five_wooden_cargo_shipping_crates_stamped_with_stencil",
      "name": "Stack of five wooden cargo shipping crates stamped with stencil",
      "theme": "Porto, Cais & Nautica 1",
      "full_prompt": "Stack of five wooden cargo shipping crates stamped with stencil, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 35,
      "image_url": "/assets/props/lote_035/stack_of_five_wooden_cargo_shipping_crates_stamped_with_stencil.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote035_pallet_loaded_with_barrels_wrapped_in_coarse_cargo_netting": {
      "id": "prop_lote035_pallet_loaded_with_barrels_wrapped_in_coarse_cargo_netting",
      "name": "Pallet loaded with barrels wrapped in coarse cargo netting",
      "theme": "Porto, Cais & Nautica 1",
      "full_prompt": "Pallet loaded with barrels wrapped in coarse cargo netting, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 35,
      "image_url": "/assets/props/lote_035/pallet_loaded_with_barrels_wrapped_in_coarse_cargo_netting.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote035_wooden_hand_cranked_dock_cargo_crane_derrick_with_hook": {
      "id": "prop_lote035_wooden_hand_cranked_dock_cargo_crane_derrick_with_hook",
      "name": "Wooden hand-cranked dock cargo crane derrick with hook",
      "theme": "Porto, Cais & Nautica 1",
      "full_prompt": "Wooden hand-cranked dock cargo crane derrick with hook, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 35,
      "image_url": "/assets/props/lote_035/wooden_hand_cranked_dock_cargo_crane_derrick_with_hook.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote035_pile_of_tarred_hemp_ship_ropes_coiled_neatly_on_jetty": {
      "id": "prop_lote035_pile_of_tarred_hemp_ship_ropes_coiled_neatly_on_jetty",
      "name": "Pile of tarred hemp ship ropes coiled neatly on jetty",
      "theme": "Porto, Cais & Nautica 1",
      "full_prompt": "Pile of tarred hemp ship ropes coiled neatly on jetty, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 35,
      "image_url": "/assets/props/lote_035/pile_of_tarred_hemp_ship_ropes_coiled_neatly_on_jetty.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote035_coil_of_thick_manila_hawser_cable_ship_towline": {
      "id": "prop_lote035_coil_of_thick_manila_hawser_cable_ship_towline",
      "name": "Coil of thick manila hawser cable ship towline",
      "theme": "Porto, Cais & Nautica 1",
      "full_prompt": "Coil of thick manila hawser cable ship towline, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 35,
      "image_url": "/assets/props/lote_035/coil_of_thick_manila_hawser_cable_ship_towline.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote035_ships_wooden_wheel_steering_helm_mounted_on_brass_pedestal": {
      "id": "prop_lote035_ships_wooden_wheel_steering_helm_mounted_on_brass_pedestal",
      "name": "Ships wooden wheel steering helm mounted on brass pedestal",
      "theme": "Porto, Cais & Nautica 1",
      "full_prompt": "Ships wooden wheel steering helm mounted on brass pedestal, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 35,
      "image_url": "/assets/props/lote_035/ships_wooden_wheel_steering_helm_mounted_on_brass_pedestal.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote035_bronze_naval_cannon_on_four_wheeled_naval_truck_carriage": {
      "id": "prop_lote035_bronze_naval_cannon_on_four_wheeled_naval_truck_carriage",
      "name": "Bronze naval cannon on four-wheeled naval truck carriage",
      "theme": "Porto, Cais & Nautica 1",
      "full_prompt": "Bronze naval cannon on four-wheeled naval truck carriage, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 35,
      "image_url": "/assets/props/lote_035/bronze_naval_cannon_on_four_wheeled_naval_truck_carriage.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote036_rowboat_small_wooden_dory_with_pair_of_wooden_oars": {
      "id": "prop_lote036_rowboat_small_wooden_dory_with_pair_of_wooden_oars",
      "name": "Rowboat small wooden dory with pair of wooden oars",
      "theme": "Porto, Cais & Nautica 2",
      "full_prompt": "Rowboat small wooden dory with pair of wooden oars, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 36,
      "image_url": "/assets/props/lote_036/rowboat_small_wooden_dory_with_pair_of_wooden_oars.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote036_flipped_overturned_wooden_dinghy_resting_on_gravel_beach": {
      "id": "prop_lote036_flipped_overturned_wooden_dinghy_resting_on_gravel_beach",
      "name": "Flipped overturned wooden dinghy resting on gravel beach",
      "theme": "Porto, Cais & Nautica 2",
      "full_prompt": "Flipped overturned wooden dinghy resting on gravel beach, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 36,
      "image_url": "/assets/props/lote_036/flipped_overturned_wooden_dinghy_resting_on_gravel_beach.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote036_pile_of_wicker_lobster_pots_and_crab_creel_traps": {
      "id": "prop_lote036_pile_of_wicker_lobster_pots_and_crab_creel_traps",
      "name": "Pile of wicker lobster pots and crab creel traps",
      "theme": "Porto, Cais & Nautica 2",
      "full_prompt": "Pile of wicker lobster pots and crab creel traps, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 36,
      "image_url": "/assets/props/lote_036/pile_of_wicker_lobster_pots_and_crab_creel_traps.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote036_hanging_rack_of_fish_drying_nets_on_wooden_poles": {
      "id": "prop_lote036_hanging_rack_of_fish_drying_nets_on_wooden_poles",
      "name": "Hanging rack of fish drying nets on wooden poles",
      "theme": "Porto, Cais & Nautica 2",
      "full_prompt": "Hanging rack of fish drying nets on wooden poles, circular top rim and top center flame circle seen strictly from above",
      "lote": 36,
      "image_url": "/assets/props/lote_036/hanging_rack_of_fish_drying_nets_on_wooden_poles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote036_ships_giant_iron_anchor_resting_on_stones_with_heavy_chain": {
      "id": "prop_lote036_ships_giant_iron_anchor_resting_on_stones_with_heavy_chain",
      "name": "Ships giant iron anchor resting on stones with heavy chain",
      "theme": "Porto, Cais & Nautica 2",
      "full_prompt": "Ships giant iron anchor resting on stones with heavy chain, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 36,
      "image_url": "/assets/props/lote_036/ships_giant_iron_anchor_resting_on_stones_with_heavy_chain.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote036_brass_ships_fog_bell_mounted_on_wooden_pier_post": {
      "id": "prop_lote036_brass_ships_fog_bell_mounted_on_wooden_pier_post",
      "name": "Brass ships fog bell mounted on wooden pier post",
      "theme": "Porto, Cais & Nautica 2",
      "full_prompt": "Brass ships fog bell mounted on wooden pier post, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 36,
      "image_url": "/assets/props/lote_036/brass_ships_fog_bell_mounted_on_wooden_pier_post.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote036_lifebuoy_cork_ring_buoy_painted_white_and_red_with_rope": {
      "id": "prop_lote036_lifebuoy_cork_ring_buoy_painted_white_and_red_with_rope",
      "name": "Lifebuoy cork ring buoy painted white and red with rope",
      "theme": "Porto, Cais & Nautica 2",
      "full_prompt": "Lifebuoy cork ring buoy painted white and red with rope, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 36,
      "image_url": "/assets/props/lote_036/lifebuoy_cork_ring_buoy_painted_white_and_red_with_rope.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote036_tallow_barrel_of_ship_caulking_pitch_and_mop_brushes": {
      "id": "prop_lote036_tallow_barrel_of_ship_caulking_pitch_and_mop_brushes",
      "name": "Tallow barrel of ship caulking pitch and mop brushes",
      "theme": "Porto, Cais & Nautica 2",
      "full_prompt": "Tallow barrel of ship caulking pitch and mop brushes, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 36,
      "image_url": "/assets/props/lote_036/tallow_barrel_of_ship_caulking_pitch_and_mop_brushes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote036_wooden_gangplank_board_with_cleated_cross_slats": {
      "id": "prop_lote036_wooden_gangplank_board_with_cleated_cross_slats",
      "name": "Wooden gangplank board with cleated cross slats",
      "theme": "Porto, Cais & Nautica 2",
      "full_prompt": "Wooden gangplank board with cleated cross slats, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 36,
      "image_url": "/assets/props/lote_036/wooden_gangplank_board_with_cleated_cross_slats.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote037_circular_brick_sewer_drain_pipe_spewing_murky_green_runoff": {
      "id": "prop_lote037_circular_brick_sewer_drain_pipe_spewing_murky_green_runoff",
      "name": "Circular brick sewer drain pipe spewing murky green runoff",
      "theme": "Esgotos & Subterraneo Urbano 1",
      "full_prompt": "Circular brick sewer drain pipe spewing murky green runoff, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 37,
      "image_url": "/assets/props/lote_037/circular_brick_sewer_drain_pipe_spewing_murky_green_runoff.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote037_iron_rung_sewer_wall_maintenance_ladder_leading_to_manhole": {
      "id": "prop_lote037_iron_rung_sewer_wall_maintenance_ladder_leading_to_manhole",
      "name": "Iron rung sewer wall maintenance ladder leading to manhole",
      "theme": "Esgotos & Subterraneo Urbano 1",
      "full_prompt": "Iron rung sewer wall maintenance ladder leading to manhole, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 37,
      "image_url": "/assets/props/lote_037/iron_rung_sewer_wall_maintenance_ladder_leading_to_manhole.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote037_heavy_cast_iron_sewer_manhole_cover_resting_on_cobblestones": {
      "id": "prop_lote037_heavy_cast_iron_sewer_manhole_cover_resting_on_cobblestones",
      "name": "Heavy cast iron sewer manhole cover resting on cobblestones",
      "theme": "Esgotos & Subterraneo Urbano 1",
      "full_prompt": "Heavy cast iron sewer manhole cover resting on cobblestones, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 37,
      "image_url": "/assets/props/lote_037/heavy_cast_iron_sewer_manhole_cover_resting_on_cobblestones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote037_sewer_canal_sluice_gate_wooden_portcullis_with_crank_wheel": {
      "id": "prop_lote037_sewer_canal_sluice_gate_wooden_portcullis_with_crank_wheel",
      "name": "Sewer canal sluice gate wooden portcullis with crank wheel",
      "theme": "Esgotos & Subterraneo Urbano 1",
      "full_prompt": "Sewer canal sluice gate wooden portcullis with crank wheel, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 37,
      "image_url": "/assets/props/lote_037/sewer_canal_sluice_gate_wooden_portcullis_with_crank_wheel.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote037_thick_layer_of_toxic_green_sewer_sludge_and_fungal_scum": {
      "id": "prop_lote037_thick_layer_of_toxic_green_sewer_sludge_and_fungal_scum",
      "name": "Thick layer of toxic green sewer sludge and fungal scum",
      "theme": "Esgotos & Subterraneo Urbano 1",
      "full_prompt": "Thick layer of toxic green sewer sludge and fungal scum, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 37,
      "image_url": "/assets/props/lote_037/thick_layer_of_toxic_green_sewer_sludge_and_fungal_scum.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote037_pile_of_discarded_city_refuse": {
      "id": "prop_lote037_pile_of_discarded_city_refuse",
      "name": "Pile of discarded city refuse",
      "theme": "Esgotos & Subterraneo Urbano 1",
      "full_prompt": "Pile of discarded city refuse, broken bones and rotten rags, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 37,
      "image_url": "/assets/props/lote_037/pile_of_discarded_city_refuse.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote037_smugglers_hidden_canvas_supply_sack_tucked_under_sewer_arch": {
      "id": "prop_lote037_smugglers_hidden_canvas_supply_sack_tucked_under_sewer_arch",
      "name": "Smugglers hidden canvas supply sack tucked under sewer arch",
      "theme": "Esgotos & Subterraneo Urbano 1",
      "full_prompt": "Smugglers hidden canvas supply sack tucked under sewer arch, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 37,
      "image_url": "/assets/props/lote_037/smugglers_hidden_canvas_supply_sack_tucked_under_sewer_arch.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote037_cluster_of_giant_sewer_mushrooms_growing_on_brickwork": {
      "id": "prop_lote037_cluster_of_giant_sewer_mushrooms_growing_on_brickwork",
      "name": "Cluster of giant sewer mushrooms growing on brickwork",
      "theme": "Esgotos & Subterraneo Urbano 1",
      "full_prompt": "Cluster of giant sewer mushrooms growing on brickwork, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 37,
      "image_url": "/assets/props/lote_037/cluster_of_giant_sewer_mushrooms_growing_on_brickwork.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote037_sewer_walkway_narrow_stone_ledge_with_slippery_green_moss": {
      "id": "prop_lote037_sewer_walkway_narrow_stone_ledge_with_slippery_green_moss",
      "name": "Sewer walkway narrow stone ledge with slippery green moss",
      "theme": "Esgotos & Subterraneo Urbano 1",
      "full_prompt": "Sewer walkway narrow stone ledge with slippery green moss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 37,
      "image_url": "/assets/props/lote_037/sewer_walkway_narrow_stone_ledge_with_slippery_green_moss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote038_swarm_of_sewer_rats_gathered_around_spilled_food_scraps": {
      "id": "prop_lote038_swarm_of_sewer_rats_gathered_around_spilled_food_scraps",
      "name": "Swarm of sewer rats gathered around spilled food scraps",
      "theme": "Esgotos & Subterraneo Urbano 2",
      "full_prompt": "Swarm of sewer rats gathered around spilled food scraps, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 38,
      "image_url": "/assets/props/lote_038/swarm_of_sewer_rats_gathered_around_spilled_food_scraps.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote038_wooden_raft_improvised_from_shipping_pallets_floating_in_filth": {
      "id": "prop_lote038_wooden_raft_improvised_from_shipping_pallets_floating_in_filth",
      "name": "Wooden raft improvised from shipping pallets floating in filth",
      "theme": "Esgotos & Subterraneo Urbano 2",
      "full_prompt": "Wooden raft improvised from shipping pallets floating in filth, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 38,
      "image_url": "/assets/props/lote_038/wooden_raft_improvised_from_shipping_pallets_floating_in_filth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote038_iron_grating_blocking_sewer_tunnel_exit_with_padlocked_chain": {
      "id": "prop_lote038_iron_grating_blocking_sewer_tunnel_exit_with_padlocked_chain",
      "name": "Iron grating blocking sewer tunnel exit with padlocked chain",
      "theme": "Esgotos & Subterraneo Urbano 2",
      "full_prompt": "Iron grating blocking sewer tunnel exit with padlocked chain, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 38,
      "image_url": "/assets/props/lote_038/iron_grating_blocking_sewer_tunnel_exit_with_padlocked_chain.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote038_thieves_guild_secret_door_outline_chalked_on_brick_wall": {
      "id": "prop_lote038_thieves_guild_secret_door_outline_chalked_on_brick_wall",
      "name": "Thieves guild secret door outline chalked on brick wall",
      "theme": "Esgotos & Subterraneo Urbano 2",
      "full_prompt": "Thieves guild secret door outline chalked on brick wall, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 38,
      "image_url": "/assets/props/lote_038/thieves_guild_secret_door_outline_chalked_on_brick_wall.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote038_dripping_overhead_sewer_pipe_with_rusted_valve_wheel": {
      "id": "prop_lote038_dripping_overhead_sewer_pipe_with_rusted_valve_wheel",
      "name": "Dripping overhead sewer pipe with rusted valve wheel",
      "theme": "Esgotos & Subterraneo Urbano 2",
      "full_prompt": "Dripping overhead sewer pipe with rusted valve wheel, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 38,
      "image_url": "/assets/props/lote_038/dripping_overhead_sewer_pipe_with_rusted_valve_wheel.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote038_dead_lantern_resting_on_sewer_walkway_with_spent_candle": {
      "id": "prop_lote038_dead_lantern_resting_on_sewer_walkway_with_spent_candle",
      "name": "Dead lantern resting on sewer walkway with spent candle",
      "theme": "Esgotos & Subterraneo Urbano 2",
      "full_prompt": "Dead lantern resting on sewer walkway with spent candle, circular top rim and top center flame circle seen strictly from above",
      "lote": 38,
      "image_url": "/assets/props/lote_038/dead_lantern_resting_on_sewer_walkway_with_spent_candle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote038_smugglers_skiff_small_flat_bottom_punt_with_single_pole": {
      "id": "prop_lote038_smugglers_skiff_small_flat_bottom_punt_with_single_pole",
      "name": "Smugglers skiff small flat-bottom punt with single pole",
      "theme": "Esgotos & Subterraneo Urbano 2",
      "full_prompt": "Smugglers skiff small flat-bottom punt with single pole, circular top rim and top center flame circle seen strictly from above",
      "lote": 38,
      "image_url": "/assets/props/lote_038/smugglers_skiff_small_flat_bottom_punt_with_single_pole.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote038_broken_sewer_brick_collapse_with_pile_of_rubble_stones": {
      "id": "prop_lote038_broken_sewer_brick_collapse_with_pile_of_rubble_stones",
      "name": "Broken sewer brick collapse with pile of rubble stones",
      "theme": "Esgotos & Subterraneo Urbano 2",
      "full_prompt": "Broken sewer brick collapse with pile of rubble stones, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 38,
      "image_url": "/assets/props/lote_038/broken_sewer_brick_collapse_with_pile_of_rubble_stones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote038_alchemical_runoff_glowing_neon_green_in_dark_puddle": {
      "id": "prop_lote038_alchemical_runoff_glowing_neon_green_in_dark_puddle",
      "name": "Alchemical runoff glowing neon green in dark puddle",
      "theme": "Esgotos & Subterraneo Urbano 2",
      "full_prompt": "Alchemical runoff glowing neon green in dark puddle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 38,
      "image_url": "/assets/props/lote_038/alchemical_runoff_glowing_neon_green_in_dark_puddle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote039_cluster_of_vertical_stalagmites_rising_from_limestone_floor": {
      "id": "prop_lote039_cluster_of_vertical_stalagmites_rising_from_limestone_floor",
      "name": "Cluster of vertical stalagmites rising from limestone floor",
      "theme": "Cavernas Naturais & Espeleotemas 1",
      "full_prompt": "Cluster of vertical stalagmites rising from limestone floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 39,
      "image_url": "/assets/props/lote_039/cluster_of_vertical_stalagmites_rising_from_limestone_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote039_calcite_stalactite_broken_on_floor_with_dripping_water_rings": {
      "id": "prop_lote039_calcite_stalactite_broken_on_floor_with_dripping_water_rings",
      "name": "Calcite stalactite broken on floor with dripping water rings",
      "theme": "Cavernas Naturais & Espeleotemas 1",
      "full_prompt": "Calcite stalactite broken on floor with dripping water rings, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 39,
      "image_url": "/assets/props/lote_039/calcite_stalactite_broken_on_floor_with_dripping_water_rings.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote039_underground_subterranean_clear_pool_with_pale_cave_fish": {
      "id": "prop_lote039_underground_subterranean_clear_pool_with_pale_cave_fish",
      "name": "Underground subterranean clear pool with pale cave fish",
      "theme": "Cavernas Naturais & Espeleotemas 1",
      "full_prompt": "Underground subterranean clear pool with pale cave fish, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 39,
      "image_url": "/assets/props/lote_039/underground_subterranean_clear_pool_with_pale_cave_fish.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote039_natural_stone_bridge_spanning_chasm_fissure_gap": {
      "id": "prop_lote039_natural_stone_bridge_spanning_chasm_fissure_gap",
      "name": "Natural stone bridge spanning chasm fissure gap",
      "theme": "Cavernas Naturais & Espeleotemas 1",
      "full_prompt": "Natural stone bridge spanning chasm fissure gap, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 39,
      "image_url": "/assets/props/lote_039/natural_stone_bridge_spanning_chasm_fissure_gap.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote039_luminescent_blue_cave_fungi_mushrooms_growing_on_wet_rock": {
      "id": "prop_lote039_luminescent_blue_cave_fungi_mushrooms_growing_on_wet_rock",
      "name": "Luminescent blue cave fungi mushrooms growing on wet rock",
      "theme": "Cavernas Naturais & Espeleotemas 1",
      "full_prompt": "Luminescent blue cave fungi mushrooms growing on wet rock, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 39,
      "image_url": "/assets/props/lote_039/luminescent_blue_cave_fungi_mushrooms_growing_on_wet_rock.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote039_granite_boulder_fall_landslide_debris_blocking_path": {
      "id": "prop_lote039_granite_boulder_fall_landslide_debris_blocking_path",
      "name": "Granite boulder fall landslide debris blocking path",
      "theme": "Cavernas Naturais & Espeleotemas 1",
      "full_prompt": "Granite boulder fall landslide debris blocking path, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 39,
      "image_url": "/assets/props/lote_039/granite_boulder_fall_landslide_debris_blocking_path.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote039_narrow_rocky_cave_fissure_crack_emitting_faint_breeze": {
      "id": "prop_lote039_narrow_rocky_cave_fissure_crack_emitting_faint_breeze",
      "name": "Narrow rocky cave fissure crack emitting faint breeze",
      "theme": "Cavernas Naturais & Espeleotemas 1",
      "full_prompt": "Narrow rocky cave fissure crack emitting faint breeze, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 39,
      "image_url": "/assets/props/lote_039/narrow_rocky_cave_fissure_crack_emitting_faint_breeze.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote039_deposit_of_glittering_amethyst_crystal_geode_nodules_in_rock": {
      "id": "prop_lote039_deposit_of_glittering_amethyst_crystal_geode_nodules_in_rock",
      "name": "Deposit of glittering amethyst crystal geode nodules in rock",
      "theme": "Cavernas Naturais & Espeleotemas 1",
      "full_prompt": "Deposit of glittering amethyst crystal geode nodules in rock, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 39,
      "image_url": "/assets/props/lote_039/deposit_of_glittering_amethyst_crystal_geode_nodules_in_rock.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote039_smooth_riverbed_gravel_bank_inside_dark_cavern_tunnel": {
      "id": "prop_lote039_smooth_riverbed_gravel_bank_inside_dark_cavern_tunnel",
      "name": "Smooth riverbed gravel bank inside dark cavern tunnel",
      "theme": "Cavernas Naturais & Espeleotemas 1",
      "full_prompt": "Smooth riverbed gravel bank inside dark cavern tunnel, flat architectural plan view of upper surface spread on floor",
      "lote": 39,
      "image_url": "/assets/props/lote_039/smooth_riverbed_gravel_bank_inside_dark_cavern_tunnel.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote040_ancient_dragon_claw_marks_gouged_deeply_into_stone_floor": {
      "id": "prop_lote040_ancient_dragon_claw_marks_gouged_deeply_into_stone_floor",
      "name": "Ancient dragon claw marks gouged deeply into stone floor",
      "theme": "Cavernas Naturais & Espeleotemas 2",
      "full_prompt": "Ancient dragon claw marks gouged deeply into stone floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 40,
      "image_url": "/assets/props/lote_040/ancient_dragon_claw_marks_gouged_deeply_into_stone_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote040_giant_spiderweb_cocoon_holding_wrapped_desiccated_prey": {
      "id": "prop_lote040_giant_spiderweb_cocoon_holding_wrapped_desiccated_prey",
      "name": "Giant spiderweb cocoon holding wrapped desiccated prey",
      "theme": "Cavernas Naturais & Espeleotemas 2",
      "full_prompt": "Giant spiderweb cocoon holding wrapped desiccated prey, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 40,
      "image_url": "/assets/props/lote_040/giant_spiderweb_cocoon_holding_wrapped_desiccated_prey.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote040_sheet_of_giant_spiderweb_stretched_across_stone_corridor": {
      "id": "prop_lote040_sheet_of_giant_spiderweb_stretched_across_stone_corridor",
      "name": "Sheet of giant spiderweb stretched across stone corridor",
      "theme": "Cavernas Naturais & Espeleotemas 2",
      "full_prompt": "Sheet of giant spiderweb stretched across stone corridor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 40,
      "image_url": "/assets/props/lote_040/sheet_of_giant_spiderweb_stretched_across_stone_corridor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote040_colony_of_cave_bats_guano_deposit_on_limestone_floor": {
      "id": "prop_lote040_colony_of_cave_bats_guano_deposit_on_limestone_floor",
      "name": "Colony of cave bats guano deposit on limestone floor",
      "theme": "Cavernas Naturais & Espeleotemas 2",
      "full_prompt": "Colony of cave bats guano deposit on limestone floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 40,
      "image_url": "/assets/props/lote_040/colony_of_cave_bats_guano_deposit_on_limestone_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote040_glow_worm_ceiling_threads_hanging_over_cavern_drop": {
      "id": "prop_lote040_glow_worm_ceiling_threads_hanging_over_cavern_drop",
      "name": "Glow-worm ceiling threads hanging over cavern drop",
      "theme": "Cavernas Naturais & Espeleotemas 2",
      "full_prompt": "Glow-worm ceiling threads hanging over cavern drop, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 40,
      "image_url": "/assets/props/lote_040/glow_worm_ceiling_threads_hanging_over_cavern_drop.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote040_natural_subterranean_hot_spring_pool_with_bubbling_steam": {
      "id": "prop_lote040_natural_subterranean_hot_spring_pool_with_bubbling_steam",
      "name": "Natural subterranean hot spring pool with bubbling steam",
      "theme": "Cavernas Naturais & Espeleotemas 2",
      "full_prompt": "Natural subterranean hot spring pool with bubbling steam, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 40,
      "image_url": "/assets/props/lote_040/natural_subterranean_hot_spring_pool_with_bubbling_steam.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote040_deposit_of_sulfurous_yellow_mineral_encrustation": {
      "id": "prop_lote040_deposit_of_sulfurous_yellow_mineral_encrustation",
      "name": "Deposit of sulfurous yellow mineral encrustation",
      "theme": "Cavernas Naturais & Espeleotemas 2",
      "full_prompt": "Deposit of sulfurous yellow mineral encrustation, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 40,
      "image_url": "/assets/props/lote_040/deposit_of_sulfurous_yellow_mineral_encrustation.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote040_slick_wet_cave_stone_ramp_sloping_downward_with_moss": {
      "id": "prop_lote040_slick_wet_cave_stone_ramp_sloping_downward_with_moss",
      "name": "Slick wet cave stone ramp sloping downward with moss",
      "theme": "Cavernas Naturais & Espeleotemas 2",
      "full_prompt": "Slick wet cave stone ramp sloping downward with moss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 40,
      "image_url": "/assets/props/lote_040/slick_wet_cave_stone_ramp_sloping_downward_with_moss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote040_dry_bone_cave_hyena_den_with_cracked_animal_bones": {
      "id": "prop_lote040_dry_bone_cave_hyena_den_with_cracked_animal_bones",
      "name": "Dry bone cave hyena den with cracked animal bones",
      "theme": "Cavernas Naturais & Espeleotemas 2",
      "full_prompt": "Dry bone cave hyena den with cracked animal bones, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 40,
      "image_url": "/assets/props/lote_040/dry_bone_cave_hyena_den_with_cracked_animal_bones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote041_iron_minecart_rail_track_straight_section_on_wooden_ties": {
      "id": "prop_lote041_iron_minecart_rail_track_straight_section_on_wooden_ties",
      "name": "Iron minecart rail track straight section on wooden ties",
      "theme": "Mina dos Anoes & Trilhos 1",
      "full_prompt": "Iron minecart rail track straight section on wooden ties, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 41,
      "image_url": "/assets/props/lote_041/iron_minecart_rail_track_straight_section_on_wooden_ties.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote041_iron_minecart_track_curved_turn_section_on_wooden_sleepers": {
      "id": "prop_lote041_iron_minecart_track_curved_turn_section_on_wooden_sleepers",
      "name": "Iron minecart track curved turn section on wooden sleepers",
      "theme": "Mina dos Anoes & Trilhos 1",
      "full_prompt": "Iron minecart track curved turn section on wooden sleepers, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 41,
      "image_url": "/assets/props/lote_041/iron_minecart_track_curved_turn_section_on_wooden_sleepers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote041_four_way_railroad_switch_track_turnout_with_hand_lever": {
      "id": "prop_lote041_four_way_railroad_switch_track_turnout_with_hand_lever",
      "name": "Four-way railroad switch track turnout with hand lever",
      "theme": "Mina dos Anoes & Trilhos 1",
      "full_prompt": "Four-way railroad switch track turnout with hand lever, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 41,
      "image_url": "/assets/props/lote_041/four_way_railroad_switch_track_turnout_with_hand_lever.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote041_wooden_mining_ore_cart_on_metal_wheels_empty": {
      "id": "prop_lote041_wooden_mining_ore_cart_on_metal_wheels_empty",
      "name": "Wooden mining ore cart on metal wheels empty",
      "theme": "Mina dos Anoes & Trilhos 1",
      "full_prompt": "Wooden mining ore cart on metal wheels empty, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 41,
      "image_url": "/assets/props/lote_041/wooden_mining_ore_cart_on_metal_wheels_empty.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote041_heavy_iron_mining_ore_cart_loaded_with_glittering_gold_ore": {
      "id": "prop_lote041_heavy_iron_mining_ore_cart_loaded_with_glittering_gold_ore",
      "name": "Heavy iron mining ore cart loaded with glittering gold ore",
      "theme": "Mina dos Anoes & Trilhos 1",
      "full_prompt": "Heavy iron mining ore cart loaded with glittering gold ore, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 41,
      "image_url": "/assets/props/lote_041/heavy_iron_mining_ore_cart_loaded_with_glittering_gold_ore.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote041_derailed_overturned_wooden_mine_cart_with_spilled_coal": {
      "id": "prop_lote041_derailed_overturned_wooden_mine_cart_with_spilled_coal",
      "name": "Derailed overturned wooden mine cart with spilled coal",
      "theme": "Mina dos Anoes & Trilhos 1",
      "full_prompt": "Derailed overturned wooden mine cart with spilled coal, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 41,
      "image_url": "/assets/props/lote_041/derailed_overturned_wooden_mine_cart_with_spilled_coal.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote041_mine_cart_rail_bumper_stop_wooden_barrier_at_tunnel_end": {
      "id": "prop_lote041_mine_cart_rail_bumper_stop_wooden_barrier_at_tunnel_end",
      "name": "Mine cart rail bumper stop wooden barrier at tunnel end",
      "theme": "Mina dos Anoes & Trilhos 1",
      "full_prompt": "Mine cart rail bumper stop wooden barrier at tunnel end, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 41,
      "image_url": "/assets/props/lote_041/mine_cart_rail_bumper_stop_wooden_barrier_at_tunnel_end.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote041_wooden_mining_timber_shoring_archway_supporting_rock_ceiling": {
      "id": "prop_lote041_wooden_mining_timber_shoring_archway_supporting_rock_ceiling",
      "name": "Wooden mining timber shoring archway supporting rock ceiling",
      "theme": "Mina dos Anoes & Trilhos 1",
      "full_prompt": "Wooden mining timber shoring archway supporting rock ceiling, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 41,
      "image_url": "/assets/props/lote_041/wooden_mining_timber_shoring_archway_supporting_rock_ceiling.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote041_collapsed_mine_tunnel_support_beams_with_crushed_cart": {
      "id": "prop_lote041_collapsed_mine_tunnel_support_beams_with_crushed_cart",
      "name": "Collapsed mine tunnel support beams with crushed cart",
      "theme": "Mina dos Anoes & Trilhos 1",
      "full_prompt": "Collapsed mine tunnel support beams with crushed cart, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 41,
      "image_url": "/assets/props/lote_041/collapsed_mine_tunnel_support_beams_with_crushed_cart.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote042_miners_pickaxe_and_sledgehammer_resting_beside_ore_vein": {
      "id": "prop_lote042_miners_pickaxe_and_sledgehammer_resting_beside_ore_vein",
      "name": "Miners pickaxe and sledgehammer resting beside ore vein",
      "theme": "Mina dos Anoes & Trilhos 2",
      "full_prompt": "Miners pickaxe and sledgehammer resting beside ore vein, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 42,
      "image_url": "/assets/props/lote_042/miners_pickaxe_and_sledgehammer_resting_beside_ore_vein.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote042_mining_iron_shovel_and_hand_riddle_sieve_for_panning": {
      "id": "prop_lote042_mining_iron_shovel_and_hand_riddle_sieve_for_panning",
      "name": "Mining iron shovel and hand riddle sieve for panning",
      "theme": "Mina dos Anoes & Trilhos 2",
      "full_prompt": "Mining iron shovel and hand riddle sieve for panning, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 42,
      "image_url": "/assets/props/lote_042/mining_iron_shovel_and_hand_riddle_sieve_for_panning.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote042_wooden_crate_of_mining_blasting_powder_kegs_with_fuses": {
      "id": "prop_lote042_wooden_crate_of_mining_blasting_powder_kegs_with_fuses",
      "name": "Wooden crate of mining blasting powder kegs with fuses",
      "theme": "Mina dos Anoes & Trilhos 2",
      "full_prompt": "Wooden crate of mining blasting powder kegs with fuses, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 42,
      "image_url": "/assets/props/lote_042/wooden_crate_of_mining_blasting_powder_kegs_with_fuses.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote042_burlap_sacks_filled_with_raw_iron_ore_chunks": {
      "id": "prop_lote042_burlap_sacks_filled_with_raw_iron_ore_chunks",
      "name": "Burlap sacks filled with raw iron ore chunks",
      "theme": "Mina dos Anoes & Trilhos 2",
      "full_prompt": "Burlap sacks filled with raw iron ore chunks, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 42,
      "image_url": "/assets/props/lote_042/burlap_sacks_filled_with_raw_iron_ore_chunks.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote042_miners_carbide_safety_lantern_hanging_on_timber_post": {
      "id": "prop_lote042_miners_carbide_safety_lantern_hanging_on_timber_post",
      "name": "Miners carbide safety lantern hanging on timber post",
      "theme": "Mina dos Anoes & Trilhos 2",
      "full_prompt": "Miners carbide safety lantern hanging on timber post, circular top rim and top center flame circle seen strictly from above",
      "lote": 42,
      "image_url": "/assets/props/lote_042/miners_carbide_safety_lantern_hanging_on_timber_post.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote042_hand_cranked_ventilation_blower_fan_mounted_on_wooden_frame": {
      "id": "prop_lote042_hand_cranked_ventilation_blower_fan_mounted_on_wooden_frame",
      "name": "Hand-cranked ventilation blower fan mounted on wooden frame",
      "theme": "Mina dos Anoes & Trilhos 2",
      "full_prompt": "Hand-cranked ventilation blower fan mounted on wooden frame, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 42,
      "image_url": "/assets/props/lote_042/hand_cranked_ventilation_blower_fan_mounted_on_wooden_frame.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote042_mine_shaft_vertical_wooden_cage_elevator_platform_with_cable": {
      "id": "prop_lote042_mine_shaft_vertical_wooden_cage_elevator_platform_with_cable",
      "name": "Mine shaft vertical wooden cage elevator platform with cable",
      "theme": "Mina dos Anoes & Trilhos 2",
      "full_prompt": "Mine shaft vertical wooden cage elevator platform with cable, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 42,
      "image_url": "/assets/props/lote_042/mine_shaft_vertical_wooden_cage_elevator_platform_with_cable.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote042_gold_panning_wooden_sluice_trough_box_with_running_water": {
      "id": "prop_lote042_gold_panning_wooden_sluice_trough_box_with_running_water",
      "name": "Gold panning wooden sluice trough box with running water",
      "theme": "Mina dos Anoes & Trilhos 2",
      "full_prompt": "Gold panning wooden sluice trough box with running water, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 42,
      "image_url": "/assets/props/lote_042/gold_panning_wooden_sluice_trough_box_with_running_water.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote042_vein_of_raw_lapis_lazuli_and_silver_exposed_in_stone_wall": {
      "id": "prop_lote042_vein_of_raw_lapis_lazuli_and_silver_exposed_in_stone_wall",
      "name": "Vein of raw lapis lazuli and silver exposed in stone wall",
      "theme": "Mina dos Anoes & Trilhos 2",
      "full_prompt": "Vein of raw lapis lazuli and silver exposed in stone wall, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 42,
      "image_url": "/assets/props/lote_042/vein_of_raw_lapis_lazuli_and_silver_exposed_in_stone_wall.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote043_massive_dwarf_brass_gear_cog_mechanism_lying_on_floor": {
      "id": "prop_lote043_massive_dwarf_brass_gear_cog_mechanism_lying_on_floor",
      "name": "Massive dwarf brass gear cog mechanism lying on floor",
      "theme": "Ruinas dos Anoes & Maquinario 1",
      "full_prompt": "Massive dwarf brass gear cog mechanism lying on floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 43,
      "image_url": "/assets/props/lote_043/massive_dwarf_brass_gear_cog_mechanism_lying_on_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote043_dwarf_steam_pipe_valve_manifold_with_brass_pressure_gauge": {
      "id": "prop_lote043_dwarf_steam_pipe_valve_manifold_with_brass_pressure_gauge",
      "name": "Dwarf steam pipe valve manifold with brass pressure gauge",
      "theme": "Ruinas dos Anoes & Maquinario 1",
      "full_prompt": "Dwarf steam pipe valve manifold with brass pressure gauge, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 43,
      "image_url": "/assets/props/lote_043/dwarf_steam_pipe_valve_manifold_with_brass_pressure_gauge.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote043_dwarf_stone_throne_carved_with_geometric_hammer_motifs": {
      "id": "prop_lote043_dwarf_stone_throne_carved_with_geometric_hammer_motifs",
      "name": "Dwarf stone throne carved with geometric hammer motifs",
      "theme": "Ruinas dos Anoes & Maquinario 1",
      "full_prompt": "Dwarf stone throne carved with geometric hammer motifs, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 43,
      "image_url": "/assets/props/lote_043/dwarf_stone_throne_carved_with_geometric_hammer_motifs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote043_heavy_dwarven_stone_door_carved_with_runic_interlocking_lock": {
      "id": "prop_lote043_heavy_dwarven_stone_door_carved_with_runic_interlocking_lock",
      "name": "Heavy dwarven stone door carved with runic interlocking lock",
      "theme": "Ruinas dos Anoes & Maquinario 1",
      "full_prompt": "Heavy dwarven stone door carved with runic interlocking lock, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 43,
      "image_url": "/assets/props/lote_043/heavy_dwarven_stone_door_carved_with_runic_interlocking_lock.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote043_dwarven_smelting_furnace_crucible_with_glowing_molten_bronze": {
      "id": "prop_lote043_dwarven_smelting_furnace_crucible_with_glowing_molten_bronze",
      "name": "Dwarven smelting furnace crucible with glowing molten bronze",
      "theme": "Ruinas dos Anoes & Maquinario 1",
      "full_prompt": "Dwarven smelting furnace crucible with glowing molten bronze, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 43,
      "image_url": "/assets/props/lote_043/dwarven_smelting_furnace_crucible_with_glowing_molten_bronze.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote043_dwarf_monumental_statue_of_warrior_king_with_twin_waraxes": {
      "id": "prop_lote043_dwarf_monumental_statue_of_warrior_king_with_twin_waraxes",
      "name": "Dwarf monumental statue of warrior king with twin waraxes",
      "theme": "Ruinas dos Anoes & Maquinario 1",
      "full_prompt": "Dwarf monumental statue of warrior king with twin waraxes, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 43,
      "image_url": "/assets/props/lote_043/dwarf_monumental_statue_of_warrior_king_with_twin_waraxes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote043_dwarf_stone_pillar_octagonal_with_runic_gold_inscriptions": {
      "id": "prop_lote043_dwarf_stone_pillar_octagonal_with_runic_gold_inscriptions",
      "name": "Dwarf stone pillar octagonal with runic gold inscriptions",
      "theme": "Ruinas dos Anoes & Maquinario 1",
      "full_prompt": "Dwarf stone pillar octagonal with runic gold inscriptions, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 43,
      "image_url": "/assets/props/lote_043/dwarf_stone_pillar_octagonal_with_runic_gold_inscriptions.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote043_dwarf_brewing_barrel_huge_copper_bound_ale_cask": {
      "id": "prop_lote043_dwarf_brewing_barrel_huge_copper_bound_ale_cask",
      "name": "Dwarf brewing barrel huge copper-bound ale cask",
      "theme": "Ruinas dos Anoes & Maquinario 1",
      "full_prompt": "Dwarf brewing barrel huge copper-bound ale cask, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 43,
      "image_url": "/assets/props/lote_043/dwarf_brewing_barrel_huge_copper_bound_ale_cask.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote043_dwarven_mechanical_ballista_auto_turret_mounted_on_stone_base": {
      "id": "prop_lote043_dwarven_mechanical_ballista_auto_turret_mounted_on_stone_base",
      "name": "Dwarven mechanical ballista auto-turret mounted on stone base",
      "theme": "Ruinas dos Anoes & Maquinario 1",
      "full_prompt": "Dwarven mechanical ballista auto-turret mounted on stone base, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 43,
      "image_url": "/assets/props/lote_043/dwarven_mechanical_ballista_auto_turret_mounted_on_stone_base.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote044_dwarven_geometric_mosaic_floor_tile_with_central_clan_crest": {
      "id": "prop_lote044_dwarven_geometric_mosaic_floor_tile_with_central_clan_crest",
      "name": "Dwarven geometric mosaic floor tile with central clan crest",
      "theme": "Ruinas dos Anoes & Maquinario 2",
      "full_prompt": "Dwarven geometric mosaic floor tile with central clan crest, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 44,
      "image_url": "/assets/props/lote_044/dwarven_geometric_mosaic_floor_tile_with_central_clan_crest.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote044_dwarven_vault_safe_door_heavy_round_iron_with_rotary_dial": {
      "id": "prop_lote044_dwarven_vault_safe_door_heavy_round_iron_with_rotary_dial",
      "name": "Dwarven vault safe door heavy round iron with rotary dial",
      "theme": "Ruinas dos Anoes & Maquinario 2",
      "full_prompt": "Dwarven vault safe door heavy round iron with rotary dial, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 44,
      "image_url": "/assets/props/lote_044/dwarven_vault_safe_door_heavy_round_iron_with_rotary_dial.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote044_dwarf_oil_lamp_hanging_brass_geometric_lantern": {
      "id": "prop_lote044_dwarf_oil_lamp_hanging_brass_geometric_lantern",
      "name": "Dwarf oil lamp hanging brass geometric lantern",
      "theme": "Ruinas dos Anoes & Maquinario 2",
      "full_prompt": "Dwarf oil lamp hanging brass geometric lantern, circular top rim and top center flame circle seen strictly from above",
      "lote": 44,
      "image_url": "/assets/props/lote_044/dwarf_oil_lamp_hanging_brass_geometric_lantern.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote044_pneumatic_dwarf_steam_vent_blowing_high_pressure_white_steam": {
      "id": "prop_lote044_pneumatic_dwarf_steam_vent_blowing_high_pressure_white_steam",
      "name": "Pneumatic dwarf steam vent blowing high-pressure white steam",
      "theme": "Ruinas dos Anoes & Maquinario 2",
      "full_prompt": "Pneumatic dwarf steam vent blowing high-pressure white steam, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 44,
      "image_url": "/assets/props/lote_044/pneumatic_dwarf_steam_vent_blowing_high_pressure_white_steam.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote044_dwarven_burial_sarcophagus_heavy_angular_granite_with_runes": {
      "id": "prop_lote044_dwarven_burial_sarcophagus_heavy_angular_granite_with_runes",
      "name": "Dwarven burial sarcophagus heavy angular granite with runes",
      "theme": "Ruinas dos Anoes & Maquinario 2",
      "full_prompt": "Dwarven burial sarcophagus heavy angular granite with runes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 44,
      "image_url": "/assets/props/lote_044/dwarven_burial_sarcophagus_heavy_angular_granite_with_runes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote044_dwarven_runic_stone_marker_activating_hidden_mechanism": {
      "id": "prop_lote044_dwarven_runic_stone_marker_activating_hidden_mechanism",
      "name": "Dwarven runic stone marker activating hidden mechanism",
      "theme": "Ruinas dos Anoes & Maquinario 2",
      "full_prompt": "Dwarven runic stone marker activating hidden mechanism, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 44,
      "image_url": "/assets/props/lote_044/dwarven_runic_stone_marker_activating_hidden_mechanism.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote044_mechanical_clockwork_dwarf_soldier_broken_and_rusted_on_floor": {
      "id": "prop_lote044_mechanical_clockwork_dwarf_soldier_broken_and_rusted_on_floor",
      "name": "Mechanical clockwork dwarf soldier broken and rusted on floor",
      "theme": "Ruinas dos Anoes & Maquinario 2",
      "full_prompt": "Mechanical clockwork dwarf soldier broken and rusted on floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 44,
      "image_url": "/assets/props/lote_044/mechanical_clockwork_dwarf_soldier_broken_and_rusted_on_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote044_dwarf_map_table_inlaid_with_colored_stone_topographical_relief": {
      "id": "prop_lote044_dwarf_map_table_inlaid_with_colored_stone_topographical_relief",
      "name": "Dwarf map table inlaid with colored stone topographical relief",
      "theme": "Ruinas dos Anoes & Maquinario 2",
      "full_prompt": "Dwarf map table inlaid with colored stone topographical relief, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 44,
      "image_url": "/assets/props/lote_044/dwarf_map_table_inlaid_with_colored_stone_topographical_relief.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote044_dwarven_chain_lift_winch_gear_with_giant_iron_links": {
      "id": "prop_lote044_dwarven_chain_lift_winch_gear_with_giant_iron_links",
      "name": "Dwarven chain lift winch gear with giant iron links",
      "theme": "Ruinas dos Anoes & Maquinario 2",
      "full_prompt": "Dwarven chain lift winch gear with giant iron links, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 44,
      "image_url": "/assets/props/lote_044/dwarven_chain_lift_winch_gear_with_giant_iron_links.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote045_giant_purple_zurkhwood_mushroom_tree_with_wide_fungal_cap": {
      "id": "prop_lote045_giant_purple_zurkhwood_mushroom_tree_with_wide_fungal_cap",
      "name": "Giant purple zurkhwood mushroom tree with wide fungal cap",
      "theme": "Underdark & Subterraneo Escuro 1",
      "full_prompt": "Giant purple zurkhwood mushroom tree with wide fungal cap, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 45,
      "image_url": "/assets/props/lote_045/giant_purple_zurkhwood_mushroom_tree_with_wide_fungal_cap.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote045_patch_of_barrel_shaped_barrelstalk_fungus_edible_water_source": {
      "id": "prop_lote045_patch_of_barrel_shaped_barrelstalk_fungus_edible_water_source",
      "name": "Patch of barrel-shaped barrelstalk fungus edible water source",
      "theme": "Underdark & Subterraneo Escuro 1",
      "full_prompt": "Patch of barrel-shaped barrelstalk fungus edible water source, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 45,
      "image_url": "/assets/props/lote_045/patch_of_barrel_shaped_barrelstalk_fungus_edible_water_source.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote045_cluster_of_shrieker_mushrooms_with_hollow_screaming_mouths": {
      "id": "prop_lote045_cluster_of_shrieker_mushrooms_with_hollow_screaming_mouths",
      "name": "Cluster of shrieker mushrooms with hollow screaming mouths",
      "theme": "Underdark & Subterraneo Escuro 1",
      "full_prompt": "Cluster of shrieker mushrooms with hollow screaming mouths, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 45,
      "image_url": "/assets/props/lote_045/cluster_of_shrieker_mushrooms_with_hollow_screaming_mouths.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote045_cluster_of_violet_fungus_stalks_with_toxic_whipping_tentacles": {
      "id": "prop_lote045_cluster_of_violet_fungus_stalks_with_toxic_whipping_tentacles",
      "name": "Cluster of violet fungus stalks with toxic whipping tentacles",
      "theme": "Underdark & Subterraneo Escuro 1",
      "full_prompt": "Cluster of violet fungus stalks with toxic whipping tentacles, flat architectural plan view of upper surface spread on floor",
      "lote": 45,
      "image_url": "/assets/props/lote_045/cluster_of_violet_fungus_stalks_with_toxic_whipping_tentacles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote045_chasm_rope_bridge_woven_from_giant_spider_silk_strands": {
      "id": "prop_lote045_chasm_rope_bridge_woven_from_giant_spider_silk_strands",
      "name": "Chasm rope bridge woven from giant spider silk strands",
      "theme": "Underdark & Subterraneo Escuro 1",
      "full_prompt": "Chasm rope bridge woven from giant spider silk strands, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 45,
      "image_url": "/assets/props/lote_045/chasm_rope_bridge_woven_from_giant_spider_silk_strands.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote045_drow_dark_elf_carved_obsidian_throne_with_spider_filigree": {
      "id": "prop_lote045_drow_dark_elf_carved_obsidian_throne_with_spider_filigree",
      "name": "Drow dark elf carved obsidian throne with spider filigree",
      "theme": "Underdark & Subterraneo Escuro 1",
      "full_prompt": "Drow dark elf carved obsidian throne with spider filigree, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 45,
      "image_url": "/assets/props/lote_045/drow_dark_elf_carved_obsidian_throne_with_spider_filigree.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote045_drow_silk_divan_couch_with_embroidered_web_cushions": {
      "id": "prop_lote045_drow_silk_divan_couch_with_embroidered_web_cushions",
      "name": "Drow silk divan couch with embroidered web cushions",
      "theme": "Underdark & Subterraneo Escuro 1",
      "full_prompt": "Drow silk divan couch with embroidered web cushions, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 45,
      "image_url": "/assets/props/lote_045/drow_silk_divan_couch_with_embroidered_web_cushions.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote045_drow_weapon_rack_holding_hand_crossbows_and_poison_bolts": {
      "id": "prop_lote045_drow_weapon_rack_holding_hand_crossbows_and_poison_bolts",
      "name": "Drow weapon rack holding hand crossbows and poison bolts",
      "theme": "Underdark & Subterraneo Escuro 1",
      "full_prompt": "Drow weapon rack holding hand crossbows and poison bolts, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 45,
      "image_url": "/assets/props/lote_045/drow_weapon_rack_holding_hand_crossbows_and_poison_bolts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote045_glowing_phosphorescent_moss_carpet_illuminating_cavern": {
      "id": "prop_lote045_glowing_phosphorescent_moss_carpet_illuminating_cavern",
      "name": "Glowing phosphorescent moss carpet illuminating cavern",
      "theme": "Underdark & Subterraneo Escuro 1",
      "full_prompt": "Glowing phosphorescent moss carpet illuminating cavern, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 45,
      "image_url": "/assets/props/lote_045/glowing_phosphorescent_moss_carpet_illuminating_cavern.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote046_kuo_toa_crude_wooden_shrine_to_blibdoolpoolp_lobster_idol": {
      "id": "prop_lote046_kuo_toa_crude_wooden_shrine_to_blibdoolpoolp_lobster_idol",
      "name": "Kuo-toa crude wooden shrine to Blibdoolpoolp lobster idol",
      "theme": "Underdark & Subterraneo Escuro 2",
      "full_prompt": "Kuo-toa crude wooden shrine to Blibdoolpoolp lobster idol, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 46,
      "image_url": "/assets/props/lote_046/kuo_toa_crude_wooden_shrine_to_blibdoolpoolp_lobster_idol.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote046_mind_flayer_elder_brain_brine_pool_surrounded_by_tentacles": {
      "id": "prop_lote046_mind_flayer_elder_brain_brine_pool_surrounded_by_tentacles",
      "name": "Mind flayer elder brain brine pool surrounded by tentacles",
      "theme": "Underdark & Subterraneo Escuro 2",
      "full_prompt": "Mind flayer elder brain brine pool surrounded by tentacles, flat architectural plan view of upper surface spread on floor",
      "lote": 46,
      "image_url": "/assets/props/lote_046/mind_flayer_elder_brain_brine_pool_surrounded_by_tentacles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote046_mind_flayer_ceremorphosis_extraction_chair_with_head_clamps": {
      "id": "prop_lote046_mind_flayer_ceremorphosis_extraction_chair_with_head_clamps",
      "name": "Mind flayer ceremorphosis extraction chair with head clamps",
      "theme": "Underdark & Subterraneo Escuro 2",
      "full_prompt": "Mind flayer ceremorphosis extraction chair with head clamps, circular top rim and top center flame circle seen strictly from above",
      "lote": 46,
      "image_url": "/assets/props/lote_046/mind_flayer_ceremorphosis_extraction_chair_with_head_clamps.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote046_duergar_psionic_torture_cage_made_of_gray_dull_iron": {
      "id": "prop_lote046_duergar_psionic_torture_cage_made_of_gray_dull_iron",
      "name": "Duergar psionic torture cage made of gray dull iron",
      "theme": "Underdark & Subterraneo Escuro 2",
      "full_prompt": "Duergar psionic torture cage made of gray dull iron, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 46,
      "image_url": "/assets/props/lote_046/duergar_psionic_torture_cage_made_of_gray_dull_iron.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote046_crystal_formation_of_psychic_resonance_stones_humming_purple": {
      "id": "prop_lote046_crystal_formation_of_psychic_resonance_stones_humming_purple",
      "name": "Crystal formation of psychic resonance stones humming purple",
      "theme": "Underdark & Subterraneo Escuro 2",
      "full_prompt": "Crystal formation of psychic resonance stones humming purple, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 46,
      "image_url": "/assets/props/lote_046/crystal_formation_of_psychic_resonance_stones_humming_purple.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote046_underdark_lizard_riding_saddle_made_of_scaly_leather": {
      "id": "prop_lote046_underdark_lizard_riding_saddle_made_of_scaly_leather",
      "name": "Underdark lizard riding saddle made of scaly leather",
      "theme": "Underdark & Subterraneo Escuro 2",
      "full_prompt": "Underdark lizard riding saddle made of scaly leather, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 46,
      "image_url": "/assets/props/lote_046/underdark_lizard_riding_saddle_made_of_scaly_leather.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote046_myconid_fungal_sprout_colony_with_colorful_spore_clouds": {
      "id": "prop_lote046_myconid_fungal_sprout_colony_with_colorful_spore_clouds",
      "name": "Myconid fungal sprout colony with colorful spore clouds",
      "theme": "Underdark & Subterraneo Escuro 2",
      "full_prompt": "Myconid fungal sprout colony with colorful spore clouds, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 46,
      "image_url": "/assets/props/lote_046/myconid_fungal_sprout_colony_with_colorful_spore_clouds.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote046_svirfneblin_deep_gnome_gem_mining_rig_with_diamond_drill": {
      "id": "prop_lote046_svirfneblin_deep_gnome_gem_mining_rig_with_diamond_drill",
      "name": "Svirfneblin deep gnome gem mining rig with diamond drill",
      "theme": "Underdark & Subterraneo Escuro 2",
      "full_prompt": "Svirfneblin deep gnome gem mining rig with diamond drill, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 46,
      "image_url": "/assets/props/lote_046/svirfneblin_deep_gnome_gem_mining_rig_with_diamond_drill.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote046_pool_of_boiling_subterranean_acid_bubbling_green": {
      "id": "prop_lote046_pool_of_boiling_subterranean_acid_bubbling_green",
      "name": "Pool of boiling subterranean acid bubbling green",
      "theme": "Underdark & Subterraneo Escuro 2",
      "full_prompt": "Pool of boiling subterranean acid bubbling green, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 46,
      "image_url": "/assets/props/lote_046/pool_of_boiling_subterranean_acid_bubbling_green.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote047_glowing_pool_of_bubbling_red_molten_magma_lava": {
      "id": "prop_lote047_glowing_pool_of_bubbling_red_molten_magma_lava",
      "name": "Glowing pool of bubbling red molten magma lava",
      "theme": "Vulcanico, Magma & Fogo 1",
      "full_prompt": "Glowing pool of bubbling red molten magma lava, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 47,
      "image_url": "/assets/props/lote_047/glowing_pool_of_bubbling_red_molten_magma_lava.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote047_chasm_crack_in_basalt_floor_revealing_river_of_magma_below": {
      "id": "prop_lote047_chasm_crack_in_basalt_floor_revealing_river_of_magma_below",
      "name": "Chasm crack in basalt floor revealing river of magma below",
      "theme": "Vulcanico, Magma & Fogo 1",
      "full_prompt": "Chasm crack in basalt floor revealing river of magma below, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 47,
      "image_url": "/assets/props/lote_047/chasm_crack_in_basalt_floor_revealing_river_of_magma_below.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote047_steaming_volcanic_fumarole_vent_crusted_with_yellow_sulfur": {
      "id": "prop_lote047_steaming_volcanic_fumarole_vent_crusted_with_yellow_sulfur",
      "name": "Steaming volcanic fumarole vent crusted with yellow sulfur",
      "theme": "Vulcanico, Magma & Fogo 1",
      "full_prompt": "Steaming volcanic fumarole vent crusted with yellow sulfur, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 47,
      "image_url": "/assets/props/lote_047/steaming_volcanic_fumarole_vent_crusted_with_yellow_sulfur.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote047_hardened_black_obsidian_crust_floating_on_molten_lava_lake": {
      "id": "prop_lote047_hardened_black_obsidian_crust_floating_on_molten_lava_lake",
      "name": "Hardened black obsidian crust floating on molten lava lake",
      "theme": "Vulcanico, Magma & Fogo 1",
      "full_prompt": "Hardened black obsidian crust floating on molten lava lake, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 47,
      "image_url": "/assets/props/lote_047/hardened_black_obsidian_crust_floating_on_molten_lava_lake.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote047_field_of_volcanic_pumice_stones_and_jagged_volcanic_glass": {
      "id": "prop_lote047_field_of_volcanic_pumice_stones_and_jagged_volcanic_glass",
      "name": "Field of volcanic pumice stones and jagged volcanic glass",
      "theme": "Vulcanico, Magma & Fogo 1",
      "full_prompt": "Field of volcanic pumice stones and jagged volcanic glass, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 47,
      "image_url": "/assets/props/lote_047/field_of_volcanic_pumice_stones_and_jagged_volcanic_glass.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote047_pillar_of_cooling_basalt_column_hexagonal_rock_formation": {
      "id": "prop_lote047_pillar_of_cooling_basalt_column_hexagonal_rock_formation",
      "name": "Pillar of cooling basalt column hexagonal rock formation",
      "theme": "Vulcanico, Magma & Fogo 1",
      "full_prompt": "Pillar of cooling basalt column hexagonal rock formation, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 47,
      "image_url": "/assets/props/lote_047/pillar_of_cooling_basalt_column_hexagonal_rock_formation.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote047_iron_chain_bridge_crossing_over_fiery_lava_chasm": {
      "id": "prop_lote047_iron_chain_bridge_crossing_over_fiery_lava_chasm",
      "name": "Iron chain bridge crossing over fiery lava chasm",
      "theme": "Vulcanico, Magma & Fogo 1",
      "full_prompt": "Iron chain bridge crossing over fiery lava chasm, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 47,
      "image_url": "/assets/props/lote_047/iron_chain_bridge_crossing_over_fiery_lava_chasm.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote047_fire_geyser_erupting_jets_of_orange_flame_from_stone_fissure": {
      "id": "prop_lote047_fire_geyser_erupting_jets_of_orange_flame_from_stone_fissure",
      "name": "Fire geyser erupting jets of orange flame from stone fissure",
      "theme": "Vulcanico, Magma & Fogo 1",
      "full_prompt": "Fire geyser erupting jets of orange flame from stone fissure, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 47,
      "image_url": "/assets/props/lote_047/fire_geyser_erupting_jets_of_orange_flame_from_stone_fissure.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote047_smoldering_volcanic_ash_dune_with_burning_coal_embers": {
      "id": "prop_lote047_smoldering_volcanic_ash_dune_with_burning_coal_embers",
      "name": "Smoldering volcanic ash dune with burning coal embers",
      "theme": "Vulcanico, Magma & Fogo 1",
      "full_prompt": "Smoldering volcanic ash dune with burning coal embers, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 47,
      "image_url": "/assets/props/lote_047/smoldering_volcanic_ash_dune_with_burning_coal_embers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote048_red_dragons_hoard_gold_coin_bed_melted_together_by_dragon_fire": {
      "id": "prop_lote048_red_dragons_hoard_gold_coin_bed_melted_together_by_dragon_fire",
      "name": "Red dragons hoard gold coin bed melted together by dragon fire",
      "theme": "Vulcanico, Magma & Fogo 2",
      "full_prompt": "Red dragons hoard gold coin bed melted together by dragon fire, flat architectural plan view of upper surface spread on floor",
      "lote": 48,
      "image_url": "/assets/props/lote_048/red_dragons_hoard_gold_coin_bed_melted_together_by_dragon_fire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote048_salamander_fire_forge_with_molten_brass_channels": {
      "id": "prop_lote048_salamander_fire_forge_with_molten_brass_channels",
      "name": "Salamander fire forge with molten brass channels",
      "theme": "Vulcanico, Magma & Fogo 2",
      "full_prompt": "Salamander fire forge with molten brass channels, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 48,
      "image_url": "/assets/props/lote_048/salamander_fire_forge_with_molten_brass_channels.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote048_efreeti_bronze_oil_lamp_smoking_with_fiery_djinn_essence": {
      "id": "prop_lote048_efreeti_bronze_oil_lamp_smoking_with_fiery_djinn_essence",
      "name": "Efreeti bronze oil lamp smoking with fiery djinn essence",
      "theme": "Vulcanico, Magma & Fogo 2",
      "full_prompt": "Efreeti bronze oil lamp smoking with fiery djinn essence, circular top rim and top center flame circle seen strictly from above",
      "lote": 48,
      "image_url": "/assets/props/lote_048/efreeti_bronze_oil_lamp_smoking_with_fiery_djinn_essence.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote048_obsidian_altar_flanked_by_two_pillars_of_living_flame": {
      "id": "prop_lote048_obsidian_altar_flanked_by_two_pillars_of_living_flame",
      "name": "Obsidian altar flanked by two pillars of living flame",
      "theme": "Vulcanico, Magma & Fogo 2",
      "full_prompt": "Obsidian altar flanked by two pillars of living flame, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 48,
      "image_url": "/assets/props/lote_048/obsidian_altar_flanked_by_two_pillars_of_living_flame.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote048_charred_blackened_skeleton_fused_into_molten_rock": {
      "id": "prop_lote048_charred_blackened_skeleton_fused_into_molten_rock",
      "name": "Charred blackened skeleton fused into molten rock",
      "theme": "Vulcanico, Magma & Fogo 2",
      "full_prompt": "Charred blackened skeleton fused into molten rock, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 48,
      "image_url": "/assets/props/lote_048/charred_blackened_skeleton_fused_into_molten_rock.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote048_iron_grill_platform_suspended_over_bubbling_magma": {
      "id": "prop_lote048_iron_grill_platform_suspended_over_bubbling_magma",
      "name": "Iron grill platform suspended over bubbling magma",
      "theme": "Vulcanico, Magma & Fogo 2",
      "full_prompt": "Iron grill platform suspended over bubbling magma, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 48,
      "image_url": "/assets/props/lote_048/iron_grill_platform_suspended_over_bubbling_magma.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote048_volcanic_bomb_rock_fragment_still_glowing_red_hot_on_ground": {
      "id": "prop_lote048_volcanic_bomb_rock_fragment_still_glowing_red_hot_on_ground",
      "name": "Volcanic bomb rock fragment still glowing red hot on ground",
      "theme": "Vulcanico, Magma & Fogo 2",
      "full_prompt": "Volcanic bomb rock fragment still glowing red hot on ground, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 48,
      "image_url": "/assets/props/lote_048/volcanic_bomb_rock_fragment_still_glowing_red_hot_on_ground.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote048_thermal_steam_vent_whistling_under_extreme_pressure": {
      "id": "prop_lote048_thermal_steam_vent_whistling_under_extreme_pressure",
      "name": "Thermal steam vent whistling under extreme pressure",
      "theme": "Vulcanico, Magma & Fogo 2",
      "full_prompt": "Thermal steam vent whistling under extreme pressure, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 48,
      "image_url": "/assets/props/lote_048/thermal_steam_vent_whistling_under_extreme_pressure.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote048_vein_of_pure_fiery_fire_opal_gemstones_glowing_in_basalt": {
      "id": "prop_lote048_vein_of_pure_fiery_fire_opal_gemstones_glowing_in_basalt",
      "name": "Vein of pure fiery fire-opal gemstones glowing in basalt",
      "theme": "Vulcanico, Magma & Fogo 2",
      "full_prompt": "Vein of pure fiery fire-opal gemstones glowing in basalt, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 48,
      "image_url": "/assets/props/lote_048/vein_of_pure_fiery_fire_opal_gemstones_glowing_in_basalt.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote049_massive_block_of_translucent_blue_glacial_ice_with_trapped_mammoth": {
      "id": "prop_lote049_massive_block_of_translucent_blue_glacial_ice_with_trapped_mammoth",
      "name": "Massive block of translucent blue glacial ice with trapped mammoth",
      "theme": "Gelo, Neve & Tundra Congelada 1",
      "full_prompt": "Massive block of translucent blue glacial ice with trapped mammoth, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 49,
      "image_url": "/assets/props/lote_049/massive_block_of_translucent_blue_glacial_ice_with_trapped_mammoth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote049_jagged_ice_stalagmites_rising_like_crystal_spears_from_floor": {
      "id": "prop_lote049_jagged_ice_stalagmites_rising_like_crystal_spears_from_floor",
      "name": "Jagged ice stalagmites rising like crystal spears from floor",
      "theme": "Gelo, Neve & Tundra Congelada 1",
      "full_prompt": "Jagged ice stalagmites rising like crystal spears from floor, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 49,
      "image_url": "/assets/props/lote_049/jagged_ice_stalagmites_rising_like_crystal_spears_from_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote049_patch_of_slick_treacherous_black_ice_hazard_on_stone": {
      "id": "prop_lote049_patch_of_slick_treacherous_black_ice_hazard_on_stone",
      "name": "Patch of slick treacherous black ice hazard on stone",
      "theme": "Gelo, Neve & Tundra Congelada 1",
      "full_prompt": "Patch of slick treacherous black ice hazard on stone, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 49,
      "image_url": "/assets/props/lote_049/patch_of_slick_treacherous_black_ice_hazard_on_stone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote049_deep_snowdrift_mound_piled_against_stone_wall": {
      "id": "prop_lote049_deep_snowdrift_mound_piled_against_stone_wall",
      "name": "Deep snowdrift mound piled against stone wall",
      "theme": "Gelo, Neve & Tundra Congelada 1",
      "full_prompt": "Deep snowdrift mound piled against stone wall, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 49,
      "image_url": "/assets/props/lote_049/deep_snowdrift_mound_piled_against_stone_wall.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote049_frozen_waterfall_ice_wall_glistening_with_icicles": {
      "id": "prop_lote049_frozen_waterfall_ice_wall_glistening_with_icicles",
      "name": "Frozen waterfall ice wall glistening with icicles",
      "theme": "Gelo, Neve & Tundra Congelada 1",
      "full_prompt": "Frozen waterfall ice wall glistening with icicles, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 49,
      "image_url": "/assets/props/lote_049/frozen_waterfall_ice_wall_glistening_with_icicles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote049_camp_of_nomadic_mammoth_hunters_bone_tent_covered_in_fur": {
      "id": "prop_lote049_camp_of_nomadic_mammoth_hunters_bone_tent_covered_in_fur",
      "name": "Camp of nomadic mammoth hunters bone tent covered in fur",
      "theme": "Gelo, Neve & Tundra Congelada 1",
      "full_prompt": "Camp of nomadic mammoth hunters bone tent covered in fur, flat architectural plan view of upper surface spread on floor",
      "lote": 49,
      "image_url": "/assets/props/lote_049/camp_of_nomadic_mammoth_hunters_bone_tent_covered_in_fur.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote049_frozen_corpse_of_explorer_encased_in_clear_solid_ice": {
      "id": "prop_lote049_frozen_corpse_of_explorer_encased_in_clear_solid_ice",
      "name": "Frozen corpse of explorer encased in clear solid ice",
      "theme": "Gelo, Neve & Tundra Congelada 1",
      "full_prompt": "Frozen corpse of explorer encased in clear solid ice, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 49,
      "image_url": "/assets/props/lote_049/frozen_corpse_of_explorer_encased_in_clear_solid_ice.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote049_campfire_built_on_ice_with_insulated_stone_hearth_base": {
      "id": "prop_lote049_campfire_built_on_ice_with_insulated_stone_hearth_base",
      "name": "Campfire built on ice with insulated stone hearth base",
      "theme": "Gelo, Neve & Tundra Congelada 1",
      "full_prompt": "Campfire built on ice with insulated stone hearth base, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 49,
      "image_url": "/assets/props/lote_049/campfire_built_on_ice_with_insulated_stone_hearth_base.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote049_stone_standing_circle_half_buried_in_pristine_white_snow": {
      "id": "prop_lote049_stone_standing_circle_half_buried_in_pristine_white_snow",
      "name": "Stone standing circle half-buried in pristine white snow",
      "theme": "Gelo, Neve & Tundra Congelada 1",
      "full_prompt": "Stone standing circle half-buried in pristine white snow, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 49,
      "image_url": "/assets/props/lote_049/stone_standing_circle_half_buried_in_pristine_white_snow.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote050_deep_crevasse_fissure_opening_into_bottomless_blue_glacial_abyss": {
      "id": "prop_lote050_deep_crevasse_fissure_opening_into_bottomless_blue_glacial_abyss",
      "name": "Deep crevasse fissure opening into bottomless blue glacial abyss",
      "theme": "Gelo, Neve & Tundra Congelada 2",
      "full_prompt": "Deep crevasse fissure opening into bottomless blue glacial abyss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 50,
      "image_url": "/assets/props/lote_050/deep_crevasse_fissure_opening_into_bottomless_blue_glacial_abyss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote050_frost_giant_carved_mammoth_skull_throne_with_ivory_horns": {
      "id": "prop_lote050_frost_giant_carved_mammoth_skull_throne_with_ivory_horns",
      "name": "Frost giant carved mammoth skull throne with ivory horns",
      "theme": "Gelo, Neve & Tundra Congelada 2",
      "full_prompt": "Frost giant carved mammoth skull throne with ivory horns, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 50,
      "image_url": "/assets/props/lote_050/frost_giant_carved_mammoth_skull_throne_with_ivory_horns.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote050_frost_giant_enormous_iron_greataxe_leaning_against_ice_rock": {
      "id": "prop_lote050_frost_giant_enormous_iron_greataxe_leaning_against_ice_rock",
      "name": "Frost giant enormous iron greataxe leaning against ice rock",
      "theme": "Gelo, Neve & Tundra Congelada 2",
      "full_prompt": "Frost giant enormous iron greataxe leaning against ice rock, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 50,
      "image_url": "/assets/props/lote_050/frost_giant_enormous_iron_greataxe_leaning_against_ice_rock.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote050_dog_sled_wooden_toboggan_with_leather_harness_straps": {
      "id": "prop_lote050_dog_sled_wooden_toboggan_with_leather_harness_straps",
      "name": "Dog sled wooden toboggan with leather harness straps",
      "theme": "Gelo, Neve & Tundra Congelada 2",
      "full_prompt": "Dog sled wooden toboggan with leather harness straps, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 50,
      "image_url": "/assets/props/lote_050/dog_sled_wooden_toboggan_with_leather_harness_straps.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote050_ice_fishing_hole_cut_in_frozen_lake_with_wooden_rod_and_bucket": {
      "id": "prop_lote050_ice_fishing_hole_cut_in_frozen_lake_with_wooden_rod_and_bucket",
      "name": "Ice fishing hole cut in frozen lake with wooden rod and bucket",
      "theme": "Gelo, Neve & Tundra Congelada 2",
      "full_prompt": "Ice fishing hole cut in frozen lake with wooden rod and bucket, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 50,
      "image_url": "/assets/props/lote_050/ice_fishing_hole_cut_in_frozen_lake_with_wooden_rod_and_bucket.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote050_sculpted_ice_altar_dedicated_to_the_auril_frostmaiden": {
      "id": "prop_lote050_sculpted_ice_altar_dedicated_to_the_auril_frostmaiden",
      "name": "Sculpted ice altar dedicated to the Auril Frostmaiden",
      "theme": "Gelo, Neve & Tundra Congelada 2",
      "full_prompt": "Sculpted ice altar dedicated to the Auril Frostmaiden, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 50,
      "image_url": "/assets/props/lote_050/sculpted_ice_altar_dedicated_to_the_auril_frostmaiden.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote050_frozen_mammoths_tusk_protruding_from_permafrost_dirt": {
      "id": "prop_lote050_frozen_mammoths_tusk_protruding_from_permafrost_dirt",
      "name": "Frozen mammoths tusk protruding from permafrost dirt",
      "theme": "Gelo, Neve & Tundra Congelada 2",
      "full_prompt": "Frozen mammoths tusk protruding from permafrost dirt, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 50,
      "image_url": "/assets/props/lote_050/frozen_mammoths_tusk_protruding_from_permafrost_dirt.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote050_patch_of_arctic_tundra_dwarf_willow_and_red_lichen": {
      "id": "prop_lote050_patch_of_arctic_tundra_dwarf_willow_and_red_lichen",
      "name": "Patch of arctic tundra dwarf willow and red lichen",
      "theme": "Gelo, Neve & Tundra Congelada 2",
      "full_prompt": "Patch of arctic tundra dwarf willow and red lichen, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 50,
      "image_url": "/assets/props/lote_050/patch_of_arctic_tundra_dwarf_willow_and_red_lichen.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote050_frostbitten_supply_crate_covered_in_thick_hoarfrost_crystals": {
      "id": "prop_lote050_frostbitten_supply_crate_covered_in_thick_hoarfrost_crystals",
      "name": "Frostbitten supply crate covered in thick hoarfrost crystals",
      "theme": "Gelo, Neve & Tundra Congelada 2",
      "full_prompt": "Frostbitten supply crate covered in thick hoarfrost crystals, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 50,
      "image_url": "/assets/props/lote_050/frostbitten_supply_crate_covered_in_thick_hoarfrost_crystals.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote051_rippled_sand_dune_crest_blown_by_desert_wind": {
      "id": "prop_lote051_rippled_sand_dune_crest_blown_by_desert_wind",
      "name": "Rippled sand dune crest blown by desert wind",
      "theme": "Deserto, Dunas & Oasis 1",
      "full_prompt": "Rippled sand dune crest blown by desert wind, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 51,
      "image_url": "/assets/props/lote_051/rippled_sand_dune_crest_blown_by_desert_wind.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote051_desert_oasis_pool_of_crystalline_blue_freshwater_with_palms": {
      "id": "prop_lote051_desert_oasis_pool_of_crystalline_blue_freshwater_with_palms",
      "name": "Desert oasis pool of crystalline blue freshwater with palms",
      "theme": "Deserto, Dunas & Oasis 1",
      "full_prompt": "Desert oasis pool of crystalline blue freshwater with palms, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 51,
      "image_url": "/assets/props/lote_051/desert_oasis_pool_of_crystalline_blue_freshwater_with_palms.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote051_date_palm_tree_casting_round_leafy_shadow_on_sand": {
      "id": "prop_lote051_date_palm_tree_casting_round_leafy_shadow_on_sand",
      "name": "Date palm tree casting round leafy shadow on sand",
      "theme": "Deserto, Dunas & Oasis 1",
      "full_prompt": "Date palm tree casting round leafy shadow on sand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 51,
      "image_url": "/assets/props/lote_051/date_palm_tree_casting_round_leafy_shadow_on_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote051_bedouin_nomad_desert_tent_woven_from_black_goat_hair": {
      "id": "prop_lote051_bedouin_nomad_desert_tent_woven_from_black_goat_hair",
      "name": "Bedouin nomad desert tent woven from black goat hair",
      "theme": "Deserto, Dunas & Oasis 1",
      "full_prompt": "Bedouin nomad desert tent woven from black goat hair, flat architectural plan view of upper surface spread on floor",
      "lote": 51,
      "image_url": "/assets/props/lote_051/bedouin_nomad_desert_tent_woven_from_black_goat_hair.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote051_ceramic_amphora_water_jar_wrapped_in_wet_burlap_cord": {
      "id": "prop_lote051_ceramic_amphora_water_jar_wrapped_in_wet_burlap_cord",
      "name": "Ceramic amphora water jar wrapped in wet burlap cord",
      "theme": "Deserto, Dunas & Oasis 1",
      "full_prompt": "Ceramic amphora water jar wrapped in wet burlap cord, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 51,
      "image_url": "/assets/props/lote_051/ceramic_amphora_water_jar_wrapped_in_wet_burlap_cord.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote051_clay_tandoor_outdoor_bread_oven_smoking_with_date_wood": {
      "id": "prop_lote051_clay_tandoor_outdoor_bread_oven_smoking_with_date_wood",
      "name": "Clay tandoor outdoor bread oven smoking with date wood",
      "theme": "Deserto, Dunas & Oasis 1",
      "full_prompt": "Clay tandoor outdoor bread oven smoking with date wood, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 51,
      "image_url": "/assets/props/lote_051/clay_tandoor_outdoor_bread_oven_smoking_with_date_wood.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote051_pile_of_dried_desert_scrub_tumbleweed_brushes": {
      "id": "prop_lote051_pile_of_dried_desert_scrub_tumbleweed_brushes",
      "name": "Pile of dried desert scrub tumbleweed brushes",
      "theme": "Deserto, Dunas & Oasis 1",
      "full_prompt": "Pile of dried desert scrub tumbleweed brushes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 51,
      "image_url": "/assets/props/lote_051/pile_of_dried_desert_scrub_tumbleweed_brushes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote051_camel_pack_saddle_made_of_tooled_leather_and_brass_bells": {
      "id": "prop_lote051_camel_pack_saddle_made_of_tooled_leather_and_brass_bells",
      "name": "Camel pack saddle made of tooled leather and brass bells",
      "theme": "Deserto, Dunas & Oasis 1",
      "full_prompt": "Camel pack saddle made of tooled leather and brass bells, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 51,
      "image_url": "/assets/props/lote_051/camel_pack_saddle_made_of_tooled_leather_and_brass_bells.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote051_bleached_camel_skeleton_half_covered_by_drifting_sand": {
      "id": "prop_lote051_bleached_camel_skeleton_half_covered_by_drifting_sand",
      "name": "Bleached camel skeleton half-covered by drifting sand",
      "theme": "Deserto, Dunas & Oasis 1",
      "full_prompt": "Bleached camel skeleton half-covered by drifting sand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 51,
      "image_url": "/assets/props/lote_051/bleached_camel_skeleton_half_covered_by_drifting_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote052_desert_sandstone_rock_arch_weathered_smooth_by_sandstorms": {
      "id": "prop_lote052_desert_sandstone_rock_arch_weathered_smooth_by_sandstorms",
      "name": "Desert sandstone rock arch weathered smooth by sandstorms",
      "theme": "Deserto, Dunas & Oasis 2",
      "full_prompt": "Desert sandstone rock arch weathered smooth by sandstorms, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 52,
      "image_url": "/assets/props/lote_052/desert_sandstone_rock_arch_weathered_smooth_by_sandstorms.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote052_carved_sandstone_milestone_pyramid_with_hieroglyphs": {
      "id": "prop_lote052_carved_sandstone_milestone_pyramid_with_hieroglyphs",
      "name": "Carved sandstone milestone pyramid with hieroglyphs",
      "theme": "Deserto, Dunas & Oasis 2",
      "full_prompt": "Carved sandstone milestone pyramid with hieroglyphs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 52,
      "image_url": "/assets/props/lote_052/carved_sandstone_milestone_pyramid_with_hieroglyphs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote052_shifting_sinkhole_of_treacherous_desert_quicksand": {
      "id": "prop_lote052_shifting_sinkhole_of_treacherous_desert_quicksand",
      "name": "Shifting sinkhole of treacherous desert quicksand",
      "theme": "Deserto, Dunas & Oasis 2",
      "full_prompt": "Shifting sinkhole of treacherous desert quicksand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 52,
      "image_url": "/assets/props/lote_052/shifting_sinkhole_of_treacherous_desert_quicksand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote052_buried_sandstone_statue_head_of_pharaoh_emerging_from_sand": {
      "id": "prop_lote052_buried_sandstone_statue_head_of_pharaoh_emerging_from_sand",
      "name": "Buried sandstone statue head of pharaoh emerging from sand",
      "theme": "Deserto, Dunas & Oasis 2",
      "full_prompt": "Buried sandstone statue head of pharaoh emerging from sand, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 52,
      "image_url": "/assets/props/lote_052/buried_sandstone_statue_head_of_pharaoh_emerging_from_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote052_desert_camp_campfire_fueled_by_dried_camel_dung_cakes": {
      "id": "prop_lote052_desert_camp_campfire_fueled_by_dried_camel_dung_cakes",
      "name": "Desert camp campfire fueled by dried camel dung cakes",
      "theme": "Deserto, Dunas & Oasis 2",
      "full_prompt": "Desert camp campfire fueled by dried camel dung cakes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 52,
      "image_url": "/assets/props/lote_052/desert_camp_campfire_fueled_by_dried_camel_dung_cakes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote052_woven_wool_kilim_rug_laid_out_with_brass_tea_kettle_and_glasses": {
      "id": "prop_lote052_woven_wool_kilim_rug_laid_out_with_brass_tea_kettle_and_glasses",
      "name": "Woven wool kilim rug laid out with brass tea kettle and glasses",
      "theme": "Deserto, Dunas & Oasis 2",
      "full_prompt": "Woven wool kilim rug laid out with brass tea kettle and glasses, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 52,
      "image_url": "/assets/props/lote_052/woven_wool_kilim_rug_laid_out_with_brass_tea_kettle_and_glasses.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote052_ceramic_water_cistern_well_covered_by_round_stone_disc": {
      "id": "prop_lote052_ceramic_water_cistern_well_covered_by_round_stone_disc",
      "name": "Ceramic water cistern well covered by round stone disc",
      "theme": "Deserto, Dunas & Oasis 2",
      "full_prompt": "Ceramic water cistern well covered by round stone disc, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 52,
      "image_url": "/assets/props/lote_052/ceramic_water_cistern_well_covered_by_round_stone_disc.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote052_scorpion_nest_hole_in_cracked_sun_baked_clay_ground": {
      "id": "prop_lote052_scorpion_nest_hole_in_cracked_sun_baked_clay_ground",
      "name": "Scorpion nest hole in cracked sun-baked clay ground",
      "theme": "Deserto, Dunas & Oasis 2",
      "full_prompt": "Scorpion nest hole in cracked sun-baked clay ground, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 52,
      "image_url": "/assets/props/lote_052/scorpion_nest_hole_in_cracked_sun_baked_clay_ground.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote052_sunken_desert_ruins_staircase_leading_down_beneath_dunes": {
      "id": "prop_lote052_sunken_desert_ruins_staircase_leading_down_beneath_dunes",
      "name": "Sunken desert ruins staircase leading down beneath dunes",
      "theme": "Deserto, Dunas & Oasis 2",
      "full_prompt": "Sunken desert ruins staircase leading down beneath dunes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 52,
      "image_url": "/assets/props/lote_052/sunken_desert_ruins_staircase_leading_down_beneath_dunes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote053_golden_pharaoh_sarcophagus_inner_coffin_inlaid_with_lapis_lazuli": {
      "id": "prop_lote053_golden_pharaoh_sarcophagus_inner_coffin_inlaid_with_lapis_lazuli",
      "name": "Golden pharaoh sarcophagus inner coffin inlaid with lapis lazuli",
      "theme": "Tumbas Egipcias & Piramides 1",
      "full_prompt": "Golden pharaoh sarcophagus inner coffin inlaid with lapis lazuli, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 53,
      "image_url": "/assets/props/lote_053/golden_pharaoh_sarcophagus_inner_coffin_inlaid_with_lapis_lazuli.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote053_stone_outer_sarcophagus_heavy_limestone_slab_with_winged_isis": {
      "id": "prop_lote053_stone_outer_sarcophagus_heavy_limestone_slab_with_winged_isis",
      "name": "Stone outer sarcophagus heavy limestone slab with winged Isis",
      "theme": "Tumbas Egipcias & Piramides 1",
      "full_prompt": "Stone outer sarcophagus heavy limestone slab with winged Isis, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 53,
      "image_url": "/assets/props/lote_053/stone_outer_sarcophagus_heavy_limestone_slab_with_winged_isis.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote053_set_of_four_alabaster_canopic_jars_holding_mummified_organs": {
      "id": "prop_lote053_set_of_four_alabaster_canopic_jars_holding_mummified_organs",
      "name": "Set of four alabaster canopic jars holding mummified organs",
      "theme": "Tumbas Egipcias & Piramides 1",
      "full_prompt": "Set of four alabaster canopic jars holding mummified organs, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 53,
      "image_url": "/assets/props/lote_053/set_of_four_alabaster_canopic_jars_holding_mummified_organs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote053_golden_burial_mask_resting_on_black_velvet_plinth": {
      "id": "prop_lote053_golden_burial_mask_resting_on_black_velvet_plinth",
      "name": "Golden burial mask resting on black velvet plinth",
      "theme": "Tumbas Egipcias & Piramides 1",
      "full_prompt": "Golden burial mask resting on black velvet plinth, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 53,
      "image_url": "/assets/props/lote_053/golden_burial_mask_resting_on_black_velvet_plinth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote053_gilded_wooden_funerary_chariot_with_spoke_wheels": {
      "id": "prop_lote053_gilded_wooden_funerary_chariot_with_spoke_wheels",
      "name": "Gilded wooden funerary chariot with spoke wheels",
      "theme": "Tumbas Egipcias & Piramides 1",
      "full_prompt": "Gilded wooden funerary chariot with spoke wheels, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 53,
      "image_url": "/assets/props/lote_053/gilded_wooden_funerary_chariot_with_spoke_wheels.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote053_sandstone_standing_obelisk_covered_in_carved_royal_hieroglyphs": {
      "id": "prop_lote053_sandstone_standing_obelisk_covered_in_carved_royal_hieroglyphs",
      "name": "Sandstone standing obelisk covered in carved royal hieroglyphs",
      "theme": "Tumbas Egipcias & Piramides 1",
      "full_prompt": "Sandstone standing obelisk covered in carved royal hieroglyphs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 53,
      "image_url": "/assets/props/lote_053/sandstone_standing_obelisk_covered_in_carved_royal_hieroglyphs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote053_pair_of_sandstone_jackal_anubis_statues_flanking_doorway": {
      "id": "prop_lote053_pair_of_sandstone_jackal_anubis_statues_flanking_doorway",
      "name": "Pair of sandstone jackal Anubis statues flanking doorway",
      "theme": "Tumbas Egipcias & Piramides 1",
      "full_prompt": "Pair of sandstone jackal Anubis statues flanking doorway, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 53,
      "image_url": "/assets/props/lote_053/pair_of_sandstone_jackal_anubis_statues_flanking_doorway.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote053_burial_bed_gilded_wood_shaped_like_twin_roaring_lionesses": {
      "id": "prop_lote053_burial_bed_gilded_wood_shaped_like_twin_roaring_lionesses",
      "name": "Burial bed gilded wood shaped like twin roaring lionesses",
      "theme": "Tumbas Egipcias & Piramides 1",
      "full_prompt": "Burial bed gilded wood shaped like twin roaring lionesses, flat architectural plan view of upper surface spread on floor",
      "lote": 53,
      "image_url": "/assets/props/lote_053/burial_bed_gilded_wood_shaped_like_twin_roaring_lionesses.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote053_treasure_pile_of_gold_scarabs": {
      "id": "prop_lote053_treasure_pile_of_gold_scarabs",
      "name": "Treasure pile of gold scarabs",
      "theme": "Tumbas Egipcias & Piramides 1",
      "full_prompt": "Treasure pile of gold scarabs, turquoise beads and chalices, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 53,
      "image_url": "/assets/props/lote_053/treasure_pile_of_gold_scarabs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote054_hieroglyphic_puzzle_floor_stone_slab_with_pressure_plates": {
      "id": "prop_lote054_hieroglyphic_puzzle_floor_stone_slab_with_pressure_plates",
      "name": "Hieroglyphic puzzle floor stone slab with pressure plates",
      "theme": "Tumbas Egipcias & Piramides 2",
      "full_prompt": "Hieroglyphic puzzle floor stone slab with pressure plates, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 54,
      "image_url": "/assets/props/lote_054/hieroglyphic_puzzle_floor_stone_slab_with_pressure_plates.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote054_scarab_swarm_trap_pit_filled_with_thousands_of_golden_beetles": {
      "id": "prop_lote054_scarab_swarm_trap_pit_filled_with_thousands_of_golden_beetles",
      "name": "Scarab swarm trap pit filled with thousands of golden beetles",
      "theme": "Tumbas Egipcias & Piramides 2",
      "full_prompt": "Scarab swarm trap pit filled with thousands of golden beetles, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 54,
      "image_url": "/assets/props/lote_054/scarab_swarm_trap_pit_filled_with_thousands_of_golden_beetles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote054_mummy_linen_wrapping_table_with_alabaster_unguent_jars": {
      "id": "prop_lote054_mummy_linen_wrapping_table_with_alabaster_unguent_jars",
      "name": "Mummy linen wrapping table with alabaster unguent jars",
      "theme": "Tumbas Egipcias & Piramides 2",
      "full_prompt": "Mummy linen wrapping table with alabaster unguent jars, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 54,
      "image_url": "/assets/props/lote_054/mummy_linen_wrapping_table_with_alabaster_unguent_jars.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote054_sandstone_offering_table_with_carved_bread_and_bull_carafes": {
      "id": "prop_lote054_sandstone_offering_table_with_carved_bread_and_bull_carafes",
      "name": "Sandstone offering table with carved bread and bull carafes",
      "theme": "Tumbas Egipcias & Piramides 2",
      "full_prompt": "Sandstone offering table with carved bread and bull carafes, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 54,
      "image_url": "/assets/props/lote_054/sandstone_offering_table_with_carved_bread_and_bull_carafes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote054_sun_god_ra_golden_sun_disk_altar_with_cobra_uraeus": {
      "id": "prop_lote054_sun_god_ra_golden_sun_disk_altar_with_cobra_uraeus",
      "name": "Sun god Ra golden sun disk altar with cobra uraeus",
      "theme": "Tumbas Egipcias & Piramides 2",
      "full_prompt": "Sun god Ra golden sun disk altar with cobra uraeus, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 54,
      "image_url": "/assets/props/lote_054/sun_god_ra_golden_sun_disk_altar_with_cobra_uraeus.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote054_heavy_limestone_sliding_tomb_portcullis_block_fallen_shut": {
      "id": "prop_lote054_heavy_limestone_sliding_tomb_portcullis_block_fallen_shut",
      "name": "Heavy limestone sliding tomb portcullis block fallen shut",
      "theme": "Tumbas Egipcias & Piramides 2",
      "full_prompt": "Heavy limestone sliding tomb portcullis block fallen shut, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 54,
      "image_url": "/assets/props/lote_054/heavy_limestone_sliding_tomb_portcullis_block_fallen_shut.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote054_painted_wooden_ushabti_servant_figurines_army_array": {
      "id": "prop_lote054_painted_wooden_ushabti_servant_figurines_army_array",
      "name": "Painted wooden ushabti servant figurines army array",
      "theme": "Tumbas Egipcias & Piramides 2",
      "full_prompt": "Painted wooden ushabti servant figurines army array, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 54,
      "image_url": "/assets/props/lote_054/painted_wooden_ushabti_servant_figurines_army_array.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote054_lotus_flower_stone_column_capital_fallen_in_sand": {
      "id": "prop_lote054_lotus_flower_stone_column_capital_fallen_in_sand",
      "name": "Lotus flower stone column capital fallen in sand",
      "theme": "Tumbas Egipcias & Piramides 2",
      "full_prompt": "Lotus flower stone column capital fallen in sand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 54,
      "image_url": "/assets/props/lote_054/lotus_flower_stone_column_capital_fallen_in_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote054_cenotaph_stone_bier_with_dried_lotus_wreaths_and_palm_fronds": {
      "id": "prop_lote054_cenotaph_stone_bier_with_dried_lotus_wreaths_and_palm_fronds",
      "name": "Cenotaph stone bier with dried lotus wreaths and palm fronds",
      "theme": "Tumbas Egipcias & Piramides 2",
      "full_prompt": "Cenotaph stone bier with dried lotus wreaths and palm fronds, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 54,
      "image_url": "/assets/props/lote_054/cenotaph_stone_bier_with_dried_lotus_wreaths_and_palm_fronds.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote055_stepped_stone_pyramid_ziggurat_temple_altar_platform": {
      "id": "prop_lote055_stepped_stone_pyramid_ziggurat_temple_altar_platform",
      "name": "Stepped stone pyramid ziggurat temple altar platform",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 1",
      "full_prompt": "Stepped stone pyramid ziggurat temple altar platform, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 55,
      "image_url": "/assets/props/lote_055/stepped_stone_pyramid_ziggurat_temple_altar_platform.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote055_carved_stone_sun_calendar_wheel_calendar_stone_on_ground": {
      "id": "prop_lote055_carved_stone_sun_calendar_wheel_calendar_stone_on_ground",
      "name": "Carved stone sun calendar wheel calendar stone on ground",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 1",
      "full_prompt": "Carved stone sun calendar wheel calendar stone on ground, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 55,
      "image_url": "/assets/props/lote_055/carved_stone_sun_calendar_wheel_calendar_stone_on_ground.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote055_stone_chacmool_statue_holding_sacrificial_heart_platter": {
      "id": "prop_lote055_stone_chacmool_statue_holding_sacrificial_heart_platter",
      "name": "Stone chacmool statue holding sacrificial heart platter",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 1",
      "full_prompt": "Stone chacmool statue holding sacrificial heart platter, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 55,
      "image_url": "/assets/props/lote_055/stone_chacmool_statue_holding_sacrificial_heart_platter.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote055_jaguar_warrior_altar_carved_with_snarling_feline_fangs": {
      "id": "prop_lote055_jaguar_warrior_altar_carved_with_snarling_feline_fangs",
      "name": "Jaguar warrior altar carved with snarling feline fangs",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 1",
      "full_prompt": "Jaguar warrior altar carved with snarling feline fangs, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 55,
      "image_url": "/assets/props/lote_055/jaguar_warrior_altar_carved_with_snarling_feline_fangs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote055_feathered_serpent_quetzalcoatl_stone_column_relief": {
      "id": "prop_lote055_feathered_serpent_quetzalcoatl_stone_column_relief",
      "name": "Feathered serpent Quetzalcoatl stone column relief",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 1",
      "full_prompt": "Feathered serpent Quetzalcoatl stone column relief, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 55,
      "image_url": "/assets/props/lote_055/feathered_serpent_quetzalcoatl_stone_column_relief.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote055_sacred_cenote_limestone_sinkhole_pool_filled_with_clear_water": {
      "id": "prop_lote055_sacred_cenote_limestone_sinkhole_pool_filled_with_clear_water",
      "name": "Sacred cenote limestone sinkhole pool filled with clear water",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 1",
      "full_prompt": "Sacred cenote limestone sinkhole pool filled with clear water, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 55,
      "image_url": "/assets/props/lote_055/sacred_cenote_limestone_sinkhole_pool_filled_with_clear_water.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote055_stone_ball_court_stone_ring_goal_mounted_on_ruin_wall": {
      "id": "prop_lote055_stone_ball_court_stone_ring_goal_mounted_on_ruin_wall",
      "name": "Stone ball court stone ring goal mounted on ruin wall",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 1",
      "full_prompt": "Stone ball court stone ring goal mounted on ruin wall, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 55,
      "image_url": "/assets/props/lote_055/stone_ball_court_stone_ring_goal_mounted_on_ruin_wall.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote055_ancient_stone_stela_carved_with_royal_mayan_priest_king": {
      "id": "prop_lote055_ancient_stone_stela_carved_with_royal_mayan_priest_king",
      "name": "Ancient stone stela carved with royal Mayan priest king",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 1",
      "full_prompt": "Ancient stone stela carved with royal Mayan priest king, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 55,
      "image_url": "/assets/props/lote_055/ancient_stone_stela_carved_with_royal_mayan_priest_king.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote055_dense_jungle_strangler_fig_tree_enveloping_stone_ruins": {
      "id": "prop_lote055_dense_jungle_strangler_fig_tree_enveloping_stone_ruins",
      "name": "Dense jungle strangler fig tree enveloping stone ruins",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 1",
      "full_prompt": "Dense jungle strangler fig tree enveloping stone ruins, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 55,
      "image_url": "/assets/props/lote_055/dense_jungle_strangler_fig_tree_enveloping_stone_ruins.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote056_jungle_wooden_suspension_bridge_woven_from_thick_vines": {
      "id": "prop_lote056_jungle_wooden_suspension_bridge_woven_from_thick_vines",
      "name": "Jungle wooden suspension bridge woven from thick vines",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 2",
      "full_prompt": "Jungle wooden suspension bridge woven from thick vines, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 56,
      "image_url": "/assets/props/lote_056/jungle_wooden_suspension_bridge_woven_from_thick_vines.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote056_poison_dart_trap_tube_carved_into_ancient_stone_wall": {
      "id": "prop_lote056_poison_dart_trap_tube_carved_into_ancient_stone_wall",
      "name": "Poison dart trap tube carved into ancient stone wall",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 2",
      "full_prompt": "Poison dart trap tube carved into ancient stone wall, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 56,
      "image_url": "/assets/props/lote_056/poison_dart_trap_tube_carved_into_ancient_stone_wall.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote056_patch_of_flesh_eating_jungle_razorgrass_hazard": {
      "id": "prop_lote056_patch_of_flesh_eating_jungle_razorgrass_hazard",
      "name": "Patch of flesh-eating jungle razorgrass hazard",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 2",
      "full_prompt": "Patch of flesh-eating jungle razorgrass hazard, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 56,
      "image_url": "/assets/props/lote_056/patch_of_flesh_eating_jungle_razorgrass_hazard.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote056_termite_mound_giant_towering_red_clay_nest": {
      "id": "prop_lote056_termite_mound_giant_towering_red_clay_nest",
      "name": "Termite mound giant towering red clay nest",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 2",
      "full_prompt": "Termite mound giant towering red clay nest, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 56,
      "image_url": "/assets/props/lote_056/termite_mound_giant_towering_red_clay_nest.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote056_golden_idol_of_the_bat_god_camazotz_with_ruby_eyes": {
      "id": "prop_lote056_golden_idol_of_the_bat_god_camazotz_with_ruby_eyes",
      "name": "Golden idol of the bat god Camazotz with ruby eyes",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 2",
      "full_prompt": "Golden idol of the bat god Camazotz with ruby eyes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 56,
      "image_url": "/assets/props/lote_056/golden_idol_of_the_bat_god_camazotz_with_ruby_eyes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote056_camp_of_jungle_explorers_folding_canvas_chair_and_machete": {
      "id": "prop_lote056_camp_of_jungle_explorers_folding_canvas_chair_and_machete",
      "name": "Camp of jungle explorers folding canvas chair and machete",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 2",
      "full_prompt": "Camp of jungle explorers folding canvas chair and machete, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 56,
      "image_url": "/assets/props/lote_056/camp_of_jungle_explorers_folding_canvas_chair_and_machete.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote056_blowgun_quiver_and_clay_pot_of_poison_frog_venom": {
      "id": "prop_lote056_blowgun_quiver_and_clay_pot_of_poison_frog_venom",
      "name": "Blowgun quiver and clay pot of poison frog venom",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 2",
      "full_prompt": "Blowgun quiver and clay pot of poison frog venom, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 56,
      "image_url": "/assets/props/lote_056/blowgun_quiver_and_clay_pot_of_poison_frog_venom.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote056_fallen_kapok_tree_covered_in_climbing_lianas_and_bromeliads": {
      "id": "prop_lote056_fallen_kapok_tree_covered_in_climbing_lianas_and_bromeliads",
      "name": "Fallen kapok tree covered in climbing lianas and bromeliads",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 2",
      "full_prompt": "Fallen kapok tree covered in climbing lianas and bromeliads, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 56,
      "image_url": "/assets/props/lote_056/fallen_kapok_tree_covered_in_climbing_lianas_and_bromeliads.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote056_jungle_trap_bamboo_pit_with_sharpened_stakes": {
      "id": "prop_lote056_jungle_trap_bamboo_pit_with_sharpened_stakes",
      "name": "Jungle trap bamboo pit with sharpened stakes",
      "theme": "Selva Tropical & Ruinas Maia/Asteca 2",
      "full_prompt": "Jungle trap bamboo pit with sharpened stakes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 56,
      "image_url": "/assets/props/lote_056/jungle_trap_bamboo_pit_with_sharpened_stakes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote057_tribal_wooden_totem_pole_carved_with_eagle": {
      "id": "prop_lote057_tribal_wooden_totem_pole_carved_with_eagle",
      "name": "Tribal wooden totem pole carved with eagle",
      "theme": "Selva & Tribo Indigena 1",
      "full_prompt": "Tribal wooden totem pole carved with eagle, wolf and bear, circular top rim and top center flame circle seen strictly from above",
      "lote": 57,
      "image_url": "/assets/props/lote_057/tribal_wooden_totem_pole_carved_with_eagle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote057_circular_straw_thatched_village_hut_with_bamboo_walls": {
      "id": "prop_lote057_circular_straw_thatched_village_hut_with_bamboo_walls",
      "name": "Circular straw-thatched village hut with bamboo walls",
      "theme": "Selva & Tribo Indigena 1",
      "full_prompt": "Circular straw-thatched village hut with bamboo walls, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 57,
      "image_url": "/assets/props/lote_057/circular_straw_thatched_village_hut_with_bamboo_walls.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote057_communal_cooking_fire_pit_surrounded_by_clay_cooking_pots": {
      "id": "prop_lote057_communal_cooking_fire_pit_surrounded_by_clay_cooking_pots",
      "name": "Communal cooking fire pit surrounded by clay cooking pots",
      "theme": "Selva & Tribo Indigena 1",
      "full_prompt": "Communal cooking fire pit surrounded by clay cooking pots, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 57,
      "image_url": "/assets/props/lote_057/communal_cooking_fire_pit_surrounded_by_clay_cooking_pots.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote057_tribal_wooden_drum_hollowed_log_covered_in_deerskin": {
      "id": "prop_lote057_tribal_wooden_drum_hollowed_log_covered_in_deerskin",
      "name": "Tribal wooden drum hollowed log covered in deerskin",
      "theme": "Selva & Tribo Indigena 1",
      "full_prompt": "Tribal wooden drum hollowed log covered in deerskin, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 57,
      "image_url": "/assets/props/lote_057/tribal_wooden_drum_hollowed_log_covered_in_deerskin.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote057_drying_frame_for_animal_pelts_and_buckskin_hides": {
      "id": "prop_lote057_drying_frame_for_animal_pelts_and_buckskin_hides",
      "name": "Drying frame for animal pelts and buckskin hides",
      "theme": "Selva & Tribo Indigena 1",
      "full_prompt": "Drying frame for animal pelts and buckskin hides, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 57,
      "image_url": "/assets/props/lote_057/drying_frame_for_animal_pelts_and_buckskin_hides.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote057_canoe_dugout_tree_trunk_boat_with_carved_animal_bow": {
      "id": "prop_lote057_canoe_dugout_tree_trunk_boat_with_carved_animal_bow",
      "name": "Canoe dugout tree trunk boat with carved animal bow",
      "theme": "Selva & Tribo Indigena 1",
      "full_prompt": "Canoe dugout tree trunk boat with carved animal bow, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 57,
      "image_url": "/assets/props/lote_057/canoe_dugout_tree_trunk_boat_with_carved_animal_bow.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote057_hunters_rack_holding_throwing_spears_and_blowpipes": {
      "id": "prop_lote057_hunters_rack_holding_throwing_spears_and_blowpipes",
      "name": "Hunters rack holding throwing spears and blowpipes",
      "theme": "Selva & Tribo Indigena 1",
      "full_prompt": "Hunters rack holding throwing spears and blowpipes, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 57,
      "image_url": "/assets/props/lote_057/hunters_rack_holding_throwing_spears_and_blowpipes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote057_shaman_ceremonial_circle_of_animal_skulls_and_white_ash": {
      "id": "prop_lote057_shaman_ceremonial_circle_of_animal_skulls_and_white_ash",
      "name": "Shaman ceremonial circle of animal skulls and white ash",
      "theme": "Selva & Tribo Indigena 1",
      "full_prompt": "Shaman ceremonial circle of animal skulls and white ash, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 57,
      "image_url": "/assets/props/lote_057/shaman_ceremonial_circle_of_animal_skulls_and_white_ash.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote057_curing_rack_for_tobacco_leaves_and_sacred_sage_bundles": {
      "id": "prop_lote057_curing_rack_for_tobacco_leaves_and_sacred_sage_bundles",
      "name": "Curing rack for tobacco leaves and sacred sage bundles",
      "theme": "Selva & Tribo Indigena 1",
      "full_prompt": "Curing rack for tobacco leaves and sacred sage bundles, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 57,
      "image_url": "/assets/props/lote_057/curing_rack_for_tobacco_leaves_and_sacred_sage_bundles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote058_woven_reed_basket_filled_with_manioc_flour_and_wild_berries": {
      "id": "prop_lote058_woven_reed_basket_filled_with_manioc_flour_and_wild_berries",
      "name": "Woven reed basket filled with manioc flour and wild berries",
      "theme": "Selva & Tribo Indigena 2",
      "full_prompt": "Woven reed basket filled with manioc flour and wild berries, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 58,
      "image_url": "/assets/props/lote_058/woven_reed_basket_filled_with_manioc_flour_and_wild_berries.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote058_ceremonial_wooden_mask_painted_with_red_ochre_and_white_clay": {
      "id": "prop_lote058_ceremonial_wooden_mask_painted_with_red_ochre_and_white_clay",
      "name": "Ceremonial wooden mask painted with red ochre and white clay",
      "theme": "Selva & Tribo Indigena 2",
      "full_prompt": "Ceremonial wooden mask painted with red ochre and white clay, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 58,
      "image_url": "/assets/props/lote_058/ceremonial_wooden_mask_painted_with_red_ochre_and_white_clay.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote058_bamboo_water_pipeline_aqueduct_carrying_mountain_spring_water": {
      "id": "prop_lote058_bamboo_water_pipeline_aqueduct_carrying_mountain_spring_water",
      "name": "Bamboo water pipeline aqueduct carrying mountain spring water",
      "theme": "Selva & Tribo Indigena 2",
      "full_prompt": "Bamboo water pipeline aqueduct carrying mountain spring water, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 58,
      "image_url": "/assets/props/lote_058/bamboo_water_pipeline_aqueduct_carrying_mountain_spring_water.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote058_clay_pottery_fermentation_jar_brewing_manioc_chicha_beer": {
      "id": "prop_lote058_clay_pottery_fermentation_jar_brewing_manioc_chicha_beer",
      "name": "Clay pottery fermentation jar brewing manioc chicha beer",
      "theme": "Selva & Tribo Indigena 2",
      "full_prompt": "Clay pottery fermentation jar brewing manioc chicha beer, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 58,
      "image_url": "/assets/props/lote_058/clay_pottery_fermentation_jar_brewing_manioc_chicha_beer.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote058_fish_smoking_wooden_cone_tent_over_smudge_fire": {
      "id": "prop_lote058_fish_smoking_wooden_cone_tent_over_smudge_fire",
      "name": "Fish smoking wooden cone tent over smudge fire",
      "theme": "Selva & Tribo Indigena 2",
      "full_prompt": "Fish smoking wooden cone tent over smudge fire, flat architectural plan view of upper surface spread on floor",
      "lote": 58,
      "image_url": "/assets/props/lote_058/fish_smoking_wooden_cone_tent_over_smudge_fire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote058_wooden_pestle_and_mortar_hollow_log_grinding_corn_maize": {
      "id": "prop_lote058_wooden_pestle_and_mortar_hollow_log_grinding_corn_maize",
      "name": "Wooden pestle and mortar hollow log grinding corn maize",
      "theme": "Selva & Tribo Indigena 2",
      "full_prompt": "Wooden pestle and mortar hollow log grinding corn maize, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 58,
      "image_url": "/assets/props/lote_058/wooden_pestle_and_mortar_hollow_log_grinding_corn_maize.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote058_tribal_chief_wooden_stool_carved_in_shape_of_crouching_jaguar": {
      "id": "prop_lote058_tribal_chief_wooden_stool_carved_in_shape_of_crouching_jaguar",
      "name": "Tribal chief wooden stool carved in shape of crouching jaguar",
      "theme": "Selva & Tribo Indigena 2",
      "full_prompt": "Tribal chief wooden stool carved in shape of crouching jaguar, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 58,
      "image_url": "/assets/props/lote_058/tribal_chief_wooden_stool_carved_in_shape_of_crouching_jaguar.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote058_spit_roast_with_river_fish_cooking_over_bamboo_skewers": {
      "id": "prop_lote058_spit_roast_with_river_fish_cooking_over_bamboo_skewers",
      "name": "Spit roast with river fish cooking over bamboo skewers",
      "theme": "Selva & Tribo Indigena 2",
      "full_prompt": "Spit roast with river fish cooking over bamboo skewers, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 58,
      "image_url": "/assets/props/lote_058/spit_roast_with_river_fish_cooking_over_bamboo_skewers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote058_hammock_woven_from_palm_fibers_tied_between_two_bamboo_posts": {
      "id": "prop_lote058_hammock_woven_from_palm_fibers_tied_between_two_bamboo_posts",
      "name": "Hammock woven from palm fibers tied between two bamboo posts",
      "theme": "Selva & Tribo Indigena 2",
      "full_prompt": "Hammock woven from palm fibers tied between two bamboo posts, flat architectural plan view of upper surface spread on floor",
      "lote": 58,
      "image_url": "/assets/props/lote_058/hammock_woven_from_palm_fibers_tied_between_two_bamboo_posts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote059_wooden_split_rail_zig_zag_fence_section_across_grass": {
      "id": "prop_lote059_wooden_split_rail_zig_zag_fence_section_across_grass",
      "name": "Wooden split-rail zig-zag fence section across grass",
      "theme": "Planicie, Savana & Fazenda 1",
      "full_prompt": "Wooden split-rail zig-zag fence section across grass, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 59,
      "image_url": "/assets/props/lote_059/wooden_split_rail_zig_zag_fence_section_across_grass.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote059_wooden_farm_gate_five_bar_post_with_iron_latch": {
      "id": "prop_lote059_wooden_farm_gate_five_bar_post_with_iron_latch",
      "name": "Wooden farm gate five-bar post with iron latch",
      "theme": "Planicie, Savana & Fazenda 1",
      "full_prompt": "Wooden farm gate five-bar post with iron latch, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 59,
      "image_url": "/assets/props/lote_059/wooden_farm_gate_five_bar_post_with_iron_latch.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote059_haystack_large_rounded_conical_mound_of_golden_dried_hay": {
      "id": "prop_lote059_haystack_large_rounded_conical_mound_of_golden_dried_hay",
      "name": "Haystack large rounded conical mound of golden dried hay",
      "theme": "Planicie, Savana & Fazenda 1",
      "full_prompt": "Haystack large rounded conical mound of golden dried hay, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 59,
      "image_url": "/assets/props/lote_059/haystack_large_rounded_conical_mound_of_golden_dried_hay.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote059_water_well_with_wooden_roof": {
      "id": "prop_lote059_water_well_with_wooden_roof",
      "name": "Water well with wooden roof",
      "theme": "Planicie, Savana & Fazenda 1",
      "full_prompt": "Water well with wooden roof, hand crank and bucket, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 59,
      "image_url": "/assets/props/lote_059/water_well_with_wooden_roof.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote059_windmill_wooden_blades_mechanism_fallen_on_grassland": {
      "id": "prop_lote059_windmill_wooden_blades_mechanism_fallen_on_grassland",
      "name": "Windmill wooden blades mechanism fallen on grassland",
      "theme": "Planicie, Savana & Fazenda 1",
      "full_prompt": "Windmill wooden blades mechanism fallen on grassland, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 59,
      "image_url": "/assets/props/lote_059/windmill_wooden_blades_mechanism_fallen_on_grassland.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote059_farm_grain_granary_wooden_storehouse_raised_on_stilt_stones": {
      "id": "prop_lote059_farm_grain_granary_wooden_storehouse_raised_on_stilt_stones",
      "name": "Farm grain granary wooden storehouse raised on stilt stones",
      "theme": "Planicie, Savana & Fazenda 1",
      "full_prompt": "Farm grain granary wooden storehouse raised on stilt stones, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 59,
      "image_url": "/assets/props/lote_059/farm_grain_granary_wooden_storehouse_raised_on_stilt_stones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote059_horse_plow_iron_moldboard_plow_with_wooden_handles": {
      "id": "prop_lote059_horse_plow_iron_moldboard_plow_with_wooden_handles",
      "name": "Horse plow iron moldboard plow with wooden handles",
      "theme": "Planicie, Savana & Fazenda 1",
      "full_prompt": "Horse plow iron moldboard plow with wooden handles, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 59,
      "image_url": "/assets/props/lote_059/horse_plow_iron_moldboard_plow_with_wooden_handles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote059_chicken_coop_wooden_coop_with_nesting_boxes_and_roosts": {
      "id": "prop_lote059_chicken_coop_wooden_coop_with_nesting_boxes_and_roosts",
      "name": "Chicken coop wooden coop with nesting boxes and roosts",
      "theme": "Planicie, Savana & Fazenda 1",
      "full_prompt": "Chicken coop wooden coop with nesting boxes and roosts, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 59,
      "image_url": "/assets/props/lote_059/chicken_coop_wooden_coop_with_nesting_boxes_and_roosts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote059_vegetable_garden_patch_with_pumpkin_vines_and_bean_poles": {
      "id": "prop_lote059_vegetable_garden_patch_with_pumpkin_vines_and_bean_poles",
      "name": "Vegetable garden patch with pumpkin vines and bean poles",
      "theme": "Planicie, Savana & Fazenda 1",
      "full_prompt": "Vegetable garden patch with pumpkin vines and bean poles, circular top rim and top center flame circle seen strictly from above",
      "lote": 59,
      "image_url": "/assets/props/lote_059/vegetable_garden_patch_with_pumpkin_vines_and_bean_poles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote060_scarecrow_stuffed_with_straw_wearing_tattered_coat_and_hat": {
      "id": "prop_lote060_scarecrow_stuffed_with_straw_wearing_tattered_coat_and_hat",
      "name": "Scarecrow stuffed with straw wearing tattered coat and hat",
      "theme": "Planicie, Savana & Fazenda 2",
      "full_prompt": "Scarecrow stuffed with straw wearing tattered coat and hat, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 60,
      "image_url": "/assets/props/lote_060/scarecrow_stuffed_with_straw_wearing_tattered_coat_and_hat.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote060_beehive_wooden_langstroth_hive_boxes_stack_on_meadow": {
      "id": "prop_lote060_beehive_wooden_langstroth_hive_boxes_stack_on_meadow",
      "name": "Beehive wooden Langstroth hive boxes stack on meadow",
      "theme": "Planicie, Savana & Fazenda 2",
      "full_prompt": "Beehive wooden Langstroth hive boxes stack on meadow, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 60,
      "image_url": "/assets/props/lote_060/beehive_wooden_langstroth_hive_boxes_stack_on_meadow.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote060_cow_shed_open_sided_wooden_cattle_shelter_with_trough": {
      "id": "prop_lote060_cow_shed_open_sided_wooden_cattle_shelter_with_trough",
      "name": "Cow shed open-sided wooden cattle shelter with trough",
      "theme": "Planicie, Savana & Fazenda 2",
      "full_prompt": "Cow shed open-sided wooden cattle shelter with trough, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 60,
      "image_url": "/assets/props/lote_060/cow_shed_open_sided_wooden_cattle_shelter_with_trough.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote060_pig_pen_muddy_enclosure_with_wooden_feed_trough": {
      "id": "prop_lote060_pig_pen_muddy_enclosure_with_wooden_feed_trough",
      "name": "Pig pen muddy enclosure with wooden feed trough",
      "theme": "Planicie, Savana & Fazenda 2",
      "full_prompt": "Pig pen muddy enclosure with wooden feed trough, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 60,
      "image_url": "/assets/props/lote_060/pig_pen_muddy_enclosure_with_wooden_feed_trough.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote060_compost_heap_decomposing_leaves": {
      "id": "prop_lote060_compost_heap_decomposing_leaves",
      "name": "Compost heap decomposing leaves",
      "theme": "Planicie, Savana & Fazenda 2",
      "full_prompt": "Compost heap decomposing leaves, straw and manure, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 60,
      "image_url": "/assets/props/lote_060/compost_heap_decomposing_leaves.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote060_sheep_shearing_wooden_bench_with_iron_hand_shears": {
      "id": "prop_lote060_sheep_shearing_wooden_bench_with_iron_hand_shears",
      "name": "Sheep shearing wooden bench with iron hand shears",
      "theme": "Planicie, Savana & Fazenda 2",
      "full_prompt": "Sheep shearing wooden bench with iron hand shears, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 60,
      "image_url": "/assets/props/lote_060/sheep_shearing_wooden_bench_with_iron_hand_shears.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote060_apple_orchard_wooden_harvest_ladder_and_bushel_baskets": {
      "id": "prop_lote060_apple_orchard_wooden_harvest_ladder_and_bushel_baskets",
      "name": "Apple orchard wooden harvest ladder and bushel baskets",
      "theme": "Planicie, Savana & Fazenda 2",
      "full_prompt": "Apple orchard wooden harvest ladder and bushel baskets, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 60,
      "image_url": "/assets/props/lote_060/apple_orchard_wooden_harvest_ladder_and_bushel_baskets.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote060_watering_hole_muddy_clay_watering_pond_for_cattle": {
      "id": "prop_lote060_watering_hole_muddy_clay_watering_pond_for_cattle",
      "name": "Watering hole muddy clay watering pond for cattle",
      "theme": "Planicie, Savana & Fazenda 2",
      "full_prompt": "Watering hole muddy clay watering pond for cattle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 60,
      "image_url": "/assets/props/lote_060/watering_hole_muddy_clay_watering_pond_for_cattle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote060_fallen_weathered_windmill_sail_blade_lying_in_grass": {
      "id": "prop_lote060_fallen_weathered_windmill_sail_blade_lying_in_grass",
      "name": "Fallen weathered windmill sail blade lying in grass",
      "theme": "Planicie, Savana & Fazenda 2",
      "full_prompt": "Fallen weathered windmill sail blade lying in grass, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 60,
      "image_url": "/assets/props/lote_060/fallen_weathered_windmill_sail_blade_lying_in_grass.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote061_shattered_wooden_ships_hull_ribs_sticking_up_from_sand": {
      "id": "prop_lote061_shattered_wooden_ships_hull_ribs_sticking_up_from_sand",
      "name": "Shattered wooden ships hull ribs sticking up from sand",
      "theme": "Costa & Naufragios 1",
      "full_prompt": "Shattered wooden ships hull ribs sticking up from sand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 61,
      "image_url": "/assets/props/lote_061/shattered_wooden_ships_hull_ribs_sticking_up_from_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote061_wooden_ships_figurehead_carved_mermaid_half_buried_in_beach": {
      "id": "prop_lote061_wooden_ships_figurehead_carved_mermaid_half_buried_in_beach",
      "name": "Wooden ships figurehead carved mermaid half-buried in beach",
      "theme": "Costa & Naufragios 1",
      "full_prompt": "Wooden ships figurehead carved mermaid half-buried in beach, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 61,
      "image_url": "/assets/props/lote_061/wooden_ships_figurehead_carved_mermaid_half_buried_in_beach.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote061_iron_ship_cannon_half_encrusted_with_barnacles_and_seaweed": {
      "id": "prop_lote061_iron_ship_cannon_half_encrusted_with_barnacles_and_seaweed",
      "name": "Iron ship cannon half-encrusted with barnacles and seaweed",
      "theme": "Costa & Naufragios 1",
      "full_prompt": "Iron ship cannon half-encrusted with barnacles and seaweed, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 61,
      "image_url": "/assets/props/lote_061/iron_ship_cannon_half_encrusted_with_barnacles_and_seaweed.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote061_castaway_wooden_driftwood_shelter_tent_draped_with_sailcloth": {
      "id": "prop_lote061_castaway_wooden_driftwood_shelter_tent_draped_with_sailcloth",
      "name": "Castaway wooden driftwood shelter tent draped with sailcloth",
      "theme": "Costa & Naufragios 1",
      "full_prompt": "Castaway wooden driftwood shelter tent draped with sailcloth, flat architectural plan view of upper surface spread on floor",
      "lote": 61,
      "image_url": "/assets/props/lote_061/castaway_wooden_driftwood_shelter_tent_draped_with_sailcloth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote061_message_in_a_glass_bottle_washed_ashore_on_wet_sand": {
      "id": "prop_lote061_message_in_a_glass_bottle_washed_ashore_on_wet_sand",
      "name": "Message in a glass bottle washed ashore on wet sand",
      "theme": "Costa & Naufragios 1",
      "full_prompt": "Message in a glass bottle washed ashore on wet sand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 61,
      "image_url": "/assets/props/lote_061/message_in_a_glass_bottle_washed_ashore_on_wet_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote061_overturned_wooden_shipping_crate_half_buried_in_beach_sand": {
      "id": "prop_lote061_overturned_wooden_shipping_crate_half_buried_in_beach_sand",
      "name": "Overturned wooden shipping crate half-buried in beach sand",
      "theme": "Costa & Naufragios 1",
      "full_prompt": "Overturned wooden shipping crate half-buried in beach sand, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 61,
      "image_url": "/assets/props/lote_061/overturned_wooden_shipping_crate_half_buried_in_beach_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote061_signal_bonfire_wood_pyre_built_on_high_rocky_beach_cliff": {
      "id": "prop_lote061_signal_bonfire_wood_pyre_built_on_high_rocky_beach_cliff",
      "name": "Signal bonfire wood pyre built on high rocky beach cliff",
      "theme": "Costa & Naufragios 1",
      "full_prompt": "Signal bonfire wood pyre built on high rocky beach cliff, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 61,
      "image_url": "/assets/props/lote_061/signal_bonfire_wood_pyre_built_on_high_rocky_beach_cliff.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote061_tide_pool_natural_rock_hollow_filled_with_sea_anemones_and_crabs": {
      "id": "prop_lote061_tide_pool_natural_rock_hollow_filled_with_sea_anemones_and_crabs",
      "name": "Tide pool natural rock hollow filled with sea anemones and crabs",
      "theme": "Costa & Naufragios 1",
      "full_prompt": "Tide pool natural rock hollow filled with sea anemones and crabs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 61,
      "image_url": "/assets/props/lote_061/tide_pool_natural_rock_hollow_filled_with_sea_anemones_and_crabs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote061_colony_of_sea_turtles_freshly_dug_sand_nest_with_eggs": {
      "id": "prop_lote061_colony_of_sea_turtles_freshly_dug_sand_nest_with_eggs",
      "name": "Colony of sea turtles freshly dug sand nest with eggs",
      "theme": "Costa & Naufragios 1",
      "full_prompt": "Colony of sea turtles freshly dug sand nest with eggs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 61,
      "image_url": "/assets/props/lote_061/colony_of_sea_turtles_freshly_dug_sand_nest_with_eggs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote062_wooden_ships_mast_broken_and_tangled_with_sail_ropes": {
      "id": "prop_lote062_wooden_ships_mast_broken_and_tangled_with_sail_ropes",
      "name": "Wooden ships mast broken and tangled with sail ropes",
      "theme": "Costa & Naufragios 2",
      "full_prompt": "Wooden ships mast broken and tangled with sail ropes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 62,
      "image_url": "/assets/props/lote_062/wooden_ships_mast_broken_and_tangled_with_sail_ropes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote062_coral_reef_formation_brain_coral_and_sea_fan_in_shallow_water": {
      "id": "prop_lote062_coral_reef_formation_brain_coral_and_sea_fan_in_shallow_water",
      "name": "Coral reef formation brain coral and sea fan in shallow water",
      "theme": "Costa & Naufragios 2",
      "full_prompt": "Coral reef formation brain coral and sea fan in shallow water, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 62,
      "image_url": "/assets/props/lote_062/coral_reef_formation_brain_coral_and_sea_fan_in_shallow_water.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote062_giant_clam_shell_open_revealing_glowing_black_pearl": {
      "id": "prop_lote062_giant_clam_shell_open_revealing_glowing_black_pearl",
      "name": "Giant clam shell open revealing glowing black pearl",
      "theme": "Costa & Naufragios 2",
      "full_prompt": "Giant clam shell open revealing glowing black pearl, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 62,
      "image_url": "/assets/props/lote_062/giant_clam_shell_open_revealing_glowing_black_pearl.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote062_whale_ribs_enormous_bone_archway_washed_up_on_shingle": {
      "id": "prop_lote062_whale_ribs_enormous_bone_archway_washed_up_on_shingle",
      "name": "Whale ribs enormous bone archway washed up on shingle",
      "theme": "Costa & Naufragios 2",
      "full_prompt": "Whale ribs enormous bone archway washed up on shingle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 62,
      "image_url": "/assets/props/lote_062/whale_ribs_enormous_bone_archway_washed_up_on_shingle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote062_rusty_ships_anchor_wrapped_in_kelp_and_sea_moss": {
      "id": "prop_lote062_rusty_ships_anchor_wrapped_in_kelp_and_sea_moss",
      "name": "Rusty ships anchor wrapped in kelp and sea moss",
      "theme": "Costa & Naufragios 2",
      "full_prompt": "Rusty ships anchor wrapped in kelp and sea moss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 62,
      "image_url": "/assets/props/lote_062/rusty_ships_anchor_wrapped_in_kelp_and_sea_moss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote062_rotted_ship_cargo_barrel_half_broken_and_encrusted_with_limpets": {
      "id": "prop_lote062_rotted_ship_cargo_barrel_half_broken_and_encrusted_with_limpets",
      "name": "Rotted ship cargo barrel half-broken and encrusted with limpets",
      "theme": "Costa & Naufragios 2",
      "full_prompt": "Rotted ship cargo barrel half-broken and encrusted with limpets, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 62,
      "image_url": "/assets/props/lote_062/rotted_ship_cargo_barrel_half_broken_and_encrusted_with_limpets.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote062_smugglers_beach_cave_entrance_hidden_behind_boulder": {
      "id": "prop_lote062_smugglers_beach_cave_entrance_hidden_behind_boulder",
      "name": "Smugglers beach cave entrance hidden behind boulder",
      "theme": "Costa & Naufragios 2",
      "full_prompt": "Smugglers beach cave entrance hidden behind boulder, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 62,
      "image_url": "/assets/props/lote_062/smugglers_beach_cave_entrance_hidden_behind_boulder.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote062_fishermans_wooden_lobster_trap_washed_up_on_beach": {
      "id": "prop_lote062_fishermans_wooden_lobster_trap_washed_up_on_beach",
      "name": "Fishermans wooden lobster trap washed up on beach",
      "theme": "Costa & Naufragios 2",
      "full_prompt": "Fishermans wooden lobster trap washed up on beach, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 62,
      "image_url": "/assets/props/lote_062/fishermans_wooden_lobster_trap_washed_up_on_beach.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote062_pebble_beach_shoreline_with_breaking_foam_wave_line": {
      "id": "prop_lote062_pebble_beach_shoreline_with_breaking_foam_wave_line",
      "name": "Pebble beach shoreline with breaking foam wave line",
      "theme": "Costa & Naufragios 2",
      "full_prompt": "Pebble beach shoreline with breaking foam wave line, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 62,
      "image_url": "/assets/props/lote_062/pebble_beach_shoreline_with_breaking_foam_wave_line.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote063_floating_island_chunk_of_silver_astral_rock_drifting": {
      "id": "prop_lote063_floating_island_chunk_of_silver_astral_rock_drifting",
      "name": "Floating island chunk of silver astral rock drifting",
      "theme": "Plano Astral & Eter 1",
      "full_prompt": "Floating island chunk of silver astral rock drifting, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 63,
      "image_url": "/assets/props/lote_063/floating_island_chunk_of_silver_astral_rock_drifting.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote063_silver_psychic_cord_tether_connecting_to_an_unseen_soul": {
      "id": "prop_lote063_silver_psychic_cord_tether_connecting_to_an_unseen_soul",
      "name": "Silver psychic cord tether connecting to an unseen soul",
      "theme": "Plano Astral & Eter 1",
      "full_prompt": "Silver psychic cord tether connecting to an unseen soul, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 63,
      "image_url": "/assets/props/lote_063/silver_psychic_cord_tether_connecting_to_an_unseen_soul.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote063_githyanki_silver_greatsword_stuck_into_astral_stone_plinth": {
      "id": "prop_lote063_githyanki_silver_greatsword_stuck_into_astral_stone_plinth",
      "name": "Githyanki silver greatsword stuck into astral stone plinth",
      "theme": "Plano Astral & Eter 1",
      "full_prompt": "Githyanki silver greatsword stuck into astral stone plinth, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 63,
      "image_url": "/assets/props/lote_063/githyanki_silver_greatsword_stuck_into_astral_stone_plinth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote063_pool_of_iridescent_liquid_astral_portal_glowing_rainbow": {
      "id": "prop_lote063_pool_of_iridescent_liquid_astral_portal_glowing_rainbow",
      "name": "Pool of iridescent liquid astral portal glowing rainbow",
      "theme": "Plano Astral & Eter 1",
      "full_prompt": "Pool of iridescent liquid astral portal glowing rainbow, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 63,
      "image_url": "/assets/props/lote_063/pool_of_iridescent_liquid_astral_portal_glowing_rainbow.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote063_petrified_husk_of_a_dead_god_face_carved_from_astral_stone": {
      "id": "prop_lote063_petrified_husk_of_a_dead_god_face_carved_from_astral_stone",
      "name": "Petrified husk of a dead god face carved from astral stone",
      "theme": "Plano Astral & Eter 1",
      "full_prompt": "Petrified husk of a dead god face carved from astral stone, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 63,
      "image_url": "/assets/props/lote_063/petrified_husk_of_a_dead_god_face_carved_from_astral_stone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote063_astral_color_pool_portal_gateway_shimmering_violet": {
      "id": "prop_lote063_astral_color_pool_portal_gateway_shimmering_violet",
      "name": "Astral color pool portal gateway shimmering violet",
      "theme": "Plano Astral & Eter 1",
      "full_prompt": "Astral color pool portal gateway shimmering violet, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 63,
      "image_url": "/assets/props/lote_063/astral_color_pool_portal_gateway_shimmering_violet.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote063_floating_psychic_crystal_prism_absorbing_passing_thoughts": {
      "id": "prop_lote063_floating_psychic_crystal_prism_absorbing_passing_thoughts",
      "name": "Floating psychic crystal prism absorbing passing thoughts",
      "theme": "Plano Astral & Eter 1",
      "full_prompt": "Floating psychic crystal prism absorbing passing thoughts, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 63,
      "image_url": "/assets/props/lote_063/floating_psychic_crystal_prism_absorbing_passing_thoughts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote063_githyanki_astral_skiff_vessel_small_deck_section_with_helm": {
      "id": "prop_lote063_githyanki_astral_skiff_vessel_small_deck_section_with_helm",
      "name": "Githyanki astral skiff vessel small deck section with helm",
      "theme": "Plano Astral & Eter 1",
      "full_prompt": "Githyanki astral skiff vessel small deck section with helm, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 63,
      "image_url": "/assets/props/lote_063/githyanki_astral_skiff_vessel_small_deck_section_with_helm.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote063_astral_clockwork_planar_astrolabe_charting_outer_dimensions": {
      "id": "prop_lote063_astral_clockwork_planar_astrolabe_charting_outer_dimensions",
      "name": "Astral clockwork planar astrolabe charting outer dimensions",
      "theme": "Plano Astral & Eter 1",
      "full_prompt": "Astral clockwork planar astrolabe charting outer dimensions, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 63,
      "image_url": "/assets/props/lote_063/astral_clockwork_planar_astrolabe_charting_outer_dimensions.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote064_ethereal_curtain_undulating_mist_veil_shimmering_pale_blue": {
      "id": "prop_lote064_ethereal_curtain_undulating_mist_veil_shimmering_pale_blue",
      "name": "Ethereal curtain undulating mist veil shimmering pale blue",
      "theme": "Plano Astral & Eter 2",
      "full_prompt": "Ethereal curtain undulating mist veil shimmering pale blue, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 64,
      "image_url": "/assets/props/lote_064/ethereal_curtain_undulating_mist_veil_shimmering_pale_blue.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote064_ghostly_soul_cage_glowing_with_trapped_green_spirits": {
      "id": "prop_lote064_ghostly_soul_cage_glowing_with_trapped_green_spirits",
      "name": "Ghostly soul cage glowing with trapped green spirits",
      "theme": "Plano Astral & Eter 2",
      "full_prompt": "Ghostly soul cage glowing with trapped green spirits, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 64,
      "image_url": "/assets/props/lote_064/ghostly_soul_cage_glowing_with_trapped_green_spirits.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote064_astral_dreadnought_single_shed_tooth_sharp_as_obsidian_razor": {
      "id": "prop_lote064_astral_dreadnought_single_shed_tooth_sharp_as_obsidian_razor",
      "name": "Astral dreadnought single shed tooth sharp as obsidian razor",
      "theme": "Plano Astral & Eter 2",
      "full_prompt": "Astral dreadnought single shed tooth sharp as obsidian razor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 64,
      "image_url": "/assets/props/lote_064/astral_dreadnought_single_shed_tooth_sharp_as_obsidian_razor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote064_floating_marble_classical_column_drifting_in_starry_void": {
      "id": "prop_lote064_floating_marble_classical_column_drifting_in_starry_void",
      "name": "Floating marble classical column drifting in starry void",
      "theme": "Plano Astral & Eter 2",
      "full_prompt": "Floating marble classical column drifting in starry void, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 64,
      "image_url": "/assets/props/lote_064/floating_marble_classical_column_drifting_in_starry_void.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote064_floating_tome_library_shelf_suspended_in_weightless_space": {
      "id": "prop_lote064_floating_tome_library_shelf_suspended_in_weightless_space",
      "name": "Floating tome library shelf suspended in weightless space",
      "theme": "Plano Astral & Eter 2",
      "full_prompt": "Floating tome library shelf suspended in weightless space, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 64,
      "image_url": "/assets/props/lote_064/floating_tome_library_shelf_suspended_in_weightless_space.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote064_psychic_wind_vortex_swirling_with_colorful_soul_memories": {
      "id": "prop_lote064_psychic_wind_vortex_swirling_with_colorful_soul_memories",
      "name": "Psychic wind vortex swirling with colorful soul memories",
      "theme": "Plano Astral & Eter 2",
      "full_prompt": "Psychic wind vortex swirling with colorful soul memories, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 64,
      "image_url": "/assets/props/lote_064/psychic_wind_vortex_swirling_with_colorful_soul_memories.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote064_githzerai_meditation_ring_carved_yellow_slate_stone": {
      "id": "prop_lote064_githzerai_meditation_ring_carved_yellow_slate_stone",
      "name": "Githzerai meditation ring carved yellow slate stone",
      "theme": "Plano Astral & Eter 2",
      "full_prompt": "Githzerai meditation ring carved yellow slate stone, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 64,
      "image_url": "/assets/props/lote_064/githzerai_meditation_ring_carved_yellow_slate_stone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote064_ethereal_border_beacon_floating_iron_lantern_with_blue_flame": {
      "id": "prop_lote064_ethereal_border_beacon_floating_iron_lantern_with_blue_flame",
      "name": "Ethereal border beacon floating iron lantern with blue flame",
      "theme": "Plano Astral & Eter 2",
      "full_prompt": "Ethereal border beacon floating iron lantern with blue flame, circular top rim and top center flame circle seen strictly from above",
      "lote": 64,
      "image_url": "/assets/props/lote_064/ethereal_border_beacon_floating_iron_lantern_with_blue_flame.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote064_soul_coin_forged_from_infernal_iron_inscribed_with_torment": {
      "id": "prop_lote064_soul_coin_forged_from_infernal_iron_inscribed_with_torment",
      "name": "Soul coin forged from infernal iron inscribed with torment",
      "theme": "Plano Astral & Eter 2",
      "full_prompt": "Soul coin forged from infernal iron inscribed with torment, flat architectural plan view of upper surface spread on floor",
      "lote": 64,
      "image_url": "/assets/props/lote_064/soul_coin_forged_from_infernal_iron_inscribed_with_torment.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote065_river_styx_black_blood_waterfall_cascade_pooling_into_basin": {
      "id": "prop_lote065_river_styx_black_blood_waterfall_cascade_pooling_into_basin",
      "name": "River Styx black blood waterfall cascade pooling into basin",
      "theme": "Os Nove Infernos & Baator 1",
      "full_prompt": "River Styx black blood waterfall cascade pooling into basin, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 65,
      "image_url": "/assets/props/lote_065/river_styx_black_blood_waterfall_cascade_pooling_into_basin.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote065_infernal_soul_engine_furnace_burning_with_screaming_soul_fire": {
      "id": "prop_lote065_infernal_soul_engine_furnace_burning_with_screaming_soul_fire",
      "name": "Infernal soul engine furnace burning with screaming soul fire",
      "theme": "Os Nove Infernos & Baator 1",
      "full_prompt": "Infernal soul engine furnace burning with screaming soul fire, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 65,
      "image_url": "/assets/props/lote_065/infernal_soul_engine_furnace_burning_with_screaming_soul_fire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote065_devil_contract_obsidian_tablet_inscribed_in_glowing_red_runes": {
      "id": "prop_lote065_devil_contract_obsidian_tablet_inscribed_in_glowing_red_runes",
      "name": "Devil contract obsidian tablet inscribed in glowing red runes",
      "theme": "Os Nove Infernos & Baator 1",
      "full_prompt": "Devil contract obsidian tablet inscribed in glowing red runes, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 65,
      "image_url": "/assets/props/lote_065/devil_contract_obsidian_tablet_inscribed_in_glowing_red_runes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote065_chain_of_infernal_spiked_iron_forged_in_the_fires_of_phlegethos": {
      "id": "prop_lote065_chain_of_infernal_spiked_iron_forged_in_the_fires_of_phlegethos",
      "name": "Chain of infernal spiked iron forged in the fires of Phlegethos",
      "theme": "Os Nove Infernos & Baator 1",
      "full_prompt": "Chain of infernal spiked iron forged in the fires of Phlegethos, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 65,
      "image_url": "/assets/props/lote_065/chain_of_infernal_spiked_iron_forged_in_the_fires_of_phlegethos.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote065_throne_of_barbed_iron_and_skulls_for_a_pit_fiend_commander": {
      "id": "prop_lote065_throne_of_barbed_iron_and_skulls_for_a_pit_fiend_commander",
      "name": "Throne of barbed iron and skulls for a pit fiend commander",
      "theme": "Os Nove Infernos & Baator 1",
      "full_prompt": "Throne of barbed iron and skulls for a pit fiend commander, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 65,
      "image_url": "/assets/props/lote_065/throne_of_barbed_iron_and_skulls_for_a_pit_fiend_commander.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote065_war_machine_infernal_tank_spiked_iron_wheel_and_scythe_blade": {
      "id": "prop_lote065_war_machine_infernal_tank_spiked_iron_wheel_and_scythe_blade",
      "name": "War machine infernal tank spiked iron wheel and scythe blade",
      "theme": "Os Nove Infernos & Baator 1",
      "full_prompt": "War machine infernal tank spiked iron wheel and scythe blade, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 65,
      "image_url": "/assets/props/lote_065/war_machine_infernal_tank_spiked_iron_wheel_and_scythe_blade.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote065_pillar_of_writhing_tortured_souls_frozen_in_black_ice_of_cania": {
      "id": "prop_lote065_pillar_of_writhing_tortured_souls_frozen_in_black_ice_of_cania",
      "name": "Pillar of writhing tortured souls frozen in black ice of Cania",
      "theme": "Os Nove Infernos & Baator 1",
      "full_prompt": "Pillar of writhing tortured souls frozen in black ice of Cania, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 65,
      "image_url": "/assets/props/lote_065/pillar_of_writhing_tortured_souls_frozen_in_black_ice_of_cania.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote065_pool_of_molten_bronze_lava_with_bubbling_soul_residue": {
      "id": "prop_lote065_pool_of_molten_bronze_lava_with_bubbling_soul_residue",
      "name": "Pool of molten bronze lava with bubbling soul residue",
      "theme": "Os Nove Infernos & Baator 1",
      "full_prompt": "Pool of molten bronze lava with bubbling soul residue, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 65,
      "image_url": "/assets/props/lote_065/pool_of_molten_bronze_lava_with_bubbling_soul_residue.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote065_devil_army_command_war_table_displaying_blood_war_map": {
      "id": "prop_lote065_devil_army_command_war_table_displaying_blood_war_map",
      "name": "Devil army command war table displaying blood war map",
      "theme": "Os Nove Infernos & Baator 1",
      "full_prompt": "Devil army command war table displaying blood war map, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 65,
      "image_url": "/assets/props/lote_065/devil_army_command_war_table_displaying_blood_war_map.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote066_infernal_blood_war_siege_catapult_loaded_with_corpse_bombs": {
      "id": "prop_lote066_infernal_blood_war_siege_catapult_loaded_with_corpse_bombs",
      "name": "Infernal blood war siege catapult loaded with corpse bombs",
      "theme": "Os Nove Infernos & Baator 2",
      "full_prompt": "Infernal blood war siege catapult loaded with corpse bombs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 66,
      "image_url": "/assets/props/lote_066/infernal_blood_war_siege_catapult_loaded_with_corpse_bombs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote066_brazier_burning_with_eternal_brimstone_black_flame": {
      "id": "prop_lote066_brazier_burning_with_eternal_brimstone_black_flame",
      "name": "Brazier burning with eternal brimstone black flame",
      "theme": "Os Nove Infernos & Baator 2",
      "full_prompt": "Brazier burning with eternal brimstone black flame, circular top rim and top center flame circle seen strictly from above",
      "lote": 66,
      "image_url": "/assets/props/lote_066/brazier_burning_with_eternal_brimstone_black_flame.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote066_spiked_iron_cage_containing_weeping_damned_soul": {
      "id": "prop_lote066_spiked_iron_cage_containing_weeping_damned_soul",
      "name": "Spiked iron cage containing weeping damned soul",
      "theme": "Os Nove Infernos & Baator 2",
      "full_prompt": "Spiked iron cage containing weeping damned soul, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 66,
      "image_url": "/assets/props/lote_066/spiked_iron_cage_containing_weeping_damned_soul.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote066_unholy_infernal_iron_anvil_quenching_in_virgin_blood": {
      "id": "prop_lote066_unholy_infernal_iron_anvil_quenching_in_virgin_blood",
      "name": "Unholy infernal iron anvil quenching in virgin blood",
      "theme": "Os Nove Infernos & Baator 2",
      "full_prompt": "Unholy infernal iron anvil quenching in virgin blood, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 66,
      "image_url": "/assets/props/lote_066/unholy_infernal_iron_anvil_quenching_in_virgin_blood.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote066_infernal_soul_coin_minting_press_stamping_coins_with_agony": {
      "id": "prop_lote066_infernal_soul_coin_minting_press_stamping_coins_with_agony",
      "name": "Infernal soul coin minting press stamping coins with agony",
      "theme": "Os Nove Infernos & Baator 2",
      "full_prompt": "Infernal soul coin minting press stamping coins with agony, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 66,
      "image_url": "/assets/props/lote_066/infernal_soul_coin_minting_press_stamping_coins_with_agony.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote066_fountain_of_boiling_bile_and_blood_in_devil_fortress_court": {
      "id": "prop_lote066_fountain_of_boiling_bile_and_blood_in_devil_fortress_court",
      "name": "Fountain of boiling bile and blood in devil fortress court",
      "theme": "Os Nove Infernos & Baator 2",
      "full_prompt": "Fountain of boiling bile and blood in devil fortress court, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 66,
      "image_url": "/assets/props/lote_066/fountain_of_boiling_bile_and_blood_in_devil_fortress_court.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote066_torture_stake_impaling_skeletal_remains_on_iron_spire": {
      "id": "prop_lote066_torture_stake_impaling_skeletal_remains_on_iron_spire",
      "name": "Torture stake impaling skeletal remains on iron spire",
      "theme": "Os Nove Infernos & Baator 2",
      "full_prompt": "Torture stake impaling skeletal remains on iron spire, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 66,
      "image_url": "/assets/props/lote_066/torture_stake_impaling_skeletal_remains_on_iron_spire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote066_infernal_war_horn_forged_from_bone_of_an_abyssal_demon": {
      "id": "prop_lote066_infernal_war_horn_forged_from_bone_of_an_abyssal_demon",
      "name": "Infernal war horn forged from bone of an abyssal demon",
      "theme": "Os Nove Infernos & Baator 2",
      "full_prompt": "Infernal war horn forged from bone of an abyssal demon, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 66,
      "image_url": "/assets/props/lote_066/infernal_war_horn_forged_from_bone_of_an_abyssal_demon.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote066_contract_seal_bronze_stamp_radiating_hellfire_brimstone": {
      "id": "prop_lote066_contract_seal_bronze_stamp_radiating_hellfire_brimstone",
      "name": "Contract seal bronze stamp radiating hellfire brimstone",
      "theme": "Os Nove Infernos & Baator 2",
      "full_prompt": "Contract seal bronze stamp radiating hellfire brimstone, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 66,
      "image_url": "/assets/props/lote_066/contract_seal_bronze_stamp_radiating_hellfire_brimstone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote067_abyssal_growth_of_pulsating_fleshy_fungal_tumors_on_stone": {
      "id": "prop_lote067_abyssal_growth_of_pulsating_fleshy_fungal_tumors_on_stone",
      "name": "Abyssal growth of pulsating fleshy fungal tumors on stone",
      "theme": "O Abismo Infinito & Caos 1",
      "full_prompt": "Abyssal growth of pulsating fleshy fungal tumors on stone, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 67,
      "image_url": "/assets/props/lote_067/abyssal_growth_of_pulsating_fleshy_fungal_tumors_on_stone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote067_demonic_mouth_cavity_yawning_in_ground_lined_with_fangs": {
      "id": "prop_lote067_demonic_mouth_cavity_yawning_in_ground_lined_with_fangs",
      "name": "Demonic mouth cavity yawning in ground lined with fangs",
      "theme": "O Abismo Infinito & Caos 1",
      "full_prompt": "Demonic mouth cavity yawning in ground lined with fangs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 67,
      "image_url": "/assets/props/lote_067/demonic_mouth_cavity_yawning_in_ground_lined_with_fangs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote067_pool_of_bubbling_acidic_purple_demon_ichor": {
      "id": "prop_lote067_pool_of_bubbling_acidic_purple_demon_ichor",
      "name": "Pool of bubbling acidic purple demon ichor",
      "theme": "O Abismo Infinito & Caos 1",
      "full_prompt": "Pool of bubbling acidic purple demon ichor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 67,
      "image_url": "/assets/props/lote_067/pool_of_bubbling_acidic_purple_demon_ichor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote067_spire_of_jagged_black_demonic_glass_chitin_rising_from_rock": {
      "id": "prop_lote067_spire_of_jagged_black_demonic_glass_chitin_rising_from_rock",
      "name": "Spire of jagged black demonic glass chitin rising from rock",
      "theme": "O Abismo Infinito & Caos 1",
      "full_prompt": "Spire of jagged black demonic glass chitin rising from rock, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 67,
      "image_url": "/assets/props/lote_067/spire_of_jagged_black_demonic_glass_chitin_rising_from_rock.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote067_demonic_sacrificial_pillar_wrapped_in_living_intestinal_cords": {
      "id": "prop_lote067_demonic_sacrificial_pillar_wrapped_in_living_intestinal_cords",
      "name": "Demonic sacrificial pillar wrapped in living intestinal cords",
      "theme": "O Abismo Infinito & Caos 1",
      "full_prompt": "Demonic sacrificial pillar wrapped in living intestinal cords, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 67,
      "image_url": "/assets/props/lote_067/demonic_sacrificial_pillar_wrapped_in_living_intestinal_cords.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote067_altar_dedicated_to_demogorgon_with_twin_tentacle_idols": {
      "id": "prop_lote067_altar_dedicated_to_demogorgon_with_twin_tentacle_idols",
      "name": "Altar dedicated to Demogorgon with twin tentacle idols",
      "theme": "O Abismo Infinito & Caos 1",
      "full_prompt": "Altar dedicated to Demogorgon with twin tentacle idols, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 67,
      "image_url": "/assets/props/lote_067/altar_dedicated_to_demogorgon_with_twin_tentacle_idols.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote067_abyssal_vortex_dimensional_rift_crackling_with_chaotic_lightning": {
      "id": "prop_lote067_abyssal_vortex_dimensional_rift_crackling_with_chaotic_lightning",
      "name": "Abyssal vortex dimensional rift crackling with chaotic lightning",
      "theme": "O Abismo Infinito & Caos 1",
      "full_prompt": "Abyssal vortex dimensional rift crackling with chaotic lightning, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 67,
      "image_url": "/assets/props/lote_067/abyssal_vortex_dimensional_rift_crackling_with_chaotic_lightning.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote067_demonic_war_banner_made_of_flayed_skin_painted_with_skull": {
      "id": "prop_lote067_demonic_war_banner_made_of_flayed_skin_painted_with_skull",
      "name": "Demonic war banner made of flayed skin painted with skull",
      "theme": "O Abismo Infinito & Caos 1",
      "full_prompt": "Demonic war banner made of flayed skin painted with skull, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 67,
      "image_url": "/assets/props/lote_067/demonic_war_banner_made_of_flayed_skin_painted_with_skull.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote067_cluster_of_weeping_demonic_eyeballs_growing_from_stone_floor": {
      "id": "prop_lote067_cluster_of_weeping_demonic_eyeballs_growing_from_stone_floor",
      "name": "Cluster of weeping demonic eyeballs growing from stone floor",
      "theme": "O Abismo Infinito & Caos 1",
      "full_prompt": "Cluster of weeping demonic eyeballs growing from stone floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 67,
      "image_url": "/assets/props/lote_067/cluster_of_weeping_demonic_eyeballs_growing_from_stone_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote068_slime_pool_of_juiblex_oozing_bubbling_black_caustic_slime": {
      "id": "prop_lote068_slime_pool_of_juiblex_oozing_bubbling_black_caustic_slime",
      "name": "Slime pool of Juiblex oozing bubbling black caustic slime",
      "theme": "O Abismo Infinito & Caos 2",
      "full_prompt": "Slime pool of Juiblex oozing bubbling black caustic slime, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 68,
      "image_url": "/assets/props/lote_068/slime_pool_of_juiblex_oozing_bubbling_black_caustic_slime.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote068_demon_gnoll_totem_made_of_hyena_bones_and_severed_limbs": {
      "id": "prop_lote068_demon_gnoll_totem_made_of_hyena_bones_and_severed_limbs",
      "name": "Demon gnoll totem made of hyena bones and severed limbs",
      "theme": "O Abismo Infinito & Caos 2",
      "full_prompt": "Demon gnoll totem made of hyena bones and severed limbs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 68,
      "image_url": "/assets/props/lote_068/demon_gnoll_totem_made_of_hyena_bones_and_severed_limbs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote068_chasm_emitting_choking_fumes_of_burning_sulfur_and_rot": {
      "id": "prop_lote068_chasm_emitting_choking_fumes_of_burning_sulfur_and_rot",
      "name": "Chasm emitting choking fumes of burning sulfur and rot",
      "theme": "O Abismo Infinito & Caos 2",
      "full_prompt": "Chasm emitting choking fumes of burning sulfur and rot, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 68,
      "image_url": "/assets/props/lote_068/chasm_emitting_choking_fumes_of_burning_sulfur_and_rot.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote068_demon_lord_throne_carved_from_the_skull_of_a_celestial_angel": {
      "id": "prop_lote068_demon_lord_throne_carved_from_the_skull_of_a_celestial_angel",
      "name": "Demon lord throne carved from the skull of a celestial angel",
      "theme": "O Abismo Infinito & Caos 2",
      "full_prompt": "Demon lord throne carved from the skull of a celestial angel, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 68,
      "image_url": "/assets/props/lote_068/demon_lord_throne_carved_from_the_skull_of_a_celestial_angel.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote068_chaotic_crystal_formation_shifting_colors_violently": {
      "id": "prop_lote068_chaotic_crystal_formation_shifting_colors_violently",
      "name": "Chaotic crystal formation shifting colors violently",
      "theme": "O Abismo Infinito & Caos 2",
      "full_prompt": "Chaotic crystal formation shifting colors violently, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 68,
      "image_url": "/assets/props/lote_068/chaotic_crystal_formation_shifting_colors_violently.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote068_rotting_abyssal_cocoon_tearing_open_with_emerging_dretch": {
      "id": "prop_lote068_rotting_abyssal_cocoon_tearing_open_with_emerging_dretch",
      "name": "Rotting abyssal cocoon tearing open with emerging dretch",
      "theme": "O Abismo Infinito & Caos 2",
      "full_prompt": "Rotting abyssal cocoon tearing open with emerging dretch, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 68,
      "image_url": "/assets/props/lote_068/rotting_abyssal_cocoon_tearing_open_with_emerging_dretch.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote068_desecrated_celestial_relic_dripping_with_demonic_corrupting_slime": {
      "id": "prop_lote068_desecrated_celestial_relic_dripping_with_demonic_corrupting_slime",
      "name": "Desecrated celestial relic dripping with demonic corrupting slime",
      "theme": "O Abismo Infinito & Caos 2",
      "full_prompt": "Desecrated celestial relic dripping with demonic corrupting slime, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 68,
      "image_url": "/assets/props/lote_068/desecrated_celestial_relic_dripping_with_demonic_corrupting_slime.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote068_shattered_dimensional_gate_archway_sparking_wild_magic": {
      "id": "prop_lote068_shattered_dimensional_gate_archway_sparking_wild_magic",
      "name": "Shattered dimensional gate archway sparking wild magic",
      "theme": "O Abismo Infinito & Caos 2",
      "full_prompt": "Shattered dimensional gate archway sparking wild magic, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 68,
      "image_url": "/assets/props/lote_068/shattered_dimensional_gate_archway_sparking_wild_magic.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote068_pit_of_screaming_maggots_squirming_in_demonic_filth": {
      "id": "prop_lote068_pit_of_screaming_maggots_squirming_in_demonic_filth",
      "name": "Pit of screaming maggots squirming in demonic filth",
      "theme": "O Abismo Infinito & Caos 2",
      "full_prompt": "Pit of screaming maggots squirming in demonic filth, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 68,
      "image_url": "/assets/props/lote_068/pit_of_screaming_maggots_squirming_in_demonic_filth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote069_giant_luminous_rainbow_mushroom_house_with_carved_door": {
      "id": "prop_lote069_giant_luminous_rainbow_mushroom_house_with_carved_door",
      "name": "Giant luminous rainbow mushroom house with carved door",
      "theme": "Feywild & Terra das Fadas 1",
      "full_prompt": "Giant luminous rainbow mushroom house with carved door, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 69,
      "image_url": "/assets/props/lote_069/giant_luminous_rainbow_mushroom_house_with_carved_door.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote069_fairy_ring_circle_of_toadstools_pulsating_with_emerald_light": {
      "id": "prop_lote069_fairy_ring_circle_of_toadstools_pulsating_with_emerald_light",
      "name": "Fairy ring circle of toadstools pulsating with emerald light",
      "theme": "Feywild & Terra das Fadas 1",
      "full_prompt": "Fairy ring circle of toadstools pulsating with emerald light, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 69,
      "image_url": "/assets/props/lote_069/fairy_ring_circle_of_toadstools_pulsating_with_emerald_light.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote069_enchanted_woodland_fountain_weeping_glittering_gold_pollen": {
      "id": "prop_lote069_enchanted_woodland_fountain_weeping_glittering_gold_pollen",
      "name": "Enchanted woodland fountain weeping glittering gold pollen",
      "theme": "Feywild & Terra das Fadas 1",
      "full_prompt": "Enchanted woodland fountain weeping glittering gold pollen, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 69,
      "image_url": "/assets/props/lote_069/enchanted_woodland_fountain_weeping_glittering_gold_pollen.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote069_moonwell_pool_of_liquid_silver_moonlight_under_weeping_willow": {
      "id": "prop_lote069_moonwell_pool_of_liquid_silver_moonlight_under_weeping_willow",
      "name": "Moonwell pool of liquid silver moonlight under weeping willow",
      "theme": "Feywild & Terra das Fadas 1",
      "full_prompt": "Moonwell pool of liquid silver moonlight under weeping willow, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 69,
      "image_url": "/assets/props/lote_069/moonwell_pool_of_liquid_silver_moonlight_under_weeping_willow.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote069_treant_elder_throne_carved_into_living_intertwining_oak_roots": {
      "id": "prop_lote069_treant_elder_throne_carved_into_living_intertwining_oak_roots",
      "name": "Treant elder throne carved into living intertwining oak roots",
      "theme": "Feywild & Terra das Fadas 1",
      "full_prompt": "Treant elder throne carved into living intertwining oak roots, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 69,
      "image_url": "/assets/props/lote_069/treant_elder_throne_carved_into_living_intertwining_oak_roots.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote069_satyr_wine_barrel_tapped_with_flowering_honeysuckle_vine": {
      "id": "prop_lote069_satyr_wine_barrel_tapped_with_flowering_honeysuckle_vine",
      "name": "Satyr wine barrel tapped with flowering honeysuckle vine",
      "theme": "Feywild & Terra das Fadas 1",
      "full_prompt": "Satyr wine barrel tapped with flowering honeysuckle vine, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 69,
      "image_url": "/assets/props/lote_069/satyr_wine_barrel_tapped_with_flowering_honeysuckle_vine.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote069_pixie_village_miniature_hollow_tree_with_tiny_rope_ladders": {
      "id": "prop_lote069_pixie_village_miniature_hollow_tree_with_tiny_rope_ladders",
      "name": "Pixie village miniature hollow tree with tiny rope ladders",
      "theme": "Feywild & Terra das Fadas 1",
      "full_prompt": "Pixie village miniature hollow tree with tiny rope ladders, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 69,
      "image_url": "/assets/props/lote_069/pixie_village_miniature_hollow_tree_with_tiny_rope_ladders.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote069_fairy_banquet_table_laid_with_wild_blackberries_and_dew_drops": {
      "id": "prop_lote069_fairy_banquet_table_laid_with_wild_blackberries_and_dew_drops",
      "name": "Fairy banquet table laid with wild blackberries and dew drops",
      "theme": "Feywild & Terra das Fadas 1",
      "full_prompt": "Fairy banquet table laid with wild blackberries and dew drops, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 69,
      "image_url": "/assets/props/lote_069/fairy_banquet_table_laid_with_wild_blackberries_and_dew_drops.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote069_bush_of_roses_blooming_with_petals_that_whisper_secrets": {
      "id": "prop_lote069_bush_of_roses_blooming_with_petals_that_whisper_secrets",
      "name": "Bush of roses blooming with petals that whisper secrets",
      "theme": "Feywild & Terra das Fadas 1",
      "full_prompt": "Bush of roses blooming with petals that whisper secrets, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 69,
      "image_url": "/assets/props/lote_069/bush_of_roses_blooming_with_petals_that_whisper_secrets.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote070_archfey_crystal_throne_draped_in_flowering_morning_glories": {
      "id": "prop_lote070_archfey_crystal_throne_draped_in_flowering_morning_glories",
      "name": "Archfey crystal throne draped in flowering morning glories",
      "theme": "Feywild & Terra das Fadas 2",
      "full_prompt": "Archfey crystal throne draped in flowering morning glories, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 70,
      "image_url": "/assets/props/lote_070/archfey_crystal_throne_draped_in_flowering_morning_glories.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote070_mirror_pool_reflecting_a_person_younger_than_their_true_age": {
      "id": "prop_lote070_mirror_pool_reflecting_a_person_younger_than_their_true_age",
      "name": "Mirror pool reflecting a person younger than their true age",
      "theme": "Feywild & Terra das Fadas 2",
      "full_prompt": "Mirror pool reflecting a person younger than their true age, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 70,
      "image_url": "/assets/props/lote_070/mirror_pool_reflecting_a_person_younger_than_their_true_age.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote070_patch_of_dancing_laughing_mushrooms_that_spray_dream_spores": {
      "id": "prop_lote070_patch_of_dancing_laughing_mushrooms_that_spray_dream_spores",
      "name": "Patch of dancing laughing mushrooms that spray dream spores",
      "theme": "Feywild & Terra das Fadas 2",
      "full_prompt": "Patch of dancing laughing mushrooms that spray dream spores, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 70,
      "image_url": "/assets/props/lote_070/patch_of_dancing_laughing_mushrooms_that_spray_dream_spores.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote070_archway_woven_from_living_brambles_and_white_jasmine_blossoms": {
      "id": "prop_lote070_archway_woven_from_living_brambles_and_white_jasmine_blossoms",
      "name": "Archway woven from living brambles and white jasmine blossoms",
      "theme": "Feywild & Terra das Fadas 2",
      "full_prompt": "Archway woven from living brambles and white jasmine blossoms, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 70,
      "image_url": "/assets/props/lote_070/archway_woven_from_living_brambles_and_white_jasmine_blossoms.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote070_enchanted_harp_strung_with_silver_spider_silk_playing_music": {
      "id": "prop_lote070_enchanted_harp_strung_with_silver_spider_silk_playing_music",
      "name": "Enchanted harp strung with silver spider silk playing music",
      "theme": "Feywild & Terra das Fadas 2",
      "full_prompt": "Enchanted harp strung with silver spider silk playing music, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 70,
      "image_url": "/assets/props/lote_070/enchanted_harp_strung_with_silver_spider_silk_playing_music.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote070_fey_portal_tree_hollow_trunk_glowing_with_swirling_green_light": {
      "id": "prop_lote070_fey_portal_tree_hollow_trunk_glowing_with_swirling_green_light",
      "name": "Fey portal tree hollow trunk glowing with swirling green light",
      "theme": "Feywild & Terra das Fadas 2",
      "full_prompt": "Fey portal tree hollow trunk glowing with swirling green light, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 70,
      "image_url": "/assets/props/lote_070/fey_portal_tree_hollow_trunk_glowing_with_swirling_green_light.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote070_unicorn_resting_glade_with_silver_grass_and_blooming_lilies": {
      "id": "prop_lote070_unicorn_resting_glade_with_silver_grass_and_blooming_lilies",
      "name": "Unicorn resting glade with silver grass and blooming lilies",
      "theme": "Feywild & Terra das Fadas 2",
      "full_prompt": "Unicorn resting glade with silver grass and blooming lilies, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 70,
      "image_url": "/assets/props/lote_070/unicorn_resting_glade_with_silver_grass_and_blooming_lilies.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote070_basket_of_golden_apples_granting_eternal_youth": {
      "id": "prop_lote070_basket_of_golden_apples_granting_eternal_youth",
      "name": "Basket of golden apples granting eternal youth",
      "theme": "Feywild & Terra das Fadas 2",
      "full_prompt": "Basket of golden apples granting eternal youth, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 70,
      "image_url": "/assets/props/lote_070/basket_of_golden_apples_granting_eternal_youth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote070_teacup_table_set_made_of_acorns": {
      "id": "prop_lote070_teacup_table_set_made_of_acorns",
      "name": "Teacup table set made of acorns",
      "theme": "Feywild & Terra das Fadas 2",
      "full_prompt": "Teacup table set made of acorns, leaves and morning dew, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 70,
      "image_url": "/assets/props/lote_070/teacup_table_set_made_of_acorns.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote071_desaturated_stone_altar_draining_color_from_surrounding_floor": {
      "id": "prop_lote071_desaturated_stone_altar_draining_color_from_surrounding_floor",
      "name": "Desaturated stone altar draining color from surrounding floor",
      "theme": "Shadowfell & Reino das Sombras 1",
      "full_prompt": "Desaturated stone altar draining color from surrounding floor, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 71,
      "image_url": "/assets/props/lote_071/desaturated_stone_altar_draining_color_from_surrounding_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote071_withered_weeping_willow_tree_with_pitch_black_decaying_leaves": {
      "id": "prop_lote071_withered_weeping_willow_tree_with_pitch_black_decaying_leaves",
      "name": "Withered weeping willow tree with pitch-black decaying leaves",
      "theme": "Shadowfell & Reino das Sombras 1",
      "full_prompt": "Withered weeping willow tree with pitch-black decaying leaves, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 71,
      "image_url": "/assets/props/lote_071/withered_weeping_willow_tree_with_pitch_black_decaying_leaves.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote071_grave_of_forgotten_sorrow_covered_in_black_shadow_roses": {
      "id": "prop_lote071_grave_of_forgotten_sorrow_covered_in_black_shadow_roses",
      "name": "Grave of forgotten sorrow covered in black shadow roses",
      "theme": "Shadowfell & Reino das Sombras 1",
      "full_prompt": "Grave of forgotten sorrow covered in black shadow roses, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 71,
      "image_url": "/assets/props/lote_071/grave_of_forgotten_sorrow_covered_in_black_shadow_roses.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote071_pool_of_ink_black_shadow_substance_absorbing_all_torchlight": {
      "id": "prop_lote071_pool_of_ink_black_shadow_substance_absorbing_all_torchlight",
      "name": "Pool of ink-black shadow substance absorbing all torchlight",
      "theme": "Shadowfell & Reino das Sombras 1",
      "full_prompt": "Pool of ink-black shadow substance absorbing all torchlight, circular top rim and top center flame circle seen strictly from above",
      "lote": 71,
      "image_url": "/assets/props/lote_071/pool_of_ink_black_shadow_substance_absorbing_all_torchlight.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote071_shadar_kai_spiked_metal_sculpture_dedicated_to_the_raven_queen": {
      "id": "prop_lote071_shadar_kai_spiked_metal_sculpture_dedicated_to_the_raven_queen",
      "name": "Shadar-kai spiked metal sculpture dedicated to the Raven Queen",
      "theme": "Shadowfell & Reino das Sombras 1",
      "full_prompt": "Shadar-kai spiked metal sculpture dedicated to the Raven Queen, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 71,
      "image_url": "/assets/props/lote_071/shadar_kai_spiked_metal_sculpture_dedicated_to_the_raven_queen.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote071_sorrowsworn_iron_cage_filled_with_weeping_dark_mist": {
      "id": "prop_lote071_sorrowsworn_iron_cage_filled_with_weeping_dark_mist",
      "name": "Sorrowsworn iron cage filled with weeping dark mist",
      "theme": "Shadowfell & Reino das Sombras 1",
      "full_prompt": "Sorrowsworn iron cage filled with weeping dark mist, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 71,
      "image_url": "/assets/props/lote_071/sorrowsworn_iron_cage_filled_with_weeping_dark_mist.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote071_spire_of_dark_slate_stone_carved_with_ravens_in_flight": {
      "id": "prop_lote071_spire_of_dark_slate_stone_carved_with_ravens_in_flight",
      "name": "Spire of dark slate stone carved with ravens in flight",
      "theme": "Shadowfell & Reino das Sombras 1",
      "full_prompt": "Spire of dark slate stone carved with ravens in flight, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 71,
      "image_url": "/assets/props/lote_071/spire_of_dark_slate_stone_carved_with_ravens_in_flight.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote071_cenotaph_shrouded_in_eternal_chilling_grey_fog_veil": {
      "id": "prop_lote071_cenotaph_shrouded_in_eternal_chilling_grey_fog_veil",
      "name": "Cenotaph shrouded in eternal chilling grey fog veil",
      "theme": "Shadowfell & Reino das Sombras 1",
      "full_prompt": "Cenotaph shrouded in eternal chilling grey fog veil, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 71,
      "image_url": "/assets/props/lote_071/cenotaph_shrouded_in_eternal_chilling_grey_fog_veil.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote071_broken_sundial_that_only_casts_shadows_when_light_is_absent": {
      "id": "prop_lote071_broken_sundial_that_only_casts_shadows_when_light_is_absent",
      "name": "Broken sundial that only casts shadows when light is absent",
      "theme": "Shadowfell & Reino das Sombras 1",
      "full_prompt": "Broken sundial that only casts shadows when light is absent, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 71,
      "image_url": "/assets/props/lote_071/broken_sundial_that_only_casts_shadows_when_light_is_absent.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote072_raven_queens_altar_adorned_with_black_obsidian_feathers": {
      "id": "prop_lote072_raven_queens_altar_adorned_with_black_obsidian_feathers",
      "name": "Raven Queens altar adorned with black obsidian feathers",
      "theme": "Shadowfell & Reino das Sombras 2",
      "full_prompt": "Raven Queens altar adorned with black obsidian feathers, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 72,
      "image_url": "/assets/props/lote_072/raven_queens_altar_adorned_with_black_obsidian_feathers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote072_soul_jar_glowing_with_the_faint_desaturated_grey_essence_of_grief": {
      "id": "prop_lote072_soul_jar_glowing_with_the_faint_desaturated_grey_essence_of_grief",
      "name": "Soul jar glowing with the faint desaturated grey essence of grief",
      "theme": "Shadowfell & Reino das Sombras 2",
      "full_prompt": "Soul jar glowing with the faint desaturated grey essence of grief, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 72,
      "image_url": "/assets/props/lote_072/soul_jar_glowing_with_the_faint_desaturated_grey_essence_of_grief.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote072_ghostly_carriage_hearse_with_black_drapery_and_skull_lanterns": {
      "id": "prop_lote072_ghostly_carriage_hearse_with_black_drapery_and_skull_lanterns",
      "name": "Ghostly carriage hearse with black drapery and skull lanterns",
      "theme": "Shadowfell & Reino das Sombras 2",
      "full_prompt": "Ghostly carriage hearse with black drapery and skull lanterns, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 72,
      "image_url": "/assets/props/lote_072/ghostly_carriage_hearse_with_black_drapery_and_skull_lanterns.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote072_shadow_rift_tear_in_reality_trailing_wisps_of_pure_cold_gloom": {
      "id": "prop_lote072_shadow_rift_tear_in_reality_trailing_wisps_of_pure_cold_gloom",
      "name": "Shadow rift tear in reality trailing wisps of pure cold gloom",
      "theme": "Shadowfell & Reino das Sombras 2",
      "full_prompt": "Shadow rift tear in reality trailing wisps of pure cold gloom, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 72,
      "image_url": "/assets/props/lote_072/shadow_rift_tear_in_reality_trailing_wisps_of_pure_cold_gloom.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote072_stone_bench_where_sitting_drains_warmth_and_pleasant_memories": {
      "id": "prop_lote072_stone_bench_where_sitting_drains_warmth_and_pleasant_memories",
      "name": "Stone bench where sitting drains warmth and pleasant memories",
      "theme": "Shadowfell & Reino das Sombras 2",
      "full_prompt": "Stone bench where sitting drains warmth and pleasant memories, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 72,
      "image_url": "/assets/props/lote_072/stone_bench_where_sitting_drains_warmth_and_pleasant_memories.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote072_crypt_door_forged_of_gloom_iron_that_repels_holy_light": {
      "id": "prop_lote072_crypt_door_forged_of_gloom_iron_that_repels_holy_light",
      "name": "Crypt door forged of gloom iron that repels holy light",
      "theme": "Shadowfell & Reino das Sombras 2",
      "full_prompt": "Crypt door forged of gloom iron that repels holy light, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 72,
      "image_url": "/assets/props/lote_072/crypt_door_forged_of_gloom_iron_that_repels_holy_light.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote072_withered_thorny_bramble_hedge_that_bleeds_thick_grey_sap": {
      "id": "prop_lote072_withered_thorny_bramble_hedge_that_bleeds_thick_grey_sap",
      "name": "Withered thorny bramble hedge that bleeds thick grey sap",
      "theme": "Shadowfell & Reino das Sombras 2",
      "full_prompt": "Withered thorny bramble hedge that bleeds thick grey sap, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 72,
      "image_url": "/assets/props/lote_072/withered_thorny_bramble_hedge_that_bleeds_thick_grey_sap.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote072_statue_of_cloaked_figure_whose_face_is_a_gaping_dark_void": {
      "id": "prop_lote072_statue_of_cloaked_figure_whose_face_is_a_gaping_dark_void",
      "name": "Statue of cloaked figure whose face is a gaping dark void",
      "theme": "Shadowfell & Reino das Sombras 2",
      "full_prompt": "Statue of cloaked figure whose face is a gaping dark void, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 72,
      "image_url": "/assets/props/lote_072/statue_of_cloaked_figure_whose_face_is_a_gaping_dark_void.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote072_tarnished_mirror_showing_reflections_decaying_into_skeletons": {
      "id": "prop_lote072_tarnished_mirror_showing_reflections_decaying_into_skeletons",
      "name": "Tarnished mirror showing reflections decaying into skeletons",
      "theme": "Shadowfell & Reino das Sombras 2",
      "full_prompt": "Tarnished mirror showing reflections decaying into skeletons, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 72,
      "image_url": "/assets/props/lote_072/tarnished_mirror_showing_reflections_decaying_into_skeletons.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote073_grand_summoning_circle_painted_in_glowing_vermilion_cinnabar": {
      "id": "prop_lote073_grand_summoning_circle_painted_in_glowing_vermilion_cinnabar",
      "name": "Grand summoning circle painted in glowing vermilion cinnabar",
      "theme": "Magia Arcana & Circulos de Conjuracao 1",
      "full_prompt": "Grand summoning circle painted in glowing vermilion cinnabar, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 73,
      "image_url": "/assets/props/lote_073/grand_summoning_circle_painted_in_glowing_vermilion_cinnabar.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote073_abjuration_warding_rune_circle_inscribed_with_silver_glyphs": {
      "id": "prop_lote073_abjuration_warding_rune_circle_inscribed_with_silver_glyphs",
      "name": "Abjuration warding rune circle inscribed with silver glyphs",
      "theme": "Magia Arcana & Circulos de Conjuracao 1",
      "full_prompt": "Abjuration warding rune circle inscribed with silver glyphs, flat architectural plan view of upper surface spread on floor",
      "lote": 73,
      "image_url": "/assets/props/lote_073/abjuration_warding_rune_circle_inscribed_with_silver_glyphs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote073_teleportation_circle_permanent_brass_inlay_in_polished_marble": {
      "id": "prop_lote073_teleportation_circle_permanent_brass_inlay_in_polished_marble",
      "name": "Teleportation circle permanent brass inlay in polished marble",
      "theme": "Magia Arcana & Circulos de Conjuracao 1",
      "full_prompt": "Teleportation circle permanent brass inlay in polished marble, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 73,
      "image_url": "/assets/props/lote_073/teleportation_circle_permanent_brass_inlay_in_polished_marble.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote073_evocation_elemental_focal_ring_with_fire": {
      "id": "prop_lote073_evocation_elemental_focal_ring_with_fire",
      "name": "Evocation elemental focal ring with fire",
      "theme": "Magia Arcana & Circulos de Conjuracao 1",
      "full_prompt": "Evocation elemental focal ring with fire, water, earth and air gems, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 73,
      "image_url": "/assets/props/lote_073/evocation_elemental_focal_ring_with_fire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote073_divination_scrying_pool_of_mercury_in_carved_bronze_font": {
      "id": "prop_lote073_divination_scrying_pool_of_mercury_in_carved_bronze_font",
      "name": "Divination scrying pool of mercury in carved bronze font",
      "theme": "Magia Arcana & Circulos de Conjuracao 1",
      "full_prompt": "Divination scrying pool of mercury in carved bronze font, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 73,
      "image_url": "/assets/props/lote_073/divination_scrying_pool_of_mercury_in_carved_bronze_font.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote073_enchantment_hypnosis_spiral_pattern_carved_on_stone_floor": {
      "id": "prop_lote073_enchantment_hypnosis_spiral_pattern_carved_on_stone_floor",
      "name": "Enchantment hypnosis spiral pattern carved on stone floor",
      "theme": "Magia Arcana & Circulos de Conjuracao 1",
      "full_prompt": "Enchantment hypnosis spiral pattern carved on stone floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 73,
      "image_url": "/assets/props/lote_073/enchantment_hypnosis_spiral_pattern_carved_on_stone_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote073_illusionary_duplicate_pedestal_shifting_through_prismatic_hues": {
      "id": "prop_lote073_illusionary_duplicate_pedestal_shifting_through_prismatic_hues",
      "name": "Illusionary duplicate pedestal shifting through prismatic hues",
      "theme": "Magia Arcana & Circulos de Conjuracao 1",
      "full_prompt": "Illusionary duplicate pedestal shifting through prismatic hues, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 73,
      "image_url": "/assets/props/lote_073/illusionary_duplicate_pedestal_shifting_through_prismatic_hues.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote073_necromantic_bone_circle_surrounded_by_eight_tallow_candles": {
      "id": "prop_lote073_necromantic_bone_circle_surrounded_by_eight_tallow_candles",
      "name": "Necromantic bone circle surrounded by eight tallow candles",
      "theme": "Magia Arcana & Circulos de Conjuracao 1",
      "full_prompt": "Necromantic bone circle surrounded by eight tallow candles, circular top rim and top center flame circle seen strictly from above",
      "lote": 73,
      "image_url": "/assets/props/lote_073/necromantic_bone_circle_surrounded_by_eight_tallow_candles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote073_transmutation_alchemy_circle_with_salt": {
      "id": "prop_lote073_transmutation_alchemy_circle_with_salt",
      "name": "Transmutation alchemy circle with salt",
      "theme": "Magia Arcana & Circulos de Conjuracao 1",
      "full_prompt": "Transmutation alchemy circle with salt, sulfur and mercury seals, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 73,
      "image_url": "/assets/props/lote_073/transmutation_alchemy_circle_with_salt.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote074_rune_carved_obelisk_floating_two_feet_above_floor_pedestal": {
      "id": "prop_lote074_rune_carved_obelisk_floating_two_feet_above_floor_pedestal",
      "name": "Rune-carved obelisk floating two feet above floor pedestal",
      "theme": "Magia Arcana & Circulos de Conjuracao 2",
      "full_prompt": "Rune-carved obelisk floating two feet above floor pedestal, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 74,
      "image_url": "/assets/props/lote_074/rune_carved_obelisk_floating_two_feet_above_floor_pedestal.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote074_arcane_battery_crystal_mana_stone_charging_with_lightning_arcs": {
      "id": "prop_lote074_arcane_battery_crystal_mana_stone_charging_with_lightning_arcs",
      "name": "Arcane battery crystal mana stone charging with lightning arcs",
      "theme": "Magia Arcana & Circulos de Conjuracao 2",
      "full_prompt": "Arcane battery crystal mana stone charging with lightning arcs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 74,
      "image_url": "/assets/props/lote_074/arcane_battery_crystal_mana_stone_charging_with_lightning_arcs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote074_spellcaster_ritual_focus_table_with_wand": {
      "id": "prop_lote074_spellcaster_ritual_focus_table_with_wand",
      "name": "Spellcaster ritual focus table with wand",
      "theme": "Magia Arcana & Circulos de Conjuracao 2",
      "full_prompt": "Spellcaster ritual focus table with wand, athame and chalice, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 74,
      "image_url": "/assets/props/lote_074/spellcaster_ritual_focus_table_with_wand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote074_prismatic_barrier_energy_sphere_glowing_with_rainbow_bands": {
      "id": "prop_lote074_prismatic_barrier_energy_sphere_glowing_with_rainbow_bands",
      "name": "Prismatic barrier energy sphere glowing with rainbow bands",
      "theme": "Magia Arcana & Circulos de Conjuracao 2",
      "full_prompt": "Prismatic barrier energy sphere glowing with rainbow bands, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 74,
      "image_url": "/assets/props/lote_074/prismatic_barrier_energy_sphere_glowing_with_rainbow_bands.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote074_floating_arcane_eye_sensor_orb_with_mechanical_bronze_eyelids": {
      "id": "prop_lote074_floating_arcane_eye_sensor_orb_with_mechanical_bronze_eyelids",
      "name": "Floating arcane eye sensor orb with mechanical bronze eyelids",
      "theme": "Magia Arcana & Circulos de Conjuracao 2",
      "full_prompt": "Floating arcane eye sensor orb with mechanical bronze eyelids, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 74,
      "image_url": "/assets/props/lote_074/floating_arcane_eye_sensor_orb_with_mechanical_bronze_eyelids.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote074_wild_magic_surge_crater_scorched_with_purple_crystalline_glass": {
      "id": "prop_lote074_wild_magic_surge_crater_scorched_with_purple_crystalline_glass",
      "name": "Wild magic surge crater scorched with purple crystalline glass",
      "theme": "Magia Arcana & Circulos de Conjuracao 2",
      "full_prompt": "Wild magic surge crater scorched with purple crystalline glass, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 74,
      "image_url": "/assets/props/lote_074/wild_magic_surge_crater_scorched_with_purple_crystalline_glass.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote074_planar_binding_circle_bound_with_eight_cold_iron_stakes": {
      "id": "prop_lote074_planar_binding_circle_bound_with_eight_cold_iron_stakes",
      "name": "Planar binding circle bound with eight cold iron stakes",
      "theme": "Magia Arcana & Circulos de Conjuracao 2",
      "full_prompt": "Planar binding circle bound with eight cold iron stakes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 74,
      "image_url": "/assets/props/lote_074/planar_binding_circle_bound_with_eight_cold_iron_stakes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote074_magic_mouth_stone_carving_on_wall_ready_to_deliver_spoken_message": {
      "id": "prop_lote074_magic_mouth_stone_carving_on_wall_ready_to_deliver_spoken_message",
      "name": "Magic mouth stone carving on wall ready to deliver spoken message",
      "theme": "Magia Arcana & Circulos de Conjuracao 2",
      "full_prompt": "Magic mouth stone carving on wall ready to deliver spoken message, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 74,
      "image_url": "/assets/props/lote_074/magic_mouth_stone_carving_on_wall_ready_to_deliver_spoken_message.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote074_antimagic_field_anchor_stone_absorbing_all_magical_glow_around_it": {
      "id": "prop_lote074_antimagic_field_anchor_stone_absorbing_all_magical_glow_around_it",
      "name": "Antimagic field anchor stone absorbing all magical glow around it",
      "theme": "Magia Arcana & Circulos de Conjuracao 2",
      "full_prompt": "Antimagic field anchor stone absorbing all magical glow around it, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 74,
      "image_url": "/assets/props/lote_074/antimagic_field_anchor_stone_absorbing_all_magical_glow_around_it.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote075_pillar_covered_in_alien_cyclopean_non_euclidean_carved_angles": {
      "id": "prop_lote075_pillar_covered_in_alien_cyclopean_non_euclidean_carved_angles",
      "name": "Pillar covered in alien cyclopean non-euclidean carved angles",
      "theme": "Horror Cosmico & Culto dos Antigos 1",
      "full_prompt": "Pillar covered in alien cyclopean non-euclidean carved angles, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 75,
      "image_url": "/assets/props/lote_075/pillar_covered_in_alien_cyclopean_non_euclidean_carved_angles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote075_altar_of_the_great_old_one_carved_with_tentacles_and_stars": {
      "id": "prop_lote075_altar_of_the_great_old_one_carved_with_tentacles_and_stars",
      "name": "Altar of the Great Old One carved with tentacles and stars",
      "theme": "Horror Cosmico & Culto dos Antigos 1",
      "full_prompt": "Altar of the Great Old One carved with tentacles and stars, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 75,
      "image_url": "/assets/props/lote_075/altar_of_the_great_old_one_carved_with_tentacles_and_stars.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote075_pool_of_starry_void_water_reflecting_alien_galaxies_above": {
      "id": "prop_lote075_pool_of_starry_void_water_reflecting_alien_galaxies_above",
      "name": "Pool of starry void water reflecting alien galaxies above",
      "theme": "Horror Cosmico & Culto dos Antigos 1",
      "full_prompt": "Pool of starry void water reflecting alien galaxies above, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 75,
      "image_url": "/assets/props/lote_075/pool_of_starry_void_water_reflecting_alien_galaxies_above.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote075_sacrificial_stone_block_slimy_with_extraterrestrial_green_ichor": {
      "id": "prop_lote075_sacrificial_stone_block_slimy_with_extraterrestrial_green_ichor",
      "name": "Sacrificial stone block slimy with extraterrestrial green ichor",
      "theme": "Horror Cosmico & Culto dos Antigos 1",
      "full_prompt": "Sacrificial stone block slimy with extraterrestrial green ichor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 75,
      "image_url": "/assets/props/lote_075/sacrificial_stone_block_slimy_with_extraterrestrial_green_ichor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote075_twisted_alien_meteor_rock_fragment_pulsating_with_violet_warmth": {
      "id": "prop_lote075_twisted_alien_meteor_rock_fragment_pulsating_with_violet_warmth",
      "name": "Twisted alien meteor rock fragment pulsating with violet warmth",
      "theme": "Horror Cosmico & Culto dos Antigos 1",
      "full_prompt": "Twisted alien meteor rock fragment pulsating with violet warmth, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 75,
      "image_url": "/assets/props/lote_075/twisted_alien_meteor_rock_fragment_pulsating_with_violet_warmth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote075_statue_of_cthulhu_carved_from_soapy_greenish_black_stone": {
      "id": "prop_lote075_statue_of_cthulhu_carved_from_soapy_greenish_black_stone",
      "name": "Statue of Cthulhu carved from soapy greenish-black stone",
      "theme": "Horror Cosmico & Culto dos Antigos 1",
      "full_prompt": "Statue of Cthulhu carved from soapy greenish-black stone, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 75,
      "image_url": "/assets/props/lote_075/statue_of_cthulhu_carved_from_soapy_greenish_black_stone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote075_obelisk_inscribed_in_alien_cuneiform_that_induces_madness": {
      "id": "prop_lote075_obelisk_inscribed_in_alien_cuneiform_that_induces_madness",
      "name": "Obelisk inscribed in alien cuneiform that induces madness",
      "theme": "Horror Cosmico & Culto dos Antigos 1",
      "full_prompt": "Obelisk inscribed in alien cuneiform that induces madness, flat architectural plan view of upper surface spread on floor",
      "lote": 75,
      "image_url": "/assets/props/lote_075/obelisk_inscribed_in_alien_cuneiform_that_induces_madness.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote075_circle_of_chanting_cultists_abandoned_robes_left_in_a_ring": {
      "id": "prop_lote075_circle_of_chanting_cultists_abandoned_robes_left_in_a_ring",
      "name": "Circle of chanting cultists abandoned robes left in a ring",
      "theme": "Horror Cosmico & Culto dos Antigos 1",
      "full_prompt": "Circle of chanting cultists abandoned robes left in a ring, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 75,
      "image_url": "/assets/props/lote_075/circle_of_chanting_cultists_abandoned_robes_left_in_a_ring.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote075_chasm_where_unearthly_pipes_and_flutes_echo_from_below": {
      "id": "prop_lote075_chasm_where_unearthly_pipes_and_flutes_echo_from_below",
      "name": "Chasm where unearthly pipes and flutes echo from below",
      "theme": "Horror Cosmico & Culto dos Antigos 1",
      "full_prompt": "Chasm where unearthly pipes and flutes echo from below, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 75,
      "image_url": "/assets/props/lote_075/chasm_where_unearthly_pipes_and_flutes_echo_from_below.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote076_fleshy_alien_biomechanical_egg_cluster_pulsing_with_veins": {
      "id": "prop_lote076_fleshy_alien_biomechanical_egg_cluster_pulsing_with_veins",
      "name": "Fleshy alien biomechanical egg cluster pulsing with veins",
      "theme": "Horror Cosmico & Culto dos Antigos 2",
      "full_prompt": "Fleshy alien biomechanical egg cluster pulsing with veins, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 76,
      "image_url": "/assets/props/lote_076/fleshy_alien_biomechanical_egg_cluster_pulsing_with_veins.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote076_tome_of_the_mad_astronomer_filled_with_impossible_star_charts": {
      "id": "prop_lote076_tome_of_the_mad_astronomer_filled_with_impossible_star_charts",
      "name": "Tome of the mad astronomer filled with impossible star charts",
      "theme": "Horror Cosmico & Culto dos Antigos 2",
      "full_prompt": "Tome of the mad astronomer filled with impossible star charts, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 76,
      "image_url": "/assets/props/lote_076/tome_of_the_mad_astronomer_filled_with_impossible_star_charts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote076_stone_pedestal_holding_a_twelve_sided_dodecahedron_alien_artifact": {
      "id": "prop_lote076_stone_pedestal_holding_a_twelve_sided_dodecahedron_alien_artifact",
      "name": "Stone pedestal holding a twelve-sided dodecahedron alien artifact",
      "theme": "Horror Cosmico & Culto dos Antigos 2",
      "full_prompt": "Stone pedestal holding a twelve-sided dodecahedron alien artifact, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 76,
      "image_url": "/assets/props/lote_076/stone_pedestal_holding_a_twelve_sided_dodecahedron_alien_artifact.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote076_wall_relief_depicting_tentacled_entities_devouring_stars": {
      "id": "prop_lote076_wall_relief_depicting_tentacled_entities_devouring_stars",
      "name": "Wall relief depicting tentacled entities devouring stars",
      "theme": "Horror Cosmico & Culto dos Antigos 2",
      "full_prompt": "Wall relief depicting tentacled entities devouring stars, flat architectural plan view of upper surface spread on floor",
      "lote": 76,
      "image_url": "/assets/props/lote_076/wall_relief_depicting_tentacled_entities_devouring_stars.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote076_pool_of_translucent_slime_with_submerged_floating_human_brains": {
      "id": "prop_lote076_pool_of_translucent_slime_with_submerged_floating_human_brains",
      "name": "Pool of translucent slime with submerged floating human brains",
      "theme": "Horror Cosmico & Culto dos Antigos 2",
      "full_prompt": "Pool of translucent slime with submerged floating human brains, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 76,
      "image_url": "/assets/props/lote_076/pool_of_translucent_slime_with_submerged_floating_human_brains.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote076_alien_fungal_spore_pod_emitting_spore_clouds_of_dementia": {
      "id": "prop_lote076_alien_fungal_spore_pod_emitting_spore_clouds_of_dementia",
      "name": "Alien fungal spore pod emitting spore clouds of dementia",
      "theme": "Horror Cosmico & Culto dos Antigos 2",
      "full_prompt": "Alien fungal spore pod emitting spore clouds of dementia, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 76,
      "image_url": "/assets/props/lote_076/alien_fungal_spore_pod_emitting_spore_clouds_of_dementia.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote076_pillar_of_writhing_cosmic_eyes_watching_in_all_directions": {
      "id": "prop_lote076_pillar_of_writhing_cosmic_eyes_watching_in_all_directions",
      "name": "Pillar of writhing cosmic eyes watching in all directions",
      "theme": "Horror Cosmico & Culto dos Antigos 2",
      "full_prompt": "Pillar of writhing cosmic eyes watching in all directions, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 76,
      "image_url": "/assets/props/lote_076/pillar_of_writhing_cosmic_eyes_watching_in_all_directions.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote076_altar_draped_in_the_shed_skin_of_an_extradimensional_entity": {
      "id": "prop_lote076_altar_draped_in_the_shed_skin_of_an_extradimensional_entity",
      "name": "Altar draped in the shed skin of an extradimensional entity",
      "theme": "Horror Cosmico & Culto dos Antigos 2",
      "full_prompt": "Altar draped in the shed skin of an extradimensional entity, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 76,
      "image_url": "/assets/props/lote_076/altar_draped_in_the_shed_skin_of_an_extradimensional_entity.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote076_ruptured_dimensional_tear_through_which_stars_can_be_touched": {
      "id": "prop_lote076_ruptured_dimensional_tear_through_which_stars_can_be_touched",
      "name": "Ruptured dimensional tear through which stars can be touched",
      "theme": "Horror Cosmico & Culto dos Antigos 2",
      "full_prompt": "Ruptured dimensional tear through which stars can be touched, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 76,
      "image_url": "/assets/props/lote_076/ruptured_dimensional_tear_through_which_stars_can_be_touched.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote077_gnome_inventors_workbench_covered_in_clockwork_gears_and_springs": {
      "id": "prop_lote077_gnome_inventors_workbench_covered_in_clockwork_gears_and_springs",
      "name": "Gnome inventors workbench covered in clockwork gears and springs",
      "theme": "Oficina Gnomica & Engenharia 1",
      "full_prompt": "Gnome inventors workbench covered in clockwork gears and springs, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 77,
      "image_url": "/assets/props/lote_077/gnome_inventors_workbench_covered_in_clockwork_gears_and_springs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote077_mechanical_brass_automaton_dog_lying_disassembled_for_repair": {
      "id": "prop_lote077_mechanical_brass_automaton_dog_lying_disassembled_for_repair",
      "name": "Mechanical brass automaton dog lying disassembled for repair",
      "theme": "Oficina Gnomica & Engenharia 1",
      "full_prompt": "Mechanical brass automaton dog lying disassembled for repair, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 77,
      "image_url": "/assets/props/lote_077/mechanical_brass_automaton_dog_lying_disassembled_for_repair.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote077_high_pressure_steam_boiler_with_copper_pipes_and_safety_valve": {
      "id": "prop_lote077_high_pressure_steam_boiler_with_copper_pipes_and_safety_valve",
      "name": "High-pressure steam boiler with copper pipes and safety valve",
      "theme": "Oficina Gnomica & Engenharia 1",
      "full_prompt": "High-pressure steam boiler with copper pipes and safety valve, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 77,
      "image_url": "/assets/props/lote_077/high_pressure_steam_boiler_with_copper_pipes_and_safety_valve.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote077_telescope_brass_astronomical_refractor_on_rotating_tripod_mount": {
      "id": "prop_lote077_telescope_brass_astronomical_refractor_on_rotating_tripod_mount",
      "name": "Telescope brass astronomical refractor on rotating tripod mount",
      "theme": "Oficina Gnomica & Engenharia 1",
      "full_prompt": "Telescope brass astronomical refractor on rotating tripod mount, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 77,
      "image_url": "/assets/props/lote_077/telescope_brass_astronomical_refractor_on_rotating_tripod_mount.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote077_gnome_drafting_drafting_desk_with_blue_blueprint_schematics": {
      "id": "prop_lote077_gnome_drafting_drafting_desk_with_blue_blueprint_schematics",
      "name": "Gnome drafting drafting desk with blue blueprint schematics",
      "theme": "Oficina Gnomica & Engenharia 1",
      "full_prompt": "Gnome drafting drafting desk with blue blueprint schematics, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 77,
      "image_url": "/assets/props/lote_077/gnome_drafting_drafting_desk_with_blue_blueprint_schematics.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote077_set_of_miniaturized_precision_watchmaker_tools_and_loupe_lens": {
      "id": "prop_lote077_set_of_miniaturized_precision_watchmaker_tools_and_loupe_lens",
      "name": "Set of miniaturized precision watchmaker tools and loupe lens",
      "theme": "Oficina Gnomica & Engenharia 1",
      "full_prompt": "Set of miniaturized precision watchmaker tools and loupe lens, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 77,
      "image_url": "/assets/props/lote_077/set_of_miniaturized_precision_watchmaker_tools_and_loupe_lens.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote077_crate_filled_with_interlocking_brass_and_steel_cogwheels": {
      "id": "prop_lote077_crate_filled_with_interlocking_brass_and_steel_cogwheels",
      "name": "Crate filled with interlocking brass and steel cogwheels",
      "theme": "Oficina Gnomica & Engenharia 1",
      "full_prompt": "Crate filled with interlocking brass and steel cogwheels, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 77,
      "image_url": "/assets/props/lote_077/crate_filled_with_interlocking_brass_and_steel_cogwheels.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote077_experimental_pedal_powered_ornithopter_flying_machine_frame": {
      "id": "prop_lote077_experimental_pedal_powered_ornithopter_flying_machine_frame",
      "name": "Experimental pedal-powered ornithopter flying machine frame",
      "theme": "Oficina Gnomica & Engenharia 1",
      "full_prompt": "Experimental pedal-powered ornithopter flying machine frame, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 77,
      "image_url": "/assets/props/lote_077/experimental_pedal_powered_ornithopter_flying_machine_frame.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote077_hand_cranked_dynamo_generator_sparking_blue_electric_sparks": {
      "id": "prop_lote077_hand_cranked_dynamo_generator_sparking_blue_electric_sparks",
      "name": "Hand-cranked dynamo generator sparking blue electric sparks",
      "theme": "Oficina Gnomica & Engenharia 1",
      "full_prompt": "Hand-cranked dynamo generator sparking blue electric sparks, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 77,
      "image_url": "/assets/props/lote_077/hand_cranked_dynamo_generator_sparking_blue_electric_sparks.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote078_pneumatic_message_tube_station_with_brass_canisters_on_rack": {
      "id": "prop_lote078_pneumatic_message_tube_station_with_brass_canisters_on_rack",
      "name": "Pneumatic message tube station with brass canisters on rack",
      "theme": "Oficina Gnomica & Engenharia 2",
      "full_prompt": "Pneumatic message tube station with brass canisters on rack, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 78,
      "image_url": "/assets/props/lote_078/pneumatic_message_tube_station_with_brass_canisters_on_rack.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote078_electric_tesla_coil_apparatus_discharging_miniature_lightning": {
      "id": "prop_lote078_electric_tesla_coil_apparatus_discharging_miniature_lightning",
      "name": "Electric Tesla coil apparatus discharging miniature lightning",
      "theme": "Oficina Gnomica & Engenharia 2",
      "full_prompt": "Electric Tesla coil apparatus discharging miniature lightning, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 78,
      "image_url": "/assets/props/lote_078/electric_tesla_coil_apparatus_discharging_miniature_lightning.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote078_chemical_mixing_rack_with_bubbling_colored_liquid_test_tubes": {
      "id": "prop_lote078_chemical_mixing_rack_with_bubbling_colored_liquid_test_tubes",
      "name": "Chemical mixing rack with bubbling colored liquid test tubes",
      "theme": "Oficina Gnomica & Engenharia 2",
      "full_prompt": "Chemical mixing rack with bubbling colored liquid test tubes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 78,
      "image_url": "/assets/props/lote_078/chemical_mixing_rack_with_bubbling_colored_liquid_test_tubes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote078_clockwork_alarm_automaton_with_brass_cymbals_and_hammer": {
      "id": "prop_lote078_clockwork_alarm_automaton_with_brass_cymbals_and_hammer",
      "name": "Clockwork alarm automaton with brass cymbals and hammer",
      "theme": "Oficina Gnomica & Engenharia 2",
      "full_prompt": "Clockwork alarm automaton with brass cymbals and hammer, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 78,
      "image_url": "/assets/props/lote_078/clockwork_alarm_automaton_with_brass_cymbals_and_hammer.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote078_steam_powered_piston_pump_chugging_rhythmically_on_pedestal": {
      "id": "prop_lote078_steam_powered_piston_pump_chugging_rhythmically_on_pedestal",
      "name": "Steam-powered piston pump chugging rhythmically on pedestal",
      "theme": "Oficina Gnomica & Engenharia 2",
      "full_prompt": "Steam-powered piston pump chugging rhythmically on pedestal, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 78,
      "image_url": "/assets/props/lote_078/steam_powered_piston_pump_chugging_rhythmically_on_pedestal.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote078_rack_of_clockwork_winding_keys_of_various_hexagonal_sizes": {
      "id": "prop_lote078_rack_of_clockwork_winding_keys_of_various_hexagonal_sizes",
      "name": "Rack of clockwork winding keys of various hexagonal sizes",
      "theme": "Oficina Gnomica & Engenharia 2",
      "full_prompt": "Rack of clockwork winding keys of various hexagonal sizes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 78,
      "image_url": "/assets/props/lote_078/rack_of_clockwork_winding_keys_of_various_hexagonal_sizes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote078_gnome_inventors_rolltop_desk_littered_with_gear_springs_and_oilcans": {
      "id": "prop_lote078_gnome_inventors_rolltop_desk_littered_with_gear_springs_and_oilcans",
      "name": "Gnome inventors rolltop desk littered with gear springs and oilcans",
      "theme": "Oficina Gnomica & Engenharia 2",
      "full_prompt": "Gnome inventors rolltop desk littered with gear springs and oilcans, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 78,
      "image_url": "/assets/props/lote_078/gnome_inventors_rolltop_desk_littered_with_gear_springs_and_oilcans.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote078_mechanical_calculator_arithmometer_brass_counting_cylinder_machine": {
      "id": "prop_lote078_mechanical_calculator_arithmometer_brass_counting_cylinder_machine",
      "name": "Mechanical calculator Arithmometer brass counting cylinder machine",
      "theme": "Oficina Gnomica & Engenharia 2",
      "full_prompt": "Mechanical calculator Arithmometer brass counting cylinder machine, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 78,
      "image_url": "/assets/props/lote_078/mechanical_calculator_arithmometer_brass_counting_cylinder_machine.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote078_self_propelled_steam_driven_cleaning_scrubber_automaton": {
      "id": "prop_lote078_self_propelled_steam_driven_cleaning_scrubber_automaton",
      "name": "Self-propelled steam-driven cleaning scrubber automaton",
      "theme": "Oficina Gnomica & Engenharia 2",
      "full_prompt": "Self-propelled steam-driven cleaning scrubber automaton, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 78,
      "image_url": "/assets/props/lote_078/self_propelled_steam_driven_cleaning_scrubber_automaton.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote079_heavy_wooden_trebuchet_siege_engine_with_counterweight_cradle": {
      "id": "prop_lote079_heavy_wooden_trebuchet_siege_engine_with_counterweight_cradle",
      "name": "Heavy wooden trebuchet siege engine with counterweight cradle",
      "theme": "Cerco, Artilharia & Fortificacao 1",
      "full_prompt": "Heavy wooden trebuchet siege engine with counterweight cradle, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 79,
      "image_url": "/assets/props/lote_079/heavy_wooden_trebuchet_siege_engine_with_counterweight_cradle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote079_wooden_siege_tower_ramp_platform_with_lowered_assault_bridge": {
      "id": "prop_lote079_wooden_siege_tower_ramp_platform_with_lowered_assault_bridge",
      "name": "Wooden siege tower ramp platform with lowered assault bridge",
      "theme": "Cerco, Artilharia & Fortificacao 1",
      "full_prompt": "Wooden siege tower ramp platform with lowered assault bridge, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 79,
      "image_url": "/assets/props/lote_079/wooden_siege_tower_ramp_platform_with_lowered_assault_bridge.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote079_heavy_wheeled_battering_ram_with_iron_ram_head_and_roof_shelter": {
      "id": "prop_lote079_heavy_wheeled_battering_ram_with_iron_ram_head_and_roof_shelter",
      "name": "Heavy wheeled battering ram with iron ram head and roof shelter",
      "theme": "Cerco, Artilharia & Fortificacao 1",
      "full_prompt": "Heavy wheeled battering ram with iron ram head and roof shelter, flat architectural plan view of upper surface spread on floor",
      "lote": 79,
      "image_url": "/assets/props/lote_079/heavy_wheeled_battering_ram_with_iron_ram_head_and_roof_shelter.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote079_torsion_catapult_on_wooden_chassis_with_tension_rope_bundles": {
      "id": "prop_lote079_torsion_catapult_on_wooden_chassis_with_tension_rope_bundles",
      "name": "Torsion catapult on wooden chassis with tension rope bundles",
      "theme": "Cerco, Artilharia & Fortificacao 1",
      "full_prompt": "Torsion catapult on wooden chassis with tension rope bundles, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 79,
      "image_url": "/assets/props/lote_079/torsion_catapult_on_wooden_chassis_with_tension_rope_bundles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote079_cast_bronze_fortress_cannon_mounted_on_heavy_siege_carriage": {
      "id": "prop_lote079_cast_bronze_fortress_cannon_mounted_on_heavy_siege_carriage",
      "name": "Cast bronze fortress cannon mounted on heavy siege carriage",
      "theme": "Cerco, Artilharia & Fortificacao 1",
      "full_prompt": "Cast bronze fortress cannon mounted on heavy siege carriage, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 79,
      "image_url": "/assets/props/lote_079/cast_bronze_fortress_cannon_mounted_on_heavy_siege_carriage.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote079_multi_barrel_volley_gun_organ_gun_with_eight_iron_barrels": {
      "id": "prop_lote079_multi_barrel_volley_gun_organ_gun_with_eight_iron_barrels",
      "name": "Multi-barrel volley gun organ gun with eight iron barrels",
      "theme": "Cerco, Artilharia & Fortificacao 1",
      "full_prompt": "Multi-barrel volley gun organ gun with eight iron barrels, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 79,
      "image_url": "/assets/props/lote_079/multi_barrel_volley_gun_organ_gun_with_eight_iron_barrels.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote079_wooden_caltrop_scatter_spikes_covering_stone_defense_area": {
      "id": "prop_lote079_wooden_caltrop_scatter_spikes_covering_stone_defense_area",
      "name": "Wooden caltrop scatter spikes covering stone defense area",
      "theme": "Cerco, Artilharia & Fortificacao 1",
      "full_prompt": "Wooden caltrop scatter spikes covering stone defense area, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 79,
      "image_url": "/assets/props/lote_079/wooden_caltrop_scatter_spikes_covering_stone_defense_area.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote079_cheval_de_frise_defensive_wooden_hurdle_with_crossed_pikes": {
      "id": "prop_lote079_cheval_de_frise_defensive_wooden_hurdle_with_crossed_pikes",
      "name": "Cheval de frise defensive wooden hurdle with crossed pikes",
      "theme": "Cerco, Artilharia & Fortificacao 1",
      "full_prompt": "Cheval de frise defensive wooden hurdle with crossed pikes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 79,
      "image_url": "/assets/props/lote_079/cheval_de_frise_defensive_wooden_hurdle_with_crossed_pikes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote079_wicker_gabion_basket_filled_with_stones_for_archer_parapet": {
      "id": "prop_lote079_wicker_gabion_basket_filled_with_stones_for_archer_parapet",
      "name": "Wicker gabion basket filled with stones for archer parapet",
      "theme": "Cerco, Artilharia & Fortificacao 1",
      "full_prompt": "Wicker gabion basket filled with stones for archer parapet, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 79,
      "image_url": "/assets/props/lote_079/wicker_gabion_basket_filled_with_stones_for_archer_parapet.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote080_barrel_of_burning_black_pitch_for_pouring_from_castle_walls": {
      "id": "prop_lote080_barrel_of_burning_black_pitch_for_pouring_from_castle_walls",
      "name": "Barrel of burning black pitch for pouring from castle walls",
      "theme": "Cerco, Artilharia & Fortificacao 2",
      "full_prompt": "Barrel of burning black pitch for pouring from castle walls, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 80,
      "image_url": "/assets/props/lote_080/barrel_of_burning_black_pitch_for_pouring_from_castle_walls.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote080_cast_iron_cauldron_of_boiling_water_on_charcoal_hearth": {
      "id": "prop_lote080_cast_iron_cauldron_of_boiling_water_on_charcoal_hearth",
      "name": "Cast iron cauldron of boiling water on charcoal hearth",
      "theme": "Cerco, Artilharia & Fortificacao 2",
      "full_prompt": "Cast iron cauldron of boiling water on charcoal hearth, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 80,
      "image_url": "/assets/props/lote_080/cast_iron_cauldron_of_boiling_water_on_charcoal_hearth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote080_stack_of_heavy_stone_siege_boulders_ready_for_trebuchet": {
      "id": "prop_lote080_stack_of_heavy_stone_siege_boulders_ready_for_trebuchet",
      "name": "Stack of heavy stone siege boulders ready for trebuchet",
      "theme": "Cerco, Artilharia & Fortificacao 2",
      "full_prompt": "Stack of heavy stone siege boulders ready for trebuchet, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 80,
      "image_url": "/assets/props/lote_080/stack_of_heavy_stone_siege_boulders_ready_for_trebuchet.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote080_archers_mantlet_large_wooden_pavise_shield_standing_on_ground": {
      "id": "prop_lote080_archers_mantlet_large_wooden_pavise_shield_standing_on_ground",
      "name": "Archers mantlet large wooden pavise shield standing on ground",
      "theme": "Cerco, Artilharia & Fortificacao 2",
      "full_prompt": "Archers mantlet large wooden pavise shield standing on ground, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 80,
      "image_url": "/assets/props/lote_080/archers_mantlet_large_wooden_pavise_shield_standing_on_ground.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote080_rope_ladder_with_iron_grappling_hooks_for_climbing_battlements": {
      "id": "prop_lote080_rope_ladder_with_iron_grappling_hooks_for_climbing_battlements",
      "name": "Rope ladder with iron grappling hooks for climbing battlements",
      "theme": "Cerco, Artilharia & Fortificacao 2",
      "full_prompt": "Rope ladder with iron grappling hooks for climbing battlements, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 80,
      "image_url": "/assets/props/lote_080/rope_ladder_with_iron_grappling_hooks_for_climbing_battlements.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote080_wooden_palisade_wall_section_with_pointed_sharpened_stakes": {
      "id": "prop_lote080_wooden_palisade_wall_section_with_pointed_sharpened_stakes",
      "name": "Wooden palisade wall section with pointed sharpened stakes",
      "theme": "Cerco, Artilharia & Fortificacao 2",
      "full_prompt": "Wooden palisade wall section with pointed sharpened stakes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 80,
      "image_url": "/assets/props/lote_080/wooden_palisade_wall_section_with_pointed_sharpened_stakes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote080_ditch_pit_filled_with_sharpened_bamboo_stakes_at_bottom": {
      "id": "prop_lote080_ditch_pit_filled_with_sharpened_bamboo_stakes_at_bottom",
      "name": "Ditch pit filled with sharpened bamboo stakes at bottom",
      "theme": "Cerco, Artilharia & Fortificacao 2",
      "full_prompt": "Ditch pit filled with sharpened bamboo stakes at bottom, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 80,
      "image_url": "/assets/props/lote_080/ditch_pit_filled_with_sharpened_bamboo_stakes_at_bottom.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote080_explosive_powder_petard_mine_attached_to_wooden_beam": {
      "id": "prop_lote080_explosive_powder_petard_mine_attached_to_wooden_beam",
      "name": "Explosive powder petard mine attached to wooden beam",
      "theme": "Cerco, Artilharia & Fortificacao 2",
      "full_prompt": "Explosive powder petard mine attached to wooden beam, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 80,
      "image_url": "/assets/props/lote_080/explosive_powder_petard_mine_attached_to_wooden_beam.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote080_heavy_iron_portcullis_winch_wheel_with_locking_ratchet_pawl": {
      "id": "prop_lote080_heavy_iron_portcullis_winch_wheel_with_locking_ratchet_pawl",
      "name": "Heavy iron portcullis winch wheel with locking ratchet pawl",
      "theme": "Cerco, Artilharia & Fortificacao 2",
      "full_prompt": "Heavy iron portcullis winch wheel with locking ratchet pawl, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 80,
      "image_url": "/assets/props/lote_080/heavy_iron_portcullis_winch_wheel_with_locking_ratchet_pawl.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote081_massive_copper_alembic_still_for_brewing_potent_elixirs": {
      "id": "prop_lote081_massive_copper_alembic_still_for_brewing_potent_elixirs",
      "name": "Massive copper alembic still for brewing potent elixirs",
      "theme": "Alquimia & Destilaria Fantastica 1",
      "full_prompt": "Massive copper alembic still for brewing potent elixirs, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 81,
      "image_url": "/assets/props/lote_081/massive_copper_alembic_still_for_brewing_potent_elixirs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote081_herb_drying_rack_hanging_bundles_of_belladonna": {
      "id": "prop_lote081_herb_drying_rack_hanging_bundles_of_belladonna",
      "name": "Herb drying rack hanging bundles of belladonna",
      "theme": "Alquimia & Destilaria Fantastica 1",
      "full_prompt": "Herb drying rack hanging bundles of belladonna, wolfsbane and sage, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 81,
      "image_url": "/assets/props/lote_081/herb_drying_rack_hanging_bundles_of_belladonna.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote081_potion_bottle_display_rack_with_glowing_red": {
      "id": "prop_lote081_potion_bottle_display_rack_with_glowing_red",
      "name": "Potion bottle display rack with glowing red",
      "theme": "Alquimia & Destilaria Fantastica 1",
      "full_prompt": "Potion bottle display rack with glowing red, blue and green flasks, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 81,
      "image_url": "/assets/props/lote_081/potion_bottle_display_rack_with_glowing_red.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote081_large_wooden_barrel_of_potent_dwarven_mushroom_whiskey": {
      "id": "prop_lote081_large_wooden_barrel_of_potent_dwarven_mushroom_whiskey",
      "name": "Large wooden barrel of potent dwarven mushroom whiskey",
      "theme": "Alquimia & Destilaria Fantastica 1",
      "full_prompt": "Large wooden barrel of potent dwarven mushroom whiskey, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 81,
      "image_url": "/assets/props/lote_081/large_wooden_barrel_of_potent_dwarven_mushroom_whiskey.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote081_crate_containing_12_corked_glass_potion_vials_packed_in_straw": {
      "id": "prop_lote081_crate_containing_12_corked_glass_potion_vials_packed_in_straw",
      "name": "Crate containing 12 corked glass potion vials packed in straw",
      "theme": "Alquimia & Destilaria Fantastica 1",
      "full_prompt": "Crate containing 12 corked glass potion vials packed in straw, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 81,
      "image_url": "/assets/props/lote_081/crate_containing_12_corked_glass_potion_vials_packed_in_straw.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote081_giant_glass_carboy_filled_with_glowing_restorative_elixir": {
      "id": "prop_lote081_giant_glass_carboy_filled_with_glowing_restorative_elixir",
      "name": "Giant glass carboy filled with glowing restorative elixir",
      "theme": "Alquimia & Destilaria Fantastica 1",
      "full_prompt": "Giant glass carboy filled with glowing restorative elixir, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 81,
      "image_url": "/assets/props/lote_081/giant_glass_carboy_filled_with_glowing_restorative_elixir.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote081_alchemical_centrifuging_apparatus_driven_by_hand_crank": {
      "id": "prop_lote081_alchemical_centrifuging_apparatus_driven_by_hand_crank",
      "name": "Alchemical centrifuging apparatus driven by hand crank",
      "theme": "Alquimia & Destilaria Fantastica 1",
      "full_prompt": "Alchemical centrifuging apparatus driven by hand crank, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 81,
      "image_url": "/assets/props/lote_081/alchemical_centrifuging_apparatus_driven_by_hand_crank.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote081_lead_lined_crucible_for_purifying_mercury_and_sulfur_fumes": {
      "id": "prop_lote081_lead_lined_crucible_for_purifying_mercury_and_sulfur_fumes",
      "name": "Lead-lined crucible for purifying mercury and sulfur fumes",
      "theme": "Alquimia & Destilaria Fantastica 1",
      "full_prompt": "Lead-lined crucible for purifying mercury and sulfur fumes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 81,
      "image_url": "/assets/props/lote_081/lead_lined_crucible_for_purifying_mercury_and_sulfur_fumes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote081_rack_of_empty_crystal_potion_bottles_waiting_to_be_filled": {
      "id": "prop_lote081_rack_of_empty_crystal_potion_bottles_waiting_to_be_filled",
      "name": "Rack of empty crystal potion bottles waiting to be filled",
      "theme": "Alquimia & Destilaria Fantastica 1",
      "full_prompt": "Rack of empty crystal potion bottles waiting to be filled, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 81,
      "image_url": "/assets/props/lote_081/rack_of_empty_crystal_potion_bottles_waiting_to_be_filled.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote082_press_machine_for_extracting_essential_oils_from_exotic_flowers": {
      "id": "prop_lote082_press_machine_for_extracting_essential_oils_from_exotic_flowers",
      "name": "Press machine for extracting essential oils from exotic flowers",
      "theme": "Alquimia & Destilaria Fantastica 2",
      "full_prompt": "Press machine for extracting essential oils from exotic flowers, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 82,
      "image_url": "/assets/props/lote_082/press_machine_for_extracting_essential_oils_from_exotic_flowers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote082_large_glass_vat_fermenting_glowing_bioluminescent_yeast": {
      "id": "prop_lote082_large_glass_vat_fermenting_glowing_bioluminescent_yeast",
      "name": "Large glass vat fermenting glowing bioluminescent yeast",
      "theme": "Alquimia & Destilaria Fantastica 2",
      "full_prompt": "Large glass vat fermenting glowing bioluminescent yeast, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 82,
      "image_url": "/assets/props/lote_082/large_glass_vat_fermenting_glowing_bioluminescent_yeast.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote082_potion_brewing_cauldron_with_flame_heat_spreader_plate": {
      "id": "prop_lote082_potion_brewing_cauldron_with_flame_heat_spreader_plate",
      "name": "Potion brewing cauldron with flame heat spreader plate",
      "theme": "Alquimia & Destilaria Fantastica 2",
      "full_prompt": "Potion brewing cauldron with flame heat spreader plate, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 82,
      "image_url": "/assets/props/lote_082/potion_brewing_cauldron_with_flame_heat_spreader_plate.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote082_herbalists_wooden_cutting_board_with_crescent_chopping_blade": {
      "id": "prop_lote082_herbalists_wooden_cutting_board_with_crescent_chopping_blade",
      "name": "Herbalists wooden cutting board with crescent chopping blade",
      "theme": "Alquimia & Destilaria Fantastica 2",
      "full_prompt": "Herbalists wooden cutting board with crescent chopping blade, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 82,
      "image_url": "/assets/props/lote_082/herbalists_wooden_cutting_board_with_crescent_chopping_blade.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote082_cabinet_containing_dried_poisonous_toad_skins_and_snake_fangs": {
      "id": "prop_lote082_cabinet_containing_dried_poisonous_toad_skins_and_snake_fangs",
      "name": "Cabinet containing dried poisonous toad skins and snake fangs",
      "theme": "Alquimia & Destilaria Fantastica 2",
      "full_prompt": "Cabinet containing dried poisonous toad skins and snake fangs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 82,
      "image_url": "/assets/props/lote_082/cabinet_containing_dried_poisonous_toad_skins_and_snake_fangs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote082_mortar_and_pestle_carved_from_jade_grinding_dragon_scales": {
      "id": "prop_lote082_mortar_and_pestle_carved_from_jade_grinding_dragon_scales",
      "name": "Mortar and pestle carved from jade grinding dragon scales",
      "theme": "Alquimia & Destilaria Fantastica 2",
      "full_prompt": "Mortar and pestle carved from jade grinding dragon scales, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 82,
      "image_url": "/assets/props/lote_082/mortar_and_pestle_carved_from_jade_grinding_dragon_scales.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote082_funnel_rack_brass_funnels_for_decanting_potions_cleanly": {
      "id": "prop_lote082_funnel_rack_brass_funnels_for_decanting_potions_cleanly",
      "name": "Funnel rack brass funnels for decanting potions cleanly",
      "theme": "Alquimia & Destilaria Fantastica 2",
      "full_prompt": "Funnel rack brass funnels for decanting potions cleanly, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 82,
      "image_url": "/assets/props/lote_082/funnel_rack_brass_funnels_for_decanting_potions_cleanly.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote082_labeling_desk_with_tiny_parchment_tags": {
      "id": "prop_lote082_labeling_desk_with_tiny_parchment_tags",
      "name": "Labeling desk with tiny parchment tags",
      "theme": "Alquimia & Destilaria Fantastica 2",
      "full_prompt": "Labeling desk with tiny parchment tags, inkpot and wax string, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 82,
      "image_url": "/assets/props/lote_082/labeling_desk_with_tiny_parchment_tags.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote082_broken_potion_flask_puddle_releasing_colorful_hallucinogenic_smoke": {
      "id": "prop_lote082_broken_potion_flask_puddle_releasing_colorful_hallucinogenic_smoke",
      "name": "Broken potion flask puddle releasing colorful hallucinogenic smoke",
      "theme": "Alquimia & Destilaria Fantastica 2",
      "full_prompt": "Broken potion flask puddle releasing colorful hallucinogenic smoke, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 82,
      "image_url": "/assets/props/lote_082/broken_potion_flask_puddle_releasing_colorful_hallucinogenic_smoke.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote083_airship_wooden_helm_steering_wheel_with_compass_and_altimeter": {
      "id": "prop_lote083_airship_wooden_helm_steering_wheel_with_compass_and_altimeter",
      "name": "Airship wooden helm steering wheel with compass and altimeter",
      "theme": "Dirigivel & Navegacao Aerea 1",
      "full_prompt": "Airship wooden helm steering wheel with compass and altimeter, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 83,
      "image_url": "/assets/props/lote_083/airship_wooden_helm_steering_wheel_with_compass_and_altimeter.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote083_airship_boiler_engine_brass_furnace_with_steam_pistons": {
      "id": "prop_lote083_airship_boiler_engine_brass_furnace_with_steam_pistons",
      "name": "Airship boiler engine brass furnace with steam pistons",
      "theme": "Dirigivel & Navegacao Aerea 1",
      "full_prompt": "Airship boiler engine brass furnace with steam pistons, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 83,
      "image_url": "/assets/props/lote_083/airship_boiler_engine_brass_furnace_with_steam_pistons.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote083_airship_gas_valve_release_lever_on_heavy_pipe_assembly": {
      "id": "prop_lote083_airship_gas_valve_release_lever_on_heavy_pipe_assembly",
      "name": "Airship gas valve release lever on heavy pipe assembly",
      "theme": "Dirigivel & Navegacao Aerea 1",
      "full_prompt": "Airship gas valve release lever on heavy pipe assembly, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 83,
      "image_url": "/assets/props/lote_083/airship_gas_valve_release_lever_on_heavy_pipe_assembly.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote083_airship_cargo_crate_lashed_securely_to_deck_with_canvas_straps": {
      "id": "prop_lote083_airship_cargo_crate_lashed_securely_to_deck_with_canvas_straps",
      "name": "Airship cargo crate lashed securely to deck with canvas straps",
      "theme": "Dirigivel & Navegacao Aerea 1",
      "full_prompt": "Airship cargo crate lashed securely to deck with canvas straps, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 83,
      "image_url": "/assets/props/lote_083/airship_cargo_crate_lashed_securely_to_deck_with_canvas_straps.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote083_observation_brass_swivel_chair_with_mounted_spyglass_binoculars": {
      "id": "prop_lote083_observation_brass_swivel_chair_with_mounted_spyglass_binoculars",
      "name": "Observation brass swivel chair with mounted spyglass binoculars",
      "theme": "Dirigivel & Navegacao Aerea 1",
      "full_prompt": "Observation brass swivel chair with mounted spyglass binoculars, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 83,
      "image_url": "/assets/props/lote_083/observation_brass_swivel_chair_with_mounted_spyglass_binoculars.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote083_aviation_chart_table_with_wind_currents_and_altitude_map": {
      "id": "prop_lote083_aviation_chart_table_with_wind_currents_and_altitude_map",
      "name": "Aviation chart table with wind currents and altitude map",
      "theme": "Dirigivel & Navegacao Aerea 1",
      "full_prompt": "Aviation chart table with wind currents and altitude map, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 83,
      "image_url": "/assets/props/lote_083/aviation_chart_table_with_wind_currents_and_altitude_map.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote083_emergency_feather_fall_parachute_backpacks_on_bulkhead_rack": {
      "id": "prop_lote083_emergency_feather_fall_parachute_backpacks_on_bulkhead_rack",
      "name": "Emergency feather-fall parachute backpacks on bulkhead rack",
      "theme": "Dirigivel & Navegacao Aerea 1",
      "full_prompt": "Emergency feather-fall parachute backpacks on bulkhead rack, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 83,
      "image_url": "/assets/props/lote_083/emergency_feather_fall_parachute_backpacks_on_bulkhead_rack.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote083_signal_lantern_searchlight_brass_casing_with_shutter_louvers": {
      "id": "prop_lote083_signal_lantern_searchlight_brass_casing_with_shutter_louvers",
      "name": "Signal lantern searchlight brass casing with shutter louvers",
      "theme": "Dirigivel & Navegacao Aerea 1",
      "full_prompt": "Signal lantern searchlight brass casing with shutter louvers, circular top rim and top center flame circle seen strictly from above",
      "lote": 83,
      "image_url": "/assets/props/lote_083/signal_lantern_searchlight_brass_casing_with_shutter_louvers.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote083_airship_mooring_rope_mast_tether_with_heavy_iron_ring": {
      "id": "prop_lote083_airship_mooring_rope_mast_tether_with_heavy_iron_ring",
      "name": "Airship mooring rope mast tether with heavy iron ring",
      "theme": "Dirigivel & Navegacao Aerea 1",
      "full_prompt": "Airship mooring rope mast tether with heavy iron ring, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 83,
      "image_url": "/assets/props/lote_083/airship_mooring_rope_mast_tether_with_heavy_iron_ring.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote084_harpoon_gun_swivel_ballista_mounted_on_airship_bow_rail": {
      "id": "prop_lote084_harpoon_gun_swivel_ballista_mounted_on_airship_bow_rail",
      "name": "Harpoon gun swivel ballista mounted on airship bow rail",
      "theme": "Dirigivel & Navegacao Aerea 2",
      "full_prompt": "Harpoon gun swivel ballista mounted on airship bow rail, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 84,
      "image_url": "/assets/props/lote_084/harpoon_gun_swivel_ballista_mounted_on_airship_bow_rail.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote084_propeller_wooden_twin_blade_airscrew_on_brass_axle_mount": {
      "id": "prop_lote084_propeller_wooden_twin_blade_airscrew_on_brass_axle_mount",
      "name": "Propeller wooden twin-blade airscrew on brass axle mount",
      "theme": "Dirigivel & Navegacao Aerea 2",
      "full_prompt": "Propeller wooden twin-blade airscrew on brass axle mount, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 84,
      "image_url": "/assets/props/lote_084/propeller_wooden_twin_blade_airscrew_on_brass_axle_mount.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote084_barometer_and_anemoscope_wind_speed_gauge_on_mahogany_post": {
      "id": "prop_lote084_barometer_and_anemoscope_wind_speed_gauge_on_mahogany_post",
      "name": "Barometer and anemoscope wind speed gauge on mahogany post",
      "theme": "Dirigivel & Navegacao Aerea 2",
      "full_prompt": "Barometer and anemoscope wind speed gauge on mahogany post, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 84,
      "image_url": "/assets/props/lote_084/barometer_and_anemoscope_wind_speed_gauge_on_mahogany_post.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote084_canvas_repair_kit_with_sailcloth_bolts": {
      "id": "prop_lote084_canvas_repair_kit_with_sailcloth_bolts",
      "name": "Canvas repair kit with sailcloth bolts",
      "theme": "Dirigivel & Navegacao Aerea 2",
      "full_prompt": "Canvas repair kit with sailcloth bolts, needles and beeswax, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 84,
      "image_url": "/assets/props/lote_084/canvas_repair_kit_with_sailcloth_bolts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote084_passenger_deck_cane_wicker_lounge_chair_with_wool_throw": {
      "id": "prop_lote084_passenger_deck_cane_wicker_lounge_chair_with_wool_throw",
      "name": "Passenger deck cane wicker lounge chair with wool throw",
      "theme": "Dirigivel & Navegacao Aerea 2",
      "full_prompt": "Passenger deck cane wicker lounge chair with wool throw, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 84,
      "image_url": "/assets/props/lote_084/passenger_deck_cane_wicker_lounge_chair_with_wool_throw.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote084_airship_anchor_grappling_anchor_light_steel_with_long_cable": {
      "id": "prop_lote084_airship_anchor_grappling_anchor_light_steel_with_long_cable",
      "name": "Airship anchor grappling anchor light steel with long cable",
      "theme": "Dirigivel & Navegacao Aerea 2",
      "full_prompt": "Airship anchor grappling anchor light steel with long cable, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 84,
      "image_url": "/assets/props/lote_084/airship_anchor_grappling_anchor_light_steel_with_long_cable.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote084_emergency_sand_ballast_bags_stacked_three_high_on_deck": {
      "id": "prop_lote084_emergency_sand_ballast_bags_stacked_three_high_on_deck",
      "name": "Emergency sand ballast bags stacked three high on deck",
      "theme": "Dirigivel & Navegacao Aerea 2",
      "full_prompt": "Emergency sand ballast bags stacked three high on deck, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 84,
      "image_url": "/assets/props/lote_084/emergency_sand_ballast_bags_stacked_three_high_on_deck.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote084_speaking_tube_communication_horn_leading_to_engine_room": {
      "id": "prop_lote084_speaking_tube_communication_horn_leading_to_engine_room",
      "name": "Speaking tube communication horn leading to engine room",
      "theme": "Dirigivel & Navegacao Aerea 2",
      "full_prompt": "Speaking tube communication horn leading to engine room, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 84,
      "image_url": "/assets/props/lote_084/speaking_tube_communication_horn_leading_to_engine_room.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote084_skyship_deck_hatch_opening_downward_with_brass_safety_rails": {
      "id": "prop_lote084_skyship_deck_hatch_opening_downward_with_brass_safety_rails",
      "name": "Skyship deck hatch opening downward with brass safety rails",
      "theme": "Dirigivel & Navegacao Aerea 2",
      "full_prompt": "Skyship deck hatch opening downward with brass safety rails, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 84,
      "image_url": "/assets/props/lote_084/skyship_deck_hatch_opening_downward_with_brass_safety_rails.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote085_carved_stone_guardian_shishi_lion_foo_dog_statue": {
      "id": "prop_lote085_carved_stone_guardian_shishi_lion_foo_dog_statue",
      "name": "Carved stone guardian Shishi lion Foo dog statue",
      "theme": "Ruinas Orientais & Pagodes 1",
      "full_prompt": "Carved stone guardian Shishi lion Foo dog statue, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 85,
      "image_url": "/assets/props/lote_085/carved_stone_guardian_shishi_lion_foo_dog_statue.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote085_red_lacquered_wooden_torii_gate_entrance_archway": {
      "id": "prop_lote085_red_lacquered_wooden_torii_gate_entrance_archway",
      "name": "Red lacquered wooden Torii gate entrance archway",
      "theme": "Ruinas Orientais & Pagodes 1",
      "full_prompt": "Red lacquered wooden Torii gate entrance archway, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 85,
      "image_url": "/assets/props/lote_085/red_lacquered_wooden_torii_gate_entrance_archway.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote085_japanese_stone_garden_lantern_toro_with_carved_pagoda_roof": {
      "id": "prop_lote085_japanese_stone_garden_lantern_toro_with_carved_pagoda_roof",
      "name": "Japanese stone garden lantern Toro with carved pagoda roof",
      "theme": "Ruinas Orientais & Pagodes 1",
      "full_prompt": "Japanese stone garden lantern Toro with carved pagoda roof, circular top rim and top center flame circle seen strictly from above",
      "lote": 85,
      "image_url": "/assets/props/lote_085/japanese_stone_garden_lantern_toro_with_carved_pagoda_roof.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote085_bamboo_water_spout_fountain_shishi_odoshi_clacking_on_rock": {
      "id": "prop_lote085_bamboo_water_spout_fountain_shishi_odoshi_clacking_on_rock",
      "name": "Bamboo water spout fountain Shishi-odoshi clacking on rock",
      "theme": "Ruinas Orientais & Pagodes 1",
      "full_prompt": "Bamboo water spout fountain Shishi-odoshi clacking on rock, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 85,
      "image_url": "/assets/props/lote_085/bamboo_water_spout_fountain_shishi_odoshi_clacking_on_rock.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote085_raked_white_sand_zen_garden_with_moss_covered_natural_boulders": {
      "id": "prop_lote085_raked_white_sand_zen_garden_with_moss_covered_natural_boulders",
      "name": "Raked white sand Zen garden with moss-covered natural boulders",
      "theme": "Ruinas Orientais & Pagodes 1",
      "full_prompt": "Raked white sand Zen garden with moss-covered natural boulders, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 85,
      "image_url": "/assets/props/lote_085/raked_white_sand_zen_garden_with_moss_covered_natural_boulders.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote085_cherry_blossom_bonsai_tree_blooming_pink_on_cedar_pedestal": {
      "id": "prop_lote085_cherry_blossom_bonsai_tree_blooming_pink_on_cedar_pedestal",
      "name": "Cherry blossom bonsai tree blooming pink on cedar pedestal",
      "theme": "Ruinas Orientais & Pagodes 1",
      "full_prompt": "Cherry blossom bonsai tree blooming pink on cedar pedestal, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 85,
      "image_url": "/assets/props/lote_085/cherry_blossom_bonsai_tree_blooming_pink_on_cedar_pedestal.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote085_tatami_straw_floor_mat_arrangement_with_red_border_cloth": {
      "id": "prop_lote085_tatami_straw_floor_mat_arrangement_with_red_border_cloth",
      "name": "Tatami straw floor mat arrangement with red border cloth",
      "theme": "Ruinas Orientais & Pagodes 1",
      "full_prompt": "Tatami straw floor mat arrangement with red border cloth, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 85,
      "image_url": "/assets/props/lote_085/tatami_straw_floor_mat_arrangement_with_red_border_cloth.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote085_low_lacquered_wooden_tea_ceremony_table_with_teapot_and_bowls": {
      "id": "prop_lote085_low_lacquered_wooden_tea_ceremony_table_with_teapot_and_bowls",
      "name": "Low lacquered wooden tea ceremony table with teapot and bowls",
      "theme": "Ruinas Orientais & Pagodes 1",
      "full_prompt": "Low lacquered wooden tea ceremony table with teapot and bowls, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 85,
      "image_url": "/assets/props/lote_085/low_lacquered_wooden_tea_ceremony_table_with_teapot_and_bowls.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote085_shoji_paper_sliding_door_screen_panel_frame": {
      "id": "prop_lote085_shoji_paper_sliding_door_screen_panel_frame",
      "name": "Shoji paper sliding door screen panel frame",
      "theme": "Ruinas Orientais & Pagodes 1",
      "full_prompt": "Shoji paper sliding door screen panel frame, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 85,
      "image_url": "/assets/props/lote_085/shoji_paper_sliding_door_screen_panel_frame.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote086_weapon_stand_holding_a_matched_katana_and_wakizashi_in_scabbards": {
      "id": "prop_lote086_weapon_stand_holding_a_matched_katana_and_wakizashi_in_scabbards",
      "name": "Weapon stand holding a matched katana and wakizashi in scabbards",
      "theme": "Ruinas Orientais & Pagodes 2",
      "full_prompt": "Weapon stand holding a matched katana and wakizashi in scabbards, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 86,
      "image_url": "/assets/props/lote_086/weapon_stand_holding_a_matched_katana_and_wakizashi_in_scabbards.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote086_samurai_suit_of_lacquered_plate_and_cord_armor_on_stand": {
      "id": "prop_lote086_samurai_suit_of_lacquered_plate_and_cord_armor_on_stand",
      "name": "Samurai suit of lacquered plate and cord armor on stand",
      "theme": "Ruinas Orientais & Pagodes 2",
      "full_prompt": "Samurai suit of lacquered plate and cord armor on stand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 86,
      "image_url": "/assets/props/lote_086/samurai_suit_of_lacquered_plate_and_cord_armor_on_stand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote086_giant_temple_bronze_bell_hanging_from_heavy_timber_crossbeam": {
      "id": "prop_lote086_giant_temple_bronze_bell_hanging_from_heavy_timber_crossbeam",
      "name": "Giant temple bronze bell hanging from heavy timber crossbeam",
      "theme": "Ruinas Orientais & Pagodes 2",
      "full_prompt": "Giant temple bronze bell hanging from heavy timber crossbeam, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 86,
      "image_url": "/assets/props/lote_086/giant_temple_bronze_bell_hanging_from_heavy_timber_crossbeam.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote086_large_wooden_drum_taiko_drum_on_curved_wooden_stand_with_bachi": {
      "id": "prop_lote086_large_wooden_drum_taiko_drum_on_curved_wooden_stand_with_bachi",
      "name": "Large wooden drum Taiko drum on curved wooden stand with bachi",
      "theme": "Ruinas Orientais & Pagodes 2",
      "full_prompt": "Large wooden drum Taiko drum on curved wooden stand with bachi, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 86,
      "image_url": "/assets/props/lote_086/large_wooden_drum_taiko_drum_on_curved_wooden_stand_with_bachi.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote086_incense_altar_bowl_filled_with_sand_and_smoking_joss_sticks": {
      "id": "prop_lote086_incense_altar_bowl_filled_with_sand_and_smoking_joss_sticks",
      "name": "Incense altar bowl filled with sand and smoking joss sticks",
      "theme": "Ruinas Orientais & Pagodes 2",
      "full_prompt": "Incense altar bowl filled with sand and smoking joss sticks, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 86,
      "image_url": "/assets/props/lote_086/incense_altar_bowl_filled_with_sand_and_smoking_joss_sticks.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote086_silk_wall_scroll_hanging_painted_with_ink_tiger_in_bamboo": {
      "id": "prop_lote086_silk_wall_scroll_hanging_painted_with_ink_tiger_in_bamboo",
      "name": "Silk wall scroll hanging painted with ink tiger in bamboo",
      "theme": "Ruinas Orientais & Pagodes 2",
      "full_prompt": "Silk wall scroll hanging painted with ink tiger in bamboo, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 86,
      "image_url": "/assets/props/lote_086/silk_wall_scroll_hanging_painted_with_ink_tiger_in_bamboo.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote086_red_bridge_arched_wooden_garden_bridge_across_koi_pond": {
      "id": "prop_lote086_red_bridge_arched_wooden_garden_bridge_across_koi_pond",
      "name": "Red bridge arched wooden garden bridge across koi pond",
      "theme": "Ruinas Orientais & Pagodes 2",
      "full_prompt": "Red bridge arched wooden garden bridge across koi pond, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 86,
      "image_url": "/assets/props/lote_086/red_bridge_arched_wooden_garden_bridge_across_koi_pond.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote086_koi_pond_clear_water_with_colorful_swimming_carp_and_water_lilies": {
      "id": "prop_lote086_koi_pond_clear_water_with_colorful_swimming_carp_and_water_lilies",
      "name": "Koi pond clear water with colorful swimming carp and water lilies",
      "theme": "Ruinas Orientais & Pagodes 2",
      "full_prompt": "Koi pond clear water with colorful swimming carp and water lilies, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 86,
      "image_url": "/assets/props/lote_086/koi_pond_clear_water_with_colorful_swimming_carp_and_water_lilies.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote086_pagoda_roof_corner_curved_eaves_with_brass_wind_chimes": {
      "id": "prop_lote086_pagoda_roof_corner_curved_eaves_with_brass_wind_chimes",
      "name": "Pagoda roof corner curved eaves with brass wind chimes",
      "theme": "Ruinas Orientais & Pagodes 2",
      "full_prompt": "Pagoda roof corner curved eaves with brass wind chimes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 86,
      "image_url": "/assets/props/lote_086/pagoda_roof_corner_curved_eaves_with_brass_wind_chimes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote087_viking_longhouse_central_hearth_stone_trench_with_burning_fire": {
      "id": "prop_lote087_viking_longhouse_central_hearth_stone_trench_with_burning_fire",
      "name": "Viking longhouse central hearth stone trench with burning fire",
      "theme": "Vila Viking & Nordica 1",
      "full_prompt": "Viking longhouse central hearth stone trench with burning fire, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 87,
      "image_url": "/assets/props/lote_087/viking_longhouse_central_hearth_stone_trench_with_burning_fire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote087_jarls_carved_high_seat_wooden_chair_with_raven_armrests": {
      "id": "prop_lote087_jarls_carved_high_seat_wooden_chair_with_raven_armrests",
      "name": "Jarls carved high seat wooden chair with raven armrests",
      "theme": "Vila Viking & Nordica 1",
      "full_prompt": "Jarls carved high seat wooden chair with raven armrests, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 87,
      "image_url": "/assets/props/lote_087/jarls_carved_high_seat_wooden_chair_with_raven_armrests.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote087_longhouse_wooden_feast_table_with_horn_drinking_horns_and_platters": {
      "id": "prop_lote087_longhouse_wooden_feast_table_with_horn_drinking_horns_and_platters",
      "name": "Longhouse wooden feast table with horn drinking horns and platters",
      "theme": "Vila Viking & Nordica 1",
      "full_prompt": "Longhouse wooden feast table with horn drinking horns and platters, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 87,
      "image_url": "/assets/props/lote_087/longhouse_wooden_feast_table_with_horn_drinking_horns_and_platters.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote087_shield_wall_row_of_painted_round_wooden_viking_shields": {
      "id": "prop_lote087_shield_wall_row_of_painted_round_wooden_viking_shields",
      "name": "Shield wall row of painted round wooden viking shields",
      "theme": "Vila Viking & Nordica 1",
      "full_prompt": "Shield wall row of painted round wooden viking shields, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 87,
      "image_url": "/assets/props/lote_087/shield_wall_row_of_painted_round_wooden_viking_shields.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote087_viking_round_shield_wooden_with_steel_boss_painted_raven": {
      "id": "prop_lote087_viking_round_shield_wooden_with_steel_boss_painted_raven",
      "name": "Viking round shield wooden with steel boss painted raven",
      "theme": "Vila Viking & Nordica 1",
      "full_prompt": "Viking round shield wooden with steel boss painted raven, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 87,
      "image_url": "/assets/props/lote_087/viking_round_shield_wooden_with_steel_boss_painted_raven.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote087_runestone_standing_granite_boulder_carved_with_younger_futhark": {
      "id": "prop_lote087_runestone_standing_granite_boulder_carved_with_younger_futhark",
      "name": "Runestone standing granite boulder carved with Younger Futhark",
      "theme": "Vila Viking & Nordica 1",
      "full_prompt": "Runestone standing granite boulder carved with Younger Futhark, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 87,
      "image_url": "/assets/props/lote_087/runestone_standing_granite_boulder_carved_with_younger_futhark.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote087_carved_dragon_prow_figurehead_from_a_viking_longship": {
      "id": "prop_lote087_carved_dragon_prow_figurehead_from_a_viking_longship",
      "name": "Carved dragon prow figurehead from a viking longship",
      "theme": "Vila Viking & Nordica 1",
      "full_prompt": "Carved dragon prow figurehead from a viking longship, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 87,
      "image_url": "/assets/props/lote_087/carved_dragon_prow_figurehead_from_a_viking_longship.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote087_viking_carved_wooden_storage_bench_with_painted_animal_motifs": {
      "id": "prop_lote087_viking_carved_wooden_storage_bench_with_painted_animal_motifs",
      "name": "Viking carved wooden storage bench with painted animal motifs",
      "theme": "Vila Viking & Nordica 1",
      "full_prompt": "Viking carved wooden storage bench with painted animal motifs, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 87,
      "image_url": "/assets/props/lote_087/viking_carved_wooden_storage_bench_with_painted_animal_motifs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote087_iron_meat_spit_over_hearth_with_three_hanging_iron_cooking_pots": {
      "id": "prop_lote087_iron_meat_spit_over_hearth_with_three_hanging_iron_cooking_pots",
      "name": "Iron meat spit over hearth with three hanging iron cooking pots",
      "theme": "Vila Viking & Nordica 1",
      "full_prompt": "Iron meat spit over hearth with three hanging iron cooking pots, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 87,
      "image_url": "/assets/props/lote_087/iron_meat_spit_over_hearth_with_three_hanging_iron_cooking_pots.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote088_viking_burial_ship_stone_outline_viking_boat_grave_in_grass": {
      "id": "prop_lote088_viking_burial_ship_stone_outline_viking_boat_grave_in_grass",
      "name": "Viking burial ship stone outline Viking boat grave in grass",
      "theme": "Vila Viking & Nordica 2",
      "full_prompt": "Viking burial ship stone outline Viking boat grave in grass, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 88,
      "image_url": "/assets/props/lote_088/viking_burial_ship_stone_outline_viking_boat_grave_in_grass.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote088_woven_wool_wall_hanging_tapestry_depicting_ragnarok_wolf_battle": {
      "id": "prop_lote088_woven_wool_wall_hanging_tapestry_depicting_ragnarok_wolf_battle",
      "name": "Woven wool wall hanging tapestry depicting Ragnarok wolf battle",
      "theme": "Vila Viking & Nordica 2",
      "full_prompt": "Woven wool wall hanging tapestry depicting Ragnarok wolf battle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 88,
      "image_url": "/assets/props/lote_088/woven_wool_wall_hanging_tapestry_depicting_ragnarok_wolf_battle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote088_barrel_of_sweet_honey_mead_with_ox_horn_drinking_funnel": {
      "id": "prop_lote088_barrel_of_sweet_honey_mead_with_ox_horn_drinking_funnel",
      "name": "Barrel of sweet honey mead with ox horn drinking funnel",
      "theme": "Vila Viking & Nordica 2",
      "full_prompt": "Barrel of sweet honey mead with ox horn drinking funnel, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 88,
      "image_url": "/assets/props/lote_088/barrel_of_sweet_honey_mead_with_ox_horn_drinking_funnel.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote088_iron_smithy_with_twin_bellow_pipes_for_forging_damascus_swords": {
      "id": "prop_lote088_iron_smithy_with_twin_bellow_pipes_for_forging_damascus_swords",
      "name": "Iron smithy with twin bellow pipes for forging damascus swords",
      "theme": "Vila Viking & Nordica 2",
      "full_prompt": "Iron smithy with twin bellow pipes for forging damascus swords, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 88,
      "image_url": "/assets/props/lote_088/iron_smithy_with_twin_bellow_pipes_for_forging_damascus_swords.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote088_wooden_sled_sledge_for_hauling_firewood_through_winter_snow": {
      "id": "prop_lote088_wooden_sled_sledge_for_hauling_firewood_through_winter_snow",
      "name": "Wooden sled sledge for hauling firewood through winter snow",
      "theme": "Vila Viking & Nordica 2",
      "full_prompt": "Wooden sled sledge for hauling firewood through winter snow, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 88,
      "image_url": "/assets/props/lote_088/wooden_sled_sledge_for_hauling_firewood_through_winter_snow.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote088_cod_drying_wooden_a_frame_fish_flake_rack_on_coastal_rocks": {
      "id": "prop_lote088_cod_drying_wooden_a_frame_fish_flake_rack_on_coastal_rocks",
      "name": "Cod drying wooden A-frame fish flake rack on coastal rocks",
      "theme": "Vila Viking & Nordica 2",
      "full_prompt": "Cod drying wooden A-frame fish flake rack on coastal rocks, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 88,
      "image_url": "/assets/props/lote_088/cod_drying_wooden_a_frame_fish_flake_rack_on_coastal_rocks.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote088_sacrificial_stone_ring_where_animals_were_offered_to_odin": {
      "id": "prop_lote088_sacrificial_stone_ring_where_animals_were_offered_to_odin",
      "name": "Sacrificial stone ring where animals were offered to Odin",
      "theme": "Vila Viking & Nordica 2",
      "full_prompt": "Sacrificial stone ring where animals were offered to Odin, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 88,
      "image_url": "/assets/props/lote_088/sacrificial_stone_ring_where_animals_were_offered_to_odin.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote088_viking_throwing_axe_and_bearded_wood_axe_stuck_in_chopping_log": {
      "id": "prop_lote088_viking_throwing_axe_and_bearded_wood_axe_stuck_in_chopping_log",
      "name": "Viking throwing axe and bearded wood axe stuck in chopping log",
      "theme": "Vila Viking & Nordica 2",
      "full_prompt": "Viking throwing axe and bearded wood axe stuck in chopping log, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 88,
      "image_url": "/assets/props/lote_088/viking_throwing_axe_and_bearded_wood_axe_stuck_in_chopping_log.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote088_thors_hammer_bronze_mjolnir_amulet_lying_on_wooden_altar": {
      "id": "prop_lote088_thors_hammer_bronze_mjolnir_amulet_lying_on_wooden_altar",
      "name": "Thors hammer bronze Mjolnir amulet lying on wooden altar",
      "theme": "Vila Viking & Nordica 2",
      "full_prompt": "Thors hammer bronze Mjolnir amulet lying on wooden altar, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 88,
      "image_url": "/assets/props/lote_088/thors_hammer_bronze_mjolnir_amulet_lying_on_wooden_altar.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote089_ancient_sunken_marble_temple_column_encrusted_with_barnacles": {
      "id": "prop_lote089_ancient_sunken_marble_temple_column_encrusted_with_barnacles",
      "name": "Ancient sunken marble temple column encrusted with barnacles",
      "theme": "Ruinas Subaquaticas & Atlantida 1",
      "full_prompt": "Ancient sunken marble temple column encrusted with barnacles, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 89,
      "image_url": "/assets/props/lote_089/ancient_sunken_marble_temple_column_encrusted_with_barnacles.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote089_seaweed_draped_statue_of_poseidon_holding_three_pronged_trident": {
      "id": "prop_lote089_seaweed_draped_statue_of_poseidon_holding_three_pronged_trident",
      "name": "Seaweed-draped statue of Poseidon holding three-pronged trident",
      "theme": "Ruinas Subaquaticas & Atlantida 1",
      "full_prompt": "Seaweed-draped statue of Poseidon holding three-pronged trident, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 89,
      "image_url": "/assets/props/lote_089/seaweed_draped_statue_of_poseidon_holding_three_pronged_trident.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote089_sunken_sunken_galleon_wooden_steering_wheel_encrusted_with_tube_worms": {
      "id": "prop_lote089_sunken_sunken_galleon_wooden_steering_wheel_encrusted_with_tube_worms",
      "name": "Sunken sunken galleon wooden steering wheel encrusted with tube worms",
      "theme": "Ruinas Subaquaticas & Atlantida 1",
      "full_prompt": "Sunken sunken galleon wooden steering wheel encrusted with tube worms, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 89,
      "image_url": "/assets/props/lote_089/sunken_sunken_galleon_wooden_steering_wheel_encrusted_with_tube_worms.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote089_giant_oyster_shell_glowing_with_pearlescent_bioluminescence": {
      "id": "prop_lote089_giant_oyster_shell_glowing_with_pearlescent_bioluminescence",
      "name": "Giant oyster shell glowing with pearlescent bioluminescence",
      "theme": "Ruinas Subaquaticas & Atlantida 1",
      "full_prompt": "Giant oyster shell glowing with pearlescent bioluminescence, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 89,
      "image_url": "/assets/props/lote_089/giant_oyster_shell_glowing_with_pearlescent_bioluminescence.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote089_sunken_pile_of_loose_gold_doubloons_and_silver_bullion_on_coral_reef": {
      "id": "prop_lote089_sunken_pile_of_loose_gold_doubloons_and_silver_bullion_on_coral_reef",
      "name": "Sunken pile of loose gold doubloons and silver bullion on coral reef",
      "theme": "Ruinas Subaquaticas & Atlantida 1",
      "full_prompt": "Sunken pile of loose gold doubloons and silver bullion on coral reef, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 89,
      "image_url": "/assets/props/lote_089/sunken_pile_of_loose_gold_doubloons_and_silver_bullion_on_coral_reef.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote089_underwater_hydrothermal_black_smoker_vent_emitting_minerals": {
      "id": "prop_lote089_underwater_hydrothermal_black_smoker_vent_emitting_minerals",
      "name": "Underwater hydrothermal black smoker vent emitting minerals",
      "theme": "Ruinas Subaquaticas & Atlantida 1",
      "full_prompt": "Underwater hydrothermal black smoker vent emitting minerals, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 89,
      "image_url": "/assets/props/lote_089/underwater_hydrothermal_black_smoker_vent_emitting_minerals.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote089_bioluminescent_deep_sea_coral_tree_glowing_electric_cyan": {
      "id": "prop_lote089_bioluminescent_deep_sea_coral_tree_glowing_electric_cyan",
      "name": "Bioluminescent deep sea coral tree glowing electric cyan",
      "theme": "Ruinas Subaquaticas & Atlantida 1",
      "full_prompt": "Bioluminescent deep sea coral tree glowing electric cyan, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 89,
      "image_url": "/assets/props/lote_089/bioluminescent_deep_sea_coral_tree_glowing_electric_cyan.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote089_sunken_stone_altar_carved_with_tentacled_kraken_reliefs": {
      "id": "prop_lote089_sunken_stone_altar_carved_with_tentacled_kraken_reliefs",
      "name": "Sunken stone altar carved with tentacled kraken reliefs",
      "theme": "Ruinas Subaquaticas & Atlantida 1",
      "full_prompt": "Sunken stone altar carved with tentacled kraken reliefs, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 89,
      "image_url": "/assets/props/lote_089/sunken_stone_altar_carved_with_tentacled_kraken_reliefs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote089_sahuagin_coral_spear_and_shark_tooth_dagger_stuck_in_sand": {
      "id": "prop_lote089_sahuagin_coral_spear_and_shark_tooth_dagger_stuck_in_sand",
      "name": "Sahuagin coral spear and shark tooth dagger stuck in sand",
      "theme": "Ruinas Subaquaticas & Atlantida 1",
      "full_prompt": "Sahuagin coral spear and shark tooth dagger stuck in sand, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 89,
      "image_url": "/assets/props/lote_089/sahuagin_coral_spear_and_shark_tooth_dagger_stuck_in_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote090_ancient_atlantean_energy_crystal_obelisk_humming_underwater": {
      "id": "prop_lote090_ancient_atlantean_energy_crystal_obelisk_humming_underwater",
      "name": "Ancient Atlantean energy crystal obelisk humming underwater",
      "theme": "Ruinas Subaquaticas & Atlantida 2",
      "full_prompt": "Ancient Atlantean energy crystal obelisk humming underwater, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 90,
      "image_url": "/assets/props/lote_090/ancient_atlantean_energy_crystal_obelisk_humming_underwater.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote090_underwater_bubble_dome_air_pocket_anchor_stone_on_sea_floor": {
      "id": "prop_lote090_underwater_bubble_dome_air_pocket_anchor_stone_on_sea_floor",
      "name": "Underwater bubble dome air pocket anchor stone on sea floor",
      "theme": "Ruinas Subaquaticas & Atlantida 2",
      "full_prompt": "Underwater bubble dome air pocket anchor stone on sea floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 90,
      "image_url": "/assets/props/lote_090/underwater_bubble_dome_air_pocket_anchor_stone_on_sea_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote090_submerged_stone_staircase_descending_into_deep_undersea_trench": {
      "id": "prop_lote090_submerged_stone_staircase_descending_into_deep_undersea_trench",
      "name": "Submerged stone staircase descending into deep undersea trench",
      "theme": "Ruinas Subaquaticas & Atlantida 2",
      "full_prompt": "Submerged stone staircase descending into deep undersea trench, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 90,
      "image_url": "/assets/props/lote_090/submerged_stone_staircase_descending_into_deep_undersea_trench.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote090_school_of_colorful_tropical_fish_circling_submerged_marble_arch": {
      "id": "prop_lote090_school_of_colorful_tropical_fish_circling_submerged_marble_arch",
      "name": "School of colorful tropical fish circling submerged marble arch",
      "theme": "Ruinas Subaquaticas & Atlantida 2",
      "full_prompt": "School of colorful tropical fish circling submerged marble arch, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 90,
      "image_url": "/assets/props/lote_090/school_of_colorful_tropical_fish_circling_submerged_marble_arch.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote090_sea_turtle_skeleton_half_buried_in_white_sea_sand": {
      "id": "prop_lote090_sea_turtle_skeleton_half_buried_in_white_sea_sand",
      "name": "Sea turtle skeleton half-buried in white sea sand",
      "theme": "Ruinas Subaquaticas & Atlantida 2",
      "full_prompt": "Sea turtle skeleton half-buried in white sea sand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 90,
      "image_url": "/assets/props/lote_090/sea_turtle_skeleton_half_buried_in_white_sea_sand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote090_sunken_bronze_diving_bell_with_heavy_round_glass_viewport": {
      "id": "prop_lote090_sunken_bronze_diving_bell_with_heavy_round_glass_viewport",
      "name": "Sunken bronze diving bell with heavy round glass viewport",
      "theme": "Ruinas Subaquaticas & Atlantida 2",
      "full_prompt": "Sunken bronze diving bell with heavy round glass viewport, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 90,
      "image_url": "/assets/props/lote_090/sunken_bronze_diving_bell_with_heavy_round_glass_viewport.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote090_ancient_amphora_wreck_cargo_pile_cemented_together_by_reef": {
      "id": "prop_lote090_ancient_amphora_wreck_cargo_pile_cemented_together_by_reef",
      "name": "Ancient amphora wreck cargo pile cemented together by reef",
      "theme": "Ruinas Subaquaticas & Atlantida 2",
      "full_prompt": "Ancient amphora wreck cargo pile cemented together by reef, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 90,
      "image_url": "/assets/props/lote_090/ancient_amphora_wreck_cargo_pile_cemented_together_by_reef.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote090_merfolk_kelp_woven_hammock_strung_between_two_coral_pillars": {
      "id": "prop_lote090_merfolk_kelp_woven_hammock_strung_between_two_coral_pillars",
      "name": "Merfolk kelp woven hammock strung between two coral pillars",
      "theme": "Ruinas Subaquaticas & Atlantida 2",
      "full_prompt": "Merfolk kelp woven hammock strung between two coral pillars, flat architectural plan view of upper surface spread on floor",
      "lote": 90,
      "image_url": "/assets/props/lote_090/merfolk_kelp_woven_hammock_strung_between_two_coral_pillars.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote090_sunken_brass_navigational_sextant_and_compass_resting_on_reef": {
      "id": "prop_lote090_sunken_brass_navigational_sextant_and_compass_resting_on_reef",
      "name": "Sunken brass navigational sextant and compass resting on reef",
      "theme": "Ruinas Subaquaticas & Atlantida 2",
      "full_prompt": "Sunken brass navigational sextant and compass resting on reef, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 90,
      "image_url": "/assets/props/lote_090/sunken_brass_navigational_sextant_and_compass_resting_on_reef.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote091_scorched_radioactive_crater_with_glassy_melted_vitrified_rim": {
      "id": "prop_lote091_scorched_radioactive_crater_with_glassy_melted_vitrified_rim",
      "name": "Scorched radioactive crater with glassy melted vitrified rim",
      "theme": "Ermos Apocalipticos & Terras Devastadas 1",
      "full_prompt": "Scorched radioactive crater with glassy melted vitrified rim, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 91,
      "image_url": "/assets/props/lote_091/scorched_radioactive_crater_with_glassy_melted_vitrified_rim.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote091_dead_twisted_tree_trunk_stripped_bare_by_toxic_chemical_storms": {
      "id": "prop_lote091_dead_twisted_tree_trunk_stripped_bare_by_toxic_chemical_storms",
      "name": "Dead twisted tree trunk stripped bare by toxic chemical storms",
      "theme": "Ermos Apocalipticos & Terras Devastadas 1",
      "full_prompt": "Dead twisted tree trunk stripped bare by toxic chemical storms, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 91,
      "image_url": "/assets/props/lote_091/dead_twisted_tree_trunk_stripped_bare_by_toxic_chemical_storms.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote091_rusted_metal_barrel_leaking_yellow_radioactive_sludge_hazard": {
      "id": "prop_lote091_rusted_metal_barrel_leaking_yellow_radioactive_sludge_hazard",
      "name": "Rusted metal barrel leaking yellow radioactive sludge hazard",
      "theme": "Ermos Apocalipticos & Terras Devastadas 1",
      "full_prompt": "Rusted metal barrel leaking yellow radioactive sludge hazard, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 91,
      "image_url": "/assets/props/lote_091/rusted_metal_barrel_leaking_yellow_radioactive_sludge_hazard.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote091_barricade_made_of_rusted_scrap_metal_plates_and_barbed_wire": {
      "id": "prop_lote091_barricade_made_of_rusted_scrap_metal_plates_and_barbed_wire",
      "name": "Barricade made of rusted scrap metal plates and barbed wire",
      "theme": "Ermos Apocalipticos & Terras Devastadas 1",
      "full_prompt": "Barricade made of rusted scrap metal plates and barbed wire, flat architectural plan view of upper surface spread on floor",
      "lote": 91,
      "image_url": "/assets/props/lote_091/barricade_made_of_rusted_scrap_metal_plates_and_barbed_wire.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote091_improvised_wasteland_shelter_made_of_corrugated_tin_sheets": {
      "id": "prop_lote091_improvised_wasteland_shelter_made_of_corrugated_tin_sheets",
      "name": "Improvised wasteland shelter made of corrugated tin sheets",
      "theme": "Ermos Apocalipticos & Terras Devastadas 1",
      "full_prompt": "Improvised wasteland shelter made of corrugated tin sheets, flat architectural plan view of upper surface spread on floor",
      "lote": 91,
      "image_url": "/assets/props/lote_091/improvised_wasteland_shelter_made_of_corrugated_tin_sheets.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote091_scrap_iron_campfire_brazier_burning_tires_and_greasy_scrap_wood": {
      "id": "prop_lote091_scrap_iron_campfire_brazier_burning_tires_and_greasy_scrap_wood",
      "name": "Scrap iron campfire brazier burning tires and greasy scrap wood",
      "theme": "Ermos Apocalipticos & Terras Devastadas 1",
      "full_prompt": "Scrap iron campfire brazier burning tires and greasy scrap wood, circular top rim and top center flame circle seen strictly from above",
      "lote": 91,
      "image_url": "/assets/props/lote_091/scrap_iron_campfire_brazier_burning_tires_and_greasy_scrap_wood.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote091_skeleton_of_mutant_creature_with_two_skulls_and_curved_spines": {
      "id": "prop_lote091_skeleton_of_mutant_creature_with_two_skulls_and_curved_spines",
      "name": "Skeleton of mutant creature with two skulls and curved spines",
      "theme": "Ermos Apocalipticos & Terras Devastadas 1",
      "full_prompt": "Skeleton of mutant creature with two skulls and curved spines, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 91,
      "image_url": "/assets/props/lote_091/skeleton_of_mutant_creature_with_two_skulls_and_curved_spines.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote091_abandoned_rusted_motor_buggy_chassis_stripped_of_wheels": {
      "id": "prop_lote091_abandoned_rusted_motor_buggy_chassis_stripped_of_wheels",
      "name": "Abandoned rusted motor buggy chassis stripped of wheels",
      "theme": "Ermos Apocalipticos & Terras Devastadas 1",
      "full_prompt": "Abandoned rusted motor buggy chassis stripped of wheels, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 91,
      "image_url": "/assets/props/lote_091/abandoned_rusted_motor_buggy_chassis_stripped_of_wheels.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote091_decontaminated_water_purification_tank_with_hand_pump": {
      "id": "prop_lote091_decontaminated_water_purification_tank_with_hand_pump",
      "name": "Decontaminated water purification tank with hand pump",
      "theme": "Ermos Apocalipticos & Terras Devastadas 1",
      "full_prompt": "Decontaminated water purification tank with hand pump, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 91,
      "image_url": "/assets/props/lote_091/decontaminated_water_purification_tank_with_hand_pump.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote092_wasteland_warning_sign_post_with_painted_skull_and_crossbones": {
      "id": "prop_lote092_wasteland_warning_sign_post_with_painted_skull_and_crossbones",
      "name": "Wasteland warning sign post with painted skull and crossbones",
      "theme": "Ermos Apocalipticos & Terras Devastadas 2",
      "full_prompt": "Wasteland warning sign post with painted skull and crossbones, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 92,
      "image_url": "/assets/props/lote_092/wasteland_warning_sign_post_with_painted_skull_and_crossbones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote092_trap_made_of_spring_loaded_circular_saw_blades_on_ground": {
      "id": "prop_lote092_trap_made_of_spring_loaded_circular_saw_blades_on_ground",
      "name": "Trap made of spring-loaded circular saw blades on ground",
      "theme": "Ermos Apocalipticos & Terras Devastadas 2",
      "full_prompt": "Trap made of spring-loaded circular saw blades on ground, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 92,
      "image_url": "/assets/props/lote_092/trap_made_of_spring_loaded_circular_saw_blades_on_ground.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote092_pile_of_rusted_scrap_ammunition_casings_and_empty_cartridges": {
      "id": "prop_lote092_pile_of_rusted_scrap_ammunition_casings_and_empty_cartridges",
      "name": "Pile of rusted scrap ammunition casings and empty cartridges",
      "theme": "Ermos Apocalipticos & Terras Devastadas 2",
      "full_prompt": "Pile of rusted scrap ammunition casings and empty cartridges, 100% flat bird-eye plan of canvas roof and interior floor bed without side wheels",
      "lote": 92,
      "image_url": "/assets/props/lote_092/pile_of_rusted_scrap_ammunition_casings_and_empty_cartridges.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote092_solar_collector_panel_cracked_and_pitted_by_acid_sandstorms": {
      "id": "prop_lote092_solar_collector_panel_cracked_and_pitted_by_acid_sandstorms",
      "name": "Solar collector panel cracked and pitted by acid sandstorms",
      "theme": "Ermos Apocalipticos & Terras Devastadas 2",
      "full_prompt": "Solar collector panel cracked and pitted by acid sandstorms, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 92,
      "image_url": "/assets/props/lote_092/solar_collector_panel_cracked_and_pitted_by_acid_sandstorms.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote092_wasteland_lookout_tower_wooden_stilt_frame_with_searchlight": {
      "id": "prop_lote092_wasteland_lookout_tower_wooden_stilt_frame_with_searchlight",
      "name": "Wasteland lookout tower wooden stilt frame with searchlight",
      "theme": "Ermos Apocalipticos & Terras Devastadas 2",
      "full_prompt": "Wasteland lookout tower wooden stilt frame with searchlight, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 92,
      "image_url": "/assets/props/lote_092/wasteland_lookout_tower_wooden_stilt_frame_with_searchlight.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote092_crate_of_preserved_emergency_military_rations_tin_cans": {
      "id": "prop_lote092_crate_of_preserved_emergency_military_rations_tin_cans",
      "name": "Crate of preserved emergency military rations tin cans",
      "theme": "Ermos Apocalipticos & Terras Devastadas 2",
      "full_prompt": "Crate of preserved emergency military rations tin cans, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 92,
      "image_url": "/assets/props/lote_092/crate_of_preserved_emergency_military_rations_tin_cans.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote092_makeshift_windmill_water_pump_made_of_bicycle_gears_and_tin": {
      "id": "prop_lote092_makeshift_windmill_water_pump_made_of_bicycle_gears_and_tin",
      "name": "Makeshift windmill water pump made of bicycle gears and tin",
      "theme": "Ermos Apocalipticos & Terras Devastadas 2",
      "full_prompt": "Makeshift windmill water pump made of bicycle gears and tin, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 92,
      "image_url": "/assets/props/lote_092/makeshift_windmill_water_pump_made_of_bicycle_gears_and_tin.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote092_pit_filled_with_toxic_green_chemical_waste_bubbling_gently": {
      "id": "prop_lote092_pit_filled_with_toxic_green_chemical_waste_bubbling_gently",
      "name": "Pit filled with toxic green chemical waste bubbling gently",
      "theme": "Ermos Apocalipticos & Terras Devastadas 2",
      "full_prompt": "Pit filled with toxic green chemical waste bubbling gently, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 92,
      "image_url": "/assets/props/lote_092/pit_filled_with_toxic_green_chemical_waste_bubbling_gently.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote092_monument_made_of_stacked_engine_blocks_and_rusted_iron_pipes": {
      "id": "prop_lote092_monument_made_of_stacked_engine_blocks_and_rusted_iron_pipes",
      "name": "Monument made of stacked engine blocks and rusted iron pipes",
      "theme": "Ermos Apocalipticos & Terras Devastadas 2",
      "full_prompt": "Monument made of stacked engine blocks and rusted iron pipes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 92,
      "image_url": "/assets/props/lote_092/monument_made_of_stacked_engine_blocks_and_rusted_iron_pipes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote093_floating_chunk_of_castle_rampart_stone_drifting_on_cloud": {
      "id": "prop_lote093_floating_chunk_of_castle_rampart_stone_drifting_on_cloud",
      "name": "Floating chunk of castle rampart stone drifting on cloud",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 1",
      "full_prompt": "Floating chunk of castle rampart stone drifting on cloud, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 93,
      "image_url": "/assets/props/lote_093/floating_chunk_of_castle_rampart_stone_drifting_on_cloud.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote093_sky_temple_marble_gazebo_with_domed_roof_resting_on_cloud_bank": {
      "id": "prop_lote093_sky_temple_marble_gazebo_with_domed_roof_resting_on_cloud_bank",
      "name": "Sky temple marble gazebo with domed roof resting on cloud bank",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 1",
      "full_prompt": "Sky temple marble gazebo with domed roof resting on cloud bank, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 93,
      "image_url": "/assets/props/lote_093/sky_temple_marble_gazebo_with_domed_roof_resting_on_cloud_bank.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote093_wind_turbine_feather_bladed_generator_spinning_on_sky_island": {
      "id": "prop_lote093_wind_turbine_feather_bladed_generator_spinning_on_sky_island",
      "name": "Wind turbine feather-bladed generator spinning on sky island",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 1",
      "full_prompt": "Wind turbine feather-bladed generator spinning on sky island, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 93,
      "image_url": "/assets/props/lote_093/wind_turbine_feather_bladed_generator_spinning_on_sky_island.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote093_rope_bridge_suspended_in_open_sky_between_two_floating_islands": {
      "id": "prop_lote093_rope_bridge_suspended_in_open_sky_between_two_floating_islands",
      "name": "Rope bridge suspended in open sky between two floating islands",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 1",
      "full_prompt": "Rope bridge suspended in open sky between two floating islands, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 93,
      "image_url": "/assets/props/lote_093/rope_bridge_suspended_in_open_sky_between_two_floating_islands.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote093_ancient_levitation_crystal_core_pulsating_with_white_light": {
      "id": "prop_lote093_ancient_levitation_crystal_core_pulsating_with_white_light",
      "name": "Ancient levitation crystal core pulsating with white light",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 1",
      "full_prompt": "Ancient levitation crystal core pulsating with white light, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 93,
      "image_url": "/assets/props/lote_093/ancient_levitation_crystal_core_pulsating_with_white_light.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote093_sky_dock_wooden_gangway_extending_into_empty_air": {
      "id": "prop_lote093_sky_dock_wooden_gangway_extending_into_empty_air",
      "name": "Sky dock wooden gangway extending into empty air",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 1",
      "full_prompt": "Sky dock wooden gangway extending into empty air, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 93,
      "image_url": "/assets/props/lote_093/sky_dock_wooden_gangway_extending_into_empty_air.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote093_wind_chime_pillar_bronze_pipes_sounding_harmonic_sky_tones": {
      "id": "prop_lote093_wind_chime_pillar_bronze_pipes_sounding_harmonic_sky_tones",
      "name": "Wind chime pillar bronze pipes sounding harmonic sky tones",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 1",
      "full_prompt": "Wind chime pillar bronze pipes sounding harmonic sky tones, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 93,
      "image_url": "/assets/props/lote_093/wind_chime_pillar_bronze_pipes_sounding_harmonic_sky_tones.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote093_sky_waterfall_falling_from_island_edge_into_infinite_clouds": {
      "id": "prop_lote093_sky_waterfall_falling_from_island_edge_into_infinite_clouds",
      "name": "Sky waterfall falling from island edge into infinite clouds",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 1",
      "full_prompt": "Sky waterfall falling from island edge into infinite clouds, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 93,
      "image_url": "/assets/props/lote_093/sky_waterfall_falling_from_island_edge_into_infinite_clouds.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote093_glider_wing_frame_bamboo_and_silk_stored_on_island_launch_ramp": {
      "id": "prop_lote093_glider_wing_frame_bamboo_and_silk_stored_on_island_launch_ramp",
      "name": "Glider wing frame bamboo and silk stored on island launch ramp",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 1",
      "full_prompt": "Glider wing frame bamboo and silk stored on island launch ramp, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 93,
      "image_url": "/assets/props/lote_093/glider_wing_frame_bamboo_and_silk_stored_on_island_launch_ramp.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote094_giant_eagles_nest_woven_from_tree_branches_on_cliff_ledge": {
      "id": "prop_lote094_giant_eagles_nest_woven_from_tree_branches_on_cliff_ledge",
      "name": "Giant eagles nest woven from tree branches on cliff ledge",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 2",
      "full_prompt": "Giant eagles nest woven from tree branches on cliff ledge, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 94,
      "image_url": "/assets/props/lote_094/giant_eagles_nest_woven_from_tree_branches_on_cliff_ledge.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote094_sky_fishing_rod_bamboo_pole_with_weighted_cloud_line": {
      "id": "prop_lote094_sky_fishing_rod_bamboo_pole_with_weighted_cloud_line",
      "name": "Sky fishing rod bamboo pole with weighted cloud line",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 2",
      "full_prompt": "Sky fishing rod bamboo pole with weighted cloud line, circular top rim and top center flame circle seen strictly from above",
      "lote": 94,
      "image_url": "/assets/props/lote_094/sky_fishing_rod_bamboo_pole_with_weighted_cloud_line.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote094_solar_crystal_altar_focusing_celestial_beam_into_stone_basin": {
      "id": "prop_lote094_solar_crystal_altar_focusing_celestial_beam_into_stone_basin",
      "name": "Solar crystal altar focusing celestial beam into stone basin",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 2",
      "full_prompt": "Solar crystal altar focusing celestial beam into stone basin, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 94,
      "image_url": "/assets/props/lote_094/solar_crystal_altar_focusing_celestial_beam_into_stone_basin.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote094_air_elemental_whirlwind_tethered_to_an_obsidian_binding_ring": {
      "id": "prop_lote094_air_elemental_whirlwind_tethered_to_an_obsidian_binding_ring",
      "name": "Air elemental whirlwind tethered to an obsidian binding ring",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 2",
      "full_prompt": "Air elemental whirlwind tethered to an obsidian binding ring, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 94,
      "image_url": "/assets/props/lote_094/air_elemental_whirlwind_tethered_to_an_obsidian_binding_ring.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote094_monument_to_the_wind_gods_with_four_open_trumpet_mouths": {
      "id": "prop_lote094_monument_to_the_wind_gods_with_four_open_trumpet_mouths",
      "name": "Monument to the wind gods with four open trumpet mouths",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 2",
      "full_prompt": "Monument to the wind gods with four open trumpet mouths, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 94,
      "image_url": "/assets/props/lote_094/monument_to_the_wind_gods_with_four_open_trumpet_mouths.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote094_floating_stepping_stones_path_hovering_in_mid_air": {
      "id": "prop_lote094_floating_stepping_stones_path_hovering_in_mid_air",
      "name": "Floating stepping stones path hovering in mid-air",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 2",
      "full_prompt": "Floating stepping stones path hovering in mid-air, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 94,
      "image_url": "/assets/props/lote_094/floating_stepping_stones_path_hovering_in_mid_air.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote094_weather_vane_brass_dragon_turning_in_high_altitude_jet_stream": {
      "id": "prop_lote094_weather_vane_brass_dragon_turning_in_high_altitude_jet_stream",
      "name": "Weather vane brass dragon turning in high altitude jet stream",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 2",
      "full_prompt": "Weather vane brass dragon turning in high altitude jet stream, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 94,
      "image_url": "/assets/props/lote_094/weather_vane_brass_dragon_turning_in_high_altitude_jet_stream.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote094_sky_garden_planter_box_growing_cloud_orchids_and_mist_vines": {
      "id": "prop_lote094_sky_garden_planter_box_growing_cloud_orchids_and_mist_vines",
      "name": "Sky garden planter box growing cloud-orchids and mist vines",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 2",
      "full_prompt": "Sky garden planter box growing cloud-orchids and mist vines, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 94,
      "image_url": "/assets/props/lote_094/sky_garden_planter_box_growing_cloud_orchids_and_mist_vines.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote094_sundial_that_measures_time_by_the_passage_of_cloud_shadows": {
      "id": "prop_lote094_sundial_that_measures_time_by_the_passage_of_cloud_shadows",
      "name": "Sundial that measures time by the passage of cloud shadows",
      "theme": "Ruinas Flutuantes & Ilhas no Ceu 2",
      "full_prompt": "Sundial that measures time by the passage of cloud shadows, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 94,
      "image_url": "/assets/props/lote_094/sundial_that_measures_time_by_the_passage_of_cloud_shadows.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote095_overgrown_temple_entrance_carved_like_a_screaming_demon_maw": {
      "id": "prop_lote095_overgrown_temple_entrance_carved_like_a_screaming_demon_maw",
      "name": "Overgrown temple entrance carved like a screaming demon maw",
      "theme": "Ruinas da Selva & Templo Perdido 1",
      "full_prompt": "Overgrown temple entrance carved like a screaming demon maw, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 95,
      "image_url": "/assets/props/lote_095/overgrown_temple_entrance_carved_like_a_screaming_demon_maw.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote095_crumbling_stone_staircase_swallowed_by_jungle_lianas_and_ferns": {
      "id": "prop_lote095_crumbling_stone_staircase_swallowed_by_jungle_lianas_and_ferns",
      "name": "Crumbling stone staircase swallowed by jungle lianas and ferns",
      "theme": "Ruinas da Selva & Templo Perdido 1",
      "full_prompt": "Crumbling stone staircase swallowed by jungle lianas and ferns, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 95,
      "image_url": "/assets/props/lote_095/crumbling_stone_staircase_swallowed_by_jungle_lianas_and_ferns.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote095_ancient_stone_sacrificial_pool_filled_with_rain_and_water_lilies": {
      "id": "prop_lote095_ancient_stone_sacrificial_pool_filled_with_rain_and_water_lilies",
      "name": "Ancient stone sacrificial pool filled with rain and water lilies",
      "theme": "Ruinas da Selva & Templo Perdido 1",
      "full_prompt": "Ancient stone sacrificial pool filled with rain and water lilies, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 95,
      "image_url": "/assets/props/lote_095/ancient_stone_sacrificial_pool_filled_with_rain_and_water_lilies.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote095_carved_snake_idol_coiled_around_stone_pillar_with_emerald_eyes": {
      "id": "prop_lote095_carved_snake_idol_coiled_around_stone_pillar_with_emerald_eyes",
      "name": "Carved snake idol coiled around stone pillar with emerald eyes",
      "theme": "Ruinas da Selva & Templo Perdido 1",
      "full_prompt": "Carved snake idol coiled around stone pillar with emerald eyes, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 95,
      "image_url": "/assets/props/lote_095/carved_snake_idol_coiled_around_stone_pillar_with_emerald_eyes.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote095_stone_floor_trap_trigger_tile_inscribed_with_warning_skull": {
      "id": "prop_lote095_stone_floor_trap_trigger_tile_inscribed_with_warning_skull",
      "name": "Stone floor trap trigger tile inscribed with warning skull",
      "theme": "Ruinas da Selva & Templo Perdido 1",
      "full_prompt": "Stone floor trap trigger tile inscribed with warning skull, flat architectural plan view of upper surface spread on floor",
      "lote": 95,
      "image_url": "/assets/props/lote_095/stone_floor_trap_trigger_tile_inscribed_with_warning_skull.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote095_collapsed_ceiling_debris_pile_of_carved_stone_blocks_and_dirt": {
      "id": "prop_lote095_collapsed_ceiling_debris_pile_of_carved_stone_blocks_and_dirt",
      "name": "Collapsed ceiling debris pile of carved stone blocks and dirt",
      "theme": "Ruinas da Selva & Templo Perdido 1",
      "full_prompt": "Collapsed ceiling debris pile of carved stone blocks and dirt, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 95,
      "image_url": "/assets/props/lote_095/collapsed_ceiling_debris_pile_of_carved_stone_blocks_and_dirt.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote095_giant_jungle_centipede_burrow_hole_in_ancient_temple_wall": {
      "id": "prop_lote095_giant_jungle_centipede_burrow_hole_in_ancient_temple_wall",
      "name": "Giant jungle centipede burrow hole in ancient temple wall",
      "theme": "Ruinas da Selva & Templo Perdido 1",
      "full_prompt": "Giant jungle centipede burrow hole in ancient temple wall, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 95,
      "image_url": "/assets/props/lote_095/giant_jungle_centipede_burrow_hole_in_ancient_temple_wall.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote095_ancient_clay_urn_containing_preserved_gold_dust_and_beads": {
      "id": "prop_lote095_ancient_clay_urn_containing_preserved_gold_dust_and_beads",
      "name": "Ancient clay urn containing preserved gold dust and beads",
      "theme": "Ruinas da Selva & Templo Perdido 1",
      "full_prompt": "Ancient clay urn containing preserved gold dust and beads, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 95,
      "image_url": "/assets/props/lote_095/ancient_clay_urn_containing_preserved_gold_dust_and_beads.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote095_broken_stone_tablet_bearing_the_lost_forgotten_primordial_script": {
      "id": "prop_lote095_broken_stone_tablet_bearing_the_lost_forgotten_primordial_script",
      "name": "Broken stone tablet bearing the lost forgotten primordial script",
      "theme": "Ruinas da Selva & Templo Perdido 1",
      "full_prompt": "Broken stone tablet bearing the lost forgotten primordial script, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 95,
      "image_url": "/assets/props/lote_095/broken_stone_tablet_bearing_the_lost_forgotten_primordial_script.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote096_jungle_temple_courtyard_with_cracked_flagstones_and_tree_roots": {
      "id": "prop_lote096_jungle_temple_courtyard_with_cracked_flagstones_and_tree_roots",
      "name": "Jungle temple courtyard with cracked flagstones and tree roots",
      "theme": "Ruinas da Selva & Templo Perdido 2",
      "full_prompt": "Jungle temple courtyard with cracked flagstones and tree roots, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 96,
      "image_url": "/assets/props/lote_096/jungle_temple_courtyard_with_cracked_flagstones_and_tree_roots.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote096_sun_temple_golden_reflector_disk_on_stone_swivel_mount": {
      "id": "prop_lote096_sun_temple_golden_reflector_disk_on_stone_swivel_mount",
      "name": "Sun temple golden reflector disk on stone swivel mount",
      "theme": "Ruinas da Selva & Templo Perdido 2",
      "full_prompt": "Sun temple golden reflector disk on stone swivel mount, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 96,
      "image_url": "/assets/props/lote_096/sun_temple_golden_reflector_disk_on_stone_swivel_mount.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote096_stone_throne_of_the_lost_serpent_king_carved_from_green_jade": {
      "id": "prop_lote096_stone_throne_of_the_lost_serpent_king_carved_from_green_jade",
      "name": "Stone throne of the lost serpent king carved from green jade",
      "theme": "Ruinas da Selva & Templo Perdido 2",
      "full_prompt": "Stone throne of the lost serpent king carved from green jade, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 96,
      "image_url": "/assets/props/lote_096/stone_throne_of_the_lost_serpent_king_carved_from_green_jade.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote096_hidden_pit_trap_door_hinged_stone_slab_covered_in_moss": {
      "id": "prop_lote096_hidden_pit_trap_door_hinged_stone_slab_covered_in_moss",
      "name": "Hidden pit trap door hinged stone slab covered in moss",
      "theme": "Ruinas da Selva & Templo Perdido 2",
      "full_prompt": "Hidden pit trap door hinged stone slab covered in moss, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 96,
      "image_url": "/assets/props/lote_096/hidden_pit_trap_door_hinged_stone_slab_covered_in_moss.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote096_monkeys_offering_altar_piled_with_wild_tropical_fruit": {
      "id": "prop_lote096_monkeys_offering_altar_piled_with_wild_tropical_fruit",
      "name": "Monkeys offering altar piled with wild tropical fruit",
      "theme": "Ruinas da Selva & Templo Perdido 2",
      "full_prompt": "Monkeys offering altar piled with wild tropical fruit, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 96,
      "image_url": "/assets/props/lote_096/monkeys_offering_altar_piled_with_wild_tropical_fruit.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote096_ancient_aqueduct_channel_with_clear_mountain_stream_flowing": {
      "id": "prop_lote096_ancient_aqueduct_channel_with_clear_mountain_stream_flowing",
      "name": "Ancient aqueduct channel with clear mountain stream flowing",
      "theme": "Ruinas da Selva & Templo Perdido 2",
      "full_prompt": "Ancient aqueduct channel with clear mountain stream flowing, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 96,
      "image_url": "/assets/props/lote_096/ancient_aqueduct_channel_with_clear_mountain_stream_flowing.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote096_carved_stone_water_gargoyle_spitting_fountain_water_into_basin": {
      "id": "prop_lote096_carved_stone_water_gargoyle_spitting_fountain_water_into_basin",
      "name": "Carved stone water gargoyle spitting fountain water into basin",
      "theme": "Ruinas da Selva & Templo Perdido 2",
      "full_prompt": "Carved stone water gargoyle spitting fountain water into basin, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 96,
      "image_url": "/assets/props/lote_096/carved_stone_water_gargoyle_spitting_fountain_water_into_basin.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote096_statue_of_four_armed_warrior_deity_holding_celestial_weapons": {
      "id": "prop_lote096_statue_of_four_armed_warrior_deity_holding_celestial_weapons",
      "name": "Statue of four-armed warrior deity holding celestial weapons",
      "theme": "Ruinas da Selva & Templo Perdido 2",
      "full_prompt": "Statue of four-armed warrior deity holding celestial weapons, top of head and shoulders strictly seen from above, 2D floorplan top-down silhouette",
      "lote": 96,
      "image_url": "/assets/props/lote_096/statue_of_four_armed_warrior_deity_holding_celestial_weapons.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote096_sealed_temple_stone_door_with_four_circular_key_depressions": {
      "id": "prop_lote096_sealed_temple_stone_door_with_four_circular_key_depressions",
      "name": "Sealed temple stone door with four circular key depressions",
      "theme": "Ruinas da Selva & Templo Perdido 2",
      "full_prompt": "Sealed temple stone door with four circular key depressions, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 96,
      "image_url": "/assets/props/lote_096/sealed_temple_stone_door_with_four_circular_key_depressions.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote097_giant_amethyst_geode_cluster_towering_six_feet_tall": {
      "id": "prop_lote097_giant_amethyst_geode_cluster_towering_six_feet_tall",
      "name": "Giant amethyst geode cluster towering six feet tall",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 1",
      "full_prompt": "Giant amethyst geode cluster towering six feet tall, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 97,
      "image_url": "/assets/props/lote_097/giant_amethyst_geode_cluster_towering_six_feet_tall.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote097_prismatic_crystal_spire_refracting_beam_of_colored_light": {
      "id": "prop_lote097_prismatic_crystal_spire_refracting_beam_of_colored_light",
      "name": "Prismatic crystal spire refracting beam of colored light",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 1",
      "full_prompt": "Prismatic crystal spire refracting beam of colored light, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 97,
      "image_url": "/assets/props/lote_097/prismatic_crystal_spire_refracting_beam_of_colored_light.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote097_field_of_sharp_crystalline_razor_shards_covering_floor": {
      "id": "prop_lote097_field_of_sharp_crystalline_razor_shards_covering_floor",
      "name": "Field of sharp crystalline razor shards covering floor",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 1",
      "full_prompt": "Field of sharp crystalline razor shards covering floor, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 97,
      "image_url": "/assets/props/lote_097/field_of_sharp_crystalline_razor_shards_covering_floor.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote097_natural_quartz_crystal_obelisk_vibrating_with_harmonic_hum": {
      "id": "prop_lote097_natural_quartz_crystal_obelisk_vibrating_with_harmonic_hum",
      "name": "Natural quartz crystal obelisk vibrating with harmonic hum",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 1",
      "full_prompt": "Natural quartz crystal obelisk vibrating with harmonic hum, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 97,
      "image_url": "/assets/props/lote_097/natural_quartz_crystal_obelisk_vibrating_with_harmonic_hum.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote097_crystal_pool_of_liquid_light_glowing_neon_violet_and_pink": {
      "id": "prop_lote097_crystal_pool_of_liquid_light_glowing_neon_violet_and_pink",
      "name": "Crystal pool of liquid light glowing neon violet and pink",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 1",
      "full_prompt": "Crystal pool of liquid light glowing neon violet and pink, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 97,
      "image_url": "/assets/props/lote_097/crystal_pool_of_liquid_light_glowing_neon_violet_and_pink.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote097_shattered_crystal_boulder_with_glittering_fractured_facets": {
      "id": "prop_lote097_shattered_crystal_boulder_with_glittering_fractured_facets",
      "name": "Shattered crystal boulder with glittering fractured facets",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 1",
      "full_prompt": "Shattered crystal boulder with glittering fractured facets, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 97,
      "image_url": "/assets/props/lote_097/shattered_crystal_boulder_with_glittering_fractured_facets.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote097_geode_cavern_hollow_filled_with_glowing_emerald_druzy_crystals": {
      "id": "prop_lote097_geode_cavern_hollow_filled_with_glowing_emerald_druzy_crystals",
      "name": "Geode cavern hollow filled with glowing emerald druzy crystals",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 1",
      "full_prompt": "Geode cavern hollow filled with glowing emerald druzy crystals, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 97,
      "image_url": "/assets/props/lote_097/geode_cavern_hollow_filled_with_glowing_emerald_druzy_crystals.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote097_petrified_crystal_tree_with_translucent_leaves_and_glass_twigs": {
      "id": "prop_lote097_petrified_crystal_tree_with_translucent_leaves_and_glass_twigs",
      "name": "Petrified crystal tree with translucent leaves and glass twigs",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 1",
      "full_prompt": "Petrified crystal tree with translucent leaves and glass twigs, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 97,
      "image_url": "/assets/props/lote_097/petrified_crystal_tree_with_translucent_leaves_and_glass_twigs.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote097_deposit_of_glowing_red_ruby_formations_embedded_in_stone": {
      "id": "prop_lote097_deposit_of_glowing_red_ruby_formations_embedded_in_stone",
      "name": "Deposit of glowing red ruby formations embedded in stone",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 1",
      "full_prompt": "Deposit of glowing red ruby formations embedded in stone, flat architectural plan view of upper surface spread on floor",
      "lote": 97,
      "image_url": "/assets/props/lote_097/deposit_of_glowing_red_ruby_formations_embedded_in_stone.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote098_crystal_resonant_gong_chime_hanging_from_natural_crystal_arch": {
      "id": "prop_lote098_crystal_resonant_gong_chime_hanging_from_natural_crystal_arch",
      "name": "Crystal resonant gong chime hanging from natural crystal arch",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 2",
      "full_prompt": "Crystal resonant gong chime hanging from natural crystal arch, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 98,
      "image_url": "/assets/props/lote_098/crystal_resonant_gong_chime_hanging_from_natural_crystal_arch.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote098_living_crystal_entity_dormant_chrysalis_pulsing_with_light": {
      "id": "prop_lote098_living_crystal_entity_dormant_chrysalis_pulsing_with_light",
      "name": "Living crystal entity dormant chrysalis pulsing with light",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 2",
      "full_prompt": "Living crystal entity dormant chrysalis pulsing with light, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 98,
      "image_url": "/assets/props/lote_098/living_crystal_entity_dormant_chrysalis_pulsing_with_light.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote098_mirror_like_crystal_floor_reflecting_top_down_view_flawlessly": {
      "id": "prop_lote098_mirror_like_crystal_floor_reflecting_top_down_view_flawlessly",
      "name": "Mirror-like crystal floor reflecting top-down view flawlessly",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 2",
      "full_prompt": "Mirror-like crystal floor reflecting top-down view flawlessly, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 98,
      "image_url": "/assets/props/lote_098/mirror_like_crystal_floor_reflecting_top_down_view_flawlessly.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote098_cluster_of_sapphire_spikes_forming_natural_defensive_ring": {
      "id": "prop_lote098_cluster_of_sapphire_spikes_forming_natural_defensive_ring",
      "name": "Cluster of sapphire spikes forming natural defensive ring",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 2",
      "full_prompt": "Cluster of sapphire spikes forming natural defensive ring, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 98,
      "image_url": "/assets/props/lote_098/cluster_of_sapphire_spikes_forming_natural_defensive_ring.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote098_crystal_altar_carved_from_a_single_massive_flawless_diamond": {
      "id": "prop_lote098_crystal_altar_carved_from_a_single_massive_flawless_diamond",
      "name": "Crystal altar carved from a single massive flawless diamond",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 2",
      "full_prompt": "Crystal altar carved from a single massive flawless diamond, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 98,
      "image_url": "/assets/props/lote_098/crystal_altar_carved_from_a_single_massive_flawless_diamond.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote098_vein_of_luminous_rainbow_bismuth_staircase_crystals_in_rock": {
      "id": "prop_lote098_vein_of_luminous_rainbow_bismuth_staircase_crystals_in_rock",
      "name": "Vein of luminous rainbow bismuth staircase crystals in rock",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 2",
      "full_prompt": "Vein of luminous rainbow bismuth staircase crystals in rock, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 98,
      "image_url": "/assets/props/lote_098/vein_of_luminous_rainbow_bismuth_staircase_crystals_in_rock.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote098_glassy_obsidian_crater_rim_with_crystal_core_at_center": {
      "id": "prop_lote098_glassy_obsidian_crater_rim_with_crystal_core_at_center",
      "name": "Glassy obsidian crater rim with crystal core at center",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 2",
      "full_prompt": "Glassy obsidian crater rim with crystal core at center, flat top surface and circular lid seen strictly from zenith perspective",
      "lote": 98,
      "image_url": "/assets/props/lote_098/glassy_obsidian_crater_rim_with_crystal_core_at_center.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote098_prismatic_crystal_lens_focusing_light_beam_into_laser_intensity": {
      "id": "prop_lote098_prismatic_crystal_lens_focusing_light_beam_into_laser_intensity",
      "name": "Prismatic crystal lens focusing light beam into laser intensity",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 2",
      "full_prompt": "Prismatic crystal lens focusing light beam into laser intensity, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 98,
      "image_url": "/assets/props/lote_098/prismatic_crystal_lens_focusing_light_beam_into_laser_intensity.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote098_deposit_of_singing_crystals_that_chime_when_wind_blows": {
      "id": "prop_lote098_deposit_of_singing_crystals_that_chime_when_wind_blows",
      "name": "Deposit of singing crystals that chime when wind blows",
      "theme": "Ermos de Cristal & Cavernas Prismaticas 2",
      "full_prompt": "Deposit of singing crystals that chime when wind blows, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 98,
      "image_url": "/assets/props/lote_098/deposit_of_singing_crystals_that_chime_when_wind_blows.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote099_clay_golem_molding_trough_filled_with_wet_sculpting_clay": {
      "id": "prop_lote099_clay_golem_molding_trough_filled_with_wet_sculpting_clay",
      "name": "Clay golem molding trough filled with wet sculpting clay",
      "theme": "Laboratorio de Golem & Automatos 1",
      "full_prompt": "Clay golem molding trough filled with wet sculpting clay, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 99,
      "image_url": "/assets/props/lote_099/clay_golem_molding_trough_filled_with_wet_sculpting_clay.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote099_stone_golem_torso_carving_in_progress_on_wooden_sculptor_trestle": {
      "id": "prop_lote099_stone_golem_torso_carving_in_progress_on_wooden_sculptor_trestle",
      "name": "Stone golem torso carving in progress on wooden sculptor trestle",
      "theme": "Laboratorio de Golem & Automatos 1",
      "full_prompt": "Stone golem torso carving in progress on wooden sculptor trestle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 99,
      "image_url": "/assets/props/lote_099/stone_golem_torso_carving_in_progress_on_wooden_sculptor_trestle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote099_iron_golem_smelting_mold_heavy_two_part_iron_foundry_flask": {
      "id": "prop_lote099_iron_golem_smelting_mold_heavy_two_part_iron_foundry_flask",
      "name": "Iron golem smelting mold heavy two-part iron foundry flask",
      "theme": "Laboratorio de Golem & Automatos 1",
      "full_prompt": "Iron golem smelting mold heavy two-part iron foundry flask, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 99,
      "image_url": "/assets/props/lote_099/iron_golem_smelting_mold_heavy_two_part_iron_foundry_flask.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote099_flesh_golem_stitching_table_with_giant_suture_needles_and_gut": {
      "id": "prop_lote099_flesh_golem_stitching_table_with_giant_suture_needles_and_gut",
      "name": "Flesh golem stitching table with giant suture needles and gut",
      "theme": "Laboratorio de Golem & Automatos 1",
      "full_prompt": "Flesh golem stitching table with giant suture needles and gut, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 99,
      "image_url": "/assets/props/lote_099/flesh_golem_stitching_table_with_giant_suture_needles_and_gut.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote099_animated_armor_standing_rack_holding_glowing_runic_plate_cuirass": {
      "id": "prop_lote099_animated_armor_standing_rack_holding_glowing_runic_plate_cuirass",
      "name": "Animated armor standing rack holding glowing runic plate cuirass",
      "theme": "Laboratorio de Golem & Automatos 1",
      "full_prompt": "Animated armor standing rack holding glowing runic plate cuirass, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 99,
      "image_url": "/assets/props/lote_099/animated_armor_standing_rack_holding_glowing_runic_plate_cuirass.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote099_golem_power_core_heart_crystal_pulsating_with_elemental_fury": {
      "id": "prop_lote099_golem_power_core_heart_crystal_pulsating_with_elemental_fury",
      "name": "Golem power core heart crystal pulsating with elemental fury",
      "theme": "Laboratorio de Golem & Automatos 1",
      "full_prompt": "Golem power core heart crystal pulsating with elemental fury, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 99,
      "image_url": "/assets/props/lote_099/golem_power_core_heart_crystal_pulsating_with_elemental_fury.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote099_hydraulic_fluid_pressure_vat_with_copper_piping_and_hand_pump": {
      "id": "prop_lote099_hydraulic_fluid_pressure_vat_with_copper_piping_and_hand_pump",
      "name": "Hydraulic fluid pressure vat with copper piping and hand pump",
      "theme": "Laboratorio de Golem & Automatos 1",
      "full_prompt": "Hydraulic fluid pressure vat with copper piping and hand pump, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 99,
      "image_url": "/assets/props/lote_099/hydraulic_fluid_pressure_vat_with_copper_piping_and_hand_pump.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote099_sparking_arc_welding_apparatus_with_brass_rods_and_graphite_tips": {
      "id": "prop_lote099_sparking_arc_welding_apparatus_with_brass_rods_and_graphite_tips",
      "name": "Sparking arc welding apparatus with brass rods and graphite tips",
      "theme": "Laboratorio de Golem & Automatos 1",
      "full_prompt": "Sparking arc welding apparatus with brass rods and graphite tips, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 99,
      "image_url": "/assets/props/lote_099/sparking_arc_welding_apparatus_with_brass_rods_and_graphite_tips.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote099_workbench_covered_in_giant_iron_bolts": {
      "id": "prop_lote099_workbench_covered_in_giant_iron_bolts",
      "name": "Workbench covered in giant iron bolts",
      "theme": "Laboratorio de Golem & Automatos 1",
      "full_prompt": "Workbench covered in giant iron bolts, washers and cotter pins, overhead view showing only top surface of seat and upper backrest from direct zenith",
      "lote": 99,
      "image_url": "/assets/props/lote_099/workbench_covered_in_giant_iron_bolts.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote100_golem_control_rod_brass_scepter_with_glowing_command_rune": {
      "id": "prop_lote100_golem_control_rod_brass_scepter_with_glowing_command_rune",
      "name": "Golem control rod brass scepter with glowing command rune",
      "theme": "Laboratorio de Golem & Automatos 2",
      "full_prompt": "Golem control rod brass scepter with glowing command rune, lying completely flat horizontally on the ground plane, direct overhead view",
      "lote": 100,
      "image_url": "/assets/props/lote_100/golem_control_rod_brass_scepter_with_glowing_command_rune.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote100_iron_golem_foot_assembly_on_heavy_assembly_stand": {
      "id": "prop_lote100_iron_golem_foot_assembly_on_heavy_assembly_stand",
      "name": "Iron golem foot assembly on heavy assembly stand",
      "theme": "Laboratorio de Golem & Automatos 2",
      "full_prompt": "Iron golem foot assembly on heavy assembly stand, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 100,
      "image_url": "/assets/props/lote_100/iron_golem_foot_assembly_on_heavy_assembly_stand.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote100_book_of_golems_ancient_manual_open_on_heavy_iron_lectern": {
      "id": "prop_lote100_book_of_golems_ancient_manual_open_on_heavy_iron_lectern",
      "name": "Book of Golems ancient manual open on heavy iron lectern",
      "theme": "Laboratorio de Golem & Automatos 2",
      "full_prompt": "Book of Golems ancient manual open on heavy iron lectern, flat planar top surface seen from perpendicular 90-degree zenith",
      "lote": 100,
      "image_url": "/assets/props/lote_100/book_of_golems_ancient_manual_open_on_heavy_iron_lectern.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote100_overhead_gantry_crane_wooden_beam_with_heavy_block_and_tackle": {
      "id": "prop_lote100_overhead_gantry_crane_wooden_beam_with_heavy_block_and_tackle",
      "name": "Overhead gantry crane wooden beam with heavy block and tackle",
      "theme": "Laboratorio de Golem & Automatos 2",
      "full_prompt": "Overhead gantry crane wooden beam with heavy block and tackle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 100,
      "image_url": "/assets/props/lote_100/overhead_gantry_crane_wooden_beam_with_heavy_block_and_tackle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote100_tub_of_lubricating_heavy_grease_with_wooden_applicator_paddle": {
      "id": "prop_lote100_tub_of_lubricating_heavy_grease_with_wooden_applicator_paddle",
      "name": "Tub of lubricating heavy grease with wooden applicator paddle",
      "theme": "Laboratorio de Golem & Automatos 2",
      "full_prompt": "Tub of lubricating heavy grease with wooden applicator paddle, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 100,
      "image_url": "/assets/props/lote_100/tub_of_lubricating_heavy_grease_with_wooden_applicator_paddle.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote100_decommissioned_clockwork_chassis_rusted_and_frozen_in_place": {
      "id": "prop_lote100_decommissioned_clockwork_chassis_rusted_and_frozen_in_place",
      "name": "Decommissioned clockwork chassis rusted and frozen in place",
      "theme": "Laboratorio de Golem & Automatos 2",
      "full_prompt": "Decommissioned clockwork chassis rusted and frozen in place, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 100,
      "image_url": "/assets/props/lote_100/decommissioned_clockwork_chassis_rusted_and_frozen_in_place.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote100_elemental_binding_circle_designed_to_harness_earth_elemental_spirit": {
      "id": "prop_lote100_elemental_binding_circle_designed_to_harness_earth_elemental_spirit",
      "name": "Elemental binding circle designed to harness earth elemental spirit",
      "theme": "Laboratorio de Golem & Automatos 2",
      "full_prompt": "Elemental binding circle designed to harness earth elemental spirit, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 100,
      "image_url": "/assets/props/lote_100/elemental_binding_circle_designed_to_harness_earth_elemental_spirit.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote100_test_firing_target_wooden_dummy_reinforced_with_iron_plates": {
      "id": "prop_lote100_test_firing_target_wooden_dummy_reinforced_with_iron_plates",
      "name": "Test firing target wooden dummy reinforced with iron plates",
      "theme": "Laboratorio de Golem & Automatos 2",
      "full_prompt": "Test firing target wooden dummy reinforced with iron plates, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 100,
      "image_url": "/assets/props/lote_100/test_firing_target_wooden_dummy_reinforced_with_iron_plates.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
  "prop_lote100_foundry_cooling_tank_bubbling_with_dark_oil_and_iron_shavings": {
      "id": "prop_lote100_foundry_cooling_tank_bubbling_with_dark_oil_and_iron_shavings",
      "name": "Foundry cooling tank bubbling with dark oil and iron shavings",
      "theme": "Laboratorio de Golem & Automatos 2",
      "full_prompt": "Foundry cooling tank bubbling with dark oil and iron shavings, strictly flat 90-degree zenith overhead view of top surface",
      "lote": 100,
      "image_url": "/assets/props/lote_100/foundry_cooling_tank_bubbling_with_dark_oil_and_iron_shavings.png",
      "grid_size": {
          "width": 1,
          "height": 1
      }
  },
};

export const scenarioPropsList: ScenarioPropItem[] = Object.keys(scenarioPropsCatalog).map(
  (k) => scenarioPropsCatalog[k]
);
