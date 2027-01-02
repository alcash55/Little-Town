import type { ReactElement } from 'react';
import { Button, CircularProgress, Stack } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import { subtleBorder } from '../TeamDrafter/teamDrafterStyles';

/** Visible disabled styling for outlined buttons against the dark card.
 * Default MUI disabled opacity is unreadable here. */
const disabledOutlinedSx = {
  '&.Mui-disabled': {
    color: 'rgba(255,255,255,0.38)',
    borderColor: 'rgba(255,255,255,0.18)',
  },
};

interface ReviewButtonsProps {
  canApprove: boolean;
  busy: boolean;
  isApproving: boolean;
  isDenying: boolean;
  onApprove: () => void;
  onDeny: () => void;
}

interface ReviewButtonProps {
  label: string;
  color: 'success' | 'error';
  icon: ReactElement;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}

function ReviewButton({
  label,
  color,
  icon,
  loading,
  disabled,
  onClick,
}: ReviewButtonProps): ReactElement {
  return (
    <Button
      variant="outlined"
      color={color}
      fullWidth
      disabled={disabled}
      onClick={onClick}
      // The light shade, because the default red is under 4.5:1 on the card.
      sx={{ color: `${color}.light`, ...disabledOutlinedSx }}
      startIcon={loading ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : icon}
    >
      {label}
    </Button>
  );
}

export function ReviewButtons({
  canApprove,
  busy,
  isApproving,
  isDenying,
  onApprove,
  onDeny,
}: ReviewButtonsProps): ReactElement {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ mt: 'auto', pt: 1, borderTop: `1px solid ${subtleBorder}` }}
    >
      <ReviewButton
        label="Approve"
        color="success"
        icon={<CheckCircleOutlineIcon />}
        loading={isApproving}
        disabled={!canApprove}
        onClick={onApprove}
      />
      <ReviewButton
        label="Deny"
        color="error"
        icon={<HighlightOffIcon />}
        loading={isDenying}
        disabled={busy}
        onClick={onDeny}
      />
    </Stack>
  );
}
