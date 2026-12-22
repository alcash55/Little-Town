import { Avatar } from '@mui/material';
import type { User } from '../../../LoginModal/useLoginModal';
import { getInitials } from './getInitials';

interface UserAvatarProps {
  user: User;
}

export function UserAvatar({ user }: UserAvatarProps): React.JSX.Element {
  return (
    <Avatar
      sx={{
        width: 34,
        height: 34,
        fontSize: 13,
        fontWeight: 700,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        cursor: 'pointer',
      }}
    >
      {getInitials(user.nickname, user.username)}
    </Avatar>
  );
}
