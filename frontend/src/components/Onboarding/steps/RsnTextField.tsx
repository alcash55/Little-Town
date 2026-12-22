import { TextField } from '@mui/material';
import type { AutocompleteRenderInputParams } from '@mui/material';
import { RsnStatusIcon } from './RsnStatusIcon';
import type { RsnValidationStatus } from '../useRsnConfirmation';

interface RsnTextFieldProps {
  params: AutocompleteRenderInputParams;
  status: RsnValidationStatus;
}

export function RsnTextField({ params, status }: RsnTextFieldProps): React.JSX.Element {
  return (
    <TextField
      {...params}
      label="Your RSN"
      placeholder="Start typing your RuneScape name"
      error={status === 'invalid' || status === 'taken'}
      slotProps={{
        ...params.slotProps,
        input: {
          ...params.slotProps.input,
          endAdornment: (
            <>
              <RsnStatusIcon status={status} />
              {params.slotProps.input.endAdornment}
            </>
          ),
        },
      }}
    />
  );
}
