import { useMemo, useState } from 'react';
import { Button, Stack, Typography } from '@mui/material';
import { groupResultsByCategory, takeVisible, type FlatSearchResult } from './resourceGrouping';
import { textPrimary, textSecondary, subtleBorder } from './resourcesStyles';
import { NoSearchResults } from './NoSearchResults';
import { SearchResultGroupSection } from './SearchResultGroupSection';

interface SearchResultsProps {
  results: FlatSearchResult[];
  query: string;
  onJumpToCategory: (categoryId: string) => void;
}

const PAGE_SIZE = 12;

/**
 * Cross-category search results (R2.c), grouped by category with a jump
 * link, revealed a page at a time so a broad query across 14 categories
 * doesn't dump dozens of cards at once.
 */
function SearchResults({
  results,
  query,
  onJumpToCategory,
}: SearchResultsProps): React.JSX.Element {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const grouped = useMemo(() => groupResultsByCategory(results), [results]);

  if (results.length === 0) return <NoSearchResults query={query} />;

  return (
    <Stack spacing={3}>
      <Typography variant="body2" sx={{ color: textSecondary }}>
        {results.length} result{results.length === 1 ? '' : 's'} across {grouped.length} categor
        {grouped.length === 1 ? 'y' : 'ies'} for &ldquo;{query}&rdquo;
      </Typography>
      {takeVisible(grouped, visibleCount).map((entry) => (
        <SearchResultGroupSection
          key={entry.group.categoryId}
          {...entry}
          onJumpToCategory={onJumpToCategory}
        />
      ))}
      {visibleCount < results.length && (
        <Button
          variant="outlined"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          sx={{ alignSelf: 'center', color: textPrimary, borderColor: subtleBorder }}
        >
          Show more ({results.length - visibleCount} remaining)
        </Button>
      )}
    </Stack>
  );
}

export default SearchResults;
