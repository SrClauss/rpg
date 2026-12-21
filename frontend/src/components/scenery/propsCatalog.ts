/**
 * propsCatalog.ts
 * Authoritative Scenery & Props Catalog for Tactical RPG Canvas Engine.
 * Location: src/components/scenery/propsCatalog.ts
 *
 * Defines procedural themes for the 7 biomes, standard obstacle visual configurations,
 * tactical rule indicators (movement blocking, sight blocking, cover badges, difficult terrain hatching),
 * and prop detection heuristics.
 */

import type { Biome, CoverType, ObstacleType, SceneObstacle } from '../../types';
import { TILE_SIZE_PX } from '../../canvas/utils/coordinates';

export type PropCategory = 'wall' | 'tree' | 'boulder' | 'table' | 'column' | 'pit' | 'bushes' | 'well';

export interface BiomeVisualTheme {
  id: Biome;
  name: string;
  description: string;
  baseColor: string;
  tileVariantColor: string;
  gridLineColor: string;
  gridOpacity: number;
  accentColors: string[];
  ambientColor?: string;
  ambientOpacity?: number;
}

export interface PropVisualDefinition {
  id: string;
  name: string;
  category: PropCategory;
  defaultObstacleType: ObstacleType;
  defaultRadiusFt: number;
  blocks_movement: boolean;
  blocks_sight: boolean;
  cover: CoverType;
  mechanical_effect: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  image_url?: string;
}

export interface TacticalCoverInfo {
  cover: CoverType;
  acBonus: number;
  dexBonus: number;
  badgeText: string;
  badgeColor: string;
  borderColor: string;
  ringDash: number[];
}

/**
 * 7 Biome Procedural Themes
 */
export const BIOME_THEMES: Record<Biome, BiomeVisualTheme> = {
  village: {
    id: 'village',
    name: 'Vila Pacífica',
    description: 'Gramado campestre com caminhos de terra batida, cercas vivas e canteiros rústicos.',
    baseColor: '#365314', // deep green pasture
    tileVariantColor: '#3f6212', // olive green grass variation
    gridLineColor: '#ffffff',
    gridOpacity: 0.12,
    accentColors: ['#facc15', '#f43f5e', '#60a5fa', '#78716c'], // wildflowers & stone specks
    ambientColor: '#fef08a',
    ambientOpacity: 0.04,
  },
  forest: {
    id: 'forest',
    name: 'Floresta Densa',
    description: 'Chão musgoso com sombras orgânicas da copa das árvores, folhas caídas e terra úmida.',
    baseColor: '#142817', // dark pine floor
    tileVariantColor: '#19331d', // moss variant
    gridLineColor: '#ffffff',
    gridOpacity: 0.14,
    accentColors: ['#c2410c', '#d97706', '#4d7c0f', '#0f172a'], // amber leaves & deep canopy shadows
    ambientColor: '#15803d',
    ambientOpacity: 0.03,
  },
  dungeon: {
    id: 'dungeon',
    name: 'Masmorra Ancestral',
    description: 'Lajes de pedra escura com rejunte marcado, rachaduras milenares e glifos apagados.',
    baseColor: '#181c24', // dark slate stone
    tileVariantColor: '#202630', // flagstone variation
    gridLineColor: '#94a3b8',
    gridOpacity: 0.18,
    accentColors: ['#0f172a', '#334155', '#38bdf8', '#450a0a'], // seams, fissures, arcane runes & stains
    ambientColor: '#38bdf8',
    ambientOpacity: 0.02,
  },
  tavern: {
    id: 'tavern',
    name: 'Taverna Aquecida',
    description: 'Piso de tábuas de madeira nobre com juntas visíveis, pregos de ferro e brilho de lareira.',
    baseColor: '#3d200b', // rich aged timber
    tileVariantColor: '#4a270e', // lighter wood grain
    gridLineColor: '#fbbf24',
    gridOpacity: 0.12,
    accentColors: ['#231206', '#1c0d04', '#f59e0b', '#78350f'], // plank seams, nail heads & ale stains
    ambientColor: '#f59e0b',
    ambientOpacity: 0.06,
  },
  swamp: {
    id: 'swamp',
    name: 'Pântano Sombrio',
    description: 'Turfa encharcada, poças de lodo estagnado com brilho bioluminescente e juncos rasteiros.',
    baseColor: '#192416', // murky mire
    tileVariantColor: '#202e1c', // peat moss
    gridLineColor: '#a7f3d0',
    gridOpacity: 0.13,
    accentColors: ['#0c140f', '#14532d', '#0d9488', '#365314'], // dark pools, swamp algae & reeds
    ambientColor: '#2dd4bf',
    ambientOpacity: 0.03,
  },
  snow: {
    id: 'snow',
    name: 'Tundra Congelada',
    description: 'Manto de neve cristalina com ondulações de vento, placas de gelo translúcido e rochas.',
    baseColor: '#e2e8f0', // crisp white snow
    tileVariantColor: '#cbd5e1', // winter blue drift
    gridLineColor: '#334155', // dark contrasting grid for snow readability
    gridOpacity: 0.20,
    accentColors: ['#94a3b8', '#38bdf8', '#f8fafc', '#475569'], // ice sheen, frost sparkles & exposed rock
    ambientColor: '#60a5fa',
    ambientOpacity: 0.04,
  },
  road: {
    id: 'road',
    name: 'Estrada Real',
    description: 'Leito de terra batida e cascalho ladeado por grama selvagem, com sulcos de carruagem.',
    baseColor: '#614831', // packed earth road
    tileVariantColor: '#533c27', // dark dirt rut
    gridLineColor: '#ffffff',
    gridOpacity: 0.14,
    accentColors: ['#283a1d', '#3f5629', '#a1a1aa', '#382517'], // roadside verge, pebbles & rut grooves
    ambientColor: '#fef08a',
    ambientOpacity: 0.03,
  },
};

