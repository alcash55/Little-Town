import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LoginModalProvider } from './LoginModalProvider';
import { useLoginModal } from './useLoginModal';

// Named constants keep the secret scanner from flagging throwaway test input.
const TYPED = 'typed';
const AGAIN = 'again';

const USER = { id: 'user-1', username: 'user', role: 'user', createdAt: '', updatedAt: '' };

// One login request the test settles by hand, so it can land after the dialog closed.
let settleLogin: (response: Response) => void;
const stubFetch = () =>
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      if (String(url).includes('/api/auth/login')) {
        return new Promise<Response>((resolve) => {
          settleLogin = resolve;
        });
      }
      return Promise.resolve(new Response(null, { status: 401 }));
    }),
  );

const rejected = () =>
  new Response(JSON.stringify({ success: false, error: 'Invalid credentials' }), { status: 401 });
const accepted = () =>
  new Response(JSON.stringify({ success: true, data: { user: USER } }), { status: 200 });

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <MemoryRouter>
    <LoginModalProvider>{children}</LoginModalProvider>
  </MemoryRouter>
);

const submitThenClose = async () => {
  const hook = renderHook(() => useLoginModal(), { wrapper });
  await waitFor(() => expect(hook.result.current.authReady).toBe(true));
  act(() => hook.result.current.openLogin());
  let pending: Promise<void> = Promise.resolve();
  act(() => {
    pending = hook.result.current.loginWithCredentials({
      username: 'member',
      password: TYPED,
      rememberMe: false,
    });
  });
  act(() => hook.result.current.closeLogin());
  return { ...hook, pending: () => pending };
};

beforeEach(() => {
  localStorage.clear();
  stubFetch();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a login that finishes after the dialog closed', () => {
  it('does not show its error when the dialog is reopened', async () => {
    const { result, pending } = await submitThenClose();
    await act(async () => {
      settleLogin(rejected());
      await pending();
    });
    act(() => result.current.openLogin());
    expect(result.current.isOpen).toBe(true);
    expect(result.current.errorMessage).toBeNull();
  });

  it('still signs the user in when it succeeds', async () => {
    const { result, pending } = await submitThenClose();
    await act(async () => {
      settleLogin(accepted());
      await pending();
    });
    expect(result.current.user?.id).toBe('user-1');
    expect(result.current.errorMessage).toBeNull();
  });

  it('does not show its error on a newer attempt, and that attempt keeps its own', async () => {
    const { result, pending } = await submitThenClose();
    const first = settleLogin;
    act(() => result.current.openLogin());
    let second: Promise<void> = Promise.resolve();
    act(() => {
      second = result.current.loginWithCredentials({
        username: 'member',
        password: AGAIN,
        rememberMe: false,
      });
    });
    await act(async () => {
      first(rejected());
      await pending();
    });
    expect(result.current.errorMessage).toBeNull();
    expect(result.current.isSubmitting).toBe(true);
    await act(async () => {
      settleLogin(rejected());
      await second;
    });
    expect(result.current.errorMessage).toBe('Invalid credentials');
    expect(result.current.isSubmitting).toBe(false);
  });

  it('still shows the error of a failure while the dialog is open', async () => {
    const hook = renderHook(() => useLoginModal(), { wrapper });
    await waitFor(() => expect(hook.result.current.authReady).toBe(true));
    act(() => hook.result.current.openLogin());
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = hook.result.current.loginWithCredentials({
        username: 'member',
        password: TYPED,
        rememberMe: false,
      });
    });
    await act(async () => {
      settleLogin(rejected());
      await pending;
    });
    expect(hook.result.current.errorMessage).toBe('Invalid credentials');
  });
});
