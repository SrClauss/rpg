import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Play,
  KeyRound,
  Wand2,
  Copy,
  Check,
  Trash2,
  Users,
  User,
  Sparkles,
  UserCheck,
  AlertCircle,
  DoorOpen,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

interface SavedCampaignItem {
  id: string;
  title: string;
  room_code?: string;
  mode: string;
  status: string;
  style: string;
  progress_pct: number;
  act_number: number;
  act_title?: string;
}

const STATUS_BADGE_MAP: Record<string, string> = {
  lobby: 'bg-amber-950/70 border-amber-700/60 text-amber-300',
  active: 'bg-emerald-950/70 border-emerald-700/60 text-emerald-300',
  concluded: 'bg-slate-800 border-slate-600 text-slate-300',
  completed: 'bg-slate-800 border-slate-600 text-slate-300',
};

const STYLE_BADGE_MAP: Record<string, string> = {
  roleplay: 'bg-purple-950/70 border-purple-700/60 text-purple-300',
  balanced: 'bg-sky-950/70 border-sky-700/60 text-sky-300',
  combat: 'bg-rose-950/70 border-rose-700/60 text-rose-300',
};

function getCampaignRoute(c: SavedCampaignItem): string {
  const base = `/app/campaign/${encodeURIComponent(c.id)}`;
  return c.status === 'lobby' ? `${base}/lobby` : base;
}

