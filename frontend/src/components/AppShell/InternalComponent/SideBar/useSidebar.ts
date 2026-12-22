import { useContext } from 'react';
import { SidebarContext } from './SidebarContext';
import type { SidebarContextValue } from './SidebarContext';

export function useSidebar(): SidebarContextValue {
  const { loading, sidebar } = useContext(SidebarContext);
  return { loading, sidebar };
}
