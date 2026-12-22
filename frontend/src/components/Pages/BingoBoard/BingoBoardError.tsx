import { Alert, Button } from '@mui/material';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { appColors } from '../../../layout/Theme';

interface BingoBoardErrorProps {
  message: string;
  onRetry: () => void;
}

export function BingoBoardError({ message, onRetry }: BingoBoardErrorProps): React.JSX.Element {
  return (
    <PageLayout title="Bingo Board" align="center">
      <Alert severity="error" sx={{ width: '100%', maxWidth: 500 }}>
        {message}
      </Alert>
      <Button
        variant="outlined"
        onClick={onRetry}
        sx={{ mt: 2, color: appColors.accent, borderColor: appColors.accent }}
      >
        Retry
      </Button>
    </PageLayout>
  );
}
