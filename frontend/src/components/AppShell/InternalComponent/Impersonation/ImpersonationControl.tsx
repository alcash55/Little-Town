import { useState } from 'react';
import { IconButton, Tooltip } from '@mui/material';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import type { ImpersonationTarget } from '../../../../utils/impersonation';
import { appColors } from '../../../../layout/Theme';
import { ImpersonationPanel } from './ImpersonationPanel';
import { useAdminUserOptions } from './useAdminUserOptions';

interface ImpersonationControlProps {
  activeTarget: ImpersonationTarget | null;
  onActivate: (target: ImpersonationTarget) => void;
  onClear: () => void;
}

/**
 * Admin-only "view as user" picker, mounted in the app bar (TEAM-BRIEF.md
 * Track C item 1). Rendering is gated by the caller (Bar.tsx checks
 * `user.role === 'admin'`). This component assumes it's only ever mounted
 * for a real admin.
 */
export function ImpersonationControl({
  activeTarget,
  onActivate,
  onClear,
}: ImpersonationControlProps): React.JSX.Element {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const { users, loading, error, load } = useAdminUserOptions();

  const handleOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
    if (users === null) void load();
  };

  return (
    <>
      <Tooltip title={activeTarget ? `Viewing as ${activeTarget.label}` : 'View as user'}>
        <IconButton
          aria-label="Impersonate a user"
          size="large"
          onClick={handleOpen}
          sx={{
            color: activeTarget ? appColors.accent : 'white',
            '&:hover': { bgcolor: '#163a36' },
          }}
        >
          <SupervisorAccountIcon />
        </IconButton>
      </Tooltip>
      <ImpersonationPanel
        anchorEl={anchorEl}
        activeTarget={activeTarget}
        users={users}
        loading={loading}
        error={error}
        onActivate={onActivate}
        onClear={onClear}
        onClose={() => setAnchorEl(null)}
      />
    </>
  );
}
