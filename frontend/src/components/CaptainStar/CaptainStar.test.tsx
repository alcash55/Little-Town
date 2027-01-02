import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../../layout/Theme';
import { CaptainStar } from './CaptainStar';

afterEach(cleanup);

// WCAG 1.1.1: the star is the only sign of who captains the team, and MUI hides
// its svg from assistive tech.
describe('CaptainStar', () => {
  it('exposes the captain role as an image with a name', () => {
    render(
      <ThemeProvider>
        <CaptainStar label="Team Captain" size={13} />
      </ThemeProvider>,
    );

    expect(screen.getByRole('img', { name: 'Team Captain' })).toBeTruthy();
  });
});
