import { arrayMove } from '@dnd-kit/sortable';
import type { UniqueIdentifier } from '@dnd-kit/core';
import type { DraftItems } from './drafterTypes';

/** The container id for a container key or for an item inside a container. */
export function containerOf(items: DraftItems, id: UniqueIdentifier): string | undefined {
  const key = String(id);
  if (key in items) return key;
  return Object.entries(items).find(([, rsns]) => rsns.includes(key))?.[0];
}

export function cloneItems(items: DraftItems): DraftItems {
  return Object.fromEntries(Object.entries(items).map(([id, rsns]) => [id, [...rsns]]));
}

interface MoveInput {
  items: DraftItems;
  itemId: string;
  from: string;
  to: string;
  /** What the pointer is over: a container id or an item in the target. */
  overId: string;
}

/** Live preview while dragging across containers. */
export function moveAcross(input: MoveInput): DraftItems {
  const { items, itemId, from, to, overId } = input;
  const fromItems = [...(items[from] ?? [])];
  const toItems = [...(items[to] ?? [])];
  const overIndex = overId in items ? toItems.length : toItems.indexOf(overId);
  fromItems.splice(fromItems.indexOf(itemId), 1);
  toItems.splice(overIndex >= 0 ? overIndex : toItems.length, 0, itemId);
  return { ...items, [from]: fromItems, [to]: toItems };
}

/** Drop inside one container: reorder when the position changed. */
export function reorderWithin(input: MoveInput): DraftItems {
  const { items, itemId, to, overId } = input;
  const list = items[to] ?? [];
  const from = list.indexOf(itemId);
  const target = list.indexOf(overId);
  if (from === target) return items;
  return { ...items, [to]: arrayMove(list, from, target) };
}

/** Drop across containers; a no-op if the drag-over preview already moved it. */
export function settleAcross(input: MoveInput): DraftItems {
  const { items, itemId, from, to } = input;
  const fromItems = items[from] ?? [];
  const toItems = items[to] ?? [];
  if (!fromItems.includes(itemId) && toItems.includes(itemId)) return items;
  return {
    ...items,
    [from]: fromItems.filter((i) => i !== itemId),
    [to]: [...toItems, itemId],
  };
}

export type DragMove = Omit<Parameters<typeof moveAcross>[0], 'items'>;

/** Resolves a drag event to its source and target containers, or null when unresolved. */
export function resolveMove(
  items: DraftItems,
  ends: { activeId: UniqueIdentifier; overId: UniqueIdentifier },
): DragMove | null {
  const from = containerOf(items, ends.activeId);
  const to = containerOf(items, ends.overId);
  if (!from || !to) return null;
  return { itemId: String(ends.activeId), from, to, overId: String(ends.overId) };
}

export interface DragOrigin {
  rsn: string;
  container: string;
  index: number;
}

/**
 * Put a dragged player back where the drag began. A container deleted since
 * then sends them to the pool, and a player removed since then stays removed.
 */
export function returnToOrigin(items: DraftItems, origin: DragOrigin): DraftItems {
  const current = containerOf(items, origin.rsn);
  if (!current) return items;
  const target = origin.container in items ? origin.container : 'pool';
  const without = Object.fromEntries(
    Object.entries(items).map(([id, rsns]) => [id, rsns.filter((rsn) => rsn !== origin.rsn)]),
  );
  const list = [...(without[target] ?? [])];
  list.splice(Math.min(origin.index, list.length), 0, origin.rsn);
  return { ...without, [target]: list };
}