/**
 * Standard Scenery Obstacles Catalog
 */
export const PROPS_CATALOG: Record<string, PropVisualDefinition> = {
  oak_tree: {
    id: 'oak_tree',
    name: 'Carvalho Centenário',
    category: 'tree',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: true,
    cover: 'three_quarters',
    mechanical_effect: '+5 CA (Cobertura Três Quartos)',
    primaryColor: '#166534',
    secondaryColor: '#22c55e',
    accentColor: '#451a03',
  },
  granite_boulder: {
    id: 'granite_boulder',
    name: 'Rochedo Granítico',
    category: 'boulder',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: false,
    cover: 'half',
    mechanical_effect: '+2 CA (Meia Cobertura)',
    primaryColor: '#475569',
    secondaryColor: '#64748b',
    accentColor: '#334155',
  },
  thorny_bushes: {
    id: 'thorny_bushes',
    name: 'Arbustos Espinhosos',
    category: 'bushes',
    defaultObstacleType: 'difficult_terrain',
    defaultRadiusFt: 5,
    blocks_movement: false,
    blocks_sight: false,
    cover: 'none',
    mechanical_effect: 'Terreno Difícil (custo de movimento dobrado)',
    primaryColor: '#4d7c0f',
    secondaryColor: '#65a30d',
    accentColor: '#eab308',
  },
  stone_wall: {
    id: 'stone_wall',
    name: 'Muralha de Pedra',
    category: 'wall',
    defaultObstacleType: 'chokepoint',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: true,
    cover: 'full',
    mechanical_effect: 'Bloqueio total de visão e movimento',
    primaryColor: '#334155',
    secondaryColor: '#475569',
    accentColor: '#1e293b',
  },
  wooden_fence: {
    id: 'wooden_fence',
    name: 'Cerca de Madeira',
    category: 'wall',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: false,
    cover: 'half',
    mechanical_effect: '+2 CA (Meia Cobertura)',
    primaryColor: '#78350f',
    secondaryColor: '#92400e',
    accentColor: '#451a03',
  },
  tavern_table: {
    id: 'tavern_table',
    name: 'Mesa de Carvalho',
    category: 'table',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: false,
    cover: 'half',
    mechanical_effect: '+2 CA (Meia Cobertura)',
    primaryColor: '#854d0e',
    secondaryColor: '#a16207',
    accentColor: '#451a03',
  },
  runic_pillar: {
    id: 'runic_pillar',
    name: 'Pilar Rúnico',
    category: 'column',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: true,
    cover: 'three_quarters',
    mechanical_effect: '+5 CA (Cobertura Três Quartos)',
    primaryColor: '#334155',
    secondaryColor: '#64748b',
    accentColor: '#38bdf8',
  },
  magma_chasm: {
    id: 'magma_chasm',
    name: 'Fenda de Magma',
    category: 'pit',
    defaultObstacleType: 'hazard',
    defaultRadiusFt: 5,
    blocks_movement: false,
    blocks_sight: false,
    cover: 'none',
    mechanical_effect: 'Dano de Fogo 2d6 ao cruzar',
    primaryColor: '#7f1d1d',
    secondaryColor: '#ea580c',
    accentColor: '#facc15',
  },
  stone_well: {
    id: 'stone_well',
    name: 'Poço de Pedra',
    category: 'well',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: false,
    cover: 'half',
    mechanical_effect: '+2 CA (Cobertura Parcial)',
    primaryColor: '#475569',
    secondaryColor: '#0284c7',
    accentColor: '#78350f',
  },
  // --- Lote 001: Acampamento & Sobrevivência 1 ---
  campfire: {
    id: 'campfire',
    name: 'Fogueira com Pedras e Brasas',
    category: 'pit',
    defaultObstacleType: 'hazard',
    defaultRadiusFt: 5,
    blocks_movement: false,
    blocks_sight: false,
    cover: 'none',
    mechanical_effect: 'Dano de Fogo 1d6 ao entrar na fogueira',
    primaryColor: '#b45309',
    secondaryColor: '#f59e0b',
    accentColor: '#ef4444',
    image_url: '/assets/props/001/01_campfire_with_glowing_embers_and_circle_of_stones.png',
  },
  bedroll: {
    id: 'bedroll',
    name: 'Saco de Dormir de Pele e Lã',
    category: 'table',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: false,
    blocks_sight: false,
    cover: 'none',
    mechanical_effect: 'Piso macio de descanso',
    primaryColor: '#78350f',
    secondaryColor: '#991b1b',
    accentColor: '#d97706',
    image_url: '/assets/props/001/02_bedroll_made_of_fur_and_thick_wool_laid_out.png',
  },
  canvas_tent: {
    id: 'canvas_tent',
    name: 'Tenda Pequena de Aventureiro',
    category: 'wall',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: true,
    cover: 'three_quarters',
    mechanical_effect: '+5 CA (Cobertura Três Quartos)',
    primaryColor: '#d6d3d1',
    secondaryColor: '#a8a29e',
    accentColor: '#15803d',
    image_url: '/assets/props/001/03_small_adventurers_canvas_tent_pegged_to_ground.png',
  },
  pavilion_tent: {
    id: 'pavilion_tent',
    name: 'Pavilhão Nobre com Brasão',
    category: 'wall',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: true,
    cover: 'full',
    mechanical_effect: 'Bloqueio total de visão e movimento',
    primaryColor: '#1d4ed8',
    secondaryColor: '#b91c1c',
    accentColor: '#eab308',
    image_url: '/assets/props/001/04_large_pavilion_tent_with_colored_heraldry_ropes.png',
  },
  spit_roast: {
    id: 'spit_roast',
    name: 'Espeto com Assado sobre Brasas',
    category: 'table',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: false,
    cover: 'half',
    mechanical_effect: '+2 CA (Meia Cobertura)',
    primaryColor: '#78350f',
    secondaryColor: '#b45309',
    accentColor: '#f97316',
    image_url: '/assets/props/001/05_spit_roast_with_boar_meat_cooking_over_fire.png',
  },
  camp_kettle: {
    id: 'camp_kettle',
    name: 'Caldeirão sobre Tripé de Ferro',
    category: 'table',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: true,
    blocks_sight: false,
    cover: 'half',
    mechanical_effect: '+2 CA (Meia Cobertura)',
    primaryColor: '#1e293b',
    secondaryColor: '#334155',
    accentColor: '#ea580c',
    image_url: '/assets/props/001/06_camp_kettle_pot_on_iron_tripod_hanging_over_fire.png',
  },
  backpack_gear: {
    id: 'backpack_gear',
    name: 'Mochila e Equipamentos de Trilha',
    category: 'table',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: false,
    blocks_sight: false,
    cover: 'none',
    mechanical_effect: 'Recipiente de provisões e itens de exploração',
    primaryColor: '#78350f',
    secondaryColor: '#a16207',
    accentColor: '#451a03',
    image_url: '/assets/props/001/07_backpack_and_bedroll_propped_with_walking_staff.png',
  },
  firewood_pile: {
    id: 'firewood_pile',
    name: 'Pilha de Lenha Cortada',
    category: 'boulder',
    defaultObstacleType: 'difficult_terrain',
    defaultRadiusFt: 5,
    blocks_movement: false,
    blocks_sight: false,
    cover: 'none',
    mechanical_effect: 'Terreno Difícil (custo de movimento dobrado)',
    primaryColor: '#713f12',
    secondaryColor: '#a16207',
    accentColor: '#ca8a04',
    image_url: '/assets/props/001/08_pouch_of_kindling_wood_and_chopped_firewood_pile.png',
  },
  water_bucket: {
    id: 'water_bucket',
    name: 'Balde de Água com Concha e Toalha',
    category: 'well',
    defaultObstacleType: 'cover',
    defaultRadiusFt: 5,
    blocks_movement: false,
    blocks_sight: false,
    cover: 'none',
    mechanical_effect: 'Fonte de água limpa para refrescar',
    primaryColor: '#0284c7',
    secondaryColor: '#78350f',
    accentColor: '#38bdf8',
    image_url: '/assets/props/001/09_bucket_of_water_with_wooden_ladle_and_towel.png',
  },
};

