import { Stack } from '@mui/material';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { useTeamData } from './useTeamData';
import { useTeamDataFilters } from './useTeamDataFilters';
import { TeamDataBody } from './TeamDataBody';
import { TeamDataControls } from './TeamDataControls';
import { TeamDataNotices, TeamDataRosterNotice } from './TeamDataNotices';
import { TeamDataSummary } from './TeamDataSummary';

function TeamData(): React.JSX.Element {
  const { data, loading, error, lastUpdated, refresh } = useTeamData();
  const filters = useTeamDataFilters(data);
  // A drafted roster has a team and at least one player; every other shape gets a notice.
  const showTable = data !== null && data.teamId !== null && data.players.length > 0;

  return (
    <PageLayout title="My Team" maxWidth="full">
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        sx={{
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          width: '100%',
          gap: 1,
        }}
      >
        <TeamDataSummary data={data} lastUpdated={lastUpdated} />
        <TeamDataControls
          search={filters.search}
          onSearch={filters.setSearch}
          loading={loading}
          onRefresh={refresh}
        />
      </Stack>
      <TeamDataNotices data={data} loading={loading} error={error} />
      {data && !showTable && <TeamDataRosterNotice data={data} />}
      {showTable && <TeamDataBody filters={filters} />}
    </PageLayout>
  );
}

export default TeamData;
