import type { ReactElement, ReactNode } from 'react';
import { UniqueIdentifier, useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Box, Card, CardContent, Typography } from '@mui/material';
import { appColors } from '../../../../layout/Theme/appColors';
import { cardSx, textPrimary } from './teamDrafterStyles';

export function DroppableContainer({
  id,
  label,
  items,
  children,
}: {
  id: UniqueIdentifier;
  label: string;
  items: UniqueIdentifier[];
  children?: ReactNode;
}): ReactElement {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <Card sx={{ ...cardSx, height: '100%', minWidth: 170 }}>
      <CardContent>
        <Typography variant="h2" sx={{ fontSize: 16, mb: 1, color: textPrimary }} noWrap>
          {label} · {items.length}
        </Typography>
        <Box
          ref={setNodeRef}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 0.75,
            minHeight: 180,
            border: `1px dashed ${isOver ? appColors.accent : appColors.cardBorder}`,
            borderRadius: 1,
            padding: 0.75,
            transition: 'border-color 0.15s',
          }}
        >
          {items.length === 0 && (
            <Typography variant="caption" color="text.secondary" sx={{ p: 1 }}>
              Drop players here
            </Typography>
          )}
          <SortableContext items={items} strategy={verticalListSortingStrategy}>
            {children}
          </SortableContext>
        </Box>
      </CardContent>
    </Card>
  );
}
