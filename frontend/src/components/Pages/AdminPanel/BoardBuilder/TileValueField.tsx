import type { ReactElement } from 'react';
import { MIN_AMOUNT } from './boardTiles';
import { TileNumberField } from './TileNumberField';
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
        <TileNumberField
          id="kc"
          label="Number of Kills"
          min={MIN_AMOUNT}
          value={props.tileKillCount}
          onChange={props.setTileKillCount}
        />
      );
    case 'Experience':
      return (
        <TileNumberField
          id="xp"
          label="Total Experience"
          min={MIN_AMOUNT}
          value={props.tileExperience}
          onChange={props.setTileExperience}
        />
      );
    case 'Drops':
      return (
        <TileNumberField
          id="drops"
          label="How many drops?"
          min={MIN_AMOUNT}
          value={props.tileDropsAmount}
          onChange={props.setTileDropsAmount}
        />
      );
  }
}
