import { Alert, Autocomplete, Popover, TextField, Typography } from '@mui/material';
import type { ImpersonationTarget } from '../../../../utils/impersonation';
import { ImpersonationActiveRow } from './ImpersonationActiveRow';
import type { AdminUserOption } from './useAdminUserOptions';

interface ImpersonationPanelProps {
  anchorEl: HTMLElement | null;
  activeTarget: ImpersonationTarget | null;
  users: AdminUserOption[] | null;
  loading: boolean;
  error: string | null;
  onActivate: (target: ImpersonationTarget) => void;
  onClear: () => void;
  onClose: () => void;
}

export function ImpersonationPanel({
  anchorEl,
  activeTarget,
  users,
  loading,
  error,
  onActivate,
  onClear,
  onClose,
}: ImpersonationPanelProps): React.JSX.Element {
  const handleChange = (value: AdminUserOption | null) => {
    if (!value) return;
    onActivate({ id: value.id, label: value.label, role: value.role });
    onClose();
  };

  return (
    <Popover
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      slotProps={{ paper: { sx: { p: 2, width: 320 } } }}
    >
      <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
        View app as…
      </Typography>

      {activeTarget && <ImpersonationActiveRow label={activeTarget.label} onClear={onClear} />}

      {error && (
        <Alert severity="warning" sx={{ mb: 1.5 }}>
          {error}
        </Alert>
      )}

      <Autocomplete<AdminUserOption>
        options={users ?? []}
        loading={loading}
        loadingText="Loading users…"
        noOptionsText={error ? 'Unable to load users.' : 'No users found.'}
        getOptionLabel={(option) => option.label}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        onChange={(_event, value) => handleChange(value)}
        renderInput={(params) => (
          <TextField {...params} placeholder="Search users…" size="small" autoFocus />
        )}
      />
    </Popover>
  );
}
