import { Stack } from '@mui/material';
import type { PlayerRow, TileInfo } from './useTeamData';
import { MobilePlayerPanel } from './MobilePlayerPanel';

export type TeamDataMobileListProps = {
  tiles: TileInfo[];
  players: PlayerRow[];
};

/**
 * Mobile strategy: a pinched 10-player × 20-tile grid is unusable at 390px —
 * an accordion per player (collapsed by default) beats it, since a phone
 * user is almost always checking one player (usually themselves) at a time,
 * not scanning the whole team like on desktop.
 */
export function TeamDataMobileList({ tiles, players }: TeamDataMobileListProps): React.JSX.Element {
  return (
    <Stack spacing={1} sx={{ width: '100%' }}>
      {players.map((p) => (
        <MobilePlayerPanel key={p.playerId} player={p} tiles={tiles} />
      ))}
    </Stack>
  );
}
