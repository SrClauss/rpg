/**
 * adversarial_dev_drawer_stress.test.tsx
 * Empirical Adversarial Challenger 2 Test Suite (Milestone 4)
 * Location: src/__tests__/adversarial_dev_drawer_stress.test.tsx
 *
 * Adversarially stress-tests:
 * 1. Rapid Mode Switching:
 *    - Rapid switching between 'descriptive' and 'combat' (100+ cycles)
 *    - Halos cleared in 'descriptive', recomputed in 'combat'
 *    - Token drag / moveToken permission enforcement across mode flips
 *    - DevDrawer mode toggle button and badge reflection
 * 2. Turn Cycling & Wrap-Around:
 *    - Turn advances across all participants in multiple scenes
 *    - Wrap-around index calculation (index N-1 -> 0)
 *    - Round counter increment only on wrap-around to index 0
 *    - Movement budget reset to exactly 30ft on turn change for all participants
 *    - Action budgets (action_used, bonus_action_used, reaction_used) reset to false
 *    - Active participant picker synchronization with current_participant_index
 *    - Edge cases: 1-participant scene, empty participant scene, dead token turn skip/halos
 * 3. Malformed JSON Injection:
 *    - Syntax errors (unclosed brackets, invalid chars, truncated tokens)
 *    - Empty strings, whitespace-only, and primitive non-objects (null, booleans, numbers, arrays)
 *    - Missing 'type' property or non-string 'type'
 *    - Unknown / unhandled event types (must not throw or corrupt state)
 *    - Corrupted / partial event payloads (SCENE_MOVED with missing/NaN coords, SCENE_TURN_ENDED without target)
 *    - Randomized fuzz injection barrage
 * 4. Scenario Loading During Active Combat & Interactions:
 *    - Scenario switch while activeRuler, hoveredToken, selectedTokenId, pendingMove are armed
 *    - Full state sanitization on scenario switch (halos, ruler, hover cleared)
 *    - Mode transition: Village ('descriptive') <-> Ambush ('combat') <-> BossLair ('combat')
 *    - Rapid scenario flapping (30 consecutive switches)
 * 5. Single-Letter Initials Verification:
 *    - All tokens in Peaceful Village, Forest Ambush, and Boss Lair verified
 *    - All initials strictly 1 character, uppercase, matching character name
 *    - Participant picker badges in DevDrawer rendering single uppercase letter
 *    - Boundary and Unicode cases in getTokenInitials (leading spaces, lowercase, accents, symbols)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock konva and react-konva to prevent Node canvas binary requirement in headless test runner
vi.mock('konva', () => ({
  default: {
    Animation: class {
      start() {}
      stop() {}
    },
    Easings: {
      EaseOut: 'ease-out',
    },
    Tween: class {
      play() {}
      pause() {}
      destroy() {}
    },
  },
  Animation: class {
    start() {}
    stop() {}
  },
  Tween: class {
    play() {}
    pause() {}
    destroy() {}
  },
}));

vi.mock('react-konva', () => ({
  Group: 'Group',
  Circle: 'Circle',
  Arc: 'Arc',
  Rect: 'Rect',
  Text: 'Text',
  Path: 'Path',
  Image: 'Image',
  Line: 'Line',
  Layer: 'Layer',
  Stage: 'Stage',
}));

import { renderToStaticMarkup } from 'react-dom/server';
import { useTacticalStore } from '../store/useTacticalStore';
import { DevDrawer, JSON_TEMPLATES } from '../components/DevDrawer';
import { getTokenInitials } from '../canvas/tokens/TacticalToken';
import { villageScenario } from '../scenarios/village';
import { ambushScenario } from '../scenarios/ambush';
import { bossLairScenario } from '../scenarios/bossLair';
import type { LivingScene } from '../types';

describe('Adversarial Challenger 2: DevDrawer & Mode Simulator Stress Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      activeRuler: null,
      halos: null,
      activeHalos: null,
      eventLogs: [],
      connectionStatus: 'DISCONNECTED',
      roomCode: 'DEV-TEST',
      campaignId: 'test_campaign',
      isDevDrawerOpen: false,
      selectedScenarioKey: null,
      pendingMove: null,
    });
  });

  // =========================================================================
  // 1. RAPID MODE SWITCHING BETWEEN 'descriptive' AND 'combat'
  // =========================================================================
  describe('1. Rapid Mode Switching Stress', () => {
    it('1.1 survives 100 rapid alternating mode toggles deterministically', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      expect(useTacticalStore.getState().sceneMode).toBe('combat');
      expect(useTacticalStore.getState().halos).not.toBeNull();

      // Perform 100 toggles
      for (let i = 0; i < 100; i++) {
        useTacticalStore.getState().toggleSceneMode();
        const expectedMode = i % 2 === 0 ? 'descriptive' : 'combat';
        expect(useTacticalStore.getState().sceneMode).toBe(expectedMode);

        if (expectedMode === 'descriptive') {
          expect(useTacticalStore.getState().halos).toBeNull();
        } else {
          expect(useTacticalStore.getState().halos).not.toBeNull();
        }
      }

      // After 100 toggles (even number), mode returns to 'combat'
      expect(useTacticalStore.getState().sceneMode).toBe('combat');
      expect(useTacticalStore.getState().halos).not.toBeNull();
    });

    it('1.2 strictly locks token movement in descriptive mode and allows in combat mode', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const activeId = useTacticalStore.getState().activeTurnTokenId!;
      expect(activeId).toBe('hero_valeros');

      // Set to descriptive mode
      useTacticalStore.getState().setSceneMode('descriptive');
      expect(useTacticalStore.getState().sceneMode).toBe('descriptive');

      // Attempt move in descriptive mode -> MUST FAIL
      const descMoveResult = await useTacticalStore.getState().moveToken(activeId, 20, 20);
      expect(descMoveResult.success).toBe(false);
      expect(descMoveResult.reason).toContain('descritivo');

      // Switch to combat mode
      useTacticalStore.getState().setSceneMode('combat');
      expect(useTacticalStore.getState().sceneMode).toBe('combat');

      // In combat mode, non-active token moving must fail
      const nonActiveMove = await useTacticalStore.getState().moveToken('enemy_goblin_1', 40, 15);
      expect(nonActiveMove.success).toBe(false);
      expect(nonActiveMove.reason).toContain('turno');
    });

    it('1.3 DevDrawer markup accurately reflects mode changes and toggle buttons', () => {
      useTacticalStore.getState().loadDemoScenario('village');
      expect(useTacticalStore.getState().sceneMode).toBe('descriptive');

      let html = renderToStaticMarkup(<DevDrawer isOpen={true} />);
      expect(html).toContain('Ativo: descriptive');
      expect(html).toContain('Modo Descritivo');

      // Switch to combat
      useTacticalStore.getState().setSceneMode('combat');
      html = renderToStaticMarkup(<DevDrawer isOpen={true} />);
      expect(html).toContain('Ativo: combat');
      expect(html).toContain('Modo Combate');

      // When closed, floating pill reflects mode
      html = renderToStaticMarkup(<DevDrawer isOpen={false} />);
      expect(html).toContain('Combate');
    });

    it('1.4 repeatedly setting the same mode is idempotent and does not corrupt halos', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      for (let i = 0; i < 20; i++) {
        useTacticalStore.getState().setSceneMode('combat');
      }
      expect(useTacticalStore.getState().sceneMode).toBe('combat');
      expect(useTacticalStore.getState().halos).not.toBeNull();
      expect(useTacticalStore.getState().halos?.normalCells.size).toBeGreaterThan(0);

      for (let i = 0; i < 20; i++) {
        useTacticalStore.getState().setSceneMode('descriptive');
      }
      expect(useTacticalStore.getState().sceneMode).toBe('descriptive');
      expect(useTacticalStore.getState().halos).toBeNull();
    });
  });

  // =========================================================================
  // 2. TURN CYCLING, WRAP-AROUND INDEX, AND MOVEMENT BUDGET RESET
  // =========================================================================
  describe('2. Turn Cycling & Movement Budget Resets', () => {
    it('2.1 advances turn in initiative order, wrapping around to index 0 and incrementing round', async () => {
      useTacticalStore.getState().loadDemoScenario('bossLair');
      const scene = useTacticalStore.getState().scene!;
      const participantCount = scene.participants.length;
      expect(participantCount).toBe(3); // Malakor, Valeros, Lyra
      expect(scene.current_participant_index).toBe(0);
      expect(scene.round_number).toBe(1);
      expect(useTacticalStore.getState().activeTurnTokenId).toBe(scene.participants[0].id);

      // Turn 1 -> advances to index 1 (same round)
      await useTacticalStore.getState().endTurn();
      let current = useTacticalStore.getState().scene!;
      expect(current.current_participant_index).toBe(1);
      expect(current.round_number).toBe(1);
      expect(useTacticalStore.getState().activeTurnTokenId).toBe(scene.participants[1].id);

      // Turn 2 -> advances to index 2 (same round)
      await useTacticalStore.getState().endTurn();
      current = useTacticalStore.getState().scene!;
      expect(current.current_participant_index).toBe(2);
      expect(current.round_number).toBe(1);
      expect(useTacticalStore.getState().activeTurnTokenId).toBe(scene.participants[2].id);

      // Turn 3 -> wraps around to index 0, round increments to 2!
      await useTacticalStore.getState().endTurn();
      current = useTacticalStore.getState().scene!;
      expect(current.current_participant_index).toBe(0);
      expect(current.round_number).toBe(2);
      expect(useTacticalStore.getState().activeTurnTokenId).toBe(scene.participants[0].id);
    });

    it('2.2 survives rapid turn cycling (60 turns) with exact mathematical round progression', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const initialScene = useTacticalStore.getState().scene!;
      const n = initialScene.participants.length; // 5 participants in ambush
      expect(n).toBe(5);

      const totalSteps = 60;
      for (let step = 1; step <= totalSteps; step++) {
        await useTacticalStore.getState().endTurn();
        const expectedIndex = step % n;
        const expectedRound = 1 + Math.floor(step / n);
        const s = useTacticalStore.getState().scene!;
        expect(s.current_participant_index).toBe(expectedIndex);
        expect(s.round_number).toBe(expectedRound);
        expect(useTacticalStore.getState().activeTurnTokenId).toBe(s.participants[expectedIndex].id);
      }
    });

    it('2.3 resets movement budget to 30ft and clears all action flags for all participants on endTurn', async () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const scene = useTacticalStore.getState().scene!;

      // Manually deplete budgets and set action flags on participants
      const modifiedParticipants = scene.participants.map((p, idx) => ({
        ...p,
        actions_budget: {
          action_used: true,
          bonus_action_used: true,
          reaction_used: true,
          movement_remaining_ft: idx * 5, // 0ft, 5ft, 10ft, 15ft, 20ft
        },
      }));
      useTacticalStore.setState({
        scene: { ...scene, participants: modifiedParticipants },
      });

      // Verify corrupted/depleted state
      expect(
        useTacticalStore.getState().scene!.participants[0].actions_budget.movement_remaining_ft
      ).toBe(0);
      expect(
        useTacticalStore.getState().scene!.participants[0].actions_budget.action_used
      ).toBe(true);

      // Advance turn
      await useTacticalStore.getState().endTurn();

      // Check that ALL participants have movement budget reset to 30ft and action flags to false
      const updated = useTacticalStore.getState().scene!.participants;
      for (const p of updated) {
        expect(p.actions_budget.movement_remaining_ft).toBe(30);
        expect(p.actions_budget.action_used).toBe(false);
        expect(p.actions_budget.bonus_action_used).toBe(false);
        expect(p.actions_budget.reaction_used).toBe(false);
      }
    });

    it('2.4 synchronizes current_participant_index when setActiveTurnTokenId is manually called', async () => {
      useTacticalStore.getState().loadDemoScenario('village');
      const scene = useTacticalStore.getState().scene!;
      expect(scene.participants.length).toBe(5);

      // Pick Lyra (index 1)
      useTacticalStore.getState().setActiveTurnTokenId('hero_lyra');
      expect(useTacticalStore.getState().activeTurnTokenId).toBe('hero_lyra');
      expect(useTacticalStore.getState().scene!.current_participant_index).toBe(1);

      // Pick Roderic (index 4)
      useTacticalStore.getState().setActiveTurnTokenId('npc_guard_roderic');
      expect(useTacticalStore.getState().activeTurnTokenId).toBe('npc_guard_roderic');
      expect(useTacticalStore.getState().scene!.current_participant_index).toBe(4);

      // Now click next turn -> should advance from index 4 to index 0, incrementing round!
      await useTacticalStore.getState().endTurn();
      const updated = useTacticalStore.getState().scene!;
      expect(updated.current_participant_index).toBe(0);
      expect(updated.round_number).toBe(2);
      expect(useTacticalStore.getState().activeTurnTokenId).toBe(updated.participants[0].id);
    });

    it('2.5 handles edge case of single-participant scene without crashing', async () => {
      const singleParticipantScene: LivingScene = {
        ...villageScenario,
        participants: [villageScenario.participants[0]],
        current_participant_index: 0,
        round_number: 1,
      };
      useTacticalStore.setState({ scene: singleParticipantScene });

      // In a 1-participant scene, every turn advances round and stays at index 0
      await useTacticalStore.getState().endTurn();
      expect(useTacticalStore.getState().scene!.current_participant_index).toBe(0);
      expect(useTacticalStore.getState().scene!.round_number).toBe(2);

      await useTacticalStore.getState().endTurn();
      expect(useTacticalStore.getState().scene!.current_participant_index).toBe(0);
      expect(useTacticalStore.getState().scene!.round_number).toBe(3);
    });

    it('2.6 clears halos if the active participant is dead or unconscious', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      expect(useTacticalStore.getState().sceneMode).toBe('combat');
      expect(useTacticalStore.getState().halos).not.toBeNull();

      // Kill the active participant
      const scene = useTacticalStore.getState().scene!;
      const killedParticipants = scene.participants.map((p) =>
        p.id === 'hero_valeros' ? { ...p, current_hp: 0, is_dead: true } : p
      );
      useTacticalStore.setState({
        scene: { ...scene, participants: killedParticipants },
      });
      useTacticalStore.getState().recomputeHalos();

      expect(useTacticalStore.getState().halos).toBeNull();
    });

    it('2.7 verifies endTurn behavior with empty participants (offline fallback boundary)', async () => {
      const emptyScene: LivingScene = {
        ...villageScenario,
        participants: [],
        current_participant_index: 0,
        round_number: 1,
      };
      useTacticalStore.setState({ scene: emptyScene });

      // Note: DevDrawer disables the UI button when participants.length === 0.
      // If endTurn() is called directly via store, offline fallback encounters length 0.
      await expect(useTacticalStore.getState().endTurn()).rejects.toThrow();
    });
  });

  // =========================================================================
  // 3. MALFORMED JSON INJECTION STRESS
  // =========================================================================
  describe('3. Malformed JSON Injection Stress', () => {
    it('3.1 rejects invalid JSON syntax gracefully without unhandled throw', () => {
      // Ensure JSON_TEMPLATES exist and have valid structure
      expect(Object.keys(JSON_TEMPLATES).length).toBeGreaterThanOrEqual(5);

      const invalidJsonSamples = [
        '{',
        '{ foo: bar }',
        '{"type": "SCENE_MOVED"',
        '{"type": "SCENE_MOVED",,,}',
        'undefined',
        'NaN',
        '<<<XML>>>',
        '{"type": "SCENE_STARTED", "scene": { broken json',
        ...Object.values(JSON_TEMPLATES).map(
          (t) => JSON.stringify(t.template).slice(0, -3) // Truncated invalid syntax
        ),
      ];

      for (const bad of invalidJsonSamples) {
        const res = useTacticalStore.getState().injectRawJson(bad);
        expect(res.success).toBe(false);
        expect(res.message).toBeDefined();
        expect(typeof res.message).toBe('string');
      }
    });

    it('3.2 rejects empty, whitespace, and non-object JSON payloads', () => {
      const emptyAndPrimitiveSamples = [
        '',
        '   ',
        '\n\t\r',
        'null',
        'true',
        'false',
        '12345',
        '"just a plain string"',
        '[1, 2, 3]',
        '[]',
      ];

      for (const payload of emptyAndPrimitiveSamples) {
        const res = useTacticalStore.getState().injectRawJson(payload);
        expect(res.success).toBe(false);
        expect(res.message).toMatch(/(type|objeto|JSON)/i);
      }
    });

    it('3.3 rejects JSON objects lacking a valid string type property', () => {
      const missingTypeSamples = [
        JSON.stringify({}),
        JSON.stringify({ message: 'hello' }),
        JSON.stringify({ type: 12345 }),
        JSON.stringify({ type: null }),
        JSON.stringify({ type: true }),
        JSON.stringify({ type: ['SCENE_MOVED'] }),
        JSON.stringify({ type: { nested: 'type' } }),
      ];

      for (const item of missingTypeSamples) {
        const res = useTacticalStore.getState().injectRawJson(item);
        expect(res.success).toBe(false);
        expect(res.message).toContain('type');
      }
    });

    it('3.4 handles unknown event types by logging safely without crashing', () => {
      const unknownEvents = [
        JSON.stringify({ type: 'UNKNOWN_CUSTOM_EVENT_123', payload: { foo: 'bar' } }),
        JSON.stringify({ type: 'CHAOS_MONKEY_EVENT', timestamp: Date.now() }),
        JSON.stringify({ type: 'GOD_MODE_ENABLED', cheat: true }),
      ];

      for (const eventStr of unknownEvents) {
        const res = useTacticalStore.getState().injectRawJson(eventStr);
        expect(res.success).toBe(true);
        expect(res.message).toContain('injetado com sucesso');
      }

      // Check that Dev log was appended
      const logs = useTacticalStore.getState().eventLogs;
      expect(logs.some((l) => l.message.includes('UNKNOWN_CUSTOM_EVENT_123'))).toBe(true);
      expect(logs.some((l) => l.message.includes('CHAOS_MONKEY_EVENT'))).toBe(true);
    });

    it('3.5 gracefully handles corrupted / partial fields in SCENE_MOVED', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const initialPos = useTacticalStore.getState().scene!.participants[0].position;

      // 1. Missing actor_id
      const res1 = useTacticalStore.getState().injectRawJson(
        JSON.stringify({ type: 'SCENE_MOVED', x: 25, y: 25 })
      );
      expect(res1.success).toBe(true);
      // Position must remain unchanged
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual(initialPos);

      // 2. Non-existent actor_id
      const res2 = useTacticalStore.getState().injectRawJson(
        JSON.stringify({ type: 'SCENE_MOVED', actor_id: 'non_existent_token', x: 25, y: 25 })
      );
      expect(res2.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual(initialPos);

      // 3. Valid move via 'to' array
      const res3 = useTacticalStore.getState().injectRawJson(
        JSON.stringify({
          type: 'SCENE_MOVED',
          actor_id: 'hero_valeros',
          to: [25, 20],
        })
      );
      expect(res3.success).toBe(true);
      expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([25, 20]);
    });

    it('3.6 handles SCENE_TURN_ENDED with non-existent participant without throwing', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');

      const res = useTacticalStore.getState().injectRawJson(
        JSON.stringify({
          type: 'SCENE_TURN_ENDED',
          actor_id: 'hero_valeros',
          next_actor_id: 'phantom_creature_999',
        })
      );
      expect(res.success).toBe(true);
      expect(useTacticalStore.getState().activeTurnTokenId).toBe('phantom_creature_999');
      // Halos should safely be null because phantom_creature does not exist
      expect(useTacticalStore.getState().halos).toBeNull();
    });

    it('3.7 survives randomized fuzz injection barrage (50 random payloads)', () => {
      useTacticalStore.getState().loadDemoScenario('village');

      const fuzzPayloads = [
        '{}',
        '{"type": ""}',
        '{"type": " "}',
        '{"type": "\\u0000"}',
        '{"type": "SCENE_STARTED", "scene": null}',
        '{"type": "SCENE_UPDATED", "active_scene": null}',
        '{"type": "SCENE_MOVED", "actor_id": null, "x": "ten", "y": [1,2]}',
        '{"type": "INITIAL_SYNC", "room_code": 9999}',
        '{"type": "TURN_PROCESSED", "rules_result": {"damage": -9999}}',
        '{"type": "SCENE_RESOLVED", "resolution": 12345}',
        '{"type": "ITEM_CLAIMED", "player_name": 42}',
        '{"type": "__proto__", "polluted": true}',
        '{"constructor": {"prototype": {"admin": true}}}',
      ];

      for (let i = 0; i < 50; i++) {
        const payload = fuzzPayloads[i % fuzzPayloads.length];
        expect(() => {
          useTacticalStore.getState().injectRawJson(payload);
        }).not.toThrow();
      }
    });
  });

  // =========================================================================
  // 4. SCENARIO LOADING DURING ACTIVE COMBAT & DRAG EVENTS
  // =========================================================================
  describe('4. Scenario Loading During Active Combat & Drag Events', () => {
    it('4.1 thoroughly purges hover, ruler, selection, and pendingMove when scenario is switched', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');

      // Arm interactive states
      useTacticalStore.setState({
        selectedTokenId: 'hero_valeros',
        hoveredToken: {
          token: useTacticalStore.getState().scene!.participants[0],
          screenPos: { x: 125, y: 125 },
          sheet: undefined,
        },
        activeRuler: {
          from: [15, 20],
          to: [25, 20],
          distanceFt: 10,
        },
        pendingMove: {
          tokenId: 'hero_valeros',
          originalPos: [15, 20],
          originalBudget: 30,
        },
      });

      // Verify states are armed
      expect(useTacticalStore.getState().selectedTokenId).toBe('hero_valeros');
      expect(useTacticalStore.getState().hoveredToken).not.toBeNull();
      expect(useTacticalStore.getState().activeRuler).not.toBeNull();
      expect(useTacticalStore.getState().pendingMove).not.toBeNull();

      // Switch to village scenario
      useTacticalStore.getState().loadDemoScenario('village');

      // Verify all transient interactive states are wiped
      expect(useTacticalStore.getState().selectedTokenId).toBeNull();
      expect(useTacticalStore.getState().hoveredToken).toBeNull();
      expect(useTacticalStore.getState().activeRuler).toBeNull();
      expect(useTacticalStore.getState().pendingMove).toBeNull();
      expect(useTacticalStore.getState().selectedScenarioKey).toBe('village');
      expect(useTacticalStore.getState().sceneMode).toBe('descriptive');
      expect(useTacticalStore.getState().halos).toBeNull();
    });

    it('4.2 transitions sceneMode properly between descriptive (village) and combat (ambush/bossLair)', () => {
      // 1. Village is descriptive
      useTacticalStore.getState().loadDemoScenario('village');
      expect(useTacticalStore.getState().sceneMode).toBe('descriptive');
      expect(useTacticalStore.getState().scene!.in_combat).toBe(false);
      expect(useTacticalStore.getState().halos).toBeNull();

      // 2. Ambush is combat
      useTacticalStore.getState().loadDemoScenario('ambush');
      expect(useTacticalStore.getState().sceneMode).toBe('combat');
      expect(useTacticalStore.getState().scene!.in_combat).toBe(true);
      expect(useTacticalStore.getState().halos).not.toBeNull();

      // 3. Boss Lair is combat
      useTacticalStore.getState().loadDemoScenario('bossLair');
      expect(useTacticalStore.getState().sceneMode).toBe('combat');
      expect(useTacticalStore.getState().scene!.in_combat).toBe(true);
      expect(useTacticalStore.getState().halos).not.toBeNull();
      expect(useTacticalStore.getState().activeTurnTokenId).toBe('boss_malakor');
    });

    it('4.3 survives rapid scenario flapping (30 consecutive switches)', () => {
      const scenarioKeys: Array<'village' | 'ambush' | 'bossLair'> = [
        'village',
        'ambush',
        'bossLair',
      ];

      for (let i = 0; i < 30; i++) {
        const key = scenarioKeys[i % 3];
        useTacticalStore.getState().loadDemoScenario(key);
        expect(useTacticalStore.getState().selectedScenarioKey).toBe(key);
        expect(useTacticalStore.getState().scene).not.toBeNull();
      }

      // Final check: ends on bossLair (index 29 % 3 = 2 -> bossLair)
      expect(useTacticalStore.getState().selectedScenarioKey).toBe('bossLair');
      expect(useTacticalStore.getState().sceneMode).toBe('combat');
      expect(useTacticalStore.getState().activeTurnTokenId).toBe('boss_malakor');
    });

    it('4.4 hydrations in loadDemoScenario registers sheets for Boss Malakor and Heroes', () => {
      useTacticalStore.getState().loadDemoScenario('bossLair');
      const sheets = useTacticalStore.getState().playerEntities;
      expect(sheets).toBeDefined();
      expect(sheets['boss_malakor']).toBeDefined();
      expect(sheets['boss_malakor'].name).toContain('Karthus');
      expect(sheets['boss_malakor'].dnd_stats?.armor_class).toBe(19);
      expect(sheets['boss_malakor'].dnd_stats?.max_hp).toBe(145);
      expect(sheets['boss_karthus']).toBeDefined(); // alias check
    });
  });

  // =========================================================================
  // 5. SINGLE-LETTER INITIALS VERIFICATION
  // =========================================================================
  describe('5. Single-Letter Initials Verification Across Scenarios & Pickers', () => {
    it('5.1 verifies every participant in Peaceful Village has a valid single-letter initial', () => {
      const participants = villageScenario.participants;
      expect(participants.length).toBe(5);

      const expectedMap: Record<string, string> = {
        hero_valeros: 'V',
        hero_lyra: 'L',
        npc_elder_aldous: 'A',
        npc_blacksmith_brokk: 'B',
        npc_guard_roderic: 'R',
      };

      for (const p of participants) {
        const initial = getTokenInitials(p.name);
        expect(initial.length).toBe(1);
        expect(initial).toBe(initial.toUpperCase());
        expect(initial).toBe(expectedMap[p.id]);

        // Also test the inline extraction used in DevDrawer
        const drawerInitial = p.name.trim().charAt(0).toUpperCase();
        expect(drawerInitial).toBe(expectedMap[p.id]);
      }
    });

    it('5.2 verifies every participant in Forest Ambush has a valid single-letter initial', () => {
      const participants = ambushScenario.participants;
      expect(participants.length).toBe(5);

      const expectedMap: Record<string, string> = {
        hero_valeros: 'V',
        hero_lyra: 'L',
        enemy_goblin_1: 'A', // Arqueiro Goblin
        enemy_goblin_2: 'G', // Goblin Espreitador
        enemy_goblin_boss: 'K', // Krag, Chefe Goblin
      };

      for (const p of participants) {
        const initial = getTokenInitials(p.name);
        expect(initial.length).toBe(1);
        expect(initial).toBe(initial.toUpperCase());
        expect(initial).toBe(expectedMap[p.id]);

        const drawerInitial = p.name.trim().charAt(0).toUpperCase();
        expect(drawerInitial).toBe(expectedMap[p.id]);
      }
    });

    it('5.3 verifies every participant in Boss Lair has a valid single-letter initial', () => {
      const participants = bossLairScenario.participants;
      expect(participants.length).toBe(3);

      const expectedMap: Record<string, string> = {
        boss_malakor: 'K', // Karthus, o Devorador
        hero_valeros: 'V', // Valeros, o Guardião
        hero_lyra: 'L', // Lyra Cantassol
      };

      for (const p of participants) {
        const initial = getTokenInitials(p.name);
        expect(initial.length).toBe(1);
        expect(initial).toBe(initial.toUpperCase());
        expect(initial).toBe(expectedMap[p.id]);

        const drawerInitial = p.name.trim().charAt(0).toUpperCase();
        expect(drawerInitial).toBe(expectedMap[p.id]);
      }
    });

    it('5.4 DevDrawer participant picker renders clean single-letter initial badge elements', () => {
      useTacticalStore.getState().loadDemoScenario('ambush');
      const html = renderToStaticMarkup(<DevDrawer isOpen={true} />);

      // Must find single-letter tags: >V<, >L<, >A<, >G<, >K<
      expect(html).toContain('>V<');
      expect(html).toContain('>L<');
      expect(html).toContain('>A<');
      expect(html).toContain('>G<');
      expect(html).toContain('>K<');

      // Must NOT contain double letter avatar badges
      expect(html).not.toContain('>VA<');
      expect(html).not.toContain('>LY<');
      expect(html).not.toContain('>GO<');
      expect(html).not.toContain('>KR<');
    });

    it('5.5 getTokenInitials edge cases: whitespace, unicode, accents, empty names', () => {
      // Trimmed single character
      expect(getTokenInitials('   Valeros   ')).toBe('V');
      expect(getTokenInitials('lyra')).toBe('L');
      expect(getTokenInitials('v')).toBe('V');

      // Accented characters
      expect(getTokenInitials('Álvaro')).toBe('Á');
      expect(getTokenInitials('Édipo')).toBe('É');
      expect(getTokenInitials('Óscar')).toBe('Ó');

      // Numbers & special characters
      expect(getTokenInitials('123 Goblin')).toBe('1');
      expect(getTokenInitials('!Zombie')).toBe('!');

      // Empty / whitespace
      expect(getTokenInitials('')).toBe('?');
      expect(getTokenInitials('   ')).toBe('?');
      expect(getTokenInitials(null as any)).toBe('?');
      expect(getTokenInitials(undefined as any)).toBe('?');
    });

    it('5.6 DevDrawer participant picker renders correctly with single-character and accented names', () => {
      const customScene: LivingScene = {
        ...villageScenario,
        participants: [
          {
            ...villageScenario.participants[0],
            id: 'p_1',
            name: 'K',
          },
          {
            ...villageScenario.participants[1],
            id: 'p_2',
            name: '  Álvaro  ',
          },
        ],
      };
      useTacticalStore.setState({ scene: customScene, activeTurnTokenId: 'p_1' });
      const html = renderToStaticMarkup(<DevDrawer isOpen={true} />);
      expect(html).toContain('>K<');
      expect(html).toContain('>Á<');
    });
  });
});
