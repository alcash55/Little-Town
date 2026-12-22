import { useCallback, useEffect, useState } from 'react';
import { fetchRsnClaims, type ClaimsOutcome } from './rsnClaimsApi';
import type { RsnClaimAdminRow } from './drafterTypes';

export interface RsnClaimsState {
  rsnClaims: RsnClaimAdminRow[];
  loadingRsnClaims: boolean;
  rsnClaimsError: string | null;
  loadRsnClaims: () => Promise<void>;
}

/** Loads every RSN claim on mount; `loadRsnClaims` reloads on demand. */
export function useRsnClaims(): RsnClaimsState {
  const [rsnClaims, setRsnClaims] = useState<RsnClaimAdminRow[]>([]);
  const [loadingRsnClaims, setLoadingRsnClaims] = useState(true);
  const [rsnClaimsError, setRsnClaimsError] = useState<string | null>(null);

  const apply = useCallback((outcome: ClaimsOutcome) => {
    if (outcome.kind === 'loaded') setRsnClaims(outcome.claims);
    else setRsnClaimsError(outcome.message);
    setLoadingRsnClaims(false);
  }, []);

  const loadRsnClaims = useCallback(async (): Promise<void> => {
    setLoadingRsnClaims(true);
    setRsnClaimsError(null);
    apply(await fetchRsnClaims());
  }, [apply]);

  useEffect(() => {
    void fetchRsnClaims().then(apply);
  }, [apply]);

  return { rsnClaims, loadingRsnClaims, rsnClaimsError, loadRsnClaims };
}
