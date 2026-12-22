import type { ReactElement } from 'react';
import { Badge } from '@mui/material';

const badgeSx = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 1,
  '& .MuiBadge-badge': { position: 'static', transform: 'none' },
};

export function RsnClaimsTabLabel({ unclaimedCount }: { unclaimedCount: number }): ReactElement {
  return (
    <Badge color="warning" badgeContent={unclaimedCount} sx={badgeSx}>
      RSN Claims
    </Badge>
  );
}
