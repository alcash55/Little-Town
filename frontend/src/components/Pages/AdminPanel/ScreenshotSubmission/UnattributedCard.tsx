import type { ReactElement } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import type { BingoPlayer } from '../TeamDrafter/useTeamDrafter';
import { subtleBorder, textPrimary, textSecondary } from '../TeamDrafter/teamDrafterStyles';
import { appColors } from '../../../../layout/Theme';
import { formatSubmissionTime } from './formatSubmissionTime';
import type { UnattributedSubmission } from './screenshotTypes';
import { SubmissionSelect } from './SubmissionSelect';

export interface UnattributedCardProps {
  submission: UnattributedSubmission;
  players: BingoPlayer[];
  playerId: string | undefined;
  onPlayerChange: (playerId: string) => void;
  onAttribute: () => void;
  isAttributing: boolean;
  error?: string;
  onDismissError: () => void;
}

function SubmissionSummary({ submission }: { submission: UnattributedSubmission }): ReactElement {
  const approvedAt = submission.approvedAt ? formatSubmissionTime(submission.approvedAt) : '—';
  return (
    <Stack spacing={0.25}>
      <Typography variant="body2" sx={{ fontWeight: 600, color: textPrimary }}>
        {submission.tileTask ?? 'Unknown tile'}
      </Typography>
      <Typography variant="caption" sx={{ color: textSecondary }}>
        {submission.teamName ?? 'Unassigned team'} · approved {approvedAt}
      </Typography>
      <Typography variant="caption" sx={{ color: textSecondary }}>
        Submitted by {submission.submittedBy}
      </Typography>
    </Stack>
  );
}

function ScreenshotLink({
  submission,
}: {
  submission: UnattributedSubmission;
}): ReactElement | null {
  if (!submission.imageUrl) return null;
  return (
    <Box
      component="a"
      href={submission.imageUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open full-size screenshot submitted by ${submission.submittedBy}`}
      sx={{ color: appColors.accent, fontSize: 13 }}
    >
      View screenshot
    </Box>
  );
}

interface AttributeButtonProps {
  isAttributing: boolean;
  disabled: boolean;
  onClick: () => void;
}

function AttributeButton({ isAttributing, disabled, onClick }: AttributeButtonProps): ReactElement {
  return (
    <Button
      variant="outlined"
      color="success"
      fullWidth
      disabled={disabled}
      onClick={onClick}
      startIcon={
        isAttributing ? (
          <CircularProgress size={16} sx={{ color: 'inherit' }} />
        ) : (
          <PersonAddAlt1Icon />
        )
      }
      sx={{
        mt: 'auto',
        pt: 1,
        borderTop: `1px solid ${subtleBorder}`,
        '&.Mui-disabled': {
          color: 'rgba(255,255,255,0.38)',
          borderColor: 'rgba(255,255,255,0.18)',
        },
      }}
    >
      {isAttributing ? 'Saving…' : 'Attribute'}
    </Button>
  );
}

/**
 * Backfill row for an approved submission that never got a player picked.
 * Smaller than ScreenshotCard: the tile and team were decided at approval
 * time and are read-only here, but the visual language is the same.
 */
export function UnattributedCard({
  submission,
  players,
  playerId,
  onPlayerChange,
  onAttribute,
  isAttributing,
  error,
  onDismissError,
}: UnattributedCardProps): ReactElement {
  const teamPlayers = submission.teamId
    ? players.filter((p) => p.team_id === submission.teamId)
    : [];

  return (
    <Card sx={{ width: '100%', maxWidth: 380, display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flexGrow: 1 }}>
        <SubmissionSummary submission={submission} />
        <ScreenshotLink submission={submission} />
        <SubmissionSelect
          labelId={`attribute-player-label-${submission.id}`}
          label="Player"
          value={playerId}
          options={teamPlayers.map((player) => ({ id: player.id, label: player.rsn }))}
          disabled={isAttributing || teamPlayers.length === 0}
          onChange={onPlayerChange}
        />
        {teamPlayers.length === 0 && (
          <Typography variant="caption" sx={{ color: textSecondary }}>
            No players registered on this team.
          </Typography>
        )}
        {error && (
          <Alert severity="error" onClose={onDismissError}>
            {error}
          </Alert>
        )}
        <AttributeButton
          isAttributing={isAttributing}
          disabled={isAttributing || !playerId}
          onClick={onAttribute}
        />
      </CardContent>
    </Card>
  );
}
