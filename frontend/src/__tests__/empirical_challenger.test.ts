import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useTacticalStore } from '../store/useTacticalStore';
import { apiClient } from '../api/client';
import type { LivingScene, SceneObstacle, TurnParticipant } from '../types';
import { GRID_COLS, GRID_ROWS } from '../types';

describe('EMPIRICAL CHALLENGER 1: Adversarial Verification Harness (M1 Iteration 2)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      eventLogs: [],
      halos: null,
      pendingMove: null,
    });
  });

  function createMockScene(overrides?: Partial<LivingScene>): LivingScene {
    const paladin: TurnParticipant = {
      id: 'paladin_1',
      name: 'Paladin',
      is_player: true,
      is_hostile: false,
      initiative: 18,
      current_hp: 28,
      max_hp: 28,
      armor_class: 18,
      is_dead: false,
      position: [10, 10], // gx=2, gy=2
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    const wizardAlly: TurnParticipant = {
      id: 'wizard_ally',
      name: 'Wizard Ally',
      is_player: true,
      is_hostile: false,
      initiative: 14,
      current_hp: 16,
      max_hp: 16,
      armor_class: 12,
      is_dead: false,
      position: [15, 10], // gx=3, gy=2
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    const orcHostile: TurnParticipant = {
      id: 'orc_1',
      name: 'Orc Warrior',
      is_player: false,
      is_hostile: true,
      initiative: 11,
      current_hp: 22,
      max_hp: 22,
      armor_class: 13,
      is_dead: false,
      position: [30, 20], // gx=6, gy=4
      actions_budget: {
        action_used: false,
        bonus_action_used: false,
        reaction_used: false,
        movement_remaining_ft: 30,
      },
    };

    const deadRogue: TurnParticipant = {
      id: 'rogue_dead',
      name: 'Dead Rogue',
      is_player: true,
      is_hostile: false,
      initiative: 9,
      current_hp: 0,
      max_hp: 20,
      armor_class: 14,
      is_dead: true,
      position: [20, 10], // gx=4, gy=2
      actions_budget: {
        action_used: true,
        bonus_action_used: true,
        reaction_used: true,
        movement_remaining_ft: 30,
      },
    };

    return {
      scene_id: 'scene_test_harness',
      campaign_id: 'camp_adversarial',
      title: 'Adversarial Challenge Ground',
      location: 'Dungeon Gauntlet',
      chapter: 1,
      is_active: true,
      in_combat: true,
      round_number: 1,
      current_participant_index: 0,
      participants: [paladin, wizardAlly, orcHostile, deadRogue],
      obstacles: [],
      objectives: [],
      turn_history: [],
      resolution: null,
      summary: null,
      ...overrides,
    };
  }

  // =========================================================================
  // 1. SOLID WALL BYPASS & CHEBYSHEV FALLBACK ERADICATION
  // =========================================================================
  describe('Adversarial Dimension 1: Solid Wall Collision & Reachability', () => {
    it('proves Chebyshev fallback is gone: completely rejects movement into disconnected region', async () => {
      const scene = createMockScene();
      // Enclose paladin in a 3x3 solid box: paladin is at (10, 10) [gx=2, gy=2]
      // Wall surrounds (2, 2) at gx in {1, 3} and gy in {1, 3}
      const boxWalls: SceneObstacle[] = [];
      for (let x = 1; x <= 3; x++) {
        for (let y = 1; y <= 3; y++) {
          if (x === 2 && y === 2) continue; // inside
          boxWalls.push({
            id: `wall_${x}_${y}`,
            name: `Box Wall (${x},${y})`,
            obstacle_type: 'cover',
            x: x * 5,
            y: y * 5,
            radius_ft: 5,
            mechanical_effect: 'Bloqueio Total',
            blocks_movement: true,
          });
        }
      }
      scene.obstacles = boxWalls;

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      // Target is just 10ft away: (20, 10) -> gx=4, gy=2.
      // Under old Chebyshev fallback, Chebyshev distance = max(4-2, 2-2)*5 = 10ft <= 30ft budget!
      // Old code would have allowed bypassing the solid wall!
      const res = await useTacticalStore.getState().moveToken('paladin_1', 20, 10);

      expect(res.success).toBe(false);
      expect(res.reason).toBe('Destino inacessível: caminho bloqueado por obstáculos.');
      // Paladin must remain at (10, 10)
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([10, 10]);
      expect(useTacticalStore.getState().scene?.participants[0].actions_budget.movement_remaining_ft).toBe(30);
    });

    it('rejects moving directly onto a solid wall cell with exact reason "Célula intransponível."', async () => {
      const scene = createMockScene();
      scene.obstacles = [
        {
          id: 'wall_block',
          name: 'Pilar de Ferro',
          obstacle_type: 'cover',
          x: 10,
          y: 15,
          radius_ft: 5,
          mechanical_effect: 'Bloqueio',
          blocks_movement: true,
        },
      ];
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 10, 15);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Célula intransponível.');
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([10, 10]);
    });

    it('rejects path when remaining budget is less than the actual obstacle-detour cost', async () => {
      const scene = createMockScene();
      // Horizontal wall forcing a wide detour:
      // Paladin at (10, 10) [gx=2, gy=2]. Wall at gy=3 from gx=0 to gx=6.
      // Target at (10, 20) [gx=2, gy=4].
      // Must detour around gx=7 -> distance exceeds 30ft normal movement!
      const horizWall: SceneObstacle[] = [];
      for (let c = 0; c <= 6; c++) {
        horizWall.push({
          id: `wall_${c}`,
          name: `Wall ${c}`,
          obstacle_type: 'cover',
          x: c * 5,
          y: 15, // gy=3
          radius_ft: 5,
          mechanical_effect: 'Parede',
          blocks_movement: true,
        });
      }
      scene.obstacles = horizWall;

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      // Target (10, 20) is only 10ft Euclidean distance, but path detour is >30ft
      const res = await useTacticalStore.getState().moveToken('paladin_1', 10, 20);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Sem deslocamento restante suficiente.');
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([10, 10]);
    });
  });

  // =========================================================================
  // 2. BOUNDARY CLAMPING TO VALID INDICES (11, 7) / (55ft, 35ft)
  // =========================================================================
  describe('Adversarial Dimension 2: Grid Boundary Clamping', () => {
    it('clamps massive positive coordinates (9999, 9999) to exactly (55, 35) with gx=11, gy=7', async () => {
      const scene = createMockScene();
      // Place paladin at (50, 35) with enough budget to reach (55, 35)
      scene.participants[0].position = [50, 35];
      scene.participants[0].actions_budget.movement_remaining_ft = 30;

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 9999, 9999);
      expect(res.success).toBe(true);

      const pos = useTacticalStore.getState().scene?.participants[0].position;
      expect(pos).toEqual([55, 35]);

      const gx = Math.floor(pos![0] / 5);
      const gy = Math.floor(pos![1] / 5);
      expect(gx).toBe(GRID_COLS - 1); // 11
      expect(gy).toBe(GRID_ROWS - 1); // 7
      expect(gx).toBeLessThan(GRID_COLS);
      expect(gy).toBeLessThan(GRID_ROWS);
    });

    it('clamps negative coordinates (-100, -500) to (0, 0) with gx=0, gy=0', async () => {
      const scene = createMockScene();
      // Place paladin at (5, 0)
      scene.participants[0].position = [5, 0];
      scene.participants[0].actions_budget.movement_remaining_ft = 30;

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      const res = await useTacticalStore.getState().moveToken('paladin_1', -100, -500);
      expect(res.success).toBe(true);

      const pos = useTacticalStore.getState().scene?.participants[0].position;
      expect(pos).toEqual([0, 0]);
      expect(Math.floor(pos![0] / 5)).toBe(0);
      expect(Math.floor(pos![1] / 5)).toBe(0);
    });

    it('verifies that boundary 60ft and 40ft strictly clamp to 55ft and 35ft', async () => {
      const scene = createMockScene();
      scene.participants[0].position = [55, 30];
      scene.participants[0].actions_budget.movement_remaining_ft = 10;

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      // Target exactly at board max dimension: 60ft x 40ft
      const res = await useTacticalStore.getState().moveToken('paladin_1', 60, 40);
      expect(res.success).toBe(true);

      const pos = useTacticalStore.getState().scene?.participants[0].position;
      expect(pos).toEqual([55, 35]);
      expect(pos![0] / 5).toBe(11);
      expect(pos![1] / 5).toBe(7);
    });
  });

  // =========================================================================
  // 3. DEAD AND UNCONSCIOUS TOKENS CANNOT MOVE
  // =========================================================================
  describe('Adversarial Dimension 3: Incapacitated / Dead Token Lockdown', () => {
    it('blocks movement when is_dead is true, regardless of current_hp', async () => {
      const scene = createMockScene();
      scene.participants[0].is_dead = true;
      scene.participants[0].current_hp = 25; // still has positive HP

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 10, 15);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Participante está inconsciente ou morto.');
    });

    it('blocks movement when current_hp <= 0, regardless of is_dead flag', async () => {
      const scene = createMockScene();
      scene.participants[0].is_dead = false;
      scene.participants[0].current_hp = 0; // unconscious

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 10, 15);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Participante está inconsciente ou morto.');
    });

    it('blocks movement when hp_current (backend alternative field) <= 0', async () => {
      const scene = createMockScene();
      scene.participants[0].is_dead = false;
      (scene.participants[0] as any).hp_current = 0;

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 10, 15);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Participante está inconsciente ou morto.');
    });

    it('clears halos to null when the active turn participant is dead or at 0 HP', () => {
      const scene = createMockScene();
      scene.participants[0].is_dead = true;

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      useTacticalStore.getState().recomputeHalos();
      expect(useTacticalStore.getState().halos).toBeNull();
    });
  });

  // =========================================================================
  // 4. NAN AND INVALID COORDINATES CLEANLY REJECTED
  // =========================================================================
  describe('Adversarial Dimension 4: Malformed and NaN Coordinates Injection', () => {
    it.each([
      [NaN, NaN],
      [NaN, 10],
      [10, NaN],
      [Infinity, 20],
      [20, -Infinity],
      [undefined as any, 10],
      [10, null as any],
      ['invalid' as any, 'coords' as any],
    ])('cleanly rejects invalid coords (%s, %s) without mutating store state', async (x, y) => {
      const scene = createMockScene();
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      const res = await useTacticalStore.getState().moveToken('paladin_1', x, y);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Coordenadas inválidas.');

      // Invariants must be preserved
      const participant = useTacticalStore.getState().scene?.participants[0];
      expect(participant?.position).toEqual([10, 10]);
      expect(participant?.actions_budget.movement_remaining_ft).toBe(30);
      expect(useTacticalStore.getState().pendingMove).toBeNull();
    });
  });

  // =========================================================================
  // 5. FRIENDLY STACKING PREVENTED
  // =========================================================================
  describe('Adversarial Dimension 5: Friendly Stacking & Creature Collision', () => {
    it('strictly forbids moving onto an alive allied participant', async () => {
      const scene = createMockScene();
      // Wizard ally is at (15, 10)
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 15, 10);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Espaço ocupado por criatura aliada.');
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([10, 10]);
      expect(useTacticalStore.getState().scene?.participants[0].actions_budget.movement_remaining_ft).toBe(30);
    });

    it('strictly forbids hostile moving onto another alive hostile participant', async () => {
      const scene = createMockScene();
      // Add a second orc ally
      const orcAlly: TurnParticipant = {
        id: 'orc_2',
        name: 'Orc Archer',
        is_player: false,
        is_hostile: true,
        initiative: 10,
        current_hp: 15,
        max_hp: 15,
        armor_class: 12,
        is_dead: false,
        position: [35, 20], // gx=7, gy=4
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
      };
      scene.participants.push(orcAlly);

      useTacticalStore.getState().setScene(scene);
      // Orc 1 turn
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'orc_1' });

      // Orc 1 (30, 20) attempts to move onto Orc 2 (35, 20)
      const res = await useTacticalStore.getState().moveToken('orc_1', 35, 20);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Espaço ocupado por criatura aliada.');
      expect(useTacticalStore.getState().scene?.participants[2].position).toEqual([30, 20]);
    });

    it('strictly forbids moving onto a hostile creature', async () => {
      const scene = createMockScene();
      // Orc is at (30, 20). Move orc closer to (15, 10) for testing
      scene.participants[2].position = [15, 15]; // gx=3, gy=3

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 15, 15);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Espaço ocupado por criatura hostil.');
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([10, 10]);
    });

    it('allows moving onto a cell where a dead/corpse token is located (5e fallen creature rule)', async () => {
      const scene = createMockScene();
      // Rogue is dead at (20, 10). Paladin is at (10, 10).
      // Target (20, 10) is 10ft straight line, budget is 30ft.
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 20, 10);
      expect(res.success).toBe(true);
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([20, 10]);
    });
  });

  // =========================================================================
  // 6. SYSTEM INVARIANTS & INTEGRATION EDGE CASES
  // =========================================================================
  describe('Adversarial Dimension 6: System Invariants & Edge Cases', () => {
    it('moving to current position returns success without spending movement budget', async () => {
      const scene = createMockScene();
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 10, 10);
      expect(res.success).toBe(true);
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([10, 10]);
      expect(useTacticalStore.getState().scene?.participants[0].actions_budget.movement_remaining_ft).toBe(30);
    });

    it('cleanly rejects movement when participant has 0 remaining movement budget', async () => {
      const scene = createMockScene();
      scene.participants[0].actions_budget.movement_remaining_ft = 0;

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'paladin_1' });

      const res = await useTacticalStore.getState().moveToken('paladin_1', 10, 15);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Sem deslocamento restante suficiente.');
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([10, 10]);
    });

    it('rejects non-existent participant ID', async () => {
      const scene = createMockScene();
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'ghost_id' });

      const res = await useTacticalStore.getState().moveToken('ghost_id', 10, 15);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Participante não encontrado.');
    });
  });
});
