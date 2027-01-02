import StarIcon from '@mui/icons-material/Star';
import { Box, Tooltip } from '@mui/material';

interface CaptainStarProps {
  /** Spoken name and tooltip text, e.g. "Team Captain". */
  label: string;
  size: number;
}

/**
 * Gold star marking a team captain. MUI hides an svg from assistive tech, so the
 * wrapper carries the image role and the name; Tooltip supplies the aria-label.
 */
export function CaptainStar({ label, size }: CaptainStarProps): React.JSX.Element {
  return (
    <Tooltip title={label}>
      <Box component="span" role="img" sx={{ display: 'inline-flex', flexShrink: 0 }}>
        <StarIcon sx={{ fontSize: size, color: '#FFD700' }} />
      </Box>
    </Tooltip>
  );
}
