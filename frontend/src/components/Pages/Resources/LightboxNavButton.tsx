import { IconButton } from '@mui/material';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';

interface LightboxNavButtonProps {
  direction: 'prev' | 'next';
  onClick: () => void;
}

export function LightboxNavButton({
  direction,
  onClick,
}: LightboxNavButtonProps): React.JSX.Element {
  const isPrev = direction === 'prev';
  return (
    <IconButton
      aria-label={isPrev ? 'Previous image' : 'Next image'}
      onClick={onClick}
      sx={{ position: 'absolute', [isPrev ? 'left' : 'right']: 8, color: '#fff', zIndex: 1 }}
    >
      {isPrev ? <NavigateBeforeIcon fontSize="large" /> : <NavigateNextIcon fontSize="large" />}
    </IconButton>
  );
}
