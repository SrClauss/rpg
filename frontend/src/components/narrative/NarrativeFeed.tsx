import React from 'react';
import { BookOpen } from 'lucide-react';
import { useI18nStore } from '../../stores/useI18nStore';
import { SimpleMarkdown } from '../SimpleMarkdown';

export interface NarrativeEntry {
  id: string;
  via: string;
  actor: string;
  text: string;
  timestamp: string;
}

export interface NarrativeFeedProps {
  entries: NarrativeEntry[];
  fullHeight?: boolean;
}

export const NarrativeFeed: React.FC<NarrativeFeedProps> = ({ entries, fullHeight = false }) => {
  const { t } = useI18nStore();

  return (
    <div className={`flex flex-col gap-2 ${fullHeight ? '' : 'max-h-44 overflow-y-auto pr-1'}`}>
      <h3 className="text-[11px] font-semibold uppercase text-slate-400 flex items-center gap-1">
        <BookOpen className="w-3 h-3 text-sky-400" />
        {t('sceneChronicle')} ({entries.length})
      </h3>
      {entries.length === 0 ? (
        <p className="text-[11px] text-slate-500 italic">
          {t('noNarrativeEntries')}
        </p>
      ) : (
        entries.map((entry) => (
          <div
            key={entry.id}
            className="rounded border border-slate-800 bg-slate-950/70 px-2.5 py-2 text-[11px] select-text"
          >
            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
              <span className="font-semibold text-sky-300">{entry.actor}</span>
              <span className="font-mono uppercase text-slate-500">{entry.via}</span>
            </div>
            <SimpleMarkdown content={entry.text} className="text-slate-200 leading-snug" />
          </div>
        ))
      )}
    </div>
  );
};
