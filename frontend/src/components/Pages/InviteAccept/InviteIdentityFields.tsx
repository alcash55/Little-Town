import { TextField } from '@mui/material';

interface InviteIdentityFieldsProps {
  username: string;
  nickname: string;
  onUsername: (value: string) => void;
  onNickname: (value: string) => void;
}

export function InviteIdentityFields({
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
        slotProps={{ htmlInput: { minLength: 3, maxLength: 32 } }}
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
