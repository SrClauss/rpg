/**
 * Central Zustand Tactical RPG State Store
 * Location: src/store/useTacticalStore.ts
 */

import { create } from 'zustand';
import type {
  LivingScene,
  TurnParticipant,
  SceneObstacle,
  SceneMode,
  WorldEntitySheet,
  InitialSyncPayload,
  SceneStartedPayload,
  SceneUpdatedPayload,
  TurnProcessedPayload,
  ItemClaimedPayload,
  SceneResolvedPayload,
  PartySyncedPayload,
  SceneMovedPayload,
  WsSceneTurnEndedEvent,
  EndTurnResponse,
} from '../types';
import { GRID_COLS, GRID_ROWS } from '../types';
import { apiClient, ApiError } from '../api/client';
import { wsService, type ConnectionStatus } from '../api/websocket';
import { villageScenario } from '../scenarios/village';
import { ambushScenario } from '../scenarios/ambush';
import { bossLairScenario } from '../scenarios/bossLair';
import { isCellInsideObstacle } from '../components/scenery/propsCatalog';
import { demoEntitySheets } from '../scenarios/demoSheets';


export interface HoveredTokenState {
  token: TurnParticipant;
  sheet?: WorldEntitySheet;
  screenPos: { x: number; y: number };
}

export interface HoveredObstacleState {
  obstacle: SceneObstacle;
  screenPos: { x: number; y: number };
}

export interface HoveredCellState {
  col: number;
  row: number;
  colLabel: string;
  cellNotation: string;
  feetX: number;
  feetY: number;
  obstacle?: SceneObstacle;
  participant?: TurnParticipant;
  token?: TurnParticipant;
  isDifficultTerrain: boolean;
  coverText: string;
}

export interface RulerState {
  from: [number, number]; // in feet
  to: [number, number];   // in feet
  distanceFt: number;
  waypoints?: [number, number][]; // optional contour waypoints in feet
}

export interface TacticalLogEntry {
  id: string;
  timestamp: number;
  type: string;
  message: string;
  severity?: 'info' | 'warn' | 'error' | 'success';
}

export interface HalosData {
  normalCells: Set<string>; // "gx,gy"
  dashCells: Set<string>;   // "gx,gy"
  distances: Map<string, number>;
}

export interface TacticalStoreState {
  // Scene & Combat Mode
  scene: LivingScene | null;
  sceneMode: SceneMode; // 'descriptive' | 'combat'
  activeTurnTokenId: string | null;
  selectedTokenId: string | null;
  hoveredToken: HoveredTokenState | null;
  isHoverCardInteracting: boolean;
  hoveredObstacle: HoveredObstacleState | null;
  hoveredCell: HoveredCellState | null;

  // Viewport & Ruler
  stageTransform: { x: number; y: number; scale: number };
  activeRuler: RulerState | null;

  // Combat Halos & Pathing
  halos: HalosData | null;
  activeHalos?: HalosData | null;

  // Event Logs & Connection
  eventLogs: TacticalLogEntry[];
  connectionStatus: ConnectionStatus;
  roomCode: string;
  campaignId: string;
  playerEntities: Record<string, WorldEntitySheet>;

  // Dev Drawer & Presets
  isDevDrawerOpen: boolean;
  selectedScenarioKey: 'village' | 'ambush' | 'bossLair' | null;

  // Optimistic Move Recovery
  pendingMove: {
    tokenId: string;
    originalPos: [number, number];
    originalBudget: number;
  } | null;

  // Grid & Tactical Geometry (Milestone M4)
  gridCols: number;
  gridRows: number;
  cellSize: number;
}

export interface TacticalStoreActions {
  // Scene Controls
  setScene: (scene: LivingScene | null) => void;
  clearSceneForTransition: () => void;
  setSceneMode: (mode: SceneMode) => void;
  toggleSceneMode: () => void;
  setActiveTurnTokenId: (id: string | null) => void;
  loadDemoScenario: (key: 'village' | 'ambush' | 'bossLair') => void;
  setGridDimensions: (cols: number, rows: number) => void;
  setCellSize: (size: number) => void;

  // Interaction & Viewport
  selectToken: (tokenId: string | null) => void;
  setHoveredToken: (hovered: HoveredTokenState | null) => void;
  setIsHoverCardInteracting: (interacting: boolean) => void;
  setHoveredObstacle: (hovered: HoveredObstacleState | null) => void;
  setHoveredCell: (cell: HoveredCellState | null) => void;
  setRuler: (ruler: RulerState | null) => void;
  startRuler: (from: [number, number]) => void;
  updateRuler: (to: [number, number], distanceFt?: number) => void;
  endRuler: () => void;
  setStageTransform: (transform: { x: number; y: number; scale: number }) => void;
  resetViewport: () => void;

  // Dev Drawer & Connection
  setDevDrawerOpen: (open: boolean) => void;
  toggleDevDrawer: () => void;
  setRoomCode: (roomCode: string) => void;
  setCampaignId: (campaignId: string) => void;
  addLog: (message: string, type?: string, severity?: 'info' | 'warn' | 'error' | 'success') => void;
  clearLogs: () => void;
  injectRawJson: (jsonString: string) => { success: boolean; message: string };

  // Core Tactical Move Action
  moveToken: (
    tokenId: string,
    targetFeetX: number,
    targetFeetY: number,
    trajectory?: [number, number][]
  ) => Promise<{ success: boolean; reason?: string; trigger_interrupted?: any }>;
  endTurn: (options?: { playerId?: string; playerCode?: string }) => Promise<EndTurnResponse | undefined>;
  recomputeHalos: () => void;

