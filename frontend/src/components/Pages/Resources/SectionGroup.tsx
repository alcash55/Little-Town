import { useId } from 'react';
import { Box, Typography } from '@mui/material';
import { ResourceSection } from './types';
import { textPrimary, subtleBorder } from './resourcesStyles';
import ResourceItemCard from './ResourceItemCard';

interface SectionGroupProps {
  section: ResourceSection;
}

/** One section (e.g. "Guides & videos") within a category, with its items. */
const SectionGroup = ({ section }: SectionGroupProps): React.JSX.Element => {
  // Titles hold spaces and "&", which an IDREF cannot, and two categories can share a title.
  const headingId = useId();
  return (
    <Box component="section" aria-labelledby={headingId}>
      <Typography
        id={headingId}
        variant="h6"
        component="h3"
        sx={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: 16,
          fontWeight: 700,
          color: textPrimary,
          pb: 1,
          mb: 1.5,
          borderBottom: `1px solid ${subtleBorder}`,
        }}
      >
        {section.title}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
          gap: 1.5,
        }}
      >
        {section.items.map((item) => (
          <ResourceItemCard key={item.id} item={item} />
        ))}
      </Box>
    </Box>
  );
};

export default SectionGroup;
