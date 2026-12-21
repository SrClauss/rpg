import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Wand2, Lock, Clock, Info } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';

const CATEGORIES = [
  { id: 'Spell', pt: 'Magia', en: 'Spell', es: 'Conjuro' },
  { id: 'Monster', pt: 'Monstro', en: 'Monster', es: 'Monstruo' },
  { id: 'Item', pt: 'Item', en: 'Item', es: 'Objeto' },
  { id: 'Feature', pt: 'Talento', en: 'Feature', es: 'Rasgo' },
  { id: 'Trap', pt: 'Armadilha', en: 'Trap', es: 'Trampa' },
  { id: 'Condition', pt: 'Condição', en: 'Condition', es: 'Condición' },
] as const;

type CategoryId = (typeof CATEGORIES)[number]['id'];

export const HomebrewStudioPage: React.FC = () => {
  const { user } = useAuthStore();
  const { locale, jt } = useJourneyI18n();
  const isPro = user?.plan === 'host_pro';

  const L = (pt: string, en: string, es: string) =>
    locale === 'en' ? en : locale === 'es' ? es : pt;

  const [category, setCategory] = useState<CategoryId>('Spell');
  const [prompt, setPrompt] = useState('');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2">
            <Wand2 className="w-6 h-6 text-purple-400" />
            {jt('homebrewTitle')}
          </h1>
          <p className="text-sm text-slate-400 mt-1">{jt('homebrewSubtitle')}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/70 border border-amber-600/60 text-amber-300 text-xs font-bold">
          <Clock className="w-3.5 h-3.5" />
          {L('Preview · Em breve', 'Preview · Coming Soon', 'Vista previa · Próximamente')}
        </span>
      </div>

      {/* Honest preview notice (no backend REST endpoint exposed yet) */}
      <div className="p-4 rounded-2xl bg-sky-950/40 border border-sky-700/50 flex items-start gap-3 text-xs text-sky-200 leading-relaxed">
        <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-sky-100">
            {L(
              'Compilação Rhai/TDD em integração com a API',
              'Rhai/TDD compilation API integration in progress',
              'Integración de compilación Rhai/TDD con la API en curso'
            )}
          </div>
          <p className="text-sky-200/80">
            {L(
              'O Estúdio Homebrew está em modo de prévia. Nenhum token será cobrado neste ambiente até a liberação do compilador determinístico na API pública.',
              'Homebrew Studio is currently in preview mode. No tokens are charged here until the deterministic compiler REST endpoint is enabled.',
              'El Estudio Homebrew está en modo de vista previa. No se cobrará ningún token hasta que se habilite el compilador determinístico en la API.'
            )}
          </p>
        </div>
      </div>

      {!isPro && (
        <div className="p-5 rounded-2xl bg-purple-950/50 border border-purple-600/50 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-purple-200">
            <Lock className="w-5 h-5 text-purple-400 shrink-0" />
            <span>{jt('homebrewProGate')}</span>
          </div>
          <Link
            to="/app/billing"
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold"
          >
            {jt('billingSubscribePro')}
          </Link>
        </div>
      )}

      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div>
          <span className="block text-xs text-slate-300 mb-2">{jt('homebrewCategoryLabel')}</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label={jt('homebrewCategoryLabel')}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border transition-colors ${
                  category === cat.id
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {L(cat.pt, cat.en, cat.es)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="homebrew-prompt" className="block text-xs text-slate-300 mb-1">
            {jt('homebrewPromptLabel')}
          </label>
          <textarea
            id="homebrew-prompt"
            name="homebrewPrompt"
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={jt('homebrewPromptPlaceholder')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 font-semibold text-xs">
            <Clock className="w-4 h-4 text-amber-400" />
            {L(
              'Em breve — Compilação determinística Rhai/TDD',
              'Coming Soon — Deterministic Rhai/TDD Compilation',
              'Próximamente — Compilación determinística Rhai/TDD'
            )}
          </span>
          <span className="text-[11px] text-slate-500">
            {L('0 tokens cobrados no preview', '0 tokens charged in preview', '0 tokens cobrados en vista previa')}
          </span>
        </div>
      </div>
    </div>
  );
};
