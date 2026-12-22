import {
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
} from '@mui/material';
import SyncIcon from '@mui/icons-material/Sync';
import SearchIcon from '@mui/icons-material/Search';
import { appColors } from '../../../layout/Theme';

interface TeamDataControlsProps {
  search: string;
  onSearch: (search: string) => void;
  loading: boolean;
  onRefresh: () => Promise<void>;
}

const SEARCH_SX = {
  width: 180,
  '& .MuiOutlinedInput-root': {
    color: appColors.textPrimary,
    '& fieldset': { borderColor: appColors.subtleBorder },
    '&:hover fieldset': { borderColor: appColors.accent },
    '&.Mui-focused fieldset': { borderColor: appColors.accent },
  },
  '& .MuiInputBase-input::placeholder': { color: appColors.mutedText, opacity: 1 },
};

export function TeamDataControls({
  search,
  onSearch,
  loading,
  onRefresh,
}: TeamDataControlsProps): React.JSX.Element {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <TextField
        size="small"
        placeholder="Search players…"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        sx={SEARCH_SX}
        slotProps={{
          htmlInput: { 'aria-label': 'Search players' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: appColors.mutedText }} />
              </InputAdornment>
            ),
          },
        }}
      />
      <Tooltip title="Refresh team data">
        <span>
          <IconButton
            aria-label="Refresh team data"
            onClick={() => void onRefresh()}
            disabled={loading}
            sx={{
              color: appColors.accent,
              border: `1px solid ${appColors.cardBorder}`,
              borderRadius: 2,
            }}
          >
            {loading ? (
              <CircularProgress size={20} sx={{ color: appColors.accent }} />
            ) : (
              <SyncIcon />
            )}
          </IconButton>
        </span>
      </Tooltip>
    </Stack>
  );
}
