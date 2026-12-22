import { Stack, Typography } from '@mui/material';
import { appColors } from '../../../layout/Theme';
import { fmtDate } from './helpers';
import type { MyTeamDataResponse } from './useTeamData';

interface TeamDataSummaryProps {
  data: MyTeamDataResponse | null;
  lastUpdated: Date | null;
}

export function TeamDataSummary({ data, lastUpdated }: TeamDataSummaryProps): React.JSX.Element {
  return (
    <Stack spacing={0.25}>
      {/* teamId === null means the caller isn't linked to a player at all.
          TeamDataRosterNotice owns that state's messaging, so the header
          doesn't also print the placeholder "Unassigned" as a team name. */}
      {data && data.teamId !== null && (
        <Typography variant="body1" sx={{ color: appColors.textPrimary, fontWeight: 600 }}>
          {data.teamName}
        </Typography>
      )}
      {data && (
        <Typography variant="body2" sx={{ color: appColors.textSecondary }}>
          {data.bingoName} · {fmtDate(data.startDate)} → {fmtDate(data.endDate)}
        </Typography>
      )}
      {lastUpdated && (
        <Typography variant="caption" sx={{ color: appColors.mutedText }}>
          Last fetched {fmtDate(lastUpdated.toISOString())}
        </Typography>
      )}
    </Stack>
  );
}
