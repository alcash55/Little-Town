import type { ReactElement } from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { PlayerTableRow } from './PlayerTableRow';
import { tableCellSx } from './teamDrafterStyles';
import { rowPropsFor, type TrackedPlayersListProps } from './trackedPlayerTypes';

const HEADERS = [
  'RSN',
  'Tracked',
  'Team Captain',
  'Captain For',
  'Side Accounts',
  'Add Side Account',
  'Remove',
];

export function PlayersTable(props: TrackedPlayersListProps): ReactElement {
  return (
    <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: 900 }}>
        <TableHead>
          <TableRow>
            {HEADERS.map((h, i) => (
              <TableCell
                key={h}
                align={i >= 4 ? 'center' : 'left'}
                sx={{ ...tableCellSx, fontWeight: 600, whiteSpace: 'nowrap' }}
              >
                {h}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {props.players.map((player) => (
            <PlayerTableRow key={player.id} {...rowPropsFor(props, player)} />
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
