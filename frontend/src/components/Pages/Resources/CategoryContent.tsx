import { Box, Typography } from '@mui/material';
import SectionGroup from './SectionGroup';
import { textPrimary, textSecondary } from './resourcesStyles';
import type { ResourceCategory } from './types';

export function CategoryContent({
  category,
}: {
  category: ResourceCategory | null;
}): React.JSX.Element {
  if (!category) {
    return (
      <Typography variant="body2" sx={{ color: textSecondary }}>
        No categories available yet.
      </Typography>
    );
  }
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography
        variant="h6"
        component="h2"
        sx={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, color: textPrimary }}
      >
        {category.name}
      </Typography>
      {category.sections.length === 0 && (
        <Typography variant="body2" sx={{ color: textSecondary }}>
          No resources in this category yet.
        </Typography>
      )}
      {category.sections.map((section) => (
        <SectionGroup key={`${category.id}-${section.kind}-${section.title}`} section={section} />
      ))}
    </Box>
  );
}
