import { describe, test, expect, mock, beforeEach, spyOn } from "bun:test";
import type { Attachment, Message } from "discord.js";

// -------------------------------------------------------
// Module mocks — ingestMessage talks to Supabase (via getDb) and to
// db/bingos.js + db/bingoSubmissions.js. None of that is real here: we mock
// each module ingestMessage imports so this test never touches a network or
// a database, only the ingest logic + the real imageLinks.ts extraction and
// download-hardening code (fetch is stubbed instead).
// -------------------------------------------------------

const submissionExistsMock = mock(async (_discordMessageId: string) => false);
const insertPendingSubmissionMock = mock(async (_input: unknown) => {});

const uploadMock = mock(
  async (_path: string, _body: unknown, _opts: unknown) => ({ error: null })
);
const storageFromMock = mock((_bucket: string) => ({ upload: uploadMock }));

mock.module("../../src/db/client.js", () => ({
  getDb: () => ({ storage: { from: storageFromMock } }),
}));

// Both db mocks below spread the real module and override only what this
// file stubs. See the note on db/bingos.js underneath for why a partial
// registration is a process-wide hazard rather than a local shortcut.
const actualSubmissions = await import("../../src/db/bingoSubmissions.js");

mock.module("../../src/db/bingoSubmissions.js", () => ({
  ...actualSubmissions,
  submissionExistsByDiscordMessageId: submissionExistsMock,
  insertPendingSubmission: insertPendingSubmissionMock,
  SCREENSHOTS_BUCKET: "screenshots",
}));

const getActiveBingoMock = mock(async () => ({
  id: "bingo-1",
  status: "active",
}));

// Spread the real module and override only getActiveBingo, rather than
// registering a one-export replacement of it.
//
// `bun:test`'s mock.module swaps a module for the entire process, not per
// file, and bun runs every test file in one process — so a registration that
// drops an export breaks any *other* file importing that specifier, with
// `SyntaxError: Export named 'activateBingo' not found in module`. Which file
// wins depends on the order the runner reaches them, and that order differs
// between this project's case-insensitive dev mount and a Linux CI runner:
// the one-export version passed locally and failed on ext4, 31 tests down.
//
// Spreading rather than hand-listing the other exports (as
// dependencyHealth.test.ts does for staticData.js) keeps a newly added export
// in db/bingos.ts covered without anyone remembering to come back here.
//
// Importing it for real is safe: db/bingos.ts's only runtime dependency is
// getDb from db/client.js, mocked immediately above, so nothing below reaches
// Supabase or needs SUPABASE_URL.
const actualBingos = await import("../../src/db/bingos.js");

mock.module("../../src/db/bingos.js", () => ({
  ...actualBingos,
  getActiveBingo: getActiveBingoMock,
}));

// Imported dynamically *after* the mocks above are registered, so
// discordScreenshots.js resolves the mocked db modules rather than the real
// ones (which would throw on a missing SUPABASE_URL).
const {
  ingestMessage,
  reactToSubmissionMessage,
  notifyBingoEndedWithPendingScreenshots,
} = await import("../../src/services/discordScreenshots.js");

// -------------------------------------------------------
// Fixtures
// -------------------------------------------------------

const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00,
]);
const originalFetch = globalThis.fetch;

interface FakeAttachment {
  id: string;
  name: string;
  url: string;
  contentType: string;
}

function makeMessage(opts: {
  id: string;
  content?: string;
  attachments?: FakeAttachment[];
  bot?: boolean;
}): Message {
  const attachments = new Map(
    (opts.attachments ?? []).map((a) => [a.id, a as unknown as Attachment])
  );
  return {
    id: opts.id,
    content: opts.content ?? "",
    attachments,
    author: {
      bot: opts.bot ?? false,
      tag: "Tester#0001",
      id: "999999999999999999",
    },
  } as unknown as Message;
}

