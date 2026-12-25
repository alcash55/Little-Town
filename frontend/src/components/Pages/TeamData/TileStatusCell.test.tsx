import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../../../layout/Theme';
import { TileStatusCell } from './TileStatusCell';

afterEach(cleanup);

// WCAG 4.1.2: the detail text must reach assistive tech as a description. An
// aria-label on a role-less span is ignored, so the detail was sighted-only.
describe('TileStatusCell', () => {
  it('describes the focused cell with its detail text', async () => {
    render(
      <ThemeProvider>
        <TileStatusCell
          cell={{ state: 'complete', label: 'Done', detail: 'Completed by Zezima on 3 Jan' }}
        />
      </ThemeProvider>,
    );

    const cell = screen.getByText('Done').closest<HTMLElement>('[tabindex]');
    if (!cell) throw new Error('expected a focusable status cell');
    expect(cell.hasAttribute('aria-label')).toBe(false);

    act(() => cell.focus());
    fireEvent.focus(cell);

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip.textContent).toContain('Completed by Zezima on 3 Jan');
    expect(cell.getAttribute('aria-describedby')).toBe(tooltip.id);
  });
});