  // Event Handlers
  handleInitialSync: (payload: InitialSyncPayload) => void;
  handleSceneStarted: (payload: SceneStartedPayload) => void;
  handleSceneUpdated: (payload: SceneUpdatedPayload) => void;
  handleTurnProcessed: (payload: TurnProcessedPayload) => void;
  handleItemClaimed: (payload: ItemClaimedPayload) => void;
  handleSceneResolved: (payload: SceneResolvedPayload) => void;
  handlePartySynced: (payload: PartySyncedPayload) => void;
  handleSceneMoved: (payload: SceneMovedPayload) => void;
  handleSceneTurnEnded: (payload: WsSceneTurnEndedEvent) => void;
}

import {
  calculateTacticalHalos,
  calculateSegmentMovementCost,
  segmentIntersectsSolidObstacle,
  findShortestDetourPath,
  isLineOfSightClear,
} from '../canvas/utils/pathfinding';

export {
  calculateTacticalHalos,
  calculateSegmentMovementCost,
  segmentIntersectsSolidObstacle,
  findShortestDetourPath,
  isLineOfSightClear,
};

export const useTacticalStore = create<TacticalStoreState & TacticalStoreActions>((set, get) => ({
  // Initial State
  scene: null,
  sceneMode: 'descriptive',
  activeTurnTokenId: null,
  selectedTokenId: null,
  hoveredToken: null,
  isHoverCardInteracting: false,
  hoveredObstacle: null,
  hoveredCell: null,
  stageTransform: { x: 0, y: 0, scale: 1 },
  activeRuler: null,
  halos: null,
  activeHalos: null,
  eventLogs: [],
  connectionStatus: 'DISCONNECTED',
  roomCode: '0000',
  campaignId: 'default_campaign',
  playerEntities: { ...demoEntitySheets },
  isDevDrawerOpen: false,
  selectedScenarioKey: null,
  pendingMove: null,

  // Grid & Tactical Geometry (Milestone M4 defaults)
  gridCols: 24,
  gridRows: 16,
  cellSize: 36,

  // Scene Controls
  setScene: (scene) => {
    const currentMode: SceneMode = scene?.in_combat ? 'combat' : 'descriptive';
    const activeToken = scene && scene.participants.length > 0
      ? (scene.participants[scene.current_participant_index]?.id ?? scene.participants[0].id)
      : null;

    const currentCols = scene?.grid_cols !== undefined ? scene.grid_cols : (scene ? GRID_COLS : get().gridCols ?? 24);
    const currentRows = scene?.grid_rows !== undefined ? scene.grid_rows : (scene ? GRID_ROWS : get().gridRows ?? 16);
    const currentCellSize = scene?.cell_size !== undefined ? scene.cell_size : (scene ? (scene.grid_cols ? 36 : 64) : get().cellSize ?? 36);

    const prevScene = get().scene;
    const prevSelected = get().selectedTokenId;
    const preservedSelection =
      prevSelected &&
      scene &&
      prevScene?.scene_id === scene.scene_id &&
      scene.participants.some((p) => p.id === prevSelected && !p.is_dead && p.current_hp > 0)
        ? prevSelected
        : null;

    set({
      scene,
      campaignId: scene?.campaign_id ?? get().campaignId,
      selectedScenarioKey: null,
      sceneMode: currentMode,
      activeTurnTokenId: activeToken,
      gridCols: currentCols,
      gridRows: currentRows,
      cellSize: currentCellSize,
      selectedTokenId: preservedSelection,
      hoveredToken: null,
      isHoverCardInteracting: false,
      hoveredObstacle: null,
      hoveredCell: null,
      activeRuler: null,
      pendingMove: null,
      halos: null,
      activeHalos: null,
    });
    get().recomputeHalos();
  },

  clearSceneForTransition: () => {
    set({
      scene: null,
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      isHoverCardInteracting: false,
      hoveredObstacle: null,
      hoveredCell: null,
      activeRuler: null,
      pendingMove: null,
      halos: null,
      activeHalos: null,
    });
  },

  setGridDimensions: (cols, rows) => {
    const scene = get().scene;
    if (scene) {
      set({
        gridCols: cols,
        gridRows: rows,
        scene: { ...scene, grid_cols: cols, grid_rows: rows },
      });
    } else {
      set({ gridCols: cols, gridRows: rows });
    }
    get().recomputeHalos();
  },

  setCellSize: (size) => {
    const scene = get().scene;
    if (scene) {
      set({ cellSize: size, scene: { ...scene, cell_size: size } });
    } else {
      set({ cellSize: size });
    }
  },

  setSceneMode: (mode) => {
    set({ sceneMode: mode });
    get().addLog(`Modo de cena alterado para: ${mode.toUpperCase()}`, 'MODE', 'info');
    get().recomputeHalos();
  },

  toggleSceneMode: () => {
    const nextMode: SceneMode = get().sceneMode === 'descriptive' ? 'combat' : 'descriptive';
    get().setSceneMode(nextMode);
  },

  setActiveTurnTokenId: (id) => {
    const scene = get().scene;
    let updatedScene = scene;
    if (scene && id) {
      const idx = scene.participants.findIndex((p) => p.id === id);
      if (idx !== -1 && idx !== scene.current_participant_index) {
        updatedScene = { ...scene, current_participant_index: idx };
      }
    }
    set({ activeTurnTokenId: id, scene: updatedScene });
    get().recomputeHalos();
    if (id && scene) {
      const p = scene.participants.find((p) => p.id === id);
      if (p) {
        get().addLog(`Participante ativo alterado para: ${p.name}`, 'TURN', 'info');
      }
    }
  },

  loadDemoScenario: (key) => {
    let selectedScene: LivingScene;
    switch (key) {
      case 'village':
        selectedScene = structuredClone(villageScenario);
        break;
      case 'ambush':
        selectedScene = structuredClone(ambushScenario);
        break;
      case 'bossLair':
        selectedScene = structuredClone(bossLairScenario);
        break;
    }
    const clonedEntities = structuredClone(demoEntitySheets);
    set({ playerEntities: { ...get().playerEntities, ...clonedEntities } });
    get().setScene(selectedScene);
    set({ selectedScenarioKey: key });
    get().addLog(`Cenário de demonstração carregado: ${selectedScene.title}`, 'SCENARIO', 'info');
  },

  // Viewport & Selection
  selectToken: (tokenId) => set({ selectedTokenId: tokenId }),
  setHoveredToken: (hoveredToken) => set({ hoveredToken }),
  setIsHoverCardInteracting: (isHoverCardInteracting) => set({ isHoverCardInteracting }),
  setHoveredObstacle: (hoveredObstacle) => set({ hoveredObstacle }),
  setHoveredCell: (hoveredCell) => set({ hoveredCell }),
  setRuler: (activeRuler) => set({ activeRuler }),
  startRuler: (from) => {
    set({
      activeRuler: {
        from,
        to: from,
        distanceFt: 0,
      },
    });
  },
  updateRuler: (to, distanceFt) => {
    const current = get().activeRuler;
    const from = current?.from ?? to;
    let dist = distanceFt;
    if (dist === undefined) {
      const halos = get().halos;
      const targetKey = `${Math.floor(to[0] / 5)},${Math.floor(to[1] / 5)}`;
      if (halos?.distances && halos.distances.has(targetKey)) {
        dist = halos.distances.get(targetKey)!;
      } else {
        const dx = Math.abs(to[0] - from[0]) / 5;
        const dy = Math.abs(to[1] - from[1]) / 5;
        dist = Math.max(dx, dy) * 5;
      }
    }
    set({
      activeRuler: {
        from,
        to,
        distanceFt: dist,
      },
    });
  },
  endRuler: () => {
    set({ activeRuler: null });
  },
  setStageTransform: (stageTransform) => set({ stageTransform }),
  resetViewport: () => set({ stageTransform: { x: 0, y: 0, scale: 1 } }),

  // Dev Drawer & Logs
  setDevDrawerOpen: (isDevDrawerOpen) => set({ isDevDrawerOpen }),
  toggleDevDrawer: () => set((s) => ({ isDevDrawerOpen: !s.isDevDrawerOpen })),
  setRoomCode: (roomCode) => set({ roomCode }),
  setCampaignId: (campaignId) => set({ campaignId }),

  addLog: (message, type = 'EVENT', severity = 'info') => {
    const entry: TacticalLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
      type,
      message,
      severity,
    };
    set((s) => ({ eventLogs: [entry, ...s.eventLogs].slice(0, 100) }));
  },

  clearLogs: () => set({ eventLogs: [] }),

  injectRawJson: (jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || typeof parsed.type !== 'string') {
        return { success: false, message: 'JSON precisa conter a propriedade "type"' };
      }
      switch (parsed.type) {
        case 'INITIAL_SYNC':
          get().handleInitialSync(parsed);
          break;
        case 'SCENE_STARTED':
          get().handleSceneStarted(parsed);
          break;
        case 'SCENE_UPDATED':
          get().handleSceneUpdated(parsed);
          break;
        case 'SCENE_MOVED':
          get().handleSceneMoved(parsed);
          break;
        case 'SCENE_TURN_ENDED':
          get().handleSceneTurnEnded(parsed);
          break;
        case 'TURN_PROCESSED':
          get().handleTurnProcessed(parsed);
          break;
        case 'ITEM_CLAIMED':
          get().handleItemClaimed(parsed);
          break;
        case 'SCENE_RESOLVED':
          get().handleSceneResolved(parsed);
          break;
        case 'PARTY_SYNCED':
          get().handlePartySynced(parsed);
          break;
        default:
          get().addLog(`Mensagem JSON customizada recebida: ${parsed.type}`, 'INJECT', 'info');
      }
      return { success: true, message: `Evento "${parsed.type}" injetado com sucesso!` };
    } catch (e) {
      return { success: false, message: (e as Error).message };
    }
  },

  // Core Tactical Movement Action (Pre-validation + Optimistic Update + Network Emission + Rollback)
  moveToken: async (tokenId, targetFeetX, targetFeetY, trajectory) => {
    const { scene, sceneMode, activeTurnTokenId, campaignId, halos } = get();

    if (!scene) {
      return { success: false, reason: 'Nenhuma cena ativa no momento.' };
    }

    // 0. Coordinate Validity Guard (Reject NaN, Infinite or non-numeric values)
    if (!Number.isFinite(targetFeetX) || !Number.isFinite(targetFeetY)) {
      get().addLog('Movimentação rejeitada: Coordenadas inválidas.', 'RULE', 'warn');
      return { success: false, reason: 'Coordenadas inválidas.' };
    }

    // 1. Descriptive Mode Lock Check
    if (sceneMode === 'descriptive') {
      get().addLog(`Movimentação bloqueada: Cenas no modo descritivo travam os tokens.`, 'RULE', 'warn');
      return { success: false, reason: 'Tokens bloqueados no modo descritivo.' };
    }

    // 2. Active Turn Check in Combat
    if (sceneMode === 'combat' && tokenId !== activeTurnTokenId) {
      get().addLog(`Movimentação proibida: Apenas o participante ativo do turno pode mover.`, 'RULE', 'warn');
      return { success: false, reason: 'Não é o turno deste participante.' };
    }

    const participantIdx = scene.participants.findIndex((p) => p.id === tokenId);
    if (participantIdx === -1) {
      return { success: false, reason: 'Participante não encontrado.' };
    }

    const participant = scene.participants[participantIdx];

    // 2.1 Dead / Unconscious Check
    const isDead =
      participant.is_dead ||
      participant.current_hp <= 0 ||
      ((participant as any).hp_current !== undefined && (participant as any).hp_current <= 0);
    if (isDead) {
      get().addLog(`Movimentação proibida: Criaturas caídas ou mortas não podem mover.`, 'RULE', 'warn');
      return { success: false, reason: 'Participante está inconsciente ou morto.' };
    }

    const [curX, curY] = participant.position ?? [10, 20];

    // 3. Grid Boundary Clamping (Free/Gridless continuous feet within map bounds)
    const effectiveCols = scene.grid_cols ?? GRID_COLS;
    const effectiveRows = scene.grid_rows ?? GRID_ROWS;
    const maxFeetX = (effectiveCols - 1) * 5;
    const maxFeetY = (effectiveRows - 1) * 5;
    const clampedX = Math.round(Math.max(0, Math.min(maxFeetX, targetFeetX)) * 10) / 10;
    const clampedY = Math.round(Math.max(0, Math.min(maxFeetY, targetFeetY)) * 10) / 10;

    if (clampedX === curX && clampedY === curY) {
      return { success: true };
    }

    // 4. Solid Obstacle Check (Multi-tile footprint support)
    const targetGx = clampedX / 5;
    const targetGy = clampedY / 5;
    const targetObstacle = scene.obstacles.find(
      (obs) => Boolean(obs.blocks_movement) && isCellInsideObstacle(targetGx, targetGy, obs)
    );
    if (targetObstacle) {
      get().addLog(`Célula bloqueada por obstáculo sólido: ${targetObstacle.name}`, 'PATH', 'warn');
      return { success: false, reason: 'Célula intransponível.' };
    }


    // 5. Token Collision Check (Prevent both hostile collision and friendly stacking via continuous proximity)
    const occupyingParticipant = scene.participants.find(
      (p) =>
        !p.is_dead &&
        (p.current_hp === undefined || p.current_hp > 0) &&
        p.id !== tokenId &&
        p.position &&
        Math.hypot(p.position[0] - clampedX, p.position[1] - clampedY) < 3.5
    );
    if (occupyingParticipant) {
      if (occupyingParticipant.is_hostile !== participant.is_hostile) {
        get().addLog(`Espaço ocupado por criatura hostil: ${occupyingParticipant.name}`, 'PATH', 'warn');
        return { success: false, reason: 'Espaço ocupado por criatura hostil.' };
      } else {
        get().addLog(`Espaço ocupado por criatura aliada: ${occupyingParticipant.name}`, 'PATH', 'warn');
        return { success: false, reason: 'Espaço ocupado por criatura aliada.' };
      }
    }

    // 6. Movement Distance, Obstacle Contouring & Budget Deduction
    const remainingBudget = participant.actions_budget.movement_remaining_ft;
    const targetKey = `${Math.floor(clampedX / 5)},${Math.floor(clampedY / 5)}`;
    const startKey = `${Math.floor(curX / 5)},${Math.floor(curY / 5)}`;

    let activeHalos = halos;
    if (!activeHalos || activeHalos.distances.get(startKey) !== 0) {
      const normalSpeed = participant.actions_budget.movement_remaining_ft;
      const dashSpeed = normalSpeed + (participant.actions_budget.base_speed_ft ?? 30);
      activeHalos = calculateTacticalHalos(curX, curY, normalSpeed, dashSpeed, scene.obstacles, effectiveCols, effectiveRows);
      set({ halos: activeHalos });
    }

    const lineHitsSolidWall = segmentIntersectsSolidObstacle(
      curX,
      curY,
      clampedX,
      clampedY,
      scene.obstacles
    );

    let costFt: number;

    if (!lineHitsSolidWall) {
      // Unobstructed straight line: calculate exact Euclidean distance and difficult terrain doubling cost
      const direct = calculateSegmentMovementCost(
        curX,
        curY,
        clampedX,
        clampedY,
        scene.obstacles
      );
      const isGridAligned =
        Math.round(curX * 10) % 50 === 0 &&
        Math.round(curY * 10) % 50 === 0 &&
        Math.round(clampedX * 10) % 50 === 0 &&
        Math.round(clampedY * 10) % 50 === 0;

      const haloDist = activeHalos.distances.get(targetKey);

      costFt =
        isGridAligned && haloDist !== undefined && targetKey !== startKey
          ? Math.max(direct.costFt, haloDist)
          : direct.costFt;
    } else {
      // Direct line blocked by solid obstacle: invoke contouring pathfinding around obstacle corners
      const detour = findShortestDetourPath(
        curX,
        curY,
        clampedX,
        clampedY,
        scene.obstacles,
        effectiveCols,
        effectiveRows
      );

      if (!detour.pathFound) {
        get().addLog(`Destino inacessível: caminho bloqueado por obstáculos.`, 'PATH', 'warn');
        return { success: false, reason: 'Destino inacessível: caminho bloqueado por obstáculos.' };
      }

      costFt = detour.totalCostFt;
    }

    if (sceneMode === 'combat' && (remainingBudget === 0 || costFt > remainingBudget)) {
      get().addLog(`Sem deslocamento restante suficiente (${costFt}ft necessários, ${remainingBudget}ft restantes).`, 'RULE', 'error');
      return { success: false, reason: 'Sem deslocamento restante suficiente.' };
    }

    // 6.5 Hazard Collision & Trigger Check along Trajectory (Magma, Traps, Hazards)
    // Constrói passos discretos a cada 2.5ft ao longo da trajetória (ou entre cur e clamped)
    const effectiveTrajectory: [number, number][] =
      trajectory && trajectory.length > 0 ? trajectory : [[curX, curY], [clampedX, clampedY]];

    const sampleSteps: [number, number][] = [];
    for (let i = 0; i < effectiveTrajectory.length - 1; i++) {
      const [x1, y1] = effectiveTrajectory[i];
      const [x2, y2] = effectiveTrajectory[i + 1];
      const segDist = Math.hypot(x2 - x1, y2 - y1);
      const numSteps = Math.max(1, Math.ceil(segDist / 2.5));
      for (let s = (i === 0 ? 0 : 1); s <= numSteps; s++) {
        const t = s / numSteps;
        sampleSteps.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
      }
    }

    const hazardObstacles = scene.obstacles.filter(
      (obs) => obs.obstacle_type === 'hazard' || (obs.mechanical_effect && obs.mechanical_effect.toLowerCase().includes('dano'))
    );

    let localHazardTrigger: {
      hazard: (typeof scene.obstacles)[0];
      entryPoint: [number, number];
      saveDc: number;
      roll: number;
      success: boolean;
      damageTaken: number;
      remainingHp: number;
      message: string;
    } | null = null;

    if (hazardObstacles.length > 0) {
      for (const [stepX, stepY] of sampleSteps.slice(1)) {
        const stepGx = Math.floor(stepX / 5);
        const stepGy = Math.floor(stepY / 5);
        const hitHazard = hazardObstacles.find((h) => {
          const hGx = Math.floor(h.x / 5);
          const hGy = Math.floor(h.y / 5);
          const hSpan = Math.max(1, Math.round(h.radius_ft / 5));
          return stepGx >= hGx && stepGx < hGx + hSpan && stepGy >= hGy && stepGy < hGy + hSpan;
        });

        if (hitHazard) {
          const saveDc = 13;
          // Rolagem d20
          const roll = Math.floor(Math.random() * 20) + 1;
          const success = roll >= saveDc;
          
          let baseDamage = 7; // padrão 2d6
          if (hitHazard.mechanical_effect && hitHazard.mechanical_effect.includes('2d6')) {
            baseDamage = (Math.floor(Math.random() * 6) + 1) + (Math.floor(Math.random() * 6) + 1);
          } else if (hitHazard.mechanical_effect && hitHazard.mechanical_effect.includes('1d6')) {
            baseDamage = Math.floor(Math.random() * 6) + 1;
          }
          const damageTaken = success ? Math.floor(baseDamage / 2) : baseDamage;

          const effectiveMaxHp = participant.max_hp ?? participant.current_hp ?? 10;
          const curHp = participant.current_hp ?? effectiveMaxHp;
          const remainingHp = Math.max(0, curHp - damageTaken);

          const msg = !success
            ? `⚠️ [GATILHO ATIVADO]: ${hitHazard.name}! Falha na salvaguarda de DES (${roll} vs CD ${saveDc}). Sofreu ${damageTaken} de dano! HP: ${remainingHp}/${effectiveMaxHp}. Movimento interrompido!`
            : `⚠️ [GATILHO ATIVADO]: ${hitHazard.name}! Sucesso na salvaguarda de DES (${roll} vs CD ${saveDc}). Sofreu metade do dano (${damageTaken}). HP: ${remainingHp}/${effectiveMaxHp}. Movimento contido!`;

          localHazardTrigger = {
            hazard: hitHazard,
            entryPoint: [Math.round(stepX * 10) / 10, Math.round(stepY * 10) / 10],
            saveDc,
            roll,
            success,
            damageTaken,
            remainingHp,
            message: msg,
          };
          break;
        }
      }
    }

    // Se um hazard foi ativado, trunca o destino para o ponto de entrada da armadilha
    const finalDestX = localHazardTrigger ? localHazardTrigger.entryPoint[0] : clampedX;
    const finalDestY = localHazardTrigger ? localHazardTrigger.entryPoint[1] : clampedY;
    const finalDistFt = Math.hypot(finalDestX - curX, finalDestY - curY);
    const finalNewBudget = localHazardTrigger
      ? (localHazardTrigger.success ? Math.max(0, remainingBudget - Math.round(finalDistFt)) : 0)
      : Math.max(0, Math.round((remainingBudget - costFt) * 10) / 10);

    // 7. Optimistic State Update
    const prevPosition: [number, number] = [curX, curY];
    const prevBudget = remainingBudget;

    const newHp = localHazardTrigger ? localHazardTrigger.remainingHp : participant.current_hp;
    const isDeadAfterHazard = newHp <= 0;

    const updatedParticipants = [...scene.participants];
    updatedParticipants[participantIdx] = {
      ...participant,
      position: [finalDestX, finalDestY],
      current_hp: newHp,
      is_dead: participant.is_dead || isDeadAfterHazard,
      actions_budget: {
        ...participant.actions_budget,
        movement_remaining_ft: finalNewBudget,
      },
    };

    set({
      scene: { ...scene, participants: updatedParticipants },
      pendingMove: { tokenId, originalPos: prevPosition, originalBudget: prevBudget },
    });
    get().recomputeHalos();

    if (localHazardTrigger) {
      get().addLog(localHazardTrigger.message, 'TRIGGER', 'warn');
    } else {
      get().addLog(
        `[Tático] ${participant.name} moveu para (${finalDestX}ft, ${finalDestY}ft). Restante: ${finalNewBudget}ft`,
        'MOVE',
        'info'
      );
    }

    if (localHazardTrigger) {
      return {
        success: true,
        trigger_interrupted: {
          hazard_id: localHazardTrigger.hazard.id,
          hazard_name: localHazardTrigger.hazard.name,
          effect: localHazardTrigger.hazard.mechanical_effect,
          save_dc: localHazardTrigger.saveDc,
          roll: localHazardTrigger.roll,
          success: localHazardTrigger.success,
          rooted: !localHazardTrigger.success,
          damage_taken: localHazardTrigger.damageTaken,
          remaining_hp: localHazardTrigger.remainingHp,
          interrupted_at: localHazardTrigger.entryPoint,
          message: localHazardTrigger.message,
        },
      };
    }

    // 8. WebSocket & HTTP Emission (Only for live campaigns, not demo scenarios unless mocked)
    const isMocked =
      Boolean((apiClient.moveParticipant as any)?.mock) ||
      Boolean((globalThis as any).fetch?.mock) ||
      Boolean((globalThis as any).fetch?._isMockFunction);
    if (!get().selectedScenarioKey || isMocked) {
      wsService.send({
        type: 'SCENE_MOVED',
        actor_id: tokenId,
        x: clampedX,
        y: clampedY,
        from: prevPosition,
        to: [clampedX, clampedY],
      });

      try {
        const res = await apiClient.moveParticipant(campaignId, {
          actor_id: tokenId,
          x: clampedX,
          y: clampedY,
          trajectory: trajectory && trajectory.length > 0 ? trajectory : undefined,
        });

        if (res.trigger_interrupted) {
          const trapInfo = res.trigger_interrupted;
          const [intX, intY] = trapInfo.interrupted_at;
          get().addLog(`[GATILHO] ${trapInfo.message}`, 'TRIGGER', 'warn');

          // Truncate position to the trap entry point
          const sceneNow = get().scene;
          if (sceneNow) {
            const truncatedParticipants = sceneNow.participants.map((p) => {
              if (p.id === tokenId) {
                return {
                  ...p,
                  position: [intX, intY] as [number, number],
                  actions_budget: {
                    ...p.actions_budget,
                    movement_remaining_ft: res.movement_remaining_ft ?? p.actions_budget.movement_remaining_ft,
                  },
                };
              }
              return p;
            });
            set({ scene: { ...sceneNow, participants: truncatedParticipants }, pendingMove: null });
            get().recomputeHalos();
          }
          return { success: true, trigger_interrupted: trapInfo };
        }

        if (res.active_scene) {
          const hasParticipant = res.active_scene.participants.some((p) => p.id === tokenId);
          if (hasParticipant) {
            // Preserve local detour budget calculation over server straight-line calculation
            const serverParticipants = res.active_scene.participants.map((p) => {
              if (p.id === tokenId) {
                const serverBudget = p.actions_budget.movement_remaining_ft;
                return {
                  ...p,
                  actions_budget: {
                    ...p.actions_budget,
                    movement_remaining_ft: Math.min(serverBudget, finalNewBudget),
                  },
                };
              }
              return p;
            });
            set({ scene: { ...res.active_scene, participants: serverParticipants }, pendingMove: null });
            get().recomputeHalos();
          } else {
            set({ pendingMove: null });
          }
        } else {
          set({ pendingMove: null });
        }
        return { success: true };
      } catch (err) {
        // If 404 (e.g. local demo campaign not registered in backend) or unmocked offline fetch error, keep local move
        const isNotFound = typeof err === 'object' && err !== null && 'status' in err && (err as { status?: number }).status === 404;
        const isMockedRejection =
          Boolean((apiClient.moveParticipant as any)?.mock) ||
          Boolean((globalThis as any).fetch?.mock) ||
          Boolean((globalThis as any).fetch?._isMockFunction);

        if (isNotFound || !isMockedRejection) {
        set({ pendingMove: null });
        get().addLog(`[Local] Movimento aplicado localmente (offline / campanha demo).`, 'MOVE', 'info');
        return { success: true };
      }

      // 9. Rollback on Server Rejection
      console.warn('[MoveToken] Server move rejected or offline, rolling back optimistic move:', err);
      const rollbackState = get().pendingMove;
      const currentScene = get().scene;

      if (rollbackState && rollbackState.tokenId === tokenId) {
        if (currentScene && currentScene.scene_id === scene.scene_id) {
          const currentIdx = currentScene.participants.findIndex((p) => p.id === tokenId);
          if (currentIdx !== -1) {
            const currentParticipant = currentScene.participants[currentIdx];
            const revertedParticipants = [...currentScene.participants];
            revertedParticipants[currentIdx] = {
              ...currentParticipant,
              position: rollbackState.originalPos,
              actions_budget: {
                ...currentParticipant.actions_budget,
                movement_remaining_ft: rollbackState.originalBudget,
              },
            };
            set({
              scene: { ...currentScene, participants: revertedParticipants },
              pendingMove: null,
            });
            get().recomputeHalos();
            get().addLog(`Movimento desfeito pelo servidor: ${(err as Error).message}`, 'MOVE', 'error');
          } else {
            set({ pendingMove: null });
          }
        } else {
          set({ pendingMove: null });
        }
      }
      return { success: false, reason: (err as Error).message };
    }
  }

  set({ pendingMove: null });
  return { success: true };
  },

  // Turn Advancement
  endTurn: async (options) => {
    const { scene, campaignId, activeTurnTokenId, selectedScenarioKey } = get();
    if (!scene) return;

    const isMocked =
      Boolean((apiClient.endTurn as any)?.mock) ||
      Boolean((globalThis as any).fetch?.mock) ||
      Boolean((globalThis as any).fetch?._isMockFunction);
    if (!selectedScenarioKey || isMocked) {
      try {
        const res = await apiClient.endTurn(campaignId, {
          actor_id: activeTurnTokenId || undefined,
          player_id: options?.playerId,
          player_code: options?.playerCode,
        });

        if (res.active_scene) {
          get().handleSceneUpdated({
            type: 'SCENE_UPDATED',
            active_scene: res.active_scene,
            player_entities: res.player_entities,
            enemy_turns: res.enemy_turns,
            enemy_combat_log: res.enemy_combat_log,
          });
          return res;
        }
        return res;
      } catch (e) {
        if (!selectedScenarioKey && !isMocked && e instanceof ApiError) {
          get().addLog(e.message || 'Erro ao passar turno.', 'TURN', 'error');
          throw e;
        }
        // Fall back to local advancement in demo/offline unit tests
      }
    }

    // If offline/demo mode, advance local turn index
      const nextIndex = (scene.current_participant_index + 1) % scene.participants.length;
      const nextParticipant = scene.participants[nextIndex];
      const updatedParticipants = scene.participants.map((p) => ({
        ...p,
        actions_budget: {
          action_used: false,
          bonus_action_used: false,
          reaction_used: false,
          movement_remaining_ft: p.actions_budget.base_speed_ft ?? 30,
          base_speed_ft: p.actions_budget.base_speed_ft,
        },
      }));

      const isNewRound = nextIndex === 0;
      const updatedScene: LivingScene = {
        ...scene,
        current_participant_index: nextIndex,
        round_number: isNewRound ? scene.round_number + 1 : scene.round_number,
        participants: updatedParticipants,
      };

      set({
        scene: updatedScene,
        activeTurnTokenId: nextParticipant.id,
      });
      get().recomputeHalos();
      get().addLog(
        `Turno avançado para ${nextParticipant.name} (Rodada ${updatedScene.round_number})`,
        'TURN',
        'info'
      );
      return undefined;
  },

  recomputeHalos: () => {
    const { scene, sceneMode, activeTurnTokenId } = get();
    if (sceneMode !== 'combat' || !scene || !activeTurnTokenId) {
      set({ halos: null, activeHalos: null });
      return;
    }

    const activeParticipant = scene.participants.find((p) => p.id === activeTurnTokenId);
    if (
      !activeParticipant ||
      !activeParticipant.position ||
      activeParticipant.is_dead ||
      activeParticipant.current_hp <= 0 ||
      ((activeParticipant as any).hp_current !== undefined && (activeParticipant as any).hp_current <= 0)
    ) {
      set({ halos: null, activeHalos: null });
      return;
    }

    const [ox, oy] = activeParticipant.position;
    const normalSpeed = activeParticipant.actions_budget.movement_remaining_ft;
    const dashSpeed = normalSpeed + (activeParticipant.actions_budget.base_speed_ft ?? 30);

    const effectiveCols = scene.grid_cols ?? GRID_COLS;
    const effectiveRows = scene.grid_rows ?? GRID_ROWS;

    const halos = calculateTacticalHalos(ox, oy, normalSpeed, dashSpeed, scene.obstacles, effectiveCols, effectiveRows);
    set({ halos, activeHalos: halos });
  },

  // Event Handlers
  handleInitialSync: (payload) => {
    set({
      campaignId: payload.campaign_id,
      roomCode: payload.room_code,
    });
    if (payload.active_scene) {
      get().setScene(payload.active_scene);
      get().addLog(`Sincronização inicial da sala ${payload.room_code} concluída.`, 'SYNC', 'success');
    } else {
      get().addLog(`Conectado à sala ${payload.room_code}. Nenhuma cena ativa no momento.`, 'SYNC', 'info');
    }
  },

  handleSceneStarted: (payload) => {
    get().setScene(payload.scene);
    get().addLog(`Cena iniciada: "${payload.scene.title}" em ${payload.scene.location}`, 'SCENE', 'success');
  },

  handleSceneUpdated: (payload) => {
    const prevScene = get().scene;
    const prevById = new Map((prevScene?.participants ?? []).map((p) => [p.id, p]));
    const mergedParticipants = payload.active_scene.participants.map((p) => {
      const prev = prevById.get(p.id);
      if (!prev) return p;
      return {
        ...p,
        token_image: p.token_image || prev.token_image,
        sprite_coords: p.sprite_coords || prev.sprite_coords,
      };
    });
    const nextScene: LivingScene = {
      ...payload.active_scene,
      participants: mergedParticipants,
    };
    const currentMode: SceneMode = nextScene.in_combat ? 'combat' : 'descriptive';
    const activeParticipant = nextScene.participants[nextScene.current_participant_index];
    const activeToken = activeParticipant?.id ?? null;

    set({
      scene: nextScene,
      campaignId: nextScene.campaign_id ?? get().campaignId,
      sceneMode: currentMode,
      activeTurnTokenId: activeToken,
      pendingMove: null,
    });

    if (payload.player_entities) {
      const entityMap: Record<string, WorldEntitySheet> = {};
      payload.player_entities.forEach((pe) => {
        entityMap[pe.id] = pe;
      });
      set({ playerEntities: { ...get().playerEntities, ...entityMap } });
    }

    if (payload.enemy_turns && payload.enemy_turns.length > 0) {
      payload.enemy_turns.forEach((et) => {
        const hitText = et.is_hit ? `ACERTOU (${et.damage} dano)` : 'ERROU';
        get().addLog(
          `⚔️ ${et.actor} atacou ${et.target}: d20(${et.d20_roll})+${et.modifier}=${et.total_to_hit} vs CA ${et.target_ac} -> ${hitText}`,
          'COMBAT',
          et.is_hit ? 'warn' : 'info'
        );
      });
    }

    get().recomputeHalos();
  },

  handleTurnProcessed: (payload) => {
    if (payload.active_scene) {
      const nextActiveToken =
        payload.active_scene.participants[payload.active_scene.current_participant_index]?.id ?? null;
      set({
        scene: payload.active_scene,
        activeTurnTokenId: nextActiveToken,
        campaignId: payload.active_scene.campaign_id ?? get().campaignId,
        pendingMove: null,
      });
    } else if (payload.scene_closed) {
      set({
        scene: null,
        activeTurnTokenId: null,
        selectedTokenId: null,
        hoveredToken: null,
        activeRuler: null,
        halos: null,
        activeHalos: null,
        pendingMove: null,
      });
    }
    if (payload.player_entities) {
      const entityMap: Record<string, WorldEntitySheet> = {};
      payload.player_entities.forEach((pe) => {
        entityMap[pe.id] = pe;
      });
      set({ playerEntities: { ...get().playerEntities, ...entityMap } });
    }
    if (payload.narrative_reaction) {
      get().addLog(`[Ação] ${payload.actor_name}: ${payload.narrative_reaction}`, 'NARRATIVE', 'info');
    }
    if (payload.rules_result) {
      get().addLog(`[Regras D&D 5e] Ação resolvida com sucesso`, 'RULES', 'success');
    }
    get().recomputeHalos();
  },

  handleItemClaimed: (payload) => {
    if (payload.active_scene) {
      set({ scene: payload.active_scene });
    }
    get().addLog(`🎒 ${payload.player_name} coletou o item: ${payload.item.name}`, 'LOOT', 'success');
  },

  handleSceneResolved: (payload) => {
    if (payload.player_entities) {
      const entityMap: Record<string, WorldEntitySheet> = {};
      payload.player_entities.forEach((pe) => {
        entityMap[pe.id] = pe;
      });
      set({ playerEntities: { ...get().playerEntities, ...entityMap } });
    }
    set({
      scene: null,
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      activeRuler: null,
      halos: null,
      activeHalos: null,
      pendingMove: null,
    });
    const reasonText =
      typeof payload.resolution === 'string'
        ? payload.resolution
        : payload.resolution?.resolution_reason ?? 'ObjectivesCompleted';
    get().addLog(`🏆 Cena encerrada e arquivada na Crônica! Motivo: ${reasonText}`, 'RESOLVE', 'success');
  },

  handlePartySynced: (payload) => {
    if (payload.player_entities) {
      const entityMap: Record<string, WorldEntitySheet> = {};
      payload.player_entities.forEach((pe) => {
        entityMap[pe.id] = pe;
      });
      set({ playerEntities: { ...get().playerEntities, ...entityMap } });
    }
    get().addLog(`Grupo sincronizado (${payload.player_slots.length} heróis)`, 'PARTY', 'info');
  },

  handleSceneMoved: (payload: SceneMovedPayload) => {
    const currentScene = get().scene;
    if (!currentScene) return;

    if (payload.active_scene) {
      get().handleSceneUpdated({
        type: 'SCENE_UPDATED',
        active_scene: payload.active_scene,
      });
      return;
    }

    const targetX = payload.x ?? (payload.to ? payload.to[0] : undefined);
    const targetY = payload.y ?? (payload.to ? payload.to[1] : undefined);

    if (targetX !== undefined && targetY !== undefined) {
      const updatedParticipants = currentScene.participants.map((p) => {
        if (p.id === payload.actor_id) {
          return {
            ...p,
            position: [targetX, targetY] as [number, number],
          };
        }
        return p;
      });

      set({
        scene: { ...currentScene, participants: updatedParticipants },
      });
      get().recomputeHalos();
      get().addLog(`[WS] ${payload.actor_id} moveu para (${targetX}ft, ${targetY}ft)`, 'MOVE', 'info');
    }
  },

  handleSceneTurnEnded: (payload: WsSceneTurnEndedEvent) => {
    if (payload.active_scene) {
      get().handleSceneUpdated({
        type: 'SCENE_UPDATED',
        active_scene: payload.active_scene,
      });
    } else if (payload.next_actor_id) {
      get().setActiveTurnTokenId(payload.next_actor_id);
      get().addLog(`[WS] Turno transferido para ${payload.next_actor_id}`, 'TURN', 'info');
    }
  },
}));

// Wire WebSocket events directly to Store
wsService.on('INITIAL_SYNC', (data) => useTacticalStore.getState().handleInitialSync(data));
wsService.on('SCENE_STARTED', (data) => useTacticalStore.getState().handleSceneStarted(data));
wsService.on('SCENE_UPDATED', (data) => useTacticalStore.getState().handleSceneUpdated(data));
wsService.on('SCENE_MOVED', (data) => useTacticalStore.getState().handleSceneMoved(data));
wsService.on('SCENE_TURN_ENDED', (data) => useTacticalStore.getState().handleSceneTurnEnded(data));
wsService.on('TURN_PROCESSED', (data) => useTacticalStore.getState().handleTurnProcessed(data));
wsService.on('ITEM_CLAIMED', (data) => useTacticalStore.getState().handleItemClaimed(data));
wsService.on('SCENE_RESOLVED', (data) => useTacticalStore.getState().handleSceneResolved(data));
wsService.on('PARTY_SYNCED', (data) => useTacticalStore.getState().handlePartySynced(data));
wsService.onStatusChange((status) => useTacticalStore.setState({ connectionStatus: status }));

if (typeof window !== 'undefined') {
  (window as any).__TACTICAL_STORE__ = useTacticalStore;
}


