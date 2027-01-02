import { Button, CircularProgress, Typography } from '@mui/material';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { appColors } from '../../../layout/Theme';
import { useDocumentTitle } from '../../../utils/useDocumentTitle';

export function InviteChecking(): React.JSX.Element {
  useDocumentTitle('Checking your invite');
  return (
    <PageLayout align="center">
      <CircularProgress sx={{ color: appColors.accent }} aria-hidden />
      <Typography role="status" variant="body2" sx={{ color: appColors.textSecondary }}>
        Checking your invite…
      </Typography>
    </PageLayout>
  );
}

export function InviteCheckFailed({ onRetry }: { onRetry: () => void }): React.JSX.Element {
  return (
    <PageLayout title="Something went wrong" align="center">
      <Typography variant="body1" sx={{ textAlign: 'center', color: appColors.textSecondary }}>
        We couldn't check this invite link. Check your connection and try again.
      </Typography>
      <Button variant="outlined" color="success" onClick={onRetry}>
        Try again
      </Button>
    </PageLayout>
  );
}
