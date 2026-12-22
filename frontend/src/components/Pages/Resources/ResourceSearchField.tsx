import { InputAdornment, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { searchInputSx, textSecondary } from './resourcesStyles';

interface ResourceSearchFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function ResourceSearchField({
  value,
  onChange,
}: ResourceSearchFieldProps): React.JSX.Element {
  return (
    <TextField
      placeholder="Search guides, markers, tools…"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      size="small"
      fullWidth
      sx={{ maxWidth: 480, ...searchInputSx }}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: textSecondary }} />
            </InputAdornment>
          ),
        },
        htmlInput: { 'aria-label': 'Search resources by title or description' },
      }}
    />
  );
}
