export type RecoveryState =
  'request' | 'checking' | 'confirmation' | 'ready' | 'expired' | 'used' | 'invalid' | 'complete';

/** The password input a client-side check rejected. */
export type InvalidField = 'password' | 'confirmation';

/** Id of the error Alert, so fields can point at it with aria-describedby. */
export const RECOVERY_ERROR_ID = 'recovery-error';
export const RECOVERY_FIELD_IDS: Record<InvalidField, string> = {
  password: 'recovery-password',
  confirmation: 'recovery-password-confirmation',
};

export type RecoveryAction = 'status' | 'consume' | 'request';
