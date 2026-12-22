import type { ReactElement } from 'react';
import { Button, Stack } from '@mui/material';
import { outlinedButtonSx } from './teamDrafterStyles';
import type { RsnClaimAdminRow } from './drafterTypes';

export function ClaimActions({
  claim,
  onRelease,
  onReassign,
  fullWidth,
}: {
  claim: RsnClaimAdminRow;
  onRelease: (claim: RsnClaimAdminRow) => void;
  onReassign: (claim: RsnClaimAdminRow) => void;
  fullWidth?: boolean;
}): ReactElement {
  return (
    <Stack direction="row" spacing={1} sx={fullWidth ? { width: '100%' } : undefined}>
      <Button
        size="small"
        variant="outlined"
        color="success"
        onClick={() => onReassign(claim)}
        sx={{ ...outlinedButtonSx, ...(fullWidth ? { flex: 1 } : {}) }}
      >
        Reassign
      </Button>
      <Button
        size="small"
        variant="outlined"
        color="error"
        onClick={() => onRelease(claim)}
        sx={{ ...outlinedButtonSx, ...(fullWidth ? { flex: 1 } : {}) }}
      >
        Release
      </Button>
    </Stack>
  );
}
