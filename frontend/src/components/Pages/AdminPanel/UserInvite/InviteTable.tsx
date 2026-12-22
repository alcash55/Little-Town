import type { ReactElement } from 'react';
import {
  Button,
  CircularProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from '@mui/material';
import { appColors } from '../../../../layout/Theme';
import { getInviteStatus, type Invite } from './useUserInvite';
import InviteCopyButton from './InviteCopyButton';
import InviteStatusChip from './InviteStatusChip';

const fmt = (iso: string | null): string =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const HEADER_SX = { color: appColors.textSecondary, fontWeight: 700 };

function InviteTableHead(): ReactElement {
  return (
    <TableHead>
      <TableRow>
        <TableCell sx={HEADER_SX}>Status</TableCell>
        <TableCell sx={HEADER_SX}>Role</TableCell>
        <TableCell sx={HEADER_SX}>Created</TableCell>
        <TableCell sx={HEADER_SX}>Expires</TableCell>
        <TableCell sx={HEADER_SX}>Used by</TableCell>
        <TableCell align="right" sx={HEADER_SX}>
          Actions
        </TableCell>
      </TableRow>
    </TableHead>
  );
}

interface RevokeButtonProps {
  invite: Invite;
  active: boolean;
  isRevoking: boolean;
  onRevoke: (id: string) => void;
}

function RevokeButton({ invite, active, isRevoking, onRevoke }: RevokeButtonProps): ReactElement {
  return (
    <Tooltip title={active ? 'Revoke' : 'Only active invites can be revoked'}>
      <span>
        <Button
          size="small"
          disabled={!active || isRevoking}
          onClick={() => onRevoke(invite.id)}
          aria-label={`Revoke invite ${invite.id}`}
          sx={{
            minWidth: 0,
            px: 1,
            color: '#ff5252',
            '&.Mui-disabled': { color: 'rgba(255,255,255,0.28)' },
          }}
        >
          {isRevoking ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : 'Revoke'}
        </Button>
      </span>
    </Tooltip>
  );
}

interface RowProps {
  invite: Invite;
  isRevoking: boolean;
  onRevoke: (id: string) => void;
}

function InviteRow({ invite, isRevoking, onRevoke }: RowProps): ReactElement {
  const status = getInviteStatus(invite);
  return (
    <TableRow hover>
      <TableCell>
        <InviteStatusChip status={status} />
      </TableCell>
      <TableCell sx={{ color: appColors.textPrimary, textTransform: 'capitalize' }}>
        {invite.role}
      </TableCell>
      <TableCell sx={{ color: appColors.textSecondary }}>{fmt(invite.createdAt)}</TableCell>
      <TableCell sx={{ color: appColors.textSecondary }}>{fmt(invite.expiresAt)}</TableCell>
      <TableCell sx={{ color: appColors.textSecondary }}>{invite.usedBy ?? '—'}</TableCell>
      <TableCell align="right">
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
          <InviteCopyButton url={invite.url} label="invite link" />
          <RevokeButton
            invite={invite}
            active={status === 'active'}
            isRevoking={isRevoking}
            onRevoke={onRevoke}
          />
        </Stack>
      </TableCell>
    </TableRow>
  );
}

interface Props {
  invites: Invite[];
  revokingId: string | null;
  onRevoke: (id: string) => void;
}

export function InviteTable({ invites, revokingId, onRevoke }: Props): ReactElement {
  return (
    <TableContainer
      sx={{
        border: `1px solid ${appColors.subtleBorder}`,
        borderRadius: 1,
        bgcolor: 'rgba(255,255,255,0.02)',
      }}
    >
      <Table size="small" aria-label="Invite links">
        <InviteTableHead />
        <TableBody>
          {invites.map((invite) => (
            <InviteRow
              key={invite.id}
              invite={invite}
              isRevoking={revokingId === invite.id}
              onRevoke={onRevoke}
            />
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
