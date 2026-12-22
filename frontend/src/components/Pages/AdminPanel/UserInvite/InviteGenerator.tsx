import { useState, type ReactElement } from 'react';
import { Alert, Button, Card, CardContent, CircularProgress, Stack, Typography } from '@mui/material';
import LinkIcon from '@mui/icons-material/Link';
import { appColors } from '../../../../layout/Theme';
import type { Invite, InviteRole } from './useUserInvite';
import { InviteCreatedAlert } from './InviteCreatedAlert';
import { ExpirySelect, RoleSelect } from './InviteGeneratorSelects';

const DEFAULT_ROLE: InviteRole = 'user';
const DEFAULT_HOURS = 72;

interface Props {
  generating: boolean;
  generateError: string | null;
  justCreated: Invite | null;
  onGenerate: (role: InviteRole, expiresInHours: number) => void;
  onDismissCreated: () => void;
  onDismissGenerateError: () => void;
}

interface GenerateButtonProps {
  generating: boolean;
  onClick: () => void;
}

function GenerateButton({ generating, onClick }: GenerateButtonProps): ReactElement {
  return (
    <Button
      variant="contained"
      disabled={generating}
      onClick={onClick}
      startIcon={
        generating ? (
          <CircularProgress size={16} sx={{ color: 'rgba(255,255,255,0.7)' }} />
        ) : (
          <LinkIcon />
        )
      }
      sx={{
        bgcolor: appColors.accent,
        color: appColors.textPrimary,
        '&:hover': { bgcolor: appColors.accent, opacity: 0.85 },
        alignSelf: { xs: 'flex-start', sm: 'center' },
      }}
    >
      {generating ? 'Generating…' : 'Generate link'}
    </Button>
  );
}

const InviteGenerator = ({
  generating,
  generateError,
  justCreated,
  onGenerate,
  onDismissCreated,
  onDismissGenerateError,
}: Props): ReactElement => {
  const [role, setRole] = useState<InviteRole>(DEFAULT_ROLE);
  const [hours, setHours] = useState<number>(DEFAULT_HOURS);

  return (
    <Card sx={{ width: '100%' }}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="h3" sx={{ fontSize: 18, color: appColors.textPrimary }}>
          Generate an invite link
        </Typography>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { sm: 'center' } }}
        >
          <RoleSelect role={role} onChange={setRole} />
          <ExpirySelect hours={hours} onChange={setHours} />
          <GenerateButton generating={generating} onClick={() => onGenerate(role, hours)} />
        </Stack>

        {generateError && (
          <Alert severity="error" onClose={onDismissGenerateError}>
            {generateError}
          </Alert>
        )}

        {justCreated && <InviteCreatedAlert invite={justCreated} onDismiss={onDismissCreated} />}
      </CardContent>
    </Card>
  );
};

export default InviteGenerator;
