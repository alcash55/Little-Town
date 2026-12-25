import { Request, Response, NextFunction, RequestHandler } from "express";
import { z, ZodTypeAny } from "zod";
import { newPasswordSchema } from "./passwordPolicy.js";

/**
 * Validates req.body against a zod schema. Replaces req.body with the parsed
 * (and coerced/defaulted) result on success; responds 400 on failure.
 */
export function validateBody(schema: ZodTypeAny): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error.issues[0]?.message ?? "Invalid request body",
      });
    }
    req.body = result.data;
    next();
  };
}

// -------------------------------------------------------
// Bingo date order, shared by create, update, and clone. Dates stay loose
// strings (no ISO regex), but a value that does not parse, or an end that is
// not after the start, is rejected here instead of being stored. A date left
// out is skipped: an update may send only one of the two.
// -------------------------------------------------------

function checkDateOrder(
  dates: { start?: string; end?: string },
  names: { start: string; end: string },
  ctx: z.RefinementCtx
): void {
  const times: Record<"start" | "end", number | null> = {
    start: null,
    end: null,
  };
  for (const key of ["start", "end"] as const) {
    const value = dates[key];
    if (!value) continue;
    const time = Date.parse(value);
    if (Number.isNaN(time)) {
      ctx.addIssue({
        code: "custom",
        path: [names[key]],
        message: `${names[key]} must be a valid date`,
      });
      return;
    }
    times[key] = time;
  }
  if (times.start !== null && times.end !== null && times.end <= times.start) {
    ctx.addIssue({
      code: "custom",
      path: [names.end],
      message: `${names.end} must be after ${names.start}`,
    });
  }
}

export function pastStartMessage(
  start: string | undefined,
  name: string
): string | null {
  return start && Date.parse(start) <= Date.now()
    ? `${name} is in the past. Check the date and time.`
    : null;
}

/**
 * For new bingos only. The snapshot cron starts any draft whose start has
 * passed, so a past start would launch the bingo before it is set up. The
 * update route checks this itself: only it knows whether the bingo is a draft.
 */
function checkStartNotPast(
  start: string | undefined,
  name: string,
  ctx: z.RefinementCtx
): void {
  const message = pastStartMessage(start, name);
  if (message) ctx.addIssue({ code: "custom", path: [name], message });
}

// -------------------------------------------------------
// Bingo details (POST /bingo/details)
// -------------------------------------------------------

export const bingoDetailsSchema = z.object({
  name: z.string().min(1, "Bingo name is required"),
  start: z.string().optional(),
  end: z.string().optional(),
  size: z.number().int().positive().optional(),
  teams: z
    .array(z.string().min(1))
    .refine(
      (names) =>
        new Set(names.map((n) => n.trim().toLowerCase())).size === names.length,
      { message: "Team names must be unique" }
    )
    .optional(),
}).superRefine((v, ctx) => {
  checkDateOrder(v, { start: "start", end: "end" }, ctx);
  checkStartNotPast(v.start, "start", ctx);
});

// -------------------------------------------------------
// Bingo update (PUT /bingo/:id)
// -------------------------------------------------------

export const bingoUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  // "active" is deliberately excluded — activation must go through
  // POST /bingo/activate so start/current snapshots get taken; a direct PUT
  // to "active" would also collide confusingly with uq_bingos_one_active.
  status: z.enum(["draft", "complete", "archived"]).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  boardSize: z.number().int().positive().optional(),
  teams: z
    .array(z.string().min(1))
    .refine(
      (names) =>
        new Set(names.map((n) => n.trim().toLowerCase())).size === names.length,
      { message: "Team names must be unique" }
    )
    .optional(),
}).superRefine((v, ctx) =>
  checkDateOrder(
    { start: v.startDate, end: v.endDate },
    { start: "startDate", end: "endDate" },
    ctx
  )
);

// -------------------------------------------------------
// Board tiles (POST/PUT /bingo/board)
// -------------------------------------------------------

const boardTileTypes = ["Kill Count", "Experience", "Drops"] as const;

