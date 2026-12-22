import type { ReactElement } from 'react';
import { Button, Stack } from '@mui/material';
import { submitLabel } from './bingoWizard';

interface Props {
  step: number;
  saving: boolean;
  isBingo: boolean;
  canClear: boolean;
  submitBlocked: boolean;
  onClear: () => void;
  onBack: () => void;
}

export function WizardFooter({
  step,
  saving,
  isBingo,
  canClear,
  submitBlocked,
  onClear,
  onBack,
}: Props): ReactElement {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        justifyContent: 'space-between',
        alignItems: 'center',
        mt: 4,
        pt: 2,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <Button disabled={!canClear || saving} onClick={onClear}>
        Clear
      </Button>
      <Stack direction="row" spacing={1}>
        <Button disabled={step === 0 || saving} onClick={onBack}>
          Back
        </Button>
        <Button type="submit" variant="contained" disabled={saving || submitBlocked}>
          {submitLabel({ saving, step, isBingo })}
        </Button>
      </Stack>
    </Stack>
  );
}
