import { appColors } from '../../../layout/Theme/appColors';
import { alpha } from '@mui/material/styles';
import { Box, Button, Typography } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import { CopyStatus } from '../../CopyStatus';
import type { RuneliteConfig } from './types';
import { subtleBorder, textPrimary, accent } from './resourcesStyles';
import { RuneliteSummary } from './RuneliteSummary';
import { useCopyFeedback } from './useCopyFeedback';

interface RuneliteCopyControlProps {
  config: RuneliteConfig;
}

/**
 * Compact "copy full JSON to clipboard" control (R2.e). Never renders the
 * full payload inline, so 14 categories' worth of RuneLite blobs don't bloat
 * the layout.
 */
function RuneliteCopyControl({ config }: RuneliteCopyControlProps): React.JSX.Element {
  const { copied, copyError, copy } = useCopyFeedback(config.json);

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        border: `1px solid ${subtleBorder}`,
        borderRadius: 1,
        px: 1.5,
        py: 1,
        bgcolor: 'rgba(0,0,0,0.25)',
      }}
    >
      <RuneliteSummary config={config} />
      <Button
        size="small"
        variant="outlined"
        onClick={() => void copy()}
        aria-label={`Copy ${config.label} RuneLite JSON to clipboard`}
        startIcon={copied ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
        sx={{
          flexShrink: 0,
          color: copied ? accent : textPrimary,
          borderColor: copied ? accent : subtleBorder,
          '&:hover': { borderColor: accent, bgcolor: alpha(appColors.accent, 0.08) },
        }}
      >
        {copied ? 'Copied!' : 'Copy'}
      </Button>
      <CopyStatus message={copied ? `Copied ${config.label} to clipboard` : ''} />
      {copyError && (
        <Typography variant="caption" role="alert" sx={{ color: 'error.light' }}>
          Copy failed
        </Typography>
      )}
    </Box>
  );
}

export default RuneliteCopyControl;
