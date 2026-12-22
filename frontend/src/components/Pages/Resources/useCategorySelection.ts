import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { readHashCategoryId } from './resourceGrouping';
import type { ResourceCategory } from './types';

export interface CategorySelection {
  selectedCategory: ResourceCategory | null;
  selectedCategoryId: string | null;
  selectCategory: (categoryId: string) => void;
}

/**
 * The selected category lives in `/Resources#<category-id>` (ids are stable,
 * see `frontend/src/data/README.md`) so refresh, deep links, and back/forward
 * resolve to the right category. `location.hash` is the single source of
 * truth: the selection is derived on every render, so nothing can desync from
 * the URL. An unknown or absent hash falls back to the first category.
 */
export function useCategorySelection(categories: ResourceCategory[]): CategorySelection {
  const location = useLocation();
  const navigate = useNavigate();

  const selectedCategory = useMemo(() => {
    const hashId = readHashCategoryId(location.hash);
    const fromHash = categories.find((category) => category.id === hashId);
    return fromHash ?? categories.at(0) ?? null;
  }, [categories, location.hash]);

  const selectCategory = useCallback(
    (categoryId: string) => {
      // REPLACE (not push) so clicking through categories doesn't bury the
      // back button under every stop along the way. Going through the
      // router's history wrapper, not a raw `location.hash =` assignment,
      // avoids the browser's native anchor-jump scroll.
      void navigate(
        { pathname: location.pathname, search: location.search, hash: categoryId },
        { replace: true },
      );
    },
    [navigate, location.pathname, location.search],
  );

  return { selectedCategory, selectedCategoryId: selectedCategory?.id ?? null, selectCategory };
}
