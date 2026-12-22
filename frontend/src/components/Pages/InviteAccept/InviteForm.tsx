import { useState, type FormEvent } from 'react';
import { Box, Typography } from '@mui/material';
import type { InviteSubmission } from './inviteTypes';
import { InviteIdentityFields } from './InviteIdentityFields';
import { InvitePasswordField } from './InvitePasswordField';
import { InviteSubmitButton } from './InviteSubmitButton';

interface InviteFormProps {
  submitting: boolean;
  formError: string | null;
  onSubmit: (submission: InviteSubmission) => Promise<void>;
}

export function InviteForm({
  submitting,
  formError,
  onSubmit,
}: InviteFormProps): React.JSX.Element {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    void onSubmit({ username, password, nickname });
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}
    >
      <InviteIdentityFields
        username={username}
        nickname={nickname}
        onUsername={setUsername}
        onNickname={setNickname}
      />
      <InvitePasswordField value={password} onChange={setPassword} />
      {formError && (
        <Typography variant="body2" color="error" role="alert">
          {formError}
        </Typography>
      )}
      <InviteSubmitButton
        submitting={submitting}
        disabled={username.trim().length < 3 || password.length < 8}
      />
    </Box>
  );
}
