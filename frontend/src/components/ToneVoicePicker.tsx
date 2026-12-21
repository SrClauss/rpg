import React, { useEffect, useState } from 'react';
import { Dices, Globe2, Search, Sparkles, X } from 'lucide-react';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

export interface AuthorVoiceResult {
  id: string;
  name: string;
  tradition: string;
  country: string;
  tone_summary: string;
  prompt_directive: string;
  score?: number;
}

interface TraditionOption {
  tradition: string;
  count: number;
}

interface ToneVoicePickerProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (nextValue: string) => void;
  userId?: string | null;
}

const formatTraditionLabel = (raw: string): string =>
  raw
    .split('_')
    .map((word) => {
      if (word === 'eua') return 'EUA';
      if (word === 'do' || word === 'da' || word === 'de') return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');

export const ToneVoicePicker: React.FC<ToneVoicePickerProps> = ({
  id = 'wizard-literary-style',
  label = 'Voz & Tom Narrativo da Campanha',
  value,
  onChange,
  userId,
}) => {
  const [query, setQuery] = useState('');
  const [tradition, setTradition] = useState('');
  const [traditions, setTraditions] = useState<TraditionOption[]>([]);
  const [results, setResults] = useState<AuthorVoiceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<AuthorVoiceResult | null>(null);
  const [totalCatalog, setTotalCatalog] = useState<number>(0);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/tones/traditions`)
      .then((res) => (res.ok ? res.json() : []))
      .then((list: TraditionOption[]) => {
        if (!active || !Array.isArray(list)) return;
        setTraditions(list);
        setTotalCatalog(list.reduce((acc, item) => acc + (item.count || 0), 0));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 && !tradition) {
      setResults([]);
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (trimmed.length >= 2) params.set('q', trimmed);
        if (tradition) params.set('tradition', tradition);
        params.set('limit', tradition && trimmed.length < 2 ? '24' : '12');

        const res = await fetch(`${API_BASE}/api/tones/search?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setResults(Array.isArray(data.results) ? data.results : []);
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => window.clearTimeout(timer);
  }, [query, tradition]);

  const handleSelect = async (voice: AuthorVoiceResult) => {
    setSelectedVoice(voice);
    setResults([]);
    onChange(`${voice.name} — ${voice.tone_summary}`);

    try {
      await fetch(`${API_BASE}/api/tones/select`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_id: voice.id,
          user_id: userId || undefined,
        }),
      });
    } catch {
      // estatística é best-effort
    }
  };

  const handleRandom = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tradition) params.set('tradition', tradition);
      const res = await fetch(`${API_BASE}/api/tones/random?${params.toString()}`);
      if (res.ok) {
        const voice: AuthorVoiceResult = await res.json();
        await handleSelect(voice);
      }
    } catch {
      // ignora erro de rede
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-4 space-y-3.5">
      {/* Cabeçalho alinhado */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <label htmlFor={id} className="text-sm font-bold text-slate-100">
            {label}
          </label>
          {totalCatalog > 0 && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800/90 border border-slate-700 text-slate-300">
              {totalCatalog} autores · {traditions.length} tradições
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleRandom}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 transition cursor-pointer"
        >
          <Dices className="w-3.5 h-3.5" />
          {tradition ? 'Sortear nesta região' : 'Surpreenda-me'}
        </button>
      </div>

      {/* Campo de tom ativo (sempre editável) */}
      <input
        id={id}
        name="literaryStyle"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Fantasia Épica, Dark Fantasy, Mistério..."
        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
      />

      {/* Filtros simétricos: busca livre + região cultural */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar autor, país ou clima (ex.: noir, deserto, humor seco...)"
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
              aria-label="Limpar busca"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="relative">
          <Globe2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={tradition}
            onChange={(e) => setTradition(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-slate-100 focus:outline-none focus:border-sky-500 cursor-pointer"
            aria-label="Filtrar por região ou tradição cultural"
          >
            <option value="">Todas as regiões / tradições culturais</option>
            {traditions.map((t) => (
              <option key={t.tradition} value={t.tradition}>
                {formatTraditionLabel(t.tradition)} ({t.count})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Estado de carregamento / resultados */}
      {loading && (
        <div className="text-xs text-slate-400 px-1">Buscando vozes literárias...</div>
      )}

      {!loading && (query.trim().length >= 2 || tradition) && results.length === 0 && (
        <div className="text-xs text-slate-400 px-1">
          Nenhum autor encontrado para essa combinação.
        </div>
      )}

      {results.length > 0 && (
        <div className="max-h-72 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
          {results.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item)}
              className="text-left p-3 rounded-xl border border-slate-800 bg-slate-900/90 hover:bg-slate-800/80 hover:border-sky-500/50 transition cursor-pointer space-y-1"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold text-white leading-tight">{item.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                  {item.country}
                </span>
              </div>
              <div className="text-[10px] text-sky-400/90 font-medium">
                {formatTraditionLabel(item.tradition)}
              </div>
              <p className="text-[11px] text-slate-300 line-clamp-2 leading-snug">
                {item.tone_summary}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Cartão rico do autor selecionado */}
      {selectedVoice && (
        <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                <Sparkles className="w-3.5 h-3.5" />
                Estilo inspirado em {selectedVoice.name}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 text-slate-300">
                {selectedVoice.country}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-200">
                {formatTraditionLabel(selectedVoice.tradition)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedVoice(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Fechar detalhes do estilo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs font-medium text-slate-100">{selectedVoice.tone_summary}</p>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            {selectedVoice.prompt_directive}
          </p>
        </div>
      )}
    </div>
  );
};
