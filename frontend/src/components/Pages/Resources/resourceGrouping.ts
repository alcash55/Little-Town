import type { ResourceCategory, ResourceItem, ResourceSection } from './types';

export interface CategoryGroupEntry {
  group: string;
  categories: ResourceCategory[];
}

export interface FlatSearchResult {
  category: ResourceCategory;
  section: ResourceSection;
  item: ResourceItem;
}

/**
 * Pulls the category id out of a router location hash (`#tob` -> `tob`),
 * tolerating a missing hash or a malformed percent-encoding without
 * throwing.
 */
export function readHashCategoryId(hash: string): string | null {
  const raw = hash.replace(/^#/, '');
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function groupCategories(categories: ResourceCategory[]): CategoryGroupEntry[] {
  const groups = new Map<string, ResourceCategory[]>();
  for (const category of categories) {
    const key = category.group ?? 'Other';
    const list = groups.get(key);
    if (list) {
      list.push(category);
    } else {
      groups.set(key, [category]);
    }
  }
  return Array.from(groups.entries()).map(([group, members]) => ({ group, categories: members }));
}

function matchesQuery(item: ResourceItem, lowerQuery: string): boolean {
  return `${item.title} ${item.description ?? ''}`.toLowerCase().includes(lowerQuery);
}

export function searchCategories(
  categories: ResourceCategory[],
  lowerQuery: string,
): FlatSearchResult[] {
  return categories.flatMap((category) =>
    category.sections.flatMap((section) =>
      section.items
        .filter((item) => matchesQuery(item, lowerQuery))
        .map((item) => ({ category, section, item })),
    ),
  );
}

export interface SearchResultGroup {
  categoryId: string;
  categoryName: string;
  results: FlatSearchResult[];
}

export function groupResultsByCategory(results: FlatSearchResult[]): SearchResultGroup[] {
  const byCategory = new Map<string, SearchResultGroup>();
  for (const result of results) {
    const existing = byCategory.get(result.category.id);
    if (existing) {
      existing.results.push(result);
    } else {
      byCategory.set(result.category.id, {
        categoryId: result.category.id,
        categoryName: result.category.name,
        results: [result],
      });
    }
  }
  return Array.from(byCategory.values());
}

export interface VisibleGroup {
  group: SearchResultGroup;
  visible: FlatSearchResult[];
}

/** Spends a shared budget of `limit` cards across the groups in order, dropping groups once it runs out. */
export function takeVisible(groups: SearchResultGroup[], limit: number): VisibleGroup[] {
  const out: VisibleGroup[] = [];
  let remaining = limit;
  for (const group of groups) {
    if (remaining <= 0) break;
    const visible = group.results.slice(0, remaining);
    remaining -= visible.length;
    out.push({ group, visible });
  }
  return out;
}
