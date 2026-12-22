import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { tileScrim, type TileState } from './bingoTileColors';
import type { BingoTileVisual } from './useBingoTileVisual';

interface BingoTileArtProps {
  visual: BingoTileVisual;
  state: TileState;
}

/** Art backdrop, the scrim under the task text, and the completed hatch over the art. */
export function BingoTileArt({ visual, state }: BingoTileArtProps): React.JSX.Element | null {
  if (!visual.hasVisual) return null;
  return (
    <>
      <Box
        component="img"
        src={visual.src}
        alt=""
        aria-hidden
        onError={visual.onError}
        sx={{
          position: 'absolute',
          top: '4%',
          left: '8%',
          right: '8%',
          height: '58%',
          objectFit: 'contain',
          objectPosition: 'center top',
          pointerEvents: 'none',
          opacity: state === 'idle' ? 1 : 0.82,
          // GE sprites are native 32x32 pixel art, and a smoothed upscale
          // blurs them, so force a crisp blocky enlargement instead (curated
          // renders are already high-res, so this is a no-op there).
          imageRendering: visual.hasArt ? undefined : 'pixelated',
        }}
      />
      <Box
        aria-hidden
        sx={(theme) => ({
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '60%',
          pointerEvents: 'none',
          background: tileScrim(theme, state),
        })}
      />
      {/* Completed hatch over art, echoing the text-only tile's pattern cue so
          the state is never color-only. Pending tiles skip it: the hourglass
          badge is their cue, and the same hatch would read as a variant of
          completed rather than its own state. */}
      {state === 'completed' && <CompletedHatch />}
    </>
  );
}

function CompletedHatch(): React.JSX.Element {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        backgroundImage: `repeating-linear-gradient(135deg, ${alpha(
          '#ffffff',
          0.07,
        )} 0px, ${alpha('#ffffff', 0.07)} 2px, transparent 2px, transparent 10px)`,
      }}
    />
  );
}
