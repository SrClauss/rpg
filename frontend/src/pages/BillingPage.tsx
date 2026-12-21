import React, { useEffect, useState } from 'react';
import { Coins, Sparkles, ExternalLink, Receipt, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useBillingStore } from '../stores/useBillingStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';

export const BillingPage: React.FC = () => {
  const { user, token } = useAuthStore();
  const {
    starterBalance,
    subBalance,
    packBalance,
    totalBalance,
    packs,
    subscriptions,
    ledger,
    fetchCatalog,
    fetchBalance,
    fetchLedger,
    startCheckout,
    openPortal,
  } = useBillingStore();
  const { locale, jt } = useJourneyI18n();

  const L = (pt: string, en: string, es: string) =>
    locale === 'en' ? en : locale === 'es' ? es : pt;

  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  useEffect(() => {
    void fetchCatalog();
    if (user?.id) {
      void fetchBalance(user.id);
      void fetchLedger(token, user.id);
    }
  }, [user?.id, token, fetchCatalog, fetchBalance, fetchLedger]);

  const isPro = user?.plan === 'host_pro';

  const handleBuy = async (priceId: string, mode: 'payment' | 'subscription') => {
    if (!user?.id || buyingId) return;
    setBillingError(null);
    setBuyingId(priceId);
    try {
      const url = await startCheckout(user.id, priceId, mode);
      if (url) {
        window.location.href = url;
      } else {
        setBillingError(
          L(
            'Não foi possível iniciar o checkout. Verifique sua conexão ou tente novamente em instantes.',
            'Could not start checkout. Check your connection or try again shortly.',
            'No se pudo iniciar el pago. Revisa tu conexión o inténtalo de nuevo en unos instantes.'
          )
        );
      }
    } catch {
      setBillingError(
        L(
          'Erro de conexão ao iniciar o checkout.',
          'Connection error while starting checkout.',
          'Error de conexión al iniciar el pago.'
        )
      );
    } finally {
      setBuyingId(null);
    }
  };

  const handlePortal = async () => {
    if (!token || portalLoading) return;
    setBillingError(null);
    setPortalLoading(true);
    try {
      const url = await openPortal(token);
      if (url) {
        window.location.href = url;
      } else {
        setBillingError(
          L(
            'Não foi possível abrir o portal de assinatura. Disponível após a primeira compra ou assinatura.',
            'Could not open the billing portal. Available after your first purchase or subscription.',
            'No se pudo abrir el portal de suscripción. Disponible después de tu primera compra o suscripción.'
          )
        );
      }
    } catch {
      setBillingError(
        L(
          'Erro de conexão ao abrir o portal de assinatura.',
          'Connection error while opening the billing portal.',
          'Error de conexión al abrir el portal de suscripción.'
        )
      );
    } finally {
      setPortalLoading(false);
    }
  };

  const formatEntryType = (entryType: string): string => {
    const key = entryType.toLowerCase();
    const map: Record<string, [string, string, string]> = {
      starter_grant: ['Bônus Inicial', 'Starter Grant', 'Bono Inicial'],
      pack_purchase: ['Compra de Pacote', 'Pack Purchase', 'Compra de Paquete'],
      subscription_grant: ['Crédito Assinatura', 'Subscription Grant', 'Crédito Suscripción'],
      subscription_renewal: ['Renovação Pro', 'Pro Renewal', 'Renovación Pro'],
      turn_debit: ['Turno IA', 'AI Turn', 'Turno IA'],
      scene_debit: ['Geração de Cena', 'Scene Generation', 'Generación de Escena'],
      campaign_create: ['Criação de Campanha', 'Campaign Creation', 'Creación de Campaña'],
      refund: ['Estorno', 'Refund', 'Reembolso'],
    };
    const found = map[key];
    if (found) return L(found[0], found[1], found[2]);
    return entryType.replace(/_/g, ' ');
  };

  const formatStatus = (status: string): string => {
    const key = status.toLowerCase();
    const map: Record<string, [string, string, string]> = {
      completed: ['Concluído', 'Completed', 'Completado'],
      settled: ['Liquidado', 'Settled', 'Liquidado'],
      pending: ['Pendente', 'Pending', 'Pendiente'],
      failed: ['Falhou', 'Failed', 'Fallido'],
      refunded: ['Estornado', 'Refunded', 'Reembolsado'],
    };
    const found = map[key];
    if (found) return L(found[0], found[1], found[2]);
    return status;
  };

  const dateLocale = locale === 'en' ? 'en-US' : locale === 'es' ? 'es-ES' : 'pt-BR';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{jt('billingTitle')}</h1>
          {isPro && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/60 text-purple-200 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              {L('Plano Ativo', 'Active Plan', 'Plan Activo')}
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={portalLoading || !token}
          onClick={() => void handlePortal()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-slate-200 border border-slate-700 cursor-pointer"
        >
          {portalLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ExternalLink className="w-3.5 h-3.5" />
          )}
          {portalLoading
            ? L('Abrindo portal...', 'Opening portal...', 'Abriendo portal...')
            : jt('billingManagePortal')}
        </button>
      </div>

      {billingError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{billingError}</span>
          </div>
          <button
            type="button"
            onClick={() => setBillingError(null)}
            className="px-2 py-1 rounded bg-rose-900/60 hover:bg-rose-800 text-[11px] font-semibold cursor-pointer"
          >
            {L('Fechar', 'Dismiss', 'Cerrar')}
          </button>
        </div>
      )}

      {/* Balance FIFO Breakdown */}
      <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-300 font-bold">
            <Coins className="w-5 h-5" />
            <span>{jt('billingTotalBalance')}</span>
          </div>
          <span className="text-3xl font-extrabold text-white">
            {totalBalance} <span className="text-sm font-normal text-slate-400">{jt('tokensUnit')}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-slate-400">{jt('billingStarterBucket')}</div>
            <div className="text-xl font-bold text-emerald-400 mt-1">{starterBalance}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-slate-400">{jt('billingSubBucket')}</div>
            <div className="text-xl font-bold text-purple-400 mt-1">{subBalance}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-slate-400">{jt('billingPackBucket')}</div>
            <div className="text-xl font-bold text-amber-400 mt-1">{packBalance}</div>
          </div>
        </div>
        <p className="text-xs text-slate-400">{jt('billingFifoNote')}</p>
      </section>

      {/* Packs & Subscription */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-white">{jt('billingPacksTitle')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {packs.map((pack) => {
              const effectiveCents = isPro
                ? Math.round(pack.price_usd_cents * 0.85)
                : pack.price_usd_cents;
              const isLoadingThis = buyingId === pack.id;
              return (
                <div
                  key={pack.id}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-2xl font-extrabold text-amber-300">
                      {pack.tokens}{' '}
                      <span className="text-xs font-normal text-slate-400">{jt('tokensUnit')}</span>
                    </div>
                    <div className="text-lg font-bold text-white mt-1">
                      ${(effectiveCents / 100).toFixed(2)}
                    </div>
                    {isPro && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-purple-950 text-purple-300 text-[10px] font-bold">
                        15% OFF PRO
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={buyingId !== null}
                    onClick={() => void handleBuy(pack.id, 'payment')}
                    className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    {isLoadingThis && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {isLoadingThis
                      ? L('Redirecionando...', 'Redirecting...', 'Redirigiendo...')
                      : jt('billingBuyPack')}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Guildmaster Pro Card */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-purple-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            {jt('billingProTitle')}
          </h2>
          {subscriptions.map((sub) => {
            const isLoadingThis = buyingId === sub.id;
            return (
              <div
                key={sub.id}
                className="p-5 rounded-2xl bg-gradient-to-b from-purple-950/60 to-slate-900 border border-purple-500/60 space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-lg font-bold text-white">{sub.name}</div>
                    {isPro && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-600/60 text-emerald-300 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        {L('Plano Ativo', 'Active Plan', 'Plan Activo')}
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-extrabold text-purple-300 mt-1">
                    ${(sub.price_usd_cents / 100).toFixed(2)}/{L('mês', 'mo', 'mes')}
                  </div>
                  <p className="text-xs text-slate-300 mt-2">
                    {sub.monthly_tokens} {jt('tokensUnit')}/{L('mês', 'mo', 'mes')} ·{' '}
                    {L('acúmulo até', 'rollover up to', 'acumulación hasta')} {sub.rollover_cap} ·{' '}
                    {sub.pack_discount_pct}% OFF {L('pacotes', 'packs', 'paquetes')}
                  </p>
                </div>
                {isPro ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-2.5 rounded-xl bg-emerald-950/60 border border-emerald-700/50 text-emerald-300 font-bold text-xs cursor-not-allowed inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {L('Plano Ativo', 'Active Plan', 'Plan Activo')}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={buyingId !== null}
                    onClick={() => void handleBuy(sub.id, 'subscription')}
                    className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    {isLoadingThis && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {isLoadingThis
                      ? L('Redirecionando...', 'Redirecting...', 'Redirigiendo...')
                      : jt('billingSubscribePro')}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Ledger Table */}
      <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Receipt className="w-4 h-4 text-sky-400" />
          {jt('billingLedgerTitle')}
        </h2>

        {ledger.length === 0 ? (
          <p className="text-sm text-slate-500">{jt('billingLedgerEmpty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4">{L('Data', 'Date', 'Fecha')}</th>
                  <th className="py-2 pr-4">{L('Tipo', 'Type', 'Tipo')}</th>
                  <th className="py-2 pr-4">{L('Status', 'Status', 'Estado')}</th>
                  <th className="py-2 pr-4 text-right">{L('Variação', 'Delta', 'Delta')}</th>
                  <th className="py-2 text-right">{L('Saldo', 'Balance', 'Saldo')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {ledger.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-4 text-slate-400 font-mono">
                      {new Date(row.created_at).toLocaleString(dateLocale)}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-slate-200 capitalize">
                      {formatEntryType(row.entry_type)}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-400">{formatStatus(row.status)}</td>
                    <td
                      className={`py-2.5 pr-4 text-right font-mono font-bold ${
                        row.total_delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {row.total_delta >= 0 ? `+${row.total_delta}` : row.total_delta}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-200">{row.balance_after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
