import { expect, it } from 'vitest';
import type { BingoPlayer } from '../TeamDrafter/useTeamDrafter';
import { teamPlayerOptions } from './teamPlayerOptions';

type Teams = Pick<BingoPlayer, 'team_id' | 'formerTeamIds'>;
const player = (id: string, teams: Teams): BingoPlayer => ({
  id,
  rsn: `Rsn ${id}`,
  bingo_id: 'b',
  captain_team_id: null,
  registered_by: 'admin',
  registered_at: '2026-01-01',
  ...teams,
});

it('offers players who left the team, for drops they got before the move', () => {
  const players = [
    player('stayed', { team_id: 'red', formerTeamIds: [] }),
    player('moved', { team_id: 'blue', formerTeamIds: ['red'] }),
    player('other', { team_id: 'blue' }),
    player('back', { team_id: 'red', formerTeamIds: ['red', 'blue'] }),
  ];
  expect(teamPlayerOptions(players, 'red')).toEqual([
    { id: 'stayed', label: 'Rsn stayed' },
    { id: 'moved', label: 'Rsn moved (left the team)' },
    { id: 'back', label: 'Rsn back' },
  ]);
  expect(teamPlayerOptions(players, undefined)).toEqual([]);
});
