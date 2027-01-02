import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../layout/Theme';
import WelcomeStep from './steps/WelcomeStep';
import ResourcesStep from './steps/ResourcesStep';
import TeamStep from './steps/TeamStep';
import type { OnboardingProfile } from './useOnboardingProfile';

afterEach(cleanup);

const profile: OnboardingProfile = {
  loading: false,
  error: null,
  teamId: 't1',
  teamName: 'Team One',
  rsns: [],
  settled: true,
};

// WCAG 1.3.1: the wizard dialog title is an h2, so each step title is h3. The
// steps used h6, which skipped four levels.
describe('onboarding step headings', () => {
  const cases = [
    { step: 'welcome', ui: <WelcomeStep />, title: /What is .* Bingo\?/ },
    { step: 'resources', ui: <ResourcesStep onNavigateAway={() => {}} />, title: /Tips/ },
    {
      step: 'team',
      ui: <TeamStep profile={profile} onNavigateAway={() => {}} />,
      title: /Your team/,
    },
  ];

  it.each(cases)('renders the $step step title as an h3', ({ ui, title }) => {
    render(
      <ThemeProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </ThemeProvider>,
    );
    expect(screen.getByRole('heading', { name: title }).tagName).toBe('H3');
  });
});
