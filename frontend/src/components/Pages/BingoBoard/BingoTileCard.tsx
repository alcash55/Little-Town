import type { KeyboardEvent, ReactNode } from 'react';
import { Box, Tooltip } from '@mui/material';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import { appColors } from '../../../layout/Theme';
import type { TileState } from './bingoTileColors';
import { tileCardSx } from './tileCardSx';

interface BingoTileCardProps {
  task: string;
  ariaLabel: string;
  state: TileState;
  hasVisual: boolean;
  onActivate: () => void;
  children: ReactNode;
}

function activateOnKey(event: KeyboardEvent, onActivate: () => void): void {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  onActivate();
}

/**
 * The tile surface: a keyboard- and tap-reachable button wrapped in a tooltip
 * that surfaces the full task on desktop hover.
 */
export function BingoTileCard({
  task,
  ariaLabel,
  state,
  hasVisual,
  onActivate,
  children,
}: BingoTileCardProps): React.JSX.Element {
  return (
    <Tooltip title={task} enterDelay={400} enterTouchDelay={100000} disableInteractive>
      <Box
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-label={ariaLabel}
        onClick={onActivate}
        onKeyDown={(e) => activateOnKey(e, onActivate)}
        sx={(theme) => tileCardSx(theme, { state, hasVisual })}
      >
        {children}
        <Box
          aria-hidden
          className="bingo-tile-expand-hint"
          sx={{
            position: 'absolute',
            bottom: 4,
            right: 4,
            display: 'flex',
            opacity: 0,
            transition: 'opacity .15s ease',
          }}
        >
          <OpenInFullIcon sx={{ fontSize: 11, color: appColors.mutedText }} />
        </Box>
      </Box>
    </Tooltip>
  );
}
