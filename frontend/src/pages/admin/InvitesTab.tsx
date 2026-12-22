import React, { useState } from 'react';
import { Copy, Check, Plus, Trash2, Ticket, Link as LinkIcon } from 'lucide-react';
import { type AdminInvite, formatDateTime } from './adminApi';

interface InvitesTabProps {
  invites: AdminInvite[];
  isLoading: boolean;
  onCreateInvites: (payload: {
    code?: string;
    note?: string;
    max_uses: number;
    count: number;
  }) => Promise<boolean>;
  onDeleteInvite: (code: string) => Promise<void>;
}

export const InvitesTab: React.FC<InvitesTabProps> = ({
  invites,
  isLoading,
  onCreateInvites,
  onDeleteInvite,
}) => {
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [maxUses, setMaxUses] = useState(1);
  const [count, setCount] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ok = await onCreateInvites({
        code: code.trim() ? code.trim().toUpperCase() : undefined,
        note: note.trim() ? note.trim() : undefined,
        max_uses: Math.max(1, Number(maxUses) || 1),
        count: code.trim() ? 1 : Math.max(1, Math.min(50, Number(count) || 1)),
      });
      if (ok) {
        setCode('');
        setNote('');
        setMaxUses(1);
        setCount(1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Formulário de criação */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-white font-semibold text-sm">
          <Ticket className="w-4 h-4 text-amber-400" />
          <span>Gerar Códigos de Convite</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Código personalizado (opcional)
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex: BETA-2026"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Observação (opcional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex: Grupo do João"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Máx. de usos
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Quantidade (1–50)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              disabled={Boolean(code.trim())}
              value={code.trim() ? 1 : count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white disabled:opacity-50 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Gerando...' : 'Gerar Convite'}</span>
          </button>
        </div>
      </form>

      {/* Lista de convites */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Convites Criados ({invites.length})
          </h3>
        </div>

        {isLoading && invites.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">Carregando convites...</div>
        ) : invites.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Nenhum código de convite cadastrado ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Nota</th>
                  <th className="px-4 py-3">Usos</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Criado em</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {invites.map((inv) => {
                  const exhausted = inv.uses >= inv.max_uses;
                  const registerUrl = `${window.location.origin}/register?invite=${encodeURIComponent(inv.code)}`;
                  return (
                    <tr key={inv.code} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono font-semibold text-amber-300">
                        {inv.code}
                      </td>
                      <td className="px-4 py-3 text-slate-300">{inv.note || '—'}</td>
                      <td className="px-4 py-3 text-slate-300">
                        {inv.uses} / {inv.max_uses}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            !inv.active || exhausted
                              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {!inv.active ? 'Inativo' : exhausted ? 'Esgotado' : 'Ativo'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {formatDateTime(inv.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(inv.code, `code:${inv.code}`)}
                            title="Copiar código"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          >
                            {copiedKey === `code:${inv.code}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(registerUrl, `url:${inv.code}`)}
                            title="Copiar link de cadastro"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          >
                            {copiedKey === `url:${inv.code}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <LinkIcon className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteInvite(inv.code)}
                            title="Excluir convite"
                            className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300"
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
      </div>
    </div>
  );
};
