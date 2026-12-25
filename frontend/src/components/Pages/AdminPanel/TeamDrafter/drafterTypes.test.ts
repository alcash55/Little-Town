import { describe, expect, it } from 'vitest';
import { mergeUnsavedDraft, type BingoPlayer } from './drafterTypes';

const player = (rsn: string, captainTeamId: string | null = null): BingoPlayer => ({
  id: `id-${rsn}`,
  bingo_id: 'b1',
  team_id: null,
  captain_team_id: captainTeamId,
  rsn,
  registered_by: null,
  registered_at: '2026-01-01',
});

describe('mergeUnsavedDraft', () => {
  it('uses the server location when the dragged player target container is gone', () => {
    const merged = mergeUnsavedDraft({
      saved: { pool: ['Dora'], red: [], green: [] },
      current: { pool: [], red: [], green: ['Dora'] },
      fresh: { pool: ['Dora'], red: [] },
      playerList: [player('Dora')],
    });
    expect(merged).toEqual({ pool: ['Dora'], red: [] });
  });

  it('keeps the user order inside a container and puts captains first', () => {
    const merged = mergeUnsavedDraft({
      saved: { pool: ['A', 'B', 'C'], red: ['Cap'] },
      current: { pool: ['C', 'A', 'B'], red: ['Cap'] },
      fresh: { pool: ['A', 'B', 'C', 'D'], red: ['Cap'] },
      playerList: [player('A'), player('B'), player('C'), player('D'), player('Cap', 'red')],
    });
    expect(merged).toEqual({ pool: ['C', 'A', 'B', 'D'], red: ['Cap'] });
  });
});
