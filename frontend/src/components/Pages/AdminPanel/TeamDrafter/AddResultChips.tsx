import type { ReactElement } from 'react';
import { Box, Chip } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlined';
import { addResultLabel } from './addResultLabel';
import type { AddResult } from './drafterTypes';

export function AddResultChips({ results }: { results: Record<string, AddResult> }): ReactElement {
  return (
    <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
      {Object.entries(results).map(([rsn, result]) => (
        <Chip
          key={rsn}
          size="small"
          icon={
            result.status === 'error' ? (
              <ErrorOutlineIcon fontSize="small" />
            ) : (
              <CheckCircleOutlineIcon fontSize="small" />
            )
          }
          label={addResultLabel(rsn, result)}
          color={result.status === 'error' ? 'error' : 'success'}
          variant="outlined"
        />
      ))}
    </Box>
  );
}
