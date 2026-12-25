import { useState } from 'react';

export const LAST_STEP = 2;
export const STEP_LABELS = ['Event & dates', 'Board & teams', 'Review & save'];

const MIN_TEAMS = 2;
const MAX_TEAMS = 5;

export interface WizardFields {
  bingoName: string;
  startDate: string;
  endDate: string;
  numberOfTeams: number;
  teamNames: string[];
  /** False once a bingo has launched, when its start is meant to be in the past. */
  needsFutureStart: boolean;
}

/** True when both dates are set and the end is strictly after the start. */
export function isEndAfterStart(startDate: string, endDate: string): boolean {
  return Boolean(startDate && endDate && new Date(endDate) > new Date(startDate));
}

/** Why a bingo that has not launched cannot use this start. The server starts a draft whose start has passed. */
export function pastStartError(startDate: string): string | undefined {
  return startDate && new Date(startDate).getTime() <= Date.now()
    ? 'Start is in the past. Check the date and time.'
    : undefined;
}

export function areDatesValid({ bingoName, startDate, endDate, needsFutureStart }: WizardFields): boolean {
  if (needsFutureStart && pastStartError(startDate)) return false;
  return Boolean(bingoName.trim()) && isEndAfterStart(startDate, endDate);
}

/** New bingos and saved drafts: the server launches either once its start passes. */
export function needsFutureStart(isBingo: boolean, status: string | undefined): boolean {
  return !isBingo || status === 'draft';
}

export function areTeamsValid({ numberOfTeams, teamNames }: WizardFields): boolean {
  const names = teamNames.slice(0, numberOfTeams);
  return (
    numberOfTeams >= MIN_TEAMS &&
    numberOfTeams <= MAX_TEAMS &&
    names.length === numberOfTeams &&
    names.every((n) => n.trim())
  );
}

function hasDuplicateTeamNames({ numberOfTeams, teamNames }: WizardFields): boolean {
  const names = teamNames.slice(0, numberOfTeams).map((name) => name.trim().toLowerCase());
  return new Set(names).size !== numberOfTeams;
}

/** The message explaining why the wizard can't move to `next`, or null if it can. */
export function stepBlockMessage(next: number, fields: WizardFields): string | null {
  if (next > 0 && !areDatesValid(fields)) {
    const pastStart = fields.needsFutureStart ? pastStartError(fields.startDate) : undefined;
    if (pastStart) return pastStart;
    return 'Enter a bingo name and choose an end date after the start.';
  }
  if (next > 1 && !areTeamsValid(fields)) return 'Give every team a name before reviewing.';
  if (next > 1 && hasDuplicateTeamNames(fields)) return 'Each team needs a different name.';
  return null;
}

export function submitLabel({
  saving,
  step,
  isBingo,
}: {
  saving: boolean;
  step: number;
  isBingo: boolean;
}): string {
  if (saving) return 'Saving…';
  if (step < LAST_STEP) return 'Continue →';
  return isBingo ? 'Modify Bingo' : 'Add Bingo Details';
}

export interface Wizard {
  step: number;
  stepError: string;
  saving: boolean;
  advance: (next: number) => void;
  save: () => Promise<void>;
  reset: () => void;
}

/** Step navigation and save state for the bingo setup form. */
export function useBingoWizard({
  fields,
  isFormValid,
  handleSubmit,
}: {
  fields: WizardFields;
  isFormValid: boolean;
  handleSubmit: () => Promise<void>;
}): Wizard {
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState('');
  const [saving, setSaving] = useState(false);

  const advance = (next: number): void => {
    const blocked = stepBlockMessage(next, fields);
    if (blocked) {
      setStepError(blocked);
      return;
    }
    setStepError('');
    setStep(next);
  };

  const save = async (): Promise<void> => {
    if (!areDatesValid(fields) || !areTeamsValid(fields) || !isFormValid) return;
    setSaving(true);
    try {
      await handleSubmit();
    } finally {
      setSaving(false);
    }
  };

  const reset = (): void => {
    setStep(0);
    setStepError('');
  };

  return { step, stepError, saving, advance, save, reset };
}