/** The one amount each tile type counts toward, and what to call it in an error. */
export const boardTileAmounts = {
  "Kill Count": { field: "killCount", label: "kill count" },
  Experience: { field: "experience", label: "XP" },
  Drops: { field: "dropsAmount", label: "drops amount" },
} as const;

const pointsMessage = "Every tile needs points: a whole number of 0 or more";

export const boardTileSchema = z
  .object({
    type: z.enum(boardTileTypes),
    task: z
      .string()
      .min(1, "Tile task is required")
      .max(100, "Tile task must be 100 characters or fewer"),
    points: z.number(pointsMessage).int(pointsMessage).min(0, pointsMessage),
    killCount: z.unknown().optional(),
    experience: z.unknown().optional(),
    dropsAmount: z.unknown().optional(),
  })
  .passthrough() // tile metadata is stored as-is; only validate the fields we rely on
  // Only the amount the tile's own type uses is needed. It becomes the target,
  // and a target of 0 would complete the tile for every team at once.
  .superRefine((tile, ctx) => {
    const { field, label } = boardTileAmounts[tile.type];
    const amount = tile[field];
    if (Number.isInteger(amount) && Number(amount) >= 1) return;
    ctx.addIssue({
      code: "custom",
      path: [field],
      message: `Enter the ${label} for "${tile.task}": a whole number of 1 or more`,
    });
  });

export const boardTilesSchema = z.array(boardTileSchema);

// -------------------------------------------------------
// Draft assignments (POST /bingo/draft)
// -------------------------------------------------------

// A malformed id would otherwise reach Postgres as a failed uuid cast and
// surface as a 500; reject it here as a 400 instead.
const teamIdMessage = "teamId must be a valid UUID";

export const draftAssignmentsSchema = z.array(
  z.object({
    rsn: z.string().min(1, "RSN is required"),
    teamId: z.guid(teamIdMessage).nullable(),
  })
);

export const teamAssignmentSchema = z.object({
  teamId: z.guid(teamIdMessage).nullish(),
});

export const captainAssignmentSchema = z.object({
  captainTeamId: z.guid("captainTeamId must be a valid UUID").nullish(),
});

// -------------------------------------------------------
// Player registration (POST /bingo/players)
// -------------------------------------------------------

export const playerRegistrationSchema = z.object({
  rsn: z.string().min(1, "RSN is required"),
  teamId: z.guid(teamIdMessage).optional(),
});

// -------------------------------------------------------
// Side accounts (POST /bingo/players/:rsn/side-accounts)
// -------------------------------------------------------

export const sideAccountSchema = z.object({
  rsn: z.string().min(1, "RSN is required"),
  notes: z.string().optional(),
});

// -------------------------------------------------------
// Screenshot submission review (POST /bingo/screenshots/:id/approve)
// -------------------------------------------------------

export const screenshotApprovalSchema = z.object({
  tileId: z.string().min(1, "Tile ID is required"),
  teamId: z.string().min(1, "Team ID is required"),
  playerId: z.string().min(1).optional(),
});

// playerId is intentionally NOT required=true here in the zod schema — the
// frozen contract (TEAM-BRIEF.md Sprint 13, Track A) requires approving
// without one to fail with 422 specifically, and validateBody's own
// zod-failure path always responds 400 (see lib/validation.ts's
// validateBody above). The route handler enforces the 422 explicitly
// instead (routes/admin.ts's POST .../approve) so the required-shape check
// (this schema) and the required-field-with-a-specific-status-code check
// stay decoupled.

// -------------------------------------------------------
// Tagging a still-pending submission with tile+team (PATCH
// /bingo/screenshots/:id/tag) — NEW Sprint 13, Track A: lets an admin
// associate a pending submission with a tile/team BEFORE approving/denying
// it, so GET /api/bingo/board's pendingByMyTeam has something to key off of
// (a pending row previously never carried tile_id/team_id at all — see
// db/bingoSubmissions.ts's tagPendingSubmission doc comment). No playerId
// here — attribution only ever happens at approval time or via the
// separate backfill route.
// -------------------------------------------------------

