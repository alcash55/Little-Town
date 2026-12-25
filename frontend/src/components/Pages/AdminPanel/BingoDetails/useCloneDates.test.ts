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
