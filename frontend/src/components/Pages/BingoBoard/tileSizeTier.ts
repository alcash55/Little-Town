// Below this JS-computed pixel size (see BingoBoard's `useFitTileSize`),
// text/badges switch to the more compact ('xs') tier instead of the roomier
// one, see `tierValue` below.
const COMPACT_TILE_THRESHOLD = 125;

export type SizeTier = 'xs' | 'sm';

/** `null` keeps the viewport-driven `{ xs, sm }` responsiveness (mobile, or before the fit hook has measured). */
export function sizeTierFor(size: number | undefined): SizeTier | null {
  if (size == null) return null;
  return size < COMPACT_TILE_THRESHOLD ? 'xs' : 'sm';
}

/**
 * Resolves one of the `{ xs, sm }` responsive-size constants to a single
 * concrete value for `tier`, or passes the object straight through for MUI's
 * own viewport-breakpoint responsiveness when `tier` is `null`.
 *
 * Two different things drive tile "compactness": on mobile (no `size` prop,
 * `tier` stays `null`) it's the viewport width, which MUI's `{ xs, sm } sx`
 * object already does. On desktop, once `BingoBoard` sizes tiles itself from
 * available screen space (see `useFitTileSize.ts`), tile size no longer
 * tracks the viewport breakpoint, so compactness there is driven by the
 * computed pixel size instead, reusing the same mobile-tuned ('xs') values.
 */
export function tierValue<T>(value: { xs: T; sm: T }, tier: SizeTier | null): { xs: T; sm: T } | T {
  return tier ? value[tier] : value;
}
