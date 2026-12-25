import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../../../../layout/Theme';
import { PlayerStatRow } from './PlayerStatRow';
import type { PlayerStat } from './bingoOverviewTypes';

afterEach(cleanup);

const stat: PlayerStat = {
  rsn: 'Zezima',
  teamName: 'Team One',
  tilesCompleted: 2,
  totalPoints: 10,
  lastSeen: null,
  sideAccounts: [],
  rsnStale: true,
  rsnStaleSince: '2026-01-03T12:00:00Z',
};

function renderRow() {
  return render(
    <ThemeProvider>
      <table>
        <tbody>
          <PlayerStatRow stat={stat} />
        </tbody>
      </table>
    </ThemeProvider>,
  );
}

// WCAG 2.1.1 and 1.4.13: the stale flag explains itself in a tooltip, so the
// flag itself must take keyboard focus. An svg icon is not focusable, which
// left the "last verified" date reachable by mouse only.
describe('PlayerStatRow stale RSN flag', () => {
  it('is focusable and describes itself with the tooltip text on focus', async () => {
    renderRow();

    const flag = screen.getByRole('img', { name: 'RSN may have changed' });
    expect(flag.getAttribute('tabindex')).toBe('0');

    act(() => flag.focus());
    fireEvent.focus(flag);

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip.textContent).toContain('last verified on');
    expect(flag.getAttribute('aria-describedby')).toBe(tooltip.id);
  });

  it('adds no focus stop to a player whose RSN is current', () => {
    render(
      <ThemeProvider>
        <table>
          <tbody>
            <PlayerStatRow stat={{ ...stat, rsnStale: false }} />
          </tbody>
        </table>
      </ThemeProvider>,
    );
    expect(document.querySelector('[tabindex]')).toBeNull();
  });
});
