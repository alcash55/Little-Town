import { Stack, Typography } from '@mui/material';
import GridViewIcon from '@mui/icons-material/GridView';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { appColors } from '../../../layout/Theme';
import type { BingoBoardEnded } from './useBingoBoard';

interface BingoBoardEmptyProps {
  /**
   * Set when the most recent bingo just finished, which tells "this bingo
   * ended" apart from "no bingo has ever run". Anonymous-safe: name and end
   * date only, no team data.
   */
  ended: BingoBoardEnded | undefined;
}

function formatEnd(endDate: string): string | null {
  if (!endDate) return null;
  return new Date(endDate).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function EmptyStack({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <PageLayout title="Bingo Board" align="center">
      <Stack
        spacing={1.5}
        sx={{
          alignItems: 'flex-start',
          textAlign: 'left',
          width: '100%',
          py: 4,
          color: appColors.textSecondary,
        }}
      >
        {children}
      </Stack>
    </PageLayout>
  );
}

export function BingoBoardEmpty({ ended }: BingoBoardEmptyProps): React.JSX.Element {
  if (ended) {
    const endedLabel = formatEnd(ended.endDate);
    return (
      <EmptyStack>
        <EmojiEventsIcon sx={{ fontSize: 48, color: appColors.mutedText }} />
        <Typography variant="h6">{ended.name} has ended</Typography>
        {endedLabel && <Typography variant="body2">Scheduled end: {endedLabel}</Typography>}
        <Typography variant="body2" sx={{ color: appColors.textSecondary, maxWidth: 420 }}>
          Check back once the next bingo kicks off.
        </Typography>
      </EmptyStack>
    );
  }

  return (
    <EmptyStack>
      <GridViewIcon sx={{ fontSize: 48, color: appColors.mutedText }} />
      <Typography variant="h6">No active bingo</Typography>
      <Typography variant="body2" sx={{ color: appColors.textSecondary, maxWidth: 420 }}>
        There isn't a bingo running right now. Once an admin starts one, its board will show up
        here.
      </Typography>
    </EmptyStack>
  );
}
