import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import type { BingoConfig, NewBingoPayload } from './bingoDetailsApi';

const DEFAULT_BOARD_SIZE = 16;
const DEFAULT_TEAM_COUNT = 3;
const MIN_TEAMS = 2;
const MAX_TEAMS = 5;
const SMALL_BOARD = 16;
const LARGE_BOARD = 35;

export interface FormValues {
  bingoName: string;
  startDate: string;
  endDate: string;
  boardSize: number;
  numberOfTeams: number;
  teamNames: string[];
}

export const EMPTY_FORM: FormValues = {
  bingoName: '',
  startDate: '',
  endDate: '',
  boardSize: DEFAULT_BOARD_SIZE,
  numberOfTeams: DEFAULT_TEAM_COUNT,
  teamNames: [],
};

export function formFromConfig(data: BingoConfig): FormValues {
  return {
    bingoName: data.name,
    startDate: data.startDate,
    endDate: data.endDate,
    boardSize: data.boardSize,
    numberOfTeams: data.numberOfTeams ?? DEFAULT_TEAM_COUNT,
    teamNames: data.teams ?? [],
  };
}

export function isFormValid(form: FormValues): boolean {
  return (
    form.teamNames.length > 0 &&
    form.numberOfTeams >= MIN_TEAMS &&
    form.numberOfTeams <= MAX_TEAMS &&
    form.endDate !== '' &&
    form.startDate !== '' &&
    form.bingoName !== '' &&
    (form.boardSize === SMALL_BOARD || form.boardSize === LARGE_BOARD)
  );
}

export function hasFormData(form: FormValues): boolean {
  return !!(form.teamNames.length || form.endDate || form.startDate || form.bingoName);
}

/** Trimmed names for the teams actually playing. */
function activeTeamNames(form: FormValues): string[] {
  return form.teamNames.slice(0, form.numberOfTeams).map((name) => name.trim());
}

export function newBingoPayload(form: FormValues): NewBingoPayload {
  return {
    name: form.bingoName,
    start: form.startDate,
    end: form.endDate,
    size: form.boardSize,
    numberOfTeams: form.numberOfTeams,
    teams: activeTeamNames(form),
  };
}

export function updatePayload(form: FormValues): Partial<BingoConfig> {
  return {
    name: form.bingoName,
    startDate: form.startDate,
    endDate: form.endDate,
    boardSize: form.boardSize,
    numberOfTeams: form.numberOfTeams,
    teams: activeTeamNames(form),
  };
}

/** Empty string for null and for the Invalid Date a picker reports mid-typing, which toISOString would throw on. */
export function toIso(date: Date | null): string {
  return date && Number.isFinite(date.getTime()) ? date.toISOString() : '';
}

export interface FormFields {
  form: FormValues;
  setForm: Dispatch<SetStateAction<FormValues>>;
  setBingoName: (name: string) => void;
  setBoardSize: (size: number) => void;
  setNumberOfTeams: (count: number) => void;
  handleTeamNameChange: (index: number, value: string) => void;
  handleStartDateChange: (date: Date | null) => void;
  handleEndDateChange: (date: Date | null) => void;
  clearBingo: () => void;
  minStartDate: Date;
  minEndDate: Date;
}

export function useFormFields(onEdit: () => void): FormFields {
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const patch = (changes: Partial<FormValues>): void => {
    onEdit();
    setForm((prev) => ({ ...prev, ...changes }));
  };

  // Start of today (midnight) — no past dates allowed
  const minStartDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  // End date must be at least as late as the chosen start date
  const minEndDate = useMemo(
    () => (form.startDate ? new Date(form.startDate) : minStartDate),
    [form.startDate, minStartDate],
  );

  const handleTeamNameChange = (index: number, value: string): void => {
    // Fill any skipped slots with '' so the array never has holes: validation
    // (`every`, `map`) skips holes, so a hole reads as a name that was filled in
    // and JSON.stringify sends it as null.
    const updated = Array.from(
      { length: Math.max(form.teamNames.length, index + 1) },
      (_, i) => form.teamNames[i] ?? '',
    );
    updated[index] = value;
    patch({ teamNames: updated });
  };

  const handleStartDateChange = (newDate: Date | null): void => {
    const iso = toIso(newDate);
    // Clear end date if it is now before the new start
    const clearEnd = iso && form.endDate && new Date(form.endDate) < new Date(iso);
    patch(clearEnd ? { startDate: iso, endDate: '' } : { startDate: iso });
  };

  return {
    form,
    setForm,
    setBingoName: (bingoName) => patch({ bingoName }),
    setBoardSize: (boardSize) => patch({ boardSize }),
    setNumberOfTeams: (numberOfTeams) => patch({ numberOfTeams }),
    handleTeamNameChange,
    handleStartDateChange,
    handleEndDateChange: (date) => patch({ endDate: toIso(date) }),
    clearBingo: () => setForm(EMPTY_FORM),
    minStartDate,
    minEndDate,
  };
}
