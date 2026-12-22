import { useCallback, useState } from 'react';
import { sendClaimRequest } from './rsnClaimsApi';
import type { RsnClaimAdminRow } from './drafterTypes';

export interface ReleaseClaimState {
  releaseClaimTarget: RsnClaimAdminRow | null;
  releasingClaim: boolean;
  releaseClaimError: string | null;
  openReleaseClaimDialog: (claim: RsnClaimAdminRow) => void;
  closeReleaseClaimDialog: () => void;
  confirmReleaseClaim: () => Promise<void>;
}

/**
 * DELETE /api/admin/rsn-claims/:rsnNormalized. 200 -> { released: true };
 * 404 means the claim was already gone.
 */
export function useReleaseClaim(reloadClaims: () => Promise<void>): ReleaseClaimState {
  const [releaseClaimTarget, setReleaseClaimTarget] = useState<RsnClaimAdminRow | null>(null);
  const [releasingClaim, setReleasingClaim] = useState(false);
  const [releaseClaimError, setReleaseClaimError] = useState<string | null>(null);

  const openReleaseClaimDialog = useCallback((claim: RsnClaimAdminRow) => {
    setReleaseClaimTarget(claim);
    setReleaseClaimError(null);
  }, []);

  const closeReleaseClaimDialog = useCallback(() => {
    setReleaseClaimTarget(null);
    setReleaseClaimError(null);
  }, []);

  const confirmReleaseClaim = useCallback(async (): Promise<void> => {
    if (!releaseClaimTarget) return;
    setReleasingClaim(true);
    setReleaseClaimError(null);
    const message = await sendClaimRequest({
      rsnNormalized: releaseClaimTarget.rsnNormalized,
      init: { method: 'DELETE' },
      fallback: 'Failed to release claim',
    });
    if (message === null) {
      setReleaseClaimTarget(null);
      await reloadClaims();
    } else {
      setReleaseClaimError(message);
    }
    setReleasingClaim(false);
  }, [releaseClaimTarget, reloadClaims]);

  return {
    releaseClaimTarget,
    releasingClaim,
    releaseClaimError,
    openReleaseClaimDialog,
    closeReleaseClaimDialog,
    confirmReleaseClaim,
  };
}
