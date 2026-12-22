import { Box, Button } from '@mui/material';
import { appColors } from '../../../layout/Theme';
import type { RsnConfirmation } from '../useRsnConfirmation';
import { RsnAutocomplete } from './RsnAutocomplete';

interface RsnConnectFormProps {
  rsn: RsnConfirmation;
  suggestions: string[];
}

export function RsnConnectForm({ rsn, suggestions }: RsnConnectFormProps): React.JSX.Element {
  const { selected, status, edit, commit } = rsn;

  const findAndConnect = (name = selected) => {
    if (!name?.trim() || status === 'validating') return;
    commit(name);
  };

  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        findAndConnect();
      }}
    >
      <RsnAutocomplete
        suggestions={suggestions}
        selected={selected}
        status={status}
        onEdit={edit}
        onFind={findAndConnect}
      />
      <Button
        type="submit"
        variant="contained"
        fullWidth
        disabled={!selected?.trim() || status === 'validating'}
        sx={{
          mt: 1.5,
          bgcolor: appColors.accent,
          color: '#081b18',
          '&:hover': { bgcolor: appColors.accent },
        }}
      >
        {status === 'validating' ? 'Connecting...' : 'Find and connect'}
      </Button>
    </Box>
  );
}
