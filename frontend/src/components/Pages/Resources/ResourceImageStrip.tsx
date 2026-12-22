import { Stack } from '@mui/material';
import type { LightboxImage } from './lightboxImage';
import { ResourceImageThumb } from './ResourceImageThumb';

interface ResourceImageStripProps {
  itemId: string;
  title: string;
  images: LightboxImage[];
  onOpen: (index: number) => void;
}

export function ResourceImageStrip({
  itemId,
  title,
  images,
  onOpen,
}: ResourceImageStripProps): React.JSX.Element {
  return (
    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
      {images.map((image, idx) => (
        <ResourceImageThumb
          key={`${itemId}-img-${idx}`}
          image={image}
          label={`View image ${idx + 1} of ${images.length} for ${title} full size`}
          onOpen={() => onOpen(idx)}
        />
      ))}
    </Stack>
  );
}
