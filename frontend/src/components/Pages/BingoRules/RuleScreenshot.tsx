import { Box, ButtonBase, Typography } from '@mui/material';
import type { RuleImage } from './ruleImage';

interface RuleScreenshotProps extends RuleImage {
  onEnlarge: (image: RuleImage) => void;
}

export function RuleScreenshot({ src, alt, onEnlarge }: RuleScreenshotProps): React.JSX.Element {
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
