import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ThemeProvider } from '../../layout/Theme';
import { RouteFailure } from './RouteFailure';

afterEach(() => {
  cleanup();
  document.title = 'Little Town';
});

const renderFailure = (props: Parameters<typeof RouteFailure>[0]) =>
  render(
    <ThemeProvider>
      <RouteFailure {...props} />
    </ThemeProvider>,
  );

// WCAG 2.4.2: a tab list should tell a missing page apart from a working one.
describe('RouteFailure document title', () => {
  it('names the not-found page', () => {
    renderFailure({ kind: 'not-found' });
    expect(document.title).toBe('Page not found | Little Town');
  });

  it("names the page that couldn't load", () => {
    renderFailure({ kind: 'unavailable', recovery: false });
    expect(document.title).toBe("This page couldn't load | Little Town");
  });
});
