import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Eye,
  Trash2,
  Loader2,
  X,
  AlertTriangle,
  Radio,
  Archive,
} from 'lucide-react';
import {
  type AdminCampaignDetail,
  type AdminCampaignSummary,
  formatDateTime,
  formatInt,
} from './adminApi';

interface CampaignsTabProps {
  campaigns: AdminCampaignSummary[];
  isLoading: boolean;
  onInspectCampaign: (id: string) => Promise<AdminCampaignDetail | null>;
  onDeleteCampaign: (id: string) => Promise<boolean>;
}

type InspectSubTab = 'premise' | 'skeleton' | 'characters' | 'world' | 'chronicle';

export const CampaignsTab: React.FC<CampaignsTabProps> = ({
  campaigns,
  isLoading,
  onInspectCampaign,
  onDeleteCampaign,
}) => {
  const [query, setQuery] = useState('');
  const [inspectDetail, setInspectDetail] = useState<AdminCampaignDetail | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectTab, setInspectTab] = useState<InspectSubTab>('premise');
  const [deleteTarget, setDeleteTarget] = useState<AdminCampaignSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        setInspectDetail(null);
        setDeleteTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDeleting]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return campaigns;
    return campaigns.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.campaign_id.toLowerCase().includes(q) ||
        c.room_code.toLowerCase().includes(q) ||
        c.owner.toLowerCase().includes(q) ||
        c.style.toLowerCase().includes(q),
    );
  }, [campaigns, query]);

  const handleInspect = async (id: string) => {
    setInspectLoading(true);
    setInspectTab('premise');
    const detail = await onInspectCampaign(id);
    setInspectLoading(false);
    if (detail) {
      setInspectDetail(detail);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const ok = await onDeleteCampaign(deleteTarget.campaign_id);
    setIsDeleting(false);
    if (ok) {
      setDeleteTarget(null);
    }
  };

  if (isLoading && campaigns.length === 0) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
        <p className="text-sm">Carregando campanhas salvas e ativas...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">Campanhas ({filtered.length})</h2>
          <p className="text-xs text-slate-400">
            Inspecione premissa, esqueleto oculto, personagens, mundo e crônica de qualquer mesa.
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Buscar campanhas"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título, sala, owner ou ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-sm">
          Nenhuma campanha encontrada.
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Campanha</th>
                <th className="py-3 px-4">Status / Sala</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Capítulo / Estilo</th>
                <th className="py-3 px-4">Jogadores</th>
                <th className="py-3 px-4">Atualizado</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((c) => (
                <tr key={c.campaign_id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-white max-w-xs truncate">{c.title}</div>
                    <div className="text-[10px] font-mono text-slate-500">{c.campaign_id}</div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {c.status === 'active' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                        <Radio className="w-3 h-3" />
                        Ativa ({c.room_code || '—'})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 font-semibold">
                        <Archive className="w-3 h-3" />
                        Salva ({c.room_code || '—'})
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                    {c.owner}
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-slate-200">{c.chapter}</div>
                    <div className="text-[11px] text-slate-400">{c.style}</div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-slate-200 font-semibold">
                    {formatInt(c.players_count)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-slate-400">
                    {formatDateTime(c.updated_at)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleInspect(c.campaign_id)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspecionar
                      </button>
                      <button
                        type="button"
                        aria-label={`Excluir campanha ${c.title}`}
                        onClick={() => setDeleteTarget(c)}
                        className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-700/50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Inspect Loading Overlay */}
      {inspectLoading && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-700 flex items-center gap-3 text-sm text-white">
            <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
            <span>Carregando dados completos da campanha...</span>
          </div>
        </div>
      )}

      {/* Inspect Campaign Modal */}
      {inspectDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-campaign-title"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h3 id="inspect-campaign-title" className="text-lg font-bold text-white">
                  Inspeção de Campanha
                </h3>
                <p className="text-xs font-mono text-slate-400">
                  ID: {inspectDetail.campaign_id} · Estilo: {inspectDetail.literary_style || '—'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar inspeção"
                onClick={() => setInspectDetail(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 pt-3 border-b border-slate-800 flex flex-wrap gap-2">
              {(
                [
                  { id: 'premise', label: 'Premissa' },
                  { id: 'skeleton', label: 'Hidden Skeleton' },
                  {
                    id: 'characters',
                    label: `Personagens (${inspectDetail.characters?.length ?? 0})`,
                  },
                  {
                    id: 'world',
                    label: `Mundo (${inspectDetail.world?.entities?.length ?? 0})`,
                  },
                  {
                    id: 'chronicle',
                    label: `Crônica (${inspectDetail.chronicle?.length ?? 0})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInspectTab(tab.id)}
                  className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    inspectTab === tab.id
                      ? 'border-amber-400 text-amber-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
              {inspectTab === 'premise' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <h4 className="font-bold text-slate-300 mb-2 uppercase tracking-wider text-[11px]">
                      Premissa Narrativa
                    </h4>
                    <p className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {inspectDetail.premise || 'Sem premissa registrada.'}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <h4 className="font-bold text-slate-300 mb-2 uppercase tracking-wider text-[11px]">
                      Manifesto Completo
                    </h4>
                    <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap">
                      {JSON.stringify(inspectDetail.manifest, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {inspectTab === 'skeleton' && (
                <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-amber-200 overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(inspectDetail.skeleton ?? {}, null, 2)}
                </pre>
              )}

              {inspectTab === 'characters' && (
                <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-sky-200 overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(inspectDetail.characters ?? [], null, 2)}
                </pre>
              )}

              {inspectTab === 'world' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <h4 className="font-bold text-slate-300 mb-2 uppercase tracking-wider text-[11px]">
                      Cena Ativa
                    </h4>
                    <pre className="text-[11px] font-mono text-emerald-200 overflow-x-auto whitespace-pre-wrap">
                      {JSON.stringify(inspectDetail.world?.active_scene ?? null, null, 2)}
                    </pre>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <h4 className="font-bold text-slate-300 mb-2 uppercase tracking-wider text-[11px]">
                      Entidades do Mundo
                    </h4>
                    <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap">
                      {JSON.stringify(inspectDetail.world?.entities ?? [], null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {inspectTab === 'chronicle' && (
                <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-200 overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(inspectDetail.chronicle ?? [], null, 2)}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-campaign-title"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6">
            <div className="flex items-center gap-2.5 text-rose-400 mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 id="delete-campaign-title" className="text-base font-bold text-white">
                Excluir Campanha
              </h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Deseja remover permanentemente a campanha{' '}
              <strong className="text-white">{deleteTarget.title}</strong> (
              <code>{deleteTarget.campaign_id}</code>)? Se estiver ativa em memória, a sala também
              será encerrada.
            </p>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Excluir Campanha
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
