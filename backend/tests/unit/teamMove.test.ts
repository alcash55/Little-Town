/**
 * A player who changes team during a bingo leaves what they earned so far with
 * the old team. Only later gains count for the new one.
 */
import { describe, expect, test } from "bun:test";
import { runIsolatedUnitTests } from "./runIsolatedUnitTests.js";

import { validateApprovalPlayerId } from "../../src/db/bingoSubmissions.js";
import { buildTeamXpHistory } from "../../src/db/teamXpHistory.js";
import {
  computeCompletion,
  playerMetricDelta,
  playerTeamMetricDelta,
  type EnginePlayer,
  type EngineTile,
  type SnapshotLike,
} from "../../src/services/completionEngine.js";

const kc = (value: number): SnapshotLike => ({
  skills: [],
  activities: [{ name: "Zulrah", kc: value }],
});
const zulrah = { kind: "activity", normalizedName: "zulrah" } as const;
const tile: EngineTile = {
  id: "tile", task: "Zulrah", type: "Kill Count", points: 5, targetValue: 30,
};
const score = (players: EnginePlayer[]) => {
  const result = computeCompletion([tile], players, ["old", "new"], new Map());
  return {
    old: result.progressByTeamAndTile.get("old")?.get("tile"),
    new: result.progressByTeamAndTile.get("new")?.get("tile"),
    points: [result.totalPointsByTeam.get("old"), result.totalPointsByTeam.get("new")],
  };
};

describe("tile progress after a team change", () => {
  test("splits kills between the old and the new team, side accounts included", () => {
    const player: EnginePlayer = {
      playerId: "p", teamId: "new",
      accounts: [
        { start: kc(100), current: kc(145), teamChanges: [{ teamId: "old", scores: kc(120) }] },
        { start: kc(-1), current: kc(17), teamChanges: [{ teamId: "old", scores: kc(10) }] },
      ],
    };
    expect(score([player])).toEqual({ old: 30, new: 32, points: [5, 5] });
    expect(playerTeamMetricDelta(player, "old", zulrah)).toBe(30);
    expect(playerMetricDelta(player, zulrah)).toBe(62);
  });

  test("a finished tile stays finished for the old team when the player leaves", () => {
    const player: EnginePlayer = {
      playerId: "p", teamId: "new",
      accounts: [{ start: kc(0), current: kc(40), teamChanges: [{ teamId: "old", scores: kc(40) }] }],
    };
    expect(score([player])).toEqual({ old: 40, new: 0, points: [5, 0] });
  });

  test("moving away and back credits each stay once", () => {
    const player: EnginePlayer = {
      playerId: "p", teamId: "old",
      accounts: [{
        start: kc(0), current: kc(60),
        teamChanges: [{ teamId: "old", scores: kc(10) }, { teamId: "new", scores: kc(25) }],
      }],
    };
    expect(score([player])).toEqual({ old: 45, new: 15, points: [5, 0] });
  });

  test("a player with no team leaves their score behind and earns nobody more", () => {
    const player: EnginePlayer = {
      playerId: "p", teamId: null,
      accounts: [{ start: kc(0), current: kc(50), teamChanges: [{ teamId: "old", scores: kc(12) }] }],
    };
    expect(score([player])).toMatchObject({ old: 12, new: 0 });
  });

  test("what was earned for a deleted team does not reach the next team", () => {
    const player: EnginePlayer = {
      playerId: "p", teamId: "new",
      accounts: [{ start: kc(0), current: kc(50), teamChanges: [{ teamId: "deleted", scores: kc(35) }] }],
    };
    expect(score([player])).toMatchObject({ old: 0, new: 15 });
  });

  test("a starting score taken after the change credits only later kills", () => {
    const player: EnginePlayer = {
      playerId: "p", teamId: "new",
      accounts: [{ start: kc(20), current: kc(26), teamChanges: [{ teamId: "old", scores: kc(5) }] }],
    };
    expect(score([player])).toMatchObject({ old: 0, new: 6 });
  });
});

test("the team XP chart keeps earlier XP on the old team's line", () => {
  const point = (total_xp: number, day: number, type: "start" | "current") => ({
    player_id: "p", total_xp, type, taken_at: `2026-12-0${day}T12:00:00Z`,
  });
  const history = buildTeamXpHistory(
    [{ id: "old", name: "Old", sortOrder: 0 }, { id: "new", name: "New", sortOrder: 1 }],
    [{ id: "p", team_id: "new" }],
    [point(1000, 1, "start"), point(1300, 2, "current"), point(1900, 3, "current")],
    new Map([["p", [{ teamId: "old", totalXp: 1300 }]]])
  );
  expect(history.map((t) => [t.teamId, t.series.map((s) => s.totalXpGained)])).toEqual([
    ["old", [0, 300, 300]],
    ["new", [0, 0, 600]],
  ]);
});

test("a drop from before the move can still be approved for the old team", () => {
  const roster = [{ id: "p", team_id: "new", formerTeamIds: ["old"] }];
  expect(validateApprovalPlayerId("p", "old", roster)).toBeNull();
  expect(validateApprovalPlayerId("p", "new", roster)).toBeNull();
  expect(validateApprovalPlayerId("p", "third", roster)).toMatch(/given team/);
});

test("scores are saved from the hiscores right before a move", () => {
  runIsolatedUnitTests(new URL("./teamMove.fixture.ts", import.meta.url));
}, 30_000);
