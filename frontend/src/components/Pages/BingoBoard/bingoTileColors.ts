import { alpha, darken, type Theme } from '@mui/material/styles';
import { appColors } from '../../../layout/Theme';

export type TileState = 'completed' | 'pending' | 'idle';

/** Completed always wins over pending, even if a caller passes both. */
export function tileStateOf(completed: boolean, pendingByMyTeam: boolean | undefined): TileState {
  if (completed) return 'completed';
  return pendingByMyTeam ? 'pending' : 'idle';
}

// `theme.palette.success.dark` alone is only ~4.1:1 against white text, short
// of WCAG AA's 4.5:1 at this tile text's size. Darken the token itself
// (rather than hardcoding a new hex) to ~5.97:1, comfortably passing, while
// still tracking the theme's success color if it ever changes.
//
// The completed-tile text/icon color must stay a fixed light color
// (appColors.textPrimary) rather than `theme.palette.success.contrastText`:
// in this theme success.contrastText resolves to ~87%-black (MUI derives it
// from the unmodified success.main), which only reaches ~3.5:1 against this
// darkened green.
export function completedTileBg(theme: Theme): string {
  return darken(theme.palette.success.dark, 0.2);
}

// Same reasoning as `completedTileBg`, applied to the warning palette for the
// pending-review state: `theme.palette.warning.dark` alone (MUI's default
// dark-mode amber, #f57c00) is only ~2.7:1 against white text. Darkened it
// reaches ~5.2:1 (verified against MUI's own `getContrastRatio`) and stays
// unmistakably amber, never reading as the completed green or the incomplete
// tile's near-black.
export function pendingTileBg(theme: Theme): string {
  return darken(theme.palette.warning.dark, 0.3);
}

/**
 * Pending tiles use white text because the darkened amber is sized for it
 * (~5.2:1). The cream `textPrimary` only reaches ~4.3:1 there, under AA for
 * 11 px phone labels. White is imperceptibly different from cream, so the
 * look holds.
 */
export function tileTextColor(theme: Theme, state: TileState): string {
  return state === 'pending' ? theme.palette.common.white : appColors.textPrimary;
}

interface TileColors {
  border: string;
  hoverBorder: string;
  boxShadow: string;
  hoverShadow: string;
  /** Solid fill, only applied to text-only tiles so art tiles keep their neutral base. */
  fill: string;
  /** Hatch or sheen texture for text-only tiles, so state is never hue alone. */
  texture: string;
  focusBorder: string;
  focusShadow: string;
}

function hatch(theme: Theme): string {
  const white = alpha(theme.palette.common.white, 0.05);
  return `repeating-linear-gradient(135deg, ${white} 0px, ${white} 2px, transparent 2px, transparent 10px)`;
}

function raisedShadow(theme: Theme, dark: string): string {
  return `0 2px 10px ${alpha(dark, 0.45)}, inset 0 1px 0 ${alpha(theme.palette.common.white, 0.06)}`;
}

function stateColors(
  theme: Theme,
  state: TileState,
): Omit<TileColors, 'focusBorder' | 'focusShadow'> {
  const { success, warning } = theme.palette;
  if (state === 'completed') {
    return {
      border: alpha(success.light, 0.5),
      hoverBorder: success.light,
      boxShadow: raisedShadow(theme, success.dark),
      hoverShadow: `0 6px 16px ${alpha(success.dark, 0.55)}`,
      fill: completedTileBg(theme),
      texture: hatch(theme),
    };
  }
  if (state === 'pending') {
    return {
      border: alpha(warning.light, 0.6),
      hoverBorder: warning.light,
      boxShadow: raisedShadow(theme, warning.dark),
      hoverShadow: `0 6px 16px ${alpha(warning.dark, 0.55)}`,
      fill: pendingTileBg(theme),
      texture: 'none',
    };
  }
  return {
    border: alpha(appColors.accent, 0.22),
    hoverBorder: appColors.accent,
    boxShadow: `0 1px 3px ${alpha(theme.palette.common.black, 0.4)}`,
    hoverShadow: `0 6px 16px ${alpha(appColors.accent, 0.25)}`,
    fill: theme.palette.background.paper,
    // Faint accent sheen so an empty square still reads as an inviting,
    // "playable" board slot rather than dead space.
    texture: `linear-gradient(160deg, ${alpha(appColors.accent, 0.12)} 0%, transparent 70%)`,
  };
}

/**
 * The accent teal focus ring reads clearly against incomplete tiles' near-black
 * background (~5.2:1), but at the same alpha it only hits ~1.8:1 against a
 * completed tile's mid-green fill (under WCAG 1.4.11's 3:1 for focus
 * indicators) and ~1.6:1 against the pending amber. Completed and pending
 * tiles get a white ring instead (~6:1 and ~5.2:1).
 */
function focusColors(
  theme: Theme,
  state: TileState,
): Pick<TileColors, 'focusBorder' | 'focusShadow'> {
  if (state === 'idle') {
    return {
      focusBorder: appColors.accent,
      focusShadow: `0 0 0 3px ${alpha(appColors.accent, 0.45)}`,
    };
  }
  return {
    focusBorder: theme.palette.common.white,
    focusShadow: `0 0 0 3px ${alpha(theme.palette.common.white, 0.75)}`,
  };
}

/** Colors for the tile surface. Fill and texture only apply when the tile has no art. */
export interface TileLook {
  state: TileState;
  hasVisual: boolean;
}

export function tileColors(theme: Theme, { state, hasVisual }: TileLook): TileColors {
  const colors = { ...stateColors(theme, state), ...focusColors(theme, state) };
  if (!hasVisual) return colors;
  return { ...colors, fill: theme.palette.background.paper, texture: 'none' };
}

/**
 * Scrim behind the task text on art tiles. Neutral black on incomplete tiles
 * (robust against any art hue); green-tinted on completed and amber-tinted on
 * pending, doubling as a color cue on top of the hatch/badge. All reach
 * ~0.9+ alpha at the bottom edge, where the task text sits, to hold the same
 * 4.5:1 white-text contrast the text-only tiles rely on.
 */
export function tileScrim(theme: Theme, state: TileState): string {
  const base = scrimBase(theme, state);
  const bottom = state === 'idle' ? 0.92 : 0.95;
  return `linear-gradient(to bottom, transparent 0%, ${alpha(base, 0.6)} 35%, ${alpha(base, bottom)} 100%)`;
}

function scrimBase(theme: Theme, state: TileState): string {
  if (state === 'completed') return completedTileBg(theme);
  if (state === 'pending') return pendingTileBg(theme);
  return theme.palette.common.black;
}
