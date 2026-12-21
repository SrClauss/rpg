import { describe, it, expect, beforeEach } from 'vitest';
import { useTacticalStore, calculateTacticalHalos } from '../store/useTacticalStore';
import { ambushScenario } from '../scenarios/ambush';

describe('useTacticalStore', () => {
  beforeEach(() => {
    // Reset store to known state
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

  it('initializes with default state', () => {
    const state = useTacticalStore.getState();
    expect(state.scene).toBeNull();
    expect(state.sceneMode).toBe('descriptive');
    expect(state.roomCode).toBe('0000');
  });

  it('loads demo scenario correctly and sets active token', () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    const state = useTacticalStore.getState();

    expect(state.scene).not.toBeNull();
    expect(state.scene?.title).toBe(ambushScenario.title);
    expect(state.sceneMode).toBe('combat');
    expect(state.activeTurnTokenId).toBe('hero_valeros');
    expect(state.halos).not.toBeNull();
  });

  it('locks movement in descriptive mode', async () => {
    useTacticalStore.getState().loadDemoScenario('village');
    const state = useTacticalStore.getState();
    expect(state.sceneMode).toBe('descriptive');

    const result = await useTacticalStore.getState().moveToken('hero_valeros', 25, 25);
    expect(result.success).toBe(false);
    expect(result.reason).toContain('Tokens bloqueados no modo descritivo');
  });

  it('rejects movement for non-active turn tokens in combat mode', async () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    // Active token is hero_valeros, try to move hero_lyra
    const result = await useTacticalStore.getState().moveToken('hero_lyra', 10, 30);
    expect(result.success).toBe(false);
    expect(result.reason).toContain('Não é o turno deste participante');
  });

  it('toggles scene mode between descriptive and combat', () => {
    expect(useTacticalStore.getState().sceneMode).toBe('descriptive');
    useTacticalStore.getState().toggleSceneMode();
    expect(useTacticalStore.getState().sceneMode).toBe('combat');
    useTacticalStore.getState().toggleSceneMode();
    expect(useTacticalStore.getState().sceneMode).toBe('descriptive');
  });

  it('injects raw JSON events correctly', () => {
    const rawPayload = JSON.stringify({
      type: 'INITIAL_SYNC',
      campaign_id: 'test_camp_99',
      room_code: 'ROOM42',
      player_slots: [],
      active_scene: null,
    });

    const res = useTacticalStore.getState().injectRawJson(rawPayload);
    expect(res.success).toBe(true);

    const state = useTacticalStore.getState();
    expect(state.campaignId).toBe('test_camp_99');
    expect(state.roomCode).toBe('ROOM42');
  });

  it('calculates Dijkstra halos avoiding solid obstacles and handling difficult terrain', () => {
    const obstacles = [
      {
        id: 'obs_wall',
        name: 'Parede',
        obstacle_type: 'cover' as const,
        x: 10,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      },
      {
        id: 'obs_mud',
        name: 'Lamaçal',
        obstacle_type: 'difficult_terrain' as const,
        x: 15,
        y: 10,
        radius_ft: 5,
        mechanical_effect: 'Terreno Difícil',
        blocks_movement: false,
      },
    ];

    const originX = 5;
    const originY = 10;
    const normalSpeed = 15;
    const dashSpeed = 30;

    const halos = calculateTacticalHalos(originX, originY, normalSpeed, dashSpeed, obstacles);

    // Wall at gx=2, gy=2 (10ft, 10ft) must NOT be reachable
    expect(halos.normalCells.has('2,2')).toBe(false);
    expect(halos.dashCells.has('2,2')).toBe(false);

    // Origin gx=1, gy=2 (5ft, 10ft) must be 0 distance
    expect(halos.distances.get('1,2')).toBe(0);

    // Difficult terrain at gx=3, gy=2 costs 10ft step
    expect(halos.dashCells.size).toBeGreaterThan(halos.normalCells.size);
  });
});
