import React, { useMemo, useState } from 'react';

interface SandboxParticipant {
  id: string;
  name: string;
  is_player: boolean;
  is_hostile: boolean;
  hp: number;
  max_hp: number;
  ac: number;
  role: string;
  x: number;
  y: number;
}

interface SandboxObstacle {
  id: string;
  name: string;
  type: 'cover' | 'hazard' | 'difficult';
  label?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
}

interface SandboxScene {
  title: string;
  cols: number;
  rows: number;
  participants: SandboxParticipant[];
  obstacles: SandboxObstacle[];
}

const DEFAULT_SCENE: SandboxScene = {
  title: 'Sandbox Tático Isolado — Grupo 4 Heróis (Nível 1)',
  cols: 20,
  rows: 12,
  participants: [
    { id: 'h_barb', name: 'Korg', is_player: true, is_hostile: false, hp: 14, max_hp: 14, ac: 14, role: 'Barbarian', x: 15, y: 15 },
    { id: 'h_fight', name: 'Theron', is_player: true, is_hostile: false, hp: 12, max_hp: 12, ac: 17, role: 'Fighter', x: 20, y: 20 },
    { id: 'h_bard', name: 'Lyra', is_player: true, is_hostile: false, hp: 10, max_hp: 10, ac: 13, role: 'Bard', x: 10, y: 25 },
    { id: 'h_rogue', name: 'Sombra', is_player: true, is_hostile: false, hp: 10, max_hp: 10, ac: 14, role: 'Rogue', x: 15, y: 30 },
    { id: 'e_1', name: 'Vanguarda', is_player: false, is_hostile: true, hp: 14, max_hp: 14, ac: 12, role: 'Inimigo', x: 55, y: 15 },
    { id: 'e_2', name: 'Atirador', is_player: false, is_hostile: true, hp: 11, max_hp: 11, ac: 13, role: 'Inimigo', x: 65, y: 25 },
  ],
  obstacles: [
    { id: 'obs_1', name: 'Barricada', type: 'cover', label: '+2 CA', x: 35, y: 15, w: 1, h: 2 },
    { id: 'obs_2', name: 'Pilar de Pedra', type: 'cover', label: '+5 CA', x: 45, y: 30, w: 1, h: 1 },
    { id: 'obs_3', name: 'Lamaçal', type: 'difficult', label: '2x mov', x: 30, y: 35, w: 2, h: 2 },
    { id: 'obs_4', name: 'Armadilha Oculta', type: 'hazard', label: 'OCULTA', x: 40, y: 20, w: 1, h: 1 },
  ],
};

export const FieldSandboxPage: React.FC = () => {
  const [rawJson, setRawJson] = useState<string>(() => JSON.stringify(DEFAULT_SCENE, null, 2));
  const [showHiddenHazards, setShowHiddenHazards] = useState(false);

  const { scene, error } = useMemo(() => {
    try {
      const parsed = JSON.parse(rawJson) as SandboxScene;
      return { scene: parsed, error: null };
    } catch (e) {
      return { scene: DEFAULT_SCENE, error: e instanceof Error ? e.message : 'JSON inválido' };
    }
  }, [rawJson]);

  const cellPx = 42;
  const widthPx = scene.cols * cellPx;
  const heightPx = scene.rows * cellPx;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-400">Ambiente Isolado · Sem Login</p>
            <h1 className="text-xl font-bold">{scene.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <label
              htmlFor="sandbox-show-hidden-hazards"
              className="flex items-center gap-2 text-xs text-slate-300 bg-slate-900 px-3 py-2 rounded border border-slate-700 cursor-pointer"
            >
              <input
                id="sandbox-show-hidden-hazards"
                name="showHiddenHazards"
                type="checkbox"
                checked={showHiddenHazards}
                onChange={(e) => setShowHiddenHazards(e.target.checked)}
              />
              Modo Mestre (revelar armadilhas)
            </label>
            <button
              onClick={() => setRawJson(JSON.stringify(DEFAULT_SCENE, null, 2))}
              className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded border border-slate-600"
            >
              Resetar Cena
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 overflow-auto bg-slate-900 border border-slate-800 rounded-lg p-4">
            <div
              className="relative bg-slate-950 border border-slate-700"
              style={{ width: widthPx, height: heightPx }}
            >
              {/* Grid lines */}
              <svg
                width={widthPx}
                height={heightPx}
                className="absolute inset-0 pointer-events-none"
              >
                {Array.from({ length: scene.cols + 1 }).map((_, c) => (
                  <line
                    key={`c-${c}`}
                    x1={c * cellPx}
                    y1={0}
                    x2={c * cellPx}
                    y2={heightPx}
                    stroke="#1e293b"
                    strokeWidth={1}
                  />
                ))}
                {Array.from({ length: scene.rows + 1 }).map((_, r) => (
                  <line
                    key={`r-${r}`}
                    x1={0}
                    y1={r * cellPx}
                    x2={widthPx}
                    y2={r * cellPx}
                    stroke="#1e293b"
                    strokeWidth={1}
                  />
                ))}
              </svg>

              {/* Obstacles */}
              {scene.obstacles.map((obs) => {
                if (obs.type === 'hazard' && !showHiddenHazards) return null;
                const col = Math.floor(obs.x / 5);
                const row = Math.floor(obs.y / 5);
                const w = (obs.w || 1) * cellPx;
                const h = (obs.h || 1) * cellPx;
                const colorClass =
                  obs.type === 'hazard'
                    ? 'bg-red-900/50 border-red-500 text-red-200'
                    : obs.type === 'difficult'
                    ? 'bg-amber-900/40 border-amber-500 text-amber-200'
                    : 'bg-slate-700/70 border-sky-400 text-sky-200';
                return (
                  <div
                    key={obs.id}
                    title={`${obs.name} (${obs.x}, ${obs.y})`}
                    className={`absolute border flex items-center justify-center text-[10px] font-mono font-bold rounded ${colorClass}`}
                    style={{ left: col * cellPx, top: row * cellPx, width: w, height: h }}
                  >
                    {obs.label || obs.name}
                  </div>
                );
              })}

              {/* Participants */}
              {scene.participants.map((p) => {
                const col = Math.floor(p.x / 5);
                const row = Math.floor(p.y / 5);
                const bg = p.is_player
                  ? 'bg-emerald-600 border-emerald-300'
                  : 'bg-rose-600 border-rose-300';
                return (
                  <div
                    key={p.id}
                    title={`${p.name} (${p.role}) HP ${p.hp}/${p.max_hp} CA ${p.ac}`}
                    className={`absolute rounded-full border-2 flex flex-col items-center justify-center text-[9px] font-bold shadow-lg ${bg}`}
                    style={{
                      left: col * cellPx + 2,
                      top: row * cellPx + 2,
                      width: cellPx - 4,
                      height: cellPx - 4,
                    }}
                  >
                    <span className="leading-none truncate max-w-[34px]">{p.name}</span>
                    <span className="text-[8px] font-mono opacity-90 leading-none">{p.hp}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <aside className="bg-slate-900 border border-slate-800 rounded-lg p-3 flex flex-col gap-2">
            <label htmlFor="sandbox-scene-json" className="text-xs uppercase tracking-wider text-slate-400">
              Scene JSON (ao vivo)
            </label>
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <textarea
              id="sandbox-scene-json"
              name="sceneJson"
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
              className="flex-1 min-h-[380px] bg-slate-950 border border-slate-700 rounded p-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </aside>
        </div>
      </div>
    </div>
  );
};

export default FieldSandboxPage;
