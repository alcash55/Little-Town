import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LazyImpersonationControl } from './LazyImpersonationControl';

const chunk = vi.hoisted(() => ({ fails: true }));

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

const props = { activeTarget: null, onActivate: vi.fn(), onClear: vi.fn() };

it('keeps focus on the retry button when the retry fails too', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  render(<LazyImpersonationControl {...props} />);
  const retry = await screen.findByRole('button', { name: /impersonation.*retry/i });
  retry.focus();

  fireEvent.click(retry);

  const again = await screen.findByRole('button', { name: /impersonation.*retry/i });
  expect(document.activeElement).toBe(again);
});

// Last: once the mocked module has loaded, vitest serves it from cache to later tests.
it('moves focus to the impersonation button after a retry loads it', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  render(<LazyImpersonationControl {...props} />);
  const retry = await screen.findByRole('button', { name: /impersonation.*retry/i });
  retry.focus();
  chunk.fails = false;

  fireEvent.click(retry);

  const control = await screen.findByRole('button', { name: 'Impersonate a user' });
  expect(document.activeElement).toBe(control);
});
