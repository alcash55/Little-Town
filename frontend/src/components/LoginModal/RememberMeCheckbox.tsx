import { Checkbox, FormControlLabel, Typography } from '@mui/material';
import { appColors } from '../../layout/Theme/appColors';

interface RememberMeCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function RememberMeCheckbox({
  checked,
  onChange,
}: RememberMeCheckboxProps): React.JSX.Element {
  return (
    <FormControlLabel
      control={
        <Checkbox
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          size="small"
          sx={{
            color: 'rgba(255,255,255,0.5)',
            '&.Mui-checked': { color: appColors.accent },
            p: 0.5,
          }}
        />
      }
      label={
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Remember me
        </Typography>
      }
      sx={{ ml: 0 }}
    />
  );
}
