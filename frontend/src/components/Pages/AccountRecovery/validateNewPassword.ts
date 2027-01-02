import type { InvalidField } from './recoveryTypes';
import { newPasswordProblem } from '../../../utils/passwordPolicy';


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
  const message = newPasswordProblem(password);
  if (message) return { field: 'password', message };
  return null;
}
