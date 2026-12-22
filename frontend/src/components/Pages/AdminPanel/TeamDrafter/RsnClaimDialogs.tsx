import type { ReactElement } from 'react';
import { Autocomplete, TextField, Typography } from '@mui/material';
import { ClaimDialogShell } from './ClaimDialogShell';
import { textPrimary, textSecondary } from './teamDrafterStyles';
import type { AdminUserOption, RsnClaimAdminRow } from './drafterTypes';

// Release / reassign a claimed RSN. Two dialogs, one file: both are small and
// only ever rendered from RsnClaimsTab.

export type ReleaseRsnClaimDialogProps = {
  claim: RsnClaimAdminRow;
  releasing: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
};

/**
 * Release requires an explicit confirmation step: a fat-fingered claim today
 * locks that RSN until someone edits the database by hand, so the "undo" side
 * (release) must not be a single accidental click either.
 */
export function ReleaseRsnClaimDialog(props: ReleaseRsnClaimDialogProps): ReactElement {
  const { claim, releasing, error, onConfirm, onClose } = props;
  return (
    <ClaimDialogShell
      title="Release RSN Claim"
      error={error}
      onClose={onClose}
      confirm={{
        color: 'error',
        label: 'Release Claim',
        busyLabel: 'Releasing…',
        busy: releasing,
        onClick: onConfirm,
      }}
    >
      <Typography variant="body1" sx={{ color: textPrimary, mb: 1 }}>
        Release <strong>{claim.rsn}</strong> from <strong>{claim.username}</strong>?
      </Typography>
      <Typography variant="body2" sx={{ color: textSecondary }}>
        This unlinks the account immediately. {claim.username} will need to re-claim {claim.rsn}{' '}
        from onboarding before they see their team data again, and anyone can claim it in the
        meantime.
      </Typography>
    </ClaimDialogShell>
  );
}

export type ReassignRsnClaimDialogProps = {
  claim: RsnClaimAdminRow;
  users: AdminUserOption[] | null;
  loadingUsers: boolean;
  usersError: string | null;
  selectedUser: AdminUserOption | null;
  onSelectUser: (user: AdminUserOption | null) => void;
  reassigning: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
};

/**
 * Reassign picks a target user from GET /api/admin/users (the same
 * `{ users: [{ id, label, role }] }` contract the impersonation picker uses).
 * The 409 "target already holds a different claim" case is surfaced verbatim:
 * db/rsnClaims.ts's error message already names the conflicting RSN.
 */
export function ReassignRsnClaimDialog(props: ReassignRsnClaimDialogProps): ReactElement {
  const { claim, users, selectedUser, onSelectUser } = props;
  return (
    <ClaimDialogShell
      title="Reassign RSN Claim"
      error={props.error}
      onClose={props.onClose}
      confirm={{
        color: 'success',
        label: 'Reassign Claim',
        busyLabel: 'Reassigning…',
        busy: props.reassigning,
        disabled: !selectedUser,
        onClick: props.onConfirm,
      }}
    >
      <Typography variant="body1" sx={{ color: textPrimary, mb: 2 }}>
        Move <strong>{claim.rsn}</strong>&rsquo;s claim from <strong>{claim.username}</strong> to:
      </Typography>
      <Autocomplete<AdminUserOption>
        options={users ?? []}
        loading={props.loadingUsers}
        loadingText="Loading users…"
        noOptionsText={props.usersError ? 'Unable to load users.' : 'No users found.'}
        getOptionLabel={(option) => option.label}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        value={selectedUser}
        onChange={(_event, value) => onSelectUser(value)}
        renderInput={(params) => (
          <TextField {...params} placeholder="Search users…" size="small" autoFocus />
        )}
      />
    </ClaimDialogShell>
  );
}
