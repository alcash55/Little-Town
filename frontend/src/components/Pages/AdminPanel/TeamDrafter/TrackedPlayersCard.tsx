import type { ReactElement } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  TextField,
  Typography,
} from '@mui/material';
import { appColors } from '../../../../layout/Theme/appColors';
import { TrackedPlayersList } from './TrackedPlayersList';
import { cardSx, inputSx, textPrimary, textSecondary } from './teamDrafterStyles';
import type { TeamDrafterState } from './useTeamDrafter';
import type { BingoPlayer } from './drafterTypes';

function PlayerSearch(props: TeamDrafterState): ReactElement {
  return (
    <Autocomplete<BingoPlayer>
      options={props.players}
      getOptionLabel={(p) => p.rsn}
      value={props.playerSearchQuery}
      onChange={(_e, value) => props.setPlayerSearchQuery(value)}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      clearOnEscape
      sx={{ mb: 2 }}
      renderInput={(params) => (
        <TextField {...params} placeholder="Search players…" size="small" sx={inputSx} />
      )}
    />
  );
}

function TrackedPlayersBody(props: TeamDrafterState): ReactElement {
  const { players, playerSearchQuery } = props;
  if (props.loadingPlayers) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
        <CircularProgress size={28} sx={{ color: appColors.accent }} />
      </Box>
    );
  }
  if (players.length === 0) {
    return (
      <Typography variant="body1" sx={{ color: textSecondary }}>
        No players tracked yet.
      </Typography>
    );
  }
  return (
    <TrackedPlayersList
      players={playerSearchQuery ? players.filter((p) => p.id === playerSearchQuery.id) : players}
      teams={props.teams}
      teamNameById={props.teamNameById}
      sideAccountsByPlayerId={props.sideAccountsByPlayerId}
      removingRsn={props.removingRsn}
      captainUpdatingRsn={props.captainUpdatingRsn}
      unclaimedPlayerIds={props.unclaimedPlayerIds}
      onRemovePlayer={props.removePlayer}
      onOpenSideAccountDialog={props.openSideAccountDialog}
      onSetPlayerCaptain={props.setPlayerCaptain}
    />
  );
}

export function TrackedPlayersCard(props: TeamDrafterState): ReactElement {
  const { players, loadingPlayers } = props;
  return (
    <Card sx={cardSx}>
      <CardContent>
        <Typography variant="h2" sx={{ fontSize: 20, mb: 2, color: textPrimary }}>
          Tracked Players{' '}
          {!loadingPlayers && (
            <Typography
              component="span"
              variant="body1"
              sx={{ color: textSecondary, fontSize: 14 }}
            >
              ({players.length})
            </Typography>
          )}
        </Typography>
        {!loadingPlayers && players.length > 0 && <PlayerSearch {...props} />}
        {props.playersError && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            action={
              <Button
                color="inherit"
                size="small"
                disabled={props.loadingPlayers}
                onClick={() => void props.reloadPlayers()}
              >
                Retry
              </Button>
            }
          >
            {props.playersError}
          </Alert>
        )}
        {props.rosterError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {props.rosterError}
          </Alert>
        )}
        <TrackedPlayersBody {...props} />
      </CardContent>
    </Card>
  );
}
