import { alpha, type CSSObject, type SxProps, type Theme } from '@mui/material/styles';
import { appColors } from '../../../layout/Theme/appColors';
import {
  textPrimary,
  textSecondary,
  subtleBorder,
} from '../AdminPanel/TeamDrafter/teamDrafterStyles';

export { textPrimary, textSecondary, subtleBorder };

export const accent = appColors.accent;
export const mutedText = 'rgba(255,255,255,0.52)';

export const railSx = {
  border: `1px solid ${subtleBorder}`,
  borderRadius: 1,
  bgcolor: 'rgba(255,255,255,0.03)',
};

export function categoryButtonSx(selected: boolean): CSSObject {
  return {
    justifyContent: 'flex-start',
    textAlign: 'left',
    textTransform: 'none',
    color: selected ? accent : textPrimary,
    bgcolor: selected ? alpha(appColors.accent, 0.14) : 'transparent',
    borderRadius: 1,
    px: 1.25,
    py: 0.75,
    fontWeight: selected ? 600 : 400,
    '&:hover': {
      bgcolor: selected ? alpha(appColors.accent, 0.2) : 'rgba(255,255,255,0.06)',
    },
  };
}

export const groupLabelSx = {
  color: mutedText,
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase' as const,
  px: 1.25,
  mt: 1.5,
  mb: 0.5,
};

export const cardSx = {
  border: `1px solid ${subtleBorder}`,
  borderRadius: 1.5,
  bgcolor: 'rgba(255,255,255,0.03)',
  width: '100%',
};

export const searchInputSx = {
  '& .MuiOutlinedInput-root': {
    color: textPrimary,
    backgroundColor: 'transparent',
    '& .MuiOutlinedInput-notchedOutline': { borderColor: subtleBorder },
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: accent },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: accent },
  },
};

export const linkKindChipSx = {
  color: textPrimary,
  borderColor: subtleBorder,
  textTransform: 'none' as const,
  '&:hover': { borderColor: accent, bgcolor: alpha(appColors.accent, 0.08) },
};

export const navRailSx: SxProps<Theme> = {
  ...railSx,
  display: 'flex',
  flexDirection: { xs: 'row', sm: 'column' },
  overflowX: { xs: 'auto', sm: 'visible' },
  overflowY: { xs: 'visible', sm: 'auto' },
  gap: { xs: 1, sm: 0 },
  p: 1,
  width: { xs: '100%', sm: 240 },
  flexShrink: 0,
  // Stays put while the content column scrolls, so the category list is
  // always reachable. Static on xs, where it is a horizontal strip above the
  // content instead of a side rail.
  position: { xs: 'static', sm: 'sticky' },
  top: { sm: 0 },
  zIndex: 1,
  maxHeight: { sm: 'calc(100dvh - 128px)' },
};

export const thumbSx: CSSObject = {
  position: 'relative',
  width: 96,
  height: 96,
  borderRadius: 1,
  overflow: 'hidden',
  bgcolor: 'rgba(255,255,255,0.04)',
  '&:hover .zoomHint': { opacity: 1 },
};

export const zoomHintSx: CSSObject = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  bgcolor: 'rgba(0,0,0,0.35)',
  opacity: 0,
  transition: 'opacity 0.15s',
};
