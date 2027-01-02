import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { UniqueIdentifier } from '@dnd-kit/core';
import { containerOf, returnToOrigin, type DragOrigin } from './dragHelpers';
import type { DraftItems } from './drafterTypes';

/** The board on screen and the layout it was last loaded or saved with. */
export interface DraftLayout {
  draftItems: DraftItems;
  setDraftItems: Dispatch<SetStateAction<DraftItems>>;
  savedDraftItems: DraftItems;
  /** Players the server keeps on the team they captain. */
  captainRsns: Set<string>;
}

export interface DragSnapshot {
  activeId: UniqueIdentifier | null;
  /** Takes the part of a dnd-kit drag-start event it needs. */
  onDragStart: (event: { active: { id: UniqueIdentifier } }) => void;
  onDragCancel: () => void;
  /** Forget the snapshot once a drag ends normally. */
  clear: () => void;
}

/** Remembers where the dragged player started so a cancelled drag can put them back. */
export function useDragSnapshot(layout: DraftLayout): DragSnapshot {
  const { draftItems, setDraftItems, savedDraftItems, captainRsns } = layout;
  // Only the dragged player is restored. Restoring a copy of the whole layout
  // would also undo a roster reload that landed while the drag was in flight.
  const origin = useRef<DragOrigin | null>(null);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);

  const onDragStart = useCallback(
    ({ active }: { active: { id: UniqueIdentifier } }) => {
      if (String(active.id) in draftItems) return;
      const container = containerOf(draftItems, active.id);
      if (!container) return;
      const index = draftItems[container]?.indexOf(String(active.id)) ?? 0;
      origin.current = { rsn: String(active.id), container, index, saved: savedDraftItems };
      setActiveId(active.id);
    },
    [draftItems, savedDraftItems],
  );

  const clear = useCallback(() => {
    origin.current = null;
    setActiveId(null);
  }, []);

  const onDragCancel = useCallback(() => {
    const start = origin.current;
    if (start) {
      const isCaptain = captainRsns.has(start.rsn);
      setDraftItems((items) =>
        returnToOrigin({ items, origin: start, saved: savedDraftItems, isCaptain }),
      );
    }
    clear();
  }, [setDraftItems, savedDraftItems, captainRsns, clear]);

  return { activeId, onDragStart, onDragCancel, clear };
}