export const screenshotTagSchema = z.object({
  tileId: z.string().min(1, "Tile ID is required"),
  teamId: z.string().min(1, "Team ID is required"),
});

// -------------------------------------------------------
// Backfilling attribution on an already-approved submission
// (PATCH /bingo/screenshots/:id/attribute) — playerId is REQUIRED here
// (unlike screenshotApprovalSchema above): the whole point of this route is
// filling in a previously-skipped attribution, so an empty call would be a
// no-op that's better rejected than silently accepted.
// -------------------------------------------------------

export const screenshotAttributionSchema = z.object({
  playerId: z.string().min(1, "Player ID is required"),
});

// -------------------------------------------------------
// Invites (POST /admin/invites, POST /invites/:token/accept)
// -------------------------------------------------------

export const inviteCreateSchema = z.object({
  role: z.enum(["user", "admin", "moderator"]).optional(),
  expiresInHours: z.number().int().positive().optional(),
});

export const inviteAcceptSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(32, "Username must be 32 characters or fewer")
    .regex(
      /^[a-zA-Z0-9_.-]+$/,
      "Username may only contain letters, numbers, underscores, periods, and hyphens"
    ),
  password: newPasswordSchema,
  nickname: z.string().min(1).max(50).optional(),
});

// -------------------------------------------------------
// Onboarding RSN claim (POST /onboarding/rsn — TEAM-BRIEF.md Sprint 11,
// Track A frozen contract). Loose length cap only — character-class shape
// (letters/digits/spaces/hyphens after canonicalization) is checked
// post-canonicalization in the route via lib/rsn.ts's isPlausibleRsn, since
// canonicalization (trim/underscore-to-space) has to happen first. This
// schema just keeps obviously-garbage bodies (empty, absurdly long) from
// reaching that point.
// -------------------------------------------------------

export const rsnClaimSchema = z.object({
  rsn: z.string().min(1, "RSN is required").max(40, "RSN is too long"),
});

// -------------------------------------------------------
// Delete a bingo (DELETE /admin/bingo/:bingoId — TEAM-BRIEF.md Sprint 17,
// Track A2). `force` is only the FIRST half of the double guard for
// deleting an ACTIVE bingo — the second half (the `X-Confirm-Delete`
// header, matched against the bingo's name) isn't part of the body, so it's
// checked separately in the route. A body without `force` at all is still
// syntactically valid (most deletes are of a non-active bingo, where no
// guard applies); the route itself refuses deleting an ACTIVE bingo unless
// both halves are present and correct.
// -------------------------------------------------------

export const bingoDeleteSchema = z.object({
  force: z.boolean().optional(),
});

// -------------------------------------------------------
// Clone a bingo's board into a new draft (POST /admin/bingo/clone —
// TEAM-BRIEF.md Sprint 17, Track A3). Loose non-empty-string checks for the
// dates, matching the existing convention elsewhere in this file (e.g.
// bingoDetailsSchema's start/end) rather than a strict ISO-8601 regex.
// -------------------------------------------------------

export const bingoCloneSchema = z.object({
  sourceBingoId: z.string().min(1, "sourceBingoId is required"),
  name: z.string().min(1, "Bingo name is required"),
  startDate: z.string().min(1, "startDate is required"),
  endDate: z.string().min(1, "endDate is required"),
}).superRefine((v, ctx) => {
  checkDateOrder(
    { start: v.startDate, end: v.endDate },
    { start: "startDate", end: "endDate" },
    ctx
  );
  checkStartNotPast(v.startDate, "startDate", ctx);
});

// -------------------------------------------------------
// Reassign a claimed RSN to a different user (PATCH
// /admin/rsn-claims/:rsnNormalized — TEAM-BRIEF.md Sprint 17, Track A4).
// -------------------------------------------------------

export const rsnClaimReassignSchema = z.object({
  userId: z.string().min(1, "userId is required"),
});
