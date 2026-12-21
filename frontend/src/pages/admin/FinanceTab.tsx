import React from 'react';
import {
  DollarSign,
  TrendingUp,
  Cpu,
  Users,
  Radio,
  BookOpen,
  FileText,
  Database,
  Loader2,
} from 'lucide-react';
import {
  type AdminFinance,
  type AdminMetrics,
  formatInt,
  formatUsd,
} from './adminApi';

interface FinanceTabProps {
  metrics: AdminMetrics | null;
  finance: AdminFinance | null;
  dbConnected: boolean | null;
  isLoading: boolean;
}

export const FinanceTab: React.FC<FinanceTabProps> = ({
  metrics,
  finance,
  dbConnected,
  isLoading,
}) => {
  if (isLoading && !finance && !metrics) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
        <p className="text-sm">Carregando indicadores financeiros e operacionais...</p>
      </div>
    );
  }

  if (!finance && !metrics) {
    return (
      <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-sm">
        Nenhum dado financeiro ou operacional disponível no momento.
      </div>
    );
  }

  const rev = finance?.revenue;
  const llm = finance?.llm_costs;
  const displayRevenue =
    rev && rev.total_real_usd > 0 ? rev.total_real_usd : rev?.total_estimated_usd ?? 0;
  const marginPct = finance?.margin_pct ?? 0;
  const grossProfit = finance?.gross_profit_usd ?? 0;

  return (
    <div className="space-y-6">
      {/* Connection & Tier Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
        <div className="flex items-center gap-3">
          <Database
            className={`w-5 h-5 ${dbConnected ? 'text-emerald-400' : 'text-amber-400'}`}
          />
          <div>
            <p className="text-sm font-semibold text-white">
              Ledger SQLite: {dbConnected ? 'Conectado' : 'Modo Estimado (Sem DB)'}
            </p>
            <p className="text-xs text-slate-400">
              Tier SaaS: <span className="text-slate-200 font-medium">{metrics?.saas_tier ?? '—'}</span>
            </p>
          </div>
        </div>
        {rev && (
          <div className="flex items-center gap-4 text-xs text-slate-300">
            <span>
              Assinaturas ativas:{' '}
              <strong className="text-white">{formatInt(rev.active_subscriptions)}</strong>
            </span>
            <span>
              Usuários pagos:{' '}
              <strong className="text-white">{formatInt(rev.paid_plan_users)}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Primary Financial KPIs */}
      <section aria-labelledby="kpi-finance-heading">
        <h2 id="kpi-finance-heading" className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">
          Resumo Financeiro
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Receita Total</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-white">
              {formatUsd(displayRevenue)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Real: {formatUsd(rev?.total_real_usd ?? 0)} · Est.:{' '}
              {formatUsd(rev?.total_estimated_usd ?? 0)}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Pacotes vs. Assinaturas</span>
              <DollarSign className="w-4 h-4 text-sky-400" />
            </div>
            <p className="mt-2 text-lg font-bold text-white">
              {formatUsd(rev?.packs_real_usd || rev?.packs_estimated_usd || 0)}{' '}
              <span className="text-xs font-normal text-slate-400">pacotes</span>
            </p>
            <p className="mt-0.5 text-sm font-semibold text-sky-300">
              {formatUsd(rev?.subscriptions_real_usd || rev?.subscriptions_estimated_usd || 0)}{' '}
              <span className="text-xs font-normal text-slate-400">assinaturas</span>
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Custo Total LLM</span>
              <Cpu className="w-4 h-4 text-rose-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-rose-300">
              {formatUsd(llm?.total_cost_usd ?? 0)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Gemini + DeepSeek + Outros
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Lucro Bruto & Margem</span>
              <TrendingUp
                className={`w-4 h-4 ${grossProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
              />
            </div>
            <p
              className={`mt-2 text-2xl font-extrabold ${
                grossProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatUsd(grossProfit)}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Margem: <strong>{marginPct.toFixed(1)}%</strong>
            </p>
          </div>
        </div>
      </section>

      {/* LLM Provider Breakdown */}
      {llm && (
        <section aria-labelledby="llm-breakdown-heading">
          <h2 id="llm-breakdown-heading" className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">
            Custos por Provedor LLM
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(
              [
                { key: 'gemini', label: 'Google Gemini', data: llm.gemini, accent: 'border-sky-500/40' },
                { key: 'deepseek', label: 'DeepSeek', data: llm.deepseek, accent: 'border-amber-500/40' },
                { key: 'other', label: 'Outros Provedores', data: llm.other, accent: 'border-slate-700' },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className={`p-5 rounded-2xl bg-slate-900 border ${item.accent}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{item.label}</span>
                  <span className="text-sm font-extrabold text-amber-300">
                    {formatUsd(item.data.cost_usd)}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-400">
                  <div>
                    <dt>Chamadas</dt>
                    <dd className="text-slate-200 font-semibold">{formatInt(item.data.calls)}</dd>
                  </div>
                  <div>
                    <dt>Tokens Entrada</dt>
                    <dd className="text-slate-200 font-semibold">{formatInt(item.data.input_tokens)}</dd>
                  </div>
                  <div>
                    <dt>Tokens Saída</dt>
                    <dd className="text-slate-200 font-semibold">{formatInt(item.data.output_tokens)}</dd>
                  </div>
                  <div>
                    <dt>Tokens Cached</dt>
                    <dd className="text-slate-200 font-semibold">{formatInt(item.data.cached_tokens)}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Operational Metrics */}
      {metrics && (
        <section aria-labelledby="ops-metrics-heading">
          <h2 id="ops-metrics-heading" className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">
            Métricas Operacionais
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Users className="w-3.5 h-3.5 text-sky-400" />
                <span>Usuários</span>
              </div>
              <p className="mt-1.5 text-xl font-bold text-white">{formatInt(metrics.total_users)}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span>Mestres / Admins</span>
              </div>
              <p className="mt-1.5 text-xl font-bold text-white">{formatInt(metrics.total_hosts)}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                <span>Jogadores</span>
              </div>
              <p className="mt-1.5 text-xl font-bold text-white">{formatInt(metrics.total_players)}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Radio className="w-3.5 h-3.5 text-rose-400" />
                <span>Salas Ativas</span>
              </div>
              <p className="mt-1.5 text-xl font-bold text-white">{formatInt(metrics.active_rooms)}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <BookOpen className="w-3.5 h-3.5 text-violet-400" />
                <span>Campanhas</span>
              </div>
              <p className="mt-1.5 text-xl font-bold text-white">{formatInt(metrics.saved_campaigns)}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <FileText className="w-3.5 h-3.5 text-cyan-400" />
                <span>Premissas</span>
              </div>
              <p className="mt-1.5 text-xl font-bold text-white">{formatInt(metrics.saved_premises)}</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
