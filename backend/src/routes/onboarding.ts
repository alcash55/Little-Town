import { Router, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { asyncHandler, AppError } from "../middleware/errorHandler.js";
import { protect, LOCAL_DEV_USER_ID } from "../middleware/auth.js";
import { validateBody, rsnClaimSchema } from "../lib/validation.js";
import { canonicalizeRsn, normalizeRsn, isPlausibleRsn } from "../lib/rsn.js";
import { hiscores } from "../services/hiscores.js";
import { getActiveBingo } from "../db/bingos.js";
import {
  assertNotSideAccount,
  findBingoPlayerByName,
  registerBingoPlayer,
  savePlayerSnapshot,
} from "../db/players.js";
import {
  findRsnClaim,
  findRsnClaimByUser,
  upsertRsnClaim,
} from "../db/rsnClaims.js";

/** The hiscores cache serves entries this old without a new request. */
const MAX_START_AGE_MS = 5 * 60 * 1000;

const router = Router();

router.use(protect);

// Same treatment as the public hiscores proxy (routes/hiscores.ts's
// hiscoresLookupLimiter): this route also drives a server-side OSRS
// hiscores lookup on every call, so it's just as capable of being used to
// hammer the upstream API — being authed doesn't change that, it just
// means the abuser needs an account first. Tighter than the public
// proxy's 30/min since a legitimate caller only ever needs this a
// handful of times (once per onboarding, occasionally to fix a typo).
const rsnClaimLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.ONBOARDING_RSN_RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many RSN claim attempts, please try again shortly.",
    code: "RATE_LIMITED",
  },
});

// GET /api/onboarding/rsn. The RSN linked to the caller's account, or null.
// The setup wizard reads it so a linked account is never asked to link again
// on a new browser.
router.get(
  "/rsn",
  asyncHandler(async (req: Request, res: Response) => {
    const claim = await findRsnClaimByUser(req.user!.id);
    res.status(200).json({ success: true, data: { rsn: claim?.rsn ?? null } });
  })
);