function stubFetch(): void {
  globalThis.fetch = mock((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input.toString();
    // Both the attachment downloader and the imgur downloader go through
    // this same global fetch — route by URL.
    if (url.startsWith("https://i.imgur.com/")) {
      return Promise.resolve(
        new Response(PNG_BYTES, {
          status: 200,
          headers: { "content-type": "image/png" },
        })
      );
    }
    if (url === "https://cdn.example.com/attachment.png") {
      return Promise.resolve(
        new Response(PNG_BYTES, {
          status: 200,
          headers: { "content-type": "image/png" },
        })
      );
    }
    return Promise.reject(new Error(`unexpected fetch in test: ${url}`));
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  submissionExistsMock.mockClear();
  submissionExistsMock.mockImplementation(async () => false);
  insertPendingSubmissionMock.mockClear();
  getActiveBingoMock.mockClear();
  uploadMock.mockClear();
  storageFromMock.mockClear();
  stubFetch();
});

// -------------------------------------------------------
// Tests
// -------------------------------------------------------

describe("ingestMessage — imgur link ingestion", () => {
  test("link-only message (no attachments) creates a pending submission", async () => {
    const message = makeMessage({
      id: "msg-1",
      content: "found this https://imgur.com/abcde1",
    });

    await ingestMessage(message);

    expect(insertPendingSubmissionMock).toHaveBeenCalledTimes(1);
    const call = insertPendingSubmissionMock.mock.calls[0][0] as {
      bingoId: string;
      discordMessageId: string;
      imagePath: string;
      notes?: string;
    };
    // Exactly one total item (no attachments + one valid link) -> bare message id, no suffix.
    expect(call.discordMessageId).toBe("msg-1");
    expect(call.bingoId).toBe("bingo-1");
    expect(call.imagePath).toBe("bingo-1/msg-1-imgur-abcde1.png");
    expect(call.notes).toContain("Tester#0001");

    expect(storageFromMock).toHaveBeenCalledWith("screenshots");
    expect(uploadMock).toHaveBeenCalledTimes(1);
    const [uploadedPath, , uploadOpts] = uploadMock.mock.calls[0] as [
      string,
      unknown,
      { contentType: string }
    ];
    expect(uploadedPath).toBe("bingo-1/msg-1-imgur-abcde1.png");
    expect(uploadOpts.contentType).toBe("image/png");
  });

  test("message with 1 attachment + 1 link produces :0 / :1 suffixed ids, attachment first", async () => {
    const message = makeMessage({
      id: "msg-2",
      content: "and also https://imgur.com/xyzab2",
      attachments: [
        {
          id: "att-1",
          name: "shot.png",
          url: "https://cdn.example.com/attachment.png",
          contentType: "image/png",
        },
      ],
    });

    await ingestMessage(message);

    expect(insertPendingSubmissionMock).toHaveBeenCalledTimes(2);
    const calls = insertPendingSubmissionMock.mock.calls.map(
      (c) => (c[0] as { discordMessageId: string }).discordMessageId
    );
    expect(calls).toEqual(["msg-2:0", "msg-2:1"]);

    // sanitizeFileName replaces ":" (not in its allowed charset) with "_" —
    // same treatment the attachment path already gets for its filename, now
    // applied uniformly to the discord_message_id-derived path prefix too.
    const paths = uploadMock.mock.calls.map((c) => c[0] as string);
    expect(paths).toEqual([
      "bingo-1/msg-2_0-shot.png",
      "bingo-1/msg-2_1-imgur-xyzab2.png",
    ]);
  });

  test("already-ingested message (discord_message_id exists) no-ops", async () => {
    submissionExistsMock.mockImplementation(async () => true);
    const message = makeMessage({
      id: "msg-3",
      content: "https://imgur.com/dupe123",
    });

    await ingestMessage(message);

    expect(insertPendingSubmissionMock).not.toHaveBeenCalled();
    expect(uploadMock).not.toHaveBeenCalled();
  });

  test("a retry after the upload succeeded but the insert failed still creates the submission", async () => {
    // First pass: the file reaches storage, then the row insert fails (DB
    // blip). The next startup backfill re-scans the message, finds no row, and
    // uploads the same deterministic path again. Storage answers 409 "already
    // exists"; that must not stop the row from being created, or the
    // screenshot is stranded in the bucket and never reaches the review queue.
    const message = makeMessage({
      id: "msg-retry",
      attachments: [
        {
          id: "att-retry",
          name: "drop.png",
          url: "https://cdn.example.com/attachment.png",
          contentType: "image/png",
        },
      ],
    });

    insertPendingSubmissionMock.mockImplementationOnce(async () => {
      throw new Error("connection reset");
    });
    await ingestMessage(message);
    expect(insertPendingSubmissionMock).toHaveBeenCalledTimes(1);

    uploadMock.mockImplementationOnce(async () => ({
      error: {
        message: "The resource already exists",
        statusCode: "409",
        error: "Duplicate",
      },
    }));
    await ingestMessage(message);

    expect(insertPendingSubmissionMock).toHaveBeenCalledTimes(2);
    const retry = insertPendingSubmissionMock.mock.calls[1][0] as {
      discordMessageId: string;
      imagePath: string;
    };
    expect(retry.discordMessageId).toBe("msg-retry");
    expect(retry.imagePath).toBe("bingo-1/msg-retry-drop.png");
  });

  test("a failed link download does not block a later attachment on the same message", async () => {
    globalThis.fetch = mock((input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.startsWith("https://i.imgur.com/")) {
        // Simulate a removed image (redirect) for the link.
        return Promise.resolve(new Response(null, { status: 302 }));
      }
      return Promise.resolve(
        new Response(PNG_BYTES, {
          status: 200,
          headers: { "content-type": "image/png" },
        })
      );
    }) as unknown as typeof fetch;

    const message = makeMessage({
      id: "msg-4",
      content: "https://imgur.com/removed1",
      attachments: [
        {
          id: "att-2",
          name: "shot2.png",
          url: "https://cdn.example.com/attachment.png",
          contentType: "image/png",
        },
      ],
    });

    await ingestMessage(message);

    // Attachment still ingested even though the link failed; only one row created.
    expect(insertPendingSubmissionMock).toHaveBeenCalledTimes(1);
    const call = insertPendingSubmissionMock.mock.calls[0][0] as {
      discordMessageId: string;
    };
    // Still 2 total items (1 attachment + 1 candidate link, even though the
    // link ultimately fails download) so the suffix rule still applies.
    expect(call.discordMessageId).toBe("msg-4:0");
  });

  test("no attachments and no valid links is a no-op (does not even check for an active bingo)", async () => {
    const message = makeMessage({
      id: "msg-5",
      content: "no links or images here",
    });

    await ingestMessage(message);

    expect(getActiveBingoMock).not.toHaveBeenCalled();
    expect(insertPendingSubmissionMock).not.toHaveBeenCalled();
  });
});

