import React, { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { useI18nStore } from '../../stores/useI18nStore';

export interface TresViasComposerProps {
  onSubmitAction?: (via: 'via1' | 'via2' | 'via3', payload: string) => void;
  disabled?: boolean;
}

const VIA_HINTS: Record<'via1' | 'via2' | 'via3', { short: string; title: string }> = {
  via1: { short: 'Tática', title: 'Via 1: Ação tática / combate' },
  via2: { short: 'Perícia', title: 'Via 2: Teste de perícia / diálogo' },
  via3: { short: 'Livre', title: 'Via 3: Interpretação & ação livre' },
};

export const TresViasComposer: React.FC<TresViasComposerProps> = ({
  onSubmitAction,
  disabled = false,
}) => {
  const { t } = useI18nStore();
  const [via, setVia] = useState<'via1' | 'via2' | 'via3'>('via3');
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || disabled) return;
    onSubmitAction?.(via, text.trim());
    setText('');
  };

  return (
    <div className="border-t border-slate-800 pt-2.5 mt-auto">
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span className="text-[11px] font-semibold uppercase text-slate-400 flex items-center gap-1 truncate">
          <Sparkles className="w-3 h-3 text-sky-400 shrink-0" />
          <span className="truncate">{t('narrativeActionTitle')}</span>
        </span>
        <div className="flex gap-1 shrink-0">
          {(['via1', 'via2', 'via3'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVia(v)}
              title={VIA_HINTS[v].title}
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                via === v
                  ? 'bg-sky-900/70 text-sky-200 border-sky-600'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
              }`}
            >
              {VIA_HINTS[v].short}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-1.5">
        <input
          id="narrative-action-input"
          name="narrativeAction"
          type="text"
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('narrativePlaceholder')}
          aria-label={t('narrativePlaceholder')}
          className="flex-1 min-w-0 px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          className="px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
          title={t('sendActionTitle')}
          aria-label={t('sendActionTitle')}
        >
          <Send className="w-3 h-3" />
        </button>
      </form>
    </div>
  );
};
