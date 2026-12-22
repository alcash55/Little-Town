import type { ReactElement } from 'react';
import { Alert, Box, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import PageLayout from '../../../../layout/PageLayout/PageLayout';
import { BoardGrid } from './BoardGrid';
import { EditTileDialog } from './EditTileDialog';
import { TileFormPanel } from './TileFormPanel';
import { useBoardBuilder } from './useBoardBuilder';

function NoBingoNotice(): ReactElement {
  return (
    <PageLayout title="Board Builder">
      <Alert severity="info">Create an event before building its board.</Alert>
      <Button component={Link} to="/AdminPanel/BingoDetails">
        Set up an event
      </Button>
    </PageLayout>
  );
}

function BoardBuilder(): ReactElement {
  const b = useBoardBuilder();

  if (b.noBingo) return <NoBingoNotice />;

  return (
    <PageLayout
      title="Board Builder"
      maxWidth="full"
      showExistingWarning={b.isExistingBoard}
      warningMessage="A board already exists. Submitting will overwrite it."
      permissionDenied={b.permissionDenied}
      error={b.submitError ?? b.loadError}
      submitted={b.submitted}
      successMessage={b.isExistingBoard ? 'Board updated!' : 'Board created!'}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(260px, 340px) minmax(0, 1fr)' },
          gap: 4,
          width: '100%',
          alignItems: 'start',
        }}
      >
        <TileFormPanel b={b} />
        <BoardGrid
          board={b.board}
          onReorder={b.reorderTiles}
          onRemove={b.removeTile}
          onEdit={b.startEditingTile}
        />
      </Box>
      <EditTileDialog
        editingTile={b.editingTile}
        data={b}
        onChange={b.updateEditingTile}
        onCancel={b.cancelEditingTile}
        onSave={b.saveEditingTile}
      />
    </PageLayout>
  );
}

export default BoardBuilder;
