import { useState } from 'react';
import { tileStateOf, type TileState } from './bingoTileColors';
import { pointsLabelFor, targetLabel, type BingoTileType } from './bingoTileFormat';
import { BingoTileArt } from './BingoTileArt';
import { BingoTileCard } from './BingoTileCard';
import { BingoTileDetailDialog } from './BingoTileDetailDialog';
import { BingoTileLabel } from './BingoTileLabel';
import { BingoTilePointsBadge } from './BingoTilePointsBadge';
import { BingoTileStateBadge } from './BingoTileStateBadge';
import { sizeTierFor } from './tileSizeTier';
import { useBingoTileVisual } from './useBingoTileVisual';

export interface BingoTileProps {
  task: string;
  completed: boolean;
  /**
   * True when a screenshot submission for this tile, from the caller's own
   * team, is awaiting admin review (Drops tiles only, since KC/XP tiles
   * auto-verify from the hiscores and never go through this state). Ignored
   * whenever `completed` is also true: a completed tile always renders as
   * completed, never pending.
   */
  pendingByMyTeam?: boolean;
  /** Name of the caller's own team, for the completed-state detail dialog copy. */
  myTeamName?: string;
  /** Point value of the tile, always shown. */
  points: number;
  /** Tile category, used for the detail dialog's target line and art fallback logic. */
  type?: BingoTileType;
  /** The KC/XP/drop-count goal for the tile, if the board defines one. */
  targetValue?: number | null;
  /**
   * The tile's JS-computed square size in px, from BingoBoard's desktop
   * fit-to-viewport sizing (see `useFitTileSize.ts`). Omitted on mobile,
   * where the tile keeps sizing itself from the grid column (`1fr`) and
   * MUI's viewport-breakpoint `{ xs, sm }` responsive values.
   */
  size?: number;
}

function ariaLabelFor(summary: string, state: TileState): string {
  if (state === 'completed') return `${summary} Completed by your team. Activate for details.`;
  if (state === 'pending') return `${summary} Pending review for your team. Activate for details.`;
  return `${summary} Activate for details.`;
}

/**
 * A single board square. Doubles as the long-task-text affordance: a tooltip
 * surfaces the full task on desktop hover, and the tile is a keyboard- and
 * tap-reachable button that opens a detail dialog with the full text.
 *
 * Tiles whose task resolves to curated art show it as the backdrop, echoing
 * the old Excel board's icon-per-square look (see `useBingoTileVisual`).
 */
export function BingoTile(props: BingoTileProps): React.JSX.Element {
  const { task, completed, pendingByMyTeam, myTeamName, points, type, targetValue, size } = props;
  const [open, setOpen] = useState(false);
  const state = tileStateOf(completed, pendingByMyTeam);
  const visual = useBingoTileVisual({ task, type });
  const tier = sizeTierFor(size);
  const pointsLabel = pointsLabelFor(points);

  return (
    <>
      <BingoTileCard
        task={task}
        ariaLabel={ariaLabelFor(`${task}. Worth ${pointsLabel}.`, state)}
        state={state}
        hasVisual={visual.hasVisual}
        onActivate={() => setOpen(true)}
      >
        <BingoTileArt visual={visual} state={state} />
        <BingoTilePointsBadge points={points} hasVisual={visual.hasVisual} tier={tier} />
        <BingoTileStateBadge state={state} tier={tier} />
        <BingoTileLabel
          task={task}
          completed={completed}
          hasVisual={visual.hasVisual}
          tier={tier}
        />
      </BingoTileCard>
      <BingoTileDetailDialog
        open={open}
        onClose={() => setOpen(false)}
        body={{
          task,
          pointsLabel,
          type,
          target: targetLabel(type, targetValue),
          state,
          myTeamName,
          visual,
        }}
      />
    </>
  );
}
