import { fetchWithAuth } from './fetchWithAuth';
import { cachedFetch } from './cachedFetch';
import { getApiOrigin } from './getApiOrigin';

const BASEURL = getApiOrigin();

export function getSkills(): Promise<string[]> {
  return cachedFetch('osrs:skills', async () => {
    const response = await fetchWithAuth(`${BASEURL}/api/hiscores/skills/list`);
    if (response.ok) return response.json();
    throw new Error(`Failed to fetch skills: ${response.statusText}`);
  });
}
