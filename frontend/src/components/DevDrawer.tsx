/**
 * DevDrawer.tsx
 * High-Performance Collapsible Slide-Over Dev Drawer & Scenario Simulator.
 * Location: src/components/DevDrawer.tsx
 *
 * Requirements Met:
 * 1. Collapsible slide-over drawer with floating toggle button and smooth transitions.
 * 2. Interactive mode toggle: 'descriptive' (locked tokens) <-> 'combat' (active player drag, halos, ruler).
 * 3. Turn advancement: 'Próximo Turno' button advancing initiative order & resetting movement budget.
 * 4. Active participant picker: selector/list to switch active turn token with single-letter initial badges.
 * 5. Raw JSON event injector: textarea with template selector (INITIAL_SYNC, SCENE_STARTED, SCENE_MOVED, SCENE_TURN_ENDED, TURN_PROCESSED), live validation, and store dispatch.
 * 6. Scenario loader buttons for the 3 demo scenarios (Peaceful Village, Forest Ambush, Boss Lair).
 * 7. Event log viewer showing recent store/network logs with filters, copy, and clear.
 */

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  SlidersHorizontal,
  X,
  Swords,
  Eye,
  Play,
  Heart,
  Shield,
  Footprints,
  Terminal,
  FileCode,
  Copy,
  Check,
  RotateCcw,
  Crosshair,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Trees,
  Home,
  Skull,
  Radio,
  Zap,
  User,
} from 'lucide-react';
import { useTacticalStore } from '../store/useTacticalStore';

export interface DevDrawerProps {
  className?: string;
  isOpen?: boolean;
  onClose?: () => void;
  onResetView?: () => void;
  onCenterOnActiveToken?: () => void;
}

type DevDrawerTab = 'controls' | 'injector' | 'logs';

export const JSON_TEMPLATES: Record<
  string,
  { label: string; description: string; template: Record<string, unknown> }
