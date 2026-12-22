import { Box } from '@mui/material';
import type { CategoryGroupEntry } from './resourceGrouping';
import { CategoryGroupSection } from './CategoryGroupSection';
import { navRailSx } from './resourcesStyles';

interface CategoryNavProps {
  groupedCategories: CategoryGroupEntry[];
  selectedCategoryId: string | null;
  onSelect: (categoryId: string) => void;
}

/**
 * Category-first navigation rail (R2.b): pick a boss/activity, see its
 * sections. Vertical grouped list on sm+, horizontal scroll strip on xs so
 * it never eats the whole viewport on mobile.
 */
function CategoryNav({
  groupedCategories,
  selectedCategoryId,
  onSelect,
}: CategoryNavProps): React.JSX.Element {
  return (
    <Box component="nav" aria-label="Boss and activity categories" sx={navRailSx}>
      {groupedCategories.map((entry) => (
        <CategoryGroupSection
          key={entry.group}
          {...entry}
          selectedCategoryId={selectedCategoryId}
          onSelect={onSelect}
        />
      ))}
    </Box>
  );
}

export default CategoryNav;
