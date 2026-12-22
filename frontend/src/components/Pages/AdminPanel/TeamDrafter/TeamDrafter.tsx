import type { ReactElement } from 'react';
import { Tab, Tabs } from '@mui/material';
import PageLayout from '../../../../layout/PageLayout/PageLayout';
import { useTeamDrafter } from './useTeamDrafter';
import { DrafterSection } from './DrafterSection';
import { PlayerManagementTab } from './PlayerManagementTab';
import { RsnClaimsTab } from './RsnClaimsTab';
import { RsnClaimsTabLabel } from './RsnClaimsTabLabel';
import { teamDrafterTabsSx } from './teamDrafterStyles';

export default function TeamDrafter(): ReactElement {
  const hook = useTeamDrafter();

  return (
    <PageLayout
      title="Team Drafter"
      maxWidth="full"
      contentSx={{ alignItems: 'stretch' }}
      permissionDenied={hook.permissionDenied}
    >
      <Tabs
        aria-label="Team management"
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        value={hook.activeTab}
        onChange={(_, v) => hook.setActiveTab(v)}
        sx={teamDrafterTabsSx}
      >
        <Tab label="Drafter" />
        <Tab label="Player Management" />
        <Tab label={<RsnClaimsTabLabel unclaimedCount={hook.unclaimedPlayers.length} />} />
      </Tabs>
      {hook.activeTab === 0 && <DrafterSection hook={hook} />}
      {hook.activeTab === 1 && <PlayerManagementTab {...hook} />}
      {hook.activeTab === 2 && <RsnClaimsTab {...hook} />}
    </PageLayout>
  );
}
