import { Box, FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { appColors } from '../../../layout/Theme';
import { StatusLegend } from './StatusLegend';
import { TeamDataMobileList } from './TeamDataMobileList';
import { TeamDataTable } from './TeamDataTable';
import type { TeamDataFilters } from './useTeamDataFilters';

const SWITCH_SX = {
  '& .MuiSwitch-switchBase.Mui-checked': { color: appColors.accent },
  '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: appColors.accent },
};

function FilteredResults({
  search,
  players,
  tiles,
}: Pick<TeamDataFilters, 'search' | 'players' | 'tiles'>): React.JSX.Element {
  if (players.length === 0) {
    return (
      <Typography sx={{ color: appColors.textSecondary, width: '100%', mt: 2 }}>
        No players match “{search}”.
      </Typography>
    );
  }
  if (tiles.length === 0) {
    return (
      <Typography sx={{ color: appColors.textSecondary, width: '100%', mt: 2 }}>
        No tile has any activity yet for the players shown.
      </Typography>
    );
  }
  return (
    <>
      {/* Desktop / tablet: tiles-as-rows × players-as-columns, sticky both ways */}
      <Box sx={{ display: { xs: 'none', sm: 'block' }, width: '100%' }}>
        <TeamDataTable tiles={tiles} players={players} />
      </Box>
      {/* Mobile: per-player accordion, since a pinched grid isn't usable at this width */}
      <Box sx={{ display: { xs: 'block', sm: 'none' }, width: '100%' }}>
        <TeamDataMobileList tiles={tiles} players={players} />
      </Box>
    </>
  );
}

export function TeamDataBody({ filters }: { filters: TeamDataFilters }): React.JSX.Element {
  const { search, hideEmpty, setHideEmpty, players, tiles } = filters;
  return (
    <>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        sx={{
          width: '100%',
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 1,
        }}
      >
        <StatusLegend />
        <FormControlLabel
          control={
            <Switch
              size="small"
              checked={hideEmpty}
              onChange={(e) => setHideEmpty(e.target.checked)}
              sx={SWITCH_SX}
            />
          }
          label={
            <Typography variant="caption" sx={{ color: appColors.textSecondary }}>
              Hide tiles with no activity
            </Typography>
          }
          sx={{ ml: 0 }}
        />
      </Stack>
      <FilteredResults search={search} players={players} tiles={tiles} />
    </>
  );
}
