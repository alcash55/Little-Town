export type InviteRole = 'user' | 'admin' | 'moderator';
export type InvalidReason = 'expired' | 'used' | 'revoked' | 'unknown';
export type CheckState = 'checking' | 'valid' | 'invalid' | 'checkFailed';

export interface InviteSubmission {
  username: string;
  password: string;
  nickname: string;
}