/**
 * Tactical Cover 5e Rules Specification
 */
export const TACTICAL_COVER_MAP: Record<CoverType, TacticalCoverInfo> = {
  none: {
    cover: 'none',
    acBonus: 0,
    dexBonus: 0,
    badgeText: '',
    badgeColor: 'transparent',
    borderColor: 'transparent',
    ringDash: [],
  },
  half: {
    cover: 'half',
    acBonus: 2,
    dexBonus: 2,
    badgeText: '+2 CA',
    badgeColor: '#f59e0b', // amber-500
    borderColor: '#d97706',
    ringDash: [6, 4],
  },
  three_quarters: {
    cover: 'three_quarters',
    acBonus: 5,
    dexBonus: 5,
    badgeText: '+5 CA',
    badgeColor: '#f97316', // orange-500
    borderColor: '#c2410c',
    ringDash: [10, 4],
  },
  full: {
    cover: 'full',
    acBonus: Infinity,
    dexBonus: Infinity,
    badgeText: 'TOTAL',
    badgeColor: '#ef4444', // red-500
    borderColor: '#b91c1c',
    ringDash: [],
  },
};

/**
 * Heuristic prop category detection from obstacle name or asset_id.
 */
export function detectPropCategory(name: string, assetId?: string): PropCategory {
  const text = `${assetId ?? ''} ${name}`.toLowerCase();
  if (text.includes('tree') || text.includes('árvore') || text.includes('carvalho') || text.includes('pinheiro')) {
    return 'tree';
  }
  if (text.includes('well') || text.includes('poço') || text.includes('fonte')) {
    return 'well';
  }
  if (text.includes('wall') || text.includes('muralha') || text.includes('muro') || text.includes('parede') || text.includes('cabana') || text.includes('casa') || text.includes('cerca')) {
    return 'wall';
  }
  if (text.includes('table') || text.includes('mesa') || text.includes('balcão') || text.includes('bancada')) {
    return 'table';
  }
  if (text.includes('pillar') || text.includes('pilar') || text.includes('coluna') || text.includes('estátua')) {
    return 'column';
  }
  if (text.includes('pit') || text.includes('chasm') || text.includes('fenda') || text.includes('magma') || text.includes('lava') || text.includes('buraco')) {
    return 'pit';
  }
  if (text.includes('bush') || text.includes('arbusto') || text.includes('espinho') || text.includes('vegetação') || text.includes('lodo')) {
    return 'bushes';
  }
  if (text.includes('rock') || text.includes('boulder') || text.includes('rocha') || text.includes('rochedo') || text.includes('pedra')) {
    return 'boulder';
  }
  return 'boulder'; // safe fallback
}

