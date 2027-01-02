import { useCallback } from 'react';
import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type SensorDescriptor,
  type SensorOptions,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { moveAcross, reorderWithin, resolveMove, settleAcross } from './dragHelpers';
import { useDragSnapshot, type DraftLayout, type DragSnapshot } from './useDragSnapshot';
import { useDrafterCollision } from './useDrafterCollision';

/** The part of a dnd-kit drag-over or drag-end event the board needs. */
interface DragTarget {
  active: { id: UniqueIdentifier };
  over: { id: UniqueIdentifier } | null;
}

export interface DrafterDnd {
  sensors: SensorDescriptor<SensorOptions>[];
  collisionDetection: CollisionDetection;
  activeId: UniqueIdentifier | null;
  onDragStart: DragSnapshot['onDragStart'];
  onDragOver: (event: DragTarget) => void;
  onDragEnd: (event: DragTarget) => void;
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
export function useDrafterDnd(layout: DraftLayout): DrafterDnd {
  const { draftItems, setDraftItems, captainRsns } = layout;
  const sensors = useDrafterSensors();
  const { collisionDetection, markMovedToNewContainer } = useDrafterCollision(draftItems);
  const snapshot = useDragSnapshot(layout);
  const { clear } = snapshot;

  // Captains cannot be picked up, but a player can become one mid-drag.
  const canMove = useCallback(
    (id: UniqueIdentifier) => !(String(id) in draftItems) && !captainRsns.has(String(id)),
    [draftItems, captainRsns],
  );

  const onDragOver = useCallback(
    ({ active, over }: DragTarget) => {
      if (!over || !canMove(active.id)) return;
      const move = resolveMove(draftItems, { activeId: active.id, overId: over.id });
      if (!move || move.from === move.to) return;
      markMovedToNewContainer();
      setDraftItems((items) => moveAcross({ items, ...move }));
    },
    [draftItems, setDraftItems, canMove, markMovedToNewContainer],
  );

  const onDragEnd = useCallback(
    ({ active, over }: DragTarget) => {
      clear();
      if (!over || !canMove(active.id)) return;
      const move = resolveMove(draftItems, { activeId: active.id, overId: over.id });
      if (!move) return;
      const settle = move.from === move.to ? reorderWithin : settleAcross;
      setDraftItems((items) => settle({ items, ...move }));
    },
    [draftItems, setDraftItems, canMove, clear],
  );

  return { sensors, collisionDetection, ...snapshot, onDragOver, onDragEnd };
}
