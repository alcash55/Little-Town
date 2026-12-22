import { useId } from 'react';
import { Dialog, DialogContent, DialogTitle, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { appColors } from '../../../layout/Theme';
import { BingoTileDetailBody } from './BingoTileDetailBody';

type DetailBodyProps = Parameters<typeof BingoTileDetailBody>[0];

interface BingoTileDetailDialogProps {
  open: boolean;
  onClose: () => void;
  body: DetailBodyProps;
}

/** Full task text and state, the touch and keyboard equivalent of the tile's tooltip. */
export function BingoTileDetailDialog({
  open,
  onClose,
  body,
}: BingoTileDetailDialogProps): React.JSX.Element {
  const titleId = useId();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby={titleId}
      slotProps={{
        paper: {
          sx: (theme) => ({
            backgroundColor: theme.palette.background.paper,
            backgroundImage: 'none',
            border: `1px solid ${appColors.subtleBorder}`,
            borderRadius: 3,
          }),
        },
      }}
    >
      <DialogTitle id={titleId} sx={{ pr: 6, position: 'relative' }}>
        Tile details
        <IconButton
          aria-label="Close"
          onClick={onClose}
          sx={{ position: 'absolute', top: 8, right: 8, color: appColors.mutedText }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ pb: 3 }}>
        <BingoTileDetailBody {...body} />
      </DialogContent>
    </Dialog>
  );
}