/**
 * Resolves full visual definition for any SceneObstacle.
 */
export function getObstacleVisualDefinition(obstacle: SceneObstacle): PropVisualDefinition {
  if (obstacle.asset_id && PROPS_CATALOG[obstacle.asset_id]) {
    return PROPS_CATALOG[obstacle.asset_id];
  }
  const category = detectPropCategory(obstacle.name, obstacle.asset_id);
  const match = Object.values(PROPS_CATALOG).find((p) => p.category === category);
  if (match) {
    return {
      ...match,
      name: obstacle.name,
      blocks_movement: obstacle.blocks_movement ?? match.blocks_movement,
      blocks_sight: obstacle.blocks_sight ?? match.blocks_sight,
      cover: obstacle.cover ?? match.cover,
      mechanical_effect: obstacle.mechanical_effect ?? match.mechanical_effect,
      image_url: obstacle.image_url ?? match.image_url,
    };
  }
  return {
    id: obstacle.id,
    name: obstacle.name,
    category,
    defaultObstacleType: obstacle.obstacle_type,
    defaultRadiusFt: obstacle.radius_ft,
    blocks_movement: obstacle.blocks_movement ?? false,
    blocks_sight: obstacle.blocks_sight ?? false,
    cover: obstacle.cover ?? 'none',
    mechanical_effect: obstacle.mechanical_effect ?? '',
    primaryColor: '#475569',
    secondaryColor: '#64748b',
    accentColor: '#334155',
    image_url: obstacle.image_url,
  };
}

