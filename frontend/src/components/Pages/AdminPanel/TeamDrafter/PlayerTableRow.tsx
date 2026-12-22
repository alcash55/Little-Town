import type { ReactElement } from 'react';
import { TableCell, TableRow } from '@mui/material';
import { AddSideAccountButton, RemovePlayerButton } from './PlayerActionButtons';
import { CaptainFlag } from './CaptainFlag';
import { CaptainSelect } from './CaptainSelect';
import { SideAccountsCell } from './SideAccountsCell';
import { UnclaimedBadge } from './UnclaimedBadge';
import { tableCellSx } from './teamDrafterStyles';
import type { PlayerRowProps } from './trackedPlayerTypes';

const nowrapSx = { ...tableCellSx, whiteSpace: 'nowrap' };
const centerSx = { ...tableCellSx, textAlign: 'center' };

export function PlayerTableRow(props: PlayerRowProps): ReactElement {
  const { player } = props;
  return (
    <TableRow sx={{ '&:hover': { backgroundColor: 'rgba(255,255,255,0.04)' } }}>
      <TableCell sx={nowrapSx}>
        {player.rsn}
        {props.isUnclaimed && <UnclaimedBadge />}
      </TableCell>
      <TableCell sx={nowrapSx}>{new Date(player.registered_at).toLocaleDateString()}</TableCell>
      <TableCell sx={tableCellSx}>
        <CaptainFlag isCaptain={Boolean(player.captain_team_id)} />
      </TableCell>
      <TableCell sx={tableCellSx}>
        <CaptainSelect {...props} />
      </TableCell>
      <TableCell sx={tableCellSx}>
        <SideAccountsCell sideAccounts={props.sideAccounts} />
      </TableCell>
      <TableCell sx={centerSx}>
        <AddSideAccountButton {...props} />
      </TableCell>
      <TableCell sx={centerSx}>
        <RemovePlayerButton {...props} />
      </TableCell>
    </TableRow>
  );
}
