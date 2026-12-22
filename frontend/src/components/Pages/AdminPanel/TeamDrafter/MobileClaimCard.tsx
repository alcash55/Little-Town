import type { ReactElement } from 'react';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import { ClaimActions } from './ClaimActions';
import { mutedText, textPrimary, textSecondary } from './teamDrafterStyles';
import type { RsnClaimAdminRow } from './drafterTypes';

export function MobileClaimCard({
  claim,
  onRelease,
  onReassign,
}: {
  claim: RsnClaimAdminRow;
  onRelease: (claim: RsnClaimAdminRow) => void;
  onReassign: (claim: RsnClaimAdminRow) => void;
}): ReactElement {
  const fieldLabelSx = {
    color: textSecondary,
    fontSize: 12,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.04em',
    mb: 0.25,
  };

  return (
    <Card
      variant="outlined"
      sx={{ borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.03)' }}
    >
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        <Typography variant="subtitle1" sx={{ color: textPrimary, fontWeight: 600, mb: 1.5 }}>
          {claim.rsn}
        </Typography>
        <Stack spacing={1.25} sx={{ mb: 1.5 }}>
          <Box>
            <Typography sx={fieldLabelSx}>Claimed By</Typography>
            <Typography variant="body2" sx={{ color: textPrimary }}>
              {claim.username || (
                <Box component="span" sx={{ color: mutedText }}>
                  (unknown)
                </Box>
              )}
            </Typography>
          </Box>
          <Box>
            <Typography sx={fieldLabelSx}>Claimed</Typography>
            <Typography variant="body2" sx={{ color: textPrimary }}>
              {new Date(claim.claimedAt).toLocaleDateString()}
            </Typography>
          </Box>
        </Stack>
        <ClaimActions claim={claim} onRelease={onRelease} onReassign={onReassign} fullWidth />
      </CardContent>
    </Card>
  );
}
