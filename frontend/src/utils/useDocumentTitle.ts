import { useEffect } from 'react';
import { clan } from '../config/clan';

/**
 * Sets the tab title to "<page> | <clan>" while the page is mounted (WCAG 2.4.2).
 * The single-page app never reloads, so index.html's static title would
 * otherwise name every page the same.
 */
export function useDocumentTitle(title: string | undefined): void {
  useEffect(() => {
    if (!title) return undefined;
    const previous = document.title;
    document.title = `${title} | ${clan.name}`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
