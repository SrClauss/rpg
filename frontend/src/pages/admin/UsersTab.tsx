import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Coins,
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  Trash2,
  Loader2,
  ShieldCheck,
  MailCheck,
  MailX,
  X,
  AlertTriangle,
} from 'lucide-react';
import { type AdminUser, formatInt } from './adminApi';

interface MutationResult {
  ok: boolean;
  error?: string;
}

interface UsersTabProps {
  users: AdminUser[];
  currentUserId: string | null;
  isLoading: boolean;
  onAdjustTokens: (
    userId: string,
    payload: { amount: number; action: 'credit' | 'debit' | 'refund'; bucket: 'pack' | 'sub' | 'starter'; reason: string },
  ) => Promise<MutationResult>;
  onUpdateUser: (userId: string, payload: { plan?: 'free' | 'host_pro'; suspended?: boolean }) => Promise<MutationResult>;
  onDeleteUser: (userId: string) => Promise<MutationResult>;
}

type ConfirmActionState =
  | { type: 'suspend'; user: AdminUser; nextSuspended: boolean }
  | { type: 'delete'; user: AdminUser }
  | { type: 'plan'; user: AdminUser; nextPlan: 'free' | 'host_pro' }
  | null;

export const UsersTab: React.FC<UsersTabProps> = ({
  users,
  currentUserId,
  isLoading,
  onAdjustTokens,
  onUpdateUser,
  onDeleteUser,
}) => {
  const [query, setQuery] = useState('');
  const [tokenModalUser, setTokenModalUser] = useState<AdminUser | null>(null);
  const [tokenAction, setTokenAction] = useState<'credit' | 'debit' | 'refund'>('credit');
  const [tokenBucket, setTokenBucket] = useState<'pack' | 'sub' | 'starter'>('pack');
  const [tokenAmount, setTokenAmount] = useState('100');
  const [tokenReason, setTokenReason] = useState('');
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const [confirmAction, setConfirmAction] = useState<ConfirmActionState>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isMutating) {
        setTokenModalUser(null);
        setConfirmAction(null);
        setConfirmError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMutating]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        u.plan.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [users, query]);

  const openTokenModal = (user: AdminUser) => {
    setTokenModalUser(user);
    setTokenAction('credit');
    setTokenBucket('pack');
    setTokenAmount('100');
    setTokenReason('');
    setTokenError(null);
  };

  const handleTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenModalUser) return;
    const parsedAmount = Number.parseInt(tokenAmount, 10);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setTokenError('Informe uma quantidade inteira positiva de tokens.');
      return;
    }
    if (!tokenReason.trim()) {
      setTokenError('O motivo é obrigatório para auditoria no ledger.');
      return;
    }
    setTokenError(null);
    setIsMutating(true);
    const res = await onAdjustTokens(tokenModalUser.id, {
      amount: parsedAmount,
      action: tokenAction,
      bucket: tokenBucket,
      reason: tokenReason.trim(),
    });
    setIsMutating(false);
    if (res.ok) {
      setTokenModalUser(null);
    } else if (res.error) {
      setTokenError(res.error);
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    setConfirmError(null);
    setIsMutating(true);
    let res: MutationResult = { ok: false };
    if (confirmAction.type === 'suspend') {
      res = await onUpdateUser(confirmAction.user.id, { suspended: confirmAction.nextSuspended });
    } else if (confirmAction.type === 'plan') {
      res = await onUpdateUser(confirmAction.user.id, { plan: confirmAction.nextPlan });
    } else if (confirmAction.type === 'delete') {
      res = await onDeleteUser(confirmAction.user.id);
    }
    setIsMutating(false);
    if (res.ok) {
      setConfirmAction(null);
    } else if (res.error) {
      setConfirmError(res.error);
    }
  };

  if (isLoading && users.length === 0) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
        <p className="text-sm">Carregando usuários e carteiras de tokens...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">Gestão de Usuários ({filtered.length})</h2>
          <p className="text-xs text-slate-400">
            Planos, verificação de e-mail, suspensão e ajuste auditado de tokens.
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Buscar usuários"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, e-mail, ID ou plano..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-sm">
          Nenhum usuário encontrado para o filtro atual.
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Usuário</th>
                <th className="py-3 px-4">Plano</th>
                <th className="py-3 px-4">E-mail</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Tokens (Starter / Sub / Pack)</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((u) => {
                const isSelf = currentUserId === u.id;
                const nextPlan: 'free' | 'host_pro' = u.plan === 'host_pro' ? 'free' : 'host_pro';
                return (
                  <tr key={u.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{u.name || 'Sem nome'}</span>
                        {u.role === 'admin' && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-bold">
                            <ShieldCheck className="w-3 h-3" />
                            ADMIN
                          </span>
                        )}
                        {isSelf && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-bold">
                            VOCÊ
                          </span>
                        )}
                      </div>
                      <div className="text-slate-400">{u.email}</div>
                      <div className="text-[10px] font-mono text-slate-500">{u.id}</div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md font-bold ${
                          u.plan === 'host_pro'
                            ? 'bg-violet-500/15 text-violet-300 border border-violet-500/30'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {u.plan}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {u.email_verified ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                          <MailCheck className="w-3.5 h-3.5" />
                          Verificado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                          <MailX className="w-3.5 h-3.5" />
                          Pendente
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {u.suspended ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30 font-semibold">
                          <Ban className="w-3 h-3" />
                          Suspenso
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Ativo
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-white">
                        {formatInt(u.tokens?.total_balance ?? 0)} total
                      </div>
                      <div className="text-[11px] text-slate-400">
                        S: {formatInt(u.tokens?.starter_balance ?? 0)} · Sub:{' '}
                        {formatInt(u.tokens?.sub_balance ?? 0)} · Pack:{' '}
                        {formatInt(u.tokens?.pack_balance ?? 0)}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openTokenModal(u)}
                          title="Creditar / Debitar / Estornar Tokens"
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Coins className="w-3.5 h-3.5" />
                          Tokens
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmAction({ type: 'plan', user: u, nextPlan })}
                          title={`Alterar plano para ${nextPlan}`}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          {nextPlan}
                        </button>

                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() =>
                            setConfirmAction({
                              type: 'suspend',
                              user: u,
                              nextSuspended: !u.suspended,
                            })
                          }
                          title={
                            isSelf
                              ? 'Não é permitido suspender a própria conta administrativa'
                              : u.suspended
                                ? 'Reativar usuário'
                                : 'Suspender usuário'
                          }
                          className={`px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 border ${
                            isSelf
                              ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                              : u.suspended
                                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30 cursor-pointer'
                                : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/30 cursor-pointer'
                          }`}
                        >
                          <Ban className="w-3.5 h-3.5" />
                          {u.suspended ? 'Reativar' : 'Suspender'}
                        </button>

                        <button
                          type="button"
                          disabled={isSelf}
                          aria-label={`Excluir usuário ${u.email}`}
                          onClick={() => setConfirmAction({ type: 'delete', user: u })}
                          title={
                            isSelf
                              ? 'Auto-exclusão bloqueada por segurança'
                              : 'Excluir usuário permanentemente'
                          }
                          className={`p-1.5 rounded-lg border ${
                            isSelf
                              ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                              : 'bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border-rose-700/50 cursor-pointer'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Token Adjustment Modal */}
      {tokenModalUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="token-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 id="token-modal-title" className="text-lg font-bold text-white">
                Ajustar Tokens
              </h3>
              <button
                type="button"
                aria-label="Fechar modal"
                onClick={() => !isMutating && setTokenModalUser(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Usuário: <strong className="text-white">{tokenModalUser.email}</strong> (Saldo atual:{' '}
              <strong className="text-amber-300">
                {formatInt(tokenModalUser.tokens?.total_balance ?? 0)}
              </strong>
              )
            </p>

            <form onSubmit={handleTokenSubmit} className="space-y-4">
              {tokenError && (
                <div
                  role="alert"
                  className="p-2.5 rounded-lg bg-rose-950/70 border border-rose-700 text-rose-200 text-xs"
                >
                  {tokenError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="token-action" className="block text-xs font-medium text-slate-300 mb-1">
                    Ação
                  </label>
                  <select
                    id="token-action"
                    value={tokenAction}
                    onChange={(e) =>
                      setTokenAction(e.target.value as 'credit' | 'debit' | 'refund')
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="credit">Creditar</option>
                    <option value="debit">Debitar</option>
                    <option value="refund">Estornar (Refund)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="token-bucket" className="block text-xs font-medium text-slate-300 mb-1">
                    Bucket
                  </label>
                  <select
                    id="token-bucket"
                    value={tokenBucket}
                    onChange={(e) =>
                      setTokenBucket(e.target.value as 'pack' | 'sub' | 'starter')
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="pack">Pack</option>
                    <option value="sub">Subscription</option>
                    <option value="starter">Starter</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="token-amount" className="block text-xs font-medium text-slate-300 mb-1">
                  Quantidade de Tokens
                </label>
                <input
                  id="token-amount"
                  type="number"
                  min={1}
                  required
                  value={tokenAmount}
                  onChange={(e) => setTokenAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label htmlFor="token-reason" className="block text-xs font-medium text-slate-300 mb-1">
                  Motivo (obrigatório)
                </label>
                <input
                  id="token-reason"
                  type="text"
                  required
                  value={tokenReason}
                  onChange={(e) => setTokenReason(e.target.value)}
                  placeholder="Ex: Bônus promocional / Estorno de erro de cobrança"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => setTokenModalUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isMutating}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isMutating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirmar Ajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal (Plan / Suspend / Delete) */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-user-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6">
            <div className="flex items-center gap-2.5 text-amber-400 mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 id="confirm-user-modal-title" className="text-base font-bold text-white">
                {confirmAction.type === 'delete'
                  ? 'Excluir Usuário Permanentemente'
                  : confirmAction.type === 'suspend'
                    ? confirmAction.nextSuspended
                      ? 'Suspender Usuário'
                      : 'Reativar Usuário'
                    : 'Alterar Plano do Usuário'}
              </h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {confirmAction.type === 'delete' && (
                <>
                  Tem certeza que deseja excluir a conta{' '}
                  <strong className="text-white">{confirmAction.user.email}</strong>? Esta ação é
                  irreversível e será registrada na auditoria.
                </>
              )}
              {confirmAction.type === 'suspend' && (
                <>
                  Confirma {confirmAction.nextSuspended ? 'suspender' : 'reativar'} o acesso de{' '}
                  <strong className="text-white">{confirmAction.user.email}</strong>?
                </>
              )}
              {confirmAction.type === 'plan' && (
                <>
                  Alterar o plano de{' '}
                  <strong className="text-white">{confirmAction.user.email}</strong> de{' '}
                  <code>{confirmAction.user.plan}</code> para <code>{confirmAction.nextPlan}</code>?
                </>
              )}
            </p>

            {confirmError && (
              <div
                role="alert"
                className="mt-3 p-2.5 rounded-lg bg-rose-950/70 border border-rose-700 text-rose-200 text-xs"
              >
                {confirmError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => {
                  setConfirmAction(null);
                  setConfirmError(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isMutating}
                onClick={handleConfirmExecute}
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  confirmAction.type === 'delete' ||
                  (confirmAction.type === 'suspend' && confirmAction.nextSuspended)
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                {isMutating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
