import type { ReactElement } from 'react';
import { Stack, useMediaQuery, useTheme } from '@mui/material';
import { MobilePlayerCard } from './MobilePlayerCard';
import { PlayersTable } from './PlayersTable';
import { rowPropsFor, type TrackedPlayersListProps } from './trackedPlayerTypes';

export type { TrackedPlayersListProps } from './trackedPlayerTypes';

export function TrackedPlayersList(props: TrackedPlayersListProps): ReactElement {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  if (!isMobile) return <PlayersTable {...props} />;

  return (
    <Stack spacing={1.5} sx={{ width: '100%' }}>
      {props.players.map((player) => (
        <MobilePlayerCard key={player.id} {...rowPropsFor(props, player)} />
      ))}
    </Stack>
  );
}
