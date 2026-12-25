import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../../../layout/Theme';
import { MobilePlayerPanel } from './MobilePlayerPanel';
import type { PlayerRow } from './useTeamData';

afterEach(cleanup);

const player: PlayerRow = {
  rsn: 'Alpha One',
  playerId: 'p1',
  teamId: 't1',
  teamName: 'Team',
  isCaptain: false,
  snapshotTakenAt: null,
  skillDeltas: {},
  activityDeltas: {},
  dropStatus: {},
};

// WCAG 1.3.1: the accordion summary is a heading under the page's h1. MUI
// defaults it to h3, which skips h2.
describe('MobilePlayerPanel', () => {
  it('renders the player summary as an h2', () => {
    render(
      <ThemeProvider>
        <MobilePlayerPanel player={player} tiles={[]} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('heading', { name: /Alpha One/ }).tagName).toBe('H2');
  });

  it('says when the player has left the team', () => {
    render(
      <ThemeProvider>
        <MobilePlayerPanel player={{ ...player, formerMember: true }} tiles={[]} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('heading', { name: /Alpha One/ }).textContent).toContain(
      'Left the team',
    );
  });
});
