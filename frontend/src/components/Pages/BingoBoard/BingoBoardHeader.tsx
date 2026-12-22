import { Box, Typography } from '@mui/material';
import { useLoginModal } from '../../LoginModal/useLoginModal';
import { BingoBoardProgress } from './BingoBoardProgress';
import type { BingoBoardInfo, BingoBoardTeam } from './useBingoBoard';

export interface BingoBoardHeaderProps {
  bingo: BingoBoardInfo;
  myTeam: BingoBoardTeam | null;
  completedCount: number;
  totalCount: number;
}

function boardCaption(myTeam: BingoBoardTeam | null, signedIn: boolean): string {
  if (myTeam) return `${myTeam.name} · Checked tiles are completed by your team.`;
  if (signedIn) return 'No team assigned yet. Explore the board while you wait for the draft.';
  return "Viewing as a guest. Log in to highlight your team's progress.";
}

export function BingoBoardHeader({
  bingo,
  myTeam,
  completedCount,
  totalCount,
}: BingoBoardHeaderProps): React.JSX.Element {
  const { user } = useLoginModal();
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        flexWrap: 'wrap',
        borderBottom: 1,
        borderColor: 'divider',
        pb: 1.5,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ fontSize: 10, lineHeight: 1.5 }}
        >
          Bingo board
        </Typography>
        <Typography
          component="h1"
          variant="h2"
          sx={{ fontSize: { xs: 22, sm: 26 }, overflowWrap: 'anywhere' }}
        >
          {bingo.name}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {boardCaption(myTeam, Boolean(user))}
        </Typography>
      </Box>
      <BingoBoardProgress myTeam={myTeam} completedCount={completedCount} totalCount={totalCount} />
    </Box>
  );
}
