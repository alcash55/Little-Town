import { useMemo } from 'react';
import type { PropsWithChildren } from 'react';
import { useEffectiveRole } from '../../../../utils/useEffectiveRole';
import { allSidebarItems } from './allSidebarItems';
import { filterSidebarByRole } from './filterSidebarByRole';
import { SidebarContext } from './SidebarContext';
import type { SidebarRole } from './sidebarTypes';

export function SidebarProvider({ children }: PropsWithChildren): React.JSX.Element {
  // Effective role, not the raw session role (TEAM-BRIEF.md Sprint 10, Track
  // C item 3). While a real admin is viewing-as a non-admin, this resolves
  // to the impersonated user's role so admin entries disappear exactly as
  // they would for that user, but Clear/the banner (gated on the REAL role
  // elsewhere) keep working since they don't go through this hook.
  const { role: effectiveRole } = useEffectiveRole();

  // #80: this used to short-circuit to the unfiltered list in local dev
  // (`import.meta.env.DEV`), on the theory that a dev shouldn't need to
  // log in just to see the admin entries. That bypass is what let a
  // logged-out visitor see Admin Panel in the mobile drawer whenever the
  // app ran under `bun run dev`. Filtering has to hold in every mode.
  // `backend/supabase/seed.sql` seeds an admin login (admin/password) for
  // local testing instead.
  const value = useMemo(() => {
    const roleForFilter: SidebarRole = effectiveRole ?? 'public';
    return { loading: false, sidebar: filterSidebarByRole(allSidebarItems, roleForFilter) };
  }, [effectiveRole]);

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}
