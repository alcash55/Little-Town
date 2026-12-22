import type { ReactElement } from 'react';
import { alpha } from '@mui/material/styles';
import { Button, Stack, Typography } from '@mui/material';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { appColors } from '../../../../layout/Theme';
import { DangerZone } from './DangerZone';
import type { LifecycleBingo } from './useBingoLifecycle';

const disabledOutlinedSx = {
  '&.Mui-disabled': {
    color: 'rgba(255,255,255,0.38)',
    borderColor: 'rgba(255,255,255,0.18)',
  },
};

interface Props {
  bingo: LifecycleBingo;
  onEnd: () => void;
  onClone: () => void;
  onDelete: () => void;
}

export function LifecycleActions({ bingo, onEnd, onClone, onDelete }: Props): ReactElement {
  return (
    <>
      <Typography
        variant="h2"
        sx={{ fontSize: 20, color: appColors.textPrimary, textAlign: 'left' }}
      >
        Bingo Lifecycle
      </Typography>
      <Typography variant="body2" sx={{ color: appColors.textSecondary, textAlign: 'left' }}>
        Actions below apply to &quot;{bingo.name}&quot; ({bingo.status ?? 'unknown'}).
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ width: '100%' }}>
        <Button
          variant="outlined"
          color="warning"
          startIcon={<StopCircleOutlinedIcon />}
          disabled={bingo.status !== 'active'}
          onClick={onEnd}
          sx={{ flex: 1, ...disabledOutlinedSx }}
        >
          End Bingo Early
        </Button>
        <Button
          variant="outlined"
          startIcon={<ContentCopyIcon />}
          onClick={onClone}
          sx={{
            flex: 1,
            color: appColors.accent,
            borderColor: appColors.accent,
            '&:hover': {
              borderColor: appColors.accent,
              bgcolor: alpha(appColors.accent, 0.08),
            },
          }}
        >
          Clone Board Into New Draft
        </Button>
      </Stack>

      <DangerZone onDelete={onDelete} />
    </>
  );
}
