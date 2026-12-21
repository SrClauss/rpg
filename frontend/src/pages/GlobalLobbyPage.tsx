import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Globe,
  Users,
  Coins,
  Plus,
  Languages,
  CheckCircle2,
  Trash2,
  LogIn,
  LogOut,
  Rocket,
  X,
  AlertCircle,
  Sparkles,
  UserPlus,
  Swords,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useBillingStore } from '../stores/useBillingStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

type ListingType = 'host_table' | 'guest_lfg' | 'vaquinha';
type PlayStyle = 'roleplay' | 'balanced' | 'combat';

interface LobbyParticipant {
  user_id: string;
  name: string;
  joined_at: string;
}

interface VaquinhaContribution {
  user_id: string;
  name: string;
  tokens: number;
  contributed_at: string;
}

interface GlobalLobbyListing {
  id: string;
  type: ListingType;
  owner_id: string;
  owner_name: string;
  title: string;
  description: string;
  style: PlayStyle;
  language: string;
  max_players: number;
  babel_enabled: boolean;
  participants: LobbyParticipant[];
  target_tokens: number;
  collected_tokens: number;
  contributions: VaquinhaContribution[];
  funded: boolean;
  campaign_started: boolean;
  status: string;
  created_at: string;
}

interface ListingCounts {
  host_table: number;
  guest_lfg: number;
  vaquinha: number;
  total: number;
}

const LANGUAGE_OPTIONS = [
  { code: 'pt', label: 'Português (PT)' },
  { code: 'en', label: 'English (EN)' },
  { code: 'es', label: 'Español (ES)' },
  { code: 'fr', label: 'Français (FR)' },
  { code: 'de', label: 'Deutsch (DE)' },
  { code: 'it', label: 'Italiano (IT)' },
  { code: 'ja', label: '日本語 (JA)' },
  { code: 'ko', label: '한국어 (KO)' },
];

