import { describe, test, expect } from "bun:test";

import { isBingoPastEnd, nextTickDelay } from "../../src/services/playerSnapshotCron.js";

/**
 * D3 regression coverage (TEAM-BRIEF.md Sprint 14): the stats cron used to
 * keep upserting 'current' snapshots for a bingo whose end_date had already
 * passed (prod history showed 20-minute ticks still running 17 days after
 * end_date) — post-bingo gains kept completing tiles forever. `isBingoPastEnd`
 * is the pure freeze predicate `refreshAllPlayerSnapshots` now gates on; see
 * tests/integration/player-snapshot-cron-end-freeze.test.ts for the
 * end-to-end DB-backed proof that the freeze actually withholds the write.
 */
describe("isBingoPastEnd", () => {
  const now = new Date("2026-07-17T12:00:00.000Z");

  test("end_date in the past -> true (frozen)", () => {
    expect(isBingoPastEnd("2026-06-30T00:00:00.000Z", now)).toBe(true);
  });

  test("end_date in the future -> false (still live)", () => {
    expect(isBingoPastEnd("2026-08-01T00:00:00.000Z", now)).toBe(false);
  });

  test("end_date exactly now -> false (not past until strictly after)", () => {
    expect(isBingoPastEnd(now.toISOString(), now)).toBe(false);
  });

  test("offset-bearing end_date compares as an instant across the US spring-forward gap", () => {
    // 2026-03-08 02:00 EST jumps to 03:00 EDT. 01:59:59-05:00 and 03:00:00-04:00
    // are one second apart in real time; wall-clock arithmetic would call them an hour apart.
    const end = "2026-03-08T01:59:59-05:00";
    expect(isBingoPastEnd(end, new Date("2026-03-08T06:59:59.000Z"))).toBe(false);
    expect(isBingoPastEnd(end, new Date("2026-03-08T07:00:00.000Z"))).toBe(true);
    expect(isBingoPastEnd("2026-03-08T03:00:00-04:00", new Date("2026-03-08T07:00:00.000Z"))).toBe(false);
  });

  test("the same instant written in two zones freezes at the same moment", () => {
    const utc = "2026-11-01T06:30:00.000Z";
    const eastern = "2026-11-01T01:30:00-05:00"; // after the fall-back hour, same instant
    for (const t of ["2026-11-01T06:29:59.999Z", "2026-11-01T06:30:00.001Z"]) {
      expect(isBingoPastEnd(eastern, new Date(t))).toBe(isBingoPastEnd(utc, new Date(t)));
    }
  });

  test("null end_date -> false (no end configured yet, never frozen)", () => {
    expect(isBingoPastEnd(null, now)).toBe(false);
  });

  test("undefined end_date -> false", () => {
    expect(isBingoPastEnd(undefined, now)).toBe(false);
  });

  test("unparseable end_date -> false, not a throw (defensive — never brick the cron on bad data)", () => {
    expect(isBingoPastEnd("not-a-date", now)).toBe(false);
  });

  test("date-only string (no time component) compares correctly against a full ISO `now`", () => {
    // Mirrors how bingos.end_date can be stored/returned — a bare date
    // still parses to midnight UTC and compares correctly.
    expect(isBingoPastEnd("2026-06-30", now)).toBe(true);
    expect(isBingoPastEnd("2026-12-25", now)).toBe(false);
  });
});

describe("nextTickDelay", () => {
  const now = new Date("2026-12-01T12:00:00.000Z");
  const MINUTE = 60_000;

  test("wakes just after an end date that falls before the next tick", () => {
    expect(nextTickDelay({ status: "active", endDate: "2026-12-01T12:05:00.000Z" }, now)).toBe(5 * MINUTE + 1000);
  });

  test("ignores the end date of a bingo that is not running", () => {
    const draft = { status: "draft" as const, endDate: "2026-12-01T12:05:00.000Z" };
    expect(nextTickDelay(draft, now)).toBe(20 * MINUTE);
    expect(nextTickDelay(null, now)).toBe(20 * MINUTE);
  });

  test.each(["not-a-date", "2026-12-02T12:00:00.000Z", "2026-11-30T12:00:00.000Z"])(
    "keeps the 20 minute interval for %p",
    (endDate) => {
      expect(nextTickDelay({ status: "active", endDate }, now)).toBe(20 * MINUTE);
    }
  );
});
