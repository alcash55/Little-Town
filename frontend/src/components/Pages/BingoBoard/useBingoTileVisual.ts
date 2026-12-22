import { useMemo, useState } from 'react';
import { resolveBingoArt } from '../../../data/resolveBingoArt';
import { resolveItemIconUrl, useOsrsItemIdByName } from '../../../data/osrsItemIcons';
import type { BingoTileType } from './bingoTileFormat';

export interface BingoTileVisual {
  /** Whether the tile has an image anchor (curated art or the item-icon fallback). */
  hasVisual: boolean;
  /** Curated art is a bundled asset, while the fallback is a remote sprite that can fail. */
  hasArt: boolean;
  src: string | undefined;
  onError: (() => void) | undefined;
}

interface VisualInput {
  task: string;
  type: BingoTileType | undefined;
}

/**
 * Tiles whose `task` resolves to curated art show it as the backdrop. A Drops
 * tile with no curated match instead tries the general item-icon fallback,
 * rendered in the same full-bleed slot so every tile type shares one visual
 * language. Anything that resolves neither way, or whose icon fails to load,
 * falls back to the clean text-only tile, never a broken `<img>`.
 */
export function useBingoTileVisual({ task, type }: VisualInput): BingoTileVisual {
  const [failedUrl, setFailedUrl] = useState<string | undefined>(undefined);
  const artUrl = useMemo(() => resolveBingoArt(task), [task]);
  const hasArt = Boolean(artUrl);

  // Only Drops tiles that didn't already resolve curated art need the icon
  // lookup, so boards with no such tiles never pay for the item-mapping fetch.
  const needsItemIcon = !hasArt && type === 'Drops';
  const itemIdByName = useOsrsItemIdByName(needsItemIcon);
  const itemIconUrl = useMemo(
    () => (needsItemIcon ? resolveItemIconUrl(task, itemIdByName) : undefined),
    [needsItemIcon, task, itemIdByName],
  );
  // Remembering the failed URL (not a boolean) resets itself when the URL changes.
  const hasIcon = Boolean(itemIconUrl) && failedUrl !== itemIconUrl;

  return {
    hasVisual: hasArt || hasIcon,
    hasArt,
    src: artUrl ?? itemIconUrl,
    onError: hasArt ? undefined : () => setFailedUrl(itemIconUrl),
  };
}
