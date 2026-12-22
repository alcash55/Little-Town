import { useCallback, useState } from 'react';
import { sendClaimRequest } from './rsnClaimsApi';
import type { AdminUserOption, RsnClaimAdminRow } from './drafterTypes';

export interface ReassignClaimState {
  reassignClaimTarget: RsnClaimAdminRow | null;
  reassignClaimUser: AdminUserOption | null;
  setReassignClaimUser: (user: AdminUserOption | null) => void;
  reassigningClaim: boolean;
  reassignClaimError: string | null;
  openReassignClaimDialog: (claim: RsnClaimAdminRow) => void;
  closeReassignClaimDialog: () => void;
  confirmReassignClaim: () => Promise<void>;
}

interface ReassignOptions {
  reloadClaims: () => Promise<void>;
  /** Lazy-loads the user picker; called on each open until users are loaded. */
  ensureAdminUsers: () => void;
}

/**
 * PATCH /api/admin/rsn-claims/:rsnNormalized with { userId }. 200 -> { rsn,
 * userId }; 409 when the target user already holds a different claim.
 */
export function useReassignClaim(options: ReassignOptions): ReassignClaimState {
  const { reloadClaims, ensureAdminUsers } = options;
  const [reassignClaimTarget, setReassignClaimTarget] = useState<RsnClaimAdminRow | null>(null);
  const [reassignClaimUser, setReassignClaimUser] = useState<AdminUserOption | null>(null);
  const [reassigningClaim, setReassigningClaim] = useState(false);
  const [reassignClaimError, setReassignClaimError] = useState<string | null>(null);

  const openReassignClaimDialog = useCallback(
    (claim: RsnClaimAdminRow) => {
      setReassignClaimTarget(claim);
      setReassignClaimUser(null);
      setReassignClaimError(null);
      ensureAdminUsers();
    },
    [ensureAdminUsers],
  );

  const closeReassignClaimDialog = useCallback(() => {
    setReassignClaimTarget(null);
    setReassignClaimUser(null);
    setReassignClaimError(null);
  }, []);

  const confirmReassignClaim = useCallback(async (): Promise<void> => {
    if (!reassignClaimTarget || !reassignClaimUser) return;
    setReassigningClaim(true);
    setReassignClaimError(null);
    const message = await sendClaimRequest({
      rsnNormalized: reassignClaimTarget.rsnNormalized,
      init: { method: 'PATCH', body: JSON.stringify({ userId: reassignClaimUser.id }) },
      fallback: 'Failed to reassign claim',
    });
    if (message === null) {
      setReassignClaimTarget(null);
      setReassignClaimUser(null);
      await reloadClaims();
    } else {
      setReassignClaimError(message);
    }
    setReassigningClaim(false);
  }, [reassignClaimTarget, reassignClaimUser, reloadClaims]);

  return {
    reassignClaimTarget,
    reassignClaimUser,
    setReassignClaimUser,
    reassigningClaim,
    reassignClaimError,
    openReassignClaimDialog,
    closeReassignClaimDialog,
    confirmReassignClaim,
  };
}
