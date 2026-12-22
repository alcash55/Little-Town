import { useMemo, useState } from 'react';
import { searchCategories, type FlatSearchResult } from './resourceGrouping';
import type { ResourceCategory } from './types';

export interface ResourceSearch {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isSearching: boolean;
  searchResults: FlatSearchResult[];
}

export function useResourceSearch(categories: ResourceCategory[]): ResourceSearch {
  const [searchQuery, setSearchQuery] = useState('');
  const lowerQuery = searchQuery.trim().toLowerCase();
  const isSearching = lowerQuery.length > 0;

  const searchResults = useMemo(
    () => (isSearching ? searchCategories(categories, lowerQuery) : []),
    [categories, isSearching, lowerQuery],
  );

  return { searchQuery, setSearchQuery, isSearching, searchResults };
}
