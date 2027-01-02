export type Tile =
  | { type: 'Kill Count'; task: string; points: number; killCount: number }
  | { type: 'Experience'; task: string; points: number; experience: number }
  | { type: 'Drops'; task: string; points: number; dropsAmount: number };

/** What a number field holds: a number, null once cleared, undefined before anyone typed. */
export type NumberInput = number | null | undefined;

// The API refuses anything lower too (boardTileSchema in backend/src/lib/validation.ts).
/** A free space can be worth nothing. */
export const MIN_POINTS = 0;
/** A target of 0 would complete the tile for every team at once. */
export const MIN_AMOUNT = 1;

export function isWholeNumber(value: NumberInput, min: number): value is number {
  return Number.isInteger(value) && Number(value) >= min;
}

/** The numbers sit outside the tile because a field can be blank while someone types. */
export type EditingTile = {
  index: number;
  tile: Tile;
  points: NumberInput;
  /** The kill count, XP or drops amount, whichever the tile's type uses. */
  amount: NumberInput;
};

export type TileTypeName = Tile['type'];
export type TileTypeOption = { name: TileTypeName; value: number };

export const TILE_TYPE_OPTIONS: TileTypeOption[] = [
  { name: 'Kill Count', value: 1 },
  { name: 'Experience', value: 2 },
  { name: 'Drops', value: 3 },
];

export const DEFAULT_TILE_TYPE: TileTypeOption = { name: 'Kill Count', value: 1 };

export interface TileFormValues {
  type: TileTypeName;
  task: string;
  points: NumberInput;
  killCount: NumberInput;
  experience: NumberInput;
  dropsAmount: NumberInput;
}

/** The fields an edit can change. */
export interface TilePatch {
  task?: string;
  points?: NumberInput;
  amount?: NumberInput;
}

/** Returns the tile the form describes, or null while a required field is missing. */
export function buildTile(form: TileFormValues): Tile | null {
  const { task, points, killCount, experience, dropsAmount } = form;
  if (!task || !isWholeNumber(points, MIN_POINTS)) return null;
  switch (form.type) {
    case 'Kill Count':
      return isWholeNumber(killCount, MIN_AMOUNT)
        ? { type: 'Kill Count', task, points, killCount }
        : null;
    case 'Experience':
      return isWholeNumber(experience, MIN_AMOUNT)
        ? { type: 'Experience', task, points, experience }
        : null;
    case 'Drops':
      return isWholeNumber(dropsAmount, MIN_AMOUNT)
        ? { type: 'Drops', task, points, dropsAmount }
        : null;
  }
}

function tileAmount(tile: Tile): number {
  switch (tile.type) {
    case 'Kill Count':
      return tile.killCount;
    case 'Experience':
      return tile.experience;
    case 'Drops':
      return tile.dropsAmount;
  }
}

export function startEdit(index: number, tile: Tile): EditingTile {
  // An old tile can lack its amount. Null shows the error that explains why Save is off.
  return { index, tile, points: tile.points, amount: tileAmount(tile) ?? null };
}

/** Returns the edited tile, or null while one of its numbers is not valid. */
export function applyEdit({ tile, points, amount }: EditingTile): Tile | null {
  if (!isWholeNumber(points, MIN_POINTS) || !isWholeNumber(amount, MIN_AMOUNT)) return null;
  switch (tile.type) {
    case 'Kill Count':
      return { ...tile, points, killCount: amount };
    case 'Experience':
      return { ...tile, points, experience: amount };
    case 'Drops':
      return { ...tile, points, dropsAmount: amount };
  }
}
