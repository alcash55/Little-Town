import { Box, Button, Typography } from '@mui/material';
import { appColors } from '../../../../layout/Theme';

interface ImpersonationActiveRowProps {
  label: string;
  onClear: () => void;
}

export function ImpersonationActiveRow({
  label,
  onClear,
}: ImpersonationActiveRowProps): React.JSX.Element {
  return (
    <Box
      sx={{
        mb: 1.5,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1,
      }}
    >
      <Typography variant="body2" sx={{ color: appColors.textSecondary }}>
        Currently: <strong>{label}</strong>
      </Typography>
      <Button size="small" onClick={onClear}>
        Stop
      </Button>
    </Box>
  );
}
