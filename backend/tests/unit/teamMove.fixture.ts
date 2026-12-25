import { beforeEach, expect, mock, test } from "bun:test";

import type { BingoPlayer } from "../../src/db/players.js";

let saved: string[];
let failing: Set<string>;
let hang: Set<string>;

const player = (id: string, team_id: string | null, captain_team_id: string | null = null) =>
  ({ id, rsn: id, bingo_id: "b", team_id, captain_team_id }) as BingoPlayer;

const realPlayers = await import("../../src/db/players.js");
mock.module("../../src/db/players.js", () => ({
  ...realPlayers,
  getAllSideAccounts: async () => ({ ann: [{ id: "ann-alt-id", rsn: "ann-alt" }] }),
  savePlayerSnapshot: async (id: string, type: string, _data: unknown, sideId?: string) => {
    saved.push(`${type}:${sideId ?? id}`);
  },
}));
mock.module("../../src/services/hiscores.js", () => ({
  hiscores: async (rsn: string, options: { notBefore?: Date }) => {
    expect(options.notBefore).toBeInstanceOf(Date);
    if (hang.has(rsn)) return new Promise(() => {});
    if (failing.has(rsn)) throw new Error("hiscores down");
    return { skills: [], activities: [], updatedAt: new Date() };
  },
}));
const { saveScoresBeforeMove } = await import("../../src/services/teamMoves.js");

beforeEach(() => {
  saved = [];
  failing = new Set();
  hang = new Set();
});

test("only players who leave a team are refreshed, with their side accounts", async () => {
  await saveScoresBeforeMove({ id: "b", status: "active" }, [
    { player: player("ann", "red"), teamId: "blue" },
    { player: player("bob", "red"), teamId: "red" },
    { player: player("cat", null), teamId: "blue" },
  ]);
  expect(saved.sort()).toEqual(["current:ann", "current:ann-alt-id"]);
});

test("nothing is fetched before the bingo starts", async () => {
  await saveScoresBeforeMove({ id: "b", status: "draft" }, [
    { player: player("ann", "red"), teamId: "blue" },
  ]);
  expect(saved).toEqual([]);
});

test("a failed or slow lookup does not stop the move", async () => {
  failing.add("ann");
  hang.add("dan");
  await saveScoresBeforeMove(
    { id: "b", status: "active" },
    [
      { player: player("ann", "red"), teamId: null },
      { player: player("dan", "red"), teamId: null },
    ],
    50
  );
  expect(saved).toEqual(["current:ann-alt-id"]);
});
