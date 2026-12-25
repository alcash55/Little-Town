import { useEffect, useState } from 'react';
import { fetchWithAuth } from '../../utils/fetchWithAuth';
import { getApiOrigin } from '../../utils/getApiOrigin';
import type { JsonValue } from '../../utils/JsonValue';

type RsnLink = 'pending' | 'linked' | 'unlinked' | 'unknown';

function parseLink(body: JsonValue): RsnLink {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return 'unknown';
  const { data } = body;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 'unknown';
  if (data.rsn === null) return 'unlinked';
  return typeof data.rsn === 'string' ? 'linked' : 'unknown';
}

async function fetchRsnLink(): Promise<RsnLink> {
  try {
    const res = await fetchWithAuth(`${getApiOrigin()}/api/onboarding/rsn`);
    return res.ok ? parseLink(await res.json()) : 'unknown';
  } catch {
    return 'unknown';
  }
}

/** Whether `userId` has a RuneScape name linked. Fetches only while `userId` is set. */
export function useRsnLink(userId: string | null): RsnLink {
  const [answer, setAnswer] = useState<{ userId: string; link: RsnLink } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void fetchRsnLink().then((link) => {
      if (!cancelled) setAnswer({ userId, link });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return answer && answer.userId === userId ? answer.link : 'pending';
}
