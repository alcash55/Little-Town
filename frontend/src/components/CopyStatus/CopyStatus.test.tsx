import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CopyStatus } from './CopyStatus';

afterEach(cleanup);

// WCAG 1.4.10: without an anchored left edge, the hidden span sat where the
// text flow left it, inside a wide scroller, and widened the page at 320 px.
describe('CopyStatus', () => {
  it('pins the hidden region to the left edge of its container', () => {
    render(<CopyStatus message="Copied" />);

    const style = getComputedStyle(screen.getByRole('status'));
    expect(style.position).toBe('absolute');
    expect(style.left).toBe('0px');
  });
});
