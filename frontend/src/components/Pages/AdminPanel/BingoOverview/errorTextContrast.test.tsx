import { ThemeProvider } from '@mui/material';
import { getContrastRatio } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { darkTheme } from '../../../../layout/Theme/darkTheme';
import { DependencyHealthSection } from './DependencyHealthSection';

it('shows the Down label at AA contrast on the card surface', () => {
  render(
    <ThemeProvider theme={darkTheme}>
      <DependencyHealthSection
        health={[{ id: 'api', label: 'API', status: 'down', checkedAt: '2026-12-24T00:00:00Z' }]}
        healthError={null}
      />
    </ThemeProvider>,
  );
  const color = getComputedStyle(screen.getByText('Down')).color;
  // The card composites to #20251e once MUI's elevation overlay is applied.
  expect(getContrastRatio(color, '#20251e'), color).toBeGreaterThanOrEqual(4.5);
});
