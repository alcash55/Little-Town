import { Box, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import type { LightboxImage } from './lightboxImage';
import { LightboxNavButton } from './LightboxNavButton';

interface LightboxStageProps {
  image: LightboxImage;
  index: number;
  total: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}

export function LightboxStage({
  image,
  index,
  total,
  onClose,
  onStep,
}: LightboxStageProps): React.JSX.Element {
  const hasMultiple = total > 1;
  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 320,
      }}
    >
      <IconButton
        aria-label="Close image preview"
        onClick={onClose}
        sx={{ position: 'absolute', top: 8, right: 8, color: '#fff', zIndex: 1 }}
      >
        <CloseIcon />
      </IconButton>
      {hasMultiple && <LightboxNavButton direction="prev" onClick={() => onStep(-1)} />}
      <Box
        component="img"
        src={image.src}
        alt={image.alt}
        sx={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', display: 'block' }}
      />
      {hasMultiple && <LightboxNavButton direction="next" onClick={() => onStep(1)} />}
      {hasMultiple && (
        <Typography
          variant="caption"
          sx={{ position: 'absolute', bottom: 8, color: 'rgba(255,255,255,0.72)' }}
        >
          {index + 1} / {total}
        </Typography>
      )}
    </Box>
  );
}
