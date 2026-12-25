import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { User } from '../../../LoginModal/useLoginModal';
import { UserMenu } from './UserMenu';

const chunk = vi.hoisted(() => ({ fails: true }));

vi.mock('../../../LoginModal/useLoginModal', () => ({
  useLoginModal: () => ({ logout: vi.fn() }),
}));
vi.mock('../Impersonation', () => ({
  useImpersonationTarget: () => ({ target: null, activate: vi.fn(), clear: vi.fn() }),
}));
vi.mock('./AccountMenu', () => ({ AccountMenu: () => <button>Account</button> }));
// A rejected dynamic import is what a failed chunk download looks like to React.lazy.
vi.mock('../Impersonation/ImpersonationControl', () => {
  if (chunk.fails) throw new Error('Failed to fetch dynamically imported module');
  return { ImpersonationControl: () => <button>Impersonate a user</button> };
});

afterEach(() => {
  cleanup();
  chunk.fails = true;
  vi.restoreAllMocks();
});

const admin: User = {
  id: 'a1',
  username: 'Admin',
  role: 'admin',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

it('keeps the account menu and offers a retry when the impersonation chunk fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  render(<UserMenu user={admin} />);
  const retry = await screen.findByRole('button', { name: /impersonation.*retry/i });
  expect(screen.getByRole('button', { name: 'Account' })).toBeTruthy();
  chunk.fails = false;
  fireEvent.click(retry);
  await screen.findByRole('button', { name: 'Impersonate a user' });
});
