import type { Locale } from '../i18n/translations';

export type DndClassId =
  | 'barbarian'
  | 'fighter'
  | 'paladin'
  | 'rogue'
  | 'ranger'
  | 'monk'
  | 'cleric'
  | 'druid'
  | 'bard'
  | 'wizard'
  | 'sorcerer'
  | 'warlock'
  | 'adventurer';

export type CockpitActionCost = 'action' | 'bonus' | 'skill';
export type CockpitActionCategory = 'attack' | 'buff' | 'heal' | 'movement' | 'skill';
export type CockpitTargetMode = 'hostile' | 'self' | 'none';

export interface ClassActionDefinition {
  id: string;
  cost: CockpitActionCost;
  via: 'via1' | 'via2' | 'via3';
  category: CockpitActionCategory;
  targetMode: CockpitTargetMode;
  minLevel?: number;
  label: Record<Locale, string>;
  diceHint: Record<Locale, string>;
  noviceHelp: Record<Locale, string>;
  payloadTemplate: Record<Locale, string>;
}

export interface ClassCockpitProfile {
  classId: DndClassId;
  turnTip: Record<Locale, string>;
  actions: ClassActionDefinition[];
}

const UNIVERSAL_BEGINNER_ACTIONS: ClassActionDefinition[] = [
  {
    id: 'tactical_dash',
    cost: 'action',
    via: 'via1',
    category: 'movement',
    targetMode: 'self',
    label: { pt: 'Disparada', en: 'Dash', es: 'Correr' },
    diceHint: { pt: '+30ft mov.', en: '+30ft move', es: '+30ft mov.' },
    noviceHelp: {
      pt: 'Dobra seu deslocamento neste turno para alcançar inimigos distantes ou fugir do perigo.',
      en: 'Doubles your movement this turn to close distance or reposition safely.',
      es: 'Duplica tu movimiento este turno para alcanzar enemigos lejanos o reposicionarte.',
    },
    payloadTemplate: {
      pt: 'Executo Disparada tática para ganhar +30ft de movimento e avançar pelo campo.',
      en: 'I take the Dash action to gain +30ft movement and reposition across the battlefield.',
      es: 'Ejecuto Correr táctico para ganar +30ft de movimiento y avanzar por el campo.',
    },
  },
  {
    id: 'tactical_dodge',
    cost: 'action',
    via: 'via1',
    category: 'buff',
    targetMode: 'self',
    label: { pt: 'Esquivar', en: 'Dodge', es: 'Esquivar' },
    diceHint: { pt: 'Desvantagem inimiga', en: 'Imposes Disadv.', es: 'Desventaja rival' },
    noviceHelp: {
      pt: 'Postura defensiva total: inimigos têm mais dificuldade para acertar você até seu próximo turno.',
      en: 'Defensive stance: attacks against you have disadvantage until your next turn.',
      es: 'Postura defensiva total: los enemigos tienen desventaja para golpearte hasta tu próximo turno.',
    },
    payloadTemplate: {
      pt: 'Adoto postura defensiva e uso Esquivar para desviar dos golpes inimigos.',
      en: 'I focus on defense and take the Dodge action against incoming attacks.',
      es: 'Adopto postura defensiva y uso Esquivar para evitar los ataques enemigos.',
    },
  },
  {
    id: 'tactical_potion',
    cost: 'action',
    via: 'via1',
    category: 'heal',
    targetMode: 'self',
    label: { pt: 'Poção de Cura', en: 'Healing Potion', es: 'Poción de Curación' },
    diceHint: { pt: '2d4 + 2 PV', en: '2d4 + 2 HP', es: '2d4 + 2 PV' },
    noviceHelp: {
      pt: 'Bebe uma Poção de Cura comum para recuperar 2d4 + 2 PV.',
      en: 'Drink a standard Potion of Healing to recover 2d4 + 2 HP.',
      es: 'Bebe una Poción de Curación común para recuperar 2d4 + 2 PV.',
    },
    payloadTemplate: {
      pt: 'Bebo uma Poção de Cura para recuperar meus pontos de vida.',
      en: 'I drink a Potion of Healing to restore my hit points.',
      es: 'Bebo una Poción de Curación para recuperar mis puntos de vida.',
    },
  },
  {
    id: 'tactical_grapple',
    cost: 'action',
    via: 'via1',
    category: 'attack',
    targetMode: 'hostile',
    label: { pt: 'Agarrar', en: 'Grapple', es: 'Agarrar' },
    diceHint: { pt: 'Atletismo (0ft)', en: 'Athletics (0ft)', es: 'Atletismo (0ft)' },
    noviceHelp: {
      pt: 'Conteste de Atletismo para prender o alvo (Grappled) e zerar seu deslocamento.',
      en: 'Athletics contest to grapple the target and reduce its speed to 0.',
      es: 'Contienda de Atletismo para apresar al objetivo y reducir su velocidad a 0.',
    },
    payloadTemplate: {
      pt: 'Tento agarrar {target} usando Atletismo para imobilizá-lo.',
      en: 'I attempt to grapple {target} using Athletics.',
      es: 'Intento agarrar a {target} usando Atletismo.',
    },
  },
  {
    id: 'tactical_shove',
    cost: 'action',
    via: 'via1',
    category: 'attack',
    targetMode: 'hostile',
    label: { pt: 'Empurrar', en: 'Shove', es: 'Empujar' },
    diceHint: { pt: 'Atletismo (Prone)', en: 'Athletics (Prone)', es: 'Atletismo (Derribar)' },
    noviceHelp: {
      pt: 'Conteste de Atletismo para derrubar o inimigo (Prone) ou empurrá-lo 5ft.',
      en: 'Athletics contest to knock the enemy Prone or push them 5ft.',
      es: 'Contienda de Atletismo para derribar al enemigo o empujarlo 5ft.',
    },
    payloadTemplate: {
      pt: 'Empurro {target} com força para derrubá-lo no chão (Prone).',
      en: 'I shove {target} to knock them prone.',
      es: 'Empujo a {target} para derribarlo al suelo.',
    },
  },
  {
    id: 'tactical_stabilize',
    cost: 'action',
    via: 'via1',
    category: 'heal',
    targetMode: 'self',
    label: { pt: 'Estabilizar', en: 'Stabilize', es: 'Estabilizar' },
    diceHint: { pt: 'Medicina CD 10', en: 'Medicine DC 10', es: 'Medicina CD 10' },
    noviceHelp: {
      pt: 'Estabiliza um aliado inconsciente em 0 PV (Medicina CD 10).',
      en: 'Stabilize an unconscious ally at 0 HP (Medicine DC 10).',
      es: 'Estabiliza a un aliado inconsciente a 0 PV (Medicina CD 10).',
    },
    payloadTemplate: {
      pt: 'Tento estabilizar o aliado caído em 0 PV com Medicina.',
      en: 'I attempt to stabilize the downed ally at 0 HP.',
      es: 'Intento estabilizar al aliado caído a 0 PV.',
    },
  },
  {
    id: 'tactical_disengage',
    cost: 'action',
    via: 'via1',
    category: 'movement',
    targetMode: 'self',
    label: { pt: 'Desengajar', en: 'Disengage', es: 'Destrabarse' },
    diceHint: { pt: 'Sem Atq. Oportunidade', en: 'No Opportunity Atk', es: 'Sin Atq. Oportunidad' },
    noviceHelp: {
      pt: 'Permite recuar de inimigos corpo a corpo neste turno sem provocar Ataques de Oportunidade.',
      en: 'Allows moving away from melee enemies this turn without provoking Opportunity Attacks.',
      es: 'Permite retirarte de enemigos cuerpo a cuerpo sin provocar Ataques de Oportunidad.',
    },
    payloadTemplate: {
      pt: 'Uso Desengajar para me afastar com segurança sem provocar ataques de oportunidade.',
      en: 'I take the Disengage action to retreat safely without provoking opportunity attacks.',
      es: 'Uso Destrabarse para alejarme con seguridad sin provocar ataques de oportunidad.',
    },
  },
];

