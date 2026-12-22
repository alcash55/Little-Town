import { Box, Typography } from '@mui/material';
import type { RuneliteConfig } from './types';
import { textPrimary, textSecondary } from './resourcesStyles';

const KIND_LABELS: Record<RuneliteConfig['kind'], string> = {
  npcMarkers: 'NPC markers',
  tileMarkers: 'Tile markers',
  other: 'RuneLite config',
};

const PREVIEW_LENGTH = 60;

/** Never renders the full payload, only a truncated single-line preview. */
export function RuneliteSummary({ config }: { config: RuneliteConfig }): React.JSX.Element {
  const preview =
    config.json.length > PREVIEW_LENGTH ? `${config.json.slice(0, PREVIEW_LENGTH)}…` : config.json;
  return (
    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
      <Typography variant="caption" sx={{ color: textSecondary, display: 'block' }}>
        RuneLite &middot; {KIND_LABELS[config.kind]}
      </Typography>
      <Typography variant="body2" sx={{ color: textPrimary, fontWeight: 600 }}>
        {config.label}
      </Typography>
      <Typography
        variant="caption"
        component="code"
        sx={{
          color: textSecondary,
          fontFamily: 'monospace',
          display: 'block',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {preview}
      </Typography>
    </Box>
  );
}
