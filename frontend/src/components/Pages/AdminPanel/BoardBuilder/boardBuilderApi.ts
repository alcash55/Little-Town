import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { cachedFetch } from '../../../../utils/cachedFetch';
import { describeApiError } from '../../../../utils/apiError';
import { getApiOrigin } from '../../../../utils/getApiOrigin';
import type { Tile } from './boardTiles';

const adminUrl = (path: string): string => `${getApiOrigin()}/api/admin${path}`;

const UNREACHABLE_MESSAGE = 'Unable to reach the server. Please try again.';

export function draftKey(bingoId: string): string {
  return `bingoBoard:${bingoId}`;
}

export function saveDraft(bingoId: string | null, tiles: Tile[]): void {
  if (bingoId) localStorage.setItem(draftKey(bingoId), JSON.stringify(tiles));
}

export function clearDraft(bingoId: string | null): void {
  if (bingoId) localStorage.removeItem(draftKey(bingoId));
}

interface ItemMapping {
  name: string;
}

/** Fetch all items in OSRS. */
export function getItemMappings(): Promise<string[]> {
  return cachedFetch('osrs:items', async () => {
    const res = await fetch('https://prices.runescape.wiki/api/v1/osrs/mapping', {
      headers: { 'User-Agent': 'https://littletown.gay/' },
    });
    if (!res.ok) throw new Error(`Failed to fetch items: ${res.status}`);
    const data: unknown = await res.json();
    if (!Array.isArray(data)) throw new Error('Unexpected item mapping response shape');
    return data.map((item: ItemMapping) => item.name);
  });
}

/** What the mount-time load learned. Absent keys mean "leave that state alone". */
export interface BoardLoadPatch {
  bingoId?: string;
  boardSize?: number;
  noBingo?: boolean;
  permissionDenied?: boolean;
  loadError?: string;
  board?: Tile[];
  boardFromBackend?: boolean;
}

interface DetailsBody {
  data?: { id?: string; boardSize?: number } | null;
}

interface BoardBody {
  data?: Tile[] | null;
}

interface Step {
  patch: BoardLoadPatch;
  /** True when the load is finished and the localStorage fallback must be skipped. */
  done: boolean;
}

async function failedStep(res: Response, fallback: string): Promise<Step> {
  const info = await describeApiError(res, fallback);
  if (info.isPermissionError) return { patch: { permissionDenied: true }, done: true };
  return { patch: res.status === 404 ? {} : { loadError: info.message }, done: false };
}

async function loadDetails(): Promise<Step> {
  const res = await fetchWithAuth(adminUrl('/bingo/details'));
  if (!res.ok) return failedStep(res, 'Failed to load bingo details');
  const body: DetailsBody = await res.json();
  const id = body.data?.id;
  if (!id) return { patch: { noBingo: true }, done: true };
  const boardSize = body.data?.boardSize;
  return { patch: boardSize ? { bingoId: id, boardSize } : { bingoId: id }, done: false };
}

async function loadBackendBoard(): Promise<Step> {
  const res = await fetchWithAuth(adminUrl('/bingo/board'));
  if (!res.ok) return failedStep(res, 'Failed to load board');
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return { patch: {}, done: false };
  const body: BoardBody = await res.json();
  if (Array.isArray(body.data) && body.data.length > 0) {
    return { patch: { board: body.data, boardFromBackend: true }, done: true };
  }
  return { patch: {}, done: false };
}

function loadLocalDraft(bingoId: string | undefined): Tile[] | null {
  const saved = bingoId ? localStorage.getItem(draftKey(bingoId)) : null;
  if (!saved) return null;
  try {
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch (error) {
    console.error('Failed to parse saved board', { error });
    return null;
  }
}

// Deliberately NOT gated on a stored `authToken`. It used to be, which
// silently broke the whole page under `bun dev`: ProtectedRoute bypasses
// auth in dev (see ProtectedRoute.tsx) and the backend's `protect` does
// the same for a missing token when ALLOW_DEV_AUTH=true, so an admin can
// legitimately be on this page with no token in localStorage. The gate
// then skipped both GETs entirely and fell through to the localStorage
// draft, an empty Board Builder with no error, for a board that exists
// and loads fine on every other admin page (which all call fetchWithAuth
// unconditionally). Let the request go out and let the response decide:
// a real 401/403 still lands in the permission-denied branch.
async function loadFromBackend(): Promise<{ patch: BoardLoadPatch; done: boolean }> {
  let patch: BoardLoadPatch = {};
  try {
    const details = await loadDetails();
    patch = details.patch;
    if (details.done) return { patch, done: true };
    const board = await loadBackendBoard();
    patch = { ...patch, ...board.patch };
    return { patch, done: board.done };
  } catch (error) {
    console.error('Failed to fetch board from backend, falling back to localStorage', { error });
    return { patch: { ...patch, loadError: UNREACHABLE_MESSAGE }, done: false };
  }
}

/** Loads the active bingo's board from the backend, falling back to the local draft. */
export async function loadBoardState(): Promise<BoardLoadPatch> {
  const backend = await loadFromBackend();
  if (backend.done) return backend.patch;
  const draft = loadLocalDraft(backend.patch.bingoId);
  return draft ? { ...backend.patch, board: draft } : backend.patch;
}

export type SubmitOutcome = { ok: true } | { ok: false; message: string };

export async function sendBoard(args: {
  board: Tile[];
  isExisting: boolean;
}): Promise<SubmitOutcome> {
  const response = await fetchWithAuth(adminUrl('/bingo/board'), {
    method: args.isExisting ? 'PUT' : 'POST',
    body: JSON.stringify(args.board),
  });
  if (response.ok) return { ok: true };
  const info = await describeApiError(response, 'Failed to save board');
  return { ok: false, message: info.message };
}