export const GlobalLobbyPage: React.FC = () => {
  const { user, token } = useAuthStore();
  const { fetchBalance } = useBillingStore();
  const { locale, jt } = useJourneyI18n();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<ListingType>('host_table');
  const [languageFilter, setLanguageFilter] = useState<string>('');
  const [styleFilter, setStyleFilter] = useState<string>('');

  const [listings, setListings] = useState<GlobalLobbyListing[]>([]);
  const [counts, setCounts] = useState<ListingCounts>({
    host_table: 0,
    guest_lfg: 0,
    vaquinha: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  // Per-card contribution inputs
  const [contribAmounts, setContribAmounts] = useState<Record<string, string>>({});

  // Create modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newType, setNewType] = useState<ListingType>('host_table');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newStyle, setNewStyle] = useState<PlayStyle>('balanced');
  const [newLanguage, setNewLanguage] = useState<string>(locale || 'pt');
  const [newMaxPlayers, setNewMaxPlayers] = useState<number>(4);
  const [newTargetTokens, setNewTargetTokens] = useState<number>(20);
  const [newBabelEnabled, setNewBabelEnabled] = useState<boolean>(false);
  const [creating, setCreating] = useState(false);

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }, [token]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const showNotice = (msg: string) => {
    setToast(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setToast(null);
      noticeTimerRef.current = null;
    }, 4000);
  };

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('type', activeTab);
      if (languageFilter) params.set('language', languageFilter);
      if (styleFilter) params.set('style', styleFilter);

      const res = await fetch(`${API_BASE}/api/global-lobby/listings?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        return;
      }
      setListings(Array.isArray(data.listings) ? data.listings : []);
      if (data.counts) {
        setCounts(data.counts as ListingCounts);
      }
    } catch {
      setError('Failed to load Global Lobby listings.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, languageFilter, styleFilter]);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

  const handleOpenCreate = () => {
    setNewType(activeTab);
    setNewLanguage(locale || 'pt');
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || creating) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/global-lobby/listings`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          type: newType,
          title: newTitle.trim(),
          description: newDesc.trim(),
          style: newStyle,
          language: newLanguage,
          max_players: Number(newMaxPlayers) || 4,
          babel_enabled: newBabelEnabled,
          target_tokens: newType === 'vaquinha' ? Number(newTargetTokens) || 20 : 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        return;
      }
      setShowCreateModal(false);
      setNewTitle('');
      setNewDesc('');
      setActiveTab(newType);
      await fetchListings();
    } catch {
      setError('Network error while creating listing.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/global-lobby/listings/${encodeURIComponent(id)}/join`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        return;
      }
      await fetchListings();
    } catch {
      setError('Network error while joining listing.');
    } finally {
      setBusyId(null);
    }
  };

  const handleContribute = async (id: string) => {
    const raw = contribAmounts[id] ?? '5';
    const tokens = parseInt(raw, 10);
    if (!Number.isFinite(tokens) || tokens <= 0) return;

    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/api/global-lobby/listings/${encodeURIComponent(id)}/contribute`,
        {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ tokens }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        return;
      }
      setContribAmounts((prev) => ({ ...prev, [id]: '5' }));
      if (user?.id) void fetchBalance(user.id);
      await fetchListings();
    } catch {
      setError('Network error while contributing tokens.');
    } finally {
      setBusyId(null);
    }
  };

  const handleLeave = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/api/global-lobby/listings/${encodeURIComponent(id)}/leave`,
        {
          method: 'POST',
          headers: authHeaders(),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        return;
      }
      if (typeof data.refunded_tokens === 'number' && data.refunded_tokens > 0) {
        showNotice(`${jt('globalLobbyRefundSuccess')} +${data.refunded_tokens} ${jt('tokensUnit')}`);
        if (user?.id) void fetchBalance(user.id);
      }
      await fetchListings();
    } catch {
      setError('Network error while leaving listing.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/global-lobby/listings/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        return;
      }
      setConfirmDeleteId(null);
      if (typeof data.total_refunded_tokens === 'number' && data.total_refunded_tokens > 0) {
        showNotice(
          `${jt('globalLobbyRefundSuccess')} +${data.total_refunded_tokens} ${jt('tokensUnit')}`
        );
        if (user?.id) void fetchBalance(user.id);
      }
      await fetchListings();
    } catch {
      setError('Network error while cancelling listing.');
    } finally {
      setBusyId(null);
    }
  };

  const handleStartVaquinha = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/api/global-lobby/listings/${encodeURIComponent(id)}/start`,
        {
          method: 'POST',
          headers: authHeaders(),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok && res.status !== 409) {
        setError(data.message || `HTTP ${res.status}`);
        return;
      }
      navigate(`/app/campaigns/new?vaquinha=${encodeURIComponent(id)}`);
    } catch {
      setError('Network error while launching funded pool.');
    } finally {
      setBusyId(null);
    }
  };

  const styleLabel = (s: string) => {
    if (s === 'roleplay') return jt('globalLobbyStyleRoleplay');
    if (s === 'combat') return jt('globalLobbyStyleCombat');
    return jt('globalLobbyStyleBalanced');
  };

  const styleBadgeClass = (s: string) => {
    if (s === 'roleplay') return 'bg-purple-950/70 text-purple-300 border-purple-700/60';
    if (s === 'combat') return 'bg-rose-950/70 text-rose-300 border-rose-700/60';
    return 'bg-sky-950/70 text-sky-300 border-sky-700/60';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-wider mb-1">
            <Globe className="w-4 h-4" />
            <span>{jt('navGlobalLobby')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            {jt('globalLobbyTitle')}
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">{jt('globalLobbySubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold shadow-lg shadow-sky-900/40 cursor-pointer transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{jt('globalLobbyCreateBtn')}</span>
        </button>
      </div>

      {/* Alerts */}
      {toast && (
        <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-700/60 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('host_table')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
              activeTab === 'host_table'
                ? 'bg-sky-600/20 text-sky-300 border-sky-500/50'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span>{jt('globalLobbyTabHosts')}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-950 text-[10px]">
              {counts.host_table}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('guest_lfg')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
              activeTab === 'guest_lfg'
                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/50'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{jt('globalLobbyTabGuests')}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-950 text-[10px]">
              {counts.guest_lfg}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('vaquinha')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
              activeTab === 'vaquinha'
                ? 'bg-amber-600/20 text-amber-300 border-amber-500/50'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{jt('globalLobbyTabVaquinha')}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-950 text-[10px]">
              {counts.vaquinha}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
          >
            <option value="">{jt('globalLobbyFilterAllLangs')}</option>
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>

          <select
            value={styleFilter}
            onChange={(e) => setStyleFilter(e.target.value)}
            className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
          >
            <option value="">{jt('globalLobbyFilterAllStyles')}</option>
            <option value="roleplay">{jt('globalLobbyStyleRoleplay')}</option>
            <option value="balanced">{jt('globalLobbyStyleBalanced')}</option>
            <option value="combat">{jt('globalLobbyStyleCombat')}</option>
          </select>
        </div>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-400 animate-pulse">
          {jt('loading')}
        </div>
      ) : listings.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-slate-900/50 border border-slate-800 space-y-3">
          <Globe className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">{jt('globalLobbyEmpty')}</p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{jt('globalLobbyCreateBtn')}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((item) => {
            const isOwner = user?.id === item.owner_id || user?.role === 'admin';
            const isJoined = Boolean(
              user?.id && item.participants.some((p) => p.user_id === user.id)
            );
            const myContrib =
              item.contributions.find((c) => c.user_id === user?.id)?.tokens ?? 0;
            const progressPct =
              item.target_tokens > 0
                ? Math.min(100, Math.round((item.collected_tokens / item.target_tokens) * 100))
                : 0;
            const isBusy = busyId === item.id;

            return (
              <article
                key={item.id}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
              >
                <div className="space-y-3">
                  {/* Badges row */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${styleBadgeClass(
                        item.style
                      )}`}
                    >
                      {styleLabel(item.style)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-800 text-slate-300 border border-slate-700">
                      {item.language.toUpperCase()}
                    </span>
                    {item.babel_enabled && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-950/80 text-indigo-300 border border-indigo-700/60">
                        <Languages className="w-3 h-3" />
                        {jt('globalLobbyBabelBadge')}
                      </span>
                    )}
                    {item.type === 'vaquinha' && item.funded && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-700/60">
                        <Sparkles className="w-3 h-3" />
                        {jt('globalLobbyFundedBadge')}
                      </span>
                    )}
                  </div>

                  {/* Title & Desc */}
                  <div>
                    <h2 className="text-base font-extrabold text-white leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {item.owner_name} · {jt('globalLobbySpotsLabel')}:{' '}
                      <span className="text-slate-200 font-semibold">
                        {item.participants.length}/{item.max_players}
                      </span>
                    </p>
                    {item.description && (
                      <p className="text-xs text-slate-300 mt-2 leading-relaxed line-clamp-3">
                        {item.description}
                      </p>
                    )}
                  </div>

                  {/* Vaquinha Progress & Contributors */}
                  {item.type === 'vaquinha' && (
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-amber-800/40 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-amber-300 font-bold flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5 text-amber-400" />
                          {jt('globalLobbyGoalLabel')}
                        </span>
                        <span className="font-mono font-bold text-white">
                          {item.collected_tokens} / {item.target_tokens} {jt('tokensUnit')}
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            item.funded
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                              : 'bg-gradient-to-r from-amber-500 to-orange-400'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      {/* Contributors list */}
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                          {jt('globalLobbyContributorsTitle')} ({item.contributions.length})
                        </div>
                        {item.contributions.length === 0 ? (
                          <p className="text-[11px] text-slate-500">
                            {jt('globalLobbyNoContributors')}
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {item.contributions.map((c) => (
                              <span
                                key={c.user_id}
                                className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[11px] text-slate-200"
                              >
                                {c.name}:{' '}
                                <strong className="text-amber-300">
                                  {c.tokens} {jt('tokensUnit')}
                                </strong>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Contribute controls */}
                      {!item.campaign_started && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="number"
                            min={1}
                            max={10000}
                            value={contribAmounts[item.id] ?? '5'}
                            onChange={(e) =>
                              setContribAmounts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            placeholder={jt('globalLobbyContributePlaceholder')}
                            className="w-24 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleContribute(item.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
                          >
                            <Coins className="w-3.5 h-3.5" />
                            <span>{jt('globalLobbyContributeBtn')}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Participants pills */}
                  <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-400">
                    <Users className="w-3 h-3 text-slate-500 mr-0.5" />
                    {item.participants.map((p) => (
                      <span
                        key={p.user_id}
                        className="px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300"
                      >
                        {p.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-2">
                    {!isJoined && item.participants.length < item.max_players && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleJoin(item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>{jt('globalLobbyJoinBtn')}</span>
                      </button>
                    )}

                    {(isJoined || myContrib > 0) && !isOwner && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleLeave(item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/70 text-slate-200 hover:text-rose-200 border border-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>
                          {myContrib > 0
                            ? `${jt('globalLobbyLeaveRefundHint')} (+${myContrib})`
                            : jt('globalLobbyLeaveBtn')}
                        </span>
                      </button>
                    )}

                    {item.type === 'vaquinha' && item.funded && isOwner && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStartVaquinha(item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                      >
                        <Rocket className="w-3.5 h-3.5" />
                        <span>{jt('globalLobbyLaunchBtn')}</span>
                      </button>
                    )}
                  </div>

                  {isOwner && (
                    confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-rose-300 font-semibold hidden sm:inline">
                          {jt('globalLobbyDeleteInlinePrompt')}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(item.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                        >
                          {isBusy ? '...' : jt('globalLobbyDeleteBtn')}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                        >
                          {jt('cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/60 text-xs font-semibold cursor-pointer"
                        title={jt('globalLobbyDeleteBtn')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{jt('globalLobbyDeleteBtn')}</span>
                      </button>
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Listing Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-extrabold text-white">
                {jt('globalLobbyModalTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {jt('globalLobbyFieldType')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['host_table', jt('globalLobbyTabHosts')],
                      ['guest_lfg', jt('globalLobbyTabGuests')],
                      ['vaquinha', jt('globalLobbyTabVaquinha')],
                    ] as Array<[ListingType, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setNewType(val)}
                      className={`px-2 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                        newType === val
                          ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {jt('globalLobbyFieldTitle')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={jt('globalLobbyFieldTitlePlaceholder')}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {jt('globalLobbyFieldDesc')}
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder={jt('globalLobbyFieldDescPlaceholder')}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {jt('globalLobbyFieldStyle')}
                  </label>
                  <select
                    value={newStyle}
                    onChange={(e) => setNewStyle(e.target.value as PlayStyle)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs text-white"
                  >
                    <option value="roleplay">{jt('globalLobbyStyleRoleplay')}</option>
                    <option value="balanced">{jt('globalLobbyStyleBalanced')}</option>
                    <option value="combat">{jt('globalLobbyStyleCombat')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {jt('globalLobbyFieldLanguage')}
                  </label>
                  <select
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs text-white"
                  >
                    {LANGUAGE_OPTIONS.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {jt('globalLobbyFieldMaxPlayers')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newMaxPlayers}
                    onChange={(e) => setNewMaxPlayers(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {newType === 'vaquinha' && (
                <div>
                  <label className="block text-xs font-semibold text-amber-300 mb-1">
                    {jt('globalLobbyFieldTargetTokens')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={newTargetTokens}
                    onChange={(e) => setNewTargetTokens(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-950 border border-amber-700/60 px-3 py-2 text-sm text-white"
                  />
                </div>
              )}

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-indigo-950/30 border border-indigo-800/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newBabelEnabled}
                  onChange={(e) => setNewBabelEnabled(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-indigo-500 cursor-pointer"
                />
                <span className="text-xs text-indigo-200 leading-relaxed">
                  {jt('globalLobbyFieldBabel')}
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  {jt('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={creating || !newTitle.trim()}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
                >
                  {jt('globalLobbySubmitBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
