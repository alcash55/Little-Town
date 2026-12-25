import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../../../layout/Theme';
import RuneliteCopyControl from './RuneliteCopyControl';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// WCAG 4.1.3: the visible "Copied!" swap is silent to a screen reader unless a live region says it.
describe('RuneliteCopyControl', () => {
  it('announces a successful copy', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    render(
      <ThemeProvider>
        <RuneliteCopyControl config={{ label: 'Bad crabs', kind: 'npcMarkers', json: '[]' }} />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /copy bad crabs/i }));

    expect((await screen.findByRole('status')).textContent).toBe('Copied Bad crabs to clipboard');
  });
});
