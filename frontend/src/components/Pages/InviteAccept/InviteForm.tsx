import { useState, type FormEvent } from 'react';
import { Box, Typography } from '@mui/material';
import type { InviteSubmission } from './inviteTypes';
import { InviteIdentityFields } from './InviteIdentityFields';
import { InvitePasswordField } from './InvitePasswordField';
import { InviteSubmitButton } from './InviteSubmitButton';
import { newPasswordProblem } from '../../../utils/passwordPolicy';

const ERROR_ID = 'invite-form-error';

function fieldNamedIn(message: string): 'username' | 'password' | null {
  if (/username/i.test(message)) return 'username';
  if (/password/i.test(message)) return 'password';
  return null;
}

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

  // The server's messages always name the field they reject ("Username must...",
  // "Password must...", "That username is already taken."). Anything else is not a field error.
  const errorField = formError ? fieldNamedIn(formError) : null;

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    if (submitting) return;
    void onSubmit({ username, password, nickname });
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}
    >
      <InviteIdentityFields
        usernameError={errorField === 'username' ? ERROR_ID : null}
        username={username}
        nickname={nickname}
        onUsername={setUsername}
        onNickname={setNickname}
      />
      <InvitePasswordField
        value={password}
        onChange={setPassword}
        errorId={errorField === 'password' ? ERROR_ID : null}
      />
      {formError && (
        <Typography id={ERROR_ID} variant="body2" color="error" role="alert">
          {formError}
        </Typography>
      )}
      <InviteSubmitButton
        submitting={submitting}
        disabled={username.trim().length < 3 || newPasswordProblem(password) !== null}
      />
    </Box>
  );
}
