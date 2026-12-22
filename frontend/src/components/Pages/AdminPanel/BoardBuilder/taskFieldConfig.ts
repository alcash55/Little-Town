import type { TileTypeName } from './boardTiles';

export type TaskOptionSource = 'activities' | 'skills' | 'items';

interface TaskFieldConfig {
  label: string;
  /** Appended to `tile-task-` for the create form's input id. */
  idSuffix: string;
  source: TaskOptionSource;
}

export const TASK_FIELDS: Record<TileTypeName, TaskFieldConfig> = {
  'Kill Count': { label: 'Boss / Monster / Mini Game', idSuffix: 'kc', source: 'activities' },
  Experience: { label: 'Skill', idSuffix: 'xp', source: 'skills' },
  Drops: { label: 'Item Name', idSuffix: 'drops', source: 'items' },
};
