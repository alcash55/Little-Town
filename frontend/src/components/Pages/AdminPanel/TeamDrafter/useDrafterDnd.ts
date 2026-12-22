import { useCallback, type Dispatch, type SetStateAction } from 'react';
import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type SensorDescriptor,
  type SensorOptions,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { moveAcross, reorderWithin, resolveMove, settleAcross } from './dragHelpers';
import { useDragSnapshot } from './useDragSnapshot';
import { useDrafterCollision } from './useDrafterCollision';
import type { DraftItems } from './drafterTypes';

export interface DrafterDnd {
  sensors: SensorDescriptor<SensorOptions>[];
  collisionDetection: CollisionDetection;
  activeId: UniqueIdentifier | null;
  onDragStart: (event: DragStartEvent) => void;
  onDragOver: (event: DragOverEvent) => void;
  onDragEnd: (event: DragEndEvent) => void;
  onDragCancel: () => void;
}

function useDrafterSensors(): SensorDescriptor<SensorOptions>[] {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

/** Drag-and-drop behavior for the pool + team containers. */
export function useDrafterDnd(
  draftItems: DraftItems,
  setDraftItems: Dispatch<SetStateAction<DraftItems>>,
): DrafterDnd {
  const sensors = useDrafterSensors();
  const { collisionDetection, markMovedToNewContainer } = useDrafterCollision(draftItems);
  const snapshot = useDragSnapshot(draftItems, setDraftItems);
  const { clear } = snapshot;

  const onDragOver = useCallback(
    ({ active, over }: DragOverEvent) => {
      if (!over || String(active.id) in draftItems) return;
      const move = resolveMove(draftItems, { activeId: active.id, overId: over.id });
      if (!move || move.from === move.to) return;
      markMovedToNewContainer();
      setDraftItems((items) => moveAcross({ items, ...move }));
    },
    [draftItems, setDraftItems, markMovedToNewContainer],
  );

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      clear();
      if (!over || String(active.id) in draftItems) return;
      const move = resolveMove(draftItems, { activeId: active.id, overId: over.id });
      if (!move) return;
      const settle = move.from === move.to ? reorderWithin : settleAcross;
      setDraftItems((items) => settle({ items, ...move }));
    },
    [draftItems, setDraftItems, clear],
  );

  return { sensors, collisionDetection, ...snapshot, onDragOver, onDragEnd };
}
