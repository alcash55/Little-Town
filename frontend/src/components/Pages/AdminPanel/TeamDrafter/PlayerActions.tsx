import type { ReactElement } from 'react';
import { Stack } from '@mui/material';
import { AddSideAccountButton, RemovePlayerButton } from './PlayerActionButtons';
import type { PlayerRowProps } from './trackedPlayerTypes';

type PlayerActionsProps = Pick<
  PlayerRowProps,
  'player' | 'removingRsn' | 'onRemovePlayer' | 'onOpenSideAccountDialog'
>;

export function PlayerActions(props: PlayerActionsProps): ReactElement {
  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{ justifyContent: { xs: 'flex-start', md: 'center' } }}
    >
      <AddSideAccountButton {...props} />
      <RemovePlayerButton {...props} />
    </Stack>
  );
}
