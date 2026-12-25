import { Stack, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { CaptainStar } from '../../../CaptainStar';

interface RosterMemberProps {
  rsn: string;
  isCaptain: boolean;
}

export function RosterMember({ rsn, isCaptain }: RosterMemberProps): ReactElement {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
      {isCaptain && (
        <CaptainStar label="Captain" size={13} />
      )}
      <Typography variant="body2" sx={{ fontWeight: isCaptain ? 600 : 400 }}>
        {rsn}
      </Typography>
    </Stack>
  );
}
