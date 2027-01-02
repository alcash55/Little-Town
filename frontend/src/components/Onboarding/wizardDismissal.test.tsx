import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../layout/Theme';
import { fetchWithAuth } from '../../utils/fetchWithAuth';
import { OnboardingProvider } from './OnboardingProvider';
import { useOnboarding } from './useOnboarding';

vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));
vi.mock('../LoginModal/useLoginModal', () => ({
  useLoginModal: () => ({ user: { id: 'user-1', username: 'member' }, authReady: true }),
}));

/** Stands in for the shell: the drawer's trigger is gone once the drawer closes. */
function Shell({ triggerUnmounts }: { triggerUnmounts: boolean }): React.JSX.Element {
  const { showIntro } = useOnboarding();
  const [drawerOpen, setDrawerOpen] = useState(true);
  return (
    <>
      <button aria-controls="sidebar">Toggle sidebar</button>
      {drawerOpen && (
        <button
          onClick={() => {
            if (triggerUnmounts) setDrawerOpen(false);
            showIntro();
          }}
        >
          Show intro
        </button>
      )}
      <main id="main-content" tabIndex={-1} />
    </>
  );
}

const renderShell = (triggerUnmounts = false) =>
  render(
    <ThemeProvider>
      <MemoryRouter>
        <OnboardingProvider>
          <Shell triggerUnmounts={triggerUnmounts} />
        </OnboardingProvider>
      </MemoryRouter>
    </ThemeProvider>,
  );

const wizard = () => screen.findByRole('dialog', { name: /^Welcome to/ });
const savedStatus = () => {
  const raw = localStorage.getItem('onboarding:v1:user-1');
  return raw ? JSON.parse(raw).status : null;
};
const expectClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

beforeEach(() => {
  localStorage.clear();
  vi.mocked(fetchWithAuth).mockImplementation(async (url) =>
    url.endsWith('/onboarding/rsn')
      ? new Response(JSON.stringify({ success: true, data: { rsn: null } }))
      : new Response('{}', { status: 404 }),
  );
});
afterEach(cleanup);

describe('leaving the first-run wizard', () => {
  it('closes with Escape, records the skip and moves focus to the page', async () => {
    renderShell();
    fireEvent.keyDown(await wizard(), { key: 'Escape' });

    await expectClosed();
    expect(savedStatus()).toBe('skipped');
    await waitFor(() => expect(document.activeElement?.id).toBe('main-content'));
  });

  it('closes with Skip setup from the RuneScape name step, where Next is blocked', async () => {
    renderShell();
    await wizard();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Skip setup' }));

    await expectClosed();
    expect(savedStatus()).toBe('skipped');
  });

  it('says what skipping means and how to come back, as the dialog description', async () => {
    renderShell();
    const describedBy = (await wizard()).getAttribute('aria-describedby') ?? '';
    const text = document.getElementById(describedBy)?.textContent;
    expect(text).toContain('Until you link a RuneScape name');
    expect(text).toContain('Show intro');
  });
});

describe('reopening it after a skip', () => {
  beforeEach(() => {
    localStorage.setItem('onboarding:v1:user-1', JSON.stringify({ status: 'skipped', at: '' }));
  });

  it('returns focus to the button that reopened it', async () => {
    renderShell();
    const trigger = screen.getByRole('button', { name: 'Show intro' });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.keyDown(await wizard(), { key: 'Escape' });

    await expectClosed();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it('returns focus to the menu button when the menu holding the trigger has closed', async () => {
    renderShell(true);
    const trigger = screen.getByRole('button', { name: 'Show intro' });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.keyDown(await wizard(), { key: 'Escape' });

    await expectClosed();
    const menuButton = screen.getByRole('button', { name: 'Toggle sidebar' });
    await waitFor(() => expect(document.activeElement).toBe(menuButton));
  });
});
