import type { ReactElement } from 'react';
import { BoardTeamsStep } from './BoardTeamsStep';
import { EventStep } from './EventStep';
import { ReviewStep } from './ReviewStep';
import { needsFutureStart, pastStartError } from './bingoWizard';
import type { BingoDetailsState } from './useBingoDetails';

interface Props {
  step: number;
  details: BingoDetailsState;
  onEdit: () => void;
}

export function WizardStepBody({ step, details, onEdit }: Props): ReactElement | null {
  switch (step) {
    case 0:
      return (
        <EventStep
          bingoName={details.bingoName}
          startDate={details.startDate}
          endDate={details.endDate}
          startError={
            needsFutureStart(details.isBingo, details.bingoStatus)
              ? pastStartError(details.startDate)
              : undefined
          }
          minStartDate={details.minStartDate}
          minEndDate={details.minEndDate}
          onNameChange={details.setBingoName}
          onStartDateChange={details.handleStartDateChange}
          onEndDateChange={details.handleEndDateChange}
        />
      );
    case 1:
      return (
        <BoardTeamsStep
          boardSize={details.boardSize}
          numberOfTeams={details.numberOfTeams}
          teamNames={details.teamNames}
          onBoardSizeChange={details.setBoardSize}
          onTeamCountChange={details.setNumberOfTeams}
          onTeamNameChange={details.handleTeamNameChange}
        />
      );
    case 2:
      return (
        <ReviewStep
          bingoName={details.bingoName}
          startDate={details.startDate}
          endDate={details.endDate}
          boardSize={details.boardSize}
          numberOfTeams={details.numberOfTeams}
          teamNames={details.teamNames}
          isBingo={details.isBingo}
          onEdit={onEdit}
        />
      );
    default:
      return null;
  }
}
