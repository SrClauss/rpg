/**
 * Unit Test Suite for Store Detour Pathfinding & Budget Integration (Milestone 3 / R3)
 * Location: src/__tests__/store_detour_budget.test.ts
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useTacticalStore } from '../store/useTacticalStore';
import { apiClient } from '../api/client';
import type { SceneObstacle, LivingScene } from '../types';

describe('useTacticalStore: Detour Pathfinding & Budget Deduction Integration (M3.2)', () => {
  let baseScene: LivingScene;

  beforeEach(() => {
    vi.restoreAllMocks();

    baseScene = {
      scene_id: 'detour_test_scene',
      campaign_id: 'campaign_detour_1',
      title: 'Detour Test Scene',
      location: 'Dungeon Room',
      chapter: 1,
      is_active: true,
      in_combat: true,
      biome: 'dungeon',
      round_number: 1,
      current_participant_index: 0,
      objectives: [],
      turn_history: [],
      resolution: null,
      summary: '',
      participants: [
        {
          id: 'hero_valeros',
          name: 'Valeros',
          position: [5, 10], // (1, 2)
          is_player: true,
          is_dead: false,
          is_hostile: false,
          armor_class: 18,
          current_hp: 30,
          max_hp: 30,
          initiative: 15,
          token_role: 'hero',
          actions_budget: {
            action_used: false,
            bonus_action_used: false,
            reaction_used: false,
            movement_remaining_ft: 30,
          },
        },
      ],
      obstacles: [],
    };

    useTacticalStore.setState({
      scene: baseScene,
      sceneMode: 'combat',
      activeTurnTokenId: 'hero_valeros',
      selectedTokenId: 'hero_valeros',
      hoveredToken: null,
      eventLogs: [],
      halos: null,
      pendingMove: null,
      campaignId: 'campaign_detour_1',
    });
  });

  // Test 1: Direct unobstructed move does not invoke detour and deducts Euclidean cost
  it('1. Direct unobstructed move deducts straight Euclidean cost', async () => {
    vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
      success: true,
      active_scene: undefined,
    } as any);

    const res = await useTacticalStore.getState().moveToken('hero_valeros', 15, 10);
    expect(res.success).toBe(true);

    const hero = useTacticalStore.getState().scene!.participants[0];
    expect(hero.position).toEqual([15, 10]);
    // 10ft straight move deducted from 30ft = 20ft
    expect(hero.actions_budget.movement_remaining_ft).toBe(20);
  });

  // Test 2: Solid wall blocking direct line navigates detour and deducts total detour cost
  it('2. Solid obstacle blocking straight line contours around wall and deducts detour cost', async () => {
    const wall: SceneObstacle = {
      id: 'stone_wall',
      name: 'Muralha',
      obstacle_type: 'cover',
      x: 10,
      y: 10,
      radius_ft: 5, // at (2, 2)
      mechanical_effect: 'Bloqueio total',
      blocks_movement: true,
    };

    useTacticalStore.setState({
      scene: { ...baseScene, obstacles: [wall] },
    });

    vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
      success: true,
      active_scene: undefined,
    } as any);

    // From (5, 10) to (15, 10) directly blocked by wall at (10, 10)
    const res = await useTacticalStore.getState().moveToken('hero_valeros', 15, 10);
    expect(res.success).toBe(true);

    const hero = useTacticalStore.getState().scene!.participants[0];
    expect(hero.position).toEqual([15, 10]);
    // Detour cost must be greater than straight-line 10ft (e.g. 14.1ft or 15ft)
    expect(hero.actions_budget.movement_remaining_ft).toBeLessThan(20);
  });

  // Test 3: Detour cost exceeding remaining budget is rejected
  it('3. Rejects move when detour cost exceeds remaining budget', async () => {
    const wall: SceneObstacle = {
      id: 'stone_wall',
      name: 'Muralha',
      obstacle_type: 'cover',
      x: 10,
      y: 10,
      radius_ft: 5,
      mechanical_effect: 'Bloqueio',
      blocks_movement: true,
    };

    // Hero only has 10ft remaining, but detour around wall takes > 10ft
    const limitedParticipant = {
      ...baseScene.participants[0],
      actions_budget: {
        ...baseScene.participants[0].actions_budget,
        movement_remaining_ft: 10,
      },
    };

    useTacticalStore.setState({
      scene: { ...baseScene, participants: [limitedParticipant], obstacles: [wall] },
    });

    const res = await useTacticalStore.getState().moveToken('hero_valeros', 15, 10);
    expect(res.success).toBe(false);
    expect(res.reason).toMatch(/deslocamento restante suficiente/i);
    // Position unchanged
    expect(useTacticalStore.getState().scene!.participants[0].position).toEqual([5, 10]);
  });

  // Test 4: Completely walled-off destination is rejected as unreachable
  it('4. Rejects move when destination is enclosed behind an impassable wall barrier', async () => {
    const partition: SceneObstacle[] = [
      { id: 'p1', name: 'Wall 1', obstacle_type: 'chokepoint', x: 25, y: 0, radius_ft: 10, mechanical_effect: '', blocks_movement: true },
      { id: 'p2', name: 'Wall 2', obstacle_type: 'chokepoint', x: 25, y: 10, radius_ft: 10, mechanical_effect: '', blocks_movement: true },
      { id: 'p3', name: 'Wall 3', obstacle_type: 'chokepoint', x: 25, y: 20, radius_ft: 10, mechanical_effect: '', blocks_movement: true },
      { id: 'p4', name: 'Wall 4', obstacle_type: 'chokepoint', x: 25, y: 30, radius_ft: 10, mechanical_effect: '', blocks_movement: true },
    ];

    useTacticalStore.setState({
      scene: { ...baseScene, obstacles: partition },
    });

    const res = await useTacticalStore.getState().moveToken('hero_valeros', 40, 15);
    expect(res.success).toBe(false);
    expect(res.reason).toMatch(/destino inacessível/i);
  });

  // Test 5: Rejects move directly inside solid obstacle
  it('5. Rejects move when destination itself is inside solid obstacle', async () => {
    const wall: SceneObstacle = {
      id: 'stone_wall',
      name: 'Muralha',
      obstacle_type: 'cover',
      x: 15,
      y: 10,
      radius_ft: 5,
      mechanical_effect: 'Bloqueio',
      blocks_movement: true,
    };

    useTacticalStore.setState({
      scene: { ...baseScene, obstacles: [wall] },
    });

    const res = await useTacticalStore.getState().moveToken('hero_valeros', 15, 10);
    expect(res.success).toBe(false);
    expect(res.reason).toBe('Célula intransponível.');
  });

  // Test 6: Continuous sub-foot coordinates preserve fractional precision during detour
  it('6. Supports fractional continuous coordinates (17.5, 12.5) without integer truncation', async () => {
    vi.spyOn(apiClient, 'moveParticipant').mockResolvedValueOnce({
      success: true,
      active_scene: undefined,
    } as any);

    const res = await useTacticalStore.getState().moveToken('hero_valeros', 17.5, 12.5);
    expect(res.success).toBe(true);

    const hero = useTacticalStore.getState().scene!.participants[0];
    expect(hero.position).toEqual([17.5, 12.5]);
  });

  // Test 7: Rollback restores original position and budget if server rejects
  it('7. Rolls back optimistic move when server rejects with error', async () => {
    vi.spyOn(apiClient, 'moveParticipant').mockRejectedValueOnce(
      new Error('Server validation failed')
    );

    const res = await useTacticalStore.getState().moveToken('hero_valeros', 15, 10);
    expect(res.success).toBe(false);

    const hero = useTacticalStore.getState().scene!.participants[0];
    expect(hero.position).toEqual([5, 10]);
    expect(hero.actions_budget.movement_remaining_ft).toBe(30);
  });
});
