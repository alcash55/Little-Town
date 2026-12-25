import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../../../../layout/Theme';
import { DependencyHealthSection } from './DependencyHealthSection';

afterEach(cleanup);

const detail = 'Connection refused while contacting the hiscores mirror at 10.0.0.4:8080';

// WCAG 1.3.1 and 2.1.1: the detail was clipped with an ellipsis and its full
// text lived only in a hover tooltip on a non-focusable line.
describe('DependencyHealthSection', () => {
  it('shows the full detail text instead of clipping it behind a tooltip', () => {
    render(
      <ThemeProvider>
        <DependencyHealthSection
          healthError={null}
          health={[
            {
              id: 'hiscores',
              label: 'Hiscores',
              status: 'down',
              detail,
              checkedAt: '2026-01-03T12:00:00Z',
            },
          ]}
        />
      </ThemeProvider>,
    );

    const line = screen.getByText(detail);
    expect(getComputedStyle(line).textOverflow).not.toBe('ellipsis');
    expect(getComputedStyle(line).whiteSpace).not.toBe('nowrap');
  });
});
