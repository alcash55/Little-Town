import { Box } from '@mui/material';

interface CopyStatusProps {
  /** Empty while nothing changed; set it to announce the result of a copy. */
  message: string;
}

/**
 * Screen reader announcement for a copy button whose visible feedback is an
 * icon or label swap. The region stays mounted so the text change is spoken.
 */
export function CopyStatus({ message }: CopyStatusProps): React.JSX.Element {
  return (
    <Box
      component="span"
      role="status"
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: 1,
        height: 1,
        overflow: 'hidden',
        clip: 'rect(0 0 0 0)',
        whiteSpace: 'nowrap',
      }}
    >
      {message}
    </Box>
  );
}
