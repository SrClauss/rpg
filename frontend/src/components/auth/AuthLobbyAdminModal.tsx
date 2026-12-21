import React, { useState } from 'react';
import { User, Users, Shield, X, LogIn, PlusCircle } from 'lucide-react';
import { useI18nStore } from '../../stores/useI18nStore';

export type WorkspaceTab = 'login' | 'lobby' | 'admin';

export interface AuthLobbyAdminModalProps {
  isOpen: boolean;
  initialTab: WorkspaceTab;
  onClose: () => void;
  onAuthenticated?: (email: string, token: string) => void;
}

const API_BASE = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL || 'http://localhost:3001';

export const AuthLobbyAdminModal: React.FC<AuthLobbyAdminModalProps> = ({
  isOpen,
  initialTab,
  onClose,
  onAuthenticated,
}) => {
  const { t } = useI18nStore();
  const [tab, setTab] = useState<WorkspaceTab>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [playMode, setPlayMode] = useState<'solo' | 'group'>('solo');
  const [campaignTitle, setCampaignTitle] = useState(() => t('defaultCampaignTitle'));
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(t('authenticating'));
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        localStorage.setItem('rpg_token', data.token);
        setStatusMsg(t('loginSuccess'));
        onAuthenticated?.(email, data.token);
      } else {
        setStatusMsg(data.message || t('invalidCredentials'));
      }
    } catch {
      setStatusMsg(t('offlineLocalSession'));
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(playMode === 'solo' ? t('creatingCampaignSolo') : t('creatingCampaignGroup'));
    try {
      const res = await fetch(`${API_BASE}/api/campaign/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: campaignTitle, play_mode: playMode }),
      });
      if (res.ok) {
        setStatusMsg(`${t('campaignCreatedPrefix')} "${campaignTitle}" ${t('campaignCreatedSuffix')}`);
      } else {
        setStatusMsg(t('campaignCreateError'));
      }
    } catch {
      setStatusMsg(t('campaignOfflineReady'));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-5 text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold border ${
                tab === 'login'
                  ? 'bg-sky-900/70 text-sky-200 border-sky-600'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              {t('tabLogin')}
            </button>
            <button
              type="button"
              onClick={() => setTab('lobby')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold border ${
                tab === 'lobby'
                  ? 'bg-sky-900/70 text-sky-200 border-sky-600'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              {t('tabLobby')}
            </button>
            <button
              type="button"
              onClick={() => setTab('admin')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold border ${
                tab === 'admin'
                  ? 'bg-amber-900/70 text-amber-200 border-amber-600'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              {t('tabAdmin')}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('emailPlaceholder')}
              className="px-3 py-2 rounded bg-slate-950 border border-slate-700 text-xs text-slate-100"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('passwordPlaceholder')}
              className="px-3 py-2 rounded bg-slate-950 border border-slate-700 text-xs text-slate-100"
            />
            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 py-2 rounded bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white"
            >
              <LogIn className="w-3.5 h-3.5" />
              {t('signIn')}
            </button>
          </form>
        )}

        {tab === 'lobby' && (
          <form onSubmit={handleCreateCampaign} className="flex flex-col gap-3">
            <input
              type="text"
              required
              value={campaignTitle}
              onChange={(e) => setCampaignTitle(e.target.value)}
              placeholder={t('campaignTitlePlaceholder')}
              className="px-3 py-2 rounded bg-slate-950 border border-slate-700 text-xs text-slate-100"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPlayMode('solo')}
                className={`flex-1 py-1.5 rounded text-xs font-semibold border ${
                  playMode === 'solo'
                    ? 'bg-emerald-950/70 text-emerald-300 border-emerald-600'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {t('modeSolo')}
              </button>
              <button
                type="button"
                onClick={() => setPlayMode('group')}
                className={`flex-1 py-1.5 rounded text-xs font-semibold border ${
                  playMode === 'group'
                    ? 'bg-sky-950/70 text-sky-300 border-sky-600'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {t('modeGroup')}
              </button>
            </div>
            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              {t('createCampaign')}
            </button>
          </form>
        )}

        {tab === 'admin' && (
          <div className="flex flex-col gap-2 text-xs text-slate-300">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded bg-slate-950 border border-slate-800 p-2.5">
                <span className="text-[10px] text-slate-400 uppercase">{t('adminEngine')}</span>
                <p className="font-mono font-bold text-emerald-400">SQLite WAL + Axum</p>
              </div>
              <div className="rounded bg-slate-950 border border-slate-800 p-2.5">
                <span className="text-[10px] text-slate-400 uppercase">{t('adminBilling')}</span>
                <p className="font-mono font-bold text-amber-400">Stripe + Ledger</p>
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              {t('adminEndpointsNote')} <code>/api/admin/metrics</code> {t('adminEndpointsAnd')} <code>/api/admin/users</code>.
            </p>
          </div>
        )}

        {statusMsg && (
          <p className="mt-3 text-[11px] text-sky-300 bg-sky-950/40 border border-sky-800/60 rounded px-2.5 py-1.5">
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
};
