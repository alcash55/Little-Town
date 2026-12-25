import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useCloneDates } from './useCloneDates';

describe('useCloneDates — half-typed dates', () => {
  it('clears the date instead of throwing when the picker reports an invalid date', () => {
    // MUI's DateTimePicker calls onChange with an Invalid Date while the
    // admin is part-way through typing, and Date#toISOString throws on those.
    const { result } = renderHook(() => useCloneDates());

    act(() => result.current.handleStartDateChange(new Date('2027-01-05T10:00:00Z')));
    expect(result.current.startDate).toBe('2027-01-05T10:00:00.000Z');

    act(() => result.current.handleStartDateChange(new Date(NaN)));
    expect(result.current.startDate).toBe('');

    act(() => result.current.handleEndDateChange(new Date(NaN)));
    expect(result.current.endDate).toBe('');
  });
});

describe('useCloneDates — end must come after start', () => {
  const start = new Date('2027-01-05T10:00:00Z');

  it('is invalid when the end is earlier on the same day, or equal to the start', () => {
    const { result } = renderHook(() => useCloneDates());
    act(() => result.current.handleStartDateChange(start));
    act(() => result.current.handleEndDateChange(new Date('2027-01-05T09:00:00Z')));
    expect(result.current.isRangeValid).toBe(false);
    expect(result.current.endError).toBe('End must be after the start.');

    act(() => result.current.handleEndDateChange(start));
    expect(result.current.isRangeValid).toBe(false);

    act(() => result.current.handleEndDateChange(new Date('2027-01-05T11:00:00Z')));
    expect(result.current.isRangeValid).toBe(true);
    expect(result.current.endError).toBeUndefined();
  });

  it('has no range to judge until both dates are set', () => {
    const { result } = renderHook(() => useCloneDates());
    expect(result.current.isRangeValid).toBe(false);
    act(() => result.current.handleStartDateChange(start));
    expect(result.current.isRangeValid).toBe(false);
  });

  it('stops the end picker at the chosen start time, not only the start day', () => {
    const { result } = renderHook(() => useCloneDates());
    act(() => result.current.handleStartDateChange(start));
    expect(result.current.minEndDateTime).toEqual(start);
  });

  it('clears an end that the new start leaves equal to or before it', () => {
    const { result } = renderHook(() => useCloneDates());
    act(() => result.current.handleStartDateChange(start));
    act(() => result.current.handleEndDateChange(new Date('2027-01-05T12:00:00Z')));
    act(() => result.current.handleStartDateChange(new Date('2027-01-05T12:00:00Z')));
    expect(result.current.endDate).toBe('');
  });
});

describe('useCloneDates: start in the past', () => {
  const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000);

  it('reports the past start and refuses the range', () => {
    const { result } = renderHook(() => useCloneDates());
    act(() => result.current.handleStartDateChange(hoursFromNow(-1)));
    act(() => result.current.handleEndDateChange(hoursFromNow(5)));
    expect(result.current.startError).toBe('Start is in the past. Check the date and time.');
    expect(result.current.isRangeValid).toBe(false);
  });

  it('accepts a start later today', () => {
    const { result } = renderHook(() => useCloneDates());
    act(() => result.current.handleStartDateChange(hoursFromNow(1)));
    act(() => result.current.handleEndDateChange(hoursFromNow(5)));
    expect(result.current.startError).toBeUndefined();
    expect(result.current.isRangeValid).toBe(true);
  });
});
