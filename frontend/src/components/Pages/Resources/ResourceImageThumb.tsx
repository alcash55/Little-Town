import { Box, ButtonBase } from '@mui/material';
import BrokenImageIcon from '@mui/icons-material/BrokenImage';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import type { LightboxImage } from './lightboxImage';
import { textSecondary, thumbSx, zoomHintSx } from './resourcesStyles';

interface ResourceImageThumbProps {
  image: LightboxImage;
  label: string;
  onOpen: () => void;
}

export function ResourceImageThumb({
  image,
  label,
  onOpen,
}: ResourceImageThumbProps): React.JSX.Element {
  return (
    <ButtonBase onClick={onOpen} aria-label={label} sx={thumbSx}>
      {image.src ? (
        <Box
          component="img"
          src={image.thumbSrc ?? image.src}
          alt={image.alt}
          loading="lazy"
          sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <Box
          sx={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <BrokenImageIcon sx={{ color: textSecondary, fontSize: 28 }} />
        </Box>
      )}
      <Box className="zoomHint" sx={zoomHintSx}>
        <ZoomInIcon sx={{ color: '#fff' }} />
      </Box>
    </ButtonBase>
  );
}
