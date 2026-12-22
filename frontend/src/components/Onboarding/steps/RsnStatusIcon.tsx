import { CircularProgress } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlined';
import { appColors } from '../../../layout/Theme';
import type { RsnValidationStatus } from '../useRsnConfirmation';

interface RsnStatusIconProps {
  status: RsnValidationStatus;
}

export function RsnStatusIcon({ status }: RsnStatusIconProps): React.JSX.Element | null {
  switch (status) {
    case 'validating':
      return <CircularProgress size={16} sx={{ color: appColors.accent, mr: 1 }} />;
    case 'valid':
      return <CheckCircleOutlineIcon fontSize="small" sx={{ color: 'success.main', mr: 0.5 }} />;
    case 'invalid':
    case 'taken':
      return <ErrorOutlineIcon fontSize="small" sx={{ color: 'error.main', mr: 0.5 }} />;
    default:
      return null;
  }
}
