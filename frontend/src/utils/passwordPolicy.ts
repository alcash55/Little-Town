// Mirrors backend/src/lib/passwordPolicy.ts. Sign-in never uses these limits,
// so accounts created under the old 8-character rule can still log in.
export const PASSWORD_MIN_LENGTH = 12;
// bcrypt ignores bytes past 72, so the server rejects longer passwords.
export const PASSWORD_MAX_BYTES = 72;

export const PASSWORD_TOO_SHORT = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
export const PASSWORD_TOO_LONG = `Use ${PASSWORD_MAX_BYTES} bytes or fewer. Accented letters and emoji count as more than one.`;

export function passwordTooLong(password: string): boolean {
  return new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES;
}

/** Returns why a new password is rejected, or null when it is acceptable. */
export function newPasswordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return PASSWORD_TOO_SHORT;
  if (passwordTooLong(password)) return PASSWORD_TOO_LONG;
  return null;
}
