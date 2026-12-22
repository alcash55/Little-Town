import { Box } from '@mui/material';
import { BingoTile } from './BingoTile';
import type { ActiveBingoBoard } from './useBingoBoard';

interface BingoTileGridProps {
  board: ActiveBingoBoard;
  columns: number;
  /** Fitted tile edge in px, or null to fall back to the fluid, scrolling layout. */
  tileSize: number | null;
}

function templateColumns(columns: number, tileSize: number | null) {
  if (tileSize == null) {
    return {
      xs: `repeat(${Math.min(2, columns)}, minmax(0, 1fr))`,
      sm: `repeat(${columns}, minmax(0, 1fr))`,
    };
  }
  return `repeat(${columns}, ${tileSize}px)`;
}

export function BingoTileGrid({ board, columns, tileSize }: BingoTileGridProps): React.JSX.Element {
  const { bingo, myTeam, tiles } = board;
  return (
    <Box
      role="group"
      aria-label={`${bingo.name} board, ${tiles.length} tiles`}
      sx={{
        display: 'grid',
        width: tileSize == null ? '100%' : 'auto',
        gridTemplateColumns: templateColumns(columns, tileSize),
        gap: { xs: 1, sm: 1.5 },
      }}
    >
      {tiles.map((tile) => (
        <BingoTile
          key={tile.id}
          task={tile.task}
          completed={tile.completedByMyTeam}
          pendingByMyTeam={tile.pendingByMyTeam}
          myTeamName={myTeam?.name}
          points={tile.points}
          type={tile.type}
          targetValue={tile.targetValue}
          size={tileSize ?? undefined}
        />
      ))}
    </Box>
  );
}
