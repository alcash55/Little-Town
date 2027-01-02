import { Typography } from '@mui/material';

export const LOGIN_ERROR_ID = 'login-error';

/** Announced when it appears; the credential fields point at it with aria-describedby. */
export function LoginError({ message }: { message: string }): React.JSX.Element {
  return (
    // error.light: the default red is 4.2:1 on the dialog surface, under the 4.5:1 text needs.
    <Typography id={LOGIN_ERROR_ID} role="alert" variant="caption" sx={{ color: 'error.light' }}>
      {message}
    </Typography>
  );
}
