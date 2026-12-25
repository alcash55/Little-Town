import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { getContrastRatio } from '@mui/material/styles';
import { ThemeProvider } from '../../layout/Theme';
import { WizardActions } from './WizardActions';
import ResourcesStep from './steps/ResourcesStep';

afterEach(cleanup);

function ratioOf(name: string): number {
  const style = getComputedStyle(screen.getByRole('button', { name }));
  return getContrastRatio(style.color, style.backgroundColor);
}

// WCAG 1.4.3: these buttons use 12.8 px labels on the gold fill, so they need 4.5:1.
describe('onboarding gold buttons', () => {
  it('keeps the Next label readable', () => {
    render(
      <ThemeProvider>
        <WizardActions
          activeStep={0}
          isLastStep={false}
          nextDisabled={false}
          onBack={() => undefined}
          onNext={() => undefined}
          onSkip={() => undefined}
        />
      </ThemeProvider>,
    );

    expect(ratioOf('Next')).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the Open Resources label readable', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <ResourcesStep onNavigateAway={() => undefined} />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(ratioOf('Open Resources')).toBeGreaterThanOrEqual(4.5);
  });
});
