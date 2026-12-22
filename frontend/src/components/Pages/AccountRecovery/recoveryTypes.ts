export type RecoveryState =
  'request' | 'checking' | 'confirmation' | 'ready' | 'expired' | 'used' | 'invalid' | 'complete';

export type RecoveryAction = 'status' | 'consume' | 'request';
