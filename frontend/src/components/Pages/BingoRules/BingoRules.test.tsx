import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../../layout/Theme';
import { BingoRules } from './BingoRules';

afterEach(() => {
  cleanup();
  document.title = 'Little Town';
});

// WCAG 2.4.2: the rules page has its own h1, so it must set the tab title itself.
describe('BingoRules', () => {
  it('names the page in the tab title', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <BingoRules />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(document.title).toBe('Bingo Rules | Little Town');
  });
});
