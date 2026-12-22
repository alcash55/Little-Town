import type { ReactElement } from 'react';
import { Box, FormControl, InputLabel, MenuItem, Select, Stack, TextField, Typography } from '@mui/material';

const TEAM_COUNT_OPTIONS = [2, 3, 4, 5];

interface Props {
  boardSize: number;
  numberOfTeams: number;
  teamNames: string[];
  onBoardSizeChange: (size: number) => void;
  onTeamCountChange: (count: number) => void;
  onTeamNameChange: (index: number, value: string) => void;
}

function BoardSelects({
  boardSize,
  numberOfTeams,
  onBoardSizeChange,
  onTeamCountChange,
}: Pick<
  Props,
  'boardSize' | 'numberOfTeams' | 'onBoardSizeChange' | 'onTeamCountChange'
>): ReactElement {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
      <FormControl fullWidth required>
        <InputLabel id="board-size-label">Board size</InputLabel>
        <Select
          labelId="board-size-label"
          id="board-size"
          label="Board size"
          value={boardSize}
          onChange={(e) => onBoardSizeChange(Number(e.target.value))}
        >
          <MenuItem value={16}>4 × 4</MenuItem>
          <MenuItem value={35}>35 tiles</MenuItem>
        </Select>
      </FormControl>
      <FormControl fullWidth required>
        <InputLabel id="team-size-select-label">Number of teams playing</InputLabel>
        <Select
          labelId="team-size-select-label"
          id="team-size"
          label="Number of teams playing"
          value={numberOfTeams}
          onChange={(e) => onTeamCountChange(Number(e.target.value))}
        >
          {TEAM_COUNT_OPTIONS.map((n) => (
            <MenuItem key={n} value={n}>
              {n} teams
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Stack>
  );
}

export function BoardTeamsStep({
  boardSize,
  numberOfTeams,
  teamNames,
  onBoardSizeChange,
  onTeamCountChange,
  onTeamNameChange,
}: Props): ReactElement {
  return (
    <Stack spacing={3} sx={{ mt: 1 }}>
      <Box>
        <Typography variant="h2">Set the board. Name the teams.</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Players are assigned in the team drafter after saving these details.
        </Typography>
      </Box>
      <BoardSelects
        boardSize={boardSize}
        numberOfTeams={numberOfTeams}
        onBoardSizeChange={onBoardSizeChange}
        onTeamCountChange={onTeamCountChange}
      />
      {Array.from({ length: numberOfTeams }, (_, i) => (
        <TextField
          key={i}
          id={`team-${i}`}
          label={`Team ${i + 1}`}
          value={teamNames[i] ?? ''}
          onChange={(e) => onTeamNameChange(i, e.target.value)}
          fullWidth
          required
        />
      ))}
    </Stack>
  );
}
