import { getApiOrigin } from '../../../../utils/getApiOrigin';

export function adminUrl(path: string): string {
  return `${getApiOrigin()}/api/admin${path}`;
}

export function bingoUrl(path: string): string {
  return `${getApiOrigin()}/api/bingo${path}`;
}

/** Message of an Error, otherwise the fallback. */
export function messageOf(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}
