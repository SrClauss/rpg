// Catálogo determinístico de Avatares Raça × Classe mapeado para os spritesheets reais em /assets/tokens/lotes/

export interface AvatarEntry {
  id: string;
  name: string;
  race: string;
  class: string;
  gender: "male" | "female";
  sheetUrl: string;
  row: number;
  col: number;
}

export const AVATAR_CATALOG: AvatarEntry[] = [
  {
    "id": "human_male_barbarian",
    "name": "Bárbaro Humano",
    "race": "human",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "human_female_barbarian",
    "name": "Bárbara Humana",
    "race": "human",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "human_male_bard",
    "name": "Bardo Humano",
    "race": "human",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "human_female_bard",
    "name": "Barda Humana",
    "race": "human",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "human_male_cleric",
    "name": "Clérigo Humano",
    "race": "human",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "human_female_cleric",
    "name": "Clériga Humana",
    "race": "human",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "human_male_druid",
    "name": "Druida Humano",
    "race": "human",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "human_female_druid",
    "name": "Druida Humana",
    "race": "human",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "human_male_fighter",
    "name": "Guerreiro Humano",
    "race": "human",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "human_female_fighter",
    "name": "Guerreira Humana",
    "race": "human",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "human_male_monk",
    "name": "Monge Humano",
    "race": "human",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "human_female_monk",
    "name": "Monja Humana",
    "race": "human",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "human_male_paladin",
    "name": "Paladino Humano",
    "race": "human",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "human_female_paladin",
    "name": "Paladina Humana",
    "race": "human",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "human_male_ranger",
    "name": "Patrulheiro Humano",
    "race": "human",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "human_female_ranger",
    "name": "Patrulheira Humana",
    "race": "human",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "human_male_rogue",
    "name": "Ladino Humano",
    "race": "human",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "human_female_rogue",
    "name": "Ladina Humana",
    "race": "human",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "human_male_sorcerer",
    "name": "Feiticeiro Humano",
    "race": "human",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "human_female_sorcerer",
    "name": "Feiticeira Humana",
    "race": "human",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "human_male_warlock",
    "name": "Bruxo Humano",
    "race": "human",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "human_female_warlock",
    "name": "Bruxa Humana",
    "race": "human",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "human_male_wizard",
    "name": "Mago Humano",
    "race": "human",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "human_female_wizard",
    "name": "Maga Humana",
    "race": "human",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_01.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "high_elf_male_barbarian_cloth_robe",
    "name": "High Elf Male Barbarian (Cloth/Robe)",
    "race": "high_elf",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "high_elf_female_barbarian_cloth_robe",
    "name": "High Elf Female Barbarian (Cloth/Robe)",
    "race": "high_elf",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "high_elf_male_bard_leather_armor",
    "name": "High Elf Male Bard (Leather Armor)",
    "race": "high_elf",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "high_elf_female_bard_leather_armor",
    "name": "High Elf Female Bard (Leather Armor)",
    "race": "high_elf",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "high_elf_male_cleric_plate_armor",
    "name": "High Elf Male Cleric (Plate Armor)",
    "race": "high_elf",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "high_elf_female_cleric_plate_armor",
    "name": "High Elf Female Cleric (Plate Armor)",
    "race": "high_elf",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "high_elf_male_druid_leather_armor",
    "name": "High Elf Male Druid (Leather Armor)",
    "race": "high_elf",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "high_elf_female_druid_leather_armor",
    "name": "High Elf Female Druid (Leather Armor)",
    "race": "high_elf",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "high_elf_male_fighter_plate_armor",
    "name": "High Elf Male Fighter (Plate Armor)",
    "race": "high_elf",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "high_elf_female_fighter_plate_armor",
    "name": "High Elf Female Fighter (Plate Armor)",
    "race": "high_elf",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "high_elf_male_monk_cloth_robe",
    "name": "High Elf Male Monk (Cloth/Robe)",
    "race": "high_elf",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "high_elf_female_monk_cloth_robe",
    "name": "High Elf Female Monk (Cloth/Robe)",
    "race": "high_elf",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "high_elf_male_paladin_plate_armor",
    "name": "High Elf Male Paladin (Plate Armor)",
    "race": "high_elf",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "high_elf_female_paladin_plate_armor",
    "name": "High Elf Female Paladin (Plate Armor)",
    "race": "high_elf",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "high_elf_male_ranger_leather_armor",
    "name": "High Elf Male Ranger (Leather Armor)",
    "race": "high_elf",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "high_elf_female_ranger_leather_armor",
    "name": "High Elf Female Ranger (Leather Armor)",
    "race": "high_elf",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "high_elf_male_rogue_leather_armor",
    "name": "High Elf Male Rogue (Leather Armor)",
    "race": "high_elf",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "high_elf_female_rogue_leather_armor",
    "name": "High Elf Female Rogue (Leather Armor)",
    "race": "high_elf",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "high_elf_male_sorcerer_cloth_robe",
    "name": "High Elf Male Sorcerer (Cloth/Robe)",
    "race": "high_elf",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "high_elf_female_sorcerer_cloth_robe",
    "name": "High Elf Female Sorcerer (Cloth/Robe)",
    "race": "high_elf",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "high_elf_male_warlock_leather_armor",
    "name": "High Elf Male Warlock (Leather Armor)",
    "race": "high_elf",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "high_elf_female_warlock_leather_armor",
    "name": "High Elf Female Warlock (Leather Armor)",
    "race": "high_elf",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_02.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "high_elf_male_wizard_cloth_robe",
    "name": "High Elf Male Wizard (Cloth/Robe)",
    "race": "high_elf",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "high_elf_female_wizard_cloth_robe",
    "name": "High Elf Female Wizard (Cloth/Robe)",
    "race": "high_elf",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "wood_elf_male_barbarian_cloth_robe",
    "name": "Wood Elf Male Barbarian (Cloth/Robe)",
    "race": "elf",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "wood_elf_female_barbarian_cloth_robe",
    "name": "Wood Elf Female Barbarian (Cloth/Robe)",
    "race": "elf",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "wood_elf_male_bard_leather_armor",
    "name": "Wood Elf Male Bard (Leather Armor)",
    "race": "elf",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "wood_elf_female_bard_leather_armor",
    "name": "Wood Elf Female Bard (Leather Armor)",
    "race": "elf",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "wood_elf_male_cleric_plate_armor",
    "name": "Wood Elf Male Cleric (Plate Armor)",
    "race": "elf",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "wood_elf_female_cleric_plate_armor",
    "name": "Wood Elf Female Cleric (Plate Armor)",
    "race": "elf",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "wood_elf_male_druid_leather_armor",
    "name": "Wood Elf Male Druid (Leather Armor)",
    "race": "elf",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "wood_elf_female_druid_leather_armor",
    "name": "Wood Elf Female Druid (Leather Armor)",
    "race": "elf",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "wood_elf_male_fighter_plate_armor",
    "name": "Wood Elf Male Fighter (Plate Armor)",
    "race": "elf",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "wood_elf_female_fighter_plate_armor",
    "name": "Wood Elf Female Fighter (Plate Armor)",
    "race": "elf",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "wood_elf_male_monk_cloth_robe",
    "name": "Wood Elf Male Monk (Cloth/Robe)",
    "race": "elf",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "wood_elf_female_monk_cloth_robe",
    "name": "Wood Elf Female Monk (Cloth/Robe)",
    "race": "elf",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "wood_elf_male_paladin_plate_armor",
    "name": "Wood Elf Male Paladin (Plate Armor)",
    "race": "elf",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "wood_elf_female_paladin_plate_armor",
    "name": "Wood Elf Female Paladin (Plate Armor)",
    "race": "elf",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "wood_elf_male_ranger_leather_armor",
    "name": "Wood Elf Male Ranger (Leather Armor)",
    "race": "elf",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "wood_elf_female_ranger_leather_armor",
    "name": "Wood Elf Female Ranger (Leather Armor)",
    "race": "elf",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "wood_elf_male_rogue_leather_armor",
    "name": "Wood Elf Male Rogue (Leather Armor)",
    "race": "elf",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "wood_elf_female_rogue_leather_armor",
    "name": "Wood Elf Female Rogue (Leather Armor)",
    "race": "elf",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "wood_elf_male_sorcerer_cloth_robe",
    "name": "Wood Elf Male Sorcerer (Cloth/Robe)",
    "race": "elf",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_03.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "wood_elf_female_sorcerer_cloth_robe",
    "name": "Wood Elf Female Sorcerer (Cloth/Robe)",
    "race": "elf",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "wood_elf_male_warlock_leather_armor",
    "name": "Wood Elf Male Warlock (Leather Armor)",
    "race": "elf",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "wood_elf_female_warlock_leather_armor",
    "name": "Wood Elf Female Warlock (Leather Armor)",
    "race": "elf",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "wood_elf_male_wizard_cloth_robe",
    "name": "Wood Elf Male Wizard (Cloth/Robe)",
    "race": "elf",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "wood_elf_female_wizard_cloth_robe",
    "name": "Wood Elf Female Wizard (Cloth/Robe)",
    "race": "elf",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "drow_male_barbarian_cloth_robe",
    "name": "Drow Male Barbarian (Cloth/Robe)",
    "race": "elf",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "drow_female_barbarian_cloth_robe",
    "name": "Drow Female Barbarian (Cloth/Robe)",
    "race": "elf",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "drow_male_bard_leather_armor",
    "name": "Drow Male Bard (Leather Armor)",
    "race": "elf",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "drow_female_bard_leather_armor",
    "name": "Drow Female Bard (Leather Armor)",
    "race": "elf",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "drow_male_cleric_plate_armor",
    "name": "Drow Male Cleric (Plate Armor)",
    "race": "elf",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "drow_female_cleric_plate_armor",
    "name": "Drow Female Cleric (Plate Armor)",
    "race": "elf",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "drow_male_druid_leather_armor",
    "name": "Drow Male Druid (Leather Armor)",
    "race": "elf",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "drow_female_druid_leather_armor",
    "name": "Drow Female Druid (Leather Armor)",
    "race": "elf",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "drow_male_fighter_plate_armor",
    "name": "Drow Male Fighter (Plate Armor)",
    "race": "elf",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "drow_female_fighter_plate_armor",
    "name": "Drow Female Fighter (Plate Armor)",
    "race": "elf",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "drow_male_monk_cloth_robe",
    "name": "Drow Male Monk (Cloth/Robe)",
    "race": "elf",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "drow_female_monk_cloth_robe",
    "name": "Drow Female Monk (Cloth/Robe)",
    "race": "elf",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "drow_male_paladin_plate_armor",
    "name": "Drow Male Paladin (Plate Armor)",
    "race": "elf",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "drow_female_paladin_plate_armor",
    "name": "Drow Female Paladin (Plate Armor)",
    "race": "elf",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "drow_male_ranger_leather_armor",
    "name": "Drow Male Ranger (Leather Armor)",
    "race": "elf",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "drow_female_ranger_leather_armor",
    "name": "Drow Female Ranger (Leather Armor)",
    "race": "elf",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_04.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "drow_male_rogue_leather_armor",
    "name": "Drow Male Rogue (Leather Armor)",
    "race": "elf",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "drow_female_rogue_leather_armor",
    "name": "Drow Female Rogue (Leather Armor)",
    "race": "elf",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "drow_male_sorcerer_cloth_robe",
    "name": "Drow Male Sorcerer (Cloth/Robe)",
    "race": "elf",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "drow_female_sorcerer_cloth_robe",
    "name": "Drow Female Sorcerer (Cloth/Robe)",
    "race": "elf",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "drow_male_warlock_leather_armor",
    "name": "Drow Male Warlock (Leather Armor)",
    "race": "elf",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "drow_female_warlock_leather_armor",
    "name": "Drow Female Warlock (Leather Armor)",
    "race": "elf",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "drow_male_wizard_cloth_robe",
    "name": "Drow Male Wizard (Cloth/Robe)",
    "race": "elf",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "drow_female_wizard_cloth_robe",
    "name": "Drow Female Wizard (Cloth/Robe)",
    "race": "elf",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "mountain_dwarf_male_barbarian_cloth_robe",
    "name": "Mountain Dwarf Male Barbarian (Cloth/Robe)",
    "race": "dwarf",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "mountain_dwarf_female_barbarian_cloth_robe",
    "name": "Mountain Dwarf Female Barbarian (Cloth/Robe)",
    "race": "dwarf",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "mountain_dwarf_male_bard_leather_armor",
    "name": "Mountain Dwarf Male Bard (Leather Armor)",
    "race": "dwarf",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "mountain_dwarf_female_bard_leather_armor",
    "name": "Mountain Dwarf Female Bard (Leather Armor)",
    "race": "dwarf",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "mountain_dwarf_male_cleric_plate_armor",
    "name": "Mountain Dwarf Male Cleric (Plate Armor)",
    "race": "dwarf",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "mountain_dwarf_female_cleric_plate_armor",
    "name": "Mountain Dwarf Female Cleric (Plate Armor)",
    "race": "dwarf",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "mountain_dwarf_male_druid_leather_armor",
    "name": "Mountain Dwarf Male Druid (Leather Armor)",
    "race": "dwarf",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "mountain_dwarf_female_druid_leather_armor",
    "name": "Mountain Dwarf Female Druid (Leather Armor)",
    "race": "dwarf",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "mountain_dwarf_male_fighter_plate_armor",
    "name": "Mountain Dwarf Male Fighter (Plate Armor)",
    "race": "dwarf",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "mountain_dwarf_female_fighter_plate_armor",
    "name": "Mountain Dwarf Female Fighter (Plate Armor)",
    "race": "dwarf",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "mountain_dwarf_male_monk_cloth_robe",
    "name": "Mountain Dwarf Male Monk (Cloth/Robe)",
    "race": "dwarf",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "mountain_dwarf_female_monk_cloth_robe",
    "name": "Mountain Dwarf Female Monk (Cloth/Robe)",
    "race": "dwarf",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "mountain_dwarf_male_paladin_plate_armor",
    "name": "Mountain Dwarf Male Paladin (Plate Armor)",
    "race": "dwarf",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_05.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "mountain_dwarf_female_paladin_plate_armor",
    "name": "Mountain Dwarf Female Paladin (Plate Armor)",
    "race": "dwarf",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "mountain_dwarf_male_ranger_leather_armor",
    "name": "Mountain Dwarf Male Ranger (Leather Armor)",
    "race": "dwarf",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "mountain_dwarf_female_ranger_leather_armor",
    "name": "Mountain Dwarf Female Ranger (Leather Armor)",
    "race": "dwarf",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "mountain_dwarf_male_rogue_leather_armor",
    "name": "Mountain Dwarf Male Rogue (Leather Armor)",
    "race": "dwarf",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "mountain_dwarf_female_rogue_leather_armor",
    "name": "Mountain Dwarf Female Rogue (Leather Armor)",
    "race": "dwarf",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "mountain_dwarf_male_sorcerer_cloth_robe",
    "name": "Mountain Dwarf Male Sorcerer (Cloth/Robe)",
    "race": "dwarf",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "mountain_dwarf_female_sorcerer_cloth_robe",
    "name": "Mountain Dwarf Female Sorcerer (Cloth/Robe)",
    "race": "dwarf",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "mountain_dwarf_male_warlock_leather_armor",
    "name": "Mountain Dwarf Male Warlock (Leather Armor)",
    "race": "dwarf",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "mountain_dwarf_female_warlock_leather_armor",
    "name": "Mountain Dwarf Female Warlock (Leather Armor)",
    "race": "dwarf",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "mountain_dwarf_male_wizard_cloth_robe",
    "name": "Mountain Dwarf Male Wizard (Cloth/Robe)",
    "race": "dwarf",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "mountain_dwarf_female_wizard_cloth_robe",
    "name": "Mountain Dwarf Female Wizard (Cloth/Robe)",
    "race": "dwarf",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "hill_dwarf_male_barbarian_cloth_robe",
    "name": "Hill Dwarf Male Barbarian (Cloth/Robe)",
    "race": "hill_dwarf",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "hill_dwarf_female_barbarian_cloth_robe",
    "name": "Hill Dwarf Female Barbarian (Cloth/Robe)",
    "race": "hill_dwarf",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "hill_dwarf_male_bard_leather_armor",
    "name": "Hill Dwarf Male Bard (Leather Armor)",
    "race": "hill_dwarf",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "hill_dwarf_female_bard_leather_armor",
    "name": "Hill Dwarf Female Bard (Leather Armor)",
    "race": "hill_dwarf",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "hill_dwarf_male_cleric_plate_armor",
    "name": "Hill Dwarf Male Cleric (Plate Armor)",
    "race": "hill_dwarf",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "hill_dwarf_female_cleric_plate_armor",
    "name": "Hill Dwarf Female Cleric (Plate Armor)",
    "race": "hill_dwarf",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "hill_dwarf_male_druid_leather_armor",
    "name": "Hill Dwarf Male Druid (Leather Armor)",
    "race": "hill_dwarf",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "hill_dwarf_female_druid_leather_armor",
    "name": "Hill Dwarf Female Druid (Leather Armor)",
    "race": "hill_dwarf",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "hill_dwarf_male_fighter_plate_armor",
    "name": "Hill Dwarf Male Fighter (Plate Armor)",
    "race": "hill_dwarf",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "hill_dwarf_female_fighter_plate_armor",
    "name": "Hill Dwarf Female Fighter (Plate Armor)",
    "race": "hill_dwarf",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_06.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "hill_dwarf_male_monk_cloth_robe",
    "name": "Hill Dwarf Male Monk (Cloth/Robe)",
    "race": "hill_dwarf",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "hill_dwarf_female_monk_cloth_robe",
    "name": "Hill Dwarf Female Monk (Cloth/Robe)",
    "race": "hill_dwarf",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "hill_dwarf_male_paladin_plate_armor",
    "name": "Hill Dwarf Male Paladin (Plate Armor)",
    "race": "hill_dwarf",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "hill_dwarf_female_paladin_plate_armor",
    "name": "Hill Dwarf Female Paladin (Plate Armor)",
    "race": "hill_dwarf",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "hill_dwarf_male_ranger_leather_armor",
    "name": "Hill Dwarf Male Ranger (Leather Armor)",
    "race": "hill_dwarf",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "hill_dwarf_female_ranger_leather_armor",
    "name": "Hill Dwarf Female Ranger (Leather Armor)",
    "race": "hill_dwarf",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "hill_dwarf_male_rogue_leather_armor",
    "name": "Hill Dwarf Male Rogue (Leather Armor)",
    "race": "hill_dwarf",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "hill_dwarf_female_rogue_leather_armor",
    "name": "Hill Dwarf Female Rogue (Leather Armor)",
    "race": "hill_dwarf",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "hill_dwarf_male_sorcerer_cloth_robe",
    "name": "Hill Dwarf Male Sorcerer (Cloth/Robe)",
    "race": "hill_dwarf",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "hill_dwarf_female_sorcerer_cloth_robe",
    "name": "Hill Dwarf Female Sorcerer (Cloth/Robe)",
    "race": "hill_dwarf",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "hill_dwarf_male_warlock_leather_armor",
    "name": "Hill Dwarf Male Warlock (Leather Armor)",
    "race": "hill_dwarf",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "hill_dwarf_female_warlock_leather_armor",
    "name": "Hill Dwarf Female Warlock (Leather Armor)",
    "race": "hill_dwarf",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "hill_dwarf_male_wizard_cloth_robe",
    "name": "Hill Dwarf Male Wizard (Cloth/Robe)",
    "race": "hill_dwarf",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "hill_dwarf_female_wizard_cloth_robe",
    "name": "Hill Dwarf Female Wizard (Cloth/Robe)",
    "race": "hill_dwarf",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "lightfoot_halfling_male_barbarian_cloth_robe",
    "name": "Lightfoot Halfling Male Barbarian (Cloth/Robe)",
    "race": "lightfoot_halfling",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "lightfoot_halfling_female_barbarian_cloth_robe",
    "name": "Lightfoot Halfling Female Barbarian (Cloth/Robe)",
    "race": "lightfoot_halfling",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "lightfoot_halfling_male_bard_leather_armor",
    "name": "Lightfoot Halfling Male Bard (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "lightfoot_halfling_female_bard_leather_armor",
    "name": "Lightfoot Halfling Female Bard (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "lightfoot_halfling_male_cleric_plate_armor",
    "name": "Lightfoot Halfling Male Cleric (Plate Armor)",
    "race": "lightfoot_halfling",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "lightfoot_halfling_female_cleric_plate_armor",
    "name": "Lightfoot Halfling Female Cleric (Plate Armor)",
    "race": "lightfoot_halfling",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "lightfoot_halfling_male_druid_leather_armor",
    "name": "Lightfoot Halfling Male Druid (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_07.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "lightfoot_halfling_female_druid_leather_armor",
    "name": "Lightfoot Halfling Female Druid (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "lightfoot_halfling_male_fighter_plate_armor",
    "name": "Lightfoot Halfling Male Fighter (Plate Armor)",
    "race": "lightfoot_halfling",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "lightfoot_halfling_female_fighter_plate_armor",
    "name": "Lightfoot Halfling Female Fighter (Plate Armor)",
    "race": "lightfoot_halfling",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "lightfoot_halfling_male_monk_cloth_robe",
    "name": "Lightfoot Halfling Male Monk (Cloth/Robe)",
    "race": "lightfoot_halfling",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "lightfoot_halfling_female_monk_cloth_robe",
    "name": "Lightfoot Halfling Female Monk (Cloth/Robe)",
    "race": "lightfoot_halfling",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "lightfoot_halfling_male_paladin_plate_armor",
    "name": "Lightfoot Halfling Male Paladin (Plate Armor)",
    "race": "lightfoot_halfling",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "lightfoot_halfling_female_paladin_plate_armor",
    "name": "Lightfoot Halfling Female Paladin (Plate Armor)",
    "race": "lightfoot_halfling",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "lightfoot_halfling_male_ranger_leather_armor",
    "name": "Lightfoot Halfling Male Ranger (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "lightfoot_halfling_female_ranger_leather_armor",
    "name": "Lightfoot Halfling Female Ranger (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "lightfoot_halfling_male_rogue_leather_armor",
    "name": "Lightfoot Halfling Male Rogue (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "lightfoot_halfling_female_rogue_leather_armor",
    "name": "Lightfoot Halfling Female Rogue (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "lightfoot_halfling_male_sorcerer_cloth_robe",
    "name": "Lightfoot Halfling Male Sorcerer (Cloth/Robe)",
    "race": "lightfoot_halfling",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "lightfoot_halfling_female_sorcerer_cloth_robe",
    "name": "Lightfoot Halfling Female Sorcerer (Cloth/Robe)",
    "race": "lightfoot_halfling",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "lightfoot_halfling_male_warlock_leather_armor",
    "name": "Lightfoot Halfling Male Warlock (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "lightfoot_halfling_female_warlock_leather_armor",
    "name": "Lightfoot Halfling Female Warlock (Leather Armor)",
    "race": "lightfoot_halfling",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "lightfoot_halfling_male_wizard_cloth_robe",
    "name": "Lightfoot Halfling Male Wizard (Cloth/Robe)",
    "race": "lightfoot_halfling",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "lightfoot_halfling_female_wizard_cloth_robe",
    "name": "Lightfoot Halfling Female Wizard (Cloth/Robe)",
    "race": "lightfoot_halfling",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "stout_halfling_male_barbarian_cloth_robe",
    "name": "Stout Halfling Male Barbarian (Cloth/Robe)",
    "race": "halfling",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "stout_halfling_female_barbarian_cloth_robe",
    "name": "Stout Halfling Female Barbarian (Cloth/Robe)",
    "race": "halfling",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "stout_halfling_male_bard_leather_armor",
    "name": "Stout Halfling Male Bard (Leather Armor)",
    "race": "halfling",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "stout_halfling_female_bard_leather_armor",
    "name": "Stout Halfling Female Bard (Leather Armor)",
    "race": "halfling",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_08.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "stout_halfling_male_cleric_plate_armor",
    "name": "Stout Halfling Male Cleric (Plate Armor)",
    "race": "halfling",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "stout_halfling_female_cleric_plate_armor",
    "name": "Stout Halfling Female Cleric (Plate Armor)",
    "race": "halfling",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "stout_halfling_male_druid_leather_armor",
    "name": "Stout Halfling Male Druid (Leather Armor)",
    "race": "halfling",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "stout_halfling_female_druid_leather_armor",
    "name": "Stout Halfling Female Druid (Leather Armor)",
    "race": "halfling",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "stout_halfling_male_fighter_plate_armor",
    "name": "Stout Halfling Male Fighter (Plate Armor)",
    "race": "halfling",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "stout_halfling_female_fighter_plate_armor",
    "name": "Stout Halfling Female Fighter (Plate Armor)",
    "race": "halfling",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "stout_halfling_male_monk_cloth_robe",
    "name": "Stout Halfling Male Monk (Cloth/Robe)",
    "race": "halfling",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "stout_halfling_female_monk_cloth_robe",
    "name": "Stout Halfling Female Monk (Cloth/Robe)",
    "race": "halfling",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "stout_halfling_male_paladin_plate_armor",
    "name": "Stout Halfling Male Paladin (Plate Armor)",
    "race": "halfling",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "stout_halfling_female_paladin_plate_armor",
    "name": "Stout Halfling Female Paladin (Plate Armor)",
    "race": "halfling",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "stout_halfling_male_ranger_leather_armor",
    "name": "Stout Halfling Male Ranger (Leather Armor)",
    "race": "halfling",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "stout_halfling_female_ranger_leather_armor",
    "name": "Stout Halfling Female Ranger (Leather Armor)",
    "race": "halfling",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "stout_halfling_male_rogue_leather_armor",
    "name": "Stout Halfling Male Rogue (Leather Armor)",
    "race": "halfling",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "stout_halfling_female_rogue_leather_armor",
    "name": "Stout Halfling Female Rogue (Leather Armor)",
    "race": "halfling",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "stout_halfling_male_sorcerer_cloth_robe",
    "name": "Stout Halfling Male Sorcerer (Cloth/Robe)",
    "race": "halfling",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "stout_halfling_female_sorcerer_cloth_robe",
    "name": "Stout Halfling Female Sorcerer (Cloth/Robe)",
    "race": "halfling",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "stout_halfling_male_warlock_leather_armor",
    "name": "Stout Halfling Male Warlock (Leather Armor)",
    "race": "halfling",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "stout_halfling_female_warlock_leather_armor",
    "name": "Stout Halfling Female Warlock (Leather Armor)",
    "race": "halfling",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "stout_halfling_male_wizard_cloth_robe",
    "name": "Stout Halfling Male Wizard (Cloth/Robe)",
    "race": "halfling",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "stout_halfling_female_wizard_cloth_robe",
    "name": "Stout Halfling Female Wizard (Cloth/Robe)",
    "race": "halfling",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "rock_gnome_male_barbarian_cloth_robe",
    "name": "Rock Gnome Male Barbarian (Cloth/Robe)",
    "race": "rock_gnome",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_09.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "rock_gnome_female_barbarian_cloth_robe",
    "name": "Rock Gnome Female Barbarian (Cloth/Robe)",
    "race": "rock_gnome",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "rock_gnome_male_bard_leather_armor",
    "name": "Rock Gnome Male Bard (Leather Armor)",
    "race": "rock_gnome",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "rock_gnome_female_bard_leather_armor",
    "name": "Rock Gnome Female Bard (Leather Armor)",
    "race": "rock_gnome",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "rock_gnome_male_cleric_plate_armor",
    "name": "Rock Gnome Male Cleric (Plate Armor)",
    "race": "rock_gnome",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "rock_gnome_female_cleric_plate_armor",
    "name": "Rock Gnome Female Cleric (Plate Armor)",
    "race": "rock_gnome",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "rock_gnome_male_druid_leather_armor",
    "name": "Rock Gnome Male Druid (Leather Armor)",
    "race": "rock_gnome",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "rock_gnome_female_druid_leather_armor",
    "name": "Rock Gnome Female Druid (Leather Armor)",
    "race": "rock_gnome",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "rock_gnome_male_fighter_plate_armor",
    "name": "Rock Gnome Male Fighter (Plate Armor)",
    "race": "rock_gnome",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "rock_gnome_female_fighter_plate_armor",
    "name": "Rock Gnome Female Fighter (Plate Armor)",
    "race": "rock_gnome",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "rock_gnome_male_monk_cloth_robe",
    "name": "Rock Gnome Male Monk (Cloth/Robe)",
    "race": "rock_gnome",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "rock_gnome_female_monk_cloth_robe",
    "name": "Rock Gnome Female Monk (Cloth/Robe)",
    "race": "rock_gnome",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "rock_gnome_male_paladin_plate_armor",
    "name": "Rock Gnome Male Paladin (Plate Armor)",
    "race": "rock_gnome",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "rock_gnome_female_paladin_plate_armor",
    "name": "Rock Gnome Female Paladin (Plate Armor)",
    "race": "rock_gnome",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "rock_gnome_male_ranger_leather_armor",
    "name": "Rock Gnome Male Ranger (Leather Armor)",
    "race": "rock_gnome",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "rock_gnome_female_ranger_leather_armor",
    "name": "Rock Gnome Female Ranger (Leather Armor)",
    "race": "rock_gnome",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "rock_gnome_male_rogue_leather_armor",
    "name": "Rock Gnome Male Rogue (Leather Armor)",
    "race": "rock_gnome",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "rock_gnome_female_rogue_leather_armor",
    "name": "Rock Gnome Female Rogue (Leather Armor)",
    "race": "rock_gnome",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "rock_gnome_male_sorcerer_cloth_robe",
    "name": "Rock Gnome Male Sorcerer (Cloth/Robe)",
    "race": "rock_gnome",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "rock_gnome_female_sorcerer_cloth_robe",
    "name": "Rock Gnome Female Sorcerer (Cloth/Robe)",
    "race": "rock_gnome",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "rock_gnome_male_warlock_leather_armor",
    "name": "Rock Gnome Male Warlock (Leather Armor)",
    "race": "rock_gnome",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "rock_gnome_female_warlock_leather_armor",
    "name": "Rock Gnome Female Warlock (Leather Armor)",
    "race": "rock_gnome",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "rock_gnome_male_wizard_cloth_robe",
    "name": "Rock Gnome Male Wizard (Cloth/Robe)",
    "race": "rock_gnome",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "rock_gnome_female_wizard_cloth_robe",
    "name": "Rock Gnome Female Wizard (Cloth/Robe)",
    "race": "rock_gnome",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_10.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "forest_gnome_male_barbarian_cloth_robe",
    "name": "Forest Gnome Male Barbarian (Cloth/Robe)",
    "race": "gnome",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "forest_gnome_female_barbarian_cloth_robe",
    "name": "Forest Gnome Female Barbarian (Cloth/Robe)",
    "race": "gnome",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "forest_gnome_male_bard_leather_armor",
    "name": "Forest Gnome Male Bard (Leather Armor)",
    "race": "gnome",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "forest_gnome_female_bard_leather_armor",
    "name": "Forest Gnome Female Bard (Leather Armor)",
    "race": "gnome",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "forest_gnome_male_cleric_plate_armor",
    "name": "Forest Gnome Male Cleric (Plate Armor)",
    "race": "gnome",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "forest_gnome_female_cleric_plate_armor",
    "name": "Forest Gnome Female Cleric (Plate Armor)",
    "race": "gnome",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "forest_gnome_male_druid_leather_armor",
    "name": "Forest Gnome Male Druid (Leather Armor)",
    "race": "gnome",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "forest_gnome_female_druid_leather_armor",
    "name": "Forest Gnome Female Druid (Leather Armor)",
    "race": "gnome",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "forest_gnome_male_fighter_plate_armor",
    "name": "Forest Gnome Male Fighter (Plate Armor)",
    "race": "gnome",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "forest_gnome_female_fighter_plate_armor",
    "name": "Forest Gnome Female Fighter (Plate Armor)",
    "race": "gnome",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "forest_gnome_male_monk_cloth_robe",
    "name": "Forest Gnome Male Monk (Cloth/Robe)",
    "race": "gnome",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "forest_gnome_female_monk_cloth_robe",
    "name": "Forest Gnome Female Monk (Cloth/Robe)",
    "race": "gnome",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "forest_gnome_male_paladin_plate_armor",
    "name": "Forest Gnome Male Paladin (Plate Armor)",
    "race": "gnome",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "forest_gnome_female_paladin_plate_armor",
    "name": "Forest Gnome Female Paladin (Plate Armor)",
    "race": "gnome",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "forest_gnome_male_ranger_leather_armor",
    "name": "Forest Gnome Male Ranger (Leather Armor)",
    "race": "gnome",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "forest_gnome_female_ranger_leather_armor",
    "name": "Forest Gnome Female Ranger (Leather Armor)",
    "race": "gnome",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "forest_gnome_male_rogue_leather_armor",
    "name": "Forest Gnome Male Rogue (Leather Armor)",
    "race": "gnome",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "forest_gnome_female_rogue_leather_armor",
    "name": "Forest Gnome Female Rogue (Leather Armor)",
    "race": "gnome",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "forest_gnome_male_sorcerer_cloth_robe",
    "name": "Forest Gnome Male Sorcerer (Cloth/Robe)",
    "race": "gnome",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "forest_gnome_female_sorcerer_cloth_robe",
    "name": "Forest Gnome Female Sorcerer (Cloth/Robe)",
    "race": "gnome",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "forest_gnome_male_warlock_leather_armor",
    "name": "Forest Gnome Male Warlock (Leather Armor)",
    "race": "gnome",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "forest_gnome_female_warlock_leather_armor",
    "name": "Forest Gnome Female Warlock (Leather Armor)",
    "race": "gnome",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "forest_gnome_male_wizard_cloth_robe",
    "name": "Forest Gnome Male Wizard (Cloth/Robe)",
    "race": "gnome",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_11.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "forest_gnome_female_wizard_cloth_robe",
    "name": "Forest Gnome Female Wizard (Cloth/Robe)",
    "race": "gnome",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "half_elf_male_barbarian_cloth_robe",
    "name": "Half-Elf Male Barbarian (Cloth/Robe)",
    "race": "half_elf",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "half_elf_female_barbarian_cloth_robe",
    "name": "Half-Elf Female Barbarian (Cloth/Robe)",
    "race": "half_elf",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "half_elf_male_bard_leather_armor",
    "name": "Half-Elf Male Bard (Leather Armor)",
    "race": "half_elf",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "half_elf_female_bard_leather_armor",
    "name": "Half-Elf Female Bard (Leather Armor)",
    "race": "half_elf",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "half_elf_male_cleric_plate_armor",
    "name": "Half-Elf Male Cleric (Plate Armor)",
    "race": "half_elf",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "half_elf_female_cleric_plate_armor",
    "name": "Half-Elf Female Cleric (Plate Armor)",
    "race": "half_elf",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "half_elf_male_druid_leather_armor",
    "name": "Half-Elf Male Druid (Leather Armor)",
    "race": "half_elf",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "half_elf_female_druid_leather_armor",
    "name": "Half-Elf Female Druid (Leather Armor)",
    "race": "half_elf",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "half_elf_male_fighter_plate_armor",
    "name": "Half-Elf Male Fighter (Plate Armor)",
    "race": "half_elf",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "half_elf_female_fighter_plate_armor",
    "name": "Half-Elf Female Fighter (Plate Armor)",
    "race": "half_elf",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "half_elf_male_monk_cloth_robe",
    "name": "Half-Elf Male Monk (Cloth/Robe)",
    "race": "half_elf",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "half_elf_female_monk_cloth_robe",
    "name": "Half-Elf Female Monk (Cloth/Robe)",
    "race": "half_elf",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "half_elf_male_paladin_plate_armor",
    "name": "Half-Elf Male Paladin (Plate Armor)",
    "race": "half_elf",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "half_elf_female_paladin_plate_armor",
    "name": "Half-Elf Female Paladin (Plate Armor)",
    "race": "half_elf",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "half_elf_male_ranger_leather_armor",
    "name": "Half-Elf Male Ranger (Leather Armor)",
    "race": "half_elf",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "half_elf_female_ranger_leather_armor",
    "name": "Half-Elf Female Ranger (Leather Armor)",
    "race": "half_elf",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "half_elf_male_rogue_leather_armor",
    "name": "Half-Elf Male Rogue (Leather Armor)",
    "race": "half_elf",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "half_elf_female_rogue_leather_armor",
    "name": "Half-Elf Female Rogue (Leather Armor)",
    "race": "half_elf",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "half_elf_male_sorcerer_cloth_robe",
    "name": "Half-Elf Male Sorcerer (Cloth/Robe)",
    "race": "half_elf",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "half_elf_female_sorcerer_cloth_robe",
    "name": "Half-Elf Female Sorcerer (Cloth/Robe)",
    "race": "half_elf",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_12.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "half_elf_male_warlock_leather_armor",
    "name": "Half-Elf Male Warlock (Leather Armor)",
    "race": "half_elf",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "half_elf_female_warlock_leather_armor",
    "name": "Half-Elf Female Warlock (Leather Armor)",
    "race": "half_elf",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "half_elf_male_wizard_cloth_robe",
    "name": "Half-Elf Male Wizard (Cloth/Robe)",
    "race": "half_elf",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "half_elf_female_wizard_cloth_robe",
    "name": "Half-Elf Female Wizard (Cloth/Robe)",
    "race": "half_elf",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "half_orc_male_barbarian_cloth_robe",
    "name": "Half-Orc Male Barbarian (Cloth/Robe)",
    "race": "half_orc",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "half_orc_female_barbarian_cloth_robe",
    "name": "Half-Orc Female Barbarian (Cloth/Robe)",
    "race": "half_orc",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "half_orc_male_bard_leather_armor",
    "name": "Half-Orc Male Bard (Leather Armor)",
    "race": "half_orc",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "half_orc_female_bard_leather_armor",
    "name": "Half-Orc Female Bard (Leather Armor)",
    "race": "half_orc",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "half_orc_male_cleric_plate_armor",
    "name": "Half-Orc Male Cleric (Plate Armor)",
    "race": "half_orc",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "half_orc_female_cleric_plate_armor",
    "name": "Half-Orc Female Cleric (Plate Armor)",
    "race": "half_orc",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "half_orc_male_druid_leather_armor",
    "name": "Half-Orc Male Druid (Leather Armor)",
    "race": "half_orc",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "half_orc_female_druid_leather_armor",
    "name": "Half-Orc Female Druid (Leather Armor)",
    "race": "half_orc",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "half_orc_male_fighter_plate_armor",
    "name": "Half-Orc Male Fighter (Plate Armor)",
    "race": "half_orc",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "half_orc_female_fighter_plate_armor",
    "name": "Half-Orc Female Fighter (Plate Armor)",
    "race": "half_orc",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "half_orc_male_monk_cloth_robe",
    "name": "Half-Orc Male Monk (Cloth/Robe)",
    "race": "half_orc",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "half_orc_female_monk_cloth_robe",
    "name": "Half-Orc Female Monk (Cloth/Robe)",
    "race": "half_orc",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "half_orc_male_paladin_plate_armor",
    "name": "Half-Orc Male Paladin (Plate Armor)",
    "race": "half_orc",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "half_orc_female_paladin_plate_armor",
    "name": "Half-Orc Female Paladin (Plate Armor)",
    "race": "half_orc",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "half_orc_male_ranger_leather_armor",
    "name": "Half-Orc Male Ranger (Leather Armor)",
    "race": "half_orc",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "half_orc_female_ranger_leather_armor",
    "name": "Half-Orc Female Ranger (Leather Armor)",
    "race": "half_orc",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "half_orc_male_rogue_leather_armor",
    "name": "Half-Orc Male Rogue (Leather Armor)",
    "race": "half_orc",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_13.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "half_orc_female_rogue_leather_armor",
    "name": "Half-Orc Female Rogue (Leather Armor)",
    "race": "half_orc",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "half_orc_male_sorcerer_cloth_robe",
    "name": "Half-Orc Male Sorcerer (Cloth/Robe)",
    "race": "half_orc",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "half_orc_female_sorcerer_cloth_robe",
    "name": "Half-Orc Female Sorcerer (Cloth/Robe)",
    "race": "half_orc",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "half_orc_male_warlock_leather_armor",
    "name": "Half-Orc Male Warlock (Leather Armor)",
    "race": "half_orc",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "half_orc_female_warlock_leather_armor",
    "name": "Half-Orc Female Warlock (Leather Armor)",
    "race": "half_orc",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "half_orc_male_wizard_cloth_robe",
    "name": "Half-Orc Male Wizard (Cloth/Robe)",
    "race": "half_orc",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "half_orc_female_wizard_cloth_robe",
    "name": "Half-Orc Female Wizard (Cloth/Robe)",
    "race": "half_orc",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "tiefling_male_barbarian_cloth_robe",
    "name": "Tiefling Male Barbarian (Cloth/Robe)",
    "race": "tiefling",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "tiefling_female_barbarian_cloth_robe",
    "name": "Tiefling Female Barbarian (Cloth/Robe)",
    "race": "tiefling",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "tiefling_male_bard_leather_armor",
    "name": "Tiefling Male Bard (Leather Armor)",
    "race": "tiefling",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "tiefling_female_bard_leather_armor",
    "name": "Tiefling Female Bard (Leather Armor)",
    "race": "tiefling",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "tiefling_male_cleric_plate_armor",
    "name": "Tiefling Male Cleric (Plate Armor)",
    "race": "tiefling",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "tiefling_female_cleric_plate_armor",
    "name": "Tiefling Female Cleric (Plate Armor)",
    "race": "tiefling",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "tiefling_male_druid_leather_armor",
    "name": "Tiefling Male Druid (Leather Armor)",
    "race": "tiefling",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "tiefling_female_druid_leather_armor",
    "name": "Tiefling Female Druid (Leather Armor)",
    "race": "tiefling",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "tiefling_male_fighter_plate_armor",
    "name": "Tiefling Male Fighter (Plate Armor)",
    "race": "tiefling",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "tiefling_female_fighter_plate_armor",
    "name": "Tiefling Female Fighter (Plate Armor)",
    "race": "tiefling",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "tiefling_male_monk_cloth_robe",
    "name": "Tiefling Male Monk (Cloth/Robe)",
    "race": "tiefling",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "tiefling_female_monk_cloth_robe",
    "name": "Tiefling Female Monk (Cloth/Robe)",
    "race": "tiefling",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "tiefling_male_paladin_plate_armor",
    "name": "Tiefling Male Paladin (Plate Armor)",
    "race": "tiefling",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "tiefling_female_paladin_plate_armor",
    "name": "Tiefling Female Paladin (Plate Armor)",
    "race": "tiefling",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_14.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "tiefling_male_ranger_leather_armor",
    "name": "Tiefling Male Ranger (Leather Armor)",
    "race": "tiefling",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "tiefling_female_ranger_leather_armor",
    "name": "Tiefling Female Ranger (Leather Armor)",
    "race": "tiefling",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "tiefling_male_rogue_leather_armor",
    "name": "Tiefling Male Rogue (Leather Armor)",
    "race": "tiefling",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "tiefling_female_rogue_leather_armor",
    "name": "Tiefling Female Rogue (Leather Armor)",
    "race": "tiefling",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "tiefling_male_sorcerer_cloth_robe",
    "name": "Tiefling Male Sorcerer (Cloth/Robe)",
    "race": "tiefling",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "tiefling_female_sorcerer_cloth_robe",
    "name": "Tiefling Female Sorcerer (Cloth/Robe)",
    "race": "tiefling",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "tiefling_male_warlock_leather_armor",
    "name": "Tiefling Male Warlock (Leather Armor)",
    "race": "tiefling",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "tiefling_female_warlock_leather_armor",
    "name": "Tiefling Female Warlock (Leather Armor)",
    "race": "tiefling",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "tiefling_male_wizard_cloth_robe",
    "name": "Tiefling Male Wizard (Cloth/Robe)",
    "race": "tiefling",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "tiefling_female_wizard_cloth_robe",
    "name": "Tiefling Female Wizard (Cloth/Robe)",
    "race": "tiefling",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "dragonborn_male_barbarian_cloth_robe",
    "name": "Dragonborn Male Barbarian (Cloth/Robe)",
    "race": "dragonborn",
    "class": "barbarian",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "dragonborn_female_barbarian_cloth_robe",
    "name": "Dragonborn Female Barbarian (Cloth/Robe)",
    "race": "dragonborn",
    "class": "barbarian",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 3,
    "col": 0
  },
  {
    "id": "dragonborn_male_bard_leather_armor",
    "name": "Dragonborn Male Bard (Leather Armor)",
    "race": "dragonborn",
    "class": "bard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 3,
    "col": 1
  },
  {
    "id": "dragonborn_female_bard_leather_armor",
    "name": "Dragonborn Female Bard (Leather Armor)",
    "race": "dragonborn",
    "class": "bard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 3,
    "col": 2
  },
  {
    "id": "dragonborn_male_cleric_plate_armor",
    "name": "Dragonborn Male Cleric (Plate Armor)",
    "race": "dragonborn",
    "class": "cleric",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 3,
    "col": 3
  },
  {
    "id": "dragonborn_female_cleric_plate_armor",
    "name": "Dragonborn Female Cleric (Plate Armor)",
    "race": "dragonborn",
    "class": "cleric",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 3,
    "col": 4
  },
  {
    "id": "dragonborn_male_druid_leather_armor",
    "name": "Dragonborn Male Druid (Leather Armor)",
    "race": "dragonborn",
    "class": "druid",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 4,
    "col": 0
  },
  {
    "id": "dragonborn_female_druid_leather_armor",
    "name": "Dragonborn Female Druid (Leather Armor)",
    "race": "dragonborn",
    "class": "druid",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 4,
    "col": 1
  },
  {
    "id": "dragonborn_male_fighter_plate_armor",
    "name": "Dragonborn Male Fighter (Plate Armor)",
    "race": "dragonborn",
    "class": "fighter",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 4,
    "col": 2
  },
  {
    "id": "dragonborn_female_fighter_plate_armor",
    "name": "Dragonborn Female Fighter (Plate Armor)",
    "race": "dragonborn",
    "class": "fighter",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 4,
    "col": 3
  },
  {
    "id": "dragonborn_male_monk_cloth_robe",
    "name": "Dragonborn Male Monk (Cloth/Robe)",
    "race": "dragonborn",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_15.webp",
    "row": 4,
    "col": 4
  },
  {
    "id": "dragonborn_female_monk_cloth_robe",
    "name": "Dragonborn Female Monk (Cloth/Robe)",
    "race": "dragonborn",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 0,
    "col": 0
  },
  {
    "id": "dragonborn_male_paladin_plate_armor",
    "name": "Dragonborn Male Paladin (Plate Armor)",
    "race": "dragonborn",
    "class": "paladin",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 0,
    "col": 1
  },
  {
    "id": "dragonborn_female_paladin_plate_armor",
    "name": "Dragonborn Female Paladin (Plate Armor)",
    "race": "dragonborn",
    "class": "paladin",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 0,
    "col": 2
  },
  {
    "id": "dragonborn_male_ranger_leather_armor",
    "name": "Dragonborn Male Ranger (Leather Armor)",
    "race": "dragonborn",
    "class": "ranger",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 0,
    "col": 3
  },
  {
    "id": "dragonborn_female_ranger_leather_armor",
    "name": "Dragonborn Female Ranger (Leather Armor)",
    "race": "dragonborn",
    "class": "ranger",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 0,
    "col": 4
  },
  {
    "id": "dragonborn_male_rogue_leather_armor",
    "name": "Dragonborn Male Rogue (Leather Armor)",
    "race": "dragonborn",
    "class": "rogue",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 1,
    "col": 0
  },
  {
    "id": "dragonborn_female_rogue_leather_armor",
    "name": "Dragonborn Female Rogue (Leather Armor)",
    "race": "dragonborn",
    "class": "rogue",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 1,
    "col": 1
  },
  {
    "id": "dragonborn_male_sorcerer_cloth_robe",
    "name": "Dragonborn Male Sorcerer (Cloth/Robe)",
    "race": "dragonborn",
    "class": "sorcerer",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 1,
    "col": 2
  },
  {
    "id": "dragonborn_female_sorcerer_cloth_robe",
    "name": "Dragonborn Female Sorcerer (Cloth/Robe)",
    "race": "dragonborn",
    "class": "sorcerer",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 1,
    "col": 3
  },
  {
    "id": "dragonborn_male_warlock_leather_armor",
    "name": "Dragonborn Male Warlock (Leather Armor)",
    "race": "dragonborn",
    "class": "warlock",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 1,
    "col": 4
  },
  {
    "id": "dragonborn_female_warlock_leather_armor",
    "name": "Dragonborn Female Warlock (Leather Armor)",
    "race": "dragonborn",
    "class": "warlock",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 2,
    "col": 0
  },
  {
    "id": "dragonborn_male_wizard_cloth_robe",
    "name": "Dragonborn Male Wizard (Cloth/Robe)",
    "race": "dragonborn",
    "class": "wizard",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 2,
    "col": 1
  },
  {
    "id": "dragonborn_female_wizard_cloth_robe",
    "name": "Dragonborn Female Wizard (Cloth/Robe)",
    "race": "dragonborn",
    "class": "wizard",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_16.webp",
    "row": 2,
    "col": 2
  },
  {
    "id": "human_male_monk",
    "name": "Human Male Monk",
    "race": "human",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_20.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "human_female_monk",
    "name": "Human Female Monk",
    "race": "human",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_20.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "elf_male_monk",
    "name": "Elf Male Monk",
    "race": "elf",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_26.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "elf_female_monk",
    "name": "Elf Female Monk",
    "race": "elf",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_26.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "dwarf_male_monk",
    "name": "Dwarf Male Monk",
    "race": "dwarf",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_32.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "dwarf_female_monk",
    "name": "Dwarf Female Monk",
    "race": "dwarf",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_32.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "halfling_male_monk",
    "name": "Halfling Male Monk",
    "race": "halfling",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_38.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "halfling_female_monk",
    "name": "Halfling Female Monk",
    "race": "halfling",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_38.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "gnome_male_monk",
    "name": "Gnome Male Monk",
    "race": "gnome",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_44.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "gnome_female_monk",
    "name": "Gnome Female Monk",
    "race": "gnome",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_44.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "half_orc_male_monk",
    "name": "Half-Orc Male Monk",
    "race": "half_orc",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_50.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "half_orc_female_monk",
    "name": "Half-Orc Female Monk",
    "race": "half_orc",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_50.webp",
    "row": 2,
    "col": 4
  },
  {
    "id": "tiefling_male_monk",
    "name": "Tiefling Male Monk",
    "race": "tiefling",
    "class": "monk",
    "gender": "male",
    "sheetUrl": "/assets/tokens/lotes/lote_56.webp",
    "row": 2,
    "col": 3
  },
  {
    "id": "tiefling_female_monk",
    "name": "Tiefling Female Monk",
    "race": "tiefling",
    "class": "monk",
    "gender": "female",
    "sheetUrl": "/assets/tokens/lotes/lote_56.webp",
    "row": 2,
    "col": 4
  }
];

const RACE_FALLBACKS: Record<string, string> = {
  hill_dwarf: "dwarf",
  high_elf: "elf",
  lightfoot_halfling: "halfling",
  rock_gnome: "gnome",
};

function normalizeKey(value: string): string {
  return value
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[\s-]+/g, "_")
    .toLowerCase();
}

export function getAvatarsForRaceClass(race: string, cls: string): AvatarEntry[] {
  const normRace = normalizeKey(race);
  const normClass = normalizeKey(cls);

  const exact = AVATAR_CATALOG.filter(
    (entry) => entry.race === normRace && entry.class === normClass
  );
  if (exact.length > 0) return exact;

  const fallbackRace = RACE_FALLBACKS[normRace];
  if (fallbackRace) {
    const byBaseRace = AVATAR_CATALOG.filter(
      (entry) => entry.race === fallbackRace && entry.class === normClass
    );
    if (byBaseRace.length > 0) return byBaseRace;
  }

  const byClass = AVATAR_CATALOG.filter((entry) => entry.class === normClass);
  if (byClass.length > 0) return byClass;

  const byRace = AVATAR_CATALOG.filter((entry) => entry.race === normRace);
  if (byRace.length > 0) return byRace;

  return AVATAR_CATALOG.slice(0, 6);
}
