import { describe, expect, it } from 'vitest';
import { moveAcross, reorderWithin, settleAcross } from './dragHelpers';
import type { DraftItems } from './drafterTypes';

const layout = (): DraftItems => ({ pool: ['Ada', 'Bea', 'Cal'], red: [] });
const adaToRed = { itemId: 'Ada', from: 'pool', to: 'red', overId: 'red' };

describe('a move computed from an earlier layout', () => {
  it('moveAcross applied twice moves the player once and drops nobody else', () => {
    const once = moveAcross({ items: layout(), ...adaToRed });
    const twice = moveAcross({ items: once, ...adaToRed });
    expect(twice).toEqual({ pool: ['Bea', 'Cal'], red: ['Ada'] });
  });

  it('moveAcross leaves the layout alone when the player was removed meanwhile', () => {
    const items = { pool: ['Bea', 'Cal'], red: [] };
    expect(moveAcross({ items, ...adaToRed })).toEqual(items);
  });

  it('moveAcross does not recreate a team deleted meanwhile', () => {
    const items = { pool: ['Ada', 'Bea'] };
    expect(moveAcross({ items, ...adaToRed })).toEqual(items);
  });

  it('settleAcross does not bring back a player removed meanwhile', () => {
    const items = { pool: ['Bea', 'Cal'], red: [] };
    expect(settleAcross({ items, ...adaToRed })).toEqual(items);
  });

  it('settleAcross leaves a player already in the target where they are', () => {
    const items = { pool: ['Bea', 'Cal'], red: ['Ada'] };
    expect(settleAcross({ items, ...adaToRed })).toEqual(items);
  });

  it('reorderWithin ignores a player no longer in the container', () => {
    const items = { pool: ['Bea', 'Cal'], red: [] };
    const move = { itemId: 'Ada', from: 'pool', to: 'pool', overId: 'Bea' };
    expect(reorderWithin({ items, ...move })).toEqual(items);
  });

  it('reorderWithin ignores a drop target no longer in the container', () => {
    const items = layout();
    const move = { itemId: 'Ada', from: 'pool', to: 'pool', overId: 'Gone' };
    expect(reorderWithin({ items, ...move })).toEqual(items);
  });

  it('reorderWithin still moves a player to the end when dropped on the container', () => {
    const move = { itemId: 'Ada', from: 'pool', to: 'pool', overId: 'pool' };
    expect(reorderWithin({ items: layout(), ...move }).pool).toEqual(['Bea', 'Cal', 'Ada']);
  });
});
