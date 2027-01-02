import { beforeEach, expect, mock, test } from "bun:test";

const END = "2026-12-01T12:00:00.000Z";
const at = (minutes: number) => new Date(Date.parse(END) + minutes * 60_000);

interface Row {
  id: string; name: string; endDate: string | null; requestedAt: string;
  attempts: number; nextAt: string; finishedAt: string | null; missing: string[];
}
let row: Row;
/** Account id -> fetch time of its saved current score. */
let saved: Map<string, Date>;
let failing: Set<string>;
let fetched: string[];
let clock: Date;
const player = (id: string) => ({ id, rsn: id, bingo_id: "b", team_id: "t" });

mock.module("../../src/db/finalScoreRefresh.js", () => ({
  listDueFinalRefreshes: async (now: Date) =>
    !row.finishedAt && new Date(row.nextAt) <= now ? [{ ...row }] : [],
  claimFinalRefresh: async (_id: string, attempts: number, nextAt: Date) => {
    if (row.finishedAt || row.attempts !== attempts) return false;
    row.attempts++;
    row.nextAt = nextAt.toISOString();
    return true;
  },
  finishFinalRefresh: async (_id: string, missing: string[], now: Date) => {
    row.finishedAt = now.toISOString();
    row.missing = missing;
  },
}));
const snapshot = (id: string) => {
  const time = saved.get(id);
  return { start: null, current: time ? { taken_at: time.toISOString() } : null };
};
mock.module("../../src/db/players.js", () => ({
  getAllPlayerSnapshots: async () =>
    ["Main", "Second"].map((id) => ({ player: player(id), ...snapshot(id) })),
  getAllSideAccounts: async () => ({ Main: [{ id: "Side", player_id: "Main", rsn: "Side" }] }),
  getSideAccountSnapshotsBulk: async (ids: string[]) =>
    new Map(ids.map((id) => [id, snapshot(id)])),
  savePlayerSnapshot: async (id: string, type: string, data: { updatedAt: Date }, side?: string) => {
    expect(type).toBe("current");
    saved.set(side ?? id, data.updatedAt);
  },
  clearStartSnapshot: async () => { throw new Error("The baseline must not move"); },
}));
mock.module("../../src/services/hiscores.js", () => ({
  hiscores: async (rsn: string, options?: { notBefore?: Date }) => {
    expect(options?.notBefore?.toISOString()).toBe(row.requestedAt);
    fetched.push(rsn);
    if (failing.has(rsn)) throw new Error("hiscores down");
    return { name: rsn, skills: [], activities: [], updatedAt: clock };
  },
}));
mock.module("../../src/services/rsnChangeDetection.js", () => ({
  checkRsnChange: async () => ({ renamed: false }),
  checkSideAccountRsnChange: async () => ({ renamed: false }),
}));

const { runFinalScoreRefreshes } = await import("../../src/services/finalScoreRefresh.js");
const run = (minutes: number) => {
  clock = at(minutes);
  return runFinalScoreRefreshes(clock);
};

beforeEach(() => {
  row = {
    id: "b", name: "Winter", endDate: END, requestedAt: at(1).toISOString(),
    attempts: 0, nextAt: at(1).toISOString(), finishedAt: null, missing: [],
  };
  saved = new Map(["Main", "Second", "Side"].map((id) => [id, at(-19)]));
  failing = new Set();
  fetched = [];
});

test("refreshes main and side accounts once, then never again", async () => {
  await run(1);
  expect(fetched.sort()).toEqual(["Main", "Second", "Side"]);
  expect(row.finishedAt).toBe(at(1).toISOString());
  expect(row.missing).toEqual([]);
  await run(21);
  expect(fetched).toHaveLength(3);
});

test("retries only the accounts that failed", async () => {
  failing.add("Second");
  await run(1);
  expect(row.finishedAt).toBeNull();
  fetched = [];
  failing.clear();
  await run(21);
  expect(fetched).toEqual(["Second"]);
  expect(saved.get("Main")).toEqual(at(1));
  expect(row.finishedAt).toBe(at(21).toISOString());
});

test("stops after three attempts, keeps the last score, and names the account", async () => {
  failing.add("Side");
  for (const minute of [1, 21, 41]) await run(minute);
  expect(row.missing).toEqual(["Side"]);
  expect(saved.get("Side")).toEqual(at(-19));
  fetched = [];
  failing.clear();
  await run(55);
  expect(fetched).toEqual([]);
});

test("a server that crashed during the last attempt still closes the result", async () => {
  row.attempts = 3;
  saved.set("Main", at(41));
  saved.set("Second", at(41));
  await run(55);
  expect(fetched).toEqual([]);
  expect(row.missing).toEqual(["Side"]);
  expect(row.finishedAt).toBe(at(55).toISOString());
});

test("a server that was asleep well past the end does not count gains from after the event", async () => {
  row.requestedAt = row.nextAt = at(300).toISOString();
  await run(300);
  expect(fetched).toEqual([]);
  expect(saved.get("Main")).toEqual(at(-19));
  expect(row.missing.sort()).toEqual(["Main", "Second", "Side"]);
  expect(row.finishedAt).not.toBeNull();
});

test("an early end counts from the moment it was ended, not the planned date", async () => {
  row.endDate = at(5000).toISOString();
  row.requestedAt = row.nextAt = at(0).toISOString();
  await run(120);
  expect(fetched).toEqual([]);
  expect(row.finishedAt).not.toBeNull();
});

test("two servers finishing at once make one set of requests", async () => {
  await Promise.all([run(1), run(1)]);
  expect(fetched).toHaveLength(3);
});
