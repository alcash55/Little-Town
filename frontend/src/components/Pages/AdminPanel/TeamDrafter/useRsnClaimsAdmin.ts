import { useAdminUsers, type AdminUsersState } from './useAdminUsers';
import { useReassignClaim, type ReassignClaimState } from './useReassignClaim';
import { useReleaseClaim, type ReleaseClaimState } from './useReleaseClaim';
import { useRsnClaims, type RsnClaimsState } from './useRsnClaims';
import { useCallback } from 'react';

export type RsnClaimsAdminState = RsnClaimsState &
  Omit<AdminUsersState, 'loadAdminUsers'> &
  ReleaseClaimState &
  ReassignClaimState;

/** Claims list plus the release and reassign dialogs. */
export function useRsnClaimsAdmin(): RsnClaimsAdminState {
  const claims = useRsnClaims();
  const { adminUsers, loadingAdminUsers, adminUsersError, loadAdminUsers } = useAdminUsers();
  const ensureAdminUsers = useCallback(() => {
    if (adminUsers === null) void loadAdminUsers();
  }, [adminUsers, loadAdminUsers]);
  const release = useReleaseClaim(claims.loadRsnClaims);
  const reassign = useReassignClaim({ reloadClaims: claims.loadRsnClaims, ensureAdminUsers });
  return { ...claims, adminUsers, loadingAdminUsers, adminUsersError, ...release, ...reassign };
}
