import { DialogTitle, Typography } from '@mui/material';
import { clan } from '../../config/clan';
import { appColors } from '../../layout/Theme';

/** DialogTitle already renders an h2, so the inner Typography stays a span to keep one heading. */
export function WizardTitle({ id }: { id: string }): React.JSX.Element {
  return (
    <DialogTitle id={id}>
      <Typography variant="h6" component="span" sx={{ color: appColors.textPrimary }}>
        Welcome to {clan.name} Bingo
      </Typography>
    </DialogTitle>
  );
}
