import GppMaybeIcon from '@mui/icons-material/GppMaybe';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import PeopleIcon from '@mui/icons-material/People';
import type { ReactElement } from 'react';
import { ConflictsSection } from './ConflictsSection';
import { DependencyHealthSection } from './DependencyHealthSection';
import { OverviewSection } from './OverviewSection';
import { PlayerStatsTable } from './PlayerStatsTable';
import type { BingoOverviewState } from './useBingoOverview';

export function OverviewDetailSections({ state }: { state: BingoOverviewState }): ReactElement {
  return (
    <>
      <OverviewSection icon={<MonitorHeartIcon />} title="Dependency Health">
        <DependencyHealthSection health={state.health} healthError={state.healthError} />
      </OverviewSection>
      <OverviewSection icon={<GppMaybeIcon />} title="Side-Account Conflicts">
        <ConflictsSection conflicts={state.conflicts} conflictsError={state.conflictsError} />
      </OverviewSection>
      <OverviewSection icon={<PeopleIcon />} title="Player Stats">
        <PlayerStatsTable playerStats={state.playerStats} />
      </OverviewSection>
    </>
  );
}
