export interface User {
  id: string;
  username: string;
  nickname?: string | null;
  email?: string;
  role: 'user' | 'admin' | 'moderator';
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
  rememberMe: boolean;
}

export interface LoginData {
  user: User;
  expiresAt: string;
}

export interface LoginResponse {
  success: boolean;
  data: LoginData;
  error?: string;
}

export interface LoginModalContextValue {
  openLogin: () => void;
  closeLogin: () => void;
  prefetchLoginModal: () => void;
  isOpen: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  loginWithCredentials: (credentials: LoginCredentials) => Promise<void>;
  /**
   * Drops a fully-formed session (user) straight into state without hitting
   * /api/auth/login. Used by the invite-accept flow, whose
   * POST /api/invites/:token/accept response is shaped identically to a
   * login response (same JWT-signing code path server-side) so the new user
   * lands signed in immediately instead of being bounced to a login step.
   * The token itself is never part of this: both endpoints set it as an
   * httpOnly cookie (issue #53), never in the response body.
   */
  completeSession: (session: { user: User }) => void;
  user: User | null;
  logout: () => void;
  /** False until the mount-time /me rehydration has settled (or immediately true when there's no session marker). */
  authReady: boolean;
}
