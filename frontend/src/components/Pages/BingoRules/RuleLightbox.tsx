import { Box, Button, Dialog, DialogContent, DialogTitle } from '@mui/material';
import type { RuleImage } from './ruleImage';

interface RuleLightboxProps {
  image: RuleImage | null;
  onClose: () => void;
}

export function RuleLightbox({ image, onClose }: RuleLightboxProps): React.JSX.Element {
  return (
    <Dialog open={image !== null} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}
      >
        {image?.alt}
        <Button onClick={onClose} aria-label="Close screenshot">
          Close
        </Button>
      </DialogTitle>
      <DialogContent>
        {image && (
          <Box
            component="img"
            src={image.src}
            alt={image.alt}
            sx={{ display: 'block', maxWidth: '100%', height: 'auto', mx: 'auto' }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
