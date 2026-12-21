import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CLASS_COCKPIT_PROFILES,
  formatClassActionPayload,
  getClassCockpitProfile,
  normalizeDndClassId,
  type DndClassId,
} from '../data/classActionsCatalog';
import { ClassActionCockpit } from '../components/table/ClassActionCockpit';
import { journeyTranslations } from '../i18n/journeyTranslations';
import { useTacticalStore } from '../store/useTacticalStore';
import { apiClient } from '../api/client';
import type { LivingScene, TurnParticipant } from '../types';

const ALL_12_CLASSES: DndClassId[] = [
  'barbarian',
  'fighter',
  'paladin',
  'rogue',
  'ranger',
  'monk',
  'cleric',
  'druid',
  'bard',
  'wizard',
  'sorcerer',
  'warlock',
];

const jt = (key: keyof typeof journeyTranslations.pt) => journeyTranslations.pt[key] ?? String(key);
const jtEn = (key: keyof typeof journeyTranslations.en) => journeyTranslations.en[key] ?? String(key);

function makeHero(overrides: Partial<TurnParticipant> = {}): TurnParticipant {
  return {
    id: 'hero_1',
    name: 'Clausemberg',
    is_player: true,
    is_hostile: false,
    initiative: 12,
    current_hp: 14,
    max_hp: 14,
    armor_class: 14,
    is_dead: false,
    position: [15, 15],
    actions_budget: {
      action_used: false,
      bonus_action_used: false,
      reaction_used: false,
      movement_remaining_ft: 30,
    },
    token_role: 'barbarian',
    ...overrides,
  };
}

const HOSTILES: TurnParticipant[] = [
  {
    id: 'npc_1',
    name: 'Goblin Batedor #1',
    is_player: false,
    is_hostile: true,
    initiative: 10,
    current_hp: 7,
    max_hp: 7,
    armor_class: 13,
    is_dead: false,
    position: [30, 15],
    actions_budget: { action_used: false, bonus_action_used: false, reaction_used: false, movement_remaining_ft: 30 },
  },
  {
    id: 'npc_2',
    name: 'Goblin Arqueiro #2',
    is_player: false,
    is_hostile: true,
    initiative: 9,
    current_hp: 7,
    max_hp: 7,
    armor_class: 13,
    is_dead: false,
    position: [45, 20],
    actions_budget: { action_used: false, bonus_action_used: false, reaction_used: false, movement_remaining_ft: 30 },
  },
];

