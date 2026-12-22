import type { ReactElement } from 'react';
import { Button, Stack, Typography } from '@mui/material';
import type { BoardBuilderState } from './useBoardBuilder';

export function TileFormActions({ b }: { b: BoardBuilderState }): ReactElement {
  return (
    <>
      <Stack spacing={2} direction="row" sx={{ width: '100%' }}>
        <Button
          variant="outlined"
          color="success"
          disabled={!b.isTileValid}
          onClick={b.addTile}
          sx={{ width: '50%' }}
        >
          Add Tile
        </Button>
        <Button variant="outlined" color="error" onClick={b.clearTileForm} sx={{ width: '50%' }}>
          Clear
        </Button>
      </Stack>

      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {b.board.length} / {b.boardSize} tiles added
      </Typography>

      {b.isBoardComplete && (
        <Button
          variant="outlined"
          color={b.isExistingBoard ? 'info' : 'success'}
          onClick={b.submitBoard}
          fullWidth
        >
          {b.isExistingBoard ? 'Update Board' : 'Submit Board'}
        </Button>
      )}

      {b.board.length > 0 && (
        <Button variant="outlined" color="error" onClick={b.clearBoard} fullWidth>
          Clear Entire Board
        </Button>
      )}
    </>
  );
}
