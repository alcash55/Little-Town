import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { adminUrl, responseErrorMessage } from './drafterApi';
import type { SideAccount } from './drafterTypes';

export type SideAccountsOutcome =
  { kind: 'ok'; accounts: SideAccount[] } | { kind: 'failed'; message: string };

export type AddSideOutcome =
  { kind: 'ok'; account: SideAccount } | { kind: 'failed'; message: string };

interface DataBody<T> {
  data?: T;
}

function sideAccountsUrl(playerRsn: string): string {
  return adminUrl(`/bingo/players/${encodeURIComponent(playerRsn)}/side-accounts`);
}

export async function fetchSideAccounts(playerRsn: string): Promise<SideAccountsOutcome> {
  try {
    const res = await fetchWithAuth(sideAccountsUrl(playerRsn));
    if (!res.ok) throw new Error(`Failed to load side accounts: ${res.statusText}`);
    const json: DataBody<SideAccount[]> = await res.json();
    return { kind: 'ok', accounts: json.data ?? [] };
  } catch (error) {
    return { kind: 'failed', message: String(error) };
  }
}

interface AddSideInput {
  playerRsn: string;
  rsn: string;
  notes: string | undefined;
}

export async function postSideAccount(input: AddSideInput): Promise<AddSideOutcome> {
  try {
    const res = await fetchWithAuth(sideAccountsUrl(input.playerRsn), {
      method: 'POST',
      body: JSON.stringify({ rsn: input.rsn, notes: input.notes }),
    });
    if (!res.ok) throw new Error(await responseErrorMessage(res));
    const json: DataBody<SideAccount> = await res.json();
    if (!json.data) throw new Error('Missing side account in response');
    return { kind: 'ok', account: json.data };
  } catch (error) {
    return { kind: 'failed', message: String(error) };
  }
}

interface DeleteSideInput {
  playerRsn: string;
  sideAccountId: string;
}

/** Returns an error message, or null when the side account was removed. */
export async function deleteSideAccount(input: DeleteSideInput): Promise<string | null> {
  try {
    const res = await fetchWithAuth(`${sideAccountsUrl(input.playerRsn)}/${input.sideAccountId}`, {
      method: 'DELETE',
    });
    if (res.ok) return null;
    return String(new Error(`Failed to remove side account: ${res.statusText}`));
  } catch (error) {
    return String(error);
  }
}
