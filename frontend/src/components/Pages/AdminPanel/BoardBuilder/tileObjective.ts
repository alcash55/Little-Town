import type { Tile } from './boardTiles';

export function tileObjective(tile: Tile): string {
  switch (tile.type) {
    case 'Kill Count':
      return `Kill ${tile.killCount}`;
    case 'Experience':
      return `Gain ${tile.experience} xp`;
    case 'Drops':
      return `Get ${tile.dropsAmount} ${tile.task}s`;
  }
}
