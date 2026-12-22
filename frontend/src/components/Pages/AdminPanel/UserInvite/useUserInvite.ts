import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { describeApiError } from '../../../../utils/apiError';
import { getApiOrigin } from '../../../../utils/getApiOrigin';

const invitesUrl = (): string => `${getApiOrigin()}/api/admin/invites`;

/**
 * Frozen contract (TEAM-BRIEF.md, Track A #1):
 *   POST   /api/admin/invites      { role?, expiresInHours? } -> { id, url, role, expiresAt, createdAt }
 *   GET    /api/admin/invites      -> { invites: [{ id, url, role, createdAt, expiresAt, usedAt, usedBy, revokedAt }] }
 *   DELETE /api/admin/invites/:id  -> revoke
 *
 * The brief leaves it to the backend whether `url` is reconstructable on GET
 * (returned every time) or only available at creation (null afterward). This
 * hook and UI handle both: `url` is typed `string | null` everywhere, and the
 * "just created" invite (which always has the url from the POST response) is
 * what the copy affordance relies on if GET later nulls it out.
 */

export type InviteRole = 'user' | 'moderator' | 'admin';

export const INVITE_ROLES: InviteRole[] = ['user', 'moderator', 'admin'];

export type ExpiryPreset = { label: string; hours: number };

export const EXPIRY_PRESETS: ExpiryPreset[] = [
  { label: '24 hours', hours: 24 },
  { label: '48 hours', hours: 48 },
  { label: '72 hours (default)', hours: 72 },
  { label: '7 days', hours: 168 },
  { label: '30 days', hours: 720 },
];

export type Invite = {
  id: string;
  url: string | null;
  role: string;
  createdAt: string;
  expiresAt: string;
  usedAt: string | null;
  usedBy: string | null;
  revokedAt: string | null;
};

export type InviteStatus = 'active' | 'used' | 'expired' | 'revoked';

export function getInviteStatus(invite: Invite, now: Date = new Date()): InviteStatus {
  if (invite.revokedAt) return 'revoked';
  if (invite.usedAt) return 'used';
  if (new Date(invite.expiresAt).getTime() <= now.getTime()) return 'expired';
  return 'active';
}

type CreateInviteJson = {
  id?: string;
  url?: string;
  role?: string;
  expiresAt?: string;
  createdAt?: string;
  error?: string;
};

type ListInvitesJson = {
  invites?: Invite[];
  error?: string;
};

type SetInvites = Dispatch<SetStateAction<Invite[]>>;

type InviteListLoad = { permissionDenied: true } | { permissionDenied: false; invites: Invite[] };

async function requestInvites(): Promise<InviteListLoad> {
  const res = await fetchWithAuth(invitesUrl());
  if (!res.ok) {
    const info = await describeApiError(res, 'Failed to load invites');
    if (info.isPermissionError) return { permissionDenied: true };
    throw new Error(info.message);
  }
  const json: ListInvitesJson = await res.json().catch((): ListInvitesJson => ({}));
  return { permissionDenied: false, invites: Array.isArray(json.invites) ? json.invites : [] };
}

async function requestCreateInvite(role: InviteRole, expiresInHours: number): Promise<Invite> {
  const res = await fetchWithAuth(invitesUrl(), {
    method: 'POST',
    body: JSON.stringify({ role, expiresInHours }),
  });
  const json: CreateInviteJson = await res.json().catch((): CreateInviteJson => ({}));
  if (!res.ok || !json.id || !json.url || !json.expiresAt || !json.createdAt) {
    throw new Error(json.error ?? res.statusText ?? 'Unexpected response.');
  }
  return {
    id: json.id,
    url: json.url,
    role: json.role ?? role,
    createdAt: json.createdAt,
    expiresAt: json.expiresAt,
    usedAt: null,
    usedBy: null,
    revokedAt: null,
  };
}

