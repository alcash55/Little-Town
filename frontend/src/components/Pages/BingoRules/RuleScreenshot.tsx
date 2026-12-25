import { Box, ButtonBase, Typography } from '@mui/material';
import type { RuleImage } from './ruleImage';

interface RuleScreenshotProps extends RuleImage {
  width?: number;
  height?: number;
  onEnlarge: (image: RuleImage) => void;
}

export function RuleScreenshot({
  src,
  alt,
  width,
  height,
  onEnlarge,
}: RuleScreenshotProps): React.JSX.Element {
  return (
    <Box
      component="figure"
      sx={{
        m: 0,
        my: 3,
        p: 2,
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
      }}
    >
      <ButtonBase
        onClick={() => onEnlarge({ src, alt })}
        aria-label={`Enlarge ${alt}`}
        sx={{ display: 'block', maxWidth: '100%', textAlign: 'left', cursor: 'zoom-in' }}
      >
        <Box
          component="img"
          src={src}
          alt={alt}
          width={width}
          height={height}
          // Screenshots sit well below the first screen, and the page text
          // is the LCP element, so there is nothing to gain from fetching early.
          loading="lazy"
          decoding="async"
          sx={{ display: 'block', maxWidth: '100%', height: 'auto' }}
        />
      </ButtonBase>
      <Typography
        component="figcaption"
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', mt: 1.5 }}
      >
        {alt} · Click to enlarge
      </Typography>
    </Box>
  );
}
