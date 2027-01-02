import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { MissingBaselinesAlert, StartWaitAlert } from './StartingScoreAlerts';

afterEach(cleanup);

const alertText = (): string => screen.getByRole('alert').textContent ?? '';

it('names the accounts the start waits for and what to do about each kind', () => {
  render(
    <StartWaitAlert
      wait={{
        ended: false,
        accounts: [
          { rsn: 'Zezima', found: true },
          { rsn: 'Tpyo', found: false },
        ],
      }}
    />,
  );
  expect(alertText()).toContain('Not on the hiscores: Tpyo.');
  expect(alertText()).toContain('did not load for: Zezima.');
  expect(alertText()).toContain('every 5 minutes');
});

it('asks for new dates once the end date has passed', () => {
  render(<StartWaitAlert wait={{ ended: true, accounts: [{ rsn: 'Zezima', found: true }] }} />);
  expect(alertText()).toContain('Set new dates');
  expect(alertText()).not.toContain('every 5 minutes');
});

it('names accounts without a starting score in a running bingo', () => {
  render(<MissingBaselinesAlert names={['Zezima', 'Alt One']} ended={false} />);
  expect(alertText()).toContain('Zezima, Alt One');
  expect(alertText()).toContain('every 20 minutes');
});

it('says an ended bingo can no longer fix a missing starting score', () => {
  render(<MissingBaselinesAlert names={['Zezima']} ended />);
  expect(alertText()).not.toContain('every 20 minutes');
});
