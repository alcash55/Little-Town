import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { JsonValue } from '../../../utils/JsonValue';
import InviteAccept from './InviteAccept';

vi.mock('../../LoginModal/useLoginModal', () => ({
  useLoginModal: () => ({ openLogin: () => undefined, completeSession: () => undefined }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.title = 'Little Town';
});

const json = (status: number, body: JsonValue) => new Response(JSON.stringify(body), { status });
const page = () =>
  render(
    <MemoryRouter initialEntries={['/invite/fixture']}>
      <Routes>
        <Route path="invite/:token" element={<InviteAccept />} />
      </Routes>
    </MemoryRouter>,
  );
// Shapes match routes/invites.ts and the 23505 branch of middleware/errorHandler.ts.
const stub = (accept: Response) =>
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async (url: string) =>
      url.endsWith('/accept') ? accept.clone() : json(200, { valid: true, role: 'user' }),
    ),
  );
const fill = async () => {
  fireEvent.change(await screen.findByLabelText(/^Username/), { target: { value: 'member' } });
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'correct horse battery staple' } });
};

describe('invite accept, accessibility', () => {
  it('ties a taken-username rejection to the username field', async () => {
    stub(json(400, { success: false, error: 'That username is already taken.', code: 'DUPLICATE_KEY' }));
    page();
    await fill();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    const alert = await screen.findByRole('alert');
    const username = screen.getByLabelText(/^Username/);
    expect(username.getAttribute('aria-invalid')).toBe('true');
    const ids = (username.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids.some((id) => document.getElementById(id) === alert)).toBe(true);
    // The hint stays in the description next to the error.
    expect(ids).toContain('invite-username-helper-text');
    expect(screen.getByLabelText(/^Password/).getAttribute('aria-invalid')).toBe('false');
  });

  it('ties a short-password rejection to the password field', async () => {
    stub(json(400, { success: false, error: 'Password must be at least 12 characters' }));
    page();
    await fill();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    const alert = await screen.findByRole('alert');
    const password = screen.getByLabelText(/^Password/);
    expect(password.getAttribute('aria-invalid')).toBe('true');
    const ids = (password.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids.some((id) => document.getElementById(id) === alert)).toBe(true);
    expect(screen.getByLabelText(/^Username/).getAttribute('aria-invalid')).toBe('false');
  });

  it('leaves both fields valid when the failure is not about a field', async () => {
    stub(json(500, { success: false, error: 'Something went wrong. Please try again.' }));
    page();
    await fill();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('alert');
    expect(screen.getByLabelText(/^Username/).getAttribute('aria-invalid')).toBe('false');
    expect(screen.getByLabelText(/^Password/).getAttribute('aria-invalid')).toBe('false');
  });

  it('keeps focus on the submit button while the account is being created', async () => {
    let release: (response: Response) => void = () => undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) =>
        url.endsWith('/accept')
          ? new Promise<Response>((resolve) => (release = resolve))
          : Promise.resolve(json(200, { valid: true, role: 'user' })),
      ),
    );
    page();
    await fill();
    const submit = screen.getByRole('button', { name: 'Create account' });
    submit.focus();
    fireEvent.click(submit);
    const busy = await screen.findByRole('button', { name: /Creating account/ });
    // A natively disabled button drops focus to the page in browsers, so the
    // busy state has to use aria-disabled instead.
    expect(busy.hasAttribute('disabled')).toBe(false);
    expect(busy.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(busy);
    release(json(400, { success: false, error: 'That username is already taken.' }));
    await screen.findByRole('alert');
  });

  it('does not submit twice while the first request is running', async () => {
    const fetch = vi.fn().mockImplementation((url: string) =>
      url.endsWith('/accept')
        ? new Promise<Response>(() => undefined)
        : Promise.resolve(json(200, { valid: true, role: 'user' })),
    );
    vi.stubGlobal('fetch', fetch);
    page();
    await fill();
    const submit = screen.getByRole('button', { name: 'Create account' });
    fireEvent.click(submit);
    const form = (await screen.findByRole('button', { name: /Creating account/ })).closest('form');
    if (!form) throw new Error('No form around the submit button');
    fireEvent.submit(form);
    expect(fetch.mock.calls.filter(([url]) => String(url).endsWith('/accept'))).toHaveLength(1);
  });

  it('gives a dead invite a level-one heading and a page title', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(200, { valid: false, reason: 'expired' })));
    page();
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(
      'This invite has expired',
    );
    await waitFor(() => expect(document.title).toBe('This invite has expired | Little Town'));
  });

  it('announces the invite check as a status and titles the page', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => new Promise(() => undefined)));
    page();
    expect((await screen.findByRole('status')).textContent).toMatch(/Checking your invite/);
    expect(document.title).toBe('Checking your invite | Little Town');
  });

  it('titles the form page and names the reveal button without a pressed state', async () => {
    stub(json(400, { success: false, error: 'x' }));
    page();
    await screen.findByLabelText(/^Username/);
    await waitFor(() => expect(document.title).toBe("You're invited! | Little Town"));
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    const hide = screen.getByRole('button', { name: 'Hide password' });
    expect(hide.hasAttribute('aria-pressed')).toBe(false);
  });
});

describe('invite accept, password rules', () => {
  const typePassword = async (value: string) => {
    stub(json(200, { success: true }));
    page();
    fireEvent.change(await screen.findByLabelText(/^Username/), { target: { value: 'member' } });
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value } });
  };
  const createButton = () => screen.getByRole('button', { name: 'Create account' });

  it('states the 12 character minimum and keeps Create account off until it is met', async () => {
    await typePassword('a'.repeat(11));
    expect(screen.getByText(/At least 12 characters/)).toBeTruthy();
    expect(createButton().hasAttribute('disabled')).toBe(true);
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'a'.repeat(12) } });
    expect(createButton().hasAttribute('disabled')).toBe(false);
  });

  it('explains a password over 72 bytes and keeps Create account off', async () => {
    await typePassword('é'.repeat(37));
    expect(screen.getByText(/72 bytes/)).toBeTruthy();
    expect(screen.getByLabelText(/^Password/).getAttribute('aria-invalid')).toBe('true');
    expect(createButton().hasAttribute('disabled')).toBe(true);
  });
});
