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

/**
 * The three helpers below run inside a state updater, so `items` can be newer
 * than the layout the move was read from: the same move may arrive twice, or
 * a roster reload may have removed the player or team. A move whose player is
 * no longer in its source is stale and leaves the layout alone; acting on it
 * would splice with index -1 and remove a different player.
 */
function isLive({ items, itemId, from, to }: MoveInput): boolean {
  return from in items && to in items && items[from].includes(itemId);
}

/** Live preview while dragging across containers. */
export function moveAcross(input: MoveInput): DraftItems {
  if (!isLive(input)) return input.items;
  const { items, itemId, from, to, overId } = input;
  const fromItems = items[from].filter((i) => i !== itemId);
  const toItems = items[to].filter((i) => i !== itemId);
  const overIndex = overId in items ? toItems.length : toItems.indexOf(overId);
  toItems.splice(overIndex >= 0 ? overIndex : toItems.length, 0, itemId);
  return { ...items, [from]: fromItems, [to]: toItems };
}

/** Drop inside one container: reorder when the position changed. */
export function reorderWithin(input: MoveInput): DraftItems {
  const { items, itemId, to, overId } = input;
  const list = items[to] ?? [];
  const from = list.indexOf(itemId);
  // Dropping on the container itself sends the player to the end.
  const target = overId === to ? list.length - 1 : list.indexOf(overId);
  if (from < 0 || target < 0 || from === target) return items;
  return { ...items, [to]: arrayMove(list, from, target) };
}

/** Drop across containers; a no-op if the drag-over preview already moved it. */
export function settleAcross(input: MoveInput): DraftItems {
  if (!isLive(input)) return input.items;
  const { items, itemId, from, to } = input;
  return {
    ...items,
    [from]: items[from].filter((i) => i !== itemId),
    [to]: [...items[to], itemId],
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
  /** The last-saved layout when the drag began. */
  saved: DraftItems;
}

/**
 * Put a dragged player back where the drag began, or where a roster reload
 * that landed during the drag now has them. An unsaved move made before the
 * drag survives the reload, as it does for every other player, unless the
 * player became a captain: the server only accepts a captain on their own team.
 * A player removed since then stays removed.
 */
export function returnToOrigin(input: {
  items: DraftItems;
  origin: DragOrigin;
  /** The last-saved layout now. */
  saved: DraftItems;
  isCaptain: boolean;
}): DraftItems {
  const { items, origin, saved, isCaptain } = input;
  const { rsn, container } = origin;
  if (!containerOf(items, rsn)) return items;
  const reloaded = origin.saved !== saved;
  const hadUnsavedMove = container !== containerOf(origin.saved, rsn);
  const keepOrigin = !isCaptain && container in items && (!reloaded || hadUnsavedMove);
  const target = keepOrigin ? container : (containerOf(saved, rsn) ?? 'pool');
  const index = keepOrigin ? origin.index : (saved[target] ?? []).indexOf(rsn);
  const without = Object.fromEntries(
    Object.entries(items).map(([id, rsns]) => [id, rsns.filter((other) => other !== rsn)]),
  );
  const list = [...(without[target] ?? [])];
  list.splice(Math.max(index, 0), 0, rsn);
  return { ...without, [target]: list };
}
