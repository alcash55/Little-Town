import { useCallback, useState } from 'react';
import type { User } from '../LoginModal/useLoginModal';
import type { OnboardingStatus } from './OnboardingStatus';
import { onboardingKey, readRecord, writeRecord } from './onboardingStorage';

type OpenReason = 'auto' | 'manual';

interface GateInput {
  user: User | null;
  authReady: boolean;
  isAdminRoute: boolean;
}

interface OnboardingGate {
  openReason: OpenReason | null;
  showIntro: () => void;
  finish: (status: OnboardingStatus) => void;
}

/**
 * Decides when the first-time wizard opens. Auto-opens once per signed-in
 * user id on their first authenticated visit, and never reopens for a user
 * with a stored completed/skipped record.
 *
 * It never auto-opens over an `/AdminPanel` route. An admin can also be a
 * real player on a team, so gating on the role would drop the first-visit
 * RSN nudge for every admin. Gating on the route keeps it. While on an admin
 * route the user is deliberately not marked as checked, so the wizard still
 * opens the moment that admin lands on a player-facing route.
 *
 * State is adjusted during render rather than in an effect, so a change in
 * user or route settles in one pass without a cascading render.
 */
export function useOnboardingGate({ user, authReady, isAdminRoute }: GateInput): OnboardingGate {
  const [openReason, setOpenReason] = useState<OpenReason | null>(null);
  const [checkedUserId, setCheckedUserId] = useState<string | null>(null);
  const storageKey = user ? onboardingKey(user.id) : null;

  // Logging out closes the wizard: there is no user to key its persistence on.
  if (!user && openReason !== null) setOpenReason(null);

  if (authReady && user && storageKey && checkedUserId !== user.id) {
    if (readRecord(storageKey)) {
      setCheckedUserId(user.id);
    } else if (!isAdminRoute) {
      setCheckedUserId(user.id);
      setOpenReason('auto');
    }
  }

  const finish = useCallback(
    (status: OnboardingStatus) => {
      if (storageKey) writeRecord(storageKey, status);
      setOpenReason(null);
    },
    [storageKey],
  );

  const showIntro = useCallback(() => setOpenReason('manual'), []);

  return { openReason, showIntro, finish };
}
