import { useMemo, useState } from 'react';

import { toIso } from './bingoForm';
import { isEndAfterStart, pastStartError } from './bingoWizard';

export function useCloneDates(): {
  startDate: string;
  endDate: string;
  minStartDate: Date;
  minEndDateTime: Date;
  isRangeValid: boolean;
  startError: string | undefined;
  endError: string | undefined;
  handleStartDateChange: (date: Date | null) => void;
  handleEndDateChange: (date: Date | null) => void;
} {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const minStartDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  // A date-only minimum would let an end earlier on the start day through.
  const minEndDateTime = useMemo(
    () => (startDate ? new Date(startDate) : minStartDate),
    [startDate, minStartDate],
  );

  const handleStartDateChange = (newDate: Date | null): void => {
    const iso = toIso(newDate);
    setStartDate(iso);
    if (iso && endDate && new Date(endDate) <= new Date(iso)) setEndDate('');
  };

  const handleEndDateChange = (newDate: Date | null): void => setEndDate(toIso(newDate));

  const startError = pastStartError(startDate);
  const endsAfterStart = isEndAfterStart(startDate, endDate);
  const isRangeValid = endsAfterStart && !startError;
  const endError =
    startDate && endDate && !endsAfterStart ? 'End must be after the start.' : undefined;

  return {
    startDate,
    endDate,
    minStartDate,
    minEndDateTime,
    isRangeValid,
    startError,
    endError,
    handleStartDateChange,
    handleEndDateChange,
  };
}
