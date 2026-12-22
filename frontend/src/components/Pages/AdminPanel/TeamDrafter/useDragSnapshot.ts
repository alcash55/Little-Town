import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { DragStartEvent, UniqueIdentifier } from '@dnd-kit/core';
import { cloneItems } from './dragHelpers';
import type { DraftItems } from './drafterTypes';

export interface DragSnapshot {
  activeId: UniqueIdentifier | null;
  onDragStart: (event: DragStartEvent) => void;
  onDragCancel: () => void;
  /** Forget the snapshot once a drag ends normally. */
  clear: () => void;
}

/** Remembers the layout at drag start so a cancelled drag can restore it. */
export function useDragSnapshot(
  draftItems: DraftItems,
  setDraftItems: Dispatch<SetStateAction<DraftItems>>,
): DragSnapshot {
  const snapshot = useRef<DraftItems | null>(null);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);

  const onDragStart = useCallback(
    ({ active }: DragStartEvent) => {
      if (String(active.id) in draftItems) return;
      snapshot.current = cloneItems(draftItems);
      setActiveId(active.id);
    },
    [draftItems],
  );

  const clear = useCallback(() => {
    snapshot.current = null;
    setActiveId(null);
  }, []);

  const onDragCancel = useCallback(() => {
    if (snapshot.current) setDraftItems(snapshot.current);
    clear();
  }, [setDraftItems, clear]);

  return { activeId, onDragStart, onDragCancel, clear };
}
