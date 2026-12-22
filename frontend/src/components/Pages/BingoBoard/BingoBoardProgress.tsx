import { Button, LinearProgress, Stack, Typography } from '@mui/material';
import LoginIcon from '@mui/icons-material/Login';
import { useLoginModal } from '../../LoginModal/useLoginModal';
import type { BingoBoardTeam } from './useBingoBoard';

interface BingoBoardProgressProps {
  myTeam: BingoBoardTeam | null;
  completedCount: number;
  totalCount: number;
}

/** Team progress bar, or a login prompt for guests. Signed-in users with no team see nothing. */
export function BingoBoardProgress({
  myTeam,
  completedCount,
  totalCount,
}: BingoBoardProgressProps): React.JSX.Element | null {
  const { user, openLogin, prefetchLoginModal } = useLoginModal();
  if (!myTeam) {
    if (user) return null;
    return (
      <Button
        size="small"
        startIcon={<LoginIcon fontSize="small" />}
        onClick={openLogin}
        onMouseEnter={prefetchLoginModal}
      >
        Log in
      </Button>
    );
  }
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return (
    <Stack spacing={0.75} sx={{ width: { xs: '100%', sm: 200 }, flexShrink: 0 }}>
      <Typography variant="caption" color="text.secondary">
        Your progress · {completedCount} / {totalCount}
      </Typography>
      <LinearProgress
        variant="determinate"
        value={pct}
        aria-label={`${myTeam.name} has completed ${completedCount} of ${totalCount} tiles`}
        sx={{ height: 6, borderRadius: 1 }}
      />
    </Stack>
  );
}
