import { useMemo, useState } from 'react';

const toIso = (date: Date | null): string => (date ? date.toISOString() : '');

export function useCloneDates(): {
  startDate: string;
  endDate: string;
  minStartDate: Date;
  minEndDate: Date;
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

  const minEndDate = useMemo(
    () => (startDate ? new Date(startDate) : minStartDate),
    [startDate, minStartDate],
  );

  const handleStartDateChange = (newDate: Date | null): void => {
    const iso = toIso(newDate);
    setStartDate(iso);
    if (iso && endDate && new Date(endDate) < new Date(iso)) setEndDate('');
  };

  const handleEndDateChange = (newDate: Date | null): void => setEndDate(toIso(newDate));

  return {
    startDate,
    endDate,
    minStartDate,
    minEndDate,
    handleStartDateChange,
    handleEndDateChange,
  };
}
