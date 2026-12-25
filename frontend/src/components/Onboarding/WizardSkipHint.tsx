import { Typography } from '@mui/material';
import { appColors } from '../../layout/Theme';

/** Says what skipping leaves undone and how to come back. The dialog uses it as its description. */
export function WizardSkipHint({ id }: { id: string }): React.JSX.Element {
  return (
    <Typography id={id} variant="body2" sx={{ mt: 2, color: appColors.textSecondary }}>
      You can skip setup. Until you link a RuneScape name, Team Data can&apos;t show your team. To
      come back, choose Show intro in the menu.
    </Typography>
  );
}
