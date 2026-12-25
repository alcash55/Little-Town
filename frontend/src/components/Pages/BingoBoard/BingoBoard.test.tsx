import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../../../layout/Theme';
import BingoBoard from './BingoBoard';

// No `globals: true` in vitest.config.ts — see BingoTile.test.tsx for why
// this manual afterEach(cleanup) is required.
afterEach(() => cleanup());

// The active board reads the signed-in user from the login modal context.
vi.mock('../../LoginModal/useLoginModal', () => ({
  useLoginModal: () => ({ user: null }),
}));

vi.mock('../../../utils/fetchWithAuth', () => ({
  fetchWithAuth: vi.fn(),
}));

import { fetchWithAuth } from '../../../utils/fetchWithAuth';
import type { JsonValue } from '../../../utils/JsonValue';

const mockedFetchWithAuth = vi.mocked(fetchWithAuth);

const jsonResponse = (body: JsonValue) => new Response(JSON.stringify(body), { status: 200 });

const renderBoard = () =>
  render(
    <ThemeProvider>
      <BingoBoard />
    </ThemeProvider>,
  );

beforeEach(() => {
  mockedFetchWithAuth.mockReset();
});

// TEAM-BRIEF.md Sprint 15, Track A item 4 (frozen contract) / Track B item
// 3: GET /api/bingo/board additively returns `{ active: false, ended: {
// name, endDate } }` once the most recent bingo is complete — the public
// board must render this as a distinct "has ended" state, not the generic
// "no active bingo" copy, and without leaking any team data.
describe('BingoBoard — ended state (TEAM-BRIEF.md Sprint 15)', () => {
  it('renders the ended state with the bingo name and end date, not the generic "no active bingo" copy', async () => {
    mockedFetchWithAuth.mockResolvedValue(
      jsonResponse({
        active: false,
        ended: { name: 'Summer Bingo', endDate: '2026-06-30T12:00:00.000Z' },
      }),
    );

    renderBoard();

    expect(await screen.findByText(/summer bingo has ended/i)).toBeTruthy();
    expect(screen.getByText(/^Scheduled end:/)).toBeTruthy();
    expect(screen.queryByText(/no active bingo/i)).toBeNull();
  });

  it('still renders the generic "no active bingo" copy when `ended` is absent (no bingo has ever run)', async () => {
    mockedFetchWithAuth.mockResolvedValue(jsonResponse({ active: false }));

    renderBoard();

    expect(await screen.findByText(/no active bingo/i)).toBeTruthy();
    expect(screen.queryByText(/has ended/i)).toBeNull();
  });
});

// WCAG 2.4.2: the active board has its own h1, so it sets the tab title itself.
describe('BingoBoard document title', () => {
  it('names the page while an active board shows', async () => {
    mockedFetchWithAuth.mockResolvedValue(
      jsonResponse({
        active: true,
        bingo: { id: 'bingo-1', name: 'Test Bingo', boardSize: 25 },
        myTeam: { id: 'team-1', name: 'Team One' },
        tiles: [],
      }),
    );

    renderBoard();

    await screen.findByRole('region', { name: 'Bingo board' });
    expect(document.title).toBe('Bingo Board | Little Town');
  });
});