const PERCEPTION_SKILL: ClassActionDefinition = {
  id: 'skill_perception',
  cost: 'action',
  via: 'via2',
  category: 'skill',
  targetMode: 'none',
  label: { pt: 'Observar Cena', en: 'Observe Scene', es: 'Observar Escena' },
  diceHint: { pt: 'Percepção (SAB)', en: 'Perception (WIS)', es: 'Percepción (SAB)' },
  noviceHelp: {
    pt: 'Procura armadilhas ocultas, rotas de fuga, pistas ou pontos fracos dos inimigos.',
    en: 'Look for hidden traps, escape routes, clues, or enemy weak spots.',
    es: 'Busca trampas ocultas, rutas de escape, pistas o puntos débiles enemigos.',
  },
  payloadTemplate: {
    pt: 'Uso Percepção para examinar o ambiente em busca de perigos ocultos, pistas ou rotas táticas.',
    en: 'I use Perception to scan the area for hidden threats, clues, or tactical routes.',
    es: 'Uso Percepción para examinar el entorno en busca de peligros ocultos, pistas o rutas tácticas.',
  },
};

export const CLASS_COCKPIT_PROFILES: Record<DndClassId, ClassCockpitProfile> = {
  barbarian: {
    classId: 'barbarian',
    turnTip: {
      pt: 'Turno ideal (Nv 1): 1) Ative Fúria [Bônus] para bater mais forte e resistir a dano → 2) Golpeie com Machado Grande [Ação].',
      en: 'Ideal Turn (Lv 1): 1) Activate Rage [Bonus] for extra damage & resistance → 2) Strike with Greataxe [Action].',
      es: 'Turno ideal (Nv 1): 1) Activa Furia [Bono] para más daño y resistencia → 2) Golpea con Gran Hacha [Acción].',
    },
    actions: [
      {
        id: 'barbarian_rage_bonus',
        cost: 'bonus',
        via: 'via1',
        category: 'buff',
        targetMode: 'self',
        label: { pt: 'Ativar Fúria', en: 'Enter Rage', es: 'Activar Furia' },
        diceHint: { pt: '+2 Dano · Resistência', en: '+2 Dmg · Resistance', es: '+2 Daño · Resistencia' },
        noviceHelp: {
          pt: 'Usa sua Ação Bônus: ganha +2 de dano corpo a corpo e sofre metade do dano físico de armas!',
          en: 'Bonus Action: gain +2 melee damage and halve physical weapon damage taken!',
          es: 'Acción adicional: ganas +2 de daño cuerpo a cuerpo y reduces a la mitad el daño físico.',
        },
        payloadTemplate: {
          pt: 'Entro em Fúria Bárbara como ação bônus (+2 de dano e resistência física)!',
          en: 'I enter Barbarian Rage as a bonus action (+2 melee damage and physical resistance)!',
          es: '¡Entro en Furia Bárbara como acción adicional (+2 de daño y resistencia física)!',
        },
      },
      {
        id: 'barbarian_greataxe_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Machado Grande', en: 'Greataxe Strike', es: 'Gran Hacha' },
        diceHint: { pt: '1d12 + FOR', en: '1d12 + STR', es: '1d12 + FUE' },
        noviceHelp: {
          pt: 'Seu golpe mais poderoso de perto. Selecione o inimigo e clique para rolar ataque e dano.',
          en: 'Your heaviest melee weapon strike. Pick a target and roll to hit and deal damage.',
          es: 'Tu golpe cuerpo a cuerpo más fuerte. Elige un enemigo y tira ataque y daño.',
        },
        payloadTemplate: {
          pt: 'Ataco {target} com um golpe pesado de Machado Grande!',
          en: 'I strike {target} with a heavy Greataxe swing!',
          es: '¡Ataco a {target} con un potente tajo de Gran Hacha!',
        },
      },
      {
        id: 'barbarian_javelin_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Arremessar Azagaia', en: 'Throw Javelin', es: 'Lanzar Jabalina' },
        diceHint: { pt: '1d6 + FOR · Distância', en: '1d6 + STR · Ranged', es: '1d6 + FUE · Distancia' },
        noviceHelp: {
          pt: 'Ideal quando o inimigo está longe ou em local elevado (como mezaninos e sacadas).',
          en: 'Great when enemies are far away or on high ground.',
          es: 'Ideal cuando los enemigos están lejos o en terreno elevado.',
        },
        payloadTemplate: {
          pt: 'Arremesso uma Azagaia à distância contra {target}!',
          en: 'I throw a Javelin at {target}!',
          es: '¡Lanzo una Jabalina contra {target}!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
      PERCEPTION_SKILL,
    ],
  },

  fighter: {
    classId: 'fighter',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Ataque com Espada Longa ou Arco [Ação]. Se perder vida, use Retomar o Fôlego [Bônus] para se curar!',
      en: 'Ideal Turn (Lv 1): Strike with Longsword or Longbow [Action]. Low HP? Use Second Wind [Bonus] to heal!',
      es: 'Turno ideal (Nv 1): Ataca con Espada Larga o Arco [Acción]. ¿Poca vida? Usa Tomar Aliento [Bono] para curarte.',
    },
    actions: [
      {
        id: 'fighter_longsword_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Espada Longa', en: 'Longsword', es: 'Espada Larga' },
        diceHint: { pt: '1d8/1d10 + FOR', en: '1d8/1d10 + STR', es: '1d8/1d10 + FUE' },
        noviceHelp: {
          pt: 'Ataque corpo a corpo versátil e preciso contra inimigos próximos.',
          en: 'Reliable melee weapon strike against nearby enemies.',
          es: 'Ataque cuerpo a cuerpo preciso y versátil contra enemigos cercanos.',
        },
        payloadTemplate: {
          pt: 'Avanço e desfiro um golpe de Espada Longa contra {target}!',
          en: 'I step in and strike {target} with my Longsword!',
          es: '¡Avanzo y golpeo con mi Espada Larga a {target}!',
        },
      },
      {
        id: 'fighter_longbow_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Arco Longo', en: 'Longbow Shot', es: 'Arco Largo' },
        diceHint: { pt: '1d8 + DES · Distância', en: '1d8 + DEX · Ranged', es: '1d8 + DES · Distancia' },
        noviceHelp: {
          pt: 'Disparo de longa distância para atingir arqueiros ou alvos fora do alcance corpo a corpo.',
          en: 'Long-range shot to hit distant threats safely.',
          es: 'Disparo a larga distancia para alcanzar amenazas lejanas.',
        },
        payloadTemplate: {
          pt: 'Disparo uma flecha de Arco Longo contra {target}!',
          en: 'I loose a Longbow arrow at {target}!',
          es: '¡Disparo una flecha de Arco Largo contra {target}!',
        },
      },
      {
        id: 'fighter_second_wind_heal',
        cost: 'bonus',
        via: 'via1',
        category: 'heal',
        targetMode: 'self',
        label: { pt: 'Retomar o Fôlego', en: 'Second Wind', es: 'Tomar Aliento' },
        diceHint: { pt: 'Cura 1d10 + Nv', en: 'Heal 1d10 + Lv', es: 'Cura 1d10 + Nv' },
        noviceHelp: {
          pt: 'Usa sua Ação Bônus para recuperar pontos de vida no meio da luta e ainda poder atacar!',
          en: 'Bonus action self-heal so you can recover HP and still attack this turn!',
          es: 'Acción adicional para curarte en combate y seguir atacando.',
        },
        payloadTemplate: {
          pt: 'Uso Retomar o Fôlego (ação bônus) para recuperar meu fôlego e curar ferimentos!',
          en: 'I use Second Wind (bonus action) to recover stamina and heal my wounds!',
          es: '¡Uso Tomar Aliento (acción adicional) para recuperar fuerzas y curar heridas!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
    ],
  },

  paladin: {
    classId: 'paladin',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Proteja aliados na linha de frente com Martelo [Ação] ou cure feridos com Cura Pelas Mãos.',
      en: 'Ideal Turn (Lv 1): Hold the front line with Warhammer [Action] or heal with Lay on Hands.',
      es: 'Turno ideal (Nv 1): Protege la vanguardia con Martillo [Acción] o sana con Imposición de Manos.',
    },
    actions: [
      {
        id: 'paladin_warhammer_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Martelo de Guerra', en: 'Warhammer', es: 'Martillo de Guerra' },
        diceHint: { pt: '1d8 + FOR', en: '1d8 + STR', es: '1d8 + FUE' },
        noviceHelp: {
          pt: 'Ataque sagrado corpo a corpo contra inimigos próximos.',
          en: 'Heavy melee strike to break enemy defenses.',
          es: 'Golpe cuerpo a cuerpo pesado contra enemigos cercanos.',
        },
        payloadTemplate: {
          pt: 'Golpeio {target} com meu Martelo de Guerra em nome da justiça!',
          en: 'I strike {target} with my Warhammer!',
          es: '¡Golpeo a {target} con mi Martillo de Guerra!',
        },
      },
      {
        id: 'paladin_javelin_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Arremessar Azagaia', en: 'Throw Javelin', es: 'Lanzar Jabalina' },
        diceHint: { pt: '1d6 + FOR', en: '1d6 + STR', es: '1d6 + FUE' },
        noviceHelp: {
          pt: 'Atinge inimigos à distância quando você ainda não chegou perto.',
          en: 'Hit ranged foes before closing into melee.',
          es: 'Golpea enemigos a distancia antes de acercarte.',
        },
        payloadTemplate: {
          pt: 'Arremesso uma Azagaia contra {target}!',
          en: 'I hurl a Javelin at {target}!',
          es: '¡Lanzo una Jabalina contra {target}!',
        },
      },
      {
        id: 'paladin_lay_on_hands_heal',
        cost: 'action',
        via: 'via1',
        category: 'heal',
        targetMode: 'self',
        label: { pt: 'Cura Pelas Mãos', en: 'Lay on Hands', es: 'Imposición de Manos' },
        diceHint: { pt: 'Cura Sagrada', en: 'Sacred Heal', es: 'Curación Sagrada' },
        noviceHelp: {
          pt: 'Canaliza energia divina pelo toque para restaurar pontos de vida.',
          en: 'Channel divine touch to restore hit points immediately.',
          es: 'Canaliza energía divina al tacto para restaurar puntos de vida.',
        },
        payloadTemplate: {
          pt: 'Uso Imposição das Mãos para curar meus ferimentos com luz sagrada!',
          en: 'I use Lay on Hands to heal my wounds with radiant light!',
          es: '¡Uso Imposición de Manos para sanar mis heridas con luz sagrada!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
    ],
  },

  rogue: {
    classId: 'rogue',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Ataque o inimigo distraído por um aliado para ativar +1d6 de Ataque Furtivo! Use Furtividade para emboscar.',
      en: 'Ideal Turn (Lv 1): Strike a foe engaged by an ally to deal +1d6 Sneak Attack! Use Stealth to ambush.',
      es: 'Turno ideal (Nv 1): Ataca a un enemigo distraído por un aliado para +1d6 de Ataque Furtivo.',
    },
    actions: [
      {
        id: 'rogue_sneak_attack_dagger',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Ataque Furtivo (Adaga)', en: 'Sneak Strike', es: 'Ataque Furtivo' },
        diceHint: { pt: '1d4 + DES + 1d6', en: '1d4 + DEX + 1d6', es: '1d4 + DES + 1d6' },
        noviceHelp: {
          pt: 'Golpe rápido mirando pontos vitais; causa dano extra quando um aliado está perto do alvo.',
          en: 'Precise strike dealing bonus sneak damage against distracted foes.',
          es: 'Golpe rápido a puntos vitales con daño furtivo adicional.',
        },
        payloadTemplate: {
          pt: 'Desfiro um golpe ágil de adaga visando um Ataque Furtivo contra {target}!',
          en: 'I lunge with a swift Sneak Attack dagger strike against {target}!',
          es: '¡Lanzo un golpe ágil de daga buscando Ataque Furtivo contra {target}!',
        },
      },
      {
        id: 'rogue_shortbow_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Arco Curto', en: 'Shortbow Shot', es: 'Arco Corto' },
        diceHint: { pt: '1d6 + DES · Distância', en: '1d6 + DEX · Ranged', es: '1d6 + DES · Distancia' },
        noviceHelp: {
          pt: 'Ataque furtivo à distância mantendo-se fora do alcance corpo a corpo.',
          en: 'Ranged bow shot keeping yourself safely out of melee reach.',
          es: 'Disparo con arco a distancia manteniéndote a salvo.',
        },
        payloadTemplate: {
          pt: 'Disparo uma flecha precisa de Arco Curto contra {target}!',
          en: 'I fire a precise Shortbow arrow at {target}!',
          es: '¡Disparo una flecha precisa de Arco Corto contra {target}!',
        },
      },
      {
        id: 'rogue_stealth_skill',
        cost: 'action',
        via: 'via2',
        category: 'skill',
        targetMode: 'none',
        label: { pt: 'Furtividade', en: 'Stealth', es: 'Sigilo' },
        diceHint: { pt: 'Furtividade (DES)', en: 'Stealth (DEX)', es: 'Sigilo (DES)' },
        noviceHelp: {
          pt: 'Esconda-se nas sombras ou atrás de pilares para surpreender os inimigos.',
          en: 'Hide in shadows or behind cover to set up a surprise strike.',
          es: 'Escóndete en las sombras o tras pilares para emboscar.',
        },
        payloadTemplate: {
          pt: 'Uso Furtividade para me ocultar nas sombras e flanquear sem ser notado.',
          en: 'I roll Stealth to slip into the shadows unseen and flank.',
          es: 'Uso Sigilo para ocultarme entre las sombras y flanquear sin ser visto.',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
    ],
  },

  ranger: {
    classId: 'ranger',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Mantenha distância com Arco Longo [Ação] ou rastreie perigos com Percepção.',
      en: 'Ideal Turn (Lv 1): Snipe from cover with Longbow [Action] or scout threats with Perception.',
      es: 'Turno ideal (Nv 1): Dispara desde cobertura con Arco Largo [Acción] o explora con Percepción.',
    },
    actions: [
      {
        id: 'ranger_longbow_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Arco Longo', en: 'Longbow', es: 'Arco Largo' },
        diceHint: { pt: '1d8 + DES · Distância', en: '1d8 + DEX · Ranged', es: '1d8 + DES · Distancia' },
        noviceHelp: {
          pt: 'Sua arma principal para abater alvos à distância antes que cheguem perto.',
          en: 'Your signature ranged attack to pick off targets from afar.',
          es: 'Tu arma principal para abatir objetivos a distancia.',
        },
        payloadTemplate: {
          pt: 'Miro com calma e disparo meu Arco Longo contra {target}!',
          en: 'I take aim and shoot my Longbow at {target}!',
          es: '¡Apunto con calma y disparo mi Arco Largo contra {target}!',
        },
      },
      {
        id: 'ranger_shortsword_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Espada Curta', en: 'Shortsword', es: 'Espada Corta' },
        diceHint: { pt: '1d6 + DES', en: '1d6 + DEX', es: '1d6 + DES' },
        noviceHelp: {
          pt: 'Corte rápido caso algum inimigo se aproxime demais.',
          en: 'Quick blade strike if a foe closes into melee range.',
          es: 'Tajo rápido si algún enemigo se acerca demasiado.',
        },
        payloadTemplate: {
          pt: 'Golpeio {target} rapidamente com minha Espada Curta!',
          en: 'I slash {target} with my Shortsword!',
          es: '¡Golpeo a {target} rápidamente con mi Espada Corta!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
      PERCEPTION_SKILL,
    ],
  },

  monk: {
    classId: 'monk',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Ataque com Golpe Desarmado / Bastão [Ação] e aproveite seu golpe extra marcial [Bônus]!',
      en: 'Ideal Turn (Lv 1): Attack with Quarterstaff or Strike [Action], then follow up with Bonus Martial Strike!',
      es: 'Turno ideal (Nv 1): Ataca con Bastón o Golpe [Acción] y remata con tu Golpe Marcial [Bono].',
    },
    actions: [
      {
        id: 'monk_unarmed_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Golpe Marcial', en: 'Martial Strike', es: 'Golpe Marcial' },
        diceHint: { pt: '1d6 + DES', en: '1d6 + DEX', es: '1d6 + DES' },
        noviceHelp: {
          pt: 'Ataque veloz com bastão ou punhos usando Destreza no lugar de Força.',
          en: 'Fast martial arts strike scaling with Dexterity.',
          es: 'Ataque veloz de artes marciales usando Destreza.',
        },
        payloadTemplate: {
          pt: 'Desfiro uma sequência precisa de Golpe Marcial contra {target}!',
          en: 'I unleash a swift Martial Strike against {target}!',
          es: '¡Lanzo un veloz Golpe Marcial contra {target}!',
        },
      },
      {
        id: 'monk_bonus_strike_attack',
        cost: 'bonus',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Chute Extra (Bônus)', en: 'Bonus Kick', es: 'Patada Extra (Bono)' },
        diceHint: { pt: '1d4 + DES · Bônus', en: '1d4 + DEX · Bonus', es: '1d4 + DES · Bono' },
        noviceHelp: {
          pt: 'Monge pode dar um golpe desarmado extra usando a Ação Bônus no mesmo turno!',
          en: 'Monks can deliver a bonus unarmed strike in the same turn!',
          es: '¡El monje puede lanzar un golpe extra usando su acción adicional!',
        },
        payloadTemplate: {
          pt: 'Aproveito o embalo (ação bônus) e desfiro um ataque desarmado contra {target}!',
          en: 'Following through (bonus action), I land an unarmed strike on {target}!',
          es: '¡Aprovecho el impulso (acción adicional) y pateo a {target}!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
    ],
  },

  cleric: {
    classId: 'cleric',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Ataque sem gastar espaços usando Chama Sagrada [Ação] ou cure feridos com Palavra Curativa [Bônus]!',
      en: 'Ideal Turn (Lv 1): Cast Sacred Flame [Action] at will, or heal with Healing Word [Bonus]!',
      es: 'Turno ideal (Nv 1): Lanza Llama Sagrada [Acción] a voluntad o sana con Palabra de Curación [Bono].',
    },
    actions: [
      {
        id: 'cleric_sacred_flame_cantrip',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Chama Sagrada', en: 'Sacred Flame', es: 'Llama Sagrada' },
        diceHint: { pt: '1d8 Radiante · Truque', en: '1d8 Radiant · Cantrip', es: '1d8 Radiante · Truco' },
        noviceHelp: {
          pt: 'Magia divina à distância que nunca acaba (Truque). Ótima contra alvos escondidos!',
          en: 'Unlimited ranged divine cantrip that bypasses cover.',
          es: 'Conjuro divino a distancia ilimitado que ignora cobertura.',
        },
        payloadTemplate: {
          pt: 'Conjuro a magia Chama Sagrada radiante diretamente sobre {target}!',
          en: 'I cast the Sacred Flame spell upon {target}!',
          es: '¡Conjuro Llama Sagrada radiante directamente sobre {target}!',
        },
      },
      {
        id: 'cleric_mace_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Golpe de Maça', en: 'Mace Strike', es: 'Golpe de Maza' },
        diceHint: { pt: '1d6 + FOR', en: '1d6 + STR', es: '1d6 + FUE' },
        noviceHelp: {
          pt: 'Ataque físico confiável caso um inimigo chegue no combate corpo a corpo.',
          en: 'Reliable melee weapon attack if enemies engage you up close.',
          es: 'Ataque físico fiable si los enemigos se acercan.',
        },
        payloadTemplate: {
          pt: 'Ataco {target} com minha Maça abençoada!',
          en: 'I strike {target} with my Mace!',
          es: '¡Golpeo a {target} con mi Maza!',
        },
      },
      {
        id: 'cleric_healing_word_bonus_heal',
        cost: 'bonus',
        via: 'via1',
        category: 'heal',
        targetMode: 'self',
        label: { pt: 'Palavra Curativa', en: 'Healing Word', es: 'Palabra de Curación' },
        diceHint: { pt: 'Cura 1d4+SAB · Bônus', en: 'Heal 1d4+WIS · Bonus', es: 'Cura 1d4+SAB · Bono' },
        noviceHelp: {
          pt: 'Cura usando apenas a Ação Bônus — permitindo que você cure E ataque no mesmo turno!',
          en: 'Fast Bonus Action heal so you can mend wounds AND still cast/attack!',
          es: 'Curación rápida como acción adicional: ¡cura y ataca en el mismo turno!',
        },
        payloadTemplate: {
          pt: 'Pronuncio Palavra Curativa (ação bônus) para restaurar meus pontos de vida!',
          en: 'I speak a Healing Word (bonus action) to restore hit points!',
          es: '¡Pronuncio Palabra de Curación (acción adicional) para restaurar vida!',
        },
      },
      {
        id: 'cleric_cure_wounds_heal',
        cost: 'action',
        via: 'via1',
        category: 'heal',
        targetMode: 'self',
        label: { pt: 'Curar Ferimentos', en: 'Cure Wounds', es: 'Curar Heridas' },
        diceHint: { pt: 'Cura 1d8 + SAB', en: 'Heal 1d8 + WIS', es: 'Cura 1d8 + SAB' },
        noviceHelp: {
          pt: 'Cura mais forte quando você ou um aliado está gravemente ferido.',
          en: 'Stronger healing spell when someone is badly hurt.',
          es: 'Curación potente cuando estás gravemente herido.',
        },
        payloadTemplate: {
          pt: 'Conjuro Curar Ferimentos para restaurar vigor e fechar feridas!',
          en: 'I cast Cure Wounds to restore health and close wounds!',
          es: '¡Conjuro Curar Heridas para restaurar vigor y cerrar heridas!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
    ],
  },

  druid: {
    classId: 'druid',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Ataque à distância com Produzir Chama [Ação] ou cure feridos com Curar Ferimentos.',
      en: 'Ideal Turn (Lv 1): Attack from afar with Produce Flame [Action] or heal with Cure Wounds.',
      es: 'Turno ideal (Nv 1): Ataca a distancia con Producir Llama [Acción] o sana con Curar Heridas.',
    },
    actions: [
      {
        id: 'druid_produce_flame_cantrip',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Produzir Chama', en: 'Produce Flame', es: 'Producir Llama' },
        diceHint: { pt: '1d8 Fogo · Truque', en: '1d8 Fire · Cantrip', es: '1d8 Fuego · Truco' },
        noviceHelp: {
          pt: 'Arremessa fogo natural sem gastar espaços de magia (Truque ilimitado).',
          en: 'Hurl natural fire with unlimited cantrip casts.',
          es: 'Lanza fuego natural ilimitado como truco.',
        },
        payloadTemplate: {
          pt: 'Conjuro Produzir Chama e arremesso uma esfera de fogo contra {target}!',
          en: 'I cast Produce Flame and hurl fire at {target}!',
          es: '¡Conjuro Producir Llama y lanzo fuego contra {target}!',
        },
      },
      {
        id: 'druid_shillelagh_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Cajado Místico', en: 'Mystic Staff', es: 'Bastón Místico' },
        diceHint: { pt: '1d8 + SAB', en: '1d8 + WIS', es: '1d8 + SAB' },
        noviceHelp: {
          pt: 'Golpe de bordão encantado que usa sua Sabedoria para atacar de perto.',
          en: 'Nature-imbued quarterstaff strike scaling with Wisdom.',
          es: 'Golpe de bastón encantado que usa tu Sabiduría.',
        },
        payloadTemplate: {
          pt: 'Ataco {target} com meu cajado imbuído de magia natural!',
          en: 'I strike {target} with my nature-imbued quarterstaff!',
          es: '¡Golpeo a {target} con mi bastón imbuido de magia natural!',
        },
      },
      {
        id: 'druid_cure_wounds_heal',
        cost: 'action',
        via: 'via1',
        category: 'heal',
        targetMode: 'self',
        label: { pt: 'Curar Ferimentos', en: 'Cure Wounds', es: 'Curar Heridas' },
        diceHint: { pt: 'Cura 1d8 + SAB', en: 'Heal 1d8 + WIS', es: 'Cura 1d8 + SAB' },
        noviceHelp: {
          pt: 'Restaura vida usando energia da natureza.',
          en: 'Restore hit points with restorative nature magic.',
          es: 'Restaura vida con magia restauradora de la naturaleza.',
        },
        payloadTemplate: {
          pt: 'Conjuro Curar Ferimentos para restaurar os pontos de vida!',
          en: 'I cast Cure Wounds to restore hit points!',
          es: '¡Conjuro Curar Heridas para restaurar vida!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
    ],
  },

  bard: {
    classId: 'bard',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Apoie aliados, cure com Palavra Curativa [Bônus] e ataque com Zombaria Perversa ou Rapieira!',
      en: 'Ideal Turn (Lv 1): Support allies, heal with Healing Word [Bonus], and strike with Rapier or Vicious Mockery!',
      es: 'Turno ideal (Nv 1): Apoya aliados, sana con Palabra de Curación [Bono] y ataca con Estoque o Burla Dañina.',
    },
    actions: [
      {
        id: 'bard_rapier_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Estocada de Rapieira', en: 'Rapier Thrust', es: 'Estocada' },
        diceHint: { pt: '1d8 + DES', en: '1d8 + DEX', es: '1d8 + DES' },
        noviceHelp: {
          pt: 'Ataque elegante e preciso em combate corpo a corpo.',
          en: 'Agile melee strike with your Rapier.',
          es: 'Ataque ágil cuerpo a cuerpo con tu Estoque.',
        },
        payloadTemplate: {
          pt: 'Avanço com uma estocada ágil de Rapieira contra {target}!',
          en: 'I lunge with a quick Rapier thrust against {target}!',
          es: '¡Lanzo una rápida estocada contra {target}!',
        },
      },
      {
        id: 'bard_vicious_mockery_cantrip',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Zombaria Perversa', en: 'Vicious Mockery', es: 'Burla Dañina' },
        diceHint: { pt: '1d4 Psíquico · Truque', en: '1d4 Psychic · Cantrip', es: '1d4 Psíquico · Truco' },
        noviceHelp: {
          pt: 'Magia ilimitada que fere o inimigo com palavras mágicas e atrapalha o próximo ataque dele!',
          en: 'Unlimited cantrip dealing psychic damage and disrupting the foe’s next attack!',
          es: 'Truco ilimitado que causa daño psíquico y estorba el próximo ataque enemigo.',
        },
        payloadTemplate: {
          pt: 'Conjuro a magia Zombaria Perversa contra {target} para ferir e desconcentrar!',
          en: 'I cast Vicious Mockery spell on {target} to rattle them!',
          es: '¡Conjuro Burla Dañina sobre {target} para herir y desconcentrar!',
        },
      },
      {
        id: 'bard_healing_word_bonus_heal',
        cost: 'bonus',
        via: 'via1',
        category: 'heal',
        targetMode: 'self',
        label: { pt: 'Palavra Curativa', en: 'Healing Word', es: 'Palabra de Curación' },
        diceHint: { pt: 'Cura 1d4+CAR · Bônus', en: 'Heal 1d4+CHA · Bonus', es: 'Cura 1d4+CAR · Bono' },
        noviceHelp: {
          pt: 'Cura rápida com Ação Bônus sem perder seu ataque principal.',
          en: 'Quick Bonus Action heal so you can still act.',
          es: 'Curación rápida con acción adicional.',
        },
        payloadTemplate: {
          pt: 'Canto uma Palavra Curativa (ação bônus) para restaurar energia!',
          en: 'I sing a Healing Word (bonus action) to restore hit points!',
          es: '¡Canto Palabra de Curación (acción adicional) para restaurar vida!',
        },
      },
      {
        id: 'bard_persuasion_skill',
        cost: 'action',
        via: 'via2',
        category: 'skill',
        targetMode: 'none',
        label: { pt: 'Persuasão / Lábia', en: 'Persuasion', es: 'Persuasión' },
        diceHint: { pt: 'Persuasão (CAR)', en: 'Persuasion (CHA)', es: 'Persuasión (CAR)' },
        noviceHelp: {
          pt: 'Tenta convencer NPCs, negociar trégua ou ganhar aliados sem gastar flechas.',
          en: 'Persuade NPCs, negotiate, or win allies verbally.',
          es: 'Convence a NPCs, negocia o gana aliados con labia.',
        },
        payloadTemplate: {
          pt: 'Uso Persuasão para dialogar e virar a situação social ao nosso favor.',
          en: 'I use Persuasion to sway the room in our favor.',
          es: 'Uso Persuasión para convencer e inclinar la situación a nuestro favor.',
        },
      },
    ],
  },

  wizard: {
    classId: 'wizard',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Fique protegido atrás de pilares! Ataque sem gastar mana com Raio de Fogo [Ação] ou use Mísseis Mágicos.',
      en: 'Ideal Turn (Lv 1): Stay behind cover! Cast Fire Bolt [Action] for free or Magic Missile for guaranteed hits.',
      es: 'Turno ideal (Nv 1): ¡Quédate tras cobertura! Lanza Descarga de Fuego [Acción] gratis o Proyectil Mágico.',
    },
    actions: [
      {
        id: 'wizard_fire_bolt_cantrip',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Raio de Fogo', en: 'Fire Bolt', es: 'Descarga de Fuego' },
        diceHint: { pt: '1d10 Fogo · Truque', en: '1d10 Fire · Cantrip', es: '1d10 Fuego · Truco' },
        noviceHelp: {
          pt: 'Truque ilimitado de longo alcance: ataque de fogo confiável que não gasta espaços de magia!',
          en: 'Unlimited ranged fire cantrip — great default attack every turn.',
          es: 'Truco ilimitado de largo alcance: tu ataque mágico principal.',
        },
        payloadTemplate: {
          pt: 'Conjuro a magia Raio de Fogo à distância contra {target}!',
          en: 'I cast Fire Bolt at {target}!',
          es: '¡Conjuro Descarga de Fuego contra {target}!',
        },
      },
      {
        id: 'wizard_magic_missile_spell',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Mísseis Mágicos', en: 'Magic Missile', es: 'Proyectil Mágico' },
        diceHint: { pt: '3×(1d4+1) Força · Nv1', en: '3×(1d4+1) Force · Lv1', es: '3×(1d4+1) Fuerza · Nv1' },
        noviceHelp: {
          pt: 'Magia de 1º Círculo: projéteis arcanos teleguiados de alto impacto contra um inimigo.',
          en: '1st-level arcane spell unleashing homing bolts of force.',
          es: 'Conjuro de nivel 1 que dispara proyectiles arcanos teledirigidos.',
        },
        payloadTemplate: {
          pt: 'Conjuro Mísseis Mágicos disparando dardos arcanos contra {target}!',
          en: 'I cast Magic Missile firing arcane bolts at {target}!',
          es: '¡Conjuro Proyectil Mágico lanzando dardos arcanos contra {target}!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
      {
        id: 'wizard_arcana_skill',
        cost: 'action',
        via: 'via2',
        category: 'skill',
        targetMode: 'none',
        label: { pt: 'Analisar Magia', en: 'Arcana Check', es: 'Analizar Magia' },
        diceHint: { pt: 'Arcanismo (INT)', en: 'Arcana (INT)', es: 'Con. Arcano (INT)' },
        noviceHelp: {
          pt: 'Identifica runas, selos mágicos, poções ou fraquezas arcanas na cena.',
          en: 'Identify runes, arcane seals, or magical hazards in the room.',
          es: 'Identifica runas, sellos mágicos o peligros arcanos en la escena.',
        },
        payloadTemplate: {
          pt: 'Uso Arcanismo para analisar as runas e efeitos mágicos presentes no local.',
          en: 'I use Arcana to inspect the magical runes and phenomena around us.',
          es: 'Uso Conocimiento Arcano para analizar las runas y magia del lugar.',
        },
      },
    ],
  },

  sorcerer: {
    classId: 'sorcerer',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Ataque à distância com Raio de Fogo [Ação] ou Orbe Cromático, mantendo distância dos inimigos.',
      en: 'Ideal Turn (Lv 1): Cast Fire Bolt [Action] or Chromatic Orb while staying out of melee range.',
      es: 'Turno ideal (Nv 1): Lanza Descarga de Fuego [Acción] u Orbe Cromático manteniendo distancia.',
    },
    actions: [
      {
        id: 'sorcerer_fire_bolt_cantrip',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Raio de Fogo', en: 'Fire Bolt', es: 'Descarga de Fuego' },
        diceHint: { pt: '1d10 Fogo · Truque', en: '1d10 Fire · Cantrip', es: '1d10 Fuego · Truco' },
        noviceHelp: {
          pt: 'Magia ofensiva ilimitada à distância.',
          en: 'Unlimited ranged offensive cantrip.',
          es: 'Truco ofensivo ilimitado a distancia.',
        },
        payloadTemplate: {
          pt: 'Conjuro Raio de Fogo com minha magia inata contra {target}!',
          en: 'I unleash Fire Bolt at {target}!',
          es: '¡Conjuro Descarga de Fuego contra {target}!',
        },
      },
      {
        id: 'sorcerer_chromatic_orb_spell',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Orbe Cromático', en: 'Chromatic Orb', es: 'Orbe Cromático' },
        diceHint: { pt: '3d8 Elemental · Nv1', en: '3d8 Elemental · Lv1', es: '3d8 Elemental · Nv1' },
        noviceHelp: {
          pt: 'Magia poderosa de 1º Círculo com alto dano explosivo em um alvo.',
          en: 'High-damage 1st-level elemental spell.',
          es: 'Conjuro elemental de nivel 1 con gran daño.',
        },
        payloadTemplate: {
          pt: 'Conjuro um Orbe Cromático arcano contra {target}!',
          en: 'I cast a Chromatic Orb spell at {target}!',
          es: '¡Conjuro un Orbe Cromático contra {target}!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
      PERCEPTION_SKILL,
    ],
  },

  warlock: {
    classId: 'warlock',
    turnTip: {
      pt: 'Turno ideal (Nv 1): Dispare Rajada Mística [Ação] à distância todos os turnos (é grátis!) ou intimide os inimigos.',
      en: 'Ideal Turn (Lv 1): Fire Eldritch Blast [Action] from afar every turn (unlimited!) or Intimidate foes.',
      es: 'Turno ideal (Nv 1): Dispara Descarga Sobrenatural [Acción] gratis cada turno o intimida rivales.',
    },
    actions: [
      {
        id: 'warlock_eldritch_blast_cantrip',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Rajada Mística', en: 'Eldritch Blast', es: 'Descarga Sobrenatural' },
        diceHint: { pt: '1d10 Força · Truque', en: '1d10 Force · Cantrip', es: '1d10 Fuerza · Truco' },
        noviceHelp: {
          pt: 'A marca registrada do Bruxo: feixe arcano de dano alto sem gastar espaços de magia!',
          en: 'Signature unlimited Warlock force beam — always available!',
          es: 'Tu rayo arcano característico e ilimitado de Brujo.',
        },
        payloadTemplate: {
          pt: 'Conjuro Rajada Mística disparando um feixe sombrio contra {target}!',
          en: 'I cast Eldritch Blast directly at {target}!',
          es: '¡Conjuro Descarga Sobrenatural contra {target}!',
        },
      },
      {
        id: 'warlock_dagger_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Adaga Ritual', en: 'Ritual Dagger', es: 'Daga Ritual' },
        diceHint: { pt: '1d4 + DES', en: '1d4 + DEX', es: '1d4 + DES' },
        noviceHelp: {
          pt: 'Ataque corpo a corpo rápido se o inimigo encostar em você.',
          en: 'Quick melee defense if an enemy rushes you.',
          es: 'Ataque rápido cuerpo a cuerpo si se acercan.',
        },
        payloadTemplate: {
          pt: 'Ataco {target} com minha adaga ritual!',
          en: 'I strike {target} with my ritual dagger!',
          es: '¡Ataco a {target} con mi daga ritual!',
        },
      },
      {
        id: 'warlock_intimidation_skill',
        cost: 'action',
        via: 'via2',
        category: 'skill',
        targetMode: 'none',
        label: { pt: 'Intimidação', en: 'Intimidation', es: 'Intimidación' },
        diceHint: { pt: 'Intimidação (CAR)', en: 'Intimidation (CHA)', es: 'Intimidación (CAR)' },
        noviceHelp: {
          pt: 'Usa sua presença sombria para forçar capangas a recuar ou revelar segredos.',
          en: 'Use dark presence to rattle enemies or extract answers.',
          es: 'Usa tu presencia sombría para intimidar enemigos o interrogar.',
        },
        payloadTemplate: {
          pt: 'Uso Intimidação para pressionar os inimigos e abalar sua moral!',
          en: 'I use Intimidation to break the enemies’ resolve!',
          es: '¡Uso Intimidación para quebrar la moral de los enemigos!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
    ],
  },

  adventurer: {
    classId: 'adventurer',
    turnTip: {
      pt: 'Turno ideal: Escolha um inimigo e clique em Atacar [Ação], ou use Observar Cena para descobrir pistas.',
      en: 'Ideal Turn: Select an enemy and click Strike [Action], or Observe Scene to uncover clues.',
      es: 'Turno ideal: Elige un enemigo y haz clic en Atacar [Acción], o usa Observar Escena.',
    },
    actions: [
      {
        id: 'adventurer_weapon_attack',
        cost: 'action',
        via: 'via1',
        category: 'attack',
        targetMode: 'hostile',
        label: { pt: 'Ataque com Arma', en: 'Weapon Strike', es: 'Ataque con Arma' },
        diceHint: { pt: '1d8 + MOD', en: '1d8 + MOD', es: '1d8 + MOD' },
        noviceHelp: {
          pt: 'Ataque direto contra o inimigo selecionado.',
          en: 'Direct attack against the selected enemy.',
          es: 'Ataque directo contra el enemigo seleccionado.',
        },
        payloadTemplate: {
          pt: 'Ataco {target} com minha arma preparada!',
          en: 'I strike {target} with my weapon!',
          es: '¡Ataco a {target} con mi arma!',
        },
      },
      ...UNIVERSAL_BEGINNER_ACTIONS,
      PERCEPTION_SKILL,
    ],
  },
};

const CLASS_ALIASES: Record<string, DndClassId> = {
  barbarian: 'barbarian',
  barbaro: 'barbarian',
  'bárbaro': 'barbarian',
  fighter: 'fighter',
  guerreiro: 'fighter',
  guerrero: 'fighter',
  paladin: 'paladin',
  paladino: 'paladin',
  'paladín': 'paladin',
  rogue: 'rogue',
  ladino: 'rogue',
  'pícaro': 'rogue',
  picaro: 'rogue',
  ranger: 'ranger',
  patrulheiro: 'ranger',
  explorador: 'ranger',
  monk: 'monk',
  monge: 'monk',
  monje: 'monk',
  cleric: 'cleric',
  clerigo: 'cleric',
  'clérigo': 'cleric',
  druid: 'druid',
  druida: 'druid',
  bard: 'bard',
  bardo: 'bard',
  wizard: 'wizard',
  mago: 'wizard',
  sorcerer: 'sorcerer',
  feiticeiro: 'sorcerer',
  hechicero: 'sorcerer',
  warlock: 'warlock',
  bruxo: 'warlock',
  brujo: 'warlock',
};

export function normalizeDndClassId(rawClass?: string | null): DndClassId {
  if (!rawClass) return 'adventurer';
  const normalized = rawClass.trim().toLowerCase();
  if (CLASS_ALIASES[normalized]) return CLASS_ALIASES[normalized];
  for (const [alias, id] of Object.entries(CLASS_ALIASES)) {
    if (normalized.includes(alias)) return id;
  }
  return 'adventurer';
}

export function getClassCockpitProfile(rawClass?: string | null, level = 1): ClassCockpitProfile {
  const classId = normalizeDndClassId(rawClass);
  const profile = CLASS_COCKPIT_PROFILES[classId] ?? CLASS_COCKPIT_PROFILES.adventurer;
  const effLevel = Math.max(1, Math.min(20, level));
  const cantripDice = effLevel >= 17 ? 4 : effLevel >= 11 ? 3 : effLevel >= 5 ? 2 : 1;
  const sneakDice = Math.ceil(effLevel / 2);

  const scaleText = (txt: string) =>
    txt
      .replace(/1d10/g, `${cantripDice}d10`)
      .replace(/1d8/g, `${cantripDice}d8`)
      .replace(/\+ 1d6/g, `+ ${sneakDice}d6`)
      .replace(/\+1d6 furtivo/g, `+${sneakDice}d6 furtivo`);

  return {
    ...profile,
    turnTip: {
      pt: profile.turnTip.pt.replace('Nv 1', `Nv ${effLevel}`),
      en: profile.turnTip.en.replace('Lv 1', `Lv ${effLevel}`),
      es: profile.turnTip.es.replace('Nv 1', `Nv ${effLevel}`),
    },
    actions: profile.actions
      .filter((a) => !a.minLevel || effLevel >= a.minLevel)
      .map((a) => ({
        ...a,
        diceHint: {
          pt: scaleText(a.diceHint.pt),
          en: scaleText(a.diceHint.en),
          es: scaleText(a.diceHint.es),
        },
        payloadTemplate: {
          pt: scaleText(a.payloadTemplate.pt),
          en: scaleText(a.payloadTemplate.en),
          es: scaleText(a.payloadTemplate.es),
        },
      })),
  };
}

export function formatClassActionPayload(
  action: ClassActionDefinition,
  locale: Locale,
  targetName?: string | null
): string {
  const template = action.payloadTemplate[locale] ?? action.payloadTemplate.pt;
  const fallbackTarget = locale === 'en' ? 'the nearest enemy' : locale === 'es' ? 'el enemigo más cercano' : 'o inimigo mais próximo';
  return template.replace('{target}', targetName?.trim() || fallbackTarget);
}
