import type { ReactElement } from 'react';
import { Alert, Box, Card, CardContent, CircularProgress, Typography } from '@mui/material';
import { appColors } from '../../../../layout/Theme/appColors';
import { RsnClaimsList } from './RsnClaimsList';
import { cardSx, textPrimary, textSecondary } from './teamDrafterStyles';
import type { RsnClaimsAdminState } from './useRsnClaimsAdmin';

type RsnClaimsCardProps = Pick<
  RsnClaimsAdminState,
  | 'rsnClaims'
  | 'loadingRsnClaims'
  | 'rsnClaimsError'
  | 'openReleaseClaimDialog'
  | 'openReassignClaimDialog'
>;

function ClaimsBody(props: RsnClaimsCardProps): ReactElement {
  if (props.loadingRsnClaims) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
        <CircularProgress size={28} sx={{ color: appColors.accent }} />
      </Box>
    );
  }
  if (props.rsnClaims.length === 0) {
    return (
      <Typography variant="body1" sx={{ color: textSecondary }}>
        No RSN claims yet.
      </Typography>
    );
  }
  return (
    <RsnClaimsList
      claims={props.rsnClaims}
      onRelease={props.openReleaseClaimDialog}
      onReassign={props.openReassignClaimDialog}
    />
  );
}

export function RsnClaimsCard(props: RsnClaimsCardProps): ReactElement {
  return (
    <Card sx={cardSx}>
      <CardContent>
        <Typography variant="h2" sx={{ fontSize: 20, mb: 0.5, color: textPrimary }}>
          RSN Claims{' '}
          {!props.loadingRsnClaims && (
            <Typography
              component="span"
              variant="body1"
              sx={{ color: textSecondary, fontSize: 14 }}
            >
              ({props.rsnClaims.length})
            </Typography>
          )}
        </Typography>
        <Typography variant="body1" sx={{ color: textSecondary, mb: 2, fontSize: 14 }}>
          Every account currently linked to an RSN, system-wide. Release frees the name for anyone
          to claim again; reassign moves it straight to a different account.
        </Typography>
        {props.rsnClaimsError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {props.rsnClaimsError}
          </Alert>
        )}
        <ClaimsBody {...props} />
      </CardContent>
    </Card>
  );
}
