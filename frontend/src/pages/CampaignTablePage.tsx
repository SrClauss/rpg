import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Swords,
  Radio,
  Play,
  Eye,
  PanelRightClose,
  PanelRightOpen,
  Copy,
  Check,
  ArrowLeft,
  MessageSquare,
  BookOpen,
  Users,
  Compass,
  Coins,
  Send,
  Flag,
  Map as MapIcon,
  Sparkles,
  Award,
  Dices,
  AlertCircle,
  Languages,
  X,
  MoreVertical,
  ListChecks,
  CheckCircle2,
  Circle,
  Loader2,
  FastForward,
  RotateCcw,
} from 'lucide-react';
import { useTacticalStore } from '../store/useTacticalStore';
import { preloadSpritesheet } from '../canvas/utils/spritesheet';
import { getChromaKeyedSpriteCanvas, parseSpritesheetAvatar } from '../canvas/utils/spriteLoader';
import { wsService } from '../api/websocket';
import { apiClient } from '../api/client';
import { TacticalScene } from '../canvas/TacticalScene';
import { TokenHoverCard } from '../canvas/tokens/TokenHoverCard';
import { ObstacleHoverCard } from '../canvas/tokens/ObstacleHoverCard';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { NarrativeFeed, type NarrativeEntry } from '../components/narrative/NarrativeFeed';
import { TresViasComposer } from '../components/narrative/TresViasComposer';
import { AvatarSprite } from '../components/AvatarSprite';
import { ClassActionCockpit } from '../components/table/ClassActionCockpit';
import { SimpleMarkdown } from '../components/SimpleMarkdown';
import { BabelTranslatorWidget } from '../components/babel/BabelTranslatorWidget';
import { useAuthStore } from '../stores/useAuthStore';
import { useBillingStore } from '../stores/useBillingStore';
import { useI18nStore } from '../stores/useI18nStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';
import { localizeAbility, localizeSrdTerm, type SrdAbilityKey } from '../data/srdI18n';
import { useBabelMessageTranslator } from '../hooks/useBabelMessageTranslator';
import type {
  LivingScene,
  LobbyHeroSelection,
  SceneClosureResult,
  TurnParticipant,
  WorldEntitySheet,
} from '../types';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

type SideTab = 'narrative' | 'chat' | 'chronicle' | 'entities';

const warmSprite = (avatarUrl?: string | null, coords?: { row: number; col: number }) => {
  if (!avatarUrl && !coords) return;
  const parsed = parseSpritesheetAvatar(
    avatarUrl,
    coords && avatarUrl ? avatarUrl.split('#')[0] : undefined,
    coords?.row,
    coords?.col
  );
  if (parsed) {
    void getChromaKeyedSpriteCanvas(parsed.url, parsed.row, parsed.col).catch(() => {});
  }
};

const hydrateSceneParticipants = (
  rawScene: LivingScene,
  heroesList: LobbyHeroSelection[]
): LivingScene => {
  const heroMapByName = new Map<string, string>();
  for (const h of heroesList) {
    if (h.avatar_url) heroMapByName.set(h.name.toLowerCase(), h.avatar_url);
  }
  const hydratedParticipants: TurnParticipant[] = Array.isArray(rawScene.participants)
    ? rawScene.participants.map((p: TurnParticipant) => {
        const fallbackImg = heroMapByName.get(p.name.toLowerCase());
        const resolvedImg = p.token_image || fallbackImg || undefined;
        warmSprite(resolvedImg, p.sprite_coords);
        return resolvedImg && resolvedImg !== p.token_image
          ? { ...p, token_image: resolvedImg }
          : p;
      })
    : [];
  return {
    ...rawScene,
    participants: hydratedParticipants,
  };
};

