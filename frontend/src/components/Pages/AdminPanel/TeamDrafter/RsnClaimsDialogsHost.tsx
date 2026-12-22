import type { ReactElement } from 'react';
import { ReassignRsnClaimDialog, ReleaseRsnClaimDialog } from './RsnClaimDialogs';
import type { RsnClaimsAdminState } from './useRsnClaimsAdmin';

/** Mounts the release and reassign dialogs while a claim is targeted. */
export function RsnClaimsDialogsHost(props: RsnClaimsAdminState): ReactElement {
  return (
    <>
      {props.releaseClaimTarget && (
        <ReleaseRsnClaimDialog
          claim={props.releaseClaimTarget}
          releasing={props.releasingClaim}
          error={props.releaseClaimError}
          onConfirm={props.confirmReleaseClaim}
          onClose={props.closeReleaseClaimDialog}
        />
      )}
      {props.reassignClaimTarget && (
        <ReassignRsnClaimDialog
          claim={props.reassignClaimTarget}
          users={props.adminUsers}
          loadingUsers={props.loadingAdminUsers}
          usersError={props.adminUsersError}
          selectedUser={props.reassignClaimUser}
          onSelectUser={props.setReassignClaimUser}
          reassigning={props.reassigningClaim}
          error={props.reassignClaimError}
          onConfirm={props.confirmReassignClaim}
          onClose={props.closeReassignClaimDialog}
        />
      )}
    </>
  );
}
