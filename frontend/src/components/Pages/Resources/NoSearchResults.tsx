import { Box, Typography } from '@mui/material';
import { textPrimary, textSecondary } from './resourcesStyles';

export function NoSearchResults({ query }: { query: string }): React.JSX.Element {
  return (
    <Box sx={{ py: 6, textAlign: 'center' }}>
      <Typography variant="body1" sx={{ color: textPrimary, fontWeight: 600 }}>
        No results for &ldquo;{query}&rdquo;
      </Typography>
      <Typography variant="body2" sx={{ color: textSecondary, mt: 0.5 }}>
        Try a different term, or clear the search to browse by category.
      </Typography>
    </Box>
  );
}
