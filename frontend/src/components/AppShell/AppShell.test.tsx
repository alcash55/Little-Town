import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { Link, MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ThemeProvider } from '../../layout/Theme';
import { AppShell } from './AppShell';
import { AccountRecovery } from '../Pages/AccountRecovery/AccountRecovery';

const session = vi.hoisted(() => {
  const value: { user: { id: string } | null; authReady: boolean } = {
    user: null,
    authReady: true,
  };
  return value;
});
vi.mock('../LoginModal/useLoginModal', () => ({ useLoginModal: () => session }));
vi.mock('./InternalComponent/SideBar/useSidebar', () => ({
  useSidebar: () => ({ loading: false, sidebar: [] }),
}));
vi.mock('./InternalComponent', () => ({ Bar: () => null, SideBar: () => null }));
vi.mock('./InternalComponent/Impersonation', () => ({ ImpersonationBannerHost: () => null }));

function AccountPage() {
  const [loadedFor, setLoadedFor] = useState('Loading');
  useEffect(() => {
    // Stands in for a data request that settles after mount.
    queueMicrotask(() => setLoadedFor(session.user?.id ?? 'Permission denied'));
  }, []);
  return <p>{loadedFor}</p>;
}
function App() {
  return (
    <ThemeProvider>
      <MemoryRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<AccountPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ThemeProvider>
  );
}
afterEach(() => {
  cleanup();
  session.user = null;
  session.authReady = true;
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});
describe('page data after an account change', () => {
  it('reloads a page that loaded anonymously when login succeeds without changing the URL', async () => {
    const view = render(<App />);
    expect(await screen.findByText('Permission denied')).toBeTruthy();
    session.user = { id: 'signed-in-account' };
    view.rerender(<App />);
    expect(await screen.findByText('signed-in-account')).toBeTruthy();
    expect(screen.queryByText('Permission denied')).toBeNull();
  });
  it('clears the previous account page when the account changes or logs out', async () => {
    session.user = { id: 'first-account' };
    const view = render(<App />);
    expect(await screen.findByText('first-account')).toBeTruthy();
    session.user = { id: 'second-account' };
    view.rerender(<App />);
    expect(await screen.findByText('second-account')).toBeTruthy();
    session.user = null;
    view.rerender(<App />);
    await waitFor(() => expect(screen.queryByText('second-account')).toBeNull());
    expect(await screen.findByText('Permission denied')).toBeTruthy();
  });
});

