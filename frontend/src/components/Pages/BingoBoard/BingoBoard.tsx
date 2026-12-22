import { useRef } from 'react';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { useBingoBoard } from './useBingoBoard';
import { BingoBoardSkeleton } from './BingoBoardSkeleton';
import { BingoBoardError } from './BingoBoardError';
import { BingoBoardEmpty } from './BingoBoardEmpty';
import { BingoBoardGrid } from './BingoBoardGrid';
import { describeBoardGrid } from './describeBoardGrid';
import { useFitTileSize } from './useFitTileSize';

const BingoBoard = (): React.JSX.Element => {
  const { board, loading, error, refetch } = useBingoBoard();
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const { columns, rows, active } = describeBoardGrid(board);
  const tileSize = useFitTileSize(gridContainerRef, {
    columns,
    rows,
    gapPx: 12,
    minTileSize: 56,
    maxTileSize: 360,
    enabled: active,
  });

  if (loading) {
    return (
      <PageLayout title="Bingo Board" maxWidth="full">
        <BingoBoardSkeleton />
      </PageLayout>
    );
  }
  if (error) return <BingoBoardError message={error} onRetry={() => void refetch()} />;
  if (!board?.active) return <BingoBoardEmpty ended={board?.ended} />;

  return (
    <BingoBoardGrid
      board={board}
      columns={columns}
      tileSize={tileSize}
      containerRef={gridContainerRef}
    />
  );
};

export default BingoBoard;
