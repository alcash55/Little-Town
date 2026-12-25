import { describe, expect, test } from "bun:test";
import bcrypt from "bcrypt";
import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
} from "../../src/lib/passwordPolicy.js";
import { inviteAcceptSchema } from "../../src/lib/validation.js";
import { recoveryPassword } from "../../src/services/accountRecovery.js";
import { verifyPassword } from "../../src/db/users.js";

const invite = (password: string) =>
  inviteAcceptSchema.safeParse({ username: "member", password });
const messagesOf = (
  result: { success: boolean; error?: { issues: { message: string }[] } }
) => result.error?.issues.map((issue) => issue.message) ?? [];

describe("new password policy", () => {
  test("the shared limits are 12 characters and 72 UTF-8 bytes", () => {
    expect([PASSWORD_MIN_LENGTH, PASSWORD_MAX_BYTES]).toEqual([12, 72]);
  });

  test("invite accept rejects 11 characters and accepts 12", () => {
    const short = invite("a".repeat(11));
    expect(short.success).toBe(false);
    expect(messagesOf(short)).toEqual([
      "Password must be at least 12 characters",
    ]);
    expect(invite("a".repeat(12)).success).toBe(true);
  });

  test("invite accept rejects more than 72 bytes with a clear message", () => {
    expect(invite("a".repeat(72)).success).toBe(true);
    const long = invite("a".repeat(73));
    expect(long.success).toBe(false);
    expect(messagesOf(long)).toEqual([
      "Password must be 72 bytes or fewer (accented letters and emoji count as more than one)",
    ]);
    // 36 two-byte characters is exactly 72 bytes; 37 is 74.
    expect(invite("é".repeat(36)).success).toBe(true);
    expect(invite("é".repeat(37)).success).toBe(false);
  });

  test("recovery uses the same rule as invite accept", () => {
    expect(recoveryPassword.safeParse("a".repeat(11)).success).toBe(false);
    expect(recoveryPassword.safeParse("a".repeat(12)).success).toBe(true);
    expect(recoveryPassword.safeParse("a".repeat(73)).success).toBe(false);
    expect(recoveryPassword.safeParse("é".repeat(37)).success).toBe(false);
  });

  test("login verification does not enforce the minimum", async () => {
    const hash = await bcrypt.hash("short8ch", 4);
    expect(await verifyPassword("short8ch", hash)).toBe(true);
  });
});
