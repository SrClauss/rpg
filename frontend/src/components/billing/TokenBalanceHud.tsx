import React from 'react';
import { Coins, X, Sparkles } from 'lucide-react';
import { useBillingStore } from '../../stores/useBillingStore';
import { useI18nStore } from '../../stores/useI18nStore';

export const TokenBalanceHud: React.FC = () => {
  const { totalBalance, packs, subscriptions, isPricingOpen, setPricingOpen } = useBillingStore();
  const { t } = useI18nStore();

  return (
    <>
      <button
        type="button"
        onClick={() => setPricingOpen(true)}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold border bg-amber-950/60 text-amber-300 border-amber-700/60 hover:bg-amber-900/60 transition-colors shrink-0"
        title={t('tokenBalanceTitle')}
      >
        <Coins className="w-3.5 h-3.5 text-amber-400" />
        <span className="font-mono">{totalBalance}</span>
        <span className="hidden md:inline text-[10px] text-amber-400/80">{t('tokensLabel')}</span>
      </button>

      {isPricingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-5 text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-amber-400" />
                <h2 className="text-sm font-bold uppercase tracking-wider">
                  {t('pricingModalTitle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPricingOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-4">
              {packs.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-slate-700 bg-slate-800/70 p-3 flex flex-col items-center text-center"
                >
                  <span className="text-lg font-bold text-amber-300 font-mono">{p.tokens}</span>
                  <span className="text-[11px] text-slate-400 mb-2">{t('tokensLabel')}</span>
                  <span className="text-xs font-semibold text-emerald-400">
                    ${(p.price_usd_cents / 100).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-lg border border-sky-700/60 bg-sky-950/30 p-3 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{sub.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {sub.monthly_tokens} {t('subDetailsSuffix')} {sub.rollover_cap} • {sub.pack_discount_pct}{t('subDiscountSuffix')}
                  </p>
                </div>
                <span className="text-sm font-bold text-sky-300 font-mono">
                  ${(sub.price_usd_cents / 100).toFixed(2)}{t('perMonth')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
