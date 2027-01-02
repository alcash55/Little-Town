import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AccountRecovery } from './AccountRecovery';
import { AccountRecoveryAdmin } from '../AdminPanel/UserInvite/AccountRecoveryAdmin';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});
const renderPage = () =>
  render(
    <MemoryRouter>
      <AccountRecovery />
    </MemoryRouter>,
  );
const formOf = (button: HTMLElement): HTMLFormElement => {
  const form = button.closest('form');
  if (!form) throw new Error(`No form around button "${button.textContent}"`);
  return form;
};
const reply = (state: string, status = 200) =>
  new Response(JSON.stringify({ data: { state } }), { status });

describe('account recovery states', () => {
  it('requests a link and shows a confirmation without identifying an account', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 202 }));
    vi.stubGlobal('fetch', fetch);
    renderPage();
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'member@example.test' } });
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Send recovery link' })));
    await screen.findByText(/If an account matches that email/);
    expect(fetch.mock.calls[0][1].credentials).toBe('include');
    expect(fetch.mock.calls[0][1].body).toBe(JSON.stringify({ email: 'member@example.test' }));
  });
  for (const [state, message] of [
    ['expired', 'This recovery link has expired.'],
    ['used', 'This recovery link has already been used.'],
    ['invalid', 'This recovery link is invalid or has been replaced.'],
  ]) {
    it(`shows ${state} and offers a new request`, async () => {
      window.history.replaceState(null, '', '/recover#token=fixture');
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(state)));
      renderPage();
      await screen.findByText(new RegExp(message));
      expect(window.location.hash).toBe('');
      fireEvent.click(screen.getByRole('button', { name: 'Request a new link' }));
      expect(screen.getByLabelText(/^Email/)).toBeTruthy();
    });
  }
  it('checks the link without consuming it, validates matching passwords, then resets', async () => {
    window.history.replaceState(null, '', '/recover#token=fixture');
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(reply('ready'))
      .mockResolvedValueOnce(reply('complete'));
    vi.stubGlobal('fetch', fetch);
    renderPage();
    await screen.findByLabelText(/^New password/);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toMatch(/\/status$/);
    fireEvent.change(screen.getByLabelText(/^New password/), {
      target: { value: 'new secure password' },
    });
    fireEvent.change(screen.getByLabelText(/^Confirm new password/), {
      target: { value: 'does not match' },
    });
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Set new password' })));
    expect(await screen.findByText(/Passwords must match/)).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByLabelText(/^Confirm new password/), {
      target: { value: 'new secure password' },
    });
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Set new password' })));
    await screen.findByText(/Your password has changed/);
    expect(fetch.mock.calls[1][0]).toMatch(/\/consume$/);
    expect(screen.queryByLabelText(/^New password/)).toBeNull();
  });
  it('reveals each password independently without submitting or changing its value', async () => {
    window.history.replaceState(null, '', '/recover#token=fixture');
    const fetch = vi.fn().mockResolvedValue(reply('ready'));
    vi.stubGlobal('fetch', fetch);
    renderPage();
    const password = await screen.findByLabelText(/^New password/);
    const confirmation = screen.getByLabelText(/^Confirm new password/);
    fireEvent.change(password, { target: { value: 'visibility test value' } });
    expect(password.getAttribute('type')).toBe('password');
    expect(confirmation.getAttribute('type')).toBe('password');

    password.focus();
    const show = screen.getByRole('button', { name: 'Show new password' });
    fireEvent.mouseDown(show);
    expect(document.activeElement).toBe(password);
    fireEvent.click(show);
    expect(password.getAttribute('type')).toBe('text');
    expect(confirmation.getAttribute('type')).toBe('password');
    // The name already flips between Show and Hide, so a pressed state on top of it
    // would read as a contradiction ("Hide password, pressed").
    expect(
      screen.getByRole('button', { name: 'Hide new password' }).hasAttribute('aria-pressed'),
    ).toBe(false);
    expect(password.getAttribute('autoComplete')).toBe('new-password');
    expect(screen.getByDisplayValue('visibility test value')).toBe(password);

    fireEvent.click(screen.getByRole('button', { name: 'Show password confirmation' }));
    expect(confirmation.getAttribute('type')).toBe('text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide new password' }));
    expect(password.getAttribute('type')).toBe('password');
    expect(confirmation.getAttribute('type')).toBe('text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password confirmation' }));
    expect(confirmation.getAttribute('type')).toBe('password');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('handles a link consumed by another tab while the password form is open', async () => {
    window.history.replaceState(null, '', '/recover#token=fixture');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(reply('ready')).mockResolvedValueOnce(reply('used', 400)),
    );
    renderPage();
    await screen.findByLabelText(/^New password/);
    for (const label of ['New password', 'Confirm new password'])
      fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), {
        target: { value: 'new secure password' },
      });
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Set new password' })));
    await screen.findByText(/This recovery link has already been used/);
  });
  it('ignores a late answer for a link the user has already replaced', async () => {
    window.history.replaceState(null, '', '/recover#token=link-a');
    let answerA: (response: Response) => void = () => undefined;
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(reply('ready'))
      .mockReturnValueOnce(new Promise<Response>((resolve) => (answerA = resolve)))
      .mockResolvedValueOnce(reply('ready'));
    vi.stubGlobal('fetch', fetch);
    renderPage();
    await screen.findByLabelText(/^New password/);
    for (const label of ['New password', 'Confirm new password'])
      fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), {
        target: { value: 'new secure password' },
      });
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Set new password' })));
    act(() => {
      window.history.pushState(null, '', '/recover#token=link-b');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    await screen.findByLabelText(/^New password/);
    expect(fetch).toHaveBeenCalledTimes(3);
    await act(async () => answerA(reply('used', 400)));
    expect(screen.queryByText(/already been used/)).toBeNull();
    expect(screen.getByLabelText(/^New password/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Set new password' })).toHaveProperty(
      'disabled',
      false,
    );
  });
  it('shows rate limits and transport errors without a success claim', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 429 })));
    renderPage();
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'member@example.test' } });
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Send recovery link' })));
    await screen.findByText(/Too many recovery attempts/);
    expect(screen.queryByText(/If an account matches/)).toBeNull();
  });
  it('checks a link opened in the same tab, including reopening the same link', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(reply('expired'))),
    );
    renderPage();
    for (let i = 0; i < 2; i++) {
      act(() => {
        window.history.pushState(null, '', '/recover#token=same-fixture');
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      });
      await screen.findByText(/This recovery link has expired/);
      expect(window.location.hash).toBe('');
      fireEvent.click(screen.getByRole('button', { name: 'Request a new link' }));
    }
  });
  describe('focus after the form changes', () => {
    it('moves focus to the confirmation instead of dropping it on the page', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 202 })));
      renderPage();
      fireEvent.change(screen.getByLabelText(/^Email/), {
        target: { value: 'member@example.test' },
      });
      screen.getByLabelText(/^Email/).focus();
      fireEvent.submit(formOf(screen.getByRole('button', { name: 'Send recovery link' })));
      const confirmation = await screen.findByText(/If an account matches that email/);
      await waitFor(() => expect(document.activeElement).not.toBe(document.body));
      expect(document.activeElement?.contains(confirmation)).toBe(true);
    });
    it('moves focus to the success message after a reset', async () => {
      window.history.replaceState(null, '', '/recover#token=fixture');
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValueOnce(reply('ready')).mockResolvedValueOnce(reply('complete')),
      );
      renderPage();
      await screen.findByLabelText(/^New password/);
      for (const label of ['New password', 'Confirm new password'])
        fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), {
          target: { value: 'new secure password' },
        });
      screen.getByLabelText(/^Confirm new password/).focus();
      fireEvent.submit(formOf(screen.getByRole('button', { name: 'Set new password' })));
      const success = await screen.findByText(/Your password has changed/);
      await waitFor(() => expect(document.activeElement).not.toBe(document.body));
      expect(document.activeElement?.contains(success)).toBe(true);
    });
    it('focuses the email field after Request a new link', async () => {
      window.history.replaceState(null, '', '/recover#token=fixture');
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply('expired')));
      renderPage();
      fireEvent.click(await screen.findByRole('button', { name: 'Request a new link' }));
      await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/^Email/)));
    });
    it('focuses the new password field when Check link again finds a usable link', async () => {
      window.history.replaceState(null, '', '/recover#token=fixture');
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValueOnce(new Response('{}', { status: 500 }))
          .mockResolvedValueOnce(reply('ready')),
      );
      renderPage();
      const recheck = await screen.findByRole('button', { name: 'Check link again' });
      recheck.focus();
      fireEvent.click(recheck);
      const password = await screen.findByLabelText(/^New password/);
      await waitFor(() => expect(document.activeElement).toBe(password));
    });
    it('puts focus back on the field after a failed request re-enables the form', async () => {
      // Browsers drop focus when the focused field is disabled mid-request; happy-dom does not.
      vi.stubGlobal(
        'fetch',
        vi.fn().mockImplementation(() => {
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
          return Promise.resolve(new Response('{}', { status: 429 }));
        }),
      );
      renderPage();
      const email = screen.getByLabelText(/^Email/);
      fireEvent.change(email, { target: { value: 'member@example.test' } });
      email.focus();
      fireEvent.submit(formOf(screen.getByRole('button', { name: 'Send recovery link' })));
      await screen.findByText(/Too many recovery attempts/);
      await waitFor(() => expect(document.activeElement).toBe(email));
    });
  });
  describe('failures the server did not format', () => {
    const typed = () => {
      fireEvent.change(screen.getByLabelText(/^Email/), {
        target: { value: 'member@example.test' },
      });
      fireEvent.submit(formOf(screen.getByRole('button', { name: 'Send recovery link' })));
    };
    it('explains a network failure in plain words', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
      renderPage();
      typed();
      await screen.findByText(/Could not reach the server/);
      expect(screen.queryByText(/Failed to fetch/)).toBeNull();
    });
    it('explains a gateway page that is not JSON without leaking the parser error', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 })),
      );
      renderPage();
      typed();
      await screen.findByText(/Recovery is unavailable/);
      expect(screen.queryByText(/JSON|Unexpected token|expected pattern/)).toBeNull();
    });
    it('keeps the rate-limit message when the limiter answers without JSON', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('slow down', { status: 429 })));
      renderPage();
      typed();
      await screen.findByText(/Too many recovery attempts/);
    });
    it('names the rate limit when the link check is throttled and lets the member retry', async () => {
      window.history.replaceState(null, '', '/recover#token=fixture');
      const fetch = vi
        .fn()
        .mockResolvedValueOnce(new Response('{}', { status: 429 }))
        .mockResolvedValueOnce(reply('ready'));
      vi.stubGlobal('fetch', fetch);
      renderPage();
      await screen.findByText(/Too many recovery attempts/);
      fireEvent.click(screen.getByRole('button', { name: 'Check link again' }));
      await screen.findByLabelText(/^New password/);
      expect(screen.queryByText(/Too many recovery attempts/)).toBeNull();
      expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ token: 'fixture' });
    });
  });
  describe('errors tied to their fields', () => {
    const openReset = async () => {
      window.history.replaceState(null, '', '/recover#token=fixture');
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply('ready')));
      renderPage();
      await screen.findByLabelText(/^New password/);
    };
    const type = (label: RegExp, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    const submitReset = () =>
      fireEvent.submit(formOf(screen.getByRole('button', { name: 'Set new password' })));

    it('marks the confirmation invalid and described by the mismatch message', async () => {
      await openReset();
      type(/^New password/, 'new secure password');
      type(/^Confirm new password/, 'does not match');
      submitReset();
      const message = await screen.findByText(/Passwords must match/);
      const confirmation = screen.getByLabelText(/^Confirm new password/);
      expect(confirmation.getAttribute('aria-invalid')).toBe('true');
      const describedBy = confirmation.getAttribute('aria-describedby');
      expect(describedBy).toBeTruthy();
      expect(document.getElementById(describedBy ?? '')?.contains(message)).toBe(true);
      expect(screen.getByLabelText(/^New password/).getAttribute('aria-invalid')).toBe('false');
    });
    it('marks the new password invalid when it is too short, and moves focus there', async () => {
      await openReset();
      type(/^New password/, 'short');
      type(/^Confirm new password/, 'short');
      submitReset();
      expect((await screen.findByRole('alert')).textContent).toBe('Use at least 12 characters.');
      const password = screen.getByLabelText(/^New password/);
      expect(password.getAttribute('aria-invalid')).toBe('true');
      expect(password.getAttribute('aria-describedby')).toBeTruthy();
      expect(document.activeElement).toBe(password);
    });
    it('explains a password over 72 bytes and keeps focus on the field', async () => {
      await openReset();
      const tooLong = 'é'.repeat(37);
      type(/^New password/, tooLong);
      type(/^Confirm new password/, tooLong);
      submitReset();
      expect((await screen.findByRole('alert')).textContent).toContain('72 bytes');
      expect(document.activeElement).toBe(screen.getByLabelText(/^New password/));
    });
    it('clears the invalid state on the next submit', async () => {
      await openReset();
      type(/^New password/, 'short');
      type(/^Confirm new password/, 'short');
      submitReset();
      await screen.findByRole('alert');
      type(/^New password/, 'new secure password');
      type(/^Confirm new password/, 'new secure password');
      submitReset();
      await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
      expect(screen.getByLabelText(/^New password/).getAttribute('aria-invalid')).toBe('false');
      expect(screen.getByLabelText(/^New password/).hasAttribute('aria-describedby')).toBe(false);
    });
    it('describes the email field by a request failure without calling the email invalid', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 429 })));
      renderPage();
      fireEvent.change(screen.getByLabelText(/^Email/), {
        target: { value: 'member@example.test' },
      });
      fireEvent.submit(formOf(screen.getByRole('button', { name: 'Send recovery link' })));
      const message = await screen.findByText(/Too many recovery attempts/);
      const email = screen.getByLabelText(/^Email/);
      expect(email.getAttribute('aria-invalid')).toBe('false');
      const describedBy = email.getAttribute('aria-describedby') ?? '';
      expect(document.getElementById(describedBy)?.contains(message)).toBe(true);
    });
  });
  it('requires explicit admin confirmation and dismisses private links', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ data: { url: 'https://example.test/recover#token=fixture' } }),
          ),
        ),
    );
    render(<AccountRecoveryAdmin />);
    const issue = screen.getByRole('button', { name: 'Issue single-use recovery link' });
    expect(issue.hasAttribute('disabled')).toBe(true);
    fireEvent.change(screen.getByLabelText(/^Account username/), { target: { value: 'member' } });
    fireEvent.click(screen.getByRole('checkbox'));
    expect(issue.hasAttribute('disabled')).toBe(false);
    fireEvent.submit(formOf(issue));
    await screen.findByLabelText('Private recovery link');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss private link' }));
    await waitFor(() => expect(screen.queryByLabelText('Private recovery link')).toBeNull());
  });
  it('tells the admin why another admin account cannot get a recovery link', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: 'Cannot issue a recovery link for another admin',
            code: 'RECOVERY_ADMIN_BLOCKED',
          }),
          { status: 403 },
        ),
      ),
    );
    render(<AccountRecoveryAdmin />);
    fireEvent.change(screen.getByLabelText(/^Account username/), { target: { value: 'otheradmin' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.submit(formOf(screen.getByRole('button', { name: 'Issue single-use recovery link' })));
    await screen.findByText(/another admin/);
    expect(screen.queryByText(/Sign in as a real admin/)).toBeNull();
  });
});
