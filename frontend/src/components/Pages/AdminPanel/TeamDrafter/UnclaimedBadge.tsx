import type { ReactElement } from 'react';
import { Chip, Tooltip } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

export function UnclaimedBadge(): ReactElement {
  return (
    <Tooltip title="No linked account has claimed this RSN yet">
      <Chip
        size="small"
        icon={<WarningAmberIcon fontSize="small" />}
        label="Unclaimed"
        color="warning"
        variant="outlined"
        sx={{ ml: 1 }}
      />
    </Tooltip>
  );
}
