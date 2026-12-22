import type { CSSObject, Theme } from '@mui/material/styles';
import { appColors } from '../../../layout/Theme';
import { tileColors, type TileLook } from './bingoTileColors';

export function tileCardSx(theme: Theme, look: TileLook): CSSObject {
  const colors = tileColors(theme, look);
  return {
    position: 'relative',
    aspectRatio: '1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    borderRadius: 2,
    boxSizing: 'border-box',
    overflow: 'hidden',
    cursor: 'pointer',
    outline: 'none',
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.fill,
    backgroundImage: colors.texture,
    color: appColors.textPrimary,
    boxShadow: colors.boxShadow,
    transition: 'transform .15s ease, box-shadow .15s ease, border-color .15s ease',
    '&:hover': {
      transform: 'translateY(-3px)',
      borderColor: colors.hoverBorder,
      boxShadow: colors.hoverShadow,
      '& .bingo-tile-expand-hint': { opacity: 0.85 },
    },
    '&:focus-visible': {
      borderColor: colors.focusBorder,
      boxShadow: colors.focusShadow,
    },
  };
}
