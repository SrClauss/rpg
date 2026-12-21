import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Languages, Sparkles, X, Coins, CheckCircle2, AlertCircle, Send } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useBillingStore } from '../../stores/useBillingStore';
import { useJourneyI18n } from '../../i18n/journeyTranslations';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

export interface BabelLanguageOption {
  code: string;
  name: string;
  native_name: string;
}

const DEFAULT_LANGUAGES: BabelLanguageOption[] = [
  { code: 'pt', name: 'Portuguese', native_name: 'Português' },
  { code: 'en', name: 'English', native_name: 'English' },
  { code: 'es', name: 'Spanish', native_name: 'Español' },
  { code: 'fr', name: 'French', native_name: 'Français' },
  { code: 'de', name: 'German', native_name: 'Deutsch' },
  { code: 'it', name: 'Italian', native_name: 'Italiano' },
  { code: 'ja', name: 'Japanese', native_name: '日本語' },
  { code: 'ko', name: 'Korean', native_name: '한국어' },
];

interface BabelTranslateResult {
  original_text: string;
  translated_text: string;
  source_locale: string;
  target_locale: string;
  cached: boolean;
  tokens_charged: number;
  provider: string;
  balance_remaining?: number | null;
}

export interface BabelTranslatorWidgetProps {
  roomId?: string;
  compact?: boolean;
  onModeChange?: (enabled: boolean, targetLocale: string) => void;
}

export const BabelTranslatorWidget: React.FC<BabelTranslatorWidgetProps> = ({
  roomId,
  compact = false,
  onModeChange,
}) => {
  const { user, token } = useAuthStore();
  const { fetchBalance } = useBillingStore();
  const { locale, jt } = useJourneyI18n();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [babelEnabled, setBabelEnabled] = useState(false);
  const [languages, setLanguages] = useState<BabelLanguageOption[]>(DEFAULT_LANGUAGES);
  const [sourceLocale, setSourceLocale] = useState<string>(locale || 'pt');
  const [targetLocale, setTargetLocale] = useState<string>(locale === 'en' ? 'pt' : 'en');
  const [tokenCost, setTokenCost] = useState<number>(1);

  const [sampleText, setSampleText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BabelTranslateResult | null>(null);

  useEffect(() => {
    let active = true;
    const loadMeta = async () => {
      try {
        const [langRes, priceRes] = await Promise.all([
          fetch(`${API_BASE}/api/babel/languages`),
          fetch(`${API_BASE}/api/babel/pricing`),
        ]);
        if (!active) return;
        if (langRes.ok) {
          const data = await langRes.json();
          if (Array.isArray(data.languages) && data.languages.length > 0) {
            setLanguages(data.languages);
          }
        }
        if (priceRes.ok) {
          const data = await priceRes.json();
          if (typeof data.token_cost_per_message === 'number') {
            setTokenCost(data.token_cost_per_message);
          }
        }
      } catch {
        // Keep built-in defaults when offline
      }
    };
    void loadMeta();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      const target = ev.target as Node;
      const inTrigger = containerRef.current?.contains(target);
      const inDialog = dialogRef.current?.contains(target);
      if (!inTrigger && !inDialog) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggleBabel = () => {
    const next = !babelEnabled;
    setBabelEnabled(next);
    onModeChange?.(next, targetLocale);
  };

  const handleTargetChange = (nextTarget: string) => {
    setTargetLocale(nextTarget);
    onModeChange?.(babelEnabled, nextTarget);
  };

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = sampleText.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${API_BASE}/api/babel/translate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: trimmed,
          source_locale: sourceLocale,
          target_locale: targetLocale,
          room_id: roomId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        return;
      }
      setResult(data as BabelTranslateResult);
      if (user?.id) {
        void fetchBalance(user.id);
      }
    } catch {
      setError('Connection error while contacting Babel translator.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-1.5 rounded-lg border font-semibold cursor-pointer transition-colors ${
          compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs'
        } ${
          babelEnabled
            ? 'bg-indigo-600/25 border-indigo-400/70 text-indigo-200 hover:bg-indigo-600/35'
            : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
        }`}
        title={jt('babelWidgetTitle')}
      >
        <Languages className="w-3.5 h-3.5 text-indigo-400" />
        <span>{jt('babelWidgetToggleBtn')}</span>
        <span
          className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold uppercase ${
            babelEnabled
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-slate-700 text-slate-400'
          }`}
        >
          {babelEnabled ? targetLocale.toUpperCase() : jt('babelStatusInactive')}
        </span>
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-label={jt('babelWidgetTitle')}
            className="fixed right-3 sm:right-4 top-14 z-[80] w-[min(92vw,360px)] max-h-[calc(100dvh-4.5rem)] overflow-y-auto rounded-2xl bg-slate-900 border border-indigo-500/40 shadow-2xl shadow-black/70 p-4 space-y-3 text-left select-text"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-300">
                  <Languages className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">
                    {jt('babelWidgetTitle')}
                  </h3>
                  <p className="text-[10px] text-amber-300/90 flex items-center gap-1">
                    <Coins className="w-3 h-3 text-amber-400" />
                    <span>{jt('babelPricingNotice')}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label={jt('babelCloseDrawerLabel')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Real-time mode toggle */}
            <label className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 cursor-pointer">
              <span className="text-xs text-slate-200 font-medium">{jt('babelEnableLabel')}</span>
              <input
                type="checkbox"
                checked={babelEnabled}
                onChange={handleToggleBabel}
                className="w-4 h-4 accent-indigo-500 cursor-pointer"
              />
            </label>

            {/* Language selectors */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                  {jt('babelSourceLang')}
                </label>
                <select
                  value={sourceLocale}
                  onChange={(e) => setSourceLocale(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.native_name} ({lang.code.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                  {jt('babelTargetLang')}
                </label>
                <select
                  value={targetLocale}
                  onChange={(e) => handleTargetChange(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.native_name} ({lang.code.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live test translation form */}
            <form onSubmit={handleTranslate} className="space-y-2">
              <textarea
                rows={2}
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                placeholder={jt('babelTestPlaceholder')}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none"
              />
              <button
                type="submit"
                disabled={loading || !sampleText.trim()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {loading
                    ? jt('babelTranslating')
                    : jt('babelTranslateBtn').replace(/\b1\b/, String(tokenCost))}
                </span>
              </button>
            </form>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-700/60 text-rose-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {result && (
              <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-700/50 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    {jt('babelResultLabel')}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                      result.cached
                        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/60'
                        : 'bg-amber-950/80 text-amber-300 border border-amber-700/60'
                    }`}
                  >
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    {result.cached ? jt('babelCachedBadge') : jt('babelChargedBadge')}
                  </span>
                </div>
                <p className="text-xs text-slate-100 leading-relaxed whitespace-pre-wrap">
                  {result.translated_text}
                </p>
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
