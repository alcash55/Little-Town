import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../../../../layout/Theme';
import { MaintenanceJobCard } from './MaintenanceJobCard';

afterEach(cleanup);

const job = {
  id: 'retake-start-snapshots',
  name: 'Retake start snapshots',
  description: 'Runs it.',
  path: '/x',
} as const;

function renderCard(disabledReason?: string) {
  return render(
    <ThemeProvider>
      <MaintenanceJobCard
        job={job}
        running={false}
        onRun={() => {}}
        onDismissResult={() => {}}
        disabledReason={disabledReason}
      />
    </ThemeProvider>,
  );
}

// WCAG 3.3.2 and 2.1.1: a disabled button cannot take focus, so a reason that
// lives in a hover tooltip never reaches keyboard or touch users.
describe('MaintenanceJobCard', () => {
  it('shows why the run button is disabled as visible text the button points to', () => {
    renderCard('No active bingo found: this job needs one to run against.');

    const reason = screen.getByText('No active bingo found: this job needs one to run against.');
    const button = screen.getByRole('button', { name: 'Run' });
    expect(button.hasAttribute('disabled')).toBe(true);
    expect(button.getAttribute('aria-describedby')).toBe(reason.id);
  });

  it('shows no reason text when the job can run', () => {
    renderCard();
    expect(screen.getByRole('button', { name: 'Run' }).hasAttribute('aria-describedby')).toBe(
      false,
    );
  });
});
