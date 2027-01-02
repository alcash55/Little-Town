import {
  Client,
  GatewayIntentBits,
  Attachment,
  Message,
  TextBasedChannel,
} from "discord.js";
import { getDb } from "../db/client.js";
import { getActiveBingo } from "../db/bingos.js";
import {
  submissionExistsByDiscordMessageId,
  insertPendingSubmission,
  SCREENSHOTS_BUCKET,
} from "../db/bingoSubmissions.js";
import {
  extractImgurCandidates,
  downloadImgurImage,
  type ImgurDownloadResult,
} from "./imageLinks.js";

const BACKFILL_LIMIT = 100;

let client: Client | null = null;
// Resolves once the gateway login completes (the `clientReady` event fires
// below). #45: `client` goes non-null the moment `new Client()` runs, well
// before `client.login()` actually finishes the handshake — a caller that
// only checks `if (!client)` treats "still logging in" the same as "not
// configured" and can silently drop a one-shot notification that fires
// during that window. See `waitForReady` below.
let readyPromise: Promise<void> | null = null;

function isImageAttachment(attachment: Attachment): boolean {
  if (attachment.contentType?.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp)$/i.test(attachment.name ?? "");
}

/**
 * The storage path is derived from the Discord message id, so a retry of a
 * message whose row insert failed re-uploads the same path. Storage answers
 * 409 for that; the object already holds this message's file, so the retry
 * should carry on to the insert rather than strand the screenshot.
 */
