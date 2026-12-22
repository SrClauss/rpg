import React, { useEffect, useState } from 'react';
import { onValue, ref } from 'firebase/database';
import { Sparkles } from 'lucide-react';
import { firebaseRtdb } from '../lib/firebase';

export interface LiveProgressBarProps {
  jobId: string | null;
  active: boolean;
  defaultStages: Array<{ pct: number; label: string }>;
}

/**
 * Barra de status em tempo real que assina `campaign_jobs/{jobId}` no Firebase RTDB
 * (com fallback progressivo suave caso o RTDB ainda não tenha emitido o primeiro marco).
 */
export const LiveProgressBar: React.FC<LiveProgressBarProps> = ({
  jobId,
  active,
  defaultStages,
}) => {
  const [pct, setPct] = useState(8);
  const [stage, setStage] = useState(defaultStages[0]?.label || 'Preparando...');

  useEffect(() => {
    if (!active) {
      setPct(8);
      setStage(defaultStages[0]?.label || 'Preparando...');
      return;
    }

    setPct(defaultStages[0]?.pct ?? 10);
    setStage(defaultStages[0]?.label || 'Preparando...');

    let receivedRtdb = false;
    let unsub: (() => void) | null = null;

    if (jobId) {
      try {
        const jobRef = ref(firebaseRtdb, `campaign_jobs/${encodeURIComponent(jobId)}`);
        unsub = onValue(
          jobRef,
          (snap) => {
            const val = snap.val() as { pct?: number; stage?: string } | null;
            if (val && typeof val.pct === 'number' && typeof val.stage === 'string') {
              receivedRtdb = true;
              setPct((prev) => Math.max(prev, Math.min(100, val.pct!)));
              setStage(val.stage);
            }
          },
          () => {
            // Silencioso: fallback temporizado continua funcionando
          },
        );
      } catch {
        // Fallback temporizado
      }
    }

    let stepIdx = 0;
    const timer = window.setInterval(() => {
      if (receivedRtdb) {
        // Avanço suave até 95% enquanto aguarda próximo marco real do RTDB
        setPct((prev) => (prev < 94 ? Math.min(94, prev + 2) : prev));
        return;
      }
      stepIdx = Math.min(defaultStages.length - 1, stepIdx + 1);
      const next = defaultStages[stepIdx];
      if (next) {
        setPct((prev) => Math.max(prev, next.pct));
        setStage(next.label);
      }
    }, 4500);

    return () => {
      window.clearInterval(timer);
      if (unsub) unsub();
    };
  }, [active, jobId, defaultStages]);

  if (!active) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full p-3.5 rounded-xl bg-slate-900/95 border border-sky-700/50 shadow-lg space-y-2"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-2 text-sky-200 font-medium">
          <Sparkles className="w-4 h-4 text-sky-400 animate-pulse shrink-0" />
          <span>{stage}</span>
        </span>
        <span className="font-mono font-bold text-sky-400 shrink-0">{pct}%</span>
      </div>
      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-400 to-emerald-400 transition-all duration-700 ease-out"
          style={{ width: `${Math.max(5, Math.min(100, pct))}%` }}
        />
      </div>
    </div>
  );
};
