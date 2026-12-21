import React, { useMemo, useState } from 'react';
import { Loader2, Search, ShieldAlert } from 'lucide-react';
import { type AdminAuditEntry, formatDateTime } from './adminApi';

interface AuditTabProps {
  entries: AdminAuditEntry[];
  isLoading: boolean;
}

export const AuditTab: React.FC<AuditTabProps> = ({ entries, isLoading }) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.action.toLowerCase().includes(q) ||
        e.admin_email.toLowerCase().includes(q) ||
        e.target_id.toLowerCase().includes(q) ||
        JSON.stringify(e.details).toLowerCase().includes(q),
    );
  }, [entries, query]);

  if (isLoading && entries.length === 0) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
        <p className="text-sm">Carregando log de auditoria...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">Auditoria Administrativa</h2>
          <p className="text-xs text-slate-400">
            Últimas {entries.length} ações registradas em <code>data/admin_audit.jsonl</code>.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Filtrar registros de auditoria"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar ação, admin ou alvo..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-slate-500" />
          <span>Nenhum registro de auditoria encontrado.</span>
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Data / Hora</th>
                <th className="py-3 px-4">Admin</th>
                <th className="py-3 px-4">Ação</th>
                <th className="py-3 px-4">Alvo</th>
                <th className="py-3 px-4">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-800/40 align-top">
                  <td className="py-3 px-4 whitespace-nowrap text-slate-300">
                    {formatDateTime(entry.timestamp)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-slate-200 font-medium">
                    {entry.admin_email}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 font-semibold">
                      {entry.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                    {entry.target_id}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-400 max-w-md break-all">
                    {JSON.stringify(entry.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
