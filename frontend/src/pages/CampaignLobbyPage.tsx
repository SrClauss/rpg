import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LiveProgressBar } from '../components/LiveProgressBar';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Globe,
  Languages,
  MessageSquare,
  Plus,
  Radio,
  Send,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  UserPlus,
  Users,
  AlertCircle,
} from 'lucide-react';
import { wsService, type ConnectionStatus } from '../api/websocket';
import { AVATAR_CATALOG, type AvatarEntry } from '../data/avatarCatalog';
import { AvatarSprite, formatSpritesheetAvatarUrl } from '../components/AvatarSprite';
import { BabelTranslatorWidget } from '../components/babel/BabelTranslatorWidget';
import {
  FullSrdSheetBuilder,
  type SrdSheetBuilderValue,
} from '../components/character/FullSrdSheetBuilder';
import { useAuthStore } from '../stores/useAuthStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';
import { localizeSrdTerm } from '../data/srdI18n';
import { useBabelMessageTranslator } from '../hooks/useBabelMessageTranslator';
import type { LobbyHeroSelection, PlayerSlot, WorldBriefing } from '../types';
import {
  SRD_CLASSES,
  SRD_RACES,
  computeHeroProgressionStats,
  normalizeClassId,
  normalizeRaceId,
} from '../data/srdClassProgression';
import { ClassLevelUpModal, type SubclassOverride } from '../components/ClassLevelUpModal';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

interface SavedCharacterItem {
  id: string;
  name: string;
  race: string;
  class: string;
  max_hp?: number;
  armor_class?: number;
  speed?: number;
  speed_ft?: number;
  avatar?: {
    sheet_url: string;
    row: number;
    col: number;
  } | null;
  ability_scores?: Record<string, number>;
}

interface LobbyChatMessage {
  id: string;
  sender_id: string;
  sender_name: string;
  text: string;
  timestamp: string;
  isSystem?: boolean;
}

interface StoredPlayerSession {
  player_id?: string;
  player_code?: string;
  player_name?: string;
  room_code?: string;
  is_host?: boolean;
}

function deriveQuickHeroStats(className: string): { hp: number; ac: number } {
  const cls = className.trim().toLowerCase();
  if (cls === 'barbarian') return { hp: 14, ac: 14 };
  if (cls === 'fighter' || cls === 'paladin') return { hp: 12, ac: 16 };
  if (cls === 'ranger') return { hp: 12, ac: 15 };
  if (cls === 'cleric' || cls === 'druid') return { hp: 10, ac: 15 };
  if (cls === 'monk' || cls === 'rogue') return { hp: 10, ac: 14 };
  if (cls === 'bard' || cls === 'warlock') return { hp: 10, ac: 13 };
  if (cls === 'wizard' || cls === 'sorcerer') return { hp: 8, ac: 12 };
  return { hp: 10, ac: 14 };
}

