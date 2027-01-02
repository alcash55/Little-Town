import type { Ref } from 'react';
import { Box } from '@mui/material';
import { useDocumentTitle } from '../../../utils/useDocumentTitle';
import { BingoBoardHeader } from './BingoBoardHeader';
import { BingoTileGrid } from './BingoTileGrid';
import type { ActiveBingoBoard } from './useBingoBoard';

interface BingoBoardGridProps {
  board: ActiveBingoBoard;
  columns: number;
  /** Fitted tile edge in px, or null to fall back to the fluid, scrolling layout. */
  tileSize: number | null;
  containerRef: Ref<HTMLDivElement>;
}

export function BingoBoardGrid({
  board,
  columns,
  tileSize,
  containerRef,
}: BingoBoardGridProps): React.JSX.Element {
  useDocumentTitle('Bingo Board');
  const { bingo, myTeam, tiles } = board;
  const completedCount = tiles.filter((tile) => tile.completedByMyTeam).length;

  return (
    <Box
      component="section"
      aria-label="Bingo board"
      sx={{
        width: '100%',
        maxWidth: 1440,
        mx: 'auto',
        p: { xs: 2, sm: 2.5 },
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <BingoBoardHeader
        bingo={bingo}
        myTeam={myTeam}
        completedCount={completedCount}
        totalCount={tiles.length}
      />

      <Box ref={containerRef} sx={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
        <BingoTileGrid board={board} columns={columns} tileSize={tileSize} />
      </Box>
    </Box>
  );
}
