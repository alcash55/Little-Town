import { Alert, Box } from '@mui/material';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { useResources } from './useResources';
import CategoryNav from './CategoryNav';
import { CategoryContent } from './CategoryContent';
import { ResourceSearchField } from './ResourceSearchField';
import SearchResults from './SearchResults';

/**
 * Resource Library, the OSRS boss/activity resources page (Story R2).
 * Category-first navigation with client-side search, image lightbox, and
 * copy-to-clipboard RuneLite configs.
 */
function Resources(): React.JSX.Element {
  const resources = useResources();
  const { error, selectCategory, setSearchQuery, searchQuery } = resources;

  const handleJumpToCategory = (categoryId: string): void => {
    selectCategory(categoryId);
    setSearchQuery('');
  };

  if (error) {
    return (
      <PageLayout title="Resources" align="center">
        <Alert severity="error" sx={{ width: '100%', maxWidth: 500 }}>
          {error}
        </Alert>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Resources" maxWidth="full">
      <ResourceSearchField value={searchQuery} onChange={setSearchQuery} />
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 2,
          width: '100%',
          alignItems: 'flex-start',
        }}
      >
        <CategoryNav
          groupedCategories={resources.groupedCategories}
          selectedCategoryId={resources.selectedCategoryId}
          onSelect={handleJumpToCategory}
        />
        <Box sx={{ flexGrow: 1, minWidth: 0, width: '100%' }}>
          {resources.isSearching ? (
            <SearchResults
              results={resources.searchResults}
              query={searchQuery.trim()}
              onJumpToCategory={handleJumpToCategory}
            />
          ) : (
            <CategoryContent category={resources.selectedCategory} />
          )}
        </Box>
      </Box>
    </PageLayout>
  );
}

export default Resources;
