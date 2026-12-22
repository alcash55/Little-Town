import { Chip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import { appColors } from '../../../layout/Theme';
import type { TileState } from './bingoTileColors';

interface BingoTileStatusChipProps {
  state: TileState;
  myTeamName: string | undefined;
}

export function BingoTileStatusChip({
  state,
  myTeamName,
}: BingoTileStatusChipProps): React.JSX.Element {
  const team = myTeamName ?? 'your team';
  if (state === 'completed') {
    return (
      <Chip
        icon={<TaskAltIcon />}
        label={`Completed by ${team}`}
        sx={(theme) => ({
          bgcolor: alpha(theme.palette.success.main, 0.18),
          color: theme.palette.success.light,
          fontWeight: 600,
          '& .MuiChip-icon': { color: theme.palette.success.light },
        })}
      />
    );
  }
  if (state === 'pending') {
    // A screenshot has been submitted for this Drops tile and is awaiting
    // admin approval, matching the board tile's amber/hourglass treatment.
    return (
      <Chip
        icon={<HourglassTopIcon />}
        label={`Pending review for ${team}`}
        sx={(theme) => ({
          bgcolor: alpha(theme.palette.warning.main, 0.18),
          color: theme.palette.warning.light,
          fontWeight: 600,
          '& .MuiChip-icon': { color: theme.palette.warning.light },
        })}
      />
    );
  }
  return (
    <Chip
      label="Not completed yet"
      variant="outlined"
      sx={{ borderColor: appColors.cardBorder, color: appColors.textSecondary }}
    />
  );
}
