import type { ReactNode } from 'react';

/** Includes 'public' (logged-out visitor) on top of the three session roles. */
export type SidebarRole = 'public' | 'user' | 'admin' | 'moderator';

export interface SidebarItem {
  title: string;
  href: string;
  icon: ReactNode;
  /**
   * Roles allowed to see this entry, checked against the effective role
   * (utils/useEffectiveRole.ts — session role, or an active impersonation
   * target's role for a real admin). Only set on top-level entries today —
   * children inherit their parent's gating (e.g. every "Admin Panel" child
   * is implicitly admin-only) and are never filtered individually.
   */
  roles?: SidebarRole[];
  children?: SidebarItem[];
}
