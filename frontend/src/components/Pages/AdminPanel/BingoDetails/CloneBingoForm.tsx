import { useState, type ReactElement } from 'react';
import {
  Alert,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Typography,
} from '@mui/material';
import { appColors } from '../../../../layout/Theme';
import { CloneBingoActions } from './CloneBingoActions';
import { useCloneDates } from './useCloneDates';
import { CloneBingoFields } from './CloneBingoFields';

export type CloneInput = { name: string; startDate: string; endDate: string };

interface Props {
  sourceBingoName: string;
  cloning: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (input: CloneInput) => void;
}

/** Mounted fresh each time the dialog opens, so the fields start from their defaults. */
export function CloneBingoForm({
  sourceBingoName,
  cloning,
  error,
  onClose,
  onConfirm,
}: Props): ReactElement {
  const [name, setName] = useState(`${sourceBingoName} (Copy)`);
  const dates = useCloneDates();
  const { startDate, endDate } = dates;
  const isValid = name.trim() !== '' && dates.isRangeValid;

  return (
    <>
      <DialogTitle id="clone-bingo-dialog-title">
        <Typography variant="h6" component="span" sx={{ color: appColors.textPrimary }}>
          Clone board into a new draft
        </Typography>
      </DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ color: appColors.textSecondary, mb: 2 }}>
          Copies &quot;{sourceBingoName}&quot;&apos;s board tiles into a new draft bingo. Teams,
          players, submissions, and snapshots are never copied.
        </DialogContentText>
        <CloneBingoFields
          name={name}
          startDate={startDate}
          endDate={endDate}
          minStartDate={dates.minStartDate}
          minEndDateTime={dates.minEndDateTime}
          startError={dates.startError}
          endError={dates.endError}
          onNameChange={setName}
          onStartDateChange={dates.handleStartDateChange}
          onEndDateChange={dates.handleEndDateChange}
        />
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <CloneBingoActions
        cloning={cloning}
        canSubmit={isValid}
        onClose={onClose}
        onConfirm={() => onConfirm({ name: name.trim(), startDate, endDate })}
      />
    </>
  );
}
