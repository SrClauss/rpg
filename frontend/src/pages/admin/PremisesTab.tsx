import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Sparkles,
  Plus,
  Edit3,
  Copy,
  Globe,
  EyeOff,
  Trash2,
  Loader2,
  Save,
  AlertTriangle,
  X,
} from 'lucide-react';
import { type AdminPremise, type AdminPremisePreviewResponse } from './adminApi';

interface PremisesTabProps {
  premises: AdminPremise[];
  isLoading: boolean;
  onSavePremise: (payload: Record<string, unknown>) => Promise<boolean>;
  onPreviewPremise: (payload: Record<string, unknown>) => Promise<AdminPremisePreviewResponse | null>;
  onTogglePublish: (id: string) => Promise<boolean>;
  onDeletePremise: (id: string) => Promise<boolean>;
}

interface PremiseFormState {
  id: string;
  title: string;
  premise: string;
  style: 'roleplay' | 'balanced' | 'combat' | string;
  locale: 'pt' | 'en' | 'es';
  cover_hint: string;
  tagsText: string;
  skeletonJson: string;
  published: boolean;
  auto_refine_ai: boolean;
}

const EMPTY_FORM: PremiseFormState = {
  id: '',
  title: '',
  premise: '',
  style: 'balanced',
  locale: 'pt',
  cover_hint: '',
  tagsText: '',
  skeletonJson: '',
  published: true,
  auto_refine_ai: true,
};

function normalizeStyle(raw?: string): string {
  const s = (raw || '').toLowerCase();
  if (s === 'roleplay' || s === 'balanced' || s === 'combat') return s;
  return raw || 'balanced';
}

function normalizeLocale(raw?: string): 'pt' | 'en' | 'es' {
  if (raw === 'en' || raw === 'es') return raw;
  return 'pt';
}

