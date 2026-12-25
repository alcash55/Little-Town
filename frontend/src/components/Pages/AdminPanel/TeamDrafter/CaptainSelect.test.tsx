import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CaptainSelect } from './CaptainSelect';
import type { BingoPlayer } from './drafterTypes';

afterEach(cleanup);

const player = (rsn: string, captainTeamId: string | null): BingoPlayer => ({
  id: `id-${rsn}`,
  bingo_id: 'b1',
  team_id: captainTeamId,
  captain_team_id: captainTeamId,
  rsn,
  registered_by: null,
  registered_at: '2026-01-01',
});

describe('captain dropdown', () => {
  it('is named after its player, so the rows can be told apart', () => {
    for (const row of [player('Bob', 'red'), player('Dora', null)]) {
      render(
        <CaptainSelect
          player={row}
          teams={[{ id: 'red', name: 'Red', sortOrder: 0 }]}
          teamNameById={{ red: 'Red' }}
          captainUpdatingRsn={null}
          onSetPlayerCaptain={() => undefined}
        />,
      );
    }
    expect(screen.getByRole('combobox', { name: 'Captain for Bob' }).textContent).toBe('Red');
    expect(screen.getByRole('combobox', { name: 'Captain for Dora' })).toBeTruthy();
  });
});
