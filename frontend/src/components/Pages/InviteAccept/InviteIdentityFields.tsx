import { TextField } from '@mui/material';
import { describedBy } from '../../../utils/formA11y';

interface InviteIdentityFieldsProps {
  /** Id of the error message that rejects the username, or null when it is not rejected. */
  usernameError: string | null;
  username: string;
  nickname: string;
  onUsername: (value: string) => void;
  onNickname: (value: string) => void;
}

export function InviteIdentityFields({
  usernameError,
  username,
  nickname,
  onUsername,
  onNickname,
}: InviteIdentityFieldsProps): React.JSX.Element {
  return (
    <>
      <TextField
        id="invite-username"
        label="Username"
        variant="outlined"
        value={username}
        onChange={(e) => onUsername(e.target.value)}
        fullWidth
        required
        autoFocus
        autoComplete="username"
        error={usernameError !== null}
        slotProps={{
          htmlInput: {
            minLength: 3,
            maxLength: 32,
            // Passing aria-describedby replaces MUI's own, so the hint is listed again.
            'aria-describedby': describedBy('invite-username-helper-text', usernameError),
          },
        }}
        helperText="3-32 characters: letters, numbers, underscores, periods, hyphens"
      />
      <TextField
        id="invite-nickname"
        label="Nickname (optional)"
        variant="outlined"
        value={nickname}
        onChange={(e) => onNickname(e.target.value)}
        fullWidth
        autoComplete="nickname"
        slotProps={{ htmlInput: { maxLength: 50 } }}
      />
    </>
  );
}