> = {
  INITIAL_SYNC: {
    label: 'INITIAL_SYNC (Sincronização de Sala & Heróis)',
    description: 'Envia dados da sala, slots multiplayer e cena ativa.',
    template: {
      type: 'INITIAL_SYNC',
      campaign_id: 'campaign_alpha',
      room_code: 'DEV-01',
      player_slots: [
        {
          player_number: 1,
          player_id: 'hero_valeros',
          player_name: 'Valeros, o Guardião',
          class_name: 'Paladin',
          player_code: 'VAL1',
          is_host: true,
        },
        {
          player_number: 2,
          player_id: 'hero_lyra',
          player_name: 'Lyra Cantassol',
          class_name: 'Bard',
          player_code: 'LYR2',
          is_host: false,
        },
      ],
      active_scene: null,
    },
  },
  SCENE_STARTED: {
    label: 'SCENE_STARTED (Início de Nova Cena)',
    description: 'Inicia uma nova cena tática com objetivos, bioma e participantes.',
    template: {
      type: 'SCENE_STARTED',
      scene: {
        scene_id: 'scene_catacombs_01',
        campaign_id: 'campaign_alpha',
        title: 'Cripta dos Ancestrais Esquecidos',
        location: 'Catacumbas Subterrâneas - Ala Leste',
        chapter: 2,
        is_active: true,
        in_combat: true,
        biome: 'dungeon',
        round_number: 1,
        current_participant_index: 0,
        opening_narration:
          'Vozes espectrais murmuram atrás das lápides arruinadas enquanto esqueletos empunham armas enferrujadas!',
        objectives: [
          {
            id: 'obj_1',
            description: 'Destruir os esqueletos guardiões do sarcófago.',
            completed: false,
          },
        ],
        participants: [
          {
            id: 'hero_valeros',
            name: 'Valeros, o Guardião',
            is_player: true,
            is_hostile: false,
            initiative: 16,
            current_hp: 28,
            max_hp: 28,
            armor_class: 18,
            is_dead: false,
            position: [20, 20],
            token_role: 'Paladin',
            level_or_cr: 'Nível 3',
            sprite_coords: { row: 0, col: 0 },
            actions_budget: {
              action_used: false,
              bonus_action_used: false,
              reaction_used: false,
              movement_remaining_ft: 30,
            },
          },
          {
            id: 'enemy_skeleton_1',
            name: 'Esqueleto Vigia',
            is_player: false,
            is_hostile: true,
            initiative: 12,
            current_hp: 13,
            max_hp: 13,
            armor_class: 13,
            is_dead: false,
            position: [35, 20],
            token_role: 'Monstro',
            level_or_cr: 'CR 1/4',
            sprite_coords: { row: 1, col: 0 },
            actions_budget: {
              action_used: false,
              bonus_action_used: false,
              reaction_used: false,
              movement_remaining_ft: 30,
            },
          },
        ],
        obstacles: [
          {
            id: 'obs_crypt_pillar',
            name: 'Pilar de Mármore Negro',
            obstacle_type: 'cover',
            x: 25,
            y: 20,
            radius_ft: 5,
            mechanical_effect: '+5 CA (Cobertura Superior)',
            blocks_movement: true,
            blocks_sight: true,
            cover: 'three_quarters',
          },
        ],
      },
    },
  },
  SCENE_MOVED: {
    label: 'SCENE_MOVED (Movimento de Token)',
    description: 'Atualiza a coordenada (x, y) de um token na grade tática.',
    template: {
      type: 'SCENE_MOVED',
      actor_id: 'hero_valeros',
      x: 30,
      y: 20,
      from: [20, 20],
      to: [30, 20],
    },
  },
  SCENE_TURN_ENDED: {
    label: 'SCENE_TURN_ENDED (Avanço de Turno)',
    description: 'Encerra o turno do ator atual e transfere iniciativa para o próximo.',
    template: {
      type: 'SCENE_TURN_ENDED',
      actor_id: 'hero_valeros',
      next_actor_id: 'hero_lyra',
    },
  },
  TURN_PROCESSED: {
    label: 'TURN_PROCESSED (Resolução de Combate D&D)',
    description: 'Ação executada com rolagem de d20, comparação com CA e dano.',
    template: {
      type: 'TURN_PROCESSED',
      actor_id: 'hero_valeros',
      actor_name: 'Valeros, o Guardião',
      via_type: 'via1',
      narrative_reaction:
        'Valeros brande sua espada com determinação sagrada e desfere um golpe esmagador!',
      rules_result: {
        status: 'success',
        action: 'attack',
        d20_roll: 18,
        modifier: 6,
        total_to_hit: 24,
        target_ac: 13,
        is_hit: true,
        is_critical: false,
        damage: 11,
        target: 'Esqueleto Vigia',
        target_hp_remaining: 2,
        target_max_hp: 13,
        target_killed: false,
      },
    },
  },
  SCENE_UPDATED: {
    label: 'SCENE_UPDATED (Sincronização de Combate)',
    description: 'Atualização de cena acompanhada de relatórios de turnos de inimigos.',
    template: {
      type: 'SCENE_UPDATED',
      active_scene: {
        scene_id: 'scene_forest_ambush',
        campaign_id: 'campaign_alpha',
        title: 'Emboscada na Floresta Sussurrante',
        location: 'Trilha das Sombras - Bosque dos Pinheiros',
        chapter: 2,
        is_active: true,
        in_combat: true,
        biome: 'forest',
        round_number: 2,
        current_participant_index: 1,
        opening_narration: 'Os goblins avançam com adagas afiadas!',
        objectives: [
          {
            id: 'obj_1',
            description: 'Repelir os atacantes',
            completed: false,
          },
        ],
        participants: [],
        obstacles: [],
      },
      enemy_turns: [
        {
          actor_id: 'goblin_ambusher_1',
          actor: 'Goblin Emboscador',
          is_hostile: true,
          target_id: 'hero_valeros',
          target: 'Valeros',
          moved_to: [25, 20],
          d20_roll: 15,
          modifier: 4,
          total_to_hit: 19,
          target_ac: 18,
          is_hit: true,
          is_critical: false,
          damage: 5,
          target_hp_remaining: 23,
          target_max_hp: 28,
        },
      ],
    },
  },
};

