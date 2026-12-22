function readCached<T>(key: string): T | null {
  const cached = sessionStorage.getItem(key);
  if (!cached) return null;
  try {
    // JSON.parse returns `any`, so the entry is trusted as T: the same key is
    // only ever written by this module with the fetcher's result.
    const parsed: T = JSON.parse(cached);
    return parsed;
  } catch {
    sessionStorage.removeItem(key);
    return null;
  }
}

function writeCached<T>(key: string, data: T): boolean {
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    // sessionStorage quota exceeded (e.g. items list is large): skip caching.
    console.warn('cachedFetch: could not cache entry', { key, error });
    return false;
  }
}

/**
 * Fetches data and caches the result in sessionStorage for the tab session.
 * On subsequent calls, returns the cached value immediately without hitting the network.
 * The backend cron job handles data freshness for static data (skills, activities).
 */
export async function cachedFetch<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const cached = readCached<T>(key);
  if (cached !== null) return cached;

  const data = await fetcher();
  writeCached(key, data);
  return data;
}