function isAlreadyExistsError(error: {
  message: string;
  statusCode?: string | number;
}): boolean {
  return (
    String(error.statusCode) === "409" || /already exists/i.test(error.message)
  );
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

/**
 * Downloads a Discord attachment and uploads it to the private `screenshots`
 * storage bucket, returning the stored object path.
 */
async function uploadAttachment(
  bingoId: string,
  discordMessageId: string,
  attachment: Attachment
): Promise<string> {
  const response = await fetch(attachment.url);
  if (!response.ok) {
    throw new Error(
      `Failed to download Discord attachment ${attachment.id}: ${response.status} ${response.statusText}`
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const path = `${bingoId}/${sanitizeFileName(
    discordMessageId
  )}-${sanitizeFileName(attachment.name ?? attachment.id)}`;

  const { error } = await getDb()
    .storage.from(SCREENSHOTS_BUCKET)
    .upload(path, buffer, {
      contentType: attachment.contentType ?? "application/octet-stream",
      upsert: false,
    });

  if (error && !isAlreadyExistsError(error))
    throw new Error(`Failed to upload screenshot to storage: ${error.message}`);
  return path;
}

/**
 * Uploads an already-downloaded, already-validated imgur image to the
 * private `screenshots` bucket. The storage path is built entirely from
 * validated parts (`id` already passed the `^[A-Za-z0-9]{5,10}$` gate in
 * imageLinks.ts, `ext` is the *detected* extension from the downloaded
 * bytes) — never from the user's original URL string.
 */
async function uploadImgurImage(
  bingoId: string,
  discordMessageId: string,
  download: Extract<ImgurDownloadResult, { ok: true }>
): Promise<string> {
  const path = `${bingoId}/${sanitizeFileName(discordMessageId)}-imgur-${
    download.id
  }.${download.ext}`;

  const { error } = await getDb()
    .storage.from(SCREENSHOTS_BUCKET)
    .upload(path, download.buffer, {
      contentType: download.contentType,
      upsert: false,
    });

  if (error && !isAlreadyExistsError(error))
    throw new Error(
      `Failed to upload imgur screenshot to storage: ${error.message}`
    );
  return path;
}

/**
 * Ingests every image attachment and valid imgur link on a message into
 * bingo_submissions (status pending). Attachments and links form one
 * combined, ordered list (attachments first, then links) — skips whose
 * discord_message_id has already been ingested. Messages with more than one
 * total item get one row per item, suffixed `:<index>` so discord_message_id
 * stays unique (see reactToSubmissionMessage, which strips the suffix back
 * off); exactly one item gets the bare message id.
 *
 * Exported (in addition to being used internally by the gateway handlers
 * below) so it can be exercised directly in tests without spinning up a
 * real Discord client.
 */
export async function ingestMessage(message: Message): Promise<void> {
  if (message.author.bot) return;

  const imageAttachments = [...message.attachments.values()].filter(
    isImageAttachment
  );
  const imgurCandidates = extractImgurCandidates(message.content);
  const totalItems = imageAttachments.length + imgurCandidates.length;
  if (totalItems === 0) return;

  const bingo = await getActiveBingo();
  if (!bingo?.id || bingo.status !== "active") {
    // No active bingo — covers both "ended" (status flipped to complete by
    // the lifecycle service) and "none at all" (TEAM-BRIEF.md Sprint 15,
    // Track A product decision 3). Refusal must be VISIBLE, not a silent
    // drop: react ❌ on the original message (same best-effort,
    // never-throws pattern as the 👍/👎 approve/deny reactions below) and
    // log loudly. No submission row is ever created for a refused message.
    console.warn(
      `[discordScreenshots] Refusing screenshot from message ${message.id} (author ${message.author.tag}) — ` +
        `no active bingo (reacting ❌).`
    );
    await reactToSubmissionMessage(message.id, "❌");
    return;
  }
  const bingoId = bingo.id;
  const notes = `Submitted via Discord by ${message.author.tag} (${message.author.id})`;

  for (let index = 0; index < imageAttachments.length; index++) {
    const attachment = imageAttachments[index];
    const discordMessageId =
      totalItems > 1 ? `${message.id}:${index}` : message.id;

    try {
      if (await submissionExistsByDiscordMessageId(discordMessageId)) continue;

      const imagePath = await uploadAttachment(
        bingoId,
        discordMessageId,
        attachment
      );

      await insertPendingSubmission({
        bingoId,
        discordMessageId,
        imagePath,
        // bingo_submissions.submitted_by is a FK to `users`, and Discord
        // authors generally have no corresponding registered account, so
        // there's nowhere else in the current schema to record who posted
        // this — stash it in `notes` for the reviewing admin.
        notes,
      });

      console.log(
        `[discordScreenshots] Ingested screenshot from ${message.author.tag} (message ${discordMessageId})`
      );
    } catch (e) {
      console.error(
        `[discordScreenshots] Failed to ingest attachment ${attachment.id} on message ${message.id}:`,
        e
      );
    }
  }

  for (let linkIndex = 0; linkIndex < imgurCandidates.length; linkIndex++) {
    const candidate = imgurCandidates[linkIndex];
    const index = imageAttachments.length + linkIndex;
    const discordMessageId =
      totalItems > 1 ? `${message.id}:${index}` : message.id;

    try {
      if (await submissionExistsByDiscordMessageId(discordMessageId)) continue;

      const result = await downloadImgurImage(candidate);
      if (!result.ok) {
        console.log(
          `[discordScreenshots] Skipping imgur link ${candidate.id} on message ${message.id} (${result.reason}).`
        );
        continue;
      }

      const imagePath = await uploadImgurImage(
        bingoId,
        discordMessageId,
        result
      );

      await insertPendingSubmission({
        bingoId,
        discordMessageId,
        imagePath,
        notes,
      });

      console.log(
        `[discordScreenshots] Ingested imgur link ${candidate.id} from ${message.author.tag} (message ${discordMessageId})`
      );
    } catch (e) {
      console.error(
        `[discordScreenshots] Failed to ingest imgur link ${candidate.id} on message ${message.id}:`,
        e
      );
    }
  }
}

/**
 * Scans the last `BACKFILL_LIMIT` messages in the configured channel on
 * startup, oldest first, so any screenshots posted while the bot was
 * offline still get ingested (dedupe makes this safe to re-run).
 */
async function backfillChannel(channel: TextBasedChannel): Promise<void> {
  try {
    const messages = await channel.messages.fetch({ limit: BACKFILL_LIMIT });
    const ordered = [...messages.values()].reverse();
    for (const message of ordered) {
      await ingestMessage(message);
    }
    console.log(
      `[discordScreenshots] Backfill complete (${ordered.length} messages scanned).`
    );
  } catch (e) {
    console.error("[discordScreenshots] Backfill failed:", e);
  }
}

/**
 * Starts the Discord gateway client and begins watching
 * DISCORD_SCREENSHOT_CHANNEL_ID for image attachments. Both DISCORD_BOT_TOKEN
 * and DISCORD_SCREENSHOT_CHANNEL_ID are optional — if either is unset this
 * logs a single warning and does not start (the admin review API still
 * works against whatever submissions already exist).
 *
 * TEAM-BRIEF.md Sprint 16, Track A item A4: this used to log in the real
 * shared bot on every local start (open since Sprint 9), causing duplicate
 * gateway logins and, in Sprint 14, real ingestion into a local stack. It
 * now requires an explicit opt-in (`DISCORD_ENABLED=true`) outside
 * production. This is a POSITIVE flag check, not an absent-token check —
 * `env -u DISCORD_BOT_TOKEN` does not work as a way to disable this, because
 * dotenv refills unset keys from `.env` (Sprint 14 finding).
 */
export function startDiscordScreenshotService(): void {
  const discordEnabled =
    process.env.DISCORD_ENABLED === "true" ||
    process.env.NODE_ENV === "production";

  if (!discordEnabled) {
    console.warn(
      "[discordScreenshots] DISCORD_ENABLED is not 'true' (and NODE_ENV isn't production) — " +
        "Discord screenshot ingest disabled for this run. Set DISCORD_ENABLED=true to opt in locally."
    );
    return;
  }

  const token = process.env.DISCORD_BOT_TOKEN;
  const channelId = process.env.DISCORD_SCREENSHOT_CHANNEL_ID;

  if (!token || !channelId) {
    console.warn(
      "[discordScreenshots] DISCORD_BOT_TOKEN / DISCORD_SCREENSHOT_CHANNEL_ID not set — Discord screenshot ingest disabled."
    );
    return;
  }

  client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  let resolveReady: () => void = () => {};
  readyPromise = new Promise((resolve) => {
    resolveReady = resolve;
  });

  // discord.js v14.14+ renamed the "ready" event to "clientReady" ("ready"
  // is deprecated and slated for removal in v15) — see TEAM-BRIEF.md Sprint
  // 7, Track A item 3.
  client.once("clientReady", async (readyClient) => {
    console.log(`[discordScreenshots] Logged in as ${readyClient.user.tag}`);
    resolveReady();
    try {
      const channel = await readyClient.channels.fetch(channelId);
      if (!channel || !channel.isTextBased()) {
        console.error(
          `[discordScreenshots] Configured channel ${channelId} is not a readable text channel.`
        );
        return;
      }
      await backfillChannel(channel);
    } catch (e) {
      console.error(
        "[discordScreenshots] Failed to fetch configured channel:",
        e
      );
    }
  });

  client.on("messageCreate", (message) => {
    if (message.channelId !== channelId) return;
    ingestMessage(message).catch((e) =>
      console.error(
        `[discordScreenshots] Error processing message ${message.id}:`,
        e
      )
    );
  });

  client.on("error", (e) =>
    console.error("[discordScreenshots] Client error:", e)
  );

  client.login(token).catch((e) => {
    console.error("[discordScreenshots] Failed to log in:", e);
  });
}

export function stopDiscordScreenshotService(): void {
  if (client) {
    client.destroy();
    client = null;
    readyPromise = null;
    console.log("[discordScreenshots] Stopped.");
  }
}

const READY_TIMEOUT_MS = 15_000;

/**
 * Waits (bounded) for the gateway login to finish. #45: the boot-time
 * lifecycle check (index.ts's `completeEndedBingos()` call) can run its
 * one-shot "bingo ended while this instance was asleep" notification before
 * `client.login()` resolves on a cold start — `client` is already non-null
 * at that point (see the comment on its declaration above), so without this
 * wait the notification would attempt the Discord API call while still
 * unauthenticated, fail, and never fire again (bingoLifecycle.ts calls this
 * once per transition, there's no retry). Bounded so a login that genuinely
 * never completes doesn't hang the caller forever.
 */
async function waitForReady(): Promise<boolean> {
  if (!readyPromise) return false;
  const timedOut = Symbol("discordScreenshots.waitForReady timeout");
  const outcome = await Promise.race([
    readyPromise.then(() => true as const),
    new Promise<typeof timedOut>((resolve) =>
      setTimeout(() => resolve(timedOut), READY_TIMEOUT_MS)
    ),
  ]);
  return outcome === true;
}

/**
 * Best-effort reaction on the original Discord message for a reviewed
 * submission (👍 on approve, 👎 on deny) — or, as of TEAM-BRIEF.md Sprint 15,
 * ❌ on `ingestMessage`'s own no-active-bingo refusal (product decision 3;
 * see the call site above). No-ops if the service isn't running; swallows
 * errors (deleted message/channel, missing permissions, etc.) since a failed
 * reaction must never block the review — or the refusal — itself.
 *
 * IMPORTANT — this is the ONLY reaction-related behavior this service has.
 * It is strictly OUTBOUND (bot -> Discord, after a human approves/denies via
 * the admin web UI's POST .../approve or .../deny). There is no gateway
 * listener anywhere in this codebase for `messageReactionAdd` or similar —
 * an admin reacting 👍 on the Discord message itself does NOT approve
 * anything; it's just a human-readable confirmation trail on messages that
 * already went through the web review. Two consequences worth being
 * explicit about (bug-report investigation, H1/tech-lead follow-up):
 *   1. Every submission this service ingests (see `ingestMessage` above)
 *      starts and stays 'pending' with `player_id`/`reviewed_by` both NULL
 *      until an admin opens /AdminPanel/ScreenshotSubmission and clicks
 *      approve. There's no code path by which a Discord-only interaction
 *      can EVER set player_id — the web UI's "Player (optional)" picker (or
 *      the later PATCH .../attribute backfill) is the only way in.
 *   2. `reviewed_by` can only be NULL on an 'approved' row if it was never
 *      approved through POST .../approve at all (that route always stamps
 *      the authenticated caller via `getAuditUserId`, which only omits it
 *      for the local-dev bypass user — inert in production). A prod row
 *      that's 'approved' with `reviewed_by` NULL therefore did not come
 *      through this review flow; it was written directly (e.g. a manual/
 *      fixture DB write), not approved by an admin via Discord or the UI.
 */
export async function reactToSubmissionMessage(
  discordMessageId: string,
  emoji: "👍" | "👎" | "❌"
): Promise<void> {
  const channelId = process.env.DISCORD_SCREENSHOT_CHANNEL_ID;
  if (!client || !channelId) return;

  // Multi-attachment messages are stored as `<messageId>:<index>` — strip
  // the suffix to get back the real Discord message id to react to.
  const realMessageId = discordMessageId.split(":")[0];

  try {
    const channel = await client.channels.fetch(channelId);
    if (!channel || !channel.isTextBased()) return;
    const message = await channel.messages.fetch(realMessageId);
    await message.react(emoji);
  } catch (e) {
    console.warn(
      `[discordScreenshots] Best-effort reaction failed for message ${realMessageId}:`,
      e
    );
  }
}

/**
 * Posts ONE message to the configured screenshots channel when the lifecycle
 * service (services/bingoLifecycle.ts) auto-completes a bingo that still has
 * pending submissions (TEAM-BRIEF.md Sprint 15, Track A product decision 4b).
 * No-ops cleanly — never throws — when the bot isn't configured/running
 * (`client`/`channelId` unset), same "skip cleanly" contract as every other
 * Discord touchpoint in this service.
 *
 * Idempotency is NOT this function's job: it always sends when called. The
 * "only once per transition" guarantee comes from the CALLER — bingoLifecycle
 * only calls this at the moment it flips a bingo active -> complete (a
 * one-way, race-guarded transition that can only happen once per bingo), not
 * on every cron tick. See that module's doc comment.
 */
export async function notifyBingoEndedWithPendingScreenshots(
  bingoName: string,
  pendingCount: number
): Promise<void> {
  const channelId = process.env.DISCORD_SCREENSHOT_CHANNEL_ID;
  if (!client || !channelId) return;

  const ready = await waitForReady();
  if (!ready) {
    console.warn(
      `[discordScreenshots] Still not logged in after ${READY_TIMEOUT_MS}ms — skipping the bingo-ended ` +
        `notification for "${bingoName}". This was a one-shot notification and will not retry.`
    );
    return;
  }

  try {
    const channel = await client.channels.fetch(channelId);
    if (!channel || !channel.isTextBased() || !channel.isSendable()) return;
    await channel.send(
      `${bingoName} has ended — ${pendingCount} screenshot${
        pendingCount === 1 ? "" : "s"
      } still need review.`
    );
  } catch (e) {
    console.warn(
      `[discordScreenshots] Best-effort bingo-ended notification failed for "${bingoName}":`,
      e
    );
  }
}
