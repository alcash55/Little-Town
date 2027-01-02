import { beforeEach, expect, mock, test } from "bun:test";

interface Bingo { id: string; name: string; status: string; endDate: string; wait: unknown }
let bingo: Bingo;
/** Account name -> fetch time of its saved start. */
let starts: Map<string, Date>;
let down: Set<string>;
let unranked: Set<string>;
let staleSince: Date | null;
let joinsDuringAttempt: string | null;
let roster: string[];

const player = (rsn: string) => ({ id: rsn, rsn, bingo_id: "b", team_id: "t" });
const side = { id: "Side", player_id: "Main", rsn: "Side" };

const realBingos = await import("../../src/db/bingos.js");
mock.module("../../src/db/bingos.js", () => ({
  ...realBingos,
  getActiveBingo: async () => ({ ...bingo }),
  getDueDraftBingos: async () => (bingo.status === "draft" ? [{ ...bingo }] : []),
  activateBingo: async () => {
    if (joinsDuringAttempt) roster.push(joinsDuringAttempt);
    bingo.status = "active";
    return true;
  },
  recordStartWait: async (_id: string, wait: unknown) => { bingo.wait = wait; },
}));
const realPlayers = await import("../../src/db/players.js");
mock.module("../../src/db/players.js", () => ({
  ...realPlayers,
  getBingoPlayers: async () => roster.map(player),
  getAllSideAccounts: async () => ({ Main: [side] }),
  getPlayersMissingStartSnapshot: async () =>
    roster.filter((rsn) => !starts.has(rsn)).map(player),
  getSideAccountsMissingStartSnapshot: async () =>
    starts.has("Side") ? [] : [{ playerId: "Main", sideAccount: side }],
  clearStartSnapshot: async (id: string, sideId?: string) => { starts.delete(sideId ?? id); },
  savePlayerSnapshot: async (id: string, type: string, data: { updatedAt: Date }, sideId?: string) => {
    const key = sideId ?? id;
    if (type === "start" && !starts.has(key)) starts.set(key, data.updatedAt);
  },
}));
mock.module("../../src/services/hiscores.js", () => ({
  hiscores: async (rsn: string, options?: { notBefore?: Date }) => {
    if (unranked.has(rsn)) return null;
    if (down.has(rsn)) {
      // The real function falls back to its cache unless told how old is too old.
      if (staleSince && !options?.notBefore)
        return { name: rsn, skills: [], activities: [], updatedAt: staleSince };
      throw new Error(`hiscores down for ${rsn}`);
    }
    return { name: rsn, skills: [], activities: [], updatedAt: new Date() };
  },
}));
mock.module("../../src/services/rsnChangeDetection.js", () => ({
  checkRsnChange: async () => ({ renamed: false }),
  checkSideAccountRsnChange: async () => ({ renamed: false }),
}));

const { autoActivateDueBingos, fillActiveBingoBaselines, nextTickDelay } =
  await import("../../src/services/playerSnapshotCron.js");

beforeEach(() => {
  bingo = {
    id: "b", name: "Winter", status: "draft", wait: null,
    endDate: new Date(Date.now() + 86_400_000).toISOString(),
  };
  starts = new Map();
  down = new Set();
  unranked = new Set();
  staleSince = null;
  joinsDuringAttempt = null;
  roster = ["Main", "Second"];
});

test("the event waits while an account has no starting score, and says which", async () => {
  down.add("Second");
  await autoActivateDueBingos();
  expect(bingo.status).toBe("draft");
  expect(bingo.wait).toEqual([{ rsn: "Second", found: true }]);
});

test("a name that is not on the hiscores is reported as such", async () => {
  unranked.add("Main");
  await autoActivateDueBingos();
  expect(bingo.status).toBe("draft");
  expect(bingo.wait).toEqual([{ rsn: "Main", found: false }]);
});

test("a side account without a starting score holds the event too", async () => {
  down.add("Side");
  await autoActivateDueBingos();
  expect(bingo.status).toBe("draft");
  expect(bingo.wait).toEqual([{ rsn: "Side", found: true }]);
});

test("an old cached score is not used as a starting score", async () => {
  down.add("Main");
  staleSince = new Date(Date.now() - 6 * 3_600_000);
  await autoActivateDueBingos();
  expect(bingo.status).toBe("draft");
  expect(starts.has("Main")).toBe(false);
});

test("the next attempt starts the event once every score loads", async () => {
  down.add("Second");
  await autoActivateDueBingos();
  down.clear();
  await autoActivateDueBingos();
  expect(bingo.status).toBe("active");
  expect([...starts.keys()].sort()).toEqual(["Main", "Second", "Side"]);
});

test("an event whose end date has passed is not started", async () => {
  bingo.endDate = new Date(Date.now() - 1000).toISOString();
  await autoActivateDueBingos();
  expect(bingo.status).toBe("draft");
});

test("someone who joined while the event was starting gets a starting score on the next run", async () => {
  joinsDuringAttempt = "Late";
  await autoActivateDueBingos();
  expect(starts.has("Late")).toBe(false);
  const before = starts.get("Main");
  await fillActiveBingoBaselines();
  expect(starts.has("Late")).toBe(true);
  expect(starts.get("Main")).toBe(before!);
});

test("a waiting event is tried again after 5 minutes", () => {
  const waiting = { status: "draft" as const, endDate: bingo.endDate };
  expect(nextTickDelay({ ...waiting, startWait: { accounts: [], ended: false } })).toBe(5 * 60_000);
  expect(nextTickDelay({ ...waiting, startWait: { accounts: [], ended: true } })).toBe(20 * 60_000);
});
