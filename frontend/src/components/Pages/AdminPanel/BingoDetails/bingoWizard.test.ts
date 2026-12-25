import { describe, expect, it } from 'vitest';
import { needsFutureStart, stepBlockMessage, type WizardFields } from './bingoWizard';

const hoursFromNow = (hours: number): string =>
  new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

const fields = (over: Partial<WizardFields>): WizardFields => ({
  bingoName: 'Winter bingo',
  startDate: hoursFromNow(1),
  endDate: hoursFromNow(48),
  numberOfTeams: 2,
  teamNames: ['Red', 'Blue'],
  needsFutureStart: true,
  ...over,
});

describe('leaving the dates step', () => {
  it('stops a new bingo whose start has passed', () => {
    expect(stepBlockMessage(1, fields({ startDate: hoursFromNow(-1) }))).toBe(
      'Start is in the past. Check the date and time.',
    );
  });

  it('lets a new bingo with a later start through', () => {
    expect(stepBlockMessage(1, fields({}))).toBeNull();
  });

  it.each([
    { saved: false, status: undefined, expected: true },
    { saved: true, status: 'draft', expected: true },
    { saved: true, status: 'active', expected: false },
    { saved: true, status: 'complete', expected: false },
  ])('saved=$saved status=$status needs a future start: $expected', (row) => {
    expect(needsFutureStart(row.saved, row.status)).toBe(row.expected);
  });

  it('lets a running bingo be edited, whose start is always past', () => {
    expect(stepBlockMessage(1, fields({ startDate: hoursFromNow(-1), needsFutureStart: false }))).toBeNull();
  });
});
