import { Box, Button } from '@mui/material';
import { accent, subtleBorder } from './resourcesStyles';
import ResourceItemCard from './ResourceItemCard';
import type { VisibleGroup } from './resourceGrouping';

interface SearchResultGroupSectionProps extends VisibleGroup {
  onJumpToCategory: (categoryId: string) => void;
}

export function SearchResultGroupSection({
  group,
  visible,
  onJumpToCategory,
}: SearchResultGroupSectionProps): React.JSX.Element {
  return (
    <Box>
      <Button
        onClick={() => onJumpToCategory(group.categoryId)}
        sx={{
          textTransform: 'none',
          color: accent,
          fontWeight: 700,
          px: 0,
          pb: 1,
          mb: 1,
          borderBottom: `1px solid ${subtleBorder}`,
          borderRadius: 0,
          width: '100%',
          justifyContent: 'flex-start',
        }}
      >
        {group.categoryName} ({group.results.length})
      </Button>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
          gap: 1.5,
        }}
      >
        {visible.map(({ item }) => (
          <ResourceItemCard key={item.id} item={item} />
        ))}
      </Box>
    </Box>
  );
}
