import type { AddResult } from './drafterTypes';

/** Chip label for one RSN's add result. */
export function addResultLabel(rsn: string, result: AddResult): string {
  switch (result.status) {
    case 'ok':
      return rsn;
    case 'renamed':
      return `${result.originalRsn} → ${result.newRsn}`;
    case 'error':
      return result.message.includes('authorized')
        ? `${rsn}: not authorized by the admin API`
        : `${rsn}: ${result.message}`;
    default: {
      const unreachable: never = result;
      return unreachable;
    }
  }
}
