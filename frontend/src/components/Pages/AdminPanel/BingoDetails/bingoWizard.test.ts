import { describe, expect, it } from 'vitest';
import { stepBlockMessage, type WizardFields } from './bingoWizard';

const hoursFromNow = (hours: number): string =>
  new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

const fields = (over: Partial<WizardFields>): WizardFields => ({
  bingoName: 'Winter bingo',
  startDate: hoursFromNow(1),
  endDate: hoursFromNow(48),
  numberOfTeams: 2,
  teamNames: ['Red', 'Blue'],
  isBingo: false,
  ...over,
});

describe('leaving the dates step', () => {
  it('stops a new bingo whose start has passed', () => {
    expect(stepBlockMessage(1, fields({ startDate: hoursFromNow(-1) }))).toBe(
      'Start is in the past. Check the year.',
    );
  });

  it('lets a new bingo with a later start through', () => {
    expect(stepBlockMessage(1, fields({}))).toBeNull();
  });

  it('lets a running bingo be edited, whose start is always past', () => {
    expect(stepBlockMessage(1, fields({ startDate: hoursFromNow(-1), isBingo: true }))).toBeNull();
  });
});
