import StarIcon from '@mui/icons-material/Star';
import { Stack, Tooltip, Typography } from '@mui/material';
import type { ReactElement } from 'react';

interface RosterMemberProps {
  rsn: string;
  isCaptain: boolean;
}

export function RosterMember({ rsn, isCaptain }: RosterMemberProps): ReactElement {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
      {isCaptain && (
        <Tooltip title="Captain">
          <StarIcon sx={{ fontSize: 13, color: '#FFD700' }} />
        </Tooltip>
      )}
      <Typography variant="body2" sx={{ fontWeight: isCaptain ? 600 : 400 }}>
        {rsn}
      </Typography>
    </Stack>
  );
}
