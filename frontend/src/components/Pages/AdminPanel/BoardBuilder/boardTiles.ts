export type Tile =
  | { type: 'Kill Count'; task: string; points: number; killCount: number }
  | { type: 'Experience'; task: string; points: number; experience: number }
  | { type: 'Drops'; task: string; points: number; dropsAmount: number };

/** What a points field holds: a number, null once cleared, undefined before anyone typed. */
export type PointsInput = number | null | undefined;

/** The API refuses anything else too (boardTileSchema in backend/src/lib/validation.ts). */
export function isValidPoints(points: PointsInput): points is number {
  return Number.isInteger(points) && Number(points) >= 1;
}

export type EditingTile = {
  index: number;
  tile: Tile;
  /** Kept outside the tile because the field can be blank while someone types. */
  points: PointsInput;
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
  points: PointsInput;
  killCount: number | undefined;
  experience: number | undefined;
  dropsAmount: number | undefined;
}

/** Fields an edit can change; the ones that do not apply to the tile's type are ignored. */
export interface TilePatch {
  task?: string;
  points?: PointsInput;
  killCount?: number;
  experience?: number;
  dropsAmount?: number;
}

/** Returns the tile the form describes, or null while a required field is missing. */
export function buildTile(form: TileFormValues): Tile | null {
  const { task, points } = form;
  if (!task || !isValidPoints(points)) return null;
  switch (form.type) {
    case 'Kill Count':
      return form.killCount === undefined
        ? null
        : { type: 'Kill Count', task, points, killCount: form.killCount };
    case 'Experience':
      return form.experience === undefined
        ? null
        : { type: 'Experience', task, points, experience: form.experience };
    case 'Drops':
      return form.dropsAmount === undefined
        ? null
        : { type: 'Drops', task, points, dropsAmount: form.dropsAmount };
  }
}

/** Applies an edit to everything but the points, which stay in the editing state. */
export function patchTile(tile: Tile, fields: TilePatch): Tile {
  const task = fields.task ?? tile.task;
  switch (tile.type) {
    case 'Kill Count':
      return { ...tile, task, killCount: fields.killCount ?? tile.killCount };
    case 'Experience':
      return { ...tile, task, experience: fields.experience ?? tile.experience };
    case 'Drops':
      return { ...tile, task, dropsAmount: fields.dropsAmount ?? tile.dropsAmount };
  }
}
