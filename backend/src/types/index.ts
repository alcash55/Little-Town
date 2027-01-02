export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface HiscoreData {
  name: string;
  skills: Array<{
    id: number;
    name: string;
    rank: number;
    level: number;
    xp: number;
  }>;
  activities: Array<{ id: number; name: string; rank: number; kc: number }>;
  updatedAt: Date;
}

export type BingoStatus = "draft" | "active" | "complete" | "archived";

export interface BingoTeam {
  id: string;
  name: string;
  sortOrder: number;
}

export interface BingoConfig {
  id?: string;
  name: string;
  description?: string;
  status?: BingoStatus;
  startDate: string;
  endDate: string;
  boardSize: number;
  numberOfTeams?: number;
  teams: string[];
  teamObjects?: BingoTeam[];
  tasks: string[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  /** Set once the bingo ends. `missing` names accounts that kept their last score. */
  finalRefresh?: { finished: boolean; missing: string[] };
  /** Set while a planned bingo is past its start date and has not started. */
  startWait?: StartWait;
  /** Admin routes only. Accounts in a started bingo without a starting score. */
  missingBaselines?: string[];
}

/** An account that has no starting score yet. */
export interface WaitingAccount {
  rsn: string;
  /** False when the hiscores have no such name, so trying again will not help. */
  found: boolean;
}

export interface StartWait {
  accounts: WaitingAccount[];
  /** True once the end date has passed too. The bingo then needs new dates. */
  ended: boolean;
}

export interface SideAccount {
  id: string;
  player_id: string;
  rsn: string;
  notes: string | null;
  added_by: string | null;
  added_at: string;
}

export interface User {
  sessionVersion?: number;
  id: string;
  username: string;
  nickname?: string | null;
  email?: string;
  role: "user" | "admin" | "moderator";
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

// The JWT itself is never in this response body (issue #53) — it's set as
// an httpOnly cookie by setAuthCookie (see lib/session.ts) instead, so it
// isn't readable by client-side JS.
export interface LoginResponse {
  user: User;
  expiresAt: string;
}

export interface ErrorResponse {
  error: string;
  code?: string;
  details?: any;
}
