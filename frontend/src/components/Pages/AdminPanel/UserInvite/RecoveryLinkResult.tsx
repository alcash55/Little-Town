import type { ReactElement } from 'react';
import { Alert, Button, TextField } from '@mui/material';

interface Props {
  url: string;
  onDismiss: () => void;
}

export function RecoveryLinkResult({ url, onDismiss }: Props): ReactElement {
  return (
    <>
      <Alert severity="warning">
        Copy this link now. It will not be shown again after leaving this page.
      </Alert>
      <TextField
        label="Private recovery link"
        value={url}
        slotProps={{ input: { readOnly: true } }}
        onFocus={(event) => event.target.select()}
      />
      <Button onClick={onDismiss}>Dismiss private link</Button>
    </>
  );
}
