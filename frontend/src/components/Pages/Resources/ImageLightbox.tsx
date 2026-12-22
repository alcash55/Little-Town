import { Dialog } from '@mui/material';
import type { KeyboardEvent } from 'react';
import type { LightboxImage } from './lightboxImage';
import { LightboxStage } from './LightboxStage';

export type { LightboxImage } from './lightboxImage';

interface ImageLightboxProps {
  images: LightboxImage[];
  index: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}

const PAPER_SX = {
  bgcolor: 'rgba(10,10,10,0.96)',
  boxShadow: 'none',
  overflow: 'hidden',
};

/** Full-screen image lightbox/zoom for item thumbnails (R2.d). */
function ImageLightbox({
  images,
  index,
  onClose,
  onIndexChange,
}: ImageLightboxProps): React.JSX.Element | null {
  const image = images[index];
  if (!image) return null;

  const step = (delta: number): void =>
    onIndexChange((index + delta + images.length) % images.length);
  const handleKeyDown = (e: KeyboardEvent): void => {
    if (images.length < 2) return;
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      aria-label={image.alt}
      onKeyDown={handleKeyDown}
      slotProps={{ paper: { sx: PAPER_SX } }}
    >
      <LightboxStage
        image={image}
        index={index}
        total={images.length}
        onClose={onClose}
        onStep={step}
      />
    </Dialog>
  );
}

export default ImageLightbox;