export const PremisesTab: React.FC<PremisesTabProps> = ({
  premises,
  isLoading,
  onSavePremise,
  onPreviewPremise,
  onTogglePublish,
  onDeletePremise,
}) => {
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'official' | 'user'>('all');
  const [form, setForm] = useState<PremiseFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewResult, setPreviewResult] = useState<AdminPremisePreviewResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPremise | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        setDeleteTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDeleting]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return premises.filter((p) => {
      const isUserSource = p.source === 'user' || p.source === 'user_campaign';
      if (sourceFilter === 'official' && isUserSource) return false;
      if (sourceFilter === 'user' && !isUserSource) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.premise.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [premises, sourceFilter, query]);

  const loadIntoForm = (item: AdminPremise, asClone: boolean) => {
    setFormError(null);
    setPreviewResult(null);
    setForm({
      id: asClone ? '' : item.id,
      title: asClone ? `${item.title} (Curada)` : item.title,
      premise: item.premise || '',
      style: normalizeStyle(item.style || item.literary_style),
      locale: normalizeLocale(item.locale),
      cover_hint: item.cover_hint || '',
      tagsText: (item.tags || []).join(', '),
      skeletonJson: item.skeleton ? JSON.stringify(item.skeleton, null, 2) : '',
      published: asClone ? false : Boolean(item.published),
      auto_refine_ai: item.auto_refine_ai ?? true,
    });
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setPreviewResult(null);
  };

  const parseSkeletonIfPresent = (): { ok: boolean; value?: unknown } => {
    const trimmed = form.skeletonJson.trim();
    if (!trimmed) return { ok: true, value: undefined };
    try {
      return { ok: true, value: JSON.parse(trimmed) };
    } catch {
      return { ok: false };
    }
  };

  const handlePreview = async () => {
    if (!form.title.trim() || !form.premise.trim()) {
      setFormError('Preencha título e premissa antes de gerar o Preview IA.');
      return;
    }
    setFormError(null);
    setIsPreviewing(true);
    const res = await onPreviewPremise({
      title: form.title.trim(),
      premise: form.premise,
      style: form.style,
      literary_style: form.style,
      auto_refine_ai: form.auto_refine_ai,
      dramatic_focus_slider: 10,
    });
    setIsPreviewing(false);
    if (res) {
      setPreviewResult(res);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.premise.trim()) {
      setFormError('Título e premissa são obrigatórios.');
      return;
    }
    const skel = parseSkeletonIfPresent();
    if (!skel.ok) {
      setFormError('JSON do Esqueleto (Skeleton) inválido. Corrija a sintaxe ou deixe vazio.');
      return;
    }

    setFormError(null);
    setIsSaving(true);
    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: Record<string, unknown> = {
      title: form.title.trim(),
      premise: form.premise,
      style: form.style,
      literary_style: form.style,
      locale: form.locale,
      published: form.published,
      auto_refine_ai: form.auto_refine_ai,
      cover_hint: form.cover_hint.trim(),
      tags,
    };
    if (form.id.trim()) {
      payload.id = form.id.trim();
    }
    if (skel.value !== undefined) {
      payload.skeleton = skel.value;
    }

    const ok = await onSavePremise(payload);
    setIsSaving(false);
    if (ok) {
      resetForm();
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const ok = await onDeletePremise(deleteTarget.id);
    setIsDeleting(false);
    if (ok) {
      if (form.id === deleteTarget.id) {
        resetForm();
      }
      setDeleteTarget(null);
    }
  };

  if (isLoading && premises.length === 0) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
        <p className="text-sm">Carregando catálogo de premissas e esqueletos...</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column: Catalog List */}
      <div className="xl:col-span-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              Premissas & Curadoria ({filtered.length})
            </h2>
            <p className="text-xs text-slate-400">
              Oficiais publicadas, rascunhos e premissas de campanhas dos usuários.
            </p>
          </div>
          <button
            type="button"
            onClick={resetForm}
            className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Premissa
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Buscar premissas"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar título, texto ou tag..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1 text-xs">
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'official', label: 'Oficiais' },
                { id: 'user', label: 'Usuários' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceFilter(opt.id)}
                className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                  sourceFilter === opt.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-sm">
            Nenhuma premissa encontrada.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const isOfficial = item.source === 'official';
              return (
                <article
                  key={`${item.source}-${item.id}`}
                  className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isOfficial
                              ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                              : 'bg-violet-500/15 text-violet-300 border border-violet-500/30'
                          }`}
                        >
                          {item.source === 'user_campaign'
                            ? 'Campanha Usuário'
                            : isOfficial
                              ? 'Oficial'
                              : 'Usuário'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-semibold uppercase">
                          {item.locale || 'pt'} · {item.style || item.literary_style || 'balanced'}
                        </span>
                        {isOfficial && (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              item.published
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                          >
                            {item.published ? 'Vitrine Pública' : 'Rascunho'}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isOfficial ? (
                        <>
                          <button
                            type="button"
                            onClick={() => loadIntoForm(item, false)}
                            title="Editar premissa"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onTogglePublish(item.id)}
                            title={item.published ? 'Mover para Rascunho' : 'Publicar na Vitrine'}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              item.published
                                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                            }`}
                          >
                            {item.published ? (
                              <Globe className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label={`Excluir premissa ${item.title}`}
                            onClick={() => setDeleteTarget(item)}
                            title="Excluir premissa oficial"
                            className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => loadIntoForm(item, false)}
                            title="Editar premissa"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => loadIntoForm(item, true)}
                            className="px-2.5 py-1.5 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-500/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Clonar / Melhorar
                          </button>
                          <button
                            type="button"
                            aria-label={`Excluir premissa ${item.title}`}
                            onClick={() => setDeleteTarget(item)}
                            title="Excluir premissa"
                            className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-slate-400 line-clamp-3 whitespace-pre-wrap">
                    {item.premise}
                  </p>

                  {item.tags && item.tags.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {item.tags.slice(0, 8).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-[10px] text-slate-400"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Column: Editor + Preview IA */}
      <div className="xl:col-span-6 p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">
              {form.id ? 'Editar Premissa Oficial' : 'Criar / Curar Premissa Oficial'}
            </h3>
            <p className="text-xs text-slate-400">
              {form.id ? `Editando ID: ${form.id}` : 'Salva diretamente no catálogo oficial (data/premises).'}
            </p>
          </div>
          {form.id && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Limpar
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="premise-title" className="block text-xs font-medium text-slate-300 mb-1">
                Título
              </label>
              <input
                id="premise-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Ex: A Cidadela Submersa de Vael"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label htmlFor="premise-id" className="block text-xs font-medium text-slate-300 mb-1">
                ID (opcional)
              </label>
              <input
                id="premise-id"
                type="text"
                pattern="[a-zA-Z0-9_-]+"
                title="Use apenas letras, números, hífen (-) ou underscore (_)"
                value={form.id}
                onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                placeholder="Gerado automaticamente se vazio"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="premise-style" className="block text-xs font-medium text-slate-300 mb-1">
                Estilo
              </label>
              <select
                id="premise-style"
                value={form.style}
                onChange={(e) => setForm((f) => ({ ...f, style: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                <option value="roleplay">roleplay</option>
                <option value="balanced">balanced</option>
                <option value="combat">combat</option>
                {form.style !== 'roleplay' &&
                  form.style !== 'balanced' &&
                  form.style !== 'combat' && (
                    <option value={form.style}>{form.style}</option>
                  )}
              </select>
            </div>

            <div>
              <label htmlFor="premise-locale" className="block text-xs font-medium text-slate-300 mb-1">
                Idioma
              </label>
              <select
                id="premise-locale"
                value={form.locale}
                onChange={(e) =>
                  setForm((f) => ({ ...f, locale: e.target.value as 'pt' | 'en' | 'es' }))
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                <option value="pt">pt (Português)</option>
                <option value="en">en (English)</option>
                <option value="es">es (Español)</option>
              </select>
            </div>

            <div>
              <label htmlFor="premise-cover" className="block text-xs font-medium text-slate-300 mb-1">
                Cover Hint
              </label>
              <input
                id="premise-cover"
                type="text"
                value={form.cover_hint}
                onChange={(e) => setForm((f) => ({ ...f, cover_hint: e.target.value }))}
                placeholder="ex: dark-castle"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="premise-text" className="block text-xs font-medium text-slate-300 mb-1">
              Premissa & Lore Inicial
            </label>
            <textarea
              id="premise-text"
              required
              rows={5}
              value={form.premise}
              onChange={(e) => setForm((f) => ({ ...f, premise: e.target.value }))}
              placeholder="Descreva o gancho narrativo, facções, conflito central e entidades homebrew..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label htmlFor="premise-skeleton" className="block text-xs font-medium text-slate-300 mb-1">
              Esqueleto Narrativo (JSON opcional)
            </label>
            <textarea
              id="premise-skeleton"
              rows={5}
              value={form.skeletonJson}
              onChange={(e) => setForm((f) => ({ ...f, skeletonJson: e.target.value }))}
              placeholder='{ "expected_acts": [ { "act_number": 1, "arc_name": "Prólogo", "title": "O Chamado" } ] }'
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-[11px] font-mono text-amber-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label htmlFor="premise-tags" className="block text-xs font-medium text-slate-300 mb-1">
              Tags (separadas por vírgula)
            </label>
            <input
              id="premise-tags"
              type="text"
              value={form.tagsText}
              onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
              placeholder="fantasia, investigacao, dungeon"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                className="rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-amber-500"
              />
              Publicar na Vitrine
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.auto_refine_ai}
                onChange={(e) => setForm((f) => ({ ...f, auto_refine_ai: e.target.checked }))}
                className="rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-amber-500"
              />
              Refinamento Editorial IA (Gemini + DeepSeek)
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={isPreviewing || isSaving}
              onClick={handlePreview}
              className="px-4 py-2 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 disabled:opacity-60 text-violet-200 border border-violet-500/40 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isPreviewing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Preview IA
            </button>

            <button
              type="submit"
              disabled={isSaving || isPreviewing}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Salvar Premissa
            </button>
          </div>
        </form>

        {/* Preview IA Result */}
        {previewResult && (
          <div className="p-4 rounded-xl bg-slate-950 border border-violet-500/40 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-violet-300 inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Prévia Editorial IA
              </span>
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    premise: previewResult.refined_premise || f.premise,
                  }))
                }
                className="px-2.5 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 text-violet-200 font-semibold cursor-pointer"
              >
                Aplicar Texto Refinado
              </button>
            </div>
            <p className="text-slate-200 whitespace-pre-wrap leading-relaxed">
              {previewResult.refined_premise}
            </p>
            <details className="text-slate-400">
              <summary className="cursor-pointer font-semibold text-slate-300">
                Ver Análise Estrutural (Tags, Monstros & Magias)
              </summary>
              <pre className="mt-2 text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap">
                {JSON.stringify(previewResult.analysis, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-premise-title"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6">
            <div className="flex items-center gap-2.5 text-rose-400 mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 id="delete-premise-title" className="text-base font-bold text-white">
                Excluir Premissa Oficial
              </h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Deseja excluir <strong className="text-white">{deleteTarget.title}</strong> do
              catálogo oficial?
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
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