export const HubPage: React.FC = () => {
  const { user, token, hasSeenOnboarding, markOnboardingSeen } = useAuthStore();
  const { jt } = useJourneyI18n();
  const navigate = useNavigate();

  const [campaigns, setCampaigns] = useState<SavedCampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_BASE}/api/campaigns`, { headers });
      if (!res.ok) {
        setLoadError(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      const raw = Array.isArray(data) ? data : data.campaigns ?? [];
      setCampaigns(
        raw.map((c: Record<string, unknown>) => {
          const currentAct = c.current_act as Record<string, unknown> | undefined;
          return {
            id: String(c.id ?? c.campaign_id ?? ''),
            title: String(c.title ?? c.name ?? c.id ?? 'Campaign'),
            room_code: c.room_code ? String(c.room_code) : undefined,
            mode: c.mode ? String(c.mode) : 'solo',
            status: c.status ? String(c.status) : 'active',
            style: c.style ? String(c.style) : 'balanced',
            progress_pct:
              typeof c.progress_pct === 'number'
                ? Math.max(0, Math.min(100, c.progress_pct))
                : 0,
            act_number:
              typeof currentAct?.act_number === 'number'
                ? currentAct.act_number
                : typeof c.current_act_number === 'number'
                  ? c.current_act_number
                  : 1,
            act_title:
              typeof currentAct?.title === 'string'
                ? currentAct.title
                : typeof c.current_act_title === 'string'
                  ? c.current_act_title
                  : undefined,
          };
        })
      );
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/join/${encodeURIComponent(cleaned)}`);
  };

  const handleCopyInvite = (campaign: SavedCampaignItem) => {
    const code = campaign.room_code || campaign.id;
    const url = `${window.location.origin}/join/${encodeURIComponent(code)}`;
    void navigator.clipboard?.writeText(url);
    setCopiedId(campaign.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) {
        setCampaigns((prev) => prev.filter((c) => c.id !== id));
        setConfirmDeleteId(null);
      } else {
        setLoadError(true);
      }
    } catch {
      setLoadError(true);
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusLabel = (status: string): string => {
    if (status === 'lobby') return jt('hubStatusLobby');
    if (status === 'concluded' || status === 'completed') return jt('hubStatusConcluded');
    return jt('hubStatusActive');
  };

  const getStyleLabel = (style: string): string => {
    if (style === 'roleplay') return jt('hubStyleRoleplay');
    if (style === 'combat') return jt('hubStyleCombat');
    return jt('hubStyleBalanced');
  };

  const latestCampaign = campaigns[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* First-time Onboarding Modal */}
      {!hasSeenOnboarding && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-xl w-full rounded-2xl bg-slate-900 border border-slate-700 p-6 sm:p-8 shadow-2xl space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                {jt('brandName')}
              </span>
              <h2 className="text-2xl font-extrabold text-white mt-1">{jt('onboardingTitle')}</h2>
              <p className="text-sm text-slate-400 mt-1">{jt('onboardingSubtitle')}</p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => {
                  markOnboardingSeen();
                  navigate('/app/campaigns/new?mode=solo');
                }}
                className="p-4 rounded-xl bg-slate-950 hover:bg-sky-950/40 border border-slate-800 hover:border-sky-600/60 text-left flex items-start gap-3 cursor-pointer transition-all"
              >
                <User className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white text-sm">{jt('onboardingSoloTitle')}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{jt('onboardingSoloDesc')}</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  markOnboardingSeen();
                  navigate('/app/campaigns/new?mode=group');
                }}
                className="p-4 rounded-xl bg-slate-950 hover:bg-purple-950/40 border border-slate-800 hover:border-purple-600/60 text-left flex items-start gap-3 cursor-pointer transition-all"
              >
                <Users className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white text-sm">{jt('onboardingGroupTitle')}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{jt('onboardingGroupDesc')}</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  markOnboardingSeen();
                }}
                className="p-4 rounded-xl bg-slate-950 hover:bg-emerald-950/40 border border-slate-800 hover:border-emerald-600/60 text-left flex items-start gap-3 cursor-pointer transition-all"
              >
                <KeyRound className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white text-sm">{jt('onboardingJoinTitle')}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{jt('onboardingJoinDesc')}</div>
                </div>
              </button>
            </div>

            <div className="text-right">
              <button
                type="button"
                onClick={markOnboardingSeen}
                className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                {jt('onboardingSkip')} →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{jt('hubTitle')}</h1>
          <p className="text-sm text-slate-400 mt-1">{jt('hubSubtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/app/characters"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-sm transition-colors"
          >
            <UserCheck className="w-4 h-4 text-emerald-400" />
            <span>{jt('hubOpenCharacters')}</span>
          </Link>
          <Link
            to="/app/campaigns/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm shadow-lg shadow-sky-900/30 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{jt('hubNewCampaign')}</span>
          </Link>
        </div>
      </div>

      {/* Continue Last Session + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {latestCampaign && (
          <div className="lg:col-span-2 p-6 rounded-2xl bg-gradient-to-br from-sky-950/60 via-slate-900 to-indigo-950/50 border border-sky-700/50 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                  {jt('hubContinueTitle')}
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                      STATUS_BADGE_MAP[latestCampaign.status] || STATUS_BADGE_MAP.active
                    }`}
                  >
                    {getStatusLabel(latestCampaign.status)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                      STYLE_BADGE_MAP[latestCampaign.style] || STYLE_BADGE_MAP.balanced
                    }`}
                  >
                    {getStyleLabel(latestCampaign.style)}
                  </span>
                </div>
              </div>

              <h2 className="text-2xl font-extrabold text-white">{latestCampaign.title}</h2>
              {latestCampaign.room_code && (
                <p className="text-xs text-slate-400 font-mono">
                  {jt('hubRoomLabel')}: {latestCampaign.room_code}
                  {latestCampaign.act_title ? ` · ${latestCampaign.act_title}` : ''}
                </p>
              )}

              {/* Progress bar */}
              <div className="pt-1 space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{jt('hubProgressLabel')}</span>
                  <span className="font-mono">{latestCampaign.progress_pct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${latestCampaign.progress_pct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={getCampaignRoute(latestCampaign)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors"
              >
                {latestCampaign.status === 'lobby' ? (
                  <DoorOpen className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>
                  {latestCampaign.status === 'lobby' ? jt('hubOpenLobby') : jt('hubResumeBtn')}
                </span>
              </Link>
              {latestCampaign.room_code && (
                <button
                  type="button"
                  onClick={() => handleCopyInvite(latestCampaign)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  {copiedId === latestCampaign.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === latestCampaign.id ? jt('hubCopied') : jt('hubCopyInvite')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Join Room + Homebrew Shortcut Card */}
        <div
          className={`p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 ${
            latestCampaign ? '' : 'lg:col-span-3'
          }`}
        >
          <label
            htmlFor="hub-join-room-code"
            className="flex items-center gap-2 text-emerald-400 font-bold text-sm"
          >
            <KeyRound className="w-4 h-4" />
            <span>{jt('hubJoinRoomTitle')}</span>
          </label>
          <form onSubmit={handleJoinSubmit} className="flex gap-2">
            <input
              id="hub-join-room-code"
              name="hubJoinRoomCode"
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={8}
              placeholder={jt('roomCodePlaceholder')}
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white uppercase tracking-widest focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              {jt('joinBtn')}
            </button>
          </form>

          {/* Homebrew shortcut */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{jt('hubHomebrewCardTitle')}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                {jt('hubHomebrewCardDesc')}
              </p>
            </div>
            <Link
              to="/app/homebrew"
              className="shrink-0 px-3 py-1.5 rounded-lg bg-purple-950/70 hover:bg-purple-900/70 text-purple-200 border border-purple-700/50 text-xs font-semibold"
            >
              {jt('hubOpenHomebrew')}
            </Link>
          </div>
        </div>
      </div>

      {/* Campaigns List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">{jt('hubMyCampaigns')}</h2>
          <span className="text-xs text-slate-400">
            {user?.plan === 'host_pro'
              ? jt('hubPlanProUnlimited')
              : `${campaigns.length}/1 ${jt('free')}`}
          </span>
        </div>

        {loadError && (
          <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{jt('hubLoadError')}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadCampaigns()}
              className="px-3 py-1 rounded-lg bg-rose-900/70 hover:bg-rose-800 text-xs font-bold cursor-pointer"
            >
              {jt('hubRetry')}
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
            {jt('loading')}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-10 rounded-2xl bg-slate-900 border border-dashed border-slate-700 text-center space-y-4">
            <p className="text-sm text-slate-400">{jt('hubEmptyCampaigns')}</p>
            <Link
              to="/app/campaigns/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm"
            >
              <Plus className="w-4 h-4" />
              {jt('hubNewCampaign')}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {campaigns.map((c) => {
              const targetRoute = getCampaignRoute(c);
              const ctaLabel =
                c.status === 'lobby'
                  ? jt('hubOpenLobby')
                  : c.status === 'concluded' || c.status === 'completed'
                    ? jt('hubViewChronicle')
                    : jt('hubOpenTable');

              return (
                <div
                  key={c.id}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-white truncate" title={c.title}>
                        {c.title}
                      </h3>
                      {c.room_code && (
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300 font-mono text-[10px] shrink-0">
                          {c.room_code}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                          STATUS_BADGE_MAP[c.status] || STATUS_BADGE_MAP.active
                        }`}
                      >
                        {getStatusLabel(c.status)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                          STYLE_BADGE_MAP[c.style] || STYLE_BADGE_MAP.balanced
                        }`}
                      >
                        {getStyleLabel(c.style)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                        {c.mode === 'group' ? jt('wizardGroup') : jt('wizardSolo')}
                      </span>
                    </div>

                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span className="truncate pr-2">
                          {c.act_title || `Ato ${c.act_number}`}
                        </span>
                        <span className="font-mono shrink-0">{c.progress_pct}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-sky-500 rounded-full transition-all"
                          style={{ width: `${c.progress_pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {confirmDeleteId === c.id ? (
                    <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-700/60 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-rose-200 truncate">
                        {jt('hubDeleteConfirmPrompt')}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={deletingId === c.id}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
                        >
                          {jt('cancel')}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(c.id)}
                          disabled={deletingId === c.id}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === c.id ? '...' : jt('hubDeleteCampaign')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Link
                        to={targetRoute}
                        className="flex-1 text-center py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
                      >
                        {ctaLabel}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleCopyInvite(c)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        title={jt('hubCopyInvite')}
                      >
                        {copiedId === c.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(c.id)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-200 cursor-pointer"
                        title={jt('hubDeleteCampaign')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
