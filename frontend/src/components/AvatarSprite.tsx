import React, { useEffect, useState } from 'react';
import {
  formatSpritesheetAvatarUrl,
  getCachedSpriteDataUrl,
  getChromaKeyedSpriteDataUrl,
  getSpriteCacheKey,
  parseSpritesheetAvatar,
} from '../canvas/utils/spriteLoader';

export { formatSpritesheetAvatarUrl, parseSpritesheetAvatar };

export interface AvatarSpriteProps {
  avatarUrl?: string | null;
  sheetUrl?: string;
  row?: number;
  col?: number;
  name?: string;
  label?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  sizeClass?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarSpriteProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-base',
};

export const AvatarSprite: React.FC<AvatarSpriteProps> = ({
  avatarUrl,
  sheetUrl,
  row,
  col,
  name,
  label,
  size = 'md',
  sizeClass,
  className = '',
}) => {
  const displayName = name || label || '?';
  const sprite = parseSpritesheetAvatar(avatarUrl, sheetUrl, row, col);
  const spriteKey = sprite ? getSpriteCacheKey(sprite.url, sprite.row, sprite.col) : null;

  const [spriteDataUrl, setSpriteDataUrl] = useState<string | null>(() =>
    spriteKey ? getCachedSpriteDataUrl(spriteKey) ?? null : null
  );
  const [directImgFailed, setDirectImgFailed] = useState(false);

  useEffect(() => {
    setDirectImgFailed(false);
    if (!sprite || !spriteKey) {
      setSpriteDataUrl(null);
      return;
    }

    const cached = getCachedSpriteDataUrl(spriteKey);
    if (cached) {
      setSpriteDataUrl(cached);
      return;
    }

    let cancelled = false;
    setSpriteDataUrl(null);

    getChromaKeyedSpriteDataUrl(sprite.url, sprite.row, sprite.col)
      .then((dataUrl) => {
        if (!cancelled) {
          setSpriteDataUrl(dataUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSpriteDataUrl(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [spriteKey, sprite?.url, sprite?.row, sprite?.col]);

  const sizeCls = sizeClass || SIZE_CLASSES[size];
  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || '?';

  if (sprite && spriteDataUrl) {
    return (
      <img
        src={spriteDataUrl}
        alt={displayName}
        className={`rounded-full border border-slate-700 object-cover bg-slate-900 shrink-0 ${sizeCls} ${className}`}
      />
    );
  }

  if (!sprite && avatarUrl && !directImgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={displayName}
        onError={() => setDirectImgFailed(true)}
        className={`rounded-full border border-slate-700 object-cover bg-slate-900 shrink-0 ${sizeCls} ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={displayName}
      className={`rounded-full border border-slate-700 bg-gradient-to-br from-sky-900 to-slate-800 text-sky-200 font-bold flex items-center justify-center shrink-0 ${sizeCls} ${className}`}
    >
      {initials}
    </div>
  );
};