export const CampaignTablePage: React.FC = () => {
  const { id: campaignId = '' } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuthStore();
  const { totalBalance, fetchBalance } = useBillingStore();
  const { t } = useI18nStore();
  const { locale, jt } = useJourneyI18n();

  const {
    scene,
    sceneMode,
    activeTurnTokenId,
    selectedTokenId,
    playerEntities,
    connectionStatus,
    toggleSceneMode,
    endTurn,
    selectToken,
    setScene,
    clearSceneForTransition,
  } = useTacticalStore();
  const [showFormalPrologue, setShowFormalPrologue] = useState(false);

  const playerSession = useMemo(() => {
    try {
      const raw = sessionStorage.getItem(`rpg_player_${campaignId}`);
      return raw
        ? (JSON.parse(raw) as {
            player_id?: string;
            player_code?: string;
            player_name?: string;
            is_host?: boolean;
          })
        : null;
    } catch {
      return null;
    }
  }, [campaignId]);
  const effectivePlayerId = playerSession?.player_id || user?.id;
  const effectivePlayerCode = playerSession?.player_code || undefined;

  const [fogEnabled, setFogEnabled] = useState(false);
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [showObjectivesPopover, setShowObjectivesPopover] = useState(false);
  const [activeTab, setActiveTab] = useState<SideTab>('narrative');
  const [narrativeEntries, setNarrativeEntries] = useState<NarrativeEntry[]>([]);
  const [chatMessages, setChatMessages] = useState<{ id: string; sender: string; text: string; time: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [submittingTurn, setSubmittingTurn] = useState(false);
  const submittingTurnRef = useRef(false);
  const [passingTurn, setPassingTurn] = useState(false);
  const passingTurnRef = useRef(false);
  const [turnFeedback, setTurnFeedback] = useState<string | null>(null);
  const turnFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [chronicleItems, setChronicleItems] = useState<{ title: string; prose: string }[]>([]);
  const [entities, setEntities] = useState<{ id: string; name: string; role?: string; hp?: number; maxHp?: number; kind: 'player' | 'world'; avatarUrl?: string | null }[]>([]);
  const [roomCode, setRoomCode] = useState<string>(campaignId);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [showTopUpModal, setShowTopUpModal] = useState(false);

  const {
    babelActive,
    translatingId,
    babelError,
    handleModeChange: handleBabelModeChange,
    translateMessage: handleBabelTranslateMsg,
    getTranslation: getBabelTranslation,
  } = useBabelMessageTranslator(roomCode || campaignId);

  // Campaign adaptive metadata + Act Progress + Scene Transition + Epilogue
  const [campaignTitle, setCampaignTitle] = useState<string>(campaignId);
  const [campaignStyle, setCampaignStyle] = useState<'roleplay' | 'balanced' | 'combat'>('balanced');
  const [campaignMode, setCampaignMode] = useState<'solo' | 'group'>('solo');
  const [hostPlayerId, setHostPlayerId] = useState<string | null>(null);
  const [stageView, setStageView] = useState<'roleplay' | 'tactical'>('tactical');
  const [campaignStatus, setCampaignStatus] = useState<string>('active');
  const [worldPrologue, setWorldPrologue] = useState<string | null>(null);
  const [epilogueText, setEpilogueText] = useState<string | null>(null);
  const [actNumber, setActNumber] = useState<number>(1);
  const [actTitle, setActTitle] = useState<string>('');
  const [totalActs, setTotalActs] = useState<number>(3);
  const [allActsCompleted, setAllActsCompleted] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [lobbyHeroes, setLobbyHeroes] = useState<LobbyHeroSelection[]>([]);
  const lobbyHeroesRef = useRef<LobbyHeroSelection[]>([]);

  const [pendingSceneClosure, setPendingSceneClosure] = useState<SceneClosureResult | null>(null);
  const [loadingCampaign, setLoadingCampaign] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const [advancingScene, setAdvancingScene] = useState<boolean>(false);
  const advancingSceneRef = useRef(false);
  const [resolvingScene, setResolvingScene] = useState<boolean>(false);
  const resolvingSceneRef = useRef(false);

  const [showConcludeModal, setShowConcludeModal] = useState(false);
  const [finalNotes, setFinalNotes] = useState('');
  const [concluding, setConcluding] = useState(false);
  const concludingRef = useRef(false);

  const isHostOrSolo = useMemo(() => {
    if (campaignMode !== 'group') return true;
    if (!hostPlayerId) return true;
    if (effectivePlayerId && effectivePlayerId === hostPlayerId) return true;
    if (user?.id && user.id === hostPlayerId) return true;
    return false;
  }, [campaignMode, hostPlayerId, effectivePlayerId, user?.id]);

  const mergePlayerEntitiesToStore = useCallback(
    (
      rawEntities: WorldEntitySheet[],
      rawHeroes: LobbyHeroSelection[],
      participants: TurnParticipant[]
    ) => {
      const merged: Record<string, WorldEntitySheet> = {};
      const byName = new Map<string, WorldEntitySheet>();
      for (const ent of rawEntities) {
        if (!ent || !ent.id) continue;
        merged[ent.id] = ent;
        if (ent.name) byName.set(ent.name.toLowerCase(), ent);
      }
      for (const h of rawHeroes) {
        const key = h.name.toLowerCase();
        const existing = byName.get(key);
        const synthesized: WorldEntitySheet = existing
          ? {
              ...existing,
              custom_flags: {
                ...(existing.custom_flags ?? {}),
                class: existing.custom_flags?.class || h.class_name,
                race: existing.custom_flags?.race || h.race,
                avatar_url: existing.custom_flags?.avatar_url || h.avatar_url || undefined,
              },
            }
          : {
              id: h.hero_id || `hero-${h.owner_player_id || key}`,
              name: h.name,
              entity_type: 'Player',
              description: `${h.race} ${h.class_name}`.trim(),
              memory_impacts: [],
              dnd_stats: {
                armor_class: 15,
                current_hp: 24,
                max_hp: 24,
                temporary_hp: 0,
                ability_scores: {
                  STR: 12,
                  DEX: 14,
                  CON: 14,
                  INT: 12,
                  WIS: 12,
                  CHA: 12,
                },
                proficiencies: [],
                spell_slots_total: {},
                spell_slots_used: {},
                conditions: [],
              },
              custom_flags: {
                class: h.class_name,
                race: h.race,
                avatar_url: h.avatar_url || undefined,
              },
            };
        merged[synthesized.id] = synthesized;
        byName.set(key, synthesized);
      }
      for (const p of participants) {
        const matched = merged[p.id] || byName.get(p.name.toLowerCase());
        if (matched) {
          merged[p.id] = {
            ...matched,
            dnd_stats: {
              armor_class: matched.dnd_stats?.armor_class ?? p.armor_class,
              current_hp: p.current_hp,
              max_hp: p.max_hp,
              temporary_hp: matched.dnd_stats?.temporary_hp ?? 0,
              ability_scores: matched.dnd_stats?.ability_scores ?? {
                STR: 12,
                DEX: 12,
                CON: 12,
                INT: 10,
                WIS: 10,
                CHA: 10,
              },
              proficiencies: matched.dnd_stats?.proficiencies ?? [],
              spell_slots_total: matched.dnd_stats?.spell_slots_total ?? {},
              spell_slots_used: matched.dnd_stats?.spell_slots_used ?? {},
              conditions: matched.dnd_stats?.conditions ?? [],
              class_resources: matched.dnd_stats?.class_resources,
            },
            custom_flags: {
              ...(matched.custom_flags ?? {}),
              avatar_url: matched.custom_flags?.avatar_url || p.token_image || undefined,
            },
          };
        }
      }
      if (Object.keys(merged).length > 0) {
        useTacticalStore.setState((prev) => ({
          playerEntities: { ...prev.playerEntities, ...merged },
        }));
      }
    },
    []
  );

  const applyClosureState = useCallback((closure: SceneClosureResult) => {
    setPendingSceneClosure(closure);
    if (typeof closure.progress_pct === 'number') setProgressPct(closure.progress_pct);
    if (typeof closure.total_acts === 'number') setTotalActs(closure.total_acts);
    if (typeof closure.next_act_number === 'number') setActNumber(closure.next_act_number);
    if (closure.next_act_title) setActTitle(closure.next_act_title);
    if (typeof closure.campaign_ready_to_conclude === 'boolean') {
      setAllActsCompleted(closure.campaign_ready_to_conclude);
    }
    const chapterText = closure.polished_chapter_text || closure.scene_summary;
    if (chapterText) {
      setNarrativeEntries((prev) =>
        prev.slice(-3).some((e) => e.text === chapterText)
          ? prev
          : [
              ...prev,
              {
                id: `scene-closed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                via: 'via1',
                actor: 'Mestre',
                text: chapterText,
                timestamp: new Date().toLocaleTimeString(),
              },
            ]
      );
    }
  }, []);

  const refreshSideMetadata = useCallback(
    async (latestParticipants: TurnParticipant[]) => {
      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const [chrRes, entRes] = await Promise.all([
          fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/chronicle`, {
            headers,
          }),
          fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/entities`, {
            headers,
          }),
        ]);
        if (chrRes.ok) {
          const cData = await chrRes.json();
          const list = Array.isArray(cData.entries)
            ? cData.entries
            : Array.isArray(cData)
            ? cData
            : [];
          setChronicleItems(
            list.map((x: unknown) => {
              if (typeof x === 'string') return { title: 'Chapter', prose: x };
              const obj = x as Record<string, unknown>;
              return {
                title: String(obj.scene_title ?? obj.title ?? 'Chapter'),
                prose: String(obj.narrative_prose ?? obj.prose ?? JSON.stringify(obj)),
              };
            })
          );
        }
        if (entRes.ok) {
          const eData = await entRes.json();
          const pList = Array.isArray(eData.player_entities) ? eData.player_entities : [];
          const wList = Array.isArray(eData.world_entities)
            ? eData.world_entities
            : Array.isArray(eData.entities)
            ? eData.entities
            : Array.isArray(eData)
            ? eData
            : [];
          const allEntities = [...pList, ...wList] as WorldEntitySheet[];
          if (allEntities.length > 0) {
            mergePlayerEntitiesToStore(
              allEntities,
              lobbyHeroesRef.current,
              latestParticipants
            );
          }
          const mapEntity = (x: Record<string, unknown>, kind: 'player' | 'world') => {
            const flags = (x.custom_flags as Record<string, unknown> | undefined) ?? {};
            const stats = (x.dnd_stats as Record<string, unknown> | undefined) ?? {};
            const hpVal = stats.current_hp ?? stats.hp_current;
            const maxHpVal = stats.max_hp ?? stats.hp_max;
            return {
              id: String(x.id ?? x.entity_id ?? Math.random().toString(36).slice(2)),
              name: String(x.name ?? x.id ?? 'Entity'),
              role: x.description ? String(x.description) : x.role ? String(x.role) : undefined,
              hp: typeof hpVal === 'number' ? hpVal : undefined,
              maxHp: typeof maxHpVal === 'number' ? maxHpVal : undefined,
              kind,
              avatarUrl: flags.avatar_url
                ? String(flags.avatar_url)
                : x.avatar_url
                ? String(x.avatar_url)
                : null,
            };
          };
          const combined = [
            ...pList.map((x: Record<string, unknown>) => mapEntity(x, 'player')),
            ...wList.map((x: Record<string, unknown>) => mapEntity(x, 'world')),
          ];
          const seenNames = new Set(combined.map((item) => item.name.toLowerCase()));
          for (const p of latestParticipants) {
            if (!seenNames.has(p.name.toLowerCase())) {
              combined.push({
                id: p.id,
                name: p.name,
                role: p.token_role || (p.is_hostile ? 'Inimigo' : 'Aliado'),
                hp: p.current_hp,
                maxHp: p.max_hp,
                kind: p.is_player ? 'player' : 'world',
                avatarUrl: p.token_image || null,
              });
              seenNames.add(p.name.toLowerCase());
            }
          }
          setEntities(combined);
        }
      } catch {
        // ignore optional metadata failures
      }
    },
    [campaignId, token, mergePlayerEntitiesToStore]
  );

  useEffect(() => {
    if (!showMoreMenu) return;
    const handleOutside = (ev: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(ev.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showMoreMenu]);

  useEffect(() => {
    preloadSpritesheet();
    let active = true;
    const unsubs: Array<() => void> = [];

    const loadCampaign = async () => {
      setLoadingCampaign(true);
      setLoadError(null);
      clearSceneForTransition();
      setPendingSceneClosure(null);

      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      try {
        const res = await fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/state`, {
          headers,
        });
        if (!active) return;

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          if (!active) return;
          setLoadError(
            errData.message ||
              (res.status === 404
                ? `Campanha não encontrada (HTTP 404)`
                : `HTTP ${res.status}`)
          );
          setLoadingCampaign(false);
          return;
        }

        const data = await res.json();
        if (!active) return;

        if (data.status === 'lobby') {
          navigate(`/lobby/${encodeURIComponent(campaignId)}`, { replace: true });
          return;
        }

        const resolvedRoom = data.room_code || data.campaign?.room_code || campaignId;
        setRoomCode(resolvedRoom);
        if (data.title) setCampaignTitle(String(data.title));
        const resolvedStyle =
          data.style === 'roleplay' || data.style === 'combat' ? data.style : 'balanced';
        setCampaignStyle(resolvedStyle);
        setStageView(resolvedStyle === 'roleplay' ? 'roleplay' : 'tactical');
        setCampaignMode(data.mode === 'group' ? 'group' : 'solo');
        setHostPlayerId(data.host_player_id ? String(data.host_player_id) : null);
        if (data.status) setCampaignStatus(String(data.status));
        if (data.world_prologue) {
          const prologueText = String(data.world_prologue);
          setWorldPrologue(prologueText);
          try {
            const seenKey = `loreia_prologue_seen_${campaignId}`;
            if (!sessionStorage.getItem(seenKey)) {
              setShowFormalPrologue(true);
            }
          } catch {
            setShowFormalPrologue(true);
          }
        }
        if (data.epilogue) setEpilogueText(String(data.epilogue));
        if (typeof data.current_act_number === 'number') setActNumber(data.current_act_number);
        if (data.current_act_title) setActTitle(String(data.current_act_title));
        if (typeof data.total_acts === 'number') setTotalActs(data.total_acts);
        setAllActsCompleted(Boolean(data.all_acts_completed));
        if (typeof data.progress_pct === 'number') {
          setProgressPct(data.progress_pct);
        } else if (data.status === 'concluded' || data.status === 'completed') {
          setProgressPct(100);
        }

        const heroesList: LobbyHeroSelection[] = Array.isArray(data.lobby_heroes)
          ? data.lobby_heroes
          : [];
        setLobbyHeroes(heroesList);
        lobbyHeroesRef.current = heroesList;
        for (const h of heroesList) {
          if (h.avatar_url) warmSprite(h.avatar_url);
        }

        const statePlayerEntities: WorldEntitySheet[] = Array.isArray(data.player_entities)
          ? data.player_entities
          : [];

        let latestSceneParticipants: TurnParticipant[] = [];
        if (data.active_scene) {
          const hydratedScene = hydrateSceneParticipants(
            data.active_scene as LivingScene,
            heroesList
          );
          latestSceneParticipants = hydratedScene.participants;
          mergePlayerEntitiesToStore(statePlayerEntities, heroesList, hydratedScene.participants);
          setScene(hydratedScene);
          setPendingSceneClosure(null);
          const historyArr = Array.isArray((hydratedScene as unknown as { turn_history?: Array<Record<string, unknown>> }).turn_history)
            ? ((hydratedScene as unknown as { turn_history: Array<Record<string, unknown>> }).turn_history)
            : [];
          if (hydratedScene.opening_narration || historyArr.length > 0) {
            const restored: Array<{
              id: string;
              via: 'via1' | 'via2' | 'via3';
              actor: string;
              text: string;
              timestamp: string;
            }> = [];
            if (hydratedScene.opening_narration) {
              restored.push({
                id: `opening-${hydratedScene.scene_id}`,
                via: 'via1',
                actor: 'Mestre',
                text: String(hydratedScene.opening_narration),
                timestamp: new Date().toLocaleTimeString(),
              });
            }
            historyArr.forEach((h, idx) => {
              const turnNo = h.turn_number ?? idx + 1;
              const via = (h.via_type === 'via2' || h.via_type === 'via3' ? h.via_type : 'via1') as 'via1' | 'via2' | 'via3';
              if (h.player_input) {
                restored.push({
                  id: `hist-player-${hydratedScene.scene_id}-${turnNo}`,
                  via,
                  actor: String(h.actor_name || 'Jogador'),
                  text: String(h.player_input),
                  timestamp: `T${turnNo}`,
                });
              }
              if (h.environment_reaction) {
                restored.push({
                  id: `hist-gm-${hydratedScene.scene_id}-${turnNo}`,
                  via,
                  actor: 'Mestre',
                  text: String(h.environment_reaction),
                  timestamp: `T${turnNo}`,
                });
              }
            });
            setNarrativeEntries((prev) => (prev.length > 0 ? prev : restored));
          }
        } else {
          mergePlayerEntitiesToStore(statePlayerEntities, heroesList, []);
          clearSceneForTransition();
          if (data.status === 'active') {
            const lastChr = data.last_chronicle_chapter;
            setPendingSceneClosure({
              chronicle_event_id: lastChr?.event_id || '',
              polished_chapter_text: lastChr?.narrative_prose || '',
              scene_summary: lastChr?.scene_title || data.current_act_title || '',
              resolution_reason: 'ObjectivesCompleted',
              skeleton_was_corrupted: false,
              affected_entities: [],
              completed_act_number: lastChr?.chapter ?? data.current_act_number,
              next_act_number: data.all_acts_completed ? null : data.current_act_number,
              next_act_title: data.current_act_title || null,
              campaign_ready_to_conclude: Boolean(data.all_acts_completed),
              total_acts: typeof data.total_acts === 'number' ? data.total_acts : undefined,
              progress_pct: typeof data.progress_pct === 'number' ? data.progress_pct : undefined,
            });
          }
        }

        unsubs.push(
          wsService.on('CAMPAIGN_CONCLUDED', (ev) => {
            if (!active) return;
            setCampaignStatus('concluded');
            setProgressPct(100);
            setEpilogueText(ev.epilogue);
          })
        );

        unsubs.push(
          wsService.on('SCENE_STARTED', (ev) => {
            if (!active || !ev.scene) return;
            const hydrated = hydrateSceneParticipants(ev.scene, lobbyHeroesRef.current);
            if (Array.isArray(ev.player_entities)) {
              mergePlayerEntitiesToStore(
                ev.player_entities,
                lobbyHeroesRef.current,
                hydrated.participants
              );
            }
            setScene(hydrated);
            setPendingSceneClosure(null);
            setAllActsCompleted(false);
            if (hydrated.opening_narration) {
              const openingText = String(hydrated.opening_narration);
              setNarrativeEntries((prev) =>
                prev.slice(-3).some((entry) => entry.text === openingText)
                  ? prev
                  : [
                      ...prev,
                      {
                        id: `ws-scene-start-${hydrated.scene_id}-${Date.now()}`,
                        via: 'via1',
                        actor: 'Mestre',
                        text: openingText,
                        timestamp: new Date().toLocaleTimeString(),
                      },
                    ]
              );
            }
            void refreshSideMetadata(hydrated.participants);
          })
        );

        unsubs.push(
          wsService.on('SCENE_RESOLVED', (ev) => {
            if (!active) return;
            useTacticalStore.getState().handleSceneResolved(ev);
            if (Array.isArray(ev.player_entities)) {
              mergePlayerEntitiesToStore(ev.player_entities, lobbyHeroesRef.current, []);
            }
            const closure: SceneClosureResult =
              typeof ev.resolution === 'string'
                ? {
                    chronicle_event_id: '',
                    polished_chapter_text: ev.resolution,
                    scene_summary: '',
                    resolution_reason: 'ManualResolution',
                    skeleton_was_corrupted: false,
                    affected_entities: [],
                  }
                : ev.resolution;
            applyClosureState(closure);
            void refreshSideMetadata([]);
          })
        );

        unsubs.push(
          wsService.on('CHAPTER_ADVANCED', (ev) => {
            if (!active) return;
            if (typeof ev.current_act === 'number') setActNumber(ev.current_act);
            if (ev.current_act_title) setActTitle(String(ev.current_act_title));
            if (typeof ev.total_acts === 'number') setTotalActs(ev.total_acts);
            if (typeof ev.progress_pct === 'number') setProgressPct(ev.progress_pct);
          })
        );

        unsubs.push(
          wsService.on('SCENE_UPDATED', (ev) => {
            if (!active || !ev.active_scene) return;
            const hydratedWsScene = hydrateSceneParticipants(
              ev.active_scene,
              lobbyHeroesRef.current
            );
            useTacticalStore.getState().handleSceneUpdated({
              ...ev,
              active_scene: hydratedWsScene,
            });
            if (Array.isArray(ev.player_entities)) {
              mergePlayerEntitiesToStore(
                ev.player_entities,
                lobbyHeroesRef.current,
                hydratedWsScene.participants
              );
            }
            const wsLogs = Array.isArray(ev.enemy_combat_log) ? ev.enemy_combat_log : [];
            const wsEnemyTurns = Array.isArray(ev.enemy_turns) ? ev.enemy_turns : [];
            if (wsLogs.length > 0 || wsEnemyTurns.length > 0) {
              const lines =
                wsLogs.length > 0
                  ? wsLogs.map((l) => `- ${l}`).join('\n')
                  : wsEnemyTurns
                      .map(
                        (et) =>
                          `- ⚔️ ${et.actor} → ${et.target}: d20(${et.d20_roll})+${et.modifier}=${et.total_to_hit} vs CA ${et.target_ac} (${et.is_hit ? `${et.damage} dano` : 'errou'})`
                      )
                      .join('\n');
              const wsText = `⏭️ **${jt('tableRoundLabel')} ${hydratedWsScene.round_number} — ${jt('tableEnemyRollsHeader')}:**\n${lines}`;
              setNarrativeEntries((prev) => {
                const tail = prev.slice(-4);
                if (tail.some((entry) => entry.text === wsText)) return prev;
                return [
                  ...prev,
                  {
                    id: `ws-scene-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    via: 'via1',
                    actor: 'Mestre',
                    text: wsText,
                    timestamp: new Date().toLocaleTimeString(),
                  },
                ];
              });
            }
            const wsOa = Array.isArray((ev as unknown as Record<string, unknown>).opportunity_attacks)
              ? ((ev as unknown as Record<string, unknown>).opportunity_attacks as Array<{ message?: string }>)
              : [];
            if (wsOa.length > 0) {
              const oaText = wsOa.map((o) => o.message).filter(Boolean).join('\n');
              if (oaText) {
                setNarrativeEntries((prev) => {
                  const tail = prev.slice(-4);
                  if (tail.some((entry) => entry.text === oaText)) return prev;
                  return [
                    ...prev,
                    {
                      id: `ws-oa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      via: 'via1',
                      actor: 'Mestre',
                      text: oaText,
                      timestamp: new Date().toLocaleTimeString(),
                    },
                  ];
                });
              }
            }
          })
        );

        unsubs.push(
          wsService.on('TURN_PROCESSED', (ev) => {
            if (!active) return;
            const evAny = ev as unknown as Record<string, unknown>;
            if (Array.isArray(evAny.player_entities)) {
              mergePlayerEntitiesToStore(
                evAny.player_entities as WorldEntitySheet[],
                lobbyHeroesRef.current,
                ((evAny.active_scene as LivingScene | undefined)?.participants ??
                  []) as TurnParticipant[]
              );
            }
            if (evAny.scene_closed) {
              clearSceneForTransition();
              applyClosureState(evAny.scene_closed as SceneClosureResult);
              void refreshSideMetadata([]);
            } else if (evAny.active_scene) {
              const hydrated = hydrateSceneParticipants(
                evAny.active_scene as LivingScene,
                lobbyHeroesRef.current
              );
              setScene(hydrated);
            }
            if (!ev.narrative_reaction) return;
            const incomingText = String(ev.narrative_reaction);
            setNarrativeEntries((prev) => {
              const tail = prev.slice(-4);
              if (tail.some((entry) => entry.text === incomingText)) {
                return prev;
              }
              return [
                ...prev,
                {
                  id: `ws-turn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  via: (ev.via_type === 'via1' || ev.via_type === 'via2' || ev.via_type === 'via3'
                    ? ev.via_type
                    : 'via1') as 'via1' | 'via2' | 'via3',
                  actor: 'Mestre',
                  text: incomingText,
                  timestamp: new Date().toLocaleTimeString(),
                },
              ];
            });
          })
        );

        unsubs.push(
          wsService.on('CHAT_MESSAGE', (ev) => {
            if (!active) return;
            const incomingSender = ev.sender_name || t('defaultActor');
            setChatMessages((prev) => {
              const tail = prev.slice(-5);
              const dup = tail.some(
                (m) => m.sender === incomingSender && m.text === ev.text
              );
              if (dup) return prev;
              return [
                ...prev,
                {
                  id: `ws-chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  sender: incomingSender,
                  text: ev.text,
                  time: new Date().toLocaleTimeString(),
                },
              ];
            });
          })
        );

        wsService.connect(resolvedRoom);
        void refreshSideMetadata(latestSceneParticipants);
      } catch {
        if (!active) return;
        setLoadError(jt('tableTurnSubmitError'));
      } finally {
        if (active) setLoadingCampaign(false);
      }
    };

    void loadCampaign();
    return () => {
      active = false;
      if (turnFeedbackTimerRef.current) {
        clearTimeout(turnFeedbackTimerRef.current);
      }
      unsubs.forEach((u) => u());
      wsService.disconnect();
    };
  }, [
    campaignId,
    token,
    reloadTick,
    setScene,
    clearSceneForTransition,
    navigate,
    refreshSideMetadata,
    applyClosureState,
    mergePlayerEntitiesToStore,
    t,
  ]);

  const activeParticipant: TurnParticipant | undefined = scene?.participants.find(
    (p) => p.id === activeTurnTokenId
  );

  const controlledHero: TurnParticipant | undefined = useMemo(() => {
    const players = (scene?.participants ?? []).filter((p) => p.is_player);
    if (players.length === 0) return undefined;
    if (effectivePlayerId) {
      const ownedHeroes = lobbyHeroes.filter((h) => h.owner_player_id === effectivePlayerId);
      if (activeParticipant?.is_player) {
        const activeIsOwned =
          (campaignMode !== 'group' && ownedHeroes.length === 0) ||
          ownedHeroes.some(
            (h) =>
              h.hero_id === activeParticipant.id ||
              h.name.toLowerCase() === activeParticipant.name.toLowerCase()
          );
        if (activeIsOwned) return activeParticipant;
      }
      const owned = ownedHeroes[0];
      if (owned) {
        const match = players.find(
          (p) => p.id === owned.hero_id || p.name.toLowerCase() === owned.name.toLowerCase()
        );
        if (match) return match;
      }
      if (campaignMode === 'group') return undefined;
    }
    if (campaignMode === 'group') return undefined;
    if (activeParticipant?.is_player) return activeParticipant;
    return players[0];
  }, [scene?.participants, activeParticipant, effectivePlayerId, lobbyHeroes, campaignMode]);

  const controlledHeroMeta = useMemo(() => {
    if (!controlledHero) {
      return { className: 'barbarian', level: 1 };
    }
    const heroMatch = lobbyHeroes.find(
      (h) => h.hero_id === controlledHero.id || h.name.toLowerCase() === controlledHero.name.toLowerCase()
    );
    const sheet = playerEntities[controlledHero.id];
    const className = String(
      heroMatch?.class_name ||
        sheet?.custom_flags?.class_name ||
        sheet?.custom_flags?.class ||
        controlledHero.token_role ||
        'adventurer'
    );
    const rawLevel =
      (heroMatch?.stats as Record<string, unknown> | undefined)?.level ??
      (sheet?.custom_flags as Record<string, unknown> | undefined)?.level ??
      controlledHero.level_or_cr;
    const parsedLevel = typeof rawLevel === 'number' ? rawLevel : parseInt(String(rawLevel ?? '1'), 10);
    return {
      className,
      level: Number.isFinite(parsedLevel) && parsedLevel > 0 ? parsedLevel : 1,
    };
  }, [controlledHero, lobbyHeroes, playerEntities]);

  const [pendingActionId, setPendingActionId] = useState<string | null>(null);

  const showTurnNotice = (msg: string) => {
    setTurnFeedback(msg);
    if (turnFeedbackTimerRef.current) {
      clearTimeout(turnFeedbackTimerRef.current);
    }
    turnFeedbackTimerRef.current = setTimeout(() => {
      setTurnFeedback(null);
    }, 4500);
  };

  const handlePassTurn = async () => {
    if (passingTurnRef.current || !scene) return;
    passingTurnRef.current = true;
    setPassingTurn(true);
    setActionError(null);
    try {
      const res = await endTurn({
        playerId: effectivePlayerId ?? undefined,
        playerCode: effectivePlayerCode,
      });
      const nextScene = res?.active_scene ?? useTacticalStore.getState().scene;
      const nextRound = nextScene?.round_number ?? scene.round_number;
      const nextActor =
        nextScene?.participants?.[nextScene.current_participant_index]?.name ||
        controlledHero?.name ||
        t('defaultActor');

      const notice = `${jt('tableTurnPassedBanner')} · ${jt('tableRoundLabel')} ${nextRound} · ${jt('tableTurnOfPrefix')} ${nextActor} (${jt('tableBudgetsResetHint')})`;
      showTurnNotice(notice);

      const combatLogs = res?.enemy_combat_log ?? [];
      const enemyTurns = res?.enemy_turns ?? [];
      const entryText =
        combatLogs.length > 0
          ? `⏭️ **${jt('tableRoundLabel')} ${nextRound} — ${jt('tableEnemyRollsHeader')}:**\n${combatLogs.map((l) => `- ${l}`).join('\n')}`
          : enemyTurns.length > 0
          ? `⏭️ **${jt('tableRoundLabel')} ${nextRound} — ${jt('tableEnemyRollsHeader')}:**\n${enemyTurns
              .map(
                (et) =>
                  `- ⚔️ ${et.actor} → ${et.target}: d20(${et.d20_roll})+${et.modifier}=${et.total_to_hit} vs CA ${et.target_ac} (${et.is_hit ? `${et.damage} dano` : 'errou'})`
              )
              .join('\n')}`
          : `⏭️ **${jt('tableRoundLabel')} ${nextRound}** — ${jt('tableTurnOfPrefix')} **${nextActor}** (${jt('tableBudgetsResetHint')}).`;

      setNarrativeEntries((prev) => {
        const tail = prev.slice(-3);
        if (tail.some((e) => e.text === entryText)) return prev;
        return [
          ...prev,
          {
            id: `turn-pass-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            via: 'via1',
            actor: 'Mestre',
            text: entryText,
            timestamp: new Date().toLocaleTimeString(),
          },
        ];
      });
    } catch (err: any) {
      setActionError(err?.message || jt('tableTurnSubmitError'));
    } finally {
      passingTurnRef.current = false;
      setPassingTurn(false);
    }
  };

  const handleNarrativeSubmit = async (
    via: 'via1' | 'via2' | 'via3',
    payload: string,
    options?: { actionId?: string }
  ) => {
    if (submittingTurnRef.current) return;
    submittingTurnRef.current = true;
    setSubmittingTurn(true);
    setPendingActionId(options?.actionId ?? null);
    setActionError(null);

    const heroActor = controlledHero ?? activeParticipant;
    const actor = heroActor?.name ?? user?.name ?? t('defaultActor');
    setNarrativeEntries((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        via,
        actor,
        text: payload,
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/turn`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          via_type: via,
          action_id: options?.actionId ?? undefined,
          player_text: payload,
          character_name: actor,
          class_name: controlledHeroMeta.className || 'Adventurer',
          actor_id: heroActor?.id ?? activeTurnTokenId ?? undefined,
          player_id: effectivePlayerId ?? undefined,
          player_code: effectivePlayerCode,
          locale,
        }),
      });
      if (res.status === 402) {
        setShowTopUpModal(true);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(data.message || `${jt('tableTurnSubmitError')} (HTTP ${res.status})`);
        return;
      }
      if (Array.isArray(data.player_entities)) {
        mergePlayerEntitiesToStore(
          data.player_entities as WorldEntitySheet[],
          lobbyHeroes,
          data.active_scene?.participants ?? []
        );
      }
      if (data.scene_closed) {
        clearSceneForTransition();
        applyClosureState(data.scene_closed as SceneClosureResult);
        void refreshSideMetadata([]);
      } else if (data.active_scene) {
        const hydrated = hydrateSceneParticipants(data.active_scene, lobbyHeroes);
        setScene(hydrated);
      }
      const gmReaction = data.narrative_reaction ?? data.narration;
      if (gmReaction) {
        const reactionText = String(gmReaction);
        setNarrativeEntries((prev) => {
          const tail = prev.slice(-4);
          if (tail.some((entry) => entry.text === reactionText)) {
            return prev;
          }
          return [
            ...prev,
            {
              id: `gm-${Date.now()}`,
              via,
              actor: 'GM',
              text: reactionText,
              timestamp: new Date().toLocaleTimeString(),
            },
          ];
        });
      }
      if (user?.id) {
        void fetchBalance(user.id);
      }
    } catch {
      setActionError(jt('tableTurnSubmitError'));
    } finally {
      submittingTurnRef.current = false;
      setSubmittingTurn(false);
      setPendingActionId(null);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || sendingChat) return;
    setSendingChat(true);
    setActionError(null);
    setChatInput('');

    const senderName = user?.name || t('defaultActor');
    const senderId = user?.id || controlledHero?.id || 'player_local';
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sender_id: senderId,
          sender_name: senderName,
          text,
          is_action: false,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setChatInput(text);
        setActionError(data.message || jt('tableChatSendError'));
        return;
      }
      if (connectionStatus !== 'CONNECTED') {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `local-${Date.now()}`,
            sender: senderName,
            text,
            time: new Date().toLocaleTimeString(),
          },
        ]);
      }
    } catch {
      setChatInput(text);
      setActionError(jt('tableChatSendError'));
    } finally {
      setSendingChat(false);
    }
  };

  const handleCopyInvite = () => {
    const url = `${window.location.origin}/join/${encodeURIComponent(roomCode)}`;
    void navigator.clipboard?.writeText(url);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1500);
  };

  const handleResolveScene = async () => {
    if (resolvingSceneRef.current || !scene) return;
    resolvingSceneRef.current = true;
    setResolvingScene(true);
    setActionError(null);
    try {
      const res = await apiClient.resolveScene(campaignId, {
        reason: 'ManualResolution',
        force: true,
        player_id: effectivePlayerId ?? undefined,
        player_code: effectivePlayerCode,
      });
      if (Array.isArray(res.player_entities)) {
        mergePlayerEntitiesToStore(res.player_entities, lobbyHeroes, []);
      }
      const closure: SceneClosureResult =
        typeof res.resolution === 'string'
          ? {
              chronicle_event_id: '',
              polished_chapter_text: res.resolution,
              scene_summary: scene.title,
              resolution_reason: 'ManualResolution',
              skeleton_was_corrupted: false,
              affected_entities: [],
            }
          : res.resolution;
      clearSceneForTransition();
      applyClosureState(closure);
      void refreshSideMetadata([]);
    } catch (err: any) {
      setActionError(err?.message || jt('tableConcludeError'));
    } finally {
      resolvingSceneRef.current = false;
      setResolvingScene(false);
    }
  };

  const handleStartNextScene = async () => {
    if (advancingSceneRef.current) return;
    advancingSceneRef.current = true;
    setAdvancingScene(true);
    setActionError(null);
    try {
      const res = await apiClient.startNextScene(campaignId, {
        player_id: effectivePlayerId ?? undefined,
        player_code: effectivePlayerCode,
      });
      if (res.status === 'campaign_ready_to_conclude' || res.should_conclude) {
        setAllActsCompleted(true);
        if (typeof res.progress_pct === 'number') setProgressPct(res.progress_pct);
        setShowConcludeModal(true);
        return;
      }
      if (typeof res.current_act_number === 'number') setActNumber(res.current_act_number);
      if (res.current_act_title) setActTitle(res.current_act_title);
      if (typeof res.total_acts === 'number') setTotalActs(res.total_acts);
      if (typeof res.progress_pct === 'number') setProgressPct(res.progress_pct);
      setAllActsCompleted(false);
      if (res.scene) {
        const hydrated = hydrateSceneParticipants(res.scene, lobbyHeroes);
        mergePlayerEntitiesToStore(
          Array.isArray(res.player_entities) ? res.player_entities : [],
          lobbyHeroes,
          hydrated.participants
        );
        setScene(hydrated);
        setPendingSceneClosure(null);
        if (hydrated.opening_narration) {
          const openingText = String(hydrated.opening_narration);
          setNarrativeEntries((prev) =>
            prev.slice(-3).some((e) => e.text === openingText)
              ? prev
              : [
                  ...prev,
                  {
                    id: `scene-${hydrated.scene_id}-${Date.now()}`,
                    via: 'via1',
                    actor: 'Mestre',
                    text: openingText,
                    timestamp: new Date().toLocaleTimeString(),
                  },
                ]
          );
        }
        void refreshSideMetadata(hydrated.participants);
      }
    } catch (err: any) {
      setActionError(err?.message || jt('tableTurnSubmitError'));
    } finally {
      advancingSceneRef.current = false;
      setAdvancingScene(false);
    }
  };

  const handleConcludeCampaign = async () => {
    if (concludingRef.current) return;
    concludingRef.current = true;
    setConcluding(true);
    setActionError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/conclude`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          final_notes: finalNotes.trim() || undefined,
          player_id: effectivePlayerId ?? undefined,
          player_code: effectivePlayerCode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCampaignStatus('concluded');
        setProgressPct(100);
        if (data.epilogue) setEpilogueText(String(data.epilogue));
        setShowConcludeModal(false);
      } else if (res.status === 409) {
        setCampaignStatus('concluded');
        setProgressPct(100);
        setShowConcludeModal(false);
      } else {
        setActionError(data.message || `${jt('tableConcludeError')} (HTTP ${res.status})`);
      }
    } catch {
      setActionError(jt('tableConcludeError'));
    } finally {
      concludingRef.current = false;
      setConcluding(false);
    }
  };

  const heroAvatarByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of lobbyHeroes) {
      if (h.avatar_url) map.set(h.name.toLowerCase(), h.avatar_url);
    }
    for (const ent of entities) {
      if (ent.avatarUrl) map.set(ent.name.toLowerCase(), ent.avatarUrl);
    }
    return map;
  }, [lobbyHeroes, entities]);

  const socialSkills: { id: string; ability: SrdAbilityKey }[] = [
    { id: 'persuasion', ability: 'charisma' },
    { id: 'intimidation', ability: 'charisma' },
    { id: 'deception', ability: 'charisma' },
    { id: 'insight', ability: 'wisdom' },
    { id: 'investigation', ability: 'intelligence' },
    { id: 'perception', ability: 'wisdom' },
  ];

  const localizedCampaignStyle =
    campaignStyle === 'roleplay'
      ? jt('lobbyStyleRoleplay')
      : campaignStyle === 'combat'
      ? jt('lobbyStyleCombat')
      : jt('lobbyStyleBalanced');

  // Epilogue / Final Chronicle Screen when concluded
  if (campaignStatus === 'concluded') {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col overflow-y-auto select-text">
        <header className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{jt('backToHubBtn')}</span>
          </Link>
          <span className="px-3 py-1 rounded-full bg-amber-950/70 border border-amber-600/60 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" />
            <span>{jt('tableConcludedBadge')}</span>
          </span>
        </header>

        <main className="max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
          <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/20 border border-amber-700/40 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-widest">
              <Sparkles className="w-4 h-4" />
              <span>{jt('tableEpilogueHeader')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{campaignTitle}</h1>
            <div className="p-4 sm:p-5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm sm:text-base text-slate-200 leading-relaxed">
              <SimpleMarkdown content={epilogueText || jt('tableEpilogueFallback')} />
            </div>
          </div>

          {chronicleItems.length > 0 && (
            <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
                <BookOpen className="w-4 h-4" />
                <h2>
                  {jt('tableFinalChronicleTitle')} ({chronicleItems.length}{' '}
                  {jt('tableFinalChronicleUnit')})
                </h2>
              </div>
              <div className="space-y-3">
                {chronicleItems.map((item, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <div className="text-xs font-bold text-amber-300">{item.title}</div>
                    <SimpleMarkdown content={item.prose} className="text-xs text-slate-300 leading-relaxed" />
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="flex justify-center pt-2">
            <Link
              to="/app"
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{jt('backToHubBtn')}</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-screen h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
      {/* Compact Production Table HUD */}
      <header className="relative z-30 flex items-center justify-between px-2 sm:px-3 py-1.5 bg-slate-900 border-b border-slate-800 shadow-md shrink-0 gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <Link
            to="/app"
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 shrink-0"
            title={jt('backToHubBtn')}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{jt('backToHubBtn')}</span>
          </Link>

          <div className="flex items-center gap-1.5 text-sky-400 font-bold text-xs sm:text-sm tracking-wide min-w-0">
            <Swords className="w-4 h-4 shrink-0" />
            <span className="max-w-[96px] sm:max-w-[240px] lg:max-w-[420px] xl:max-w-none truncate">
              {campaignTitle}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setStageView((v) => (v === 'roleplay' ? 'tactical' : 'roleplay'))}
            className={`px-2 sm:px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer border inline-flex items-center gap-1 shrink-0 whitespace-nowrap ${
              stageView === 'roleplay'
                ? 'bg-purple-950/80 text-purple-200 border-purple-700/60 hover:bg-purple-900/70'
                : 'bg-sky-950/80 text-sky-200 border-sky-700/60 hover:bg-sky-900/70'
            }`}
            title={jt('tableModeTooltip')}
          >
            {stageView === 'roleplay' ? <MapIcon className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
            <span>
              {stageView === 'roleplay' ? jt('tableTacticalModeBtn') : jt('tableRoleplayModeBtn')}
            </span>
          </button>

          {stageView === 'tactical' && (
            <button
              type="button"
              onClick={toggleSceneMode}
              className={`hidden lg:inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer border shrink-0 whitespace-nowrap ${
                sceneMode === 'combat'
                  ? 'bg-rose-950/80 text-rose-300 border-rose-700/60'
                  : 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
              }`}
            >
              {t('modePrefix')}
              {sceneMode === 'combat' ? t('modeCombat') : t('modeDescriptive')}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Desktop inline secondary controls */}
          <div className="hidden xl:flex items-center gap-1.5">
            <BabelTranslatorWidget
              roomId={roomCode || campaignId}
              compact
              onModeChange={handleBabelModeChange}
            />

            <span className="flex items-center gap-1 px-2 py-1 rounded bg-slate-950/70 border border-slate-800 text-[11px] text-slate-300">
              <Radio
                className={`w-3 h-3 ${
                  connectionStatus === 'CONNECTED' ? 'text-emerald-400' : 'text-amber-400'
                }`}
              />
              <span>{connectionStatus === 'CONNECTED' ? jt('tableOnlineLive') : connectionStatus}</span>
            </span>

            <button
              type="button"
              onClick={handleCopyInvite}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-emerald-300 border border-emerald-700/50 cursor-pointer whitespace-nowrap"
            >
              {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedInvite ? jt('hubCopied') : jt('invitePlayersBtn')}</span>
            </button>

            <Link
              to="/app/billing"
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-950/60 border border-amber-700/60 text-amber-200 text-xs font-semibold whitespace-nowrap"
            >
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{totalBalance}</span>
            </Link>

            {stageView === 'tactical' && (
              <button
                type="button"
                onClick={() => setFogEnabled((v) => !v)}
                className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] border border-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 text-indigo-400" />
                <span>{fogEnabled ? t('fogOn') : t('fogOff')}</span>
              </button>
            )}

            {isHostOrSolo && scene && (
              <button
                type="button"
                data-testid="resolve-scene-btn"
                disabled={resolvingScene}
                onClick={() => void handleResolveScene()}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-700/80 hover:bg-indigo-600 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {resolvingScene ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                <span>{resolvingScene ? jt('tableConcludingScene') : jt('tableConcludeSceneBtn')}</span>
              </button>
            )}

            {isHostOrSolo && (
              <button
                type="button"
                onClick={() => setShowConcludeModal(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600/90 hover:bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                title={jt('tableConcludeTitle')}
              >
                <Flag className="w-3 h-3" />
                <span>{jt('tableConcludeBtn')}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={passingTurn || !scene}
            onClick={() => void handlePassTurn()}
            title={t('passTurnTitle')}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            {passingTurn ? (
              <Loader2 className="w-3 h-3 shrink-0 animate-spin" />
            ) : (
              <Play className="w-3 h-3 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {passingTurn ? jt('tablePassingTurn') : t('passTurn')}
            </span>
            <span className="sm:hidden">
              {passingTurn ? '...' : jt('tablePassTurnShort')}
            </span>
          </button>

          {/* Compact overflow menu on mobile/tablet (< xl) */}
          <div className="relative xl:hidden" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
              aria-label={jt('tableMoreMenuLabel')}
              title={jt('tableMoreMenuLabel')}
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>

            {showMoreMenu && (
              <div className="fixed right-2 top-11 z-[75] w-64 p-3 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <Radio
                      className={`w-3 h-3 ${
                        connectionStatus === 'CONNECTED' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    />
                    <span>{connectionStatus === 'CONNECTED' ? jt('tableOnlineLive') : connectionStatus}</span>
                  </span>
                  <Link
                    to="/app/billing"
                    onClick={() => setShowMoreMenu(false)}
                    className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/60 border border-amber-700/60 text-amber-200 font-semibold"
                  >
                    <Coins className="w-3 h-3 text-amber-400" />
                    <span>{totalBalance}</span>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <BabelTranslatorWidget
                    roomId={roomCode || campaignId}
                    compact
                    onModeChange={handleBabelModeChange}
                  />
                </div>

                {stageView === 'tactical' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        toggleSceneMode();
                        setShowMoreMenu(false);
                      }}
                      className={`px-2 py-1.5 rounded text-[10px] font-bold uppercase cursor-pointer border ${
                        sceneMode === 'combat'
                          ? 'bg-rose-950/80 text-rose-300 border-rose-700/60'
                          : 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                      }`}
                    >
                      {t('modePrefix')}
                      {sceneMode === 'combat' ? t('modeCombat') : t('modeDescriptive')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFogEnabled((v) => !v);
                        setShowMoreMenu(false);
                      }}
                      className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] border border-slate-700 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{fogEnabled ? t('fogOn') : t('fogOff')}</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      handleCopyInvite();
                      setShowMoreMenu(false);
                    }}
                    className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-700/50 cursor-pointer"
                  >
                    {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="truncate">{copiedInvite ? jt('hubCopied') : jt('invitePlayersBtn')}</span>
                  </button>
                  {isHostOrSolo && scene && (
                    <button
                      type="button"
                      disabled={resolvingScene}
                      onClick={() => {
                        setShowMoreMenu(false);
                        void handleResolveScene();
                      }}
                      className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-indigo-700/80 hover:bg-indigo-600 disabled:opacity-60 text-white font-bold cursor-pointer"
                    >
                      {resolvingScene ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      <span className="truncate">
                        {resolvingScene ? jt('tableConcludingScene') : jt('tableConcludeSceneBtn')}
                      </span>
                    </button>
                  )}
                  {isHostOrSolo && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowConcludeModal(true);
                        setShowMoreMenu(false);
                      }}
                      className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-amber-600/90 hover:bg-amber-500 text-slate-950 font-bold cursor-pointer"
                    >
                      <Flag className="w-3 h-3" />
                      <span>{jt('tableConcludeBtn')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsSidePanelOpen((v) => !v)}
            className="p-1.5 rounded bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer shrink-0"
            aria-label={isSidePanelOpen ? 'Close side panel' : 'Open side panel'}
          >
            {isSidePanelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Skeleton Act Progress Bar */}
      <div className="bg-slate-900/90 border-b border-slate-800/80 px-3 py-1 flex items-center justify-between gap-3 text-[11px] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-bold uppercase text-[10px] shrink-0">
            {localizedCampaignStyle}
          </span>
          {scene && (
            <span
              data-testid="scene-round-badge"
              className="px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-700/60 text-emerald-300 font-mono font-bold text-[10px] shrink-0"
            >
              {jt('tableRoundLabel')} {scene.round_number}
            </span>
          )}
          <span className="text-slate-300 font-semibold truncate">
            {actTitle && /^(ato|act)\s+\d+/i.test(actTitle)
              ? actTitle
              : `${jt('tableActPrefix')} ${actNumber}: ${actTitle || `${jt('tableActPrefix')} ${actNumber}`}`}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0 w-28 sm:w-52">
          <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
            />
          </div>
          <span className="font-mono text-slate-400 w-8 text-right">{progressPct}%</span>
        </div>
      </div>

      {turnFeedback && (
        <div className="bg-emerald-950/90 border-b border-emerald-700/60 px-3 py-1.5 text-emerald-200 text-xs flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{turnFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setTurnFeedback(null)}
            className="p-0.5 rounded hover:bg-emerald-900/60 text-emerald-200 cursor-pointer"
            aria-label={jt('cancel')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="bg-rose-950/90 border-b border-rose-700/60 px-3 py-1.5 text-rose-200 text-xs flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="p-0.5 rounded hover:bg-rose-900/60 text-rose-200 cursor-pointer"
            aria-label={jt('cancel')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Stage + Multi-tab Side Panel */}
      <div className="flex-1 flex min-h-0 relative">
        <div className="flex-1 relative min-w-0 bg-slate-950 flex flex-col min-h-0">
          {loadError ? (
            <div
              data-testid="campaign-load-error-panel"
              className="flex-1 flex items-center justify-center p-6"
            >
              <div className="max-w-md w-full rounded-2xl bg-slate-900 border border-red-800/60 p-6 text-center space-y-4">
                <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-white">{jt('tableLoadErrorTitle')}</h2>
                  <p className="text-xs text-slate-300">{loadError}</p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setReloadTick((v) => v + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{jt('tableRetryLoadBtn')}</span>
                  </button>
                  <Link
                    to="/app"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{jt('backToHubBtn')}</span>
                  </Link>
                </div>
              </div>
            </div>
          ) : !scene && loadingCampaign ? (
            <div className="flex-1 flex items-center justify-center p-6 text-slate-400">
              <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
            </div>
          ) : !scene && campaignStatus === 'active' ? (
            <div
              data-testid="scene-transition-panel"
              className="flex-1 overflow-y-auto p-4 sm:p-8 flex items-center justify-center"
            >
              <div className="max-w-2xl w-full rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 border border-slate-800 p-6 sm:p-8 space-y-5 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                      pendingSceneClosure?.resolution_reason === 'PartyDefeated'
                        ? 'bg-red-950/60 text-red-200 border-red-700/60'
                        : pendingSceneClosure?.resolution_reason === 'PartyDeparted'
                        ? 'bg-sky-950/60 text-sky-200 border-sky-700/60'
                        : 'bg-emerald-950/60 text-emerald-200 border-emerald-700/60'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {pendingSceneClosure?.resolution_reason === 'PartyDefeated'
                        ? jt('tableResolutionDefeated')
                        : pendingSceneClosure?.resolution_reason === 'PartyDeparted'
                        ? jt('tableResolutionDeparted')
                        : pendingSceneClosure?.resolution_reason === 'ManualResolution'
                        ? jt('tableResolutionManual')
                        : jt('tableResolutionVictory')}
                    </span>
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    {jt('tableActPrefix')} {actNumber}/{totalActs} · {progressPct}%
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                    {actTitle || jt('tableNextSceneTitle')}
                  </h2>
                  {pendingSceneClosure?.scene_summary &&
                    !pendingSceneClosure.scene_summary.includes('(Motivo:') && (
                      <p className="text-xs text-slate-300">{pendingSceneClosure.scene_summary}</p>
                    )}
                  {pendingSceneClosure?.next_act_title &&
                    !pendingSceneClosure?.campaign_ready_to_conclude &&
                    pendingSceneClosure.next_act_title !== actTitle && (
                      <p className="text-xs text-amber-300 font-semibold">
                        {jt('tableActPrefix')} {pendingSceneClosure.next_act_number ?? actNumber}:{' '}
                        {pendingSceneClosure.next_act_title}
                      </p>
                    )}
                </div>

                {pendingSceneClosure?.polished_chapter_text && (
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 max-h-60 overflow-y-auto">
                    <SimpleMarkdown
                      content={pendingSceneClosure.polished_chapter_text}
                      className="text-sm text-slate-200 leading-relaxed"
                    />
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  {!isHostOrSolo ? (
                    <div className="w-full flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-800/70 border border-slate-700 text-xs text-slate-300">
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400 shrink-0" />
                      <span>{jt('tableWaitingHostNextScene')}</span>
                    </div>
                  ) : pendingSceneClosure?.campaign_ready_to_conclude || allActsCompleted ? (
                    <button
                      type="button"
                      data-testid="conclude-campaign-cta"
                      onClick={() => setShowConcludeModal(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold cursor-pointer shadow-lg shadow-amber-900/30"
                    >
                      <Flag className="w-4 h-4" />
                      <span>{jt('tableGenerateEpilogueCta')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="next-scene-cta"
                      disabled={advancingScene}
                      onClick={() => void handleStartNextScene()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-extrabold cursor-pointer shadow-lg shadow-emerald-950/40"
                    >
                      {advancingScene ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{jt('tableStartingNextScene')}</span>
                        </>
                      ) : (
                        <>
                          <FastForward className="w-4 h-4" />
                          <span>
                            {pendingSceneClosure?.resolution_reason === 'PartyDefeated'
                              ? jt('tableRecoverPartyCta')
                              : pendingSceneClosure?.resolution_reason === 'PartyDeparted'
                              ? jt('tableRegroupCta')
                              : `${jt('tableNextActCta')} ${pendingSceneClosure?.next_act_number ?? actNumber + 1}`}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : stageView === 'roleplay' ? (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 select-text">
              {/* Scene Narrative Header */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-purple-950/30 border border-purple-800/40 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{jt('tableRoleplayStage')}</span>
                </div>
                <h2 className="text-xl font-extrabold text-white">
                  {scene?.title || actTitle}
                </h2>
                {scene?.location && (
                  <div className="text-xs text-slate-400">
                    {jt('tableLocationLabel')}: {scene.location}
                  </div>
                )}
                {(scene?.opening_narration || worldPrologue) && (
                  <SimpleMarkdown
                    content={scene?.opening_narration || worldPrologue || ''}
                    className="text-sm text-slate-200 leading-relaxed pt-1"
                  />
                )}
              </div>

              {/* Scene Objectives & Suggested Actions in Roleplay View */}
              {(Boolean(scene?.objectives?.length) || Boolean(scene?.scenario_options?.length)) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {scene?.objectives && scene.objectives.length > 0 && (
                    <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wider">
                        <ListChecks className="w-4 h-4" />
                        <span>{jt('tableObjectivesBtn')}</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-300">
                        {scene.objectives.map((obj, idx) => (
                          <li key={obj.id || idx} className="flex items-start gap-2">
                            {obj.completed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                            )}
                            <span className={obj.completed ? 'line-through text-slate-500' : ''}>
                              {obj.description}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {scene?.scenario_options && scene.scenario_options.length > 0 && (
                    <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-sky-300 uppercase tracking-wider">
                        <Compass className="w-4 h-4" />
                        <span>{jt('tableScenarioActions')}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {scene.scenario_options
                          .filter((opt) => !(scene.consumed_scenario_options ?? []).includes(opt.id))
                          .map((opt, idx) => {
                            const label = opt.title || opt.text || opt.description || opt.id;
                            const payload = opt.description || opt.text || opt.title || opt.id;
                            return (
                              <button
                                key={opt.id || idx}
                                type="button"
                                disabled={submittingTurn}
                                onClick={() => void handleNarrativeSubmit('via3', payload, { actionId: opt.id })}
                                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 disabled:opacity-50 border border-sky-700/50 text-xs text-sky-200 font-semibold cursor-pointer transition-colors text-left"
                              >
                                {label}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Hero & NPC Portraits */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {jt('tableParticipantsTitle')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {(scene?.participants ?? []).map((p) => {
                    const avUrl = heroAvatarByName.get(p.name.toLowerCase()) || null;
                    const isActive = p.id === activeTurnTokenId;
                    const isAllyNpc = !p.is_hostile && !p.is_player;
                    return (
                      <div
                        key={p.id}
                        className={`p-3 rounded-xl border flex items-center gap-3 ${
                          isActive
                            ? 'bg-sky-950/40 border-sky-500/70'
                            : 'bg-slate-900 border-slate-800'
                        }`}
                      >
                        <AvatarSprite
                          avatarUrl={p.token_image || avUrl}
                          row={p.sprite_coords?.row}
                          col={p.sprite_coords?.col}
                          name={p.name}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white truncate">{p.name}</span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                p.is_hostile
                                  ? 'bg-rose-950 text-rose-300'
                                  : isAllyNpc
                                  ? 'bg-cyan-950 text-cyan-300'
                                  : 'bg-emerald-950 text-emerald-300'
                              }`}
                            >
                              {p.is_hostile
                                ? jt('tableHostileBadge')
                                : p.is_player
                                ? jt('tableHeroBadge')
                                : jt('tableNpcBadge')}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {p.token_role || jt('lobbyDefaultAdventurer')} · HP {p.current_hp}/{p.max_hp} ·{' '}
                            {jt('charsAcLabel')} {p.armor_class}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Social Skill Checks */}
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  <Dices className="w-4 h-4" />
                  <span>{jt('tableSocialChecksTitle')}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {socialSkills.map((sk) => {
                    const skillName = localizeSrdTerm(locale, 'skill', sk.id);
                    const abilityShort = localizeAbility(locale, sk.ability).short;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        disabled={submittingTurn}
                        onClick={() =>
                          void handleNarrativeSubmit(
                            'via2',
                            `${skillName} (${abilityShort})`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 disabled:opacity-50 border border-slate-700 text-xs text-slate-200 font-semibold cursor-pointer transition-colors"
                      >
                        {skillName} ({abilityShort})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Living World State */}
              {entities.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                    <Users className="w-4 h-4" />
                    <span>
                      {jt('tableLivingWorldTitle')} ({entities.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {entities.slice(0, 8).map((ent) => (
                      <div
                        key={ent.id}
                        className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2.5"
                      >
                        <AvatarSprite avatarUrl={ent.avatarUrl} name={ent.name} size="xs" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{ent.name}</div>
                          {ent.role && (
                            <div className="text-[11px] text-slate-400 truncate">{ent.role}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Compact Initiative Turn Strip */}
              {scene && scene.participants.length > 0 && (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900/85 border-b border-slate-800/80 overflow-x-auto shrink-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-950/80 border border-emerald-800/60 px-1.5 py-0.5 rounded shrink-0">
                    {jt('tableRoundLabel')} {scene.round_number}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 pr-1">
                    {jt('tableInitiativeLabel')}
                  </span>
                  {[...scene.participants]
                    .sort((a, b) => b.initiative - a.initiative)
                    .map((p) => {
                      const isTurn = p.id === activeTurnTokenId;
                      const avUrl = p.token_image || heroAvatarByName.get(p.name.toLowerCase()) || null;
                      const isAlly = !p.is_hostile && !p.is_player;
                      const ringCls = isTurn
                        ? 'border-amber-400 bg-amber-950/50 shadow-sm shadow-amber-500/20'
                        : p.is_hostile
                        ? 'border-rose-800/70 bg-slate-950/90 hover:border-rose-500/70'
                        : isAlly
                        ? 'border-cyan-800/70 bg-slate-950/90 hover:border-cyan-500/70'
                        : 'border-sky-800/70 bg-slate-950/90 hover:border-sky-500/70';
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => selectToken(p.id)}
                          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[11px] shrink-0 cursor-pointer transition-colors ${ringCls}`}
                          title={`${p.name} • HP ${p.current_hp}/${p.max_hp} • ${jt('charsAcLabel')} ${p.armor_class}`}
                        >
                          <AvatarSprite
                            avatarUrl={avUrl}
                            row={p.sprite_coords?.row}
                            col={p.sprite_coords?.col}
                            name={p.name}
                            size="xs"
                          />
                          <span className="font-semibold text-slate-100 max-w-[84px] truncate">
                            {p.name.split(' ')[0]}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {p.initiative}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}

              {/* Konva Tactical Canvas Container (Obstructed-free ViewportControls) */}
              <div className="flex-1 relative min-h-[200px] min-w-0">
                <ErrorBoundary>
                  <TacticalScene fogEnabled={fogEnabled} />
                </ErrorBoundary>
                <TokenHoverCard />
                <ObstacleHoverCard />
              </div>
            </>
          )}

          {/* Class Action Cockpit (Beginner-friendly D&D 5e Action Bar by Class & Level) */}
          {scene && controlledHero && (stageView === 'tactical' || scene.in_combat) && (
            <ClassActionCockpit
              hero={controlledHero}
              heroClassName={controlledHeroMeta.className}
              heroLevel={controlledHeroMeta.level}
              hostiles={scene.participants.filter((p) => !p.is_player && p.is_hostile)}
              selectedTokenId={selectedTokenId}
              onSelectTargetToken={(tid) => selectToken(tid)}
              onExecuteAction={({ via, actionId, payload }) =>
                void handleNarrativeSubmit(via, payload, { actionId })
              }
              disabled={submittingTurn}
              pendingActionId={pendingActionId}
              inCombat={Boolean(scene.in_combat)}
              isMyTurn={
                !scene.in_combat ||
                !activeParticipant ||
                !activeParticipant.is_player ||
                activeParticipant.id === controlledHero.id
              }
              activeTurnActorName={activeParticipant?.name}
              locale={locale}
              jt={jt}
            />
          )}

          {/* Scenario Options & Objectives Bar */}
          {scene && (Boolean(scene.scenario_options?.length) || Boolean(scene.objectives?.length)) && stageView === 'tactical' && (
            <div className="relative z-20 bg-slate-950 border-t border-slate-800/80 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0 text-[11px]">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(scene.scenario_options ?? [])
                  .filter((opt) => !(scene.consumed_scenario_options ?? []).includes(opt.id))
                  .slice(0, 2)
                  .map((opt, idx) => {
                    const label = opt.title || opt.text || opt.description || opt.id;
                    const payload = opt.description || opt.text || opt.title || opt.id;
                    return (
                      <button
                        key={opt.id || idx}
                        type="button"
                        disabled={submittingTurn}
                        onClick={() => void handleNarrativeSubmit('via3', payload, { actionId: opt.id })}
                        className="inline-flex items-center px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-50 border border-slate-700 text-[10px] text-sky-200 font-semibold cursor-pointer max-w-[200px] truncate"
                        title={payload}
                      >
                        {label}
                      </button>
                    );
                  })}
              </div>

              {scene.objectives && scene.objectives.length > 0 && (
                <div className="relative ml-auto">
                  <button
                    type="button"
                    onClick={() => setShowObjectivesPopover((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-950/60 hover:bg-amber-900/60 border border-amber-700/60 text-amber-200 font-semibold cursor-pointer"
                  >
                    <ListChecks className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      {jt('tableObjectivesBtn')} ({scene.objectives.length})
                    </span>
                  </button>

                  {showObjectivesPopover && (
                    <div className="absolute right-0 bottom-full mb-2 w-72 sm:w-80 p-3 rounded-xl bg-slate-900 border border-amber-700/60 shadow-2xl space-y-2 z-50">
                      <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                        <span>{jt('tableObjectivesBtn')}</span>
                        <button
                          type="button"
                          onClick={() => setShowObjectivesPopover(false)}
                          className="text-slate-400 hover:text-white cursor-pointer"
                          aria-label={jt('cancel')}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-200">
                        {scene.objectives.map((obj, idx) => (
                          <li key={obj.id || idx} className="flex items-start gap-2">
                            {obj.completed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                            )}
                            <span className={obj.completed ? 'line-through text-slate-500' : ''}>
                              {obj.description}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {isSidePanelOpen && (
          <>
            <div
              onClick={() => setIsSidePanelOpen(false)}
              className="fixed inset-0 z-30 bg-black/50 md:hidden"
              aria-hidden="true"
            />
            <aside className="fixed inset-y-0 right-0 z-40 w-[90vw] max-w-sm md:static md:w-80 lg:w-96 bg-slate-900 border-l border-slate-800 flex flex-col min-h-0 shrink-0 shadow-2xl md:shadow-none">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800 md:hidden">
                <span className="text-xs font-bold text-slate-300">{campaignTitle}</span>
                <button
                  type="button"
                  onClick={() => setIsSidePanelOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {/* Tabs */}
              <div className="grid grid-cols-4 border-b border-slate-800 text-[11px] font-semibold">
                {[
                  { id: 'narrative' as SideTab, icon: Compass, label: jt('tabNarrative') },
                  { id: 'chat' as SideTab, icon: MessageSquare, label: jt('tabChat') },
                  { id: 'chronicle' as SideTab, icon: BookOpen, label: jt('tabChronicle') },
                  { id: 'entities' as SideTab, icon: Users, label: jt('tabEntities') },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2.5 flex flex-col items-center gap-1 cursor-pointer border-b-2 transition-colors ${
                      activeTab === tab.id
                        ? 'border-sky-500 text-sky-300 bg-slate-800/60'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    <span className="truncate max-w-full px-1">{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              {activeTab === 'narrative' && (
                <>
                  <div className="flex-1 overflow-y-auto p-3 min-h-0">
                    <NarrativeFeed entries={narrativeEntries} fullHeight />
                  </div>
                  <div className="p-3 border-t border-slate-800">
                    <TresViasComposer
                      onSubmitAction={handleNarrativeSubmit}
                      disabled={submittingTurn}
                    />
                  </div>
                </>
              )}

              {activeTab === 'chat' && (
                <>
                  {babelError && (
                    <div className="mx-3 mt-2 p-2 rounded-lg bg-rose-950/70 border border-rose-700/60 text-rose-200 text-[11px] flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{babelError}</span>
                    </div>
                  )}
                  <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                    {chatMessages.map((m) => {
                      const translated = getBabelTranslation(m.id);
                      return (
                        <div key={m.id} className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                          <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                            <span className="font-bold text-sky-400">{m.sender}</span>
                            <span>{m.time}</span>
                          </div>
                          <div className="text-slate-200 select-text break-words">{m.text}</div>
                          {translated && (
                            <div className="mt-1.5 pt-1.5 border-t border-indigo-800/50 text-[11px] text-indigo-200 select-text">
                              {translated}
                            </div>
                          )}
                          {babelActive && !translated && (
                            <button
                              type="button"
                              disabled={translatingId === m.id}
                              onClick={() => void handleBabelTranslateMsg(m.id, m.text)}
                              className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-indigo-300 hover:text-indigo-200 font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <Languages className="w-3 h-3" />
                              <span>
                                {translatingId === m.id
                                  ? jt('tableBabelTranslating')
                                  : jt('tableBabelTranslateMsg')}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={handleSendChat} className="p-3 border-t border-slate-800 flex gap-2">
                    <input
                      id="table-chat-input"
                      name="tableChat"
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={jt('chatPlaceholder')}
                      aria-label={jt('chatPlaceholder')}
                      className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="submit"
                      disabled={sendingChat || !chatInput.trim()}
                      className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white cursor-pointer"
                      aria-label="Send message"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </>
              )}

              {activeTab === 'chronicle' && (
                <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs text-slate-300">
                  {chronicleItems.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">—</p>
                  ) : (
                    chronicleItems.map((item, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 select-text space-y-1">
                        <div className="font-bold text-amber-300 text-[11px]">{item.title}</div>
                        <SimpleMarkdown content={item.prose} className="text-slate-300 leading-relaxed" />
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'entities' && (
                <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs text-slate-300">
                  {entities.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">—</p>
                  ) : (
                    entities.map((ent) => (
                      <div key={ent.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-2.5">
                        <AvatarSprite avatarUrl={ent.avatarUrl} name={ent.name} size="xs" />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-white truncate">{ent.name}</div>
                          {ent.role && <div className="text-[11px] text-slate-400 truncate">{ent.role}</div>}
                          {typeof ent.hp === 'number' && typeof ent.maxHp === 'number' && (
                            <div className="text-[10px] text-emerald-400">
                              HP {ent.hp}/{ent.maxHp}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </aside>
          </>
        )}
      </div>

      {/* Conclude Campaign Confirmation Modal */}
      {showConcludeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full p-6 rounded-2xl bg-slate-900 border border-amber-700/60 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <Flag className="w-5 h-5" />
              <h3>{jt('tableConcludeTitle')}</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{jt('tableConcludeDesc')}</p>
            <textarea
              rows={3}
              value={finalNotes}
              onChange={(e) => setFinalNotes(e.target.value)}
              placeholder={jt('tableConcludePlaceholder')}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={concluding}
                onClick={() => setShowConcludeModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                {jt('cancel')}
              </button>
              <button
                type="button"
                disabled={concluding}
                onClick={() => void handleConcludeCampaign()}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer"
              >
                {concluding ? jt('tableConcludingBtn') : jt('tableConcludeConfirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 402 Insufficient Tokens Modal (keeps table alive!) */}
      {showTopUpModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full p-6 rounded-2xl bg-slate-900 border border-amber-700/60 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <Coins className="w-5 h-5" />
              <h3>{jt('insufficientTokensTitle')}</h3>
            </div>
            <p className="text-sm text-slate-300">{jt('insufficientTokensDesc')}</p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTopUpModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                {jt('cancel')}
              </button>
              <Link
                to="/app/billing"
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs"
              >
                {jt('insufficientTokensCta')}
              </Link>
            </div>
          </div>
        </div>
      )}
      {showFormalPrologue && worldPrologue && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Crônica de Abertura"
        >
          <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-slate-900/95 border border-amber-500/40 shadow-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-800 bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                Crônica de Abertura · Prólogo
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
                {actTitle || 'Início da Jornada'}
              </h2>
            </div>
            <div className="px-6 py-6 overflow-y-auto flex-1">
              <p className="font-serif text-[15px] sm:text-base leading-relaxed text-slate-200 whitespace-pre-line">
                {worldPrologue}
              </p>
            </div>
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem(`loreia_prologue_seen_${campaignId}`, '1');
                  } catch {
                    // ignore storage errors
                  }
                  setShowFormalPrologue(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Iniciar Jornada
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
