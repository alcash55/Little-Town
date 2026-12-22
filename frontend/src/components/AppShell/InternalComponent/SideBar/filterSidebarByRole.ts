import type { SidebarItem, SidebarRole } from './sidebarTypes';

/**
 * Pure filtering decision behind `SidebarProvider` — split out so the
 * role-gating logic is unit-testable without rendering the provider or
 * mocking `useEffectiveRole`. `role` is the value `useEffectiveRole` (or its
 * `?? 'public'` fallback) resolves to; a top-level item is visible only when
 * its own `roles` list includes it. Children never get filtered
 * individually (see the `roles` doc comment on `SidebarItem` above).
 */
export function filterSidebarByRole(items: SidebarItem[], role: SidebarRole): SidebarItem[] {
  return items.filter((item) => item.roles?.includes(role));
}
