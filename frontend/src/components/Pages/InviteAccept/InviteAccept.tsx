import { clan } from '../../../config/clan';
import { Typography } from '@mui/material';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { appColors } from '../../../layout/Theme';
import { useLoginModal } from '../../LoginModal/useLoginModal';
import type { InviteRole } from './inviteTypes';
import { InviteCheckFailed, InviteChecking } from './InviteCheckStates';
import { InviteForm } from './InviteForm';
import InviteInvalidState from './InviteInvalidState';
import { useInviteAccept } from './useInviteAccept';

const ROLE_LABEL: Record<InviteRole, string> = {
  user: 'player',
  moderator: 'moderator',
  admin: 'admin',
};

/**
 * /invite/:token, the landing half of the admin invite-link flow (invites
 * are generated at AdminPanel/UserInvite). Public route: must be reachable
 * signed out, see Routes.tsx. The backend contract lives in inviteApi.ts.
 */
function InviteAccept(): React.JSX.Element {
  const { openLogin } = useLoginModal();
  const { checkState, reason, role, submitting, formError, submit, retryCheck } = useInviteAccept();

  if (checkState === 'checking') return <InviteChecking />;
  if (checkState === 'checkFailed') return <InviteCheckFailed onRetry={retryCheck} />;
  if (checkState === 'invalid' && reason) {
    return (
      <PageLayout align="center">
        <InviteInvalidState reason={reason} onOpenLogin={openLogin} />
      </PageLayout>
    );
  }

  // Valid. A successful submit signs the user in and navigates away inside
  // useInviteSubmit, so there is no success state to render here.
  return (
    <PageLayout title="You're invited!" maxWidth={420}>
      {role && (
        <Typography variant="body2" sx={{ color: appColors.textSecondary, textAlign: 'center' }}>
          Create your account to join {clan.name} as a {ROLE_LABEL[role]}.
        </Typography>
      )}
      <InviteForm submitting={submitting} formError={formError} onSubmit={submit} />
    </PageLayout>
  );
}

export default InviteAccept;
