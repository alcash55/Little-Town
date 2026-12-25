import { fetchWithAuth } from './fetchWithAuth';
import { cachedFetch } from './cachedFetch';
import { getApiOrigin } from './getApiOrigin';

const BASEURL = getApiOrigin();

export function getActivities(): Promise<string[]> {
  return cachedFetch('osrs:activities', async () => {
    const response = await fetchWithAuth(`${BASEURL}/api/hiscores/activities/list`);
    if (response.ok) return response.json();
    throw new Error(`Failed to fetch activities: ${response.statusText}`);
  });
}
