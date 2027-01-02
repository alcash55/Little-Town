import { Box, Button, Typography } from '@mui/material';
import { categoryButtonSx, groupLabelSx } from './resourcesStyles';
import type { CategoryGroupEntry } from './resourceGrouping';

interface CategoryGroupSectionProps extends CategoryGroupEntry {
  selectedCategoryId: string | null;
  onSelect: (categoryId: string) => void;
}

export function CategoryGroupSection({
  group,
  categories,
  selectedCategoryId,
  onSelect,
}: CategoryGroupSectionProps): React.JSX.Element {
  return (
    <Box
      sx={{ display: 'flex', flexDirection: { xs: 'row', sm: 'column' }, gap: { xs: 1, sm: 0 } }}
    >
      <Typography component="p" sx={{ ...groupLabelSx, display: { xs: 'none', sm: 'block' } }}>
        {group}
      </Typography>
      {categories.map((category) => (
        <Button
          key={category.id}
          type="button"
          disableRipple
          onClick={() => onSelect(category.id)}
          // Browsers leave a half-visible button where it is, which cuts the focus ring
          // at the rail's edge. The margin keeps the ring and the rail padding in view.
          onFocus={(event) =>
            event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
          }
          aria-current={category.id === selectedCategoryId ? 'page' : undefined}
          sx={{
            ...categoryButtonSx(category.id === selectedCategoryId),
            whiteSpace: 'nowrap',
            flexShrink: 0,
            scrollMargin: '8px',
          }}
        >
          {category.name}
        </Button>
      ))}
    </Box>
  );
}
