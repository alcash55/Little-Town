import { useMemo, useState } from 'react';
import { getTileCell } from './helpers';
import type { MyTeamDataResponse, PlayerRow, TileInfo } from './useTeamData';

export interface TeamDataFilters {
  search: string;
  setSearch: (search: string) => void;
  hideEmpty: boolean;
  setHideEmpty: (hideEmpty: boolean) => void;
  players: PlayerRow[];
  tiles: TileInfo[];
}

export function useTeamDataFilters(data: MyTeamDataResponse | null): TeamDataFilters {
  const [search, setSearch] = useState('');
  const [hideEmpty, setHideEmpty] = useState(false);
  const allPlayers = data?.players;
  const allTiles = data?.tiles;

  const players = useMemo(() => {
    if (!allPlayers) return [];
    const q = search.trim().toLowerCase();
    return allPlayers.filter((p) => !q || p.rsn.toLowerCase().includes(q));
  }, [allPlayers, search]);

  const tiles = useMemo(() => {
    if (!allTiles) return [];
    if (!hideEmpty) return allTiles;
    return allTiles.filter((tile) => players.some((p) => getTileCell(tile, p).state !== 'none'));
  }, [allTiles, players, hideEmpty]);

  return { search, setSearch, hideEmpty, setHideEmpty, players, tiles };
}