export const DevDrawer: React.FC<DevDrawerProps> = ({
  className = '',
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  onResetView,
  onCenterOnActiveToken,
}) => {
  // Store subscriptions (with SSR fallback for static rendering)
  const storeIsOpen = useTacticalStore((state) => state.isDevDrawerOpen);
  const setDevDrawerOpen = useTacticalStore((state) => state.setDevDrawerOpen);
  const toggleDevDrawer = useTacticalStore((state) => state.toggleDevDrawer);
  const rawScene = useTacticalStore((state) => state.scene);
  const rawSceneMode = useTacticalStore((state) => state.sceneMode);
  const setSceneMode = useTacticalStore((state) => state.setSceneMode);
  const rawActiveTurnTokenId = useTacticalStore((state) => state.activeTurnTokenId);
  const setActiveTurnTokenId = useTacticalStore((state) => state.setActiveTurnTokenId);
  const rawSelectedScenarioKey = useTacticalStore((state) => state.selectedScenarioKey);
  const loadDemoScenario = useTacticalStore((state) => state.loadDemoScenario);
  const endTurn = useTacticalStore((state) => state.endTurn);
  const injectRawJson = useTacticalStore((state) => state.injectRawJson);
  const rawEventLogs = useTacticalStore((state) => state.eventLogs);
  const addLog = useTacticalStore((state) => state.addLog);
  const rawRoomCode = useTacticalStore((state) => state.roomCode);
  const connectionStatus = useTacticalStore((state) => state.connectionStatus);

  const isServer = typeof window === 'undefined';
  const scene = isServer ? useTacticalStore.getState().scene : rawScene;
  const sceneMode = isServer ? useTacticalStore.getState().sceneMode : rawSceneMode;
  const activeTurnTokenId = isServer ? useTacticalStore.getState().activeTurnTokenId : rawActiveTurnTokenId;
  const roomCode = isServer ? useTacticalStore.getState().roomCode : rawRoomCode;
  const eventLogs = isServer ? useTacticalStore.getState().eventLogs : rawEventLogs;
  const selectedScenarioKey = isServer ? useTacticalStore.getState().selectedScenarioKey : rawSelectedScenarioKey;

  // Controlled vs Uncontrolled open state
  const isDrawerOpen = controlledIsOpen !== undefined ? controlledIsOpen : storeIsOpen;
  const handleClose = useCallback(() => {
    if (controlledOnClose) {
      controlledOnClose();
    } else {
      setDevDrawerOpen(false);
    }
  }, [controlledOnClose, setDevDrawerOpen]);

  // Drawer Tabs State
  const [activeTab, setActiveTab] = useState<DevDrawerTab>('controls');

  // JSON Injector State
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>('TURN_PROCESSED');
  const [jsonInput, setJsonInput] = useState<string>(() =>
    JSON.stringify(JSON_TEMPLATES.TURN_PROCESSED.template, null, 2)
  );
  const [jsonFeedback, setJsonFeedback] = useState<{
    status: 'idle' | 'success' | 'error';
    message: string;
  }>({ status: 'idle', message: '' });

  // Logs Filter State
  const [logFilter, setLogFilter] = useState<string>('ALL');
  const [hasCopiedLogs, setHasCopiedLogs] = useState<boolean>(false);

  // Close on Escape key press
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawerOpen) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, handleClose]);

  // Active Participant in current scene
  const activeParticipant = useMemo(
    () => scene?.participants.find((p) => p.id === activeTurnTokenId),
    [scene?.participants, activeTurnTokenId]
  );

  // Real-time JSON validation
  const jsonValidation = useMemo(() => {
    if (!jsonInput.trim()) {
      return { valid: false, error: 'Aguardando entrada de código JSON...' };
    }
    try {
      const parsed = JSON.parse(jsonInput);
      if (!parsed || typeof parsed !== 'object') {
        return { valid: false, error: 'O JSON deve ser um objeto válido.' };
      }
      if (typeof parsed.type !== 'string' || !parsed.type.trim()) {
        return { valid: false, error: 'O objeto JSON precisa conter o campo "type" (string).' };
      }
      return { valid: true, eventType: parsed.type };
    } catch (err) {
      return { valid: false, error: (err as Error).message };
    }
  }, [jsonInput]);

  // Handle template selection change
  const handleSelectTemplate = (key: string) => {
    setSelectedTemplateKey(key);
    if (JSON_TEMPLATES[key]) {
      setJsonInput(JSON.stringify(JSON_TEMPLATES[key].template, null, 2));
      setJsonFeedback({ status: 'idle', message: '' });
    }
  };

  // Format JSON in textarea
  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonInput(JSON.stringify(parsed, null, 2));
    } catch {
      // Do nothing if invalid
    }
  };

  // Dispatch Raw JSON
  const handleInjectJson = () => {
    if (!jsonValidation.valid) {
      setJsonFeedback({
        status: 'error',
        message: jsonValidation.error || 'JSON inválido para despacho.',
      });
      return;
    }

    const result = injectRawJson(jsonInput);
    if (result.success) {
      setJsonFeedback({ status: 'success', message: result.message });
      addLog(`[DevDrawer] Evento injetado manualmente: ${jsonValidation.eventType}`, 'DEV', 'success');
    } else {
      setJsonFeedback({ status: 'error', message: result.message });
    }
  };

  // Copy Logs to Clipboard
  const handleCopyLogs = async () => {
    if (eventLogs.length === 0) return;
    const text = eventLogs
      .map(
        (log) =>
          `[${new Date(log.timestamp).toLocaleTimeString()}] [${log.type}] ${log.message}`
      )
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setHasCopiedLogs(true);
      setTimeout(() => setHasCopiedLogs(false), 2000);
    } catch (e) {
      console.warn('Falha ao copiar logs:', e);
    }
  };

  // Clear Logs
  const handleClearLogs = () => {
    useTacticalStore.setState({ eventLogs: [] });
    addLog('Histórico de logs limpo pelo desenvolvedor.', 'DEV', 'info');
  };

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    if (logFilter === 'ALL') return eventLogs;
    if (logFilter === 'MOVE') return eventLogs.filter((l) => l.type === 'MOVE');
    if (logFilter === 'COMBAT')
      return eventLogs.filter((l) => l.type === 'COMBAT' || l.type === 'RULES');
    if (logFilter === 'TURN') return eventLogs.filter((l) => l.type === 'TURN');
    if (logFilter === 'WARN_ERROR')
      return eventLogs.filter((l) => l.severity === 'warn' || l.severity === 'error');
    return eventLogs;
  }, [eventLogs, logFilter]);

  return (
    <>
      {/* Floating Toggle Button (Always accessible when drawer is closed) */}
      {!isDrawerOpen && (
        <button
          type="button"
          onClick={toggleDevDrawer}
          title="Abrir Simulador Tático & Dev Drawer"
          aria-label="Abrir Simulador Tático & Dev Drawer"
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 px-3.5 py-2.5 bg-slate-900/90 hover:bg-slate-800 text-sky-400 hover:text-sky-300 rounded-full border border-sky-500/30 shadow-lg shadow-sky-950/50 backdrop-blur-md transition-all active:scale-95 group select-none"
        >
          <SlidersHorizontal className="w-4 h-4 transition-transform group-hover:rotate-45" />
          <span className="text-xs font-semibold tracking-wide text-slate-200 group-hover:text-white">
            Simulador Dev
          </span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold uppercase ${
              sceneMode === 'combat'
                ? 'bg-amber-950 text-amber-400 border border-amber-800/80'
                : 'bg-sky-950 text-sky-400 border border-sky-800/80'
            }`}
          >
            {sceneMode === 'combat' ? 'Combate' : 'Descritivo'}
          </span>
        </button>
      )}

      {/* Slide-Over Backdrop */}
      {isDrawerOpen && (
        <div
          onClick={handleClose}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 transition-opacity animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      {/* Slide-Over Drawer Container */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-full sm:w-[480px] md:w-[540px] bg-slate-900/95 backdrop-blur-xl border-l border-slate-700/80 shadow-2xl flex flex-col text-slate-100 transition-transform duration-300 ease-in-out ${
          isDrawerOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        } ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label="Simulador Tático & Dev Drawer"
      >
        {/* Header */}
        <header className="flex items-center justify-between px-4 py-3 bg-slate-950/80 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-sky-500/10 rounded-lg border border-sky-500/30 text-sky-400">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold tracking-wide text-slate-100">
                  Simulador Tático & Dev
                </h2>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-sky-300 font-mono border border-slate-700">
                  #{roomCode}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Radio
                  className={`w-3 h-3 ${
                    connectionStatus === 'CONNECTED'
                      ? 'text-emerald-400'
                      : connectionStatus === 'CONNECTING'
                      ? 'text-amber-400 animate-pulse'
                      : 'text-rose-400'
                  }`}
                />
                <span className="capitalize">{connectionStatus.toLowerCase()}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            title="Fechar Painel (Esc)"
            aria-label="Fechar Painel"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Tab Navigation */}
        <nav className="flex border-b border-slate-800 bg-slate-950/60 px-3 pt-2 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('controls')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
              activeTab === 'controls'
                ? 'border-sky-500 text-sky-400 bg-slate-900/90 shadow-sm'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Controles & Cenários</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('injector')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
              activeTab === 'injector'
                ? 'border-sky-500 text-sky-400 bg-slate-900/90 shadow-sm'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Injetor JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
              activeTab === 'logs'
                ? 'border-sky-500 text-sky-400 bg-slate-900/90 shadow-sm'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Logs</span>
            {eventLogs.length > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 font-mono">
                {eventLogs.length}
              </span>
            )}
          </button>
        </nav>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* ============================================================== */}
          {/* TAB 1: CONTROLES & CENÁRIOS                                     */}
          {/* ============================================================== */}
          {activeTab === 'controls' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* 1. Interactive Mode Toggle */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    Modo Interativo de Cena
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                      sceneMode === 'combat'
                        ? 'bg-amber-950/80 text-amber-400 border border-amber-800/80'
                        : 'bg-sky-950/80 text-sky-400 border border-sky-800/80'
                    }`}
                  >
                    Ativo: {sceneMode}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSceneMode('descriptive')}
                    className={`flex flex-col p-3 rounded-lg border text-left transition-all ${
                      sceneMode === 'descriptive'
                        ? 'bg-sky-950/40 border-sky-500/80 shadow-md ring-1 ring-sky-500/50 text-sky-100'
                        : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:bg-slate-850 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold mb-1 text-sky-400">
                      <Eye className="w-4 h-4" />
                      <span>Modo Descritivo</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-300">
                      Tokens travados. Câmera livre e inspeção de fichas ao passar o mouse.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSceneMode('combat')}
                    className={`flex flex-col p-3 rounded-lg border text-left transition-all ${
                      sceneMode === 'combat'
                        ? 'bg-amber-950/40 border-amber-500/80 shadow-md ring-1 ring-amber-500/50 text-amber-100'
                        : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:bg-slate-850 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold mb-1 text-amber-400">
                      <Swords className="w-4 h-4" />
                      <span>Modo Combate</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-300">
                      Arrasto rápido do token ativo, Halos Dijkstra (azul/âmbar) e régua de alcance.
                    </p>
                  </button>
                </div>
              </section>

              {/* 2. Turn Advancement & Initiative */}
              <section className="space-y-2.5 p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Play className="w-3.5 h-3.5 text-emerald-400 fill-current" />
                    Gerenciador de Turnos
                  </span>
                  <span className="text-xs text-amber-400 font-mono font-bold">
                    Rodada #{scene?.round_number ?? 1}
                  </span>
                </div>

                {activeParticipant ? (
                  <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800 text-xs">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs border ${
                          activeParticipant.is_hostile
                            ? 'bg-rose-950 border-rose-500 text-rose-200'
                            : 'bg-sky-950 border-sky-400 text-sky-200'
                        }`}
                      >
                        {activeParticipant.name.trim().charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-100">{activeParticipant.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {activeParticipant.token_role} &bull; CA {activeParticipant.armor_class}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] font-mono text-sky-400 font-bold">
                        {activeParticipant.actions_budget.movement_remaining_ft}ft
                      </span>
                      <div className="text-[9px] text-slate-400">deslocamento</div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">Nenhum participante ativo.</p>
                )}

                <button
                  type="button"
                  onClick={() => endTurn()}
                  disabled={!scene || scene.participants.length === 0}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:pointer-events-none text-white text-xs font-semibold shadow-md transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Próximo Turno (Avançar Iniciativa)</span>
                </button>
              </section>

              {/* 3. Active Participant Picker (GM/Dev Override) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-sky-400" />
                    Seletor de Participante Ativo
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {scene?.participants.length ?? 0} na cena
                  </span>
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {!scene || scene.participants.length === 0 ? (
                    <p className="text-xs text-slate-500 italic p-2">Nenhum token na cena atual.</p>
                  ) : (
                    scene.participants.map((p) => {
                      const isActive = p.id === activeTurnTokenId;
                      const initial = p.name.trim().charAt(0).toUpperCase();
                      const hpPct =
                        p.max_hp > 0
                          ? Math.max(0, Math.min(100, (p.current_hp / p.max_hp) * 100))
                          : 0;

                      return (
                        <div
                          key={p.id}
                          onClick={() => setActiveTurnTokenId(p.id)}
                          className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer select-none transition-all ${
                            isActive
                              ? 'bg-amber-950/30 border-amber-500/80 shadow-sm ring-1 ring-amber-500/40 text-slate-100'
                              : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:bg-slate-850 hover:border-slate-700 hover:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            {/* Single Letter Avatar badge */}
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs border ${
                                p.is_hostile
                                  ? 'bg-rose-950 border-rose-500 text-rose-200'
                                  : 'bg-sky-950 border-sky-400 text-sky-200'
                              }`}
                            >
                              {initial}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 text-xs font-semibold">
                                <span>{p.name}</span>
                                {p.is_dead && (
                                  <span className="text-[9px] px-1 rounded bg-rose-950 text-rose-400 border border-rose-800">
                                    Morto
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                                <span className="flex items-center gap-0.5 text-rose-300">
                                  <Heart className="w-2.5 h-2.5" /> {p.current_hp}/{p.max_hp}
                                </span>
                                <span className="flex items-center gap-0.5 text-amber-300">
                                  <Shield className="w-2.5 h-2.5" /> CA {p.armor_class}
                                </span>
                                <span className="flex items-center gap-0.5 text-sky-300">
                                  <Footprints className="w-2.5 h-2.5" />{' '}
                                  {p.actions_budget.movement_remaining_ft}ft
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* HP Mini-bar */}
                            <div className="w-12 h-1 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                              <div
                                className={`h-full ${
                                  hpPct > 50
                                    ? 'bg-emerald-500'
                                    : hpPct > 20
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                }`}
                                style={{ width: `${hpPct}%` }}
                              />
                            </div>
                            {isActive && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                                Turno
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* 4. Instant Demo Scenario Loaders */}
              <section className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Trees className="w-3.5 h-3.5 text-emerald-400" />
                  Cenários de Demonstração
                </span>

                <div className="grid grid-cols-1 gap-2">
                  {/* Scenario 1: Peaceful Village */}
                  <div
                    onClick={() => loadDemoScenario('village')}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      selectedScenarioKey === 'village'
                        ? 'bg-sky-950/40 border-sky-500/80 shadow-md ring-1 ring-sky-500/40'
                        : 'bg-slate-950/40 border-slate-800 hover:bg-slate-850 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                        <Home className="w-4 h-4 text-sky-400" />
                        <span>Vila Serena de Oakhaven</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-sky-950 text-sky-400 border border-sky-800">
                        Descritivo
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Praça central, poço de pedra, aldeões pacíficos travados contra arrasto manual.
                    </p>
                  </div>

                  {/* Scenario 2: Forest Ambush */}
                  <div
                    onClick={() => loadDemoScenario('ambush')}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      selectedScenarioKey === 'ambush'
                        ? 'bg-amber-950/40 border-amber-500/80 shadow-md ring-1 ring-amber-500/40'
                        : 'bg-slate-950/40 border-slate-800 hover:bg-slate-850 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                        <Trees className="w-4 h-4 text-emerald-400" />
                        <span>Emboscada na Floresta</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-400 border border-amber-800">
                        Combate
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Goblins nos arbustos, terreno difícil (custo dobrado) e herói com halos Dijkstra.
                    </p>
                  </div>

                  {/* Scenario 3: Boss Lair */}
                  <div
                    onClick={() => loadDemoScenario('bossLair')}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      selectedScenarioKey === 'bossLair'
                        ? 'bg-rose-950/40 border-rose-500/80 shadow-md ring-1 ring-rose-500/40'
                        : 'bg-slate-950/40 border-slate-800 hover:bg-slate-850 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
                        <Skull className="w-4 h-4 text-rose-400" />
                        <span>Câmara do Trono Carmesim</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-400 border border-rose-800">
                        Chefe Lendário
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Malakor o Devorador (145 PV, CA 19, CR 7), pilares de pedra e círculos rúnicos.
                    </p>
                  </div>
                </div>
              </section>

              {/* 5. Viewport Quick Controls */}
              <section className="space-y-2 pt-2 border-t border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5 text-sky-400" />
                  Atalhos de Câmera
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onResetView}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded bg-slate-800 hover:bg-slate-750 border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    <span>Resetar Vista (100%)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onCenterOnActiveToken}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded bg-slate-800 hover:bg-slate-750 border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
                  >
                    <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Focar no Turno</span>
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: INJETOR DE EVENTOS JSON                                  */}
          {/* ============================================================== */}
          {activeTab === 'injector' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Template Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FileCode className="w-3.5 h-3.5 text-sky-400" />
                  Selecione um Template de Evento:
                </label>
                <select
                  value={selectedTemplateKey}
                  onChange={(e) => handleSelectTemplate(e.target.value)}
                  className="w-full py-1.5 px-2.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                >
                  {Object.entries(JSON_TEMPLATES).map(([key, item]) => (
                    <option key={key} value={key}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 italic">
                  {JSON_TEMPLATES[selectedTemplateKey]?.description}
                </p>
              </div>

              {/* Textarea Controls */}
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">Payload JSON (Raw WebSocket):</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleFormatJson}
                    className="text-[11px] text-sky-400 hover:text-sky-300 underline"
                  >
                    Formatar JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => setJsonInput('')}
                    className="text-[11px] text-slate-400 hover:text-rose-400 underline"
                  >
                    Limpar
                  </button>
                </div>
              </div>

              {/* Monospace Code Editor */}
              <div className="relative">
                <textarea
                  value={jsonInput}
                  onChange={(e) => {
                    setJsonInput(e.target.value);
                    setJsonFeedback({ status: 'idle', message: '' });
                  }}
                  placeholder='{"type": "SCENE_UPDATED", ...}'
                  rows={14}
                  className="w-full p-3 bg-slate-950 border border-slate-700/80 rounded-lg font-mono text-xs text-slate-200 leading-relaxed resize-none focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/50 shadow-inner"
                />
              </div>

              {/* Real-time Syntax & Schema Validation Banner */}
              <div
                className={`flex items-start gap-2 p-2.5 rounded-lg border text-xs leading-tight ${
                  jsonValidation.valid
                    ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                    : 'bg-rose-950/40 border-rose-800 text-rose-300'
                }`}
              >
                {jsonValidation.valid ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                )}
                <div>
                  <div className="font-bold">
                    {jsonValidation.valid
                      ? `✓ JSON Válido: evento "${jsonValidation.eventType}"`
                      : '❌ Erro de Sintaxe / Contrato:'}
                  </div>
                  <div className="text-[11px] opacity-90 mt-0.5">
                    {jsonValidation.valid
                      ? 'Pronto para despacho síncrono no store de estado tático.'
                      : jsonValidation.error}
                  </div>
                </div>
              </div>

              {/* Injection Feedback Result */}
              {jsonFeedback.status !== 'idle' && (
                <div
                  className={`p-2.5 rounded-lg text-xs border ${
                    jsonFeedback.status === 'success'
                      ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
                      : 'bg-rose-950/60 border-rose-700 text-rose-200'
                  }`}
                >
                  {jsonFeedback.message}
                </div>
              )}

              {/* Submit Inject Button */}
              <button
                type="button"
                onClick={handleInjectJson}
                disabled={!jsonValidation.valid}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:pointer-events-none text-white rounded-lg text-xs font-bold tracking-wide shadow-lg shadow-sky-950/50 transition-colors"
              >
                <Zap className="w-4 h-4" />
                <span>Injetar Evento no Store</span>
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: LOGS DO SISTEMA & COMBATE                                */}
          {/* ============================================================== */}
          {activeTab === 'logs' && (
            <div className="space-y-3 animate-in fade-in duration-150">
              {/* Filter & Action Bar */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
                  {['ALL', 'MOVE', 'COMBAT', 'TURN', 'WARN_ERROR'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLogFilter(f)}
                      className={`px-2 py-0.5 rounded font-medium transition-colors ${
                        logFilter === f
                          ? 'bg-sky-500 text-white font-bold'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {f === 'ALL'
                        ? 'Todos'
                        : f === 'MOVE'
                        ? 'Movimento'
                        : f === 'COMBAT'
                        ? 'Combate'
                        : f === 'TURN'
                        ? 'Turno'
                        : 'Avisos/Erros'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyLogs}
                    title="Copiar Histórico de Logs"
                    className="flex items-center gap-1 text-[11px] text-sky-400 hover:underline"
                  >
                    {hasCopiedLogs ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleClearLogs}
                    title="Limpar Logs"
                    className="flex items-center gap-1 text-[11px] text-rose-400 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar</span>
                  </button>
                </div>
              </div>

              {/* Log Stream */}
              <div className="space-y-1.5 max-h-[520px] overflow-y-auto font-mono text-[11px]">
                {filteredLogs.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 italic text-xs">
                    Nenhum log registrado para este filtro.
                  </div>
                ) : (
                  filteredLogs.map((log) => {
                    const time = new Date(log.timestamp).toLocaleTimeString();
                    return (
                      <div
                        key={log.id}
                        className={`p-2 rounded border leading-tight ${
                          log.severity === 'error'
                            ? 'bg-rose-950/40 border-rose-900/60 text-rose-300'
                            : log.severity === 'warn'
                            ? 'bg-amber-950/40 border-amber-900/60 text-amber-300'
                            : log.severity === 'success'
                            ? 'bg-emerald-950/40 border-emerald-900/60 text-emerald-300'
                            : 'bg-slate-950/60 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[9px] text-slate-500 mb-1">
                          <span
                            className={`font-bold uppercase ${
                              log.type === 'MOVE'
                                ? 'text-sky-400'
                                : log.type === 'COMBAT' || log.type === 'RULES'
                                ? 'text-amber-400'
                                : log.type === 'TURN'
                                ? 'text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          >
                            [{log.type}]
                          </span>
                          <span>{time}</span>
                        </div>
                        <div className="whitespace-pre-wrap break-words">{log.message}</div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default DevDrawer;
