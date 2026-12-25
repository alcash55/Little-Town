import { getContrastRatio } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../../../layout/Theme';
import { ReviewButtons } from './ReviewButtons';

it('shows Deny at AA contrast on the card surface', () => {
  render(
    <ThemeProvider>
      <ReviewButtons
        canApprove
        busy={false}
        isApproving={false}
        isDenying={false}
        onApprove={vi.fn()}
        onDeny={vi.fn()}
      />
    </ThemeProvider>,
  );
  const { color } = getComputedStyle(screen.getByRole('button', { name: 'Deny' }));
  // The card surface composites to #20251e.
  expect(getContrastRatio(color, '#20251e'), color).toBeGreaterThan(4.5);
});
