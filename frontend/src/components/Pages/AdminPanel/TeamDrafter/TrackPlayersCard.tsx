import type { ReactElement } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CircularProgress,
  TextField,
  Typography,
} from '@mui/material';
import { AddResultChips } from './AddResultChips';
import { parseCsv } from './playerRegistration';
import { cardSx, inputSx, outlinedButtonSx, textPrimary, textSecondary } from './teamDrafterStyles';
import type { AddPlayersState } from './useAddPlayers';

function trackLabel(count: number): string {
  return `Track ${count > 0 ? count : ''} Player${count !== 1 ? 's' : ''}`;
}

export function TrackPlayersCard(props: AddPlayersState): ReactElement {
  const { csvInput, addingPlayers, addPlayerError, addResults } = props;
  const parsedCount = parseCsv(csvInput).length;

  return (
    <Card sx={cardSx}>
      <CardContent>
        <Typography variant="h2" sx={{ fontSize: 20, mb: 0.5, color: textPrimary }}>
          Track Players
        </Typography>
        <Typography variant="body1" sx={{ color: textSecondary, mb: 2, fontSize: 14 }}>
          Paste a comma or newline-separated list of RSNs. Each account will be tracked for the
          active bingo and have its starting hiscore snapshot taken.
        </Typography>
        <TextField
          multiline
          minRows={4}
          fullWidth
          placeholder={'Zezima, Woox\nPinkydaWizard\nB0aty'}
          value={csvInput}
          onChange={(e) => props.setCsvInput(e.target.value)}
          sx={{ mb: 2, ...inputSx }}
        />
        {addPlayerError && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {addPlayerError}
          </Alert>
        )}
        <Button
          variant="outlined"
          color="success"
          disabled={addingPlayers || parsedCount === 0}
          startIcon={addingPlayers ? <CircularProgress size={16} /> : undefined}
          onClick={props.addPlayersFromCsv}
          sx={outlinedButtonSx}
        >
          {addingPlayers ? 'Adding...' : trackLabel(parsedCount)}
        </Button>
        {Object.keys(addResults).length > 0 && <AddResultChips results={addResults} />}
      </CardContent>
    </Card>
  );
}
