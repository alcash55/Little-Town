import type { BingoBoardTile } from './useBingoBoard';

export type BingoTileType = BingoBoardTile['type'];

function trimDecimal(n: number): string {
  return n % 1 === 0 ? `${n}` : n.toFixed(1);
}

/**
 * Compact number formatting for the points badge, matching the old Excel
 * board's "1.5K Points" / "5M XP" style rather than raw digit strings.
 */
export function formatCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${trimDecimal(n / 1_000_000)}M`;
  if (abs >= 1_000) return `${trimDecimal(n / 1_000)}K`;
  return `${n}`;
}

export function targetLabel(
  type: BingoTileType | undefined,
  targetValue: number | null | undefined,
): string | null {
  if (targetValue == null) return null;
  if (type === 'Kill Count') return `Target: ${targetValue.toLocaleString()} KC`;
  if (type === 'Experience') return `Target: ${targetValue.toLocaleString()} XP`;
  if (type === 'Drops') return `Target: ${targetValue.toLocaleString()}`;
  return null;
}

export function pointsLabelFor(points: number): string {
  return `${formatCompact(points)} point${points === 1 ? '' : 's'}`;
}
