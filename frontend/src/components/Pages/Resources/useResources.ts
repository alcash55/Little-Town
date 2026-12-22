import { useMemo } from 'react';
import type { JsonValue } from '../../../utils/JsonValue';
import resourcesManifest from '../../../data/resources.json';
import { groupCategories, type CategoryGroupEntry } from './resourceGrouping';
import { parseResourceManifest } from './parseResourceManifest';
import type { ResourceCategory } from './types';
import { useCategorySelection, type CategorySelection } from './useCategorySelection';
import { useResourceSearch, type ResourceSearch } from './useResourceSearch';

export type { CategoryGroupEntry, FlatSearchResult } from './resourceGrouping';

export interface UseResourcesResult extends CategorySelection, ResourceSearch {
  error: string | null;
  categories: ResourceCategory[];
  groupedCategories: CategoryGroupEntry[];
}

// The manifest is a static import, so it is validated once at module load.
// The round trip hands the parser plain JSON: TypeScript infers `images?:
// undefined` on JSON entries that omit it, which is not assignable to JsonValue.
const RAW_MANIFEST: JsonValue = JSON.parse(JSON.stringify(resourcesManifest));
const MANIFEST = parseResourceManifest(RAW_MANIFEST);
const SORTED_CATEGORIES: ResourceCategory[] = MANIFEST
  ? [...MANIFEST.categories].sort((a, b) => a.order - b.order)
  : [];

/**
 * Data source for the Resource Library: the statically imported
 * `frontend/src/data/resources.json` manifest. Search, category grouping, and
 * image resolution all run off the same DATA CONTRACT shape (types.ts).
 */
export function useResources(): UseResourcesResult {
  const selection = useCategorySelection(SORTED_CATEGORIES);
  const search = useResourceSearch(SORTED_CATEGORIES);
  const groupedCategories = useMemo(() => groupCategories(SORTED_CATEGORIES), []);

  return {
    ...selection,
    ...search,
    error: MANIFEST ? null : 'Failed to load resources.',
    categories: SORTED_CATEGORIES,
    groupedCategories,
  };
}
