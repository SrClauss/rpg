/**
 * ViewportControls.tsx
 * Floating HUD Navigation & Zoom Overlay for Tactical Canvas.
 * Location: src/canvas/controls/ViewportControls.tsx
 */

import React, { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Crosshair, HelpCircle } from 'lucide-react';

export interface ViewportControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onCenterOnActiveToken: () => void;
  className?: string;
}

export const ViewportControls: React.FC<ViewportControlsProps> = ({
  zoom,
  onZoomIn,
  onZoomOut,
  onResetView,
  onCenterOnActiveToken,
  className = '',
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const zoomPct = Math.round(zoom * 100);

  return (
    <div
      className={`absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md px-2 py-1.5 rounded-lg border border-slate-700/80 shadow-2xl select-none text-slate-200 ${className}`}
    >
      {/* Zoom In */}
      <button
        type="button"
        onClick={onZoomIn}
        title="Aproximar Zoom (Scroll Up)"
        aria-label="Aproximar Zoom"
        className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-sky-400 transition-colors"
      >
        <ZoomIn className="w-4 h-4" />
      </button>

      {/* Zoom % Indicator */}
      <span
        title="Nível de Zoom"
        className="px-1.5 py-0.5 text-xs font-mono font-bold text-sky-400 min-w-[42px] text-center"
      >
        {zoomPct}%
      </span>

      {/* Zoom Out */}
      <button
        type="button"
        onClick={onZoomOut}
        title="Afastar Zoom (Scroll Down)"
        aria-label="Afastar Zoom"
        className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-sky-400 transition-colors"
      >
        <ZoomOut className="w-4 h-4" />
      </button>

      {/* Divider */}
      <div className="w-[1px] h-4 bg-slate-700 mx-0.5" />

      {/* Reset View */}
      <button
        type="button"
        onClick={onResetView}
        title="Centralizar e Redefinir Vista (100%)"
        aria-label="Redefinir Vista"
        className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
      >
        <RotateCcw className="w-4 h-4" />
      </button>

      {/* Center on Active Token */}
      <button
        type="button"
        onClick={onCenterOnActiveToken}
        title="Centralizar no Personagem do Turno"
        aria-label="Centralizar no Personagem do Turno"
        className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-emerald-400 transition-colors"
      >
        <Crosshair className="w-4 h-4" />
      </button>

      {/* Help / Tooltip Toggle */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowTooltip((prev) => !prev)}
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
          title="Atalhos e Dicas de Navegação"
          aria-label="Dicas de Navegação"
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>

        {showTooltip && (
          <div className="absolute top-8 right-0 w-52 p-2 bg-slate-950/95 backdrop-blur-md rounded-md border border-slate-700 shadow-xl text-[11px] text-slate-300 space-y-1">
            <p className="font-semibold text-sky-400 border-b border-slate-800 pb-1">Navegação do Mapa</p>
            <p><strong className="text-slate-100">Botão do Meio:</strong> Arrastar tela</p>
            <p><strong className="text-slate-100">Espaço + Clique:</strong> Arrastar tela</p>
            <p><strong className="text-slate-100">Fundo vazio:</strong> Clique e arraste</p>
            <p><strong className="text-slate-100">Scroll:</strong> Zoom centralizado (0.5x - 2.5x)</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ViewportControls;
