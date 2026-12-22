import { useEffect, useState } from 'react';
import { getActivities } from '../../../../utils/getActivities';
import { getSkills } from '../../../../utils/getSkills';
import { getItemMappings } from './boardBuilderApi';

export interface AutocompleteData {
  activities: string[];
  skills: string[];
  items: string[];
  loading: boolean;
}

const logLoadFailure =
  (resource: string) =>
  (cause: unknown): void => {
    console.error('Failed to load autocomplete data', {
      resource,
      message: cause instanceof Error ? cause.message : cause,
    });
  };

/** Loads the OSRS lists behind the task autocomplete; each fails independently. */
export function useAutocompleteData(): AutocompleteData {
  const [activities, setActivities] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [items, setItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getActivities().then(setActivities).catch(logLoadFailure('activities'));
    getSkills().then(setSkills).catch(logLoadFailure('skills'));
    getItemMappings()
      .then(setItems)
      .catch(logLoadFailure('items'))
      .finally(() => setLoading(false));
  }, []);

  return { activities, skills, items, loading };
}
