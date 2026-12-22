import type { ReactElement, ReactNode } from 'react';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import { CaptainFlag } from './CaptainFlag';
import { CaptainSelect } from './CaptainSelect';
import { PlayerActions } from './PlayerActions';
import { SideAccountsCell } from './SideAccountsCell';
import { UnclaimedBadge } from './UnclaimedBadge';
import { textPrimary, textSecondary } from './teamDrafterStyles';
import type { PlayerRowProps } from './trackedPlayerTypes';

const fieldLabelSx = {
  color: textSecondary,
  fontSize: 12,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.04em',
  mb: 0.25,
};

const nameSx = {
  color: textPrimary,
  fontWeight: 600,
  wordBreak: 'break-word',
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
};

function Field({ label, children }: { label: string; children: ReactNode }): ReactElement {
  return (
    <Box>
      <Typography sx={fieldLabelSx}>{label}</Typography>
      {children}
    </Box>
  );
}

export function MobilePlayerCard(props: PlayerRowProps): ReactElement {
  const { player } = props;
  return (
    <Card
      variant="outlined"
      sx={{ borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.03)' }}
    >
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        <Stack
          direction="row"
          sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1.5 }}
        >
          <Typography variant="subtitle1" sx={nameSx}>
            {player.rsn}
            {props.isUnclaimed && <UnclaimedBadge />}
          </Typography>
          <PlayerActions {...props} />
        </Stack>
        <Stack spacing={1.25}>
          <Field label="Tracked">
            <Typography variant="body2" sx={{ color: textPrimary }}>
              {new Date(player.registered_at).toLocaleDateString()}
            </Typography>
          </Field>
          <Field label="Team Captain">
            <CaptainFlag isCaptain={Boolean(player.captain_team_id)} />
          </Field>
          <Field label="Captain For">
            <CaptainSelect {...props} fullWidth />
          </Field>
          <Field label="Side Accounts">
            <SideAccountsCell sideAccounts={props.sideAccounts} />
          </Field>
        </Stack>
      </CardContent>
    </Card>
  );
}
