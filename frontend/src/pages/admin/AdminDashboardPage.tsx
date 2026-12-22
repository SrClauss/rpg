import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  TrendingUp,
  Users,
  BookOpen,
  FileText,
  ClipboardList,
  Ticket,
  RefreshCw,
  LogOut,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import {
  AdminApiError,
  type AdminAuditEntry,
  type AdminCampaignDetail,
  type AdminCampaignSummary,
  type AdminFinance,
  type AdminInvite,
  type AdminMetrics,
  type AdminPremise,
  type AdminPremisePreviewResponse,
  type AdminUser,
  adminFetch,
} from './adminApi';
import { FinanceTab } from './FinanceTab';
import { UsersTab } from './UsersTab';
import { CampaignsTab } from './CampaignsTab';
import { PremisesTab } from './PremisesTab';
import { InvitesTab } from './InvitesTab';
import { AuditTab } from './AuditTab';

type AdminTabId = 'finance' | 'users' | 'campaigns' | 'premises' | 'invites' | 'audit';

interface FeedbackBanner {
  type: 'success' | 'error';
  message: string;
}

const TABS: Array<{ id: AdminTabId; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'finance', label: 'Finanças & Lucros', icon: TrendingUp },
  { id: 'users', label: 'Usuários', icon: Users },
  { id: 'campaigns', label: 'Campanhas', icon: BookOpen },
  { id: 'premises', label: 'Premissas & Conteúdo', icon: FileText },
  { id: 'invites', label: 'Convites', icon: Ticket },
  { id: 'audit', label: 'Auditoria', icon: ClipboardList },
];

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, token, isInitialized, logout } = useAuthStore();

  const [activeTab, setActiveTab] = useState<AdminTabId>('finance');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [forbiddenMessage, setForbiddenMessage] = useState<string | null>(null);

  // Domain state
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [finance, setFinance] = useState<AdminFinance | null>(null);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [campaigns, setCampaigns] = useState<AdminCampaignSummary[]>([]);
  const [premises, setPremises] = useState<AdminPremise[]>([]);
  const [invites, setInvites] = useState<AdminInvite[]>([]);
  const [auditEntries, setAuditEntries] = useState<AdminAuditEntry[]>([]);

  const handleApiError = useCallback(
    (err: unknown): string => {
      if (err instanceof AdminApiError) {
        if (err.status === 401) {
          void logout();
          navigate('/admin/login?reason=expired', { replace: true });
          return err.message;
        }
        if (err.status === 403) {
          setForbiddenMessage(err.message);
          return err.message;
        }
        setFeedback({ type: 'error', message: err.message });
        return err.message;
      }
      const msg = 'Erro inesperado ao comunicar com o servidor.';
      setFeedback({ type: 'error', message: msg });
      return msg;
    },
    [logout, navigate],
  );

  const loadTab = useCallback(
    async (tab: AdminTabId) => {
      if (!token) return;
      setIsLoading(true);
      setForbiddenMessage(null);
      try {
        if (tab === 'finance') {
          const [mRes, fRes] = await Promise.all([
            adminFetch<{ metrics: AdminMetrics }>('/api/admin/metrics', token),
            adminFetch<{ db_connected: boolean; finance: AdminFinance }>('/api/admin/finance', token),
          ]);
          setMetrics(mRes.metrics);
          setFinance(fRes.finance);
          setDbConnected(fRes.db_connected);
        } else if (tab === 'users') {
          const res = await adminFetch<{ users: AdminUser[] }>('/api/admin/users', token);
          setUsers(res.users || []);
        } else if (tab === 'campaigns') {
          const res = await adminFetch<{ campaigns: AdminCampaignSummary[] }>(
            '/api/admin/campaigns',
            token,
          );
          setCampaigns(res.campaigns || []);
        } else if (tab === 'premises') {
          const res = await adminFetch<{ premises: AdminPremise[] }>('/api/admin/premises', token);
          setPremises(res.premises || []);
        } else if (tab === 'invites') {
          const res = await adminFetch<{ invites: AdminInvite[] }>('/api/admin/invites', token);
          setInvites(res.invites || []);
        } else if (tab === 'audit') {
          const res = await adminFetch<{ entries: AdminAuditEntry[] }>('/api/admin/audit', token);
          setAuditEntries(res.entries || []);
        }
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsLoading(false);
      }
    },
    [token, handleApiError],
  );

  useEffect(() => {
    if (!isInitialized) return;
    if (!token || !user) {
      navigate('/admin/login', { replace: true });
      return;
    }
    if (user.role !== 'admin') {
      setForbiddenMessage('Acesso restrito ao Painel Administrativo SaaS.');
      return;
    }
    void loadTab(activeTab);
  }, [isInitialized, token, user, activeTab, loadTab, navigate]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  // User mutations
  const handleAdjustTokens = async (
    userId: string,
    payload: {
      amount: number;
      action: 'credit' | 'debit' | 'refund';
      bucket: 'pack' | 'sub' | 'starter';
      reason: string;
    },
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await adminFetch<{ tokens: AdminUser['tokens'] }>(
        `/api/admin/users/${encodeURIComponent(userId)}/tokens`,
        token,
        { method: 'POST', body: JSON.stringify(payload) },
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, tokens: res.tokens } : u)),
      );
      setFeedback({ type: 'success', message: 'Saldo de tokens ajustado e auditado com sucesso.' });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: handleApiError(err) };
    }
  };

  const handleUpdateUser = async (
    userId: string,
    payload: { plan?: 'free' | 'host_pro'; suspended?: boolean },
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await adminFetch<{ user: Partial<AdminUser> }>(
        `/api/admin/users/${encodeURIComponent(userId)}`,
        token,
        { method: 'PATCH', body: JSON.stringify(payload) },
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, ...res.user } : u)),
      );
      setFeedback({ type: 'success', message: 'Dados do usuário atualizados.' });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: handleApiError(err) };
    }
  };

  const handleDeleteUser = async (userId: string): Promise<{ ok: boolean; error?: string }> => {
    if (user?.id === userId) {
      const msg = 'Auto-exclusão bloqueada: você não pode excluir a própria conta administrativa.';
      setFeedback({ type: 'error', message: msg });
      return { ok: false, error: msg };
    }
    try {
      await adminFetch(`/api/admin/users/${encodeURIComponent(userId)}`, token, {
        method: 'DELETE',
      });
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setFeedback({ type: 'success', message: 'Usuário excluído permanentemente.' });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: handleApiError(err) };
    }
  };

  // Campaign actions
  const handleInspectCampaign = async (id: string): Promise<AdminCampaignDetail | null> => {
    try {
      const res = await adminFetch<{ campaign: AdminCampaignDetail }>(
        `/api/admin/campaigns/${encodeURIComponent(id)}`,
        token,
      );
      return res.campaign;
    } catch (err) {
      handleApiError(err);
      return null;
    }
  };

  const handleDeleteCampaign = async (id: string): Promise<boolean> => {
    try {
      await adminFetch(`/api/admin/campaigns/${encodeURIComponent(id)}`, token, {
        method: 'DELETE',
      });
      setCampaigns((prev) => prev.filter((c) => c.campaign_id !== id));
      setFeedback({ type: 'success', message: 'Campanha excluída com sucesso.' });
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  };

  // Premise actions
  const handleSavePremise = async (payload: Record<string, unknown>): Promise<boolean> => {
    try {
      const res = await adminFetch<{ message?: string }>('/api/admin/premises', token, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setFeedback({
        type: 'success',
        message: res.message || 'Premissa salva no catálogo oficial.',
      });
      await loadTab('premises');
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  };

  const handlePreviewPremise = async (
    payload: Record<string, unknown>,
  ): Promise<AdminPremisePreviewResponse | null> => {
    try {
      return await adminFetch<AdminPremisePreviewResponse>(
        '/api/admin/premises/preview',
        token,
        { method: 'POST', body: JSON.stringify(payload) },
      );
    } catch (err) {
      handleApiError(err);
      return null;
    }
  };

  const handleTogglePublish = async (id: string): Promise<boolean> => {
    try {
      const res = await adminFetch<{ published: boolean }>(
        `/api/admin/premises/${encodeURIComponent(id)}/publish`,
        token,
        { method: 'PATCH' },
      );
      setPremises((prev) =>
        prev.map((p) => (p.id === id ? { ...p, published: res.published } : p)),
      );
      setFeedback({
        type: 'success',
        message: res.published ? 'Premissa publicada na vitrine.' : 'Premissa movida para rascunho.',
      });
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  };

  const handleDeletePremise = async (id: string): Promise<boolean> => {
    try {
      await adminFetch(`/api/admin/premises/${encodeURIComponent(id)}`, token, {
        method: 'DELETE',
      });
      setPremises((prev) => prev.filter((p) => p.id !== id));
      setFeedback({ type: 'success', message: 'Premissa excluída do catálogo oficial.' });
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Inicializando sessão administrativa...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-white leading-tight">
                Centro de Comando SaaS
              </h1>
              <p className="text-xs text-slate-400">
                Admin: <span className="text-slate-200">{user?.email || '—'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isLoading || Boolean(forbiddenMessage)}
              onClick={() => void loadTab(activeTab)}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="px-3 py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/60 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Seções administrativas"
          role="tablist"
          className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-slate-900"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-3 text-xs font-bold whitespace-nowrap border-b-2 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  selected
                    ? 'border-amber-400 text-amber-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
              feedback.type === 'error'
                ? 'bg-rose-950/70 border-rose-700/70 text-rose-200'
                : 'bg-emerald-950/70 border-emerald-700/70 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => setFeedback(null)}
              className="opacity-75 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {forbiddenMessage ? (
          <div
            role="alert"
            className="p-8 rounded-2xl bg-rose-950/40 border border-rose-800/60 text-center space-y-4"
          >
            <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
            <h2 className="text-lg font-bold text-white">Acesso Negado (403)</h2>
            <p className="text-sm text-rose-200 max-w-md mx-auto">{forbiddenMessage}</p>
            <div className="flex items-center justify-center gap-3">
              <Link
                to="/admin/login"
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
              >
                Entrar como Admin
              </Link>
              <Link
                to="/app"
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                Ir para o Hub
              </Link>
            </div>
          </div>
        ) : (
          <div role="tabpanel" aria-label={TABS.find((t) => t.id === activeTab)?.label}>
            {activeTab === 'finance' && (
              <FinanceTab
                metrics={metrics}
                finance={finance}
                dbConnected={dbConnected}
                isLoading={isLoading}
              />
            )}
            {activeTab === 'users' && (
              <UsersTab
                users={users}
                currentUserId={user?.id ?? null}
                isLoading={isLoading}
                onAdjustTokens={handleAdjustTokens}
                onUpdateUser={handleUpdateUser}
                onDeleteUser={handleDeleteUser}
              />
            )}
            {activeTab === 'campaigns' && (
              <CampaignsTab
                campaigns={campaigns}
                isLoading={isLoading}
                onInspectCampaign={handleInspectCampaign}
                onDeleteCampaign={handleDeleteCampaign}
              />
            )}
            {activeTab === 'premises' && (
              <PremisesTab
                premises={premises}
                isLoading={isLoading}
                onSavePremise={handleSavePremise}
                onPreviewPremise={handlePreviewPremise}
                onTogglePublish={handleTogglePublish}
                onDeletePremise={handleDeletePremise}
              />
            )}
            {activeTab === 'invites' && (
              <InvitesTab
                invites={invites}
                isLoading={isLoading}
                onCreateInvites={async (payload) => {
                  try {
                    const res = await adminFetch<{ created?: AdminInvite[] }>(
                      '/api/admin/invites',
                      token,
                      { method: 'POST', body: JSON.stringify(payload) },
                    );
                    setFeedback({
                      type: 'success',
                      message: `${res.created?.length || 1} convite(s) gerado(s) com sucesso.`,
                    });
                    await loadTab('invites');
                    return true;
                  } catch (err) {
                    handleApiError(err);
                    return false;
                  }
                }}
                onDeleteInvite={async (code) => {
                  try {
                    await adminFetch(`/api/admin/invites/${encodeURIComponent(code)}`, token, {
                      method: 'DELETE',
                    });
                    setFeedback({ type: 'success', message: `Convite ${code} excluído.` });
                    await loadTab('invites');
                  } catch (err) {
                    handleApiError(err);
                  }
                }}
              />
            )}
            {activeTab === 'audit' && <AuditTab entries={auditEntries} isLoading={isLoading} />}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboardPage;
