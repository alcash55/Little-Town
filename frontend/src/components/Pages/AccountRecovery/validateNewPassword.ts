import type { InvalidField } from './recoveryTypes';

const MIN_LENGTH = 12;
// bcrypt ignores everything past 72 bytes, so longer passwords are rejected.
const MAX_BYTES = 72;

export interface PasswordProblem {
  field: InvalidField;
  message: string;
}

/** Returns the rejected field and message, or null when the password pair is acceptable. */
export function validateNewPassword(
  password: string,
  confirmation: string,
): PasswordProblem | null {
  if (password !== confirmation) {
    return {
      field: 'confirmation',
      message: 'Passwords must match. Enter the same password in both fields.',
    };
  }
  if (password.length < MIN_LENGTH) {
    return { field: 'password', message: 'Use at least 12 characters.' };
  }
  if (new TextEncoder().encode(password).length > MAX_BYTES) {
    return { field: 'password', message: 'This password is too long. Try a shorter password.' };
  }
  return null;
}
