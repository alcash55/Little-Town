import { describe, expect, it } from 'vitest';
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH, newPasswordProblem } from './passwordPolicy';

describe('new password policy', () => {
  it('mirrors the backend limits', () => {
    expect([PASSWORD_MIN_LENGTH, PASSWORD_MAX_BYTES]).toEqual([12, 72]);
  });

  it('rejects 11 characters and accepts 12', () => {
    expect(newPasswordProblem('a'.repeat(11))).toBe('Use at least 12 characters.');
    expect(newPasswordProblem('a'.repeat(12))).toBeNull();
  });

  it('counts UTF-8 bytes, not characters, for the upper limit', () => {
    expect(newPasswordProblem('a'.repeat(72))).toBeNull();
    expect(newPasswordProblem('a'.repeat(73))).toContain('72 bytes');
    expect(newPasswordProblem('é'.repeat(36))).toBeNull();
    expect(newPasswordProblem('é'.repeat(37))).toContain('72 bytes');
  });
});