/**
 * Calculates 45-degree diagonal hatched lines for difficult terrain within a cell box.
 */
export function generateDifficultTerrainHatchLines(
  originX: number,
  originY: number,
  width: number = TILE_SIZE_PX,
  height: number = TILE_SIZE_PX,
  spacing: number = 12
): Array<[number, number, number, number]> {
  const lines: Array<[number, number, number, number]> = [];
  const maxK = width + height;
  for (let k = spacing; k < maxK; k += spacing) {
    const xMin = Math.max(0, k - height);
    const xMax = Math.min(width, k);
    if (xMin < xMax) {
      lines.push([
        originX + xMin,
        originY + (k - xMin),
        originX + xMax,
        originY + (k - xMax),
      ]);
    }
  }
  return lines;
}

/**
 * Checks whether the given grid cell coordinates (gx, gy) lie within the footprint of an obstacle.
 * Supports multi-tile obstacles where radius_ft >= 10 spans 2+ grid cells:
 * span = Math.max(1, Math.round((obs.radius_ft || 5) / 5))
 *
 * @param gx Grid column index (0..11)
 * @param gy Grid row index (0..7)
 * @param obs The scene obstacle to test against
 * @returns true if (gx, gy) is within the [originGx, originGx + span) x [originGy, originGy + span) box
 */
export function isCellInsideObstacle(gx: number, gy: number, obs: SceneObstacle): boolean {
  const originGx = Math.floor(obs.x / 5);
  const originGy = Math.floor(obs.y / 5);
  const span = Math.max(1, Math.round((obs.radius_ft || 5) / 5));
  return gx >= originGx && gx < originGx + span && gy >= originGy && gy < originGy + span;
}

