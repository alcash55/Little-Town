import type { Tile } from '../BoardBuilder/useBoardBuilder';

export function compactTileObjective(tile: Tile): string {
  if (tile.type === 'Kill Count') return `Kill ${tile.killCount}×`;
  if (tile.type === 'Experience') return `${tile.experience.toLocaleString()} xp`;
  return `${tile.dropsAmount} drop${tile.dropsAmount !== 1 ? 's' : ''}`;
}
