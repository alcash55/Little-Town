import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 12;
// bcrypt silently ignores bytes past 72, so a longer password would let a
// different tail log in. Reject it instead of truncating.
export const PASSWORD_MAX_BYTES = 72;

export const PASSWORD_TOO_SHORT_MESSAGE = `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
export const PASSWORD_TOO_LONG_MESSAGE = `Password must be ${PASSWORD_MAX_BYTES} bytes or fewer (accented letters and emoji count as more than one)`;

/**
 * Every place that sets a password uses this schema. Login must not: accounts
 * created under the old 8-character rule still need to sign in.
 */
export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, PASSWORD_TOO_SHORT_MESSAGE)
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= PASSWORD_MAX_BYTES,
    PASSWORD_TOO_LONG_MESSAGE
  );
