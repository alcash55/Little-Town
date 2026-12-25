import type { ReactElement } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, Tooltip, Typography } from '@mui/material';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import RefreshIcon from '@mui/icons-material/Refresh';
import { appColors } from '../../../../layout/Theme';
import type { Invite } from './useUserInvite';
import { InviteTable } from './InviteTable';

interface Props {
  invites: Invite[];
  loading: boolean;
  error: string | null;
  revokingId: string | null;
  revokeError: string | null;
  onRevoke: (id: string) => void;
  onRefresh: () => void;
}

function InviteListHeader({
  loading,
  onRefresh,
}: Pick<Props, 'loading' | 'onRefresh'>): ReactElement {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
      <Typography variant="h3" component="h2" sx={{ fontSize: 18, color: appColors.textPrimary }}>
        Invites
      </Typography>
      <Tooltip title="Refresh">
        <span>
          <Button
            size="small"
            onClick={onRefresh}
            disabled={loading}
            startIcon={
              loading ? (
                <CircularProgress size={14} sx={{ color: appColors.accent }} />
              ) : (
                <RefreshIcon fontSize="small" />
              )
            }
            sx={{ color: appColors.accent }}
          >
            Refresh
          </Button>
        </span>
      </Tooltip>
    </Stack>
  );
}

function EmptyInvites(): ReactElement {
  return (
    <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center', py: 4 }}>
      <LinkOffIcon sx={{ fontSize: 40, color: appColors.mutedText }} />
      <Typography variant="body2" sx={{ color: appColors.textSecondary }}>
        No invites yet — generate one above to onboard a new member.
      </Typography>
    </Stack>
  );
}

const InviteList = ({
  invites,
  loading,
  error,
  revokingId,
  revokeError,
  onRevoke,
  onRefresh,
}: Props): ReactElement => {
  return (
    <Stack spacing={1.5} sx={{ width: '100%' }}>
      <InviteListHeader loading={loading} onRefresh={onRefresh} />

      {error && <Alert severity="error">{error}</Alert>}
      {revokeError && <Alert severity="error">{revokeError}</Alert>}

      {loading && invites.length === 0 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress sx={{ color: appColors.accent }} />
        </Box>
      )}

      {!loading && !error && invites.length === 0 && <EmptyInvites />}

      {invites.length > 0 && (
        <InviteTable invites={invites} revokingId={revokingId} onRevoke={onRevoke} />
      )}
    </Stack>
  );
};

export default InviteList;
