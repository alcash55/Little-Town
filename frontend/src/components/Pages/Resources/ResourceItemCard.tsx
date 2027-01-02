import { useState } from 'react';
import { Card, CardContent, Stack, Typography } from '@mui/material';
import type { ResourceItem } from './types';
import { resolveResourceImage, resolveResourceThumb } from './resolveResourceImage';
import { cardSx, textPrimary, textSecondary } from './resourcesStyles';
import LinkButton from './LinkButton';
import RuneliteCopyControl from './RuneliteCopyControl';
import ImageLightbox, { type LightboxImage } from './ImageLightbox';
import { ResourceImageStrip } from './ResourceImageStrip';

interface ResourceItemCardProps {
  item: ResourceItem;
}

function toLightboxImages(item: ResourceItem): LightboxImage[] {
  return (item.images ?? []).map((path) => ({
    src: resolveResourceImage(path) ?? '',
    thumbSrc: resolveResourceThumb(path),
    alt: `${item.title} image`,
  }));
}

/** A single resource entry: title, description, image thumbs, links, RuneLite copy (R2.d). */
function ResourceItemCard({ item }: ResourceItemCardProps): React.JSX.Element {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const images = toLightboxImages(item);
  const links = item.links ?? [];

  return (
    <Card sx={cardSx} component="article" aria-labelledby={`${item.id}-title`}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        <Typography
          id={`${item.id}-title`}
          variant="body1"
          sx={{ fontWeight: 600, color: textPrimary }}
        >
          {item.title}
        </Typography>
        {item.description && (
          <Typography variant="body2" sx={{ color: textSecondary }}>
            {item.description}
          </Typography>
        )}
        {images.length > 0 && (
          <ResourceImageStrip
            itemId={item.id}
            title={item.title}
            images={images}
            onOpen={setLightboxIndex}
          />
        )}
        {links.length > 0 && (
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
            {links.map((link) => (
              <LinkButton key={link.url} link={link} />
            ))}
          </Stack>
        )}
        {item.runelite && <RuneliteCopyControl config={item.runelite} />}
      </CardContent>
      {lightboxIndex !== null && (
        <ImageLightbox
          images={images}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      )}
    </Card>
  );
}

export default ResourceItemCard;