// -------------------------------------------------------
// POST /api/onboarding/rsn. Body { rsn }. Saves an account-level link,
// with optional registration into a current event. req.user is whatever
// `protect`'s impersonation step resolved it to, so an admin impersonating
// a user claims on that user's behalf, exactly like every other
// protect-gated route.
//
// See supabase/migrations/20260715000000_rsn_claims.sql for the full
// design writeup of what "claimed" means and the sprint report for the
// abuse-guard assessment. Summary of this handler's steps:
//   1. Canonicalize + shape-check the RSN (cheap, no network call for
//      obviously-bogus input).
//   2. Validate against the OSRS hiscores server-side (never trust the
//      client's own validation) -> 422 RSN_NOT_FOUND if it doesn't resolve,
//      503 HISCORES_SERVICE_UNAVAILABLE if the upstream lookup itself fails.
//   3. Conflict-check: is this RSN already claimed by a different user? ->
//      409 RSN_TAKEN. Re-claiming your own RSN is a no-op 200
//      (idempotent); claiming a different RSN than one you already hold
//      MOVES your claim (one claim per user — see the migration header).
//   4. Persist the account link even without a bingo. A 200 means the RSN
//      is linked; tracked indicates whether an event pool entry also exists.
//   5. When a draft/active bingo exists, create-or-find the bingo_players
//      pool row (in any capitalization or spacing, so an
//      admin-pre-registered "zezima" gets LINKED rather than duplicated by
//      a user who types "Zezima")
//      with no team assigned.
// -------------------------------------------------------
router.post(
  "/rsn",
  rsnClaimLimiter,
  validateBody(rsnClaimSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { rsn } = req.body as { rsn: string };
    const userId = req.user!.id;

    // The ALLOW_DEV_AUTH no-token bypass resolves to a synthetic user that
    // has no `users` row, so the rsn_claims FK insert below can never
    // succeed for it — without this guard a token-less local-dev request
    // 500s on the constraint instead of failing cleanly. (admin.ts handles
    // the same situation by dropping the id via getAuditUserId; here the
    // claim IS the point of the route, so it's a hard reject.)
    if (userId === LOCAL_DEV_USER_ID) {
      throw new AppError(
        "RSN claims require a real signed-in account (the local-dev bypass user cannot claim)",
        403,
        "DEV_USER_CANNOT_CLAIM"
      );
    }

    const canonical = canonicalizeRsn(rsn);
    if (!isPlausibleRsn(canonical)) {
      // Not a shape any real RSN can take (empty after trimming, too long,
      // disallowed characters) — it cannot possibly resolve on the
      // hiscores, so skip the network round trip and fail the same way a
      // real 404 would.
      throw new AppError(
        `"${rsn}" is not a valid RuneScape name`,
        422,
        "RSN_NOT_FOUND"
      );
    }

    let hiscoreData;
    try {
      hiscoreData = await hiscores(canonical);
    } catch {
      throw new AppError(
        "The OSRS hiscores service is currently unavailable — try again shortly",
        503,
        "HISCORES_SERVICE_UNAVAILABLE"
      );
    }
    if (!hiscoreData) {
      throw new AppError(
        `"${canonical}" was not found on the OSRS hiscores`,
        422,
        "RSN_NOT_FOUND"
      );
    }

    const rsnNormalized = normalizeRsn(canonical);
    const existingClaim = await findRsnClaim(rsnNormalized);
    if (existingClaim && existingClaim.user_id !== userId) {
      throw new AppError(
        `RSN "${canonical}" is already claimed by another account`,
        409,
        "RSN_TAKEN"
      );
    }

    // Checked before the link is saved, so a refused name is not left linked.
    const bingo = await getActiveBingo();
    if (bingo?.id) await assertNotSideAccount(bingo.id, canonical);

    await upsertRsnClaim(userId, canonical, rsnNormalized);

    // The account link outlives bingo events. Registration in the current
    // event is optional, so first-time clan setup can connect an RSN too.
    if (!bingo?.id) {
      return res.status(200).json({
        rsn: canonical,
        tracked: false,
        alreadyTracked: false,
      });
    }

    const existingPoolEntry = await findBingoPlayerByName(bingo.id, canonical);
    const rsnForPool = existingPoolEntry?.rsn ?? canonical;
    const player = await registerBingoPlayer(
      bingo.id,
      rsnForPool,
      undefined,
      userId
    );

    // A player claiming into a bingo that's already 'active' would otherwise
    // never get a start snapshot — every other main account only gets one at
    // registration (routes/admin.ts POST /bingo/players) or activation
    // (services/bingoActivation.ts); neither of those runs again on their
    // own for a player who joins mid-bingo through this route. Same "take it
    // immediately, best-effort" pattern as addSideAccount's active-bingo
    // case (routes/admin.ts POST .../side-accounts). Draft bingos get this
    // player's start snapshot the normal way, at activation, so nothing
    // extra is needed there. Reuses the hiscoreData already fetched above
    // for validation instead of a second OSRS lookup; savePlayerSnapshot's
    // "start" write is upsert-if-absent, so this is a safe no-op if the
    // player already has one (e.g. re-claiming an already-tracked RSN).
    if (bingo.status === "active") {
      try {
        // An old cached score would credit play from before they joined. The
        // cron takes the starting score instead when the hiscores are down.
        if (Date.now() - hiscoreData.updatedAt.getTime() > MAX_START_AGE_MS)
          throw new Error("The hiscores are out of date");
        await savePlayerSnapshot(player.id, "start", hiscoreData);
        await savePlayerSnapshot(player.id, "current", hiscoreData);
      } catch (e) {
        console.warn(
          `[onboarding] Failed to save start snapshot for "${rsnForPool}":`,
          e
        );
      }
    }

    res.status(200).json({
      rsn: canonical,
      tracked: true,
      alreadyTracked: existingPoolEntry !== null,
    });
  })
);

export default router;
