import type { ReactElement } from 'react';
import { FormControl, InputLabel, MenuItem, Select, type SelectChangeEvent } from '@mui/material';
import { EXPIRY_PRESETS, INVITE_ROLES, type InviteRole } from './useUserInvite';

function isInviteRole(value: string): value is InviteRole {
  return INVITE_ROLES.some((role) => role === value);
}

interface RoleSelectProps {
  role: InviteRole;
  onChange: (role: InviteRole) => void;
}

export function RoleSelect({ role, onChange }: RoleSelectProps): ReactElement {
  const handleChange = (e: SelectChangeEvent): void => {
    if (isInviteRole(e.target.value)) onChange(e.target.value);
  };
  return (
    <FormControl size="small" sx={{ minWidth: 160 }}>
      <InputLabel id="invite-role-label">Role</InputLabel>
      <Select
        labelId="invite-role-label"
        id="invite-role"
        label="Role"
        value={role}
        onChange={handleChange}
      >
        {INVITE_ROLES.map((r) => (
          <MenuItem key={r} value={r}>
            {r.charAt(0).toUpperCase() + r.slice(1)}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

interface ExpirySelectProps {
  hours: number;
  onChange: (hours: number) => void;
}

export function ExpirySelect({ hours, onChange }: ExpirySelectProps): ReactElement {
  const handleChange = (e: SelectChangeEvent<number>): void => onChange(Number(e.target.value));
  return (
    <FormControl size="small" sx={{ minWidth: 200 }}>
      <InputLabel id="invite-expiry-label">Expires in</InputLabel>
      <Select
        labelId="invite-expiry-label"
        id="invite-expiry"
        label="Expires in"
        value={hours}
        onChange={handleChange}
      >
        {EXPIRY_PRESETS.map((preset) => (
          <MenuItem key={preset.hours} value={preset.hours}>
            {preset.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
