import { describe, expect, it } from 'vitest';
import { getContrastRatio } from '@mui/material/styles';
import { darkTheme } from '../../../layout/Theme';
import { tileCardSx } from './tileCardSx';
import type { TileState } from './bingoTileColors';

// WCAG 1.4.3: task text on a text-only tile is small (11 px on phones), so it needs 4.5:1.
describe('tile text contrast', () => {
  it.each<TileState>(['idle', 'completed', 'pending'])(
    'keeps %s tile text at 4.5:1 against its fill',
    (state) => {
      const sx = tileCardSx(darkTheme, { state, hasVisual: false });
      const ratio = getContrastRatio(String(sx.color), String(sx.backgroundColor));

      expect(ratio, `${state}: ${sx.color} on ${sx.backgroundColor}`).toBeGreaterThanOrEqual(4.5);
    },
  );
});
