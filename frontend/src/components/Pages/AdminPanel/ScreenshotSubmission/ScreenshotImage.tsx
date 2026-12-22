import { useState, type ReactElement } from 'react';
import { Box, CardMedia, Typography } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { textPrimary, textSecondary } from '../TeamDrafter/teamDrafterStyles';
import { appColors } from '../../../../layout/Theme';

interface ScreenshotImageProps {
  imageUrl: string | null;
  submittedBy: string;
}

function ImagePlaceholder(): ReactElement {
  return (
    <Box
      sx={{
        height: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'rgba(255,255,255,0.04)',
      }}
    >
      <Typography variant="caption" sx={{ color: textSecondary }}>
        Image unavailable
      </Typography>
    </Box>
  );
}

/**
 * A signed image URL can expire (5-minute TTL) before the next poll or
 * refresh replaces it. Once the <img> fails, this swaps to the placeholder
 * instead of a broken image. Render it with `key={imageUrl}` so a fresh URL
 * resets the failure.
 */
export function ScreenshotImage({ imageUrl, submittedBy }: ScreenshotImageProps): ReactElement {
  const [failed, setFailed] = useState(false);
  if (!imageUrl || failed) return <ImagePlaceholder />;

  return (
    <Box
      component="a"
      href={imageUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open full-size screenshot submitted by ${submittedBy}`}
      sx={{
        position: 'relative',
        display: 'block',
        '&:hover .zoomHint': { opacity: 1 },
        // Keyboard users tabbing to the link get the same zoom affordance
        // hover-only users see, plus a visible focus ring.
        '&:focus-visible .zoomHint': { opacity: 1 },
        '&:focus-visible': { outline: `2px solid ${appColors.accent}`, outlineOffset: 2 },
      }}
    >
      <CardMedia
        component="img"
        image={imageUrl}
        alt={`Screenshot submitted by ${submittedBy}`}
        loading="lazy"
        onError={() => setFailed(true)}
        sx={{ height: 200, objectFit: 'cover', bgcolor: 'rgba(255,255,255,0.04)' }}
      />
      <Box
        className="zoomHint"
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          display: 'flex',
          alignItems: 'center',
          bgcolor: 'rgba(0,0,0,0.6)',
          borderRadius: 1,
          p: 0.5,
          opacity: 0.7,
          transition: 'opacity 0.15s',
        }}
      >
        <OpenInNewIcon sx={{ fontSize: 16, color: textPrimary }} />
      </Box>
    </Box>
  );
}
