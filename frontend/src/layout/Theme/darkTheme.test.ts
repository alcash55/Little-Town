import { describe, expect, it } from 'vitest';
import { appColors } from './appColors';
import { darkTheme } from './darkTheme';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('theme accessibility tokens', () => {
  // WCAG 1.4.11: a text field's border is the only thing that marks where it is.
  it.each([
    ['the page', appColors.background],
    ['a dialog or card', appColors.surface],
  ])('draws input borders at 3:1 or better on %s', (_name, surface) => {
    expect(contrast(appColors.inputBorder, surface)).toBeGreaterThanOrEqual(3);
  });

  it('uses the input border token for every outlined field', () => {
    const outline = darkTheme.components?.MuiOutlinedInput?.styleOverrides?.root as Record<
      string,
      Record<string, string>
    >;
    expect(outline['& .MuiOutlinedInput-notchedOutline'].borderColor).toBe(appColors.inputBorder);
  });

  // MUI's ButtonBase resets outline to 0, so without this rule keyboard focus on
  // buttons and button-styled links shows only a faint ripple (WCAG 2.4.7, 1.4.11).
  it('outlines keyboard focus on every button-based control', () => {
    const base = darkTheme.components?.MuiButtonBase?.styleOverrides?.root as Record<
      string,
      Record<string, string | number>
    >;
    const focus = base['&.Mui-focusVisible'];
    expect(focus.outline).toBe(`2px solid ${appColors.accent}`);
    expect(contrast(appColors.accent, appColors.background)).toBeGreaterThanOrEqual(3);
    expect(contrast(appColors.accent, appColors.surface)).toBeGreaterThanOrEqual(3);
  });

  it('keeps dark text on the accent fill of primary buttons', () => {
    expect(darkTheme.palette.primary.contrastText).toBe(appColors.onAccent);
    expect(contrast(appColors.onAccent, appColors.accent)).toBeGreaterThanOrEqual(4.5);
  });
});
