import type { Location } from 'react-router-dom';
import type { JsonValue } from '../../../../utils/JsonValue';

function readField(value: JsonValue | undefined, key: string): JsonValue | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  return value[key];
}

/** The page a user was denied on, when they are sitting on /unauthorized. */
export function readDeniedReturnPath(location: Location): string | null {
  if (location.pathname !== '/unauthorized') return null;
  const state: JsonValue = location.state;
  const pathname = readField(readField(state, 'from'), 'pathname');
  if (typeof pathname !== 'string') return null;
  // Same-origin paths only: a leading "//" would be read as a protocol-relative URL.
  if (!pathname.startsWith('/') || pathname.startsWith('//')) return null;
  return pathname;
}
