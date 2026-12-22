import type { ReactElement } from 'react';
import { Alert, Stack, Typography } from '@mui/material';
import LinkIcon from '@mui/icons-material/Link';
import type { Invite } from './useUserInvite';
import InviteCopyButton from './InviteCopyButton';

interface Props {
  invite: Invite;
  onDismiss: () => void;
}

export function InviteCreatedAlert({ invite, onDismiss }: Props): ReactElement {
  return (
    <Alert
      severity="success"
      onClose={onDismiss}
      icon={<LinkIcon fontSize="inherit" />}
      sx={{ alignItems: 'center' }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography
          variant="body2"
          component="code"
          sx={{
            fontFamily: 'monospace',
            wordBreak: 'break-all',
          }}
        >
          {invite.url}
        </Typography>
        <InviteCopyButton url={invite.url} label="invite link" />
      </Stack>
      <Typography variant="caption" sx={{ display: 'block', mt: 0.5, opacity: 0.85 }}>
        This is the only time the full link is shown here — copy it now. It's single-use and
        expires {new Date(invite.expiresAt).toLocaleString()}.
      </Typography>
    </Alert>
  );
}
