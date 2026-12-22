export type Tile =
  | { type: 'Kill Count'; task: string; points: number; killCount: number }
  | { type: 'Experience'; task: string; points: number; experience: number }
  | { type: 'Drops'; task: string; points: number; dropsAmount: number };

export type EditingTile = {
  index: number;
  tile: Tile;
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
  points: number | undefined;
  killCount: number | undefined;
  experience: number | undefined;
  dropsAmount: number | undefined;
}

/** Fields an edit can change; the ones that do not apply to the tile's type are ignored. */
export interface TilePatch {
  task?: string;
  points?: number;
  killCount?: number;
  experience?: number;
  dropsAmount?: number;
}

/** Returns the tile the form describes, or null while a required field is missing. */
export function buildTile(form: TileFormValues): Tile | null {
  const { task, points } = form;
  if (!task || points === undefined) return null;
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

export function patchTile(tile: Tile, fields: TilePatch): Tile {
  const task = fields.task ?? tile.task;
  const points = fields.points ?? tile.points;
  switch (tile.type) {
    case 'Kill Count':
      return { ...tile, task, points, killCount: fields.killCount ?? tile.killCount };
    case 'Experience':
      return { ...tile, task, points, experience: fields.experience ?? tile.experience };
    case 'Drops':
      return { ...tile, task, points, dropsAmount: fields.dropsAmount ?? tile.dropsAmount };
  }
}
