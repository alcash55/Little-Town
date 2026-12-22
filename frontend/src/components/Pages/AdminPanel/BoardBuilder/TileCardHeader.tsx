import type { ComponentProps, ReactElement } from 'react';
import { CardHeader, IconButton, Stack } from '@mui/material';
import Close from '@mui/icons-material/Close';
import Edit from '@mui/icons-material/Edit';
import DragIndicator from '@mui/icons-material/DragIndicator';
import type { Tile } from './boardTiles';

interface Props {
  tile: Tile;
  /** dnd-kit listeners and attributes for the drag handle. */
  dragHandle: ComponentProps<typeof IconButton>;
  onEdit: () => void;
  onRemove: () => void;
}

// `titleTypographyProps` was the MUI v5 API. v9's CardHeader forwards
// unrecognized props straight to the root `div`, which surfaced as a
// `React does not recognize the titleTypographyProps prop on a DOM
// element` console warning on every render. `slotProps.title` is
// the v9 equivalent (see CardHeaderSlotsAndSlotProps).
export function TileCardHeader({ tile, dragHandle, onEdit, onRemove }: Props): ReactElement {
  return (
    <CardHeader
      title={tile.task}
      avatar={
        <IconButton
          size="small"
          aria-label={`Move ${tile.task} tile`}
          {...dragHandle}
          sx={{ cursor: 'grab', color: 'text.secondary', touchAction: 'none' }}
        >
          <DragIndicator />
        </IconButton>
      }
      action={
        <Stack direction="row">
          <IconButton aria-label="edit tile" onClick={onEdit}>
            <Edit fontSize="small" sx={{ color: 'text.secondary' }} />
          </IconButton>
          <IconButton aria-label="remove tile" onClick={onRemove}>
            <Close sx={{ color: 'text.secondary' }} />
          </IconButton>
        </Stack>
      }
      slotProps={{ title: { variant: 'h6', fontSize: 16, sx: { overflowWrap: 'anywhere' } } }}
      sx={{
        alignItems: 'flex-start',
        '& .MuiCardHeader-content': { minWidth: 0 },
        '& .MuiCardHeader-avatar': { mr: 1 },
        '& .MuiCardHeader-action': { flexShrink: 0 },
      }}
    />
  );
}
