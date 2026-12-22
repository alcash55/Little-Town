import type { ReactElement } from 'react';
import { Box } from '@mui/material';
import { SideAccountsDialog } from './SideAccountsDialog';
import { TrackPlayersCard } from './TrackPlayersCard';
import { TrackedPlayersCard } from './TrackedPlayersCard';
import type { TeamDrafterState } from './useTeamDrafter';

export function PlayerManagementTab(props: TeamDrafterState): ReactElement {
  const { sideAccountPlayer } = props;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%' }}>
      <TrackPlayersCard {...props} />
      <TrackedPlayersCard {...props} />
      {sideAccountPlayer && (
        <SideAccountsDialog
          player={sideAccountPlayer}
          sideAccounts={props.sideAccounts}
          loadingSideAccounts={props.loadingSideAccounts}
          newSideRsn={props.newSideRsn}
          setNewSideRsn={props.setNewSideRsn}
          newSideNotes={props.newSideNotes}
          setNewSideNotes={props.setNewSideNotes}
          addingSideAccount={props.addingSideAccount}
          sideAccountError={props.sideAccountError}
          onAdd={props.addSideAccount}
          onRemove={props.removeSideAccount}
          onClose={props.closeSideAccountDialog}
        />
      )}
    </Box>
  );
}
