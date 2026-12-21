import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Swords,
  Radio,
  Play,
  Terminal,
  Eye,
  Trees,
  Home,
  Skull,
  Sun,
  PanelRightClose,
  PanelRightOpen,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { useTacticalStore } from '../store/useTacticalStore';
import { preloadSpritesheet } from '../canvas/utils/spritesheet';
import { wsService } from '../api/websocket';
import { TacticalScene } from '../canvas/TacticalScene';
import { TokenHoverCard } from '../canvas/tokens/TokenHoverCard';
import { ObstacleHoverCard } from '../canvas/tokens/ObstacleHoverCard';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { DevDrawer } from '../components/DevDrawer';
import { NarrativeFeed, type NarrativeEntry } from '../components/narrative/NarrativeFeed';
import { TresViasComposer } from '../components/narrative/TresViasComposer';
import { useI18nStore } from '../stores/useI18nStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';
import type { Locale } from '../i18n/translations';
import type { TurnParticipant } from '../types';

export const DemoPage: React.FC = () => {
  const { locale, setLocale, t } = useI18nStore();
  const { jt } = useJourneyI18n();
  const {
    scene,
    sceneMode,
    activeTurnTokenId,
    connectionStatus,
    roomCode,
    isDevDrawerOpen,
    toggleSceneMode,
    loadDemoScenario,
    endTurn,
    toggleDevDrawer,
  } = useTacticalStore();

  const [fogEnabled, setFogEnabled] = useState(false);
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(true);
  const [narrativeEntries, setNarrativeEntries] = useState<NarrativeEntry[]>([]);

  useEffect(() => {
    preloadSpritesheet();
    loadDemoScenario('village');
    wsService.connect(roomCode);
    return () => {
      wsService.disconnect();
    };
  }, [loadDemoScenario, roomCode]);

  const activeParticipant: TurnParticipant | undefined = scene?.participants.find(
    (p) => p.id === activeTurnTokenId
  );

  const handleNarrativeSubmit = async (via: 'via1' | 'via2' | 'via3', payload: string) => {
    const actor = activeParticipant?.name ?? t('defaultActor');
    setNarrativeEntries((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        via,
        actor,
        text: payload,
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
  };

  return (
    <div className="flex flex-col w-screen h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
      {/* Conversion Banner */}
      <div className="bg-sky-950/90 border-b border-sky-700/60 px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs z-30">
        <div className="flex items-center gap-2 text-sky-200">
          <Link to="/" className="text-sky-400 hover:text-sky-300 flex items-center gap-1 font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" />
            {jt('backToHome')}
          </Link>
          <span className="text-slate-600">|</span>
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{jt('demoBannerText')}</span>
        </div>
        <Link
          to="/register"
          className="px-3 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-bold transition-colors"
        >
          {jt('demoBannerCta')}
        </Link>
      </div>

      {/* Tactical Demo HUD */}
      <header className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-slate-800 shadow-md shrink-0 z-20 gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-sky-400 font-bold text-sm tracking-wider">
            <Swords className="w-4 h-4 text-sky-400" />
            <span>{jt('brandName')} DEMO</span>
          </div>

          <button
            type="button"
            onClick={toggleSceneMode}
            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer border ${
              sceneMode === 'combat'
                ? 'bg-rose-950/80 text-rose-300 border-rose-700/60'
                : 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
            }`}
          >
            {t('modePrefix')}
            {sceneMode === 'combat' ? t('modeCombat') : t('modeDescriptive')}
          </button>

          <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded border border-slate-700">
            <button
              type="button"
              onClick={() => loadDemoScenario('village')}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] hover:bg-slate-700 cursor-pointer"
            >
              <Home className="w-3 h-3 text-emerald-400" />
              {t('scenarioVillage')}
            </button>
            <button
              type="button"
              onClick={() => loadDemoScenario('ambush')}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] hover:bg-slate-700 cursor-pointer"
            >
              <Trees className="w-3 h-3 text-amber-400" />
              {t('scenarioAmbush')}
            </button>
            <button
              type="button"
              onClick={() => loadDemoScenario('bossLair')}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] hover:bg-slate-700 cursor-pointer"
            >
              <Skull className="w-3 h-3 text-rose-400" />
              {t('scenarioBoss')}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:flex items-center gap-1 text-[11px] text-slate-400">
            <Radio className="w-3 h-3 text-emerald-400" />
            {connectionStatus}
          </span>

          <button
            type="button"
            onClick={() => setFogEnabled((v) => !v)}
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] border border-slate-700 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-indigo-400" />
            {fogEnabled ? t('fogOn') : t('fogOff')}
          </button>

          <button
            type="button"
            onClick={() => void endTurn()}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            <Play className="w-3 h-3" />
            {t('passTurn')}
          </button>

          <div className="flex items-center bg-slate-800 rounded p-0.5 border border-slate-700">
            {(['pt', 'en', 'es'] as Locale[]).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocale(loc)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                  locale === loc ? 'bg-sky-600 text-white' : 'text-slate-400'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          {import.meta.env.DEV && (
            <button
              type="button"
              onClick={toggleDevDrawer}
              className={`p-1.5 rounded border cursor-pointer ${
                isDevDrawerOpen
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
              title={t('devSimulator')}
            >
              <Terminal className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsSidePanelOpen((v) => !v)}
            className="p-1.5 rounded bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
          >
            {isSidePanelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Tactical Stage + Side Panel */}
      <div className="flex-1 flex min-h-0 relative">
        <div className="flex-1 relative min-w-0 bg-slate-950">
          <ErrorBoundary>
            <TacticalScene fogEnabled={fogEnabled} />
          </ErrorBoundary>
          <TokenHoverCard />
          <ObstacleHoverCard />
        </div>

        {isSidePanelOpen && (
          <aside className="w-80 lg:w-96 bg-slate-900 border-l border-slate-800 flex flex-col min-h-0 shrink-0">
            <div className="p-3 border-b border-slate-800 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200">{t('scenePanel')}</span>
              <span className="text-slate-400 flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                {activeParticipant?.name ?? t('defaultActor')}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <NarrativeFeed entries={narrativeEntries} />
            </div>
            <div className="p-3 border-t border-slate-800">
              <TresViasComposer onSubmitAction={handleNarrativeSubmit} />
            </div>
          </aside>
        )}

        {import.meta.env.DEV && isDevDrawerOpen && <DevDrawer />}
      </div>
    </div>
  );
};
