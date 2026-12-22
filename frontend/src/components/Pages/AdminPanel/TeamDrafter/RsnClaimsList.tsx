import type { ReactElement } from 'react';
import { Stack, useMediaQuery, useTheme } from '@mui/material';
import { MobileClaimCard } from './MobileClaimCard';
import { RsnClaimsTable } from './RsnClaimsTable';
import type { RsnClaimAdminRow } from './drafterTypes';

export type RsnClaimsListProps = {
  claims: RsnClaimAdminRow[];
  onRelease: (claim: RsnClaimAdminRow) => void;
  onReassign: (claim: RsnClaimAdminRow) => void;
};

/**
 * Every current RSN claim, with release/reassign actions per row. Mirrors
 * TrackedPlayersList's responsive table/card split.
 */
export function RsnClaimsList(props: RsnClaimsListProps): ReactElement {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  if (!isMobile) return <RsnClaimsTable {...props} />;

  return (
    <Stack spacing={1.5} sx={{ width: '100%' }}>
      {props.claims.map((claim) => (
        <MobileClaimCard
          key={claim.rsnNormalized}
          claim={claim}
          onRelease={props.onRelease}
          onReassign={props.onReassign}
        />
      ))}
    </Stack>
  );
}
