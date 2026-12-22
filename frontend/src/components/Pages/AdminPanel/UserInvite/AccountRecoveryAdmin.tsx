import { useState, type FormEvent, type ReactElement } from 'react';
import { Alert, Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import { requestRecoveryLink } from './requestRecoveryLink';
import { RecoveryLinkResult } from './RecoveryLinkResult';

interface RecoveryForm {
  username: string;
  confirmed: boolean;
  busy: boolean;
  url: string;
  error: string;
  changeUsername: (username: string) => void;
  setConfirmed: (confirmed: boolean) => void;
  clearUrl: () => void;
  submit: (event: FormEvent) => Promise<void>;
}

function useRecoveryForm(): RecoveryForm {
  const [username, setUsername] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError('');
    setUrl('');
    try {
      setUrl(await requestRecoveryLink(username, confirmed));
      setConfirmed(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not issue a link.');
    } finally {
      setBusy(false);
    }
  }

  function changeUsername(next: string): void {
    setUsername(next);
    setConfirmed(false);
    setUrl('');
  }

  return {
    username,
    confirmed,
    busy,
    url,
    error,
    changeUsername,
    setConfirmed,
    clearUrl: () => setUrl(''),
    submit,
  };
}

export function AccountRecoveryAdmin(): ReactElement {
  const form = useRecoveryForm();
  return (
    <Stack component="form" spacing={2} onSubmit={form.submit}>
      <Typography variant="h5" component="h2">
        Recover an account without email
      </Typography>
      <Typography>
        Verify the member's identity through your established clan contact before issuing a link.
        Share it privately with that member only. A new link replaces any previous link and expires
        in one hour.
      </Typography>
      <TextField
        label="Account username"
        required
        value={form.username}
        disabled={form.busy}
        onChange={(event) => form.changeUsername(event.target.value)}
      />
      <FormControlLabel
        control={
          <Checkbox
            checked={form.confirmed}
            disabled={form.busy}
            onChange={(event) => form.setConfirmed(event.target.checked)}
          />
        }
        label="I verified this member's identity and intend to issue a recovery link."
      />
      <Button
        type="submit"
        disabled={!form.confirmed || form.busy || !form.username.trim()}
        variant="outlined"
      >
        {form.busy ? 'Issuing link...' : 'Issue single-use recovery link'}
      </Button>
      {form.error && <Alert severity="error">{form.error}</Alert>}
      {form.url && <RecoveryLinkResult url={form.url} onDismiss={form.clearUrl} />}
    </Stack>
  );
}
