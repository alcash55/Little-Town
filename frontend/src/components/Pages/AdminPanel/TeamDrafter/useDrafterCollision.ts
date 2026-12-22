import { useCallback, useEffect, useRef } from 'react';
import {
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import type { DraftItems } from './drafterTypes';

export interface DrafterCollision {
  collisionDetection: CollisionDetection;
  /** Call when a drag-over moved an item to another container. */
  markMovedToNewContainer: () => void;
}

/**
 * Collision detection that keeps the last hit while an item has just moved
 * containers, so the drag target doesn't flicker back.
 */
export function useDrafterCollision(draftItems: DraftItems): DrafterCollision {
  const lastOverId = useRef<UniqueIdentifier | null>(null);
  const recentlyMoved = useRef(false);

  const collisionDetection: CollisionDetection = useCallback((args) => {
    const pointerIntersections = pointerWithin(args);
    const intersections =
      pointerIntersections.length > 0 ? pointerIntersections : rectIntersection(args);
    const overId = getFirstCollision(intersections, 'id');

    if (overId != null) {
      lastOverId.current = overId;
      return [{ id: overId }];
    }
    if (recentlyMoved.current && args.active) lastOverId.current = args.active.id;
    return lastOverId.current ? [{ id: lastOverId.current }] : [];
  }, []);

  useEffect(() => {
    requestAnimationFrame(() => {
      recentlyMoved.current = false;
    });
  }, [draftItems]);

  const markMovedToNewContainer = useCallback(() => {
    recentlyMoved.current = true;
  }, []);

  return { collisionDetection, markMovedToNewContainer };
}
