import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import LoginModal from './LoginModal';

// #81, WCAG 2.2 AA 1.3.5 (Identify Input Purpose): a password manager can
// only offer the saved credential for these fields when autoComplete
// declares their purpose. DevTools flagged the missing attributes during
// the Sprint 18 accessibility pass.
describe('LoginModal — input purpose (#81)', () => {
  afterEach(cleanup);

  it('declares autoComplete="username" on the identifier field', () => {
    render(<LoginModal open onClose={() => {}} />);
    expect(screen.getByLabelText('Username').getAttribute('autoComplete')).toBe('username');
  });

  it('declares autoComplete="current-password" on the password field, not new-password', () => {
    render(<LoginModal open onClose={() => {}} />);
    expect(screen.getByLabelText('Password').getAttribute('autoComplete')).toBe('current-password');
  });
  it('reveals and hides the password without submitting or replacing the value', () => {
    let submissions = 0;
    render(<LoginModal open onClose={() => {}} onSubmit={() => { submissions++; }} />);
    const password = screen.getByLabelText('Password');
    fireEvent.change(password, { target: { value: 'visibility test value' } });
    expect(password.getAttribute('type')).toBe('password');
    password.focus();
    const show = screen.getByRole('button', { name: 'Show password' });
    fireEvent.mouseDown(show);
    expect(document.activeElement).toBe(password);
    fireEvent.click(show);
    expect(password.getAttribute('type')).toBe('text');
    const hide = screen.getByRole('button', { name: 'Hide password' });
    expect(hide.getAttribute('type')).toBe('button');
    // The name flips between Show and Hide, so a pressed state would contradict it.
    expect(hide.hasAttribute('aria-pressed')).toBe(false);
    expect(screen.getByDisplayValue('visibility test value')).toBe(password);
    fireEvent.click(hide);
    expect(password.getAttribute('type')).toBe('password');
    expect(submissions).toBe(0);
  });

});

describe('LoginModal, errors and focus', () => {
  afterEach(cleanup);

  it('announces a rejected login and ties it to both fields', () => {
    render(<LoginModal open onClose={() => {}} errorMessage="Invalid credentials" />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Invalid credentials');
    for (const name of ['Username', 'Password']) {
      const ids = (screen.getByLabelText(name).getAttribute('aria-describedby') ?? '').split(' ');
      expect(ids.some((id) => document.getElementById(id) === alert)).toBe(true);
    }
  });

  it('marks only the empty field invalid for the missing-field message', () => {
    render(
      <LoginModal
        open
        onClose={() => {}}
        savedUsername="member"
        errorMessage="Please enter both username and password."
      />,
    );
    expect(screen.getByLabelText('Password').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText('Username').getAttribute('aria-invalid')).toBe('false');
  });

  it('does not mark a typed password invalid when the server rejects the pair', () => {
    render(<LoginModal open onClose={() => {}} errorMessage="Invalid credentials" />);
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'typed' } });
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'member' } });
    expect(screen.getByLabelText('Password').getAttribute('aria-invalid')).toBe('false');
    expect(screen.getByLabelText('Username').getAttribute('aria-invalid')).toBe('false');
  });

  it('has no error text or description while there is no error', () => {
    render(<LoginModal open onClose={() => {}} />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByLabelText('Password').hasAttribute('aria-describedby')).toBe(false);
  });

  it('keeps the submit button focusable while a login is running', () => {
    render(<LoginModal open onClose={() => {}} isSubmitting />);
    const submit = screen.getByRole('button', { name: /Logging in/ });
    // Disabling a focused button drops focus to the page, so the busy state
    // uses aria-disabled.
    expect(submit.hasAttribute('disabled')).toBe(false);
    expect(submit.getAttribute('aria-disabled')).toBe('true');
  });

  it('ignores a second submit while a login is running', () => {
    const onSubmit = vi.fn();
    render(<LoginModal open onClose={() => {}} isSubmitting onSubmit={onSubmit} />);
    const form = screen.getByRole('button', { name: /Logging in/ }).closest('form');
    if (!form) throw new Error('No form around the submit button');
    fireEvent.submit(form);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