it('preserves a recovery link while restoring an existing session', async () => {
  session.authReady = false;
  window.history.replaceState(null, '', '/recover#token=fixture');
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockImplementation(async () => new Response(JSON.stringify({ data: { state: 'ready' } }))),
  );
  const page = () => (
    <ThemeProvider>
      <MemoryRouter initialEntries={['/recover']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="recover" element={<AccountRecovery />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ThemeProvider>
  );
  const view = render(page());
  // The session lookup resolves after the page's first render.
  await new Promise((resolve) => setTimeout(resolve, 0));
  session.user = { id: 'existing-member' };
  session.authReady = true;
  view.rerender(page());
  expect(await screen.findByLabelText(/^New password/)).toBeTruthy();
  expect(screen.queryByLabelText(/^Email/)).toBeNull();
  expect(window.location.hash).toBe('');
});

it('keeps the reset confirmation when the reset signs the member out', async () => {
  session.user = { id: 'existing-member' };
  window.history.replaceState(null, '', '/recover#token=fixture');
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockImplementation(
        async (url: string) =>
          new Response(
            JSON.stringify({ data: { state: url.endsWith('/consume') ? 'complete' : 'ready' } }),
          ),
      ),
  );
  const page = () => (
    <ThemeProvider>
      <MemoryRouter initialEntries={['/recover']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="recover" element={<AccountRecovery />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ThemeProvider>
  );
  const view = render(page());
  const password = await screen.findByLabelText(/^New password/);
  fireEvent.change(password, { target: { value: 'local reset fixture' } });
  fireEvent.change(screen.getByLabelText(/^Confirm new password/), {
    target: { value: 'local reset fixture' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Set new password' }));
  await screen.findByText(/Your password has changed/);
  session.user = null;
  view.rerender(page());
  expect(screen.getByText(/Your password has changed/)).toBeTruthy();
  expect(screen.queryByLabelText(/^Email/)).toBeNull();
});

describe('focus after a route change', () => {
  const routed = () => (
    <ThemeProvider>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Link to="/next">Go next</Link>} />
            <Route path="next" element={<p>Next page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ThemeProvider>
  );

  it('does not steal focus on first load', () => {
    render(routed());
    expect(document.activeElement).toBe(document.body);
  });

  it('moves focus to the main region when navigation changes the page', async () => {
    render(routed());
    const link = screen.getByRole('link', { name: 'Go next' });
    link.focus();
    fireEvent.click(link);
    await screen.findByText('Next page');
    // The link that held focus is gone, so keyboard and screen reader users
    // would otherwise restart from the top of the document.
    await waitFor(() => expect(document.activeElement?.id).toBe('main-content'));
  });

  // A page that stays mounted across the change (a 404 followed by another 404)
  // leaves the clicked link in the DOM, so "is focus inside main" cannot tell
  // a stale focus from one the page chose.
  describe('when the focused element survives the route change', () => {
    const staying = (extra: React.ReactNode = null, start = '/missing') => (
      <ThemeProvider>
        <MemoryRouter initialEntries={[start]}>
          <Routes>
            <Route element={<AppShell />}>
              <Route
                path="*"
                element={
                  <>
                    <Link to="/elsewhere">Go home</Link>
                    {extra}
                  </>
                }
              />
            </Route>
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    );

    it('moves focus to the main region instead of leaving it on the old link', async () => {
      render(staying());
      const link = screen.getByRole('link', { name: 'Go home' });
      link.focus();
      fireEvent.click(link);
      await waitFor(() => expect(document.activeElement?.id).toBe('main-content'));
    });

    it('keeps a field the new page focused itself', async () => {
      function Field() {
        const { pathname } = useLocation();
        return pathname === '/elsewhere' ? <input aria-label="Search" autoFocus /> : null;
      }
      render(staying(<Field />));
      const link = screen.getByRole('link', { name: 'Go home' });
      link.focus();
      fireEvent.click(link);
      const field = await screen.findByLabelText('Search');
      await waitFor(() => expect(document.activeElement).toBe(field));
    });

    it('keeps focus inside an open dialog', () => {
      function Navigator() {
        const navigate = useNavigate();
        return (
          <button hidden onClick={() => void navigate('/elsewhere')}>
            Redirect
          </button>
        );
      }
      render(
        <ThemeProvider>
          <MemoryRouter initialEntries={['/missing']}>
            <Navigator />
            <Routes>
              <Route element={<AppShell />}>
                <Route path="*" element={<Link to="/elsewhere">Go home</Link>} />
              </Route>
            </Routes>
            <div role="dialog" aria-label="Sign in">
              <button>Dialog button</button>
            </div>
          </MemoryRouter>
        </ThemeProvider>,
      );
      const button = screen.getByRole('button', { name: 'Dialog button' });
      button.focus();
      // A navigation the dialog's user did not ask for, such as a session-expiry redirect.
      fireEvent.click(screen.getByText('Redirect', { selector: 'button' }));
      expect(document.activeElement).toBe(button);
    });

    it('does not move focus for a hash or query change', async () => {
      render(
        <ThemeProvider>
          <MemoryRouter initialEntries={['/missing']}>
            <Routes>
              <Route element={<AppShell />}>
                <Route
                  path="*"
                  element={
                    <>
                      <Link to="/missing?tab=2">Query</Link>
                      <Link to="/missing#section">Hash</Link>
                    </>
                  }
                />
              </Route>
            </Routes>
          </MemoryRouter>
        </ThemeProvider>,
      );
      for (const name of ['Query', 'Hash']) {
        const link = screen.getByRole('link', { name });
        link.focus();
        fireEvent.click(link);
        await Promise.resolve();
        expect(document.activeElement).toBe(link);
      }
    });
  });
});
