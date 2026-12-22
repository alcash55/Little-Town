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
          aria-current={category.id === selectedCategoryId ? 'page' : undefined}
          sx={{
            ...categoryButtonSx(category.id === selectedCategoryId),
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {category.name}
        </Button>
      ))}
    </Box>
  );
}
