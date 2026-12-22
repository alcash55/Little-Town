import type { ReactElement } from 'react';
import { TextField } from '@mui/material';
import type { TileFormState } from './useTileForm';

type Props = Pick<
  TileFormState,
  | 'tileType'
  | 'tileKillCount'
  | 'setTileKillCount'
  | 'tileExperience'
  | 'setTileExperience'
  | 'tileDropsAmount'
  | 'setTileDropsAmount'
>;

/** The one numeric field that depends on the selected tile type. */
export function TileValueField(props: Props): ReactElement {
  switch (props.tileType.name) {
    case 'Kill Count':
      return (
        <TextField
          id="kc"
          label="Number of Kills"
          type="number"
          required
          fullWidth
          value={props.tileKillCount ?? ''}
          onChange={(e) => props.setTileKillCount(Number(e.target.value))}
        />
      );
    case 'Experience':
      return (
        <TextField
          id="xp"
          label="Total Experience"
          type="number"
          required
          fullWidth
          value={props.tileExperience ?? ''}
          onChange={(e) => props.setTileExperience(Number(e.target.value))}
        />
      );
    case 'Drops':
      return (
        <TextField
          id="drops"
          label="How many drops?"
          type="number"
          required
          fullWidth
          value={props.tileDropsAmount ?? ''}
          onChange={(e) => props.setTileDropsAmount(Number(e.target.value))}
        />
      );
  }
}