export const CampaignLobbyPage: React.FC = () => {
  const { id: campaignId = '' } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuthStore();
  const { locale, jt } = useJourneyI18n();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [mode, setMode] = useState<'solo' | 'group'>('solo');
  const [style, setStyle] = useState<string>('balanced');
  const [hostPlayerId, setHostPlayerId] = useState<string>('');
  const [worldBriefing, setWorldBriefing] = useState<WorldBriefing | null>(null);
  const [lobbyHeroes, setLobbyHeroes] = useState<LobbyHeroSelection[]>([]);
  const [playerSlots, setPlayerSlots] = useState<PlayerSlot[]>([]);
  const [startingLevel, setStartingLevel] = useState<number>(1);
  const [subclassOverrides, setSubclassOverrides] = useState<SubclassOverride[]>([]);

  const [wsStatus, setWsStatus] = useState<ConnectionStatus>(wsService.getStatus());
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Saved characters + Quick hero builder
  const [savedCharacters, setSavedCharacters] = useState<SavedCharacterItem[]>([]);
  const [builderTab, setBuilderTab] = useState<'quick' | 'saved'>('quick');
  const [heroName, setHeroName] = useState(user?.name || '');
  const [heroRace, setHeroRace] = useState<string>('human');
  const [heroClass, setHeroClass] = useState<string>('fighter');
  const [selectedSkillProfs, setSelectedSkillProfs] = useState<string[]>([]);
  const [srdSheet, setSrdSheet] = useState<SrdSheetBuilderValue | null>(null);
  const handleSrdSheetChange = useCallback((val: SrdSheetBuilderValue) => {
    setSrdSheet(val);
  }, []);
  const [quickProgression, setQuickProgression] = useState<
    ReturnType<typeof computeHeroProgressionStats> | null
  >(null);
  const [levelUpTarget, setLevelUpTarget] = useState<
    | { mode: 'quick' }
    | {
        mode: 'existing';
        heroId: string;
        name: string;
        race: string;
        className: string;
        stats: Record<string, unknown>;
      }
    | null
  >(null);
  const [avatarSearch, setAvatarSearch] = useState('');
  const [avatarClassFilter, setAvatarClassFilter] = useState('all');
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarEntry>(AVATAR_CATALOG[0]);
  const [savingHeroes, setSavingHeroes] = useState(false);
  const savingHeroesRef = useRef(false);

  // Lobby chat (0 tokens) + Babel translation
  const [chatMessages, setChatMessages] = useState<LobbyChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const {
    babelActive,
    translatingId,
    babelError,
    handleModeChange: handleBabelModeChange,
    translateMessage: handleBabelTranslateMsg,
    getTranslation: getBabelTranslation,
  } = useBabelMessageTranslator(roomCode || campaignId);

  // Start first scene double-submit guard
  const [startingScene, setStartingScene] = useState(false);
  const [progressJobId, setProgressJobId] = useState<string | null>(null);
  const startingSceneRef = useRef(false);

  const playerSession: StoredPlayerSession = useMemo(() => {
    try {
      const raw = sessionStorage.getItem(`rpg_player_${campaignId}`);
      if (raw) return JSON.parse(raw) as StoredPlayerSession;
    } catch {
      // ignore
    }
    return {};
  }, [campaignId]);

  const currentPlayerId = useMemo(() => {
    if (playerSession.player_id) return playerSession.player_id;
    if (user?.id) return user.id;
    return hostPlayerId || 'player_host';
  }, [playerSession.player_id, user?.id, hostPlayerId]);

  const currentPlayerName = useMemo(() => {
    return playerSession.player_name || user?.name || jt('lobbyDefaultAdventurer');
  }, [playerSession.player_name, user?.name, jt]);

  const uniqueClasses = useMemo(() => {
    const set = new Set<string>();
    for (const entry of AVATAR_CATALOG) {
      set.add(entry.class);
    }
    return Array.from(set).sort();
  }, []);

  const filteredAvatars = useMemo(() => {
    const q = avatarSearch.trim().toLowerCase();
    return AVATAR_CATALOG.filter((a) => {
      if (avatarClassFilter !== 'all' && a.class !== avatarClassFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.race.toLowerCase().includes(q) ||
        a.class.toLowerCase().includes(q)
      );
    }).slice(0, 40);
  }, [avatarSearch, avatarClassFilter]);

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }, [token]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Initial load: campaign state + saved characters + WebSocket
  useEffect(() => {
    let active = true;
    const unsubs: Array<() => void> = [];

    const init = async () => {
      setLoading(true);
      setError(null);
      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        const [stateRes, charsRes] = await Promise.all([
          fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/state`, { headers }),
          fetch(`${API_BASE}/api/characters`, { headers }).catch(() => null),
        ]);

        if (!active) return;

        if (!stateRes.ok) {
          const errData = await stateRes.json().catch(() => ({}));
          setError(errData.message || `HTTP ${stateRes.status}`);
          setLoading(false);
          return;
        }

        const data = await stateRes.json();

        if (data.status === 'active' || data.status === 'concluded' || data.status === 'completed') {
          navigate(`/app/campaign/${encodeURIComponent(campaignId)}`, { replace: true });
          return;
        }

        const resolvedRoom = String(data.room_code || campaignId);
        setTitle(String(data.title || ''));
        setRoomCode(resolvedRoom);
        setMode(data.mode === 'group' ? 'group' : 'solo');
        setStyle(String(data.style || 'balanced'));
        setStartingLevel(Math.max(1, Math.min(20, Number(data.starting_level) || 1)));
        setSubclassOverrides(
          Array.isArray(data.subclass_overrides) ? data.subclass_overrides : []
        );
        setHostPlayerId(String(data.host_player_id || ''));
        setWorldBriefing(data.world_briefing || null);
        setLobbyHeroes(Array.isArray(data.lobby_heroes) ? data.lobby_heroes : []);
        if (Array.isArray(data.player_slots)) {
          setPlayerSlots(data.player_slots);
        }

        if (charsRes && charsRes.ok) {
          const cData = await charsRes.json().catch(() => []);
          const list = Array.isArray(cData) ? cData : cData.characters ?? [];
          setSavedCharacters(list);
        }

        unsubs.push(wsService.onStatusChange(setWsStatus));

        unsubs.push(
          wsService.on('INITIAL_SYNC', (ev) => {
            if (ev.status === 'active' || ev.status === 'concluded') {
              navigate(`/app/campaign/${encodeURIComponent(campaignId)}`, { replace: true });
              return;
            }
            if (ev.world_briefing) setWorldBriefing(ev.world_briefing);
            if (Array.isArray(ev.lobby_heroes)) setLobbyHeroes(ev.lobby_heroes);
            if (Array.isArray(ev.player_slots)) setPlayerSlots(ev.player_slots);
          })
        );

        unsubs.push(
          wsService.on('LOBBY_UPDATED', (ev) => {
            if (Array.isArray(ev.lobby_heroes)) setLobbyHeroes(ev.lobby_heroes);
            if (Array.isArray(ev.player_slots)) setPlayerSlots(ev.player_slots);
          })
        );

        unsubs.push(
          wsService.on('PLAYER_JOINED', (ev) => {
            if (Array.isArray(ev.player_slots)) setPlayerSlots(ev.player_slots);
            setChatMessages((prev) => [
              ...prev,
              {
                id: `join-${Date.now()}-${ev.player_id}`,
                sender_id: 'system',
                sender_name: 'Sistema',
                text: `${ev.player_name} → ${jt('lobbyRoomPrefix')}`,
                timestamp: new Date().toISOString(),
                isSystem: true,
              },
            ]);
          })
        );

        unsubs.push(
          wsService.on('LOBBY_CHAT', (ev) => {
            setChatMessages((prev) => {
              const dup = prev.some(
                (m) =>
                  m.sender_id === ev.sender_id &&
                  m.text === ev.text &&
                  Math.abs(new Date(m.timestamp).getTime() - new Date(ev.timestamp).getTime()) < 5000
              );
              if (dup) return prev;
              return [
                ...prev,
                {
                  id: `${ev.timestamp}-${ev.sender_id}-${Math.random().toString(36).slice(2, 6)}`,
                  sender_id: ev.sender_id,
                  sender_name: ev.sender_name,
                  text: ev.text,
                  timestamp: ev.timestamp,
                },
              ];
            });
          })
        );

        unsubs.push(
          wsService.on('SCENE_STARTED', () => {
            navigate(`/app/campaign/${encodeURIComponent(campaignId)}`, { replace: true });
          })
        );

        wsService.connect(resolvedRoom);
      } catch {
        if (active) setError(jt('lobbySyncConnError'));
      } finally {
        if (active) setLoading(false);
      }
    };

    void init();
    return () => {
      active = false;
      unsubs.forEach((u) => u());
      wsService.disconnect();
    };
  }, [campaignId, token, navigate, jt]);

  const syncHeroesToServer = async (heroesPayload: Array<Record<string, unknown>>) => {
    if (savingHeroesRef.current) return;
    savingHeroesRef.current = true;
    setSavingHeroes(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/lobby/select-heroes`,
        {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            player_id: currentPlayerId,
            heroes: heroesPayload,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        return;
      }
      if (Array.isArray(data.lobby_heroes)) setLobbyHeroes(data.lobby_heroes);
      if (Array.isArray(data.player_slots)) setPlayerSlots(data.player_slots);
    } catch {
      setError(jt('lobbySyncConnError'));
    } finally {
      savingHeroesRef.current = false;
      setSavingHeroes(false);
    }
  };

  const handleAddQuickHero = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = heroName.trim() || selectedAvatar.name;
    const avatarUrl = formatSpritesheetAvatarUrl(
      selectedAvatar.sheetUrl,
      selectedAvatar.row,
      selectedAvatar.col
    );
    const effectiveStats =
      quickProgression && quickProgression.level === startingLevel
        ? quickProgression
        : computeHeroProgressionStats({
            raceId: heroRace,
            classId: heroClass,
            level: startingLevel,
            subclass: '',
            asiChoices: [],
            selectedSpells: [],
            hpMethod: 'average',
          });

    const newHeroPayload = {
      player_id: currentPlayerId,
      name: cleanName,
      race: heroRace,
      class_name: heroClass,
      avatar_url: avatarUrl,
      stats: {
        hp: effectiveStats.hp,
        ac: effectiveStats.ac,
        speed: effectiveStats.speed,
        level: effectiveStats.level,
        subclass: effectiveStats.subclass,
        fightingStyle: effectiveStats.fightingStyle,
        spellSlots: effectiveStats.spellSlots,
        features: effectiveStats.features,
        spells: effectiveStats.spells,
        savingThrowProficiencies: effectiveStats.savingThrowProficiencies,
        skillProficiencies: srdSheet?.proficient_skills ?? selectedSkillProfs,
        proficient_skills: srdSheet?.proficient_skills ?? selectedSkillProfs,
        ...(srdSheet
          ? {
              ability_scores: srdSheet.ability_scores,
              alignment: srdSheet.alignment,
              background: srdSheet.background,
              languages: srdSheet.languages,
            }
          : {}),
        ...effectiveStats.scores,
        ...(srdSheet?.ability_scores ?? {}),
        sheetUrl: selectedAvatar.sheetUrl,
        row: selectedAvatar.row,
        col: selectedAvatar.col,
      },
    };

    if (mode === 'solo') {
      if (lobbyHeroes.length >= 6) {
        setError(jt('lobbyMaxHeroesError'));
        return;
      }
      const combined = [
        ...lobbyHeroes.map((h) => ({
          hero_id: h.hero_id,
          player_id: h.owner_player_id,
          name: h.name,
          race: h.race,
          class_name: h.class_name,
          avatar_url: h.avatar_url,
          stats: h.stats ?? {},
        })),
        newHeroPayload,
      ];
      await syncHeroesToServer(combined);
      setHeroName('');
      setQuickProgression(null);
    } else {
      await syncHeroesToServer([newHeroPayload]);
    }
  };

  const handleSelectSavedCharacter = async (char: SavedCharacterItem) => {
    const avatarUrl = char.avatar
      ? formatSpritesheetAvatarUrl(char.avatar.sheet_url, char.avatar.row, char.avatar.col)
      : undefined;
    const derived = deriveQuickHeroStats(char.class);

    const newHeroPayload = {
      hero_id: mode === 'solo' ? char.id : undefined,
      player_id: currentPlayerId,
      name: char.name,
      race: char.race,
      class_name: char.class,
      avatar_url: avatarUrl,
      stats: {
        hp: char.max_hp ?? derived.hp,
        ac: char.armor_class ?? derived.ac,
        ...(typeof (char.speed ?? char.speed_ft) === 'number'
          ? { speed: char.speed ?? char.speed_ft }
          : {}),
        ...(char.ability_scores ?? {}),
      },
    };

    if (mode === 'solo') {
      if (lobbyHeroes.length >= 6) {
        setError(jt('lobbyMaxHeroesError'));
        return;
      }
      if (lobbyHeroes.some((h) => h.hero_id === char.id)) {
        setError(`${char.name} ${jt('lobbyAlreadyInPartyError')}`);
        return;
      }
      const combined = [
        ...lobbyHeroes.map((h) => ({
          hero_id: h.hero_id,
          player_id: h.owner_player_id,
          name: h.name,
          race: h.race,
          class_name: h.class_name,
          avatar_url: h.avatar_url,
          stats: h.stats ?? {},
        })),
        newHeroPayload,
      ];
      await syncHeroesToServer(combined);
    } else {
      await syncHeroesToServer([newHeroPayload]);
    }
  };

  const handleRemoveHero = async (heroId: string) => {
    if (mode !== 'solo') return;
    const remaining = lobbyHeroes.filter((h) => h.hero_id !== heroId);
    if (remaining.length === 0) {
      setError(jt('lobbyMinOneHeroError'));
      return;
    }
    await syncHeroesToServer(
      remaining.map((h) => ({
        hero_id: h.hero_id,
        player_id: h.owner_player_id,
        name: h.name,
        race: h.race,
        class_name: h.class_name,
        avatar_url: h.avatar_url,
        stats: h.stats ?? {},
      }))
    );
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || sendingChat) return;
    setSendingChat(true);
    setChatError(null);
    setChatInput('');
    try {
      const res = await fetch(
        `${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/lobby/chat`,
        {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            sender_id: currentPlayerId,
            sender_name: currentPlayerName,
            text,
          }),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setChatInput(text);
        setChatError(data.message || jt('lobbyChatSendError'));
      } else if (wsStatus !== 'CONNECTED') {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `local-${Date.now()}`,
            sender_id: currentPlayerId,
            sender_name: currentPlayerName,
            text,
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      setChatInput(text);
      setChatError(jt('lobbyChatSendError'));
    } finally {
      setSendingChat(false);
    }
  };

  const handleStartFirstScene = async () => {
    if (startingSceneRef.current || lobbyHeroes.length === 0) return;
    startingSceneRef.current = true;
    const jobId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `scene_${Date.now()}`;
    setProgressJobId(jobId);
    setStartingScene(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/start-first-scene`,
        {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            player_id: playerSession.player_id || currentPlayerId,
            player_code: playerSession.player_code,
            progress_job_id: jobId,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 409) {
          navigate(`/app/campaign/${encodeURIComponent(campaignId)}`, { replace: true });
          return;
        }
        setError(data.message || `HTTP ${res.status}`);
        startingSceneRef.current = false;
        setStartingScene(false);
        return;
      }
      navigate(`/app/campaign/${encodeURIComponent(campaignId)}`, { replace: true });
    } catch {
      setError(jt('lobbyStartConnError'));
      startingSceneRef.current = false;
      setStartingScene(false);
    }
  };

  const handleCopyInvite = () => {
    const code = roomCode || campaignId;
    const url = `${window.location.origin}/join/${encodeURIComponent(code)}`;
    void navigator.clipboard?.writeText(url);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1500);
  };

  const styleMeta =
    style === 'roleplay'
      ? { label: jt('lobbyStyleRoleplay'), cls: 'bg-purple-950/70 text-purple-300 border-purple-700/60' }
      : style === 'combat'
        ? { label: jt('lobbyStyleCombat'), cls: 'bg-rose-950/70 text-rose-300 border-rose-700/60' }
        : { label: jt('lobbyStyleBalanced'), cls: 'bg-sky-950/70 text-sky-300 border-sky-700/60' };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center p-6">
        <div className="text-sm text-slate-400 animate-pulse">{jt('lobbyLoading')}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{jt('backToHubBtn')}</span>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-extrabold text-white truncate">
                {title || jt('lobbyTitleDefault')}
              </h1>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${styleMeta.cls}`}>
                {styleMeta.label}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-800 text-slate-300 border border-slate-700 inline-flex items-center gap-1">
                {mode === 'group' ? <Users className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                {mode === 'group' ? jt('lobbyModeGroup') : jt('lobbyModeSolo')}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <BabelTranslatorWidget
            roomId={roomCode || campaignId}
            compact
            onModeChange={handleBabelModeChange}
          />

          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-400 px-2 py-1 rounded bg-slate-950 border border-slate-800">
            <Radio
              className={`w-3 h-3 ${
                wsStatus === 'CONNECTED' ? 'text-emerald-400' : 'text-amber-400'
              }`}
            />
            {wsStatus}
          </span>

          {roomCode && (
            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-700/60 text-emerald-300 text-xs font-semibold cursor-pointer"
            >
              {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>
                {copiedInvite ? jt('hubCopied') : `${jt('lobbyRoomPrefix')} ${roomCode}`}
              </span>
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="max-w-7xl w-full mx-auto px-4 pt-4">
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Column 1: Briefing + Party (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* World Briefing */}
          <section className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
              <Globe className="w-4 h-4" />
              <h2>{jt('lobbyBriefingTitle')}</h2>
            </div>

            {worldBriefing ? (
              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                    {jt('lobbyPublicPremise')}
                  </div>
                  <p className="text-slate-200 leading-relaxed">{worldBriefing.public_premise}</p>
                </div>

                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                    {jt('lobbyWorldSetting')}
                  </div>
                  <p className="text-slate-300 leading-relaxed">{worldBriefing.world_setting}</p>
                </div>

                {worldBriefing.active_conflicts?.length > 0 && (
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                      {jt('lobbyActiveConflicts')}
                    </div>
                    <ul className="space-y-1">
                      {worldBriefing.active_conflicts.map((conflict, idx) => (
                        <li
                          key={idx}
                          className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-start gap-2"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <span>{conflict}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400">{jt('lobbyBriefingUnavailable')}</p>
            )}
          </section>

          {/* Synced Party */}
          <section className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
                <Users className="w-4 h-4" />
                <h2>
                  {jt('lobbyPartyInRoom')} ({lobbyHeroes.length}/6)
                </h2>
              </div>
              {mode === 'group' && (
                <span className="text-[11px] text-slate-400">
                  {playerSlots.length} {jt('lobbyPlayersCount')}
                </span>
              )}
            </div>

            {lobbyHeroes.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                {jt('lobbyNoHeroesSelected')}
              </div>
            ) : (
              <div className="space-y-2">
                {lobbyHeroes.map((hero) => {
                  const heroStats = (hero.stats ?? {}) as Record<string, unknown>;
                  const heroLvl = Number(heroStats.level) || startingLevel;
                  const heroSubclass =
                    typeof heroStats.subclass === 'string' ? heroStats.subclass : '';
                  return (
                    <div
                      key={hero.hero_id}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarSprite avatarUrl={hero.avatar_url} name={hero.name} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                            <span>{hero.name}</span>
                            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono">
                              Nv.{heroLvl}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {localizeSrdTerm(locale, 'race', normalizeRaceId(hero.race))} ·{' '}
                            {localizeSrdTerm(locale, 'class', normalizeClassId(hero.class_name))}
                            {heroSubclass ? ` · ${heroSubclass}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {startingLevel > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setLevelUpTarget({
                                mode: 'existing',
                                heroId: hero.hero_id,
                                name: hero.name,
                                race: hero.race,
                                className: hero.class_name,
                                stats: heroStats,
                              })
                            }
                            className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-bold cursor-pointer"
                          >
                            Upagem Nv.{startingLevel}
                          </button>
                        )}
                        {mode === 'solo' && lobbyHeroes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveHero(hero.hero_id)}
                            disabled={savingHeroes}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                            title={jt('lobbyRemoveHeroTitle')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Column 2: Hero Selection (5 cols) */}
        <section className="lg:col-span-5 p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <UserPlus className="w-4 h-4" />
              <h2>{jt('lobbyHeroSelectTitle')}</h2>
            </div>

            <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setBuilderTab('quick')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  builderTab === 'quick' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {jt('lobbyQuickCreateTab')}
              </button>
              <button
                type="button"
                onClick={() => setBuilderTab('saved')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  builderTab === 'saved' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {jt('lobbySavedHeroesTab')} ({savedCharacters.length})
              </button>
            </div>
          </div>

          {builderTab === 'quick' ? (
            <form onSubmit={handleAddQuickHero} className="space-y-3 flex-1 flex flex-col">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <AvatarSprite
                  sheetUrl={selectedAvatar.sheetUrl}
                  row={selectedAvatar.row}
                  col={selectedAvatar.col}
                  name={heroName || selectedAvatar.name}
                  size="lg"
                />
                <div className="flex-1 space-y-1.5 min-w-0">
                  <input
                    id="lobby-quick-hero-name"
                    name="heroName"
                    type="text"
                    value={heroName}
                    onChange={(e) => setHeroName(e.target.value)}
                    placeholder={`${jt('lobbyQuickNamePlaceholder')} (${selectedAvatar.name})`}
                    aria-label={jt('lobbyQuickNamePlaceholder')}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <div className="text-[11px] text-slate-400 truncate">
                    {localizeSrdTerm(locale, 'race', heroRace)} ·{' '}
                    {localizeSrdTerm(locale, 'class', heroClass)} · Nível {startingLevel}
                  </div>
                </div>
              </div>

              <FullSrdSheetBuilder idPrefix="lobby" onChange={handleSrdSheetChange} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label htmlFor="lobby-hero-race" className="block text-[11px] text-slate-400 mb-1">
                    Raça
                  </label>
                  <select
                    id="lobby-hero-race"
                    value={heroRace}
                    onChange={(e) => {
                      const nextRace = e.target.value;
                      setHeroRace(nextRace);
                      setQuickProgression(null);
                      const match = AVATAR_CATALOG.find(
                        (a) =>
                          normalizeRaceId(a.race) === nextRace &&
                          normalizeClassId(a.class) === heroClass
                      );
                      if (match) setSelectedAvatar(match);
                    }}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {SRD_RACES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {localizeSrdTerm(locale, 'race', r.id)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="lobby-hero-class" className="block text-[11px] text-slate-400 mb-1">
                    Classe
                  </label>
                  <select
                    id="lobby-hero-class"
                    value={heroClass}
                    onChange={(e) => {
                      const nextClass = e.target.value;
                      setHeroClass(nextClass);
                      setQuickProgression(null);
                      const match = AVATAR_CATALOG.find(
                        (a) =>
                          normalizeRaceId(a.race) === heroRace &&
                          normalizeClassId(a.class) === nextClass
                      ) || AVATAR_CATALOG.find((a) => normalizeClassId(a.class) === nextClass);
                      if (match) setSelectedAvatar(match);
                    }}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {Object.keys(SRD_CLASSES).map((cls) => (
                      <option key={cls} value={cls}>
                        {localizeSrdTerm(locale, 'class', cls)} (d{SRD_CLASSES[cls].hitDie})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Proficiências em Perícias ({selectedSkillProfs.length} selecionadas)
                  </span>
                  {selectedSkillProfs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSkillProfs([])}
                      className="text-[10px] text-slate-400 hover:text-white underline cursor-pointer"
                    >
                      Limpar
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['acrobatics', 'Acrobacia'],
                      ['animal_handling', 'Adestrar Animais'],
                      ['arcana', 'Arcanismo'],
                      ['athletics', 'Atletismo'],
                      ['performance', 'Atuação'],
                      ['deception', 'Enganação'],
                      ['stealth', 'Furtividade'],
                      ['history', 'História'],
                      ['intimidation', 'Intimidação'],
                      ['insight', 'Intuição'],
                      ['investigation', 'Investigação'],
                      ['medicine', 'Medicina'],
                      ['nature', 'Natureza'],
                      ['perception', 'Percepção'],
                      ['persuasion', 'Persuasão'],
                      ['sleight_of_hand', 'Prestidigitação'],
                      ['religion', 'Religião'],
                      ['survival', 'Sobrevivência'],
                    ] as const
                  ).map(([id, label]) => {
                    const active = selectedSkillProfs.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() =>
                          setSelectedSkillProfs((prev) =>
                            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                          )
                        }
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {startingLevel > 1 && (
                <button
                  type="button"
                  onClick={() => setLevelUpTarget({ mode: 'quick' })}
                  className="w-full px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs font-bold cursor-pointer flex items-center justify-between"
                >
                  <span>
                    {quickProgression && quickProgression.level === startingLevel
                      ? `Upagem Configurada (PV ${quickProgression.hp} · CA ${quickProgression.ac})`
                      : `Configurar Upagem da Classe (Nível ${startingLevel})`}
                  </span>
                  <span className="text-[11px] underline">Abrir</span>
                </button>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  id="lobby-avatar-search"
                  name="avatarSearch"
                  type="text"
                  value={avatarSearch}
                  onChange={(e) => setAvatarSearch(e.target.value)}
                  placeholder={jt('lobbyAvatarSearchPlaceholder')}
                  aria-label={jt('lobbyAvatarSearchPlaceholder')}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <select
                  id="lobby-avatar-class-filter"
                  name="avatarClassFilter"
                  value={avatarClassFilter}
                  onChange={(e) => setAvatarClassFilter(e.target.value)}
                  aria-label={jt('lobbyAllClassesOption')}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">{jt('lobbyAllClassesOption')}</option>
                  {uniqueClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      {localizeSrdTerm(locale, 'class', cls)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-64 overflow-y-auto p-1">
                {filteredAvatars.map((av) => {
                  const active = av.id === selectedAvatar.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setSelectedAvatar(av)}
                      className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        active
                          ? 'bg-emerald-950/60 border-emerald-500 ring-1 ring-emerald-500'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                      }`}
                      title={av.name}
                    >
                      <AvatarSprite
                        sheetUrl={av.sheetUrl}
                        row={av.row}
                        col={av.col}
                        name={av.name}
                        size="md"
                      />
                      <span className="text-[10px] text-slate-300 truncate w-full text-center">
                        {localizeSrdTerm(locale, 'class', av.class)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={savingHeroes}
                className="mt-auto w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {savingHeroes
                    ? jt('lobbySyncingBtn')
                    : mode === 'solo'
                    ? jt('lobbyAddHeroSoloBtn')
                    : jt('lobbyConfirmHeroBtn')}
                </span>
              </button>
            </form>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {savedCharacters.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
                  {jt('lobbyNoSavedCharsHint')}
                </div>
              ) : (
                savedCharacters.map((char) => (
                  <div
                    key={char.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarSprite
                        sheetUrl={char.avatar?.sheet_url}
                        row={char.avatar?.row}
                        col={char.avatar?.col}
                        name={char.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{char.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {localizeSrdTerm(locale, 'race', char.race)} ·{' '}
                          {localizeSrdTerm(locale, 'class', char.class)} · HP {char.max_hp ?? 10} ·{' '}
                          {jt('charsAcLabel')} {char.armor_class ?? 14}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={savingHeroes}
                      onClick={() => void handleSelectSavedCharacter(char)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      {mode === 'solo' ? jt('lobbyAddSavedBtn') : jt('lobbySelectSavedBtn')}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        {/* Column 3: Lobby Chat 0 Tokens (3 cols) */}
        <section className="lg:col-span-3 p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col h-[420px] lg:h-auto lg:min-h-[480px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
              <MessageSquare className="w-4 h-4" />
              <h2>{jt('lobbyChatTitle')}</h2>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-700/60 text-emerald-300 text-[10px] font-bold">
              {jt('zeroTokens')}
            </span>
          </div>

          {(chatError || babelError) && (
            <div className="mt-2 p-2 rounded-lg bg-rose-950/70 border border-rose-700/60 text-rose-200 text-[11px] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{chatError || babelError}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto py-3 space-y-2 text-xs">
            {chatMessages.length === 0 ? (
              <p className="text-slate-500 text-center py-8">{jt('lobbyChatEmptyHint')}</p>
            ) : (
              chatMessages.map((msg) => {
                const translated = getBabelTranslation(msg.id);
                return (
                  <div
                    key={msg.id}
                    className={`p-2.5 rounded-xl border ${
                      msg.isSystem
                        ? 'bg-slate-950/50 border-slate-800/60 text-slate-400 italic'
                        : 'bg-slate-950 border-slate-800 text-slate-200'
                    }`}
                  >
                    {!msg.isSystem && (
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                        <span className="font-bold text-sky-400">{msg.sender_name}</span>
                        <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                      </div>
                    )}
                    <div className="break-words">{msg.text}</div>
                    {translated && (
                      <div className="mt-1.5 pt-1.5 border-t border-indigo-800/50 text-[11px] text-indigo-200">
                        {translated}
                      </div>
                    )}
                    {babelActive && !msg.isSystem && !translated && (
                      <button
                        type="button"
                        disabled={translatingId === msg.id}
                        onClick={() => void handleBabelTranslateMsg(msg.id, msg.text)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-indigo-300 hover:text-indigo-200 font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <Languages className="w-3 h-3" />
                        <span>
                          {translatingId === msg.id
                            ? jt('tableBabelTranslating')
                            : jt('tableBabelTranslateMsg')}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSendChat} className="pt-2 border-t border-slate-800 flex gap-2">
            <input
              id="lobby-chat-input"
              name="lobbyChat"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={jt('lobbyChatPlaceholder')}
              aria-label={jt('lobbyChatPlaceholder')}
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={sendingChat || !chatInput.trim()}
              className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white cursor-pointer shrink-0"
              aria-label="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      </main>

      {/* Bottom Action Bar */}
      <footer className="bg-slate-900 border-t border-slate-800 px-4 py-3 sticky bottom-0 z-20">
        <div className="max-w-7xl mx-auto space-y-2.5">
          <LiveProgressBar
            jobId={progressJobId}
            active={startingScene}
            defaultStages={[
              { pct: 20, label: 'Helium escrevendo o prólogo e Cartógrafo montando o mapa em paralelo...' },
              { pct: 52, label: 'DeepSeek fazendo a revisão editorial do prólogo...' },
              { pct: 78, label: 'Helium aplicando o polimento literário final...' },
              { pct: 93, label: 'Sincronizando cena viva e entrando na mesa...' },
            ]}
          />
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>
                {lobbyHeroes.length > 0
                  ? `${lobbyHeroes.length} ${jt('lobbyReadyCountSuffix')}`
                  : jt('lobbySelectAtLeastOne')}
              </span>
            </div>

            <button
              type="button"
              disabled={startingScene || lobbyHeroes.length === 0}
              onClick={() => void handleStartFirstScene()}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:opacity-40 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>
                {startingScene
                  ? jt('lobbyGeneratingFirstScene')
                  : jt('lobbyStartFirstSceneBtn')}
              </span>
            </button>
          </div>
        </div>
      </footer>

      {levelUpTarget && (
        <ClassLevelUpModal
          open={true}
          heroName={
            levelUpTarget.mode === 'quick'
              ? heroName.trim() || selectedAvatar.name
              : levelUpTarget.name
          }
          raceId={levelUpTarget.mode === 'quick' ? heroRace : levelUpTarget.race}
          classId={levelUpTarget.mode === 'quick' ? heroClass : levelUpTarget.className}
          targetLevel={startingLevel}
          locale={locale}
          subclassOverrides={subclassOverrides}
          onClose={() => setLevelUpTarget(null)}
          onConfirm={(res) => {
            if (levelUpTarget.mode === 'quick') {
              setQuickProgression(res);
              setLevelUpTarget(null);
            } else {
              const targetId = levelUpTarget.heroId;
              const updatedList = lobbyHeroes.map((h) => {
                if (h.hero_id !== targetId) {
                  return {
                    hero_id: h.hero_id,
                    player_id: h.owner_player_id,
                    name: h.name,
                    race: h.race,
                    class_name: h.class_name,
                    avatar_url: h.avatar_url,
                    stats: h.stats ?? {},
                  };
                }
                return {
                  hero_id: h.hero_id,
                  player_id: h.owner_player_id,
                  name: h.name,
                  race: h.race,
                  class_name: h.class_name,
                  avatar_url: h.avatar_url,
                  stats: {
                    ...(h.stats ?? {}),
                    hp: res.hp,
                    ac: res.ac,
                    speed: res.speed,
                    level: res.level,
                    subclass: res.subclass,
                    fightingStyle: res.fightingStyle,
                    spellSlots: res.spellSlots,
                    features: res.features,
                    spells: res.spells,
                    savingThrowProficiencies: res.savingThrowProficiencies,
                    ...res.scores,
                  },
                };
              });
              setLevelUpTarget(null);
              void syncHeroesToServer(updatedList);
            }
          }}
        />
      )}
    </div>
  );
};
