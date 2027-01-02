import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AccountRecovery } from './AccountRecovery';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

it('keeps focus on Check link again when the second check fails too', async () => {
  window.history.replaceState(null, '', '/recover#token=fixture');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));
  render(
    <MemoryRouter>
      <AccountRecovery />
    </MemoryRouter>,
  );
  const first = await screen.findByRole('button', { name: 'Check link again' });
  first.focus();

  fireEvent.click(first);

  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  // Look the button up on every try: the pressed one can still be on screen here.
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Check link again' })),
  );
});
