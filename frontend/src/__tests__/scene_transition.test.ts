import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TacticalApiClient } from '../api/client';
import { useTacticalStore } from '../store/useTacticalStore';
import type { LivingScene, SceneClosureResult } from '../types';

const makeScene = (overrides: Partial<LivingScene> = {}): LivingScene => ({
  scene_id: 'scene_act_1',
  campaign_id: 'camp_multi_act',
  title: 'Ato 1 — Taverna do Corvo',
  location: 'Salão Principal',
  chapter: 1,
  is_active: true,
  biome: 'tavern',
  opening_narration: 'O silêncio recai sobre os aventureiros.',
  round_number: 1,
  current_participant_index: 0,
  participants: [
    {
      id: 'hero_1',
      name: 'Kael',
      is_player: true,
      is_hostile: false,
      current_hp: 24,
      max_hp: 24,
      armor_class: 16,
      initiative: 12,
      is_dead: false,
      position: [15, 20],
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    },
  ],
  objectives: [{ id: 'obj_1', description: 'Conversar com o taverneiro', completed: false }],
  obstacles: [],
  scene_loot: [],
  turn_history: [],
  resolution: null,
  summary: null,
  in_combat: false,
  ...overrides,
});

describe('Scene Transition & Multi-Act Frontend Contracts', () => {
  beforeEach(() => {
    useTacticalStore.setState({
      campaignId: 'camp_multi_act',
      scene: null,
      activeTurnTokenId: null,
      selectedTokenId: null,
      halos: null,
      activeHalos: null,
      playerEntities: {},
      eventLogs: [],
    });
  });

  it('POSTs /scene/next with player identity and Bearer auth header', async () => {
    const client = new TacticalApiClient({ baseUrl: 'http://localhost:3001' });
    const originalFetch = globalThis.fetch;
    const originalStorage = globalThis.localStorage;
    const storeMap = new Map<string, string>([['rpg_auth_token', 'jwt-token-xyz']]);
    (globalThis as any).localStorage = {
      getItem: (k: string) => storeMap.get(k) ?? null,
    };

    const nextScene = makeScene({ scene_id: 'scene_act_2', title: 'Ato 2 — Cripta Subterrânea' });
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () =>
        JSON.stringify({
          status: 'success',
          scene: nextScene,
          current_act_number: 2,
          current_act_title: 'Cripta Subterrânea',
          total_acts: 3,
          progress_pct: 33,
        }),
    });
    globalThis.fetch = fetchSpy as any;

    try {
      const res = await client.startNextScene('camp_multi_act', {
        player_id: 'host_1',
        player_code: 'CODE99',
      });
      expect(res.status).toBe('success');
      expect(res.current_act_number).toBe(2);
      expect(res.scene?.scene_id).toBe('scene_act_2');

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [url, init] = fetchSpy.mock.calls[0];
      expect(url).toBe('http://localhost:3001/api/campaigns/camp_multi_act/scene/next');
      expect(init.method).toBe('POST');
      expect(init.headers.Authorization).toBe('Bearer jwt-token-xyz');
      expect(JSON.parse(init.body)).toEqual({
        player_id: 'host_1',
        player_code: 'CODE99',
      });
    } finally {
      globalThis.fetch = originalFetch;
      (globalThis as any).localStorage = originalStorage;
    }
  });

  it('clears active scene on handleTurnProcessed when scene_closed is returned', () => {
    const store = useTacticalStore.getState();
    store.setScene(makeScene());
    store.selectToken('hero_1');

    const closure: SceneClosureResult = {
      chronicle_event_id: 'chr_1',
      polished_chapter_text: 'O pacto foi selado e o portal para o próximo ato se abriu.',
      scene_summary: 'Pacto na taverna concluído.',
      resolution_reason: 'ObjectivesCompleted',
      skeleton_was_corrupted: false,
      affected_entities: ['hero_1'],
      completed_act_number: 1,
      next_act_number: 2,
      next_act_title: 'Cripta',
      campaign_ready_to_conclude: false,
      total_acts: 3,
      progress_pct: 33,
    };

    store.handleTurnProcessed({
      type: 'TURN_PROCESSED',
      actor_id: 'hero_1',
      actor_name: 'Kael',
      via_type: 'via1',
      narrative_reaction: 'O taverneiro entrega o mapa.',
      active_scene: null,
      scene_closed: closure,
    });

    const next = useTacticalStore.getState();
    expect(next.scene).toBeNull();
    expect(next.activeTurnTokenId).toBeNull();
    expect(next.selectedTokenId).toBeNull();
    expect(next.halos).toBeNull();
    expect(next.activeHalos).toBeNull();
  });

  it('syncs player_entities and formats structured SceneClosureResult cleanly in handleSceneResolved', () => {
    const store = useTacticalStore.getState();
    store.setScene(makeScene());

    const closure: SceneClosureResult = {
      chronicle_event_id: 'chr_2',
      polished_chapter_text: 'O grupo recuou com vida até a clareira.',
      scene_summary: 'Retirada tática.',
      resolution_reason: 'PartyDeparted',
      skeleton_was_corrupted: false,
      affected_entities: ['hero_1'],
    };

    store.handleSceneResolved({
      type: 'SCENE_RESOLVED',
      resolution: closure,
      active_scene: null,
      player_entities: [
        {
          id: 'hero_1',
          name: 'Kael',
          entity_type: 'Player',
          description: 'Paladino',
          memory_impacts: [],
          dnd_stats: {
            armor_class: 16,
            current_hp: 9,
            max_hp: 24,
            temporary_hp: 0,
            ability_scores: { STR: 16, DEX: 12, CON: 14, INT: 10, WIS: 12, CHA: 14 },
            proficiencies: [],
            spell_slots_total: {},
            spell_slots_used: {},
            conditions: [],
          },
          custom_flags: {},
        },
      ],
    });

    const next = useTacticalStore.getState();
    expect(next.scene).toBeNull();
    expect(next.playerEntities['hero_1']?.dnd_stats?.current_hp).toBe(9);
    const messages = next.eventLogs.map((l) => l.message);
    expect(messages.some((m) => m.includes('PartyDeparted'))).toBe(true);
    expect(messages.some((m) => m.includes('[object Object]'))).toBe(false);
  });

  it('resets scene and token selections via clearSceneForTransition', () => {
    const store = useTacticalStore.getState();
    store.setScene(makeScene());
    store.selectToken('hero_1');
    expect(useTacticalStore.getState().scene).not.toBeNull();

    store.clearSceneForTransition();
    const after = useTacticalStore.getState();
    expect(after.scene).toBeNull();
    expect(after.activeTurnTokenId).toBeNull();
    expect(after.selectedTokenId).toBeNull();
    expect(after.halos).toBeNull();
    expect(after.activeHalos).toBeNull();
  });
});
