import type { ReactElement } from 'react';
import { Typography } from '@mui/material';
import { textSecondary } from '../TeamDrafter/teamDrafterStyles';
import type { BoardTile } from './screenshotTypes';
import { SubmissionSelect } from './SubmissionSelect';

interface TilePickerProps {
  submissionId: string;
  tileOptions: (BoardTile & { id: string })[];
  boardMissingTileIds: boolean;
  /** True when the board has id-carrying tiles, but none of them are Drops tiles. */
  boardHasNoDropsTiles: boolean;
  tileId: string | undefined;
  busy: boolean;
  onChange: (tileId: string) => void;
}

function TileHint({
  missingIds,
  noDrops,
}: {
  missingIds: boolean;
  noDrops: boolean;
}): ReactElement | null {
  if (missingIds) {
    return (
      <Typography variant="caption" sx={{ color: 'error.light' }}>
        No tile options available — the board endpoint isn&apos;t returning tile ids yet.
      </Typography>
    );
  }
  // Distinct from the error above: this board is fine, it just has no Drops
  // tiles for screenshots to apply to.
  if (noDrops) {
    return (
      <Typography variant="caption" sx={{ color: textSecondary }}>
        This board has no Drops tiles — Kill Count/Experience tiles verify automatically from the
        hiscores and don&apos;t use screenshot review.
      </Typography>
    );
  }
  return null;
}

/** The tile dropdown, with the reason when it has nothing to offer. */
export function TilePicker({
  submissionId,
  tileOptions,
  boardMissingTileIds,
  boardHasNoDropsTiles,
  tileId,
  busy,
  onChange,
}: TilePickerProps): ReactElement {
  const options = tileOptions.map((tile) => ({
    id: tile.id,
    label: `${tile.task} — ${tile.type}, ${tile.points}pts`,
  }));
  return (
    <>
      <SubmissionSelect
        labelId={`tile-label-${submissionId}`}
        label="Tile"
        value={tileId}
        options={options}
        disabled={busy || tileOptions.length === 0}
        onChange={onChange}
      />
      <TileHint missingIds={boardMissingTileIds} noDrops={boardHasNoDropsTiles} />
    </>
  );
}
