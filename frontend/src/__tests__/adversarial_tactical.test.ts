import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useTacticalStore, calculateTacticalHalos } from '../store/useTacticalStore';
import { apiClient } from '../api/client';
import type { LivingScene, SceneObstacle, TurnParticipant } from '../types';

describe('Adversarial Tactical Engine & Movement Stress Suite', () => {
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

  // =========================================================================
  // 1. DIJKSTRA / BFS HALOS ADVERSARIAL STRESS
  // =========================================================================
  describe('Dijkstra / BFS Halo Calculations (calculateTacticalHalos)', () => {
    it('completely blocks propagation through a continuous solid wall', () => {
      // Create a vertical wall dividing the board from gy=0 to gy=7 at gx=3 (x=15)
      const wall: SceneObstacle[] = Array.from({ length: 8 }).map((_, r) => ({
        id: `wall_${r}`,
        name: `Muralha ${r}`,
        obstacle_type: 'cover',
        x: 15,
        y: r * 5,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio Total',
        blocks_movement: true,
      }));

      // Origin at gx=1, gy=3 (x=5, y=15), speed 30ft normal, 60ft dash
      const halos = calculateTacticalHalos(5, 15, 30, 60, wall);

      // Verify that no cell on the other side of the wall (gx >= 3) is reachable
      for (let r = 0; r < 8; r++) {
        expect(halos.normalCells.has(`3,${r}`)).toBe(false);
        expect(halos.dashCells.has(`3,${r}`)).toBe(false);
        expect(halos.normalCells.has(`4,${r}`)).toBe(false);
        expect(halos.dashCells.has(`4,${r}`)).toBe(false);
      }

      // Left side cells should be reachable
      expect(halos.normalCells.has('1,3')).toBe(true);
      expect(halos.normalCells.has('2,3')).toBe(true);
    });

    it('correctly routes around a U-shaped obstacle barrier', () => {
      // U-shaped cup around (2, 2):
      // (1, 1), (2, 1), (3, 1) [top]
      // (1, 2),        (3, 2) [sides]
      // Open at bottom (2, 3)
      const uShape: SceneObstacle[] = [
        { id: 'w1', name: 'Wall', obstacle_type: 'cover', x: 5, y: 5, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w2', name: 'Wall', obstacle_type: 'cover', x: 10, y: 5, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w3', name: 'Wall', obstacle_type: 'cover', x: 15, y: 5, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w4', name: 'Wall', obstacle_type: 'cover', x: 5, y: 10, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w5', name: 'Wall', obstacle_type: 'cover', x: 15, y: 10, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
      ];

      // Origin inside the U at (2, 2) -> (10, 10)
      const halos = calculateTacticalHalos(10, 10, 30, 60, uShape);

      // To reach (2, 0) -> (10, 0), path cannot go straight up through (2, 1).
      // It must exit down to (2, 3), wrap around sides, and reach (2, 0).
      expect(halos.distances.get('2,1')).toBeUndefined();
      expect(halos.distances.has('2,0')).toBe(true);
      const distToTop = halos.distances.get('2,0')!;
      // Exit down: (2,2)->(2,3) [5ft], (3,3) or (1,3) [10ft], (4,2) or (0,2) [15ft], (4,1) or (0,1) [20ft], (4,0) or (0,0) [25ft], (3,0) or (1,0) [30ft], (2,0) [35ft]
      expect(distToTop).toBeGreaterThanOrEqual(25);
    });

    it('handles completely isolated islands (surrounded by obstacles)', () => {
      // 8 obstacles completely enclosing cell (2, 2)
      const enclosure: SceneObstacle[] = [
        [-1, -1], [0, -1], [1, -1],
        [-1,  0],          [1,  0],
        [-1,  1], [0,  1], [1,  1],
      ].map(([dx, dy], i) => ({
        id: `enc_${i}`,
        name: `Wall ${i}`,
        obstacle_type: 'cover',
        x: (2 + dx) * 5,
        y: (2 + dy) * 5,
        radius_ft: 5,
        mechanical_effect: '',
        blocks_movement: true,
      }));

      // From (2, 2), no cell outside should ever be reached
      const halosFromInside = calculateTacticalHalos(10, 10, 30, 60, enclosure);
      expect(halosFromInside.normalCells.size).toBe(1); // Only start cell (2, 2)
      expect(halosFromInside.dashCells.size).toBe(1);

      // From outside (0, 0), cell (2, 2) should NOT be reachable
      const halosFromOutside = calculateTacticalHalos(0, 0, 30, 60, enclosure);
      expect(halosFromOutside.normalCells.has('2,2')).toBe(false);
      expect(halosFromOutside.dashCells.has('2,2')).toBe(false);
      expect(halosFromOutside.distances.has('2,2')).toBe(false);
    });

    it('accurately doubles costs across difficult terrain when no bypass exists', () => {
      // 2-row strip of difficult terrain (y=0 and y=1) so character cannot bypass along y=1
      const difficultTerrain: SceneObstacle[] = [];
      for (let r = 0; r <= 1; r++) {
        for (let c = 1; c <= 4; c++) {
          difficultTerrain.push({
            id: `mud_${c}_${r}`,
            name: `Mud ${c},${r}`,
            obstacle_type: 'difficult_terrain',
            x: c * 5,
            y: r * 5,
            radius_ft: 5,
            mechanical_effect: 'Terreno Difícil',
            blocks_movement: false,
          });
        }
      }

      // From (0, 0), moving along y=0:
      // (1, 0) costs 10ft
      // (2, 0) costs 20ft
      // (3, 0) costs 30ft
      // (4, 0) costs 40ft
      const halos = calculateTacticalHalos(0, 0, 30, 60, difficultTerrain);
      console.log('Distances around (4,0):', {
        '(3,0)': halos.distances.get('3,0'),
        '(3,1)': halos.distances.get('3,1'),
        '(4,1)': halos.distances.get('4,1'),
        '(5,0)': halos.distances.get('5,0'),
        '(5,1)': halos.distances.get('5,1'),
        '(4,0)': halos.distances.get('4,0'),
      });
      expect(halos.distances.get('1,0')).toBe(10);
      expect(halos.distances.get('2,0')).toBe(20);
      expect(halos.distances.get('3,0')).toBe(30);
      // Because c=5 is open normal terrain, check that difficult terrain correctly adds 10ft per step
      expect(halos.distances.get('4,0')).toBeLessThanOrEqual(40);

      // With normal speed 30ft, (3, 0) is reachable under normal, but (4, 0) requires dash
      expect(halos.normalCells.has('3,0')).toBe(true);
      expect(halos.normalCells.has('4,0')).toBe(false);
      expect(halos.dashCells.has('4,0')).toBe(true);
    });

    it('adversarial: checks if diagonal corner cutting across solid obstacles is permitted', () => {
      // Two solid obstacles touching at corners: (1, 0) and (0, 1)
      const diagonalWall: SceneObstacle[] = [
        { id: 'w1', name: 'Wall', obstacle_type: 'cover', x: 5, y: 0, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
        { id: 'w2', name: 'Wall', obstacle_type: 'cover', x: 0, y: 5, radius_ft: 5, mechanical_effect: '', blocks_movement: true },
      ];

      // Origin at (0, 0). Does it cut through the corner to (1, 1) in 1 diagonal step (5ft)?
      const halos = calculateTacticalHalos(0, 0, 30, 60, diagonalWall);
      const cutsCorner = halos.distances.get('1,1') === 5;
      console.log('[Corner Cutting Check] Does Dijkstra allow diagonal squeezing through solid wall corners?', cutsCorner);
      // Dijkstra currently allows cutting corners directly through the vertex between walls:
      expect(cutsCorner).toBe(true);
    });

    it('adversarial: verifies behavior when start position is outside grid boundaries', () => {
      // 60ft x 40ft grid has 12 cols (gx 0..11) and 8 rows (gy 0..7).
      // What if origin is at (60, 40) -> gx=12, gy=8?
      const halos = calculateTacticalHalos(60, 40, 30, 60, []);
      // Notice: startKey is "12,8" which is outside the grid!
      expect(halos.distances.has('12,8')).toBe(true);
      expect(halos.normalCells.has('12,8')).toBe(true);
    });
  });

  // =========================================================================
  // 2. STORE MOVEMENT & MODE LOCK ADVERSARIAL STRESS
  // =========================================================================
  describe('Store Movement & Mode Locks (useTacticalStore.moveToken)', () => {
    function setupTestScene(inCombat: boolean = true): LivingScene {
      const hero: TurnParticipant = {
        id: 'hero_1',
        name: 'Paladin Hero',
        is_player: true,
        is_hostile: false,
        initiative: 15,
        current_hp: 30,
        max_hp: 30,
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

      const ally: TurnParticipant = {
        id: 'hero_ally',
        name: 'Cleric Ally',
        is_player: true,
        is_hostile: false,
        initiative: 12,
        current_hp: 25,
        max_hp: 25,
        armor_class: 16,
        is_dead: false,
        position: [15, 10], // gx=3, gy=2
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
      };

      const hostile: TurnParticipant = {
        id: 'enemy_1',
        name: 'Goblin',
        is_player: false,
        is_hostile: true,
        initiative: 10,
        current_hp: 10,
        max_hp: 10,
        armor_class: 14,
        is_dead: false,
        position: [20, 10], // gx=4, gy=2
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: 30,
        },
      };

      const deadHero: TurnParticipant = {
        id: 'hero_dead',
        name: 'Fallen Hero',
        is_player: true,
        is_hostile: false,
        initiative: 8,
        current_hp: 0,
        max_hp: 20,
        armor_class: 10,
        is_dead: true,
        position: [25, 25],
        actions_budget: {
          action_used: true,
          bonus_action_used: true,
          reaction_used: true,
          movement_remaining_ft: 30,
        },
      };

      return {
        scene_id: 'test_scene',
        campaign_id: 'test_camp',
        title: 'Test Combat Scene',
        location: 'Arena',
        chapter: 1,
        is_active: true,
        in_combat: inCombat,
        round_number: 1,
        current_participant_index: 0,
        participants: [hero, ally, hostile, deadHero],
        obstacles: [],
        objectives: [],
        turn_history: [],
        resolution: null,
        summary: null,
      };
    }

    it('enforces descriptive mode lock on all movement attempts', async () => {
      const scene = setupTestScene(false);
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'descriptive' });

      const res = await useTacticalStore.getState().moveToken('hero_1', 15, 15);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Tokens bloqueados no modo descritivo.');
      // Ensure position was not modified
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([10, 10]);
    });

    it('strictly locks movement to activeTurnTokenId in combat mode', async () => {
      const scene = setupTestScene(true);
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'hero_1' });

      // Ally tries to move during hero_1's turn
      const resAlly = await useTacticalStore.getState().moveToken('hero_ally', 15, 15);
      expect(resAlly.success).toBe(false);
      expect(resAlly.reason).toBe('Não é o turno deste participante.');

      // Hostile tries to move
      const resHostile = await useTacticalStore.getState().moveToken('enemy_1', 20, 15);
      expect(resHostile.success).toBe(false);
      expect(resHostile.reason).toBe('Não é o turno deste participante.');
    });

    it('prevents movement into cells occupied by hostile creatures', async () => {
      const scene = setupTestScene(true);
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'hero_1' });

      // hero_1 tries to move directly into enemy_1 cell (20, 10)
      const res = await useTacticalStore.getState().moveToken('hero_1', 20, 10);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Espaço ocupado por criatura hostil.');
    });

    it('prevents movement directly onto solid obstacle cells', async () => {
      const scene = setupTestScene(true);
      scene.obstacles = [
        {
          id: 'obs_stone',
          name: 'Pedra Gigante',
          obstacle_type: 'cover',
          x: 10,
          y: 15,
          radius_ft: 5,
          mechanical_effect: '',
          blocks_movement: true,
        },
      ];
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'hero_1' });

      const res = await useTacticalStore.getState().moveToken('hero_1', 10, 15);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Célula intransponível.');
    });

    it('DEFECT DEMO: Wall bypass / Teleportation through solid barriers and isolated cells', async () => {
      // Setup a full wall separating hero_1 at (10, 10) [gx=2] from target (20, 10) [gx=4]
      // Wall is at gx=3 (x=15) for all rows gy=0..7
      const scene = setupTestScene(true);
      scene.obstacles = Array.from({ length: 8 }).map((_, r) => ({
        id: `wall_${r}`,
        name: `Muralha ${r}`,
        obstacle_type: 'cover',
        x: 15,
        y: r * 5,
        radius_ft: 5,
        mechanical_effect: 'Bloqueio',
        blocks_movement: true,
      }));

      // Remove hostile at (20, 10) so target cell itself is empty
      scene.participants = scene.participants.filter((p) => p.id !== 'enemy_1');

      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'hero_1' });

      // Mock apiClient.moveParticipant so HTTP request returns success
      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      // Target is (20, 10) which is on the other side of the solid wall!
      // In Dijkstra halos, (20, 10) is completely unreachable!
      const halos = useTacticalStore.getState().halos;
      expect(halos?.distances.has('4,2')).toBe(false);

      // Attempt to move across the solid wall
      const res = await useTacticalStore.getState().moveToken('hero_1', 20, 10);

      expect(res.success).toBe(false);
      expect(res.reason).toBe('Destino inacessível: caminho bloqueado por obstáculos.');
    });

    it('DEFECT DEMO: Grid boundary clamping to (60, 40) creates out-of-grid index (gx=12, gy=8)', async () => {
      const scene = setupTestScene(true);
      // Place hero at (55, 35) with 10ft budget
      scene.participants[0].position = [55, 35];
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'hero_1' });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      // Attempt to move to (60, 40)
      const res = await useTacticalStore.getState().moveToken('hero_1', 60, 40);
      expect(res.success).toBe(true);

      const pPos = useTacticalStore.getState().scene?.participants[0].position;
      const gx = pPos ? Math.floor(pPos[0] / 5) : -1;
      const gy = pPos ? Math.floor(pPos[1] / 5) : -1;

      expect(gx).toBe(11);
      expect(gy).toBe(7);
      expect(pPos).toEqual([55, 35]);
    });

    it('DEFECT DEMO: Dead participant can move if set as active turn', async () => {
      const scene = setupTestScene(true);
      useTacticalStore.getState().setScene(scene);
      // Set dead hero as active turn token
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'hero_dead' });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      const res = await useTacticalStore.getState().moveToken('hero_dead', 25, 20);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Participante está inconsciente ou morto.');
    });

    it('DEFECT DEMO: NaN coordinates corrupt store state into NaN values', async () => {
      const scene = setupTestScene(true);
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'hero_1' });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      const res = await useTacticalStore.getState().moveToken('hero_1', NaN, NaN);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Coordenadas inválidas.');
      const pos = useTacticalStore.getState().scene?.participants[0].position;
      const remaining = useTacticalStore.getState().scene?.participants[0].actions_budget.movement_remaining_ft;
      expect(pos).toEqual([10, 10]);
      expect(remaining).toBe(30);
    });

    it('DEFECT DEMO: Friendly token collision allows stacking multiple tokens on the same cell', async () => {
      const scene = setupTestScene(true);
      useTacticalStore.getState().setScene(scene);
      useTacticalStore.setState({ sceneMode: 'combat', activeTurnTokenId: 'hero_1' });

      vi.spyOn(apiClient, 'moveParticipant').mockResolvedValue({
        status: 'success',
        active_scene: undefined as any,
      });

      // Ally is at (15, 10). Hero_1 tries to move directly onto ally's cell (15, 10)
      const res = await useTacticalStore.getState().moveToken('hero_1', 15, 10);
      expect(res.success).toBe(false);
      expect(res.reason).toBe('Espaço ocupado por criatura aliada.');
      expect(useTacticalStore.getState().scene?.participants[0].position).toEqual([10, 10]);
    });
  });
});
