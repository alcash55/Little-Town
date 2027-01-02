import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useEffect } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { installServer, type FakeServer } from './drafterTestServer';
import { DrafterSection } from './DrafterSection';
import { useTeamDrafter, type TeamDrafterState } from './useTeamDrafter';

vi.mock('../../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { fetchWithAuth } from '../../../../utils/fetchWithAuth';

let moveTo: TeamDrafterState['setDraftItems'];

function Harness(): React.JSX.Element {
  const state = useTeamDrafter();
  const { setDraftItems } = state;
  // happy-dom has no layout, so a pointer drag cannot find a drop target.
  useEffect(() => {
    moveTo = setDraftItems;
  }, [setDraftItems]);
  return <DrafterSection hook={state} />;
}

const scrolled = vi.fn();

beforeEach(() => {
  vi.mocked(fetchWithAuth).mockReset();
  scrolled.mockReset();
  vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
    scrolled(this.textContent);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function open(): Promise<FakeServer> {
  const server = installServer({
    teams: ['red', 'green'],
    players: [
      { rsn: 'Cap', team: 'red', captain: 'red' },
      { rsn: 'Bob', team: 'red' },
      { rsn: 'Dora', team: 'green' },
    ],
  });
  render(<Harness />);
  await screen.findByRole('button', { name: 'Bob' });
  return server;
}

const isDisabled = (name: string): boolean =>
  screen.getByRole('button', { name }).hasAttribute('disabled');

describe('drafter tab after a failed reload', () => {
  it('shows the error with a working Retry and keeps Submit disabled until it loads', async () => {
    const server = await open();
    server.failTeamsGet = true;
    fireEvent.click(screen.getByRole('button', { name: 'Reset Teams' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, reset teams' }));

    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(screen.getByText(/could not refresh the roster/i)).toBeTruthy();
    expect(isDisabled('Submit Teams')).toBe(true);
    expect(scrolled).toHaveBeenCalledWith(expect.stringMatching(/could not refresh the roster/i));

    server.failTeamsGet = false;
    fireEvent.click(retry);
    await waitFor(() => expect(screen.queryByText(/could not refresh the roster/i)).toBeNull());
  });
});

describe('drafter tab before any bingo exists', () => {
  it('says there is no bingo yet, with no error and nothing to retry', async () => {
    const server = installServer({ teams: [], players: [] });
    server.noBingo = true;
    render(<Harness />);

    expect(await screen.findByText(/No bingo yet/)).toBeTruthy();
    expect(screen.queryByText(/could not refresh the roster/i)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });
});

describe('Reset Teams', () => {
  const deletes = (): number =>
    vi.mocked(fetchWithAuth).mock.calls.filter(([, init]) => init?.method === 'DELETE').length;

  it('changes nothing until the admin confirms', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Teams' }));
    await screen.findByRole('dialog', { name: 'Are you sure?' });
    expect(deletes()).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(deletes()).toBe(0);
  });

  it('resets once after the admin confirms', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Teams' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, reset teams' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(deletes()).toBe(1);
  });
});

describe('while a submit is saving', () => {
  it('disables Reset Teams until the save finishes', async () => {
    const server = await open();
    let finishSave = (): void => undefined;
    server.delay = ({ method }) =>
      method === 'POST' ? new Promise((resolve) => (finishSave = resolve)) : undefined;
    act(() => moveTo({ pool: [], red: ['Cap'], green: ['Dora', 'Bob'] }));
    fireEvent.click(screen.getByRole('button', { name: /(Submit|Update) Teams/ }));

    await screen.findByRole('button', { name: 'Saving…' });
    expect(isDisabled('Reset Teams')).toBe(true);

    act(() => finishSave());
    await screen.findByText('Teams saved successfully!');
    await waitFor(() => expect(isDisabled('Reset Teams')).toBe(false));
  });
});

describe('result of a submit', () => {
  it('scrolls the message into view and leaves focus alone', async () => {
    const server = await open();
    server.draftFailures = ['Bob'];
    act(() => moveTo({ pool: [], red: ['Cap'], green: ['Dora', 'Bob'] }));
    const submit = screen.getByRole('button', { name: /(Submit|Update) Teams/ });
    submit.focus();
    fireEvent.click(submit);

    await screen.findByText(/Could not save the team for Bob/);
    await waitFor(() =>
      expect(scrolled).toHaveBeenLastCalledWith(expect.stringMatching(/team for Bob/)),
    );
    const result = screen.getByText(/Could not save the team for Bob/);
    expect(result.contains(document.activeElement)).toBe(false);
  });
});

describe('captains on the board', () => {
  it('cannot be dragged, and the page says why', async () => {
    await open();
    expect(screen.getByRole('button', { name: 'Cap, captain' }).getAttribute('aria-disabled')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'Bob' }).getAttribute('aria-disabled')).toBe('false');
    expect(screen.getByText(/Captains stay on their team/)).toBeTruthy();
  });

  it('are not announced as something to pick up', async () => {
    await open();
    const captain = screen.getByRole('button', { name: 'Cap, captain' });
    expect(captain.getAttribute('aria-roledescription')).toBeNull();
    expect(captain.getAttribute('aria-describedby')).toBeNull();
    const player = screen.getByRole('button', { name: 'Bob' });
    expect(player.getAttribute('aria-describedby')).not.toBeNull();
  });
});
