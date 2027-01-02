import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { getContrastRatio } from '@mui/material/styles';
import { ThemeProvider } from '../../../../layout/Theme';
import InviteGenerator from './InviteGenerator';

afterEach(cleanup);

// WCAG 1.4.3: the button text is 12.8 px, so it needs 4.5:1 against the gold fill.
describe('InviteGenerator', () => {
  it('keeps the generate button label readable on its fill', () => {
    render(
      <ThemeProvider>
        <InviteGenerator
          generating={false}
          generateError={null}
          justCreated={null}
          onGenerate={() => undefined}
          onDismissCreated={() => undefined}
          onDismissGenerateError={() => undefined}
        />
      </ThemeProvider>,
    );

    const style = getComputedStyle(screen.getByRole('button', { name: 'Generate link' }));

    expect(
      getContrastRatio(style.color, style.backgroundColor),
      `${style.color} on ${style.backgroundColor}`,
    ).toBeGreaterThanOrEqual(4.5);
  });
});