// -------------------------------------------------------
// Ingestion refusal when there is no active bingo (TEAM-BRIEF.md Sprint 15,
// Track A product decision 3: "ended" and "none" both covered by the same
// `!bingo?.id || bingo.status !== "active"` check that already gated the
// no-active-bingo case pre-Sprint-15 — this sprint's change is the ❌
// react + louder log on top of it, not the gate itself). The bot is never
// started in this test file (no client/channelId configured), so
// reactToSubmissionMessage's own Discord call is guaranteed to no-op
// (`if (!client || !channelId) return;`) without needing a live token —
// these tests assert the OBSERVABLE refusal behavior instead: no submission
// row is ever created, and the refusal is logged loudly (visible, not a
// silent drop, per decision 3).
// -------------------------------------------------------

describe("ingestMessage — refuses when there is no active bingo (Sprint 15, Track A decision 3)", () => {
  test("no bingo at all (getActiveBingo resolves null) -> refuses, logs loudly, no submission created", async () => {
    getActiveBingoMock.mockImplementationOnce(
      async () => null as unknown as { id: string; status: string }
    );
    const warnSpy = spyOn(console, "warn");
    const message = makeMessage({
      id: "msg-refuse-1",
      attachments: [
        {
          id: "att-r1",
          name: "shot.png",
          url: "https://cdn.example.com/attachment.png",
          contentType: "image/png",
        },
      ],
    });

    await ingestMessage(message);

    expect(insertPendingSubmissionMock).not.toHaveBeenCalled();
    expect(uploadMock).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();
    const loggedRefusal = warnSpy.mock.calls.some((call) =>
      call.some(
        (arg) =>
          typeof arg === "string" &&
          /refusing/i.test(arg) &&
          /no active bingo/i.test(arg)
      )
    );
    expect(loggedRefusal).toBe(true);
    warnSpy.mockRestore();
  });

  test("bingo exists but is still a draft (not yet active) -> refuses the same way", async () => {
    getActiveBingoMock.mockImplementationOnce(async () => ({
      id: "bingo-draft",
      status: "draft",
    }));
    const message = makeMessage({
      id: "msg-refuse-2",
      content: "https://imgur.com/refuse01",
    });

    await ingestMessage(message);

    expect(insertPendingSubmissionMock).not.toHaveBeenCalled();
  });

  test("bingo exists but has already transitioned to 'complete' (post-lifecycle-flip) -> refuses", async () => {
    getActiveBingoMock.mockImplementationOnce(async () => ({
      id: "bingo-complete",
      status: "complete",
    }));
    const message = makeMessage({
      id: "msg-refuse-3",
      attachments: [
        {
          id: "att-r3",
          name: "shot.png",
          url: "https://cdn.example.com/attachment.png",
          contentType: "image/png",
        },
      ],
    });

    await ingestMessage(message);

    expect(insertPendingSubmissionMock).not.toHaveBeenCalled();
  });

  test("regression: an active bingo still ingests normally (refusal doesn't leak into the happy path)", async () => {
    getActiveBingoMock.mockImplementationOnce(async () => ({
      id: "bingo-1",
      status: "active",
    }));
    const message = makeMessage({
      id: "msg-accept-1",
      content: "https://imgur.com/accept01",
    });

    await ingestMessage(message);

    expect(insertPendingSubmissionMock).toHaveBeenCalledTimes(1);
  });
});

// -------------------------------------------------------
// reactToSubmissionMessage / notifyBingoEndedWithPendingScreenshots — both
// must skip cleanly (never throw) when the bot isn't configured/running, the
// contract every Discord touchpoint in this service shares. Neither is
// started in this file, so `client` stays null throughout — exactly the
// "unconfigured" case.
// -------------------------------------------------------

describe("Discord notification helpers skip cleanly when the bot isn't configured", () => {
  test("reactToSubmissionMessage('❌') never throws when the bot isn't running", async () => {
    await expect(
      reactToSubmissionMessage("some-message-id", "❌")
    ).resolves.toBeUndefined();
  });

  test("notifyBingoEndedWithPendingScreenshots never throws when the bot isn't running (skipped cleanly)", async () => {
    await expect(
      notifyBingoEndedWithPendingScreenshots("Test Bingo", 3)
    ).resolves.toBeUndefined();
  });
});
