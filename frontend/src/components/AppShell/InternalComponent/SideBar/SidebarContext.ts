import { createContext } from 'react';
import type { SidebarItem } from './sidebarTypes';

export interface SidebarContextValue {
  loading: boolean;
  sidebar: SidebarItem[];
}

export const SidebarContext = createContext<SidebarContextValue>({
  loading: false,
  sidebar: [],
});
