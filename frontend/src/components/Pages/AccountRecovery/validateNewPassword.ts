const MIN_LENGTH = 12;
// bcrypt ignores everything past 72 bytes, so longer passwords are rejected.
const MAX_BYTES = 72;

/** Returns the message to show, or null when the password pair is acceptable. */
export function validateNewPassword(password: string, confirmation: string): string | null {
  if (password !== confirmation) {
    return 'Passwords must match. Enter the same password in both fields.';
  }
  if (password.length < MIN_LENGTH) return 'Use at least 12 characters.';
  if (new TextEncoder().encode(password).length > MAX_BYTES) {
    return 'This password is too long. Try a shorter password.';
  }
  return null;
}
