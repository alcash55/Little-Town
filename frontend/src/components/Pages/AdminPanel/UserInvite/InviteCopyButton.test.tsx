import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ThemeProvider } from '../../../../layout/Theme';
import InviteCopyButton from './InviteCopyButton';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const renderButton = () =>
  render(
    <ThemeProvider>
      <InviteCopyButton url="https://example.com/invite/abc" label="invite link" />
    </ThemeProvider>,
  );

// WCAG 4.1.3: the icon swap and tooltip change are silent to a screen reader.
describe('InviteCopyButton', () => {
  it('announces a successful copy', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    renderButton();

    fireEvent.click(screen.getByRole('button', { name: 'Copy invite link to clipboard' }));

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe('Copied invite link to clipboard'),
    );
  });

  it('announces a failed copy', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    renderButton();

    fireEvent.click(screen.getByRole('button', { name: 'Copy invite link to clipboard' }));

    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Copy failed'));
  });
});
