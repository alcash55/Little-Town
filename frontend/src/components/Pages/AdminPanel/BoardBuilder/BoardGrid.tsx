import type { ReactElement } from 'react';
import { Box } from '@mui/material';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import type { Tile } from './boardTiles';
import { SortableTileCard } from './SortableTileCard';

interface Props {
  board: Tile[];
  onReorder: (oldIndex: number, newIndex: number) => void;
  onRemove: (tile: Tile) => void;
  onEdit: (index: number) => void;
}

export function BoardGrid({ board, onReorder, onRemove, onEdit }: Props): ReactElement {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleDragEnd = ({ active, over }: DragEndEvent): void => {
    if (!over || active.id === over.id) return;
    if (typeof active.id === 'number' && typeof over.id === 'number') {
      onReorder(active.id, over.id);
    }
  };

  return (
    <Box sx={{ width: '100%', minWidth: 0, boxSizing: 'border-box', pb: 4 }}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={board.map((_, i) => i)} strategy={rectSortingStrategy}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
              gap: 2,
              width: '100%',
              p: 0,
            }}
          >
            {board.map((tile, idx) => (
              <SortableTileCard
                key={idx}
                tile={tile}
                idx={idx}
                onRemove={() => onRemove(tile)}
                onEdit={() => onEdit(idx)}
              />
            ))}
          </Box>
        </SortableContext>
      </DndContext>
    </Box>
  );
}
