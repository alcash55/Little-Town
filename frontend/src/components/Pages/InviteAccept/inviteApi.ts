import { getApiOrigin } from '../../../utils/getApiOrigin';
import type { User } from '../../LoginModal/useLoginModal';
import type { InvalidReason, InviteRole, InviteSubmission } from './inviteTypes';

/**
 * Public onboarding contract, GET/POST /api/invites/:token[/accept]:
 *
 *   GET  /api/invites/:token          -> { valid, reason?, role? }
 *   POST /api/invites/:token/accept   { username, password, nickname? }
 *                                      -> 201 { success: true, data: { user, expiresAt } }
 *                                         (the JWT itself is set as an httpOnly cookie,
 *                                         never in this body)
 *                                      -> 404/410 { error, code } for a token that's gone bad
 *                                      -> 400 { error, code? } for a rejected username/password
 */
interface ValidateJson {
  valid?: boolean;
  reason?: InvalidReason;
  role?: InviteRole;
}

interface AcceptJson {
  data?: { user: User; expiresAt: string };
  error?: string;
  code?: string;
}

export type CheckResult =
  | { kind: 'valid'; role: InviteRole | null }
  | { kind: 'invalid'; reason: InvalidReason }
  | { kind: 'failed' };

export type AcceptResult =
  | { kind: 'accepted'; user: User }
  | { kind: 'dead'; reason: InvalidReason }
  | { kind: 'rejected'; message: string };

/** Maps the accept endpoint's error codes for a now-dead token back onto the same reason enum GET returns. */
const RACE_CODE_TO_REASON: Record<string, InvalidReason> = {
  INVITE_REVOKED: 'revoked',
  INVITE_USED: 'used',
  INVITE_EXPIRED: 'expired',
  INVITE_NOT_FOUND: 'unknown',
};

function inviteUrl(token: string): string {
  return `${getApiOrigin()}/api/invites/${encodeURIComponent(token)}`;
}

/** Never rejects: a network or HTTP failure becomes `{ kind: 'failed' }`. */
export async function checkInvite(token: string): Promise<CheckResult> {
  try {
    const res = await fetch(inviteUrl(token));
    const json: ValidateJson = await res.json().catch(() => ({}));
    if (!res.ok) return { kind: 'failed' };
    if (json.valid) return { kind: 'valid', role: json.role ?? null };
    return { kind: 'invalid', reason: json.reason ?? 'unknown' };
  } catch {
    return { kind: 'failed' };
  }
}

function classifyAccept(ok: boolean, json: AcceptJson): AcceptResult {
  if (ok && json.data) return { kind: 'accepted', user: json.data.user };
  const raceReason = json.code ? RACE_CODE_TO_REASON[json.code] : undefined;
  // The token died between page load and submit: someone else used it, an
  // admin revoked it, or it expired mid-fill.
  if (raceReason) return { kind: 'dead', reason: raceReason };
  return { kind: 'rejected', message: json.error ?? 'Something went wrong. Please try again.' };
}

function acceptBody({ username, password, nickname }: InviteSubmission): string {
  const trimmed = nickname.trim();
  return JSON.stringify({ username, password, ...(trimmed ? { nickname: trimmed } : {}) });
}

/** Never rejects: a network failure becomes a `rejected` result with a user-facing message. */
export async function acceptInvite(
  token: string,
  submission: InviteSubmission,
): Promise<AcceptResult> {
  try {
    const res = await fetch(`${inviteUrl(token)}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: acceptBody(submission),
    });
    const json: AcceptJson = await res.json().catch(() => ({}));
    return classifyAccept(res.ok, json);
  } catch {
    return {
      kind: 'rejected',
      message: 'Network error. Check your connection and try again.',
    };
  }
}