async function requestRevokeInvite(id: string): Promise<void> {
  const res = await fetchWithAuth(`${invitesUrl()}/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    const json: { error?: string } = await res.json().catch((): { error?: string } => ({}));
    throw new Error(json.error ?? res.statusText);
  }
}

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}

interface InviteListState {
  invites: Invite[];
  setInvites: SetInvites;
  loading: boolean;
  error: string | null;
  // True when the gating GET (invite list) 401/403'd. The page shows
  // PageLayout's permission-denied state instead of an empty invite list
  // (same pattern as BingoDetails/BoardBuilder/BingoOverview).
  permissionDenied: boolean;
  refresh: () => Promise<void>;
}

function useInviteList(): InviteListState {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const onLoaded = useCallback((result: InviteListLoad) => {
    setPermissionDenied(result.permissionDenied);
    if (!result.permissionDenied) setInvites(result.invites);
    setLoading(false);
  }, []);

  const onLoadFailed = useCallback((cause: unknown) => {
    setError(errorMessage(cause, 'Failed to load invites.'));
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    await requestInvites().then(onLoaded, onLoadFailed);
  }, [onLoaded, onLoadFailed]);

  // Initial state is already loading with no error, so the first load skips
  // the resets that `refresh` does.
  useEffect(() => {
    void requestInvites().then(onLoaded, onLoadFailed);
  }, [onLoaded, onLoadFailed]);

  return { invites, setInvites, loading, error, permissionDenied, refresh };
}

interface GenerateInviteState {
  generating: boolean;
  generateError: string | null;
  justCreated: Invite | null;
  generateInvite: (role: InviteRole, expiresInHours: number) => Promise<void>;
  dismissJustCreated: () => void;
  dismissGenerateError: () => void;
}

function useGenerateInvite(setInvites: SetInvites): GenerateInviteState {
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [justCreated, setJustCreated] = useState<Invite | null>(null);

  const generateInvite = useCallback(
    async (role: InviteRole, expiresInHours: number) => {
      setGenerating(true);
      setGenerateError(null);
      try {
        const created = await requestCreateInvite(role, expiresInHours);
        setJustCreated(created);
        // Prepend rather than refetch: GET may null out `url` per the brief's
        // documented per-backend choice, so this freshly created row (straight
        // from the POST response) is the one guaranteed place the link shows.
        setInvites((prev) => [created, ...prev]);
      } catch (error) {
        setGenerateError(errorMessage(error, 'Failed to generate invite.'));
      } finally {
        setGenerating(false);
      }
    },
    [setInvites],
  );

  const dismissJustCreated = useCallback(() => setJustCreated(null), []);
  const dismissGenerateError = useCallback(() => setGenerateError(null), []);

  return {
    generating,
    generateError,
    justCreated,
    generateInvite,
    dismissJustCreated,
    dismissGenerateError,
  };
}

interface RevokeInviteState {
  revokingId: string | null;
  revokeError: string | null;
  revokeInvite: (id: string) => Promise<void>;
  dismissRevokeError: () => void;
}

function useRevokeInvite(setInvites: SetInvites): RevokeInviteState {
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);

  const revokeInvite = useCallback(
    async (id: string) => {
      setRevokingId(id);
      setRevokeError(null);
      try {
        await requestRevokeInvite(id);
        setInvites((prev) =>
          prev.map((inv) =>
            inv.id === id ? { ...inv, revokedAt: new Date().toISOString() } : inv,
          ),
        );
      } catch (error) {
        setRevokeError(errorMessage(error, 'Failed to revoke invite.'));
      } finally {
        setRevokingId(null);
      }
    },
    [setInvites],
  );

  const dismissRevokeError = useCallback(() => setRevokeError(null), []);

  return { revokingId, revokeError, revokeInvite, dismissRevokeError };
}

export interface UserInviteState
  extends Omit<InviteListState, 'setInvites' | 'refresh'>,
    GenerateInviteState,
    RevokeInviteState {
  refresh: () => Promise<void>;
}

/**
 * Drives /AdminPanel/UserInvite: list + generate + revoke against the admin
 * invites contract above. Mirrors the loading/error/dismiss shape used by
 * useMaintenance.ts and useTeamData.ts elsewhere in AdminPanel.
 */
export function useUserInvite(): UserInviteState {
  const { setInvites, ...list } = useInviteList();
  const generate = useGenerateInvite(setInvites);
  const revoke = useRevokeInvite(setInvites);
  return { ...list, ...generate, ...revoke };
}