describe('D&D 5e Beginner Class Action Catalog & Cockpit', () => {
  it('provides localized novice-ready actions for all 12 D&D 5e classes', () => {
    for (const cls of ALL_12_CLASSES) {
      const profile = getClassCockpitProfile(cls, 1);
      expect(profile.classId).toBe(cls);
      expect(profile.actions.length).toBeGreaterThanOrEqual(4);
      expect(profile.turnTip.pt.length).toBeGreaterThan(15);
      expect(profile.turnTip.en.length).toBeGreaterThan(15);
      expect(profile.turnTip.es.length).toBeGreaterThan(15);

      for (const action of profile.actions) {
        expect(action.label.pt).toBeTruthy();
        expect(action.label.en).toBeTruthy();
        expect(action.label.es).toBeTruthy();
        expect(action.noviceHelp.pt).toBeTruthy();
      }
    }
    expect(CLASS_COCKPIT_PROFILES.adventurer.actions.length).toBeGreaterThanOrEqual(3);
  });

  it('normalizes localized PT/EN/ES class names and templates hostile target names', () => {
    expect(normalizeDndClassId('Bárbaro')).toBe('barbarian');
    expect(normalizeDndClassId('Guerreiro')).toBe('fighter');
    expect(normalizeDndClassId('Pícaro')).toBe('rogue');
    expect(normalizeDndClassId('Bruxo')).toBe('warlock');
    expect(normalizeDndClassId('Desconhecida')).toBe('adventurer');

    const greataxe = getClassCockpitProfile('barbarian', 1).actions.find(
      (a) => a.id === 'barbarian_greataxe_attack'
    )!;
    const payload = formatClassActionPayload(greataxe, 'pt', 'Atirador Encapuzado do Mezanino');
    expect(payload).toContain('Atirador Encapuzado do Mezanino');
    expect(payload.toLowerCase()).toContain('machado grande');
  });

  it('renders Level 1 Barbarian actions with distinguishable targets and aria-pressed', () => {
    const html = renderToStaticMarkup(
      <ClassActionCockpit
        hero={makeHero()}
        heroClassName="barbarian"
        heroLevel={1}
        hostiles={HOSTILES}
        selectedTokenId="npc_2"
        onExecuteAction={vi.fn()}
        locale="pt"
        jt={jt}
      />
    );

    expect(html).toContain('Bárbaro · Nv 1');
    expect(html).toContain('Ativar Fúria');
    expect(html).toContain('Machado Grande');
    expect(html).toContain('Arremessar Azagaia');
    expect(html).toContain('Goblin Batedor #1 (7/7)');
    expect(html).toContain('Goblin Arqueiro #2 (7/7)');
    expect(html).toContain('aria-pressed="true"');
  });

  it('disables spent Action or Bonus Action buttons in combat so budgets cannot be spammed', () => {
    const html = renderToStaticMarkup(
      <ClassActionCockpit
        hero={makeHero({
          actions_budget: {
            action_used: false,
            bonus_action_used: true,
            reaction_used: false,
            movement_remaining_ft: 30,
          },
        })}
        heroClassName="barbarian"
        heroLevel={1}
        hostiles={HOSTILES}
        selectedTokenId="npc_1"
        onExecuteAction={vi.fn()}
        inCombat={true}
        isMyTurn={true}
        locale="pt"
        jt={jt}
      />
    );

    expect(html).toContain('Usada');
    expect(html).toContain('disabled="" aria-disabled="true" aria-label="Ativar Fúria (Bônus · +2 Dano · Resistência)"');
    expect(html).toContain('aria-disabled="false" aria-label="Machado Grande (Ação · 1d12 + FOR)"');
  });

  it('locks all cockpit actions when waiting for another participant turn in combat', () => {
    const html = renderToStaticMarkup(
      <ClassActionCockpit
        hero={makeHero()}
        heroClassName="wizard"
        heroLevel={1}
        hostiles={HOSTILES}
        selectedTokenId="npc_1"
        onExecuteAction={vi.fn()}
        inCombat={true}
        isMyTurn={false}
        activeTurnActorName="Lyra"
        locale="en"
        jt={jtEn}
      />
    );

    expect(html).toContain('Wizard · Lv 1');
    expect(html).toContain('Waiting for turn: Lyra');
    expect(html).toContain('aria-disabled="true"');
  });

  it('isolates loading spinner strictly to the pendingActionId card', () => {
    const html = renderToStaticMarkup(
      <ClassActionCockpit
        hero={makeHero()}
        heroClassName="barbarian"
        heroLevel={1}
        hostiles={HOSTILES}
        selectedTokenId="npc_1"
        onExecuteAction={vi.fn()}
        disabled={true}
        pendingActionId="barbarian_rage_bonus"
        locale="pt"
        jt={jt}
      />
    );

    const spinnerCount = (html.match(/animate-spin/g) || []).length;
    expect(spinnerCount).toBe(1);
  });

  it('clears stale selectedScenarioKey on setScene so live endTurn hits backend API and returns round update', async () => {
    useTacticalStore.getState().loadDemoScenario('village');
    expect(useTacticalStore.getState().selectedScenarioKey).toBe('village');

    const liveScene: LivingScene = {
      scene_id: 'scn_live_1',
      campaign_id: 'camp_live_1',
      title: 'Salão dos Suspiros',
      chapter: 1,
      location: 'Vaeloria',
      opening_narration: 'Tensão na corte.',
      in_combat: true,
      round_number: 2,
      current_participant_index: 0,
      is_active: true,
      grid_cols: 24,
      grid_rows: 16,
      cell_size: 36,
      participants: [
        makeHero({
          actions_budget: {
            action_used: true,
            bonus_action_used: true,
            reaction_used: false,
            movement_remaining_ft: 10,
          },
        }),
      ],
      obstacles: [],
      scene_loot: [],
      active_npcs: [],
      objectives: [],
      turn_history: [],
      resolution: null,
      summary: null,
    };

    useTacticalStore.getState().setScene(liveScene);
    expect(useTacticalStore.getState().selectedScenarioKey).toBeNull();

    const nextScene: LivingScene = {
      ...liveScene,
      round_number: 3,
      participants: [
        makeHero({
          actions_budget: {
            action_used: false,
            bonus_action_used: false,
            reaction_used: false,
            movement_remaining_ft: 30,
          },
        }),
      ],
    };

    const endTurnSpy = vi.spyOn(apiClient, 'endTurn').mockResolvedValueOnce({
      status: 'success',
      active_scene: nextScene,
      player_entities: [],
      enemy_turns: [],
      enemy_combat_log: ['Goblin errou o ataque'],
    });

    const res = await useTacticalStore.getState().endTurn({ playerId: 'user_1' });
    expect(endTurnSpy).toHaveBeenCalledWith('camp_live_1', {
      actor_id: 'hero_1',
      player_id: 'user_1',
      player_code: undefined,
    });
    expect(res?.active_scene.round_number).toBe(3);
    expect(res?.enemy_combat_log).toEqual(['Goblin errou o ataque']);
    expect(useTacticalStore.getState().scene?.round_number).toBe(3);
    expect(useTacticalStore.getState().scene?.participants[0].actions_budget?.action_used).toBe(false);
    endTurnSpy.mockRestore();
  });
});
