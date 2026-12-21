/**
 * TokensLayer.tsx
 * React-Konva Tokens Layer managing tactical tokens, badges, selection, and drag interaction.
 * Location: src/canvas/layers/TokensLayer.tsx
 */

import React, { useMemo } from 'react';
import { Layer } from 'react-konva';
import { useTacticalStore } from '../../store/useTacticalStore';
import { TacticalToken } from '../tokens/TacticalToken';
import { TILE_SIZE_PX } from '../utils/coordinates';
import { GRID_COLS, GRID_ROWS, type LivingScene, type SceneMode, type TurnParticipant } from '../../types';

export interface TokensLayerProps {
  cellSize?: number;
  gridCols?: number;
  gridRows?: number;
  scene?: LivingScene | null;
  activeTurnTokenId?: string | null;
  selectedTokenId?: string | null;
  sceneMode?: SceneMode;
  fogEnabled?: boolean;
  getTokenCanvas?: (row: number, col: number) => HTMLCanvasElement | null;
  onSelectToken?: (tokenId: string) => void;
}

function isTokenVisibleUnderFog(
  participant: TurnParticipant,
  scene: LivingScene | null | undefined,
  fogEnabled: boolean
): boolean {
  if (!fogEnabled || !participant.is_hostile || participant.is_player || !participant.position || !scene) {
    return true;
  }
  const [tx, ty] = participant.position;
  for (const ally of scene.participants) {
    if (ally.is_player && !ally.is_dead && ally.position) {
      const dist = Math.hypot(tx - ally.position[0], ty - ally.position[1]);
      if (dist <= 15) return true;
    }
  }
  for (const src of scene.light_sources ?? []) {
    const r = (src.bright_ft ?? 0) + (src.dim_ft ?? 0);
    if (r > 0 && Math.hypot(tx - src.x, ty - src.y) <= r) return true;
  }
  return false;
}

export const TokensLayer: React.FC<TokensLayerProps> = ({
  cellSize = TILE_SIZE_PX,
  gridCols = GRID_COLS,
  gridRows = GRID_ROWS,
  scene: sceneProp,
  activeTurnTokenId: activeTurnTokenIdProp,
  selectedTokenId: selectedTokenIdProp,
  sceneMode: sceneModeProp,
  fogEnabled = false,
  getTokenCanvas,
  onSelectToken,
}) => {
  const storeScene = useTacticalStore((state) => state.scene);
  const storeActiveId = useTacticalStore((state) => state.activeTurnTokenId);
  const storeSelectedId = useTacticalStore((state) => state.selectedTokenId);
  const storeSceneMode = useTacticalStore((state) => state.sceneMode);

  const effectiveScene = sceneProp !== undefined ? sceneProp : storeScene;
  const effectiveActiveId = activeTurnTokenIdProp !== undefined ? activeTurnTokenIdProp : storeActiveId;
  const effectiveSelectedId = selectedTokenIdProp !== undefined ? selectedTokenIdProp : storeSelectedId;
  const effectiveMode = sceneModeProp ?? storeSceneMode;

  // Sort participants so dead tokens are drawn beneath living tokens, and active/selected tokens on top
  const sortedParticipants = useMemo(() => {
    if (!effectiveScene?.participants) return [];

    return [...effectiveScene.participants]
      .filter((p) => isTokenVisibleUnderFog(p, effectiveScene, fogEnabled))
      .sort((a, b) => {
      const aDead = a.is_dead || a.current_hp <= 0;
      const bDead = b.is_dead || b.current_hp <= 0;
      if (aDead && !bDead) return -1;
      if (!aDead && bDead) return 1;

      if (a.id === effectiveActiveId) return 1;
      if (b.id === effectiveActiveId) return -1;

      if (a.id === effectiveSelectedId) return 1;
      if (b.id === effectiveSelectedId) return -1;

      return 0;
    });
  }, [effectiveScene, fogEnabled, effectiveActiveId, effectiveSelectedId]);

  return (
    <Layer id="tokens-layer">
      {sortedParticipants.map((participant) => (
        <TacticalToken
          key={participant.id}
          participant={participant}
          cellSize={cellSize}
          gridCols={gridCols}
          gridRows={gridRows}
          isActiveTurn={participant.id === effectiveActiveId}
          isSelected={participant.id === effectiveSelectedId}
          sceneMode={effectiveMode}
          getTokenCanvas={getTokenCanvas}
          onSelect={onSelectToken}
        />
      ))}
    </Layer>
  );
};

export default TokensLayer;
