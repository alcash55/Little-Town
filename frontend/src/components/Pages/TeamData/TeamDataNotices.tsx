import { Alert, Box, CircularProgress, Typography } from '@mui/material';
import { appColors } from '../../../layout/Theme';
import { UnlinkedAccountCallout } from './UnlinkedAccountCallout';
import type { MyTeamDataResponse } from './useTeamData';

function CenteredNote({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <Typography sx={{ color: appColors.textSecondary, textAlign: 'center', width: '100%', mt: 4 }}>
      {children}
    </Typography>
  );
}

interface TeamDataNoticesProps {
  data: MyTeamDataResponse | null;
  loading: boolean;
  error: string | null;
}

/** Request-level states: failed, first load in flight, or no data at all. */
export function TeamDataNotices({ data, loading, error }: TeamDataNoticesProps): React.JSX.Element {
  return (
    <>
      {error && (
        <Alert severity="error" sx={{ width: '100%' }}>
          {error}
        </Alert>
      )}
      {loading && !data && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6, width: '100%' }}>
          <CircularProgress sx={{ color: appColors.accent }} />
        </Box>
      )}
      {!loading && !error && !data && (
        <CenteredNote>You're not assigned to a team in the active bingo yet.</CenteredNote>
      )}
    </>
  );
}

/**
 * `teamId === null` covers two different causes that resolveMyBingoPlayer()
 * (backend/src/db/players.ts) can both produce: no rsn_claims row for this
 * user (`players: []`), or an RSN that is claimed but whose player row hasn't
 * been drafted onto a team yet (`players` holds exactly the caller's row).
 * Only the first is fixed by the onboarding wizard; the second is on an admin
 * to draft, so it gets its own copy.
 */
export function TeamDataRosterNotice({
  data,
}: {
  data: MyTeamDataResponse;
}): React.JSX.Element | null {
  if (data.teamId === null) {
    return data.players.length === 0 ? (
      <UnlinkedAccountCallout />
    ) : (
      <CenteredNote>
        Your RSN is confirmed, but you haven't been drafted onto a team yet. Check back once an
        admin sets up teams.
      </CenteredNote>
    );
  }
  if (data.players.length > 0) return null;
  return <CenteredNote>{data.teamName} doesn't have any players yet.</CenteredNote>;
}
