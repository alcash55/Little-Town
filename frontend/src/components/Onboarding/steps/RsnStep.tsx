import { useMemo } from 'react';
import { Alert, Box, CircularProgress, Stack, Typography } from '@mui/material';
import { appColors } from '../../../layout/Theme';
import { useLoginModal } from '../../LoginModal/useLoginModal';
import { OnboardingProfile } from '../useOnboardingProfile';
import { RsnConfirmation, filterAccountDerivedRsns } from '../useRsnConfirmation';
import { RsnConnectForm } from './RsnConnectForm';
import { RsnStatusMessage } from './RsnStatusMessage';

interface Props {
  profile: OnboardingProfile;
  rsn: RsnConfirmation;
}

/**
 * Explicitly look up and connect the typed RSN. Editing and choosing a
 * suggestion never submit. Next is owned by the wizard and only advances
 * after a connection succeeds or the user explicitly accepts an outage skip.
 */
const RsnStep = ({ profile, rsn }: Props): React.JSX.Element => {
  const { user } = useLoginModal();
  const { loading, error, rsns } = profile;

  // Never surfaces the signed-in user's own username/nickname as a
  // suggestion, even if a stray/mistaken roster row happens to match one.
  const suggestions = useMemo(() => filterAccountDerivedRsns(rsns, user), [rsns, user]);

  return (
    <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 2 }}>
      <Typography variant="h6" component="h3" sx={{ color: appColors.textPrimary }}>
        Confirm your RuneScape name
      </Typography>

      {loading && <CircularProgress size={28} sx={{ color: appColors.accent }} />}

      {!loading && (
        <Box sx={{ width: '100%', maxWidth: 380 }}>
          {/* The team-roster fetch failed: nothing to build suggestions
              from, but typing/claiming an RSN doesn't depend on it, so this
              is informational only rather than blocking the input. */}
          {error && (
            <Alert severity="warning" sx={{ width: '100%', mb: 1.5 }}>
              Couldn't load your team roster for suggestions ({error}). You can still type your RSN
              below.
            </Alert>
          )}

          <Typography variant="body2" sx={{ color: appColors.textSecondary, mb: 1.5 }}>
            Type your real RuneScape name
            {suggestions.length > 0 ? ', or pick it below if it’s already listed' : ''}:
          </Typography>

          <RsnConnectForm rsn={rsn} suggestions={suggestions} />

          <RsnStatusMessage rsn={rsn} />
        </Box>
      )}

      <Typography variant="caption" sx={{ color: appColors.mutedText, maxWidth: 380 }}>
        Use your current in-game name. If it's linked to another account, ask a clan admin for help.
      </Typography>
    </Stack>
  );
};

export default RsnStep;
