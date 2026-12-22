import type { ReactElement } from 'react';
import { Box, Card } from '@mui/material';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Tile } from './boardTiles';
import { TileCardHeader } from './TileCardHeader';
import { TileCardContent } from './TileCardContent';

interface Props {
  tile: Tile;
  idx: number;
  onRemove: () => void;
  onEdit: () => void;
}

export function SortableTileCard({ tile, idx, onRemove, onEdit }: Props): ReactElement {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: idx,
  });

  const dragHandle = { ...listeners, ...attributes };

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 999 : 'auto',
  };

  return (
    <Box
      ref={setNodeRef}
      style={style}
      sx={{
        width: '100%',
        minWidth: 0,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Card
        sx={{
          width: '100%',
          height: '100%',
          backgroundColor: 'background.paper',
          cursor: 'default',
        }}
      >
        <TileCardHeader tile={tile} dragHandle={dragHandle} onEdit={onEdit} onRemove={onRemove} />
        <TileCardContent tile={tile} />
      </Card>
    </Box>
  );
}
