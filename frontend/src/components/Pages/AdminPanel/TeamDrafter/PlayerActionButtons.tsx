import type { ReactElement } from 'react';
import { CircularProgress, IconButton, Tooltip } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import { appColors } from '../../../../layout/Theme/appColors';
import type { PlayerRowProps } from './trackedPlayerTypes';

type AddSideProps = Pick<PlayerRowProps, 'player' | 'onOpenSideAccountDialog'>;
type RemoveProps = Pick<PlayerRowProps, 'player' | 'removingRsn' | 'onRemovePlayer'>;

export function AddSideAccountButton(props: AddSideProps): ReactElement {
  return (
    <Tooltip title="Add side account">
      <IconButton
        size="small"
        onClick={() => props.onOpenSideAccountDialog(props.player)}
        sx={{ color: appColors.accent }}
      >
        <PersonAddAlt1Icon fontSize="small" />
      </IconButton>
    </Tooltip>
  );
}

export function RemovePlayerButton(props: RemoveProps): ReactElement {
  const removing = props.removingRsn === props.player.rsn;
  return (
    <Tooltip title="Remove from bingo">
      <IconButton
        size="small"
        color="error"
        disabled={removing}
        onClick={() => props.onRemovePlayer(props.player.rsn)}
      >
        {removing ? <CircularProgress size={16} /> : <DeleteOutlineIcon fontSize="small" />}
      </IconButton>
    </Tooltip>
  );
}
