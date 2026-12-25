/**
 * Team moves and score refreshes that overlap, against the real database. Only
 * the hiscores are fake: each test decides what they return and when.
 *
 * Whatever the order, the XP of both teams together has to equal what the
 * player gained since the start.
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  mock,
  test,
} from "bun:test";
import { SQL } from "bun";

// The bingo ends in 2001, so the refresh below, run with a 2001 clock, leaves
// every other bingo in a developer's local database alone.
const END = Date.parse("2001-01-01T12:00:00.000Z");
const at = (minutes: number) => new Date(END + minutes * 60_000);

const score = (xp: number, updatedAt: Date) => ({
  name: "any",
  skills: [{ name: "Attack", rank: 1, level: 1, xp }],
  activities: [],
  updatedAt,
});
type Score = ReturnType<typeof score>;

let answer: (rsn: string) => Promise<Score>;
const fetched: string[] = [];
mock.module("../../src/services/hiscores.js", () => ({
  hiscores: async (rsn: string) => {
    fetched.push(rsn);
    return answer(rsn);
  },
}));
mock.module("../../src/services/rsnChangeDetection.js", () => ({
  checkRsnChange: async () => ({ renamed: false }),
  checkSideAccountRsnChange: async () => ({ renamed: false }),
}));

const { getDb } = await import("../../src/db/client.js");
const {
  addSideAccount,
  getBingoPlayer,
  registerBingoPlayer,
  savePlayerSnapshot,
  updatePlayerTeam,
} = await import("../../src/db/players.js");
const { computeBingoCompletion } = await import(
  "../../src/services/completionEngine.js"
);
const { refreshCurrentScore } = await import(
  "../../src/services/currentScore.js"
);
const { runFinalScoreRefreshes } = await import(
  "../../src/services/finalScoreRefresh.js"
);
const { saveScoresBeforeMove } = await import(
  "../../src/services/teamMoves.js"
);
const helpers = await import("./helpers.js");

let bingoId: string;
let tileId: string;
let teams: Record<"a" | "b" | "c", string>;
let player: Awaited<ReturnType<typeof registerBingoPlayer>>;
let sideId: string;
let sql: SQL;

beforeAll(async () => {
  await helpers.getLocalStackConfig();
  sql = new SQL((await helpers.resolveDbUrl())!, { max: 2 });
});

/** Main starts at 1,000 XP and the side account at 5,000. Both gained 100. */
beforeEach(async () => {
  const suffix = helpers.uniqueSuffix();
  const bingo = await helpers.insertTestBingo(`ScoreRace ${suffix}`);
  bingoId = bingo.id;
  const [a, b, c] = await Promise.all(
    ["A", "B", "C"].map((name) => helpers.insertTestTeam(bingoId, name))
  );
  teams = { a: a.id, b: b.id, c: c.id };
  const tile = await helpers.insertTestTile(bingoId, {
    type: "Experience",
    task: "Attack",
    points: 10,
    targetValue: 1,
  });
  tileId = tile.id;
  player = await registerBingoPlayer(bingoId, "Racer", teams.a);
  sideId = (await addSideAccount(player.id, "Racer Alt")).id;
  await savePlayerSnapshot(player.id, "start", score(1000, at(-600)));
  await savePlayerSnapshot(player.id, "start", score(5000, at(-600)), sideId);
  await savePlayerSnapshot(player.id, "current", score(1100, at(-20)));
  await savePlayerSnapshot(player.id, "current", score(5100, at(-20)), sideId);
  await setStatus("active", at(-600));
  fetched.length = 0;
});

// Only one bingo can be active, so each test has to free that slot.
afterEach(async () => {
  await helpers.deleteTestBingo(bingoId);
});

afterAll(async () => {
  await sql?.close();
});

async function setStatus(status: string, updatedAt: Date) {
  const { error } = await getDb()
    .from("bingos")
    .update({
      status,
      updated_at: updatedAt.toISOString(),
      end_date: at(0).toISOString(),
    })
    .eq("id", bingoId);
  expect(error).toBeNull();
}

const end = () => setStatus("complete", at(0));
const hiscoresSay = (gain: number, minutes: number) => async (rsn: string) =>
  score((rsn === "Racer" ? 1000 : 5000) + gain, at(minutes));

/** The same two steps the admin routes make. */
async function move(teamId: string | null) {
  const current = (await getBingoPlayer(bingoId, "Racer"))!;
  await saveScoresBeforeMove({ id: bingoId, status: "active" }, [
    { player: current, teamId },
  ]);
  await updatePlayerTeam(bingoId, "Racer", teamId);
}

async function xpByTeam() {
  const ids = [teams.a, teams.b, teams.c];
  const { progressByTeamAndTile } = await computeBingoCompletion(
    bingoId,
    [
      {
        id: tileId,
        task: "Attack",
        type: "Experience",
        points: 10,
        targetValue: 1,
      },
    ],
    ids
  );
  const [a, b, c] = ids.map(
    (id) => progressByTeamAndTile.get(id)?.get(tileId) ?? 0
  );
  return { a, b, c, total: a + b + c };
}

async function finalState() {
  const { data } = await getDb()
    .from("bingos")
    .select(
      "final_refresh_attempts, final_refresh_finished_at, final_refresh_missing"
    )
    .eq("id", bingoId)
    .single();
  return {
    attempts: data?.final_refresh_attempts,
    finished: Boolean(data?.final_refresh_finished_at),
    missing: data?.final_refresh_missing,
  };
}

/** Holds every hiscores answer back until `release`. */
function holdHiscores(next: typeof answer) {
  const gate = Promise.withResolvers<void>();
  const asked = Promise.withResolvers<void>();
  answer = async (rsn) => {
    const result = await next(rsn);
    asked.resolve();
    await gate.promise;
    return result;
  };
  return { asked: asked.promise, release: () => gate.resolve() };
}

describe("a move during the last refresh", () => {
  test("splits at the saved score when the move commits first", async () => {
    await end();
    const held = holdHiscores(hiscoresSay(300, 1));
    const refresh = runFinalScoreRefreshes(at(1));
    await held.asked;
    await updatePlayerTeam(bingoId, "Racer", teams.b);
    held.release();
    await refresh;
    expect(await xpByTeam()).toEqual({ a: 200, b: 400, c: 0, total: 600 });
    expect(await finalState()).toEqual({
      attempts: 1,
      finished: true,
      missing: [],
    });
  });

  test("keeps the total whichever write lands first", async () => {
    for (let i = 1; i <= 15; i++) {
      answer = hiscoresSay(100 + i * 10, 0);
      await Promise.all([
        ...["Racer", "Racer Alt"].map(async (rsn) =>
          savePlayerSnapshot(
            player.id,
            "current",
            score((rsn === "Racer" ? 1000 : 5000) + 100 + i * 10, at(-20 + i)),
            rsn === "Racer" ? undefined : sideId
          )
        ),
        updatePlayerTeam(bingoId, "Racer", i % 2 ? teams.b : teams.a),
      ]);
      expect((await xpByTeam()).total).toBe(2 * (100 + i * 10));
    }
  });

  test("a move that began before the end cannot change the final score", async () => {
    const held = holdHiscores(hiscoresSay(900, 5));
    const moving = move(teams.b);
    await held.asked;

    await end();
    answer = hiscoresSay(300, 1);
    await runFinalScoreRefreshes(at(1));
    expect(await finalState()).toMatchObject({ finished: true });

    held.release();
    await moving;
    expect((await xpByTeam()).total).toBe(600);
  });
});

describe("a refresh that began before the end", () => {
  test("cannot replace a final score, even with newer hiscores", async () => {
    const held = holdHiscores(hiscoresSay(900, 5));
    const late = refreshCurrentScore(player);
    await held.asked;

    await end();
    answer = hiscoresSay(300, 1);
    await runFinalScoreRefreshes(at(1));

    held.release();
    await late;
    expect(await xpByTeam()).toEqual({ a: 600, b: 0, c: 0, total: 600 });
  });
});

describe("two moves", () => {
  test("in a row credit each team with its own part", async () => {
    answer = hiscoresSay(200, -15);
    await move(teams.b);
    answer = hiscoresSay(350, -10);
    await move(teams.c);
    await end();
    answer = hiscoresSay(400, 1);
    await runFinalScoreRefreshes(at(1));
    expect(await xpByTeam()).toEqual({ a: 400, b: 300, c: 100, total: 800 });
  });

  test("there and back add up again", async () => {
    answer = hiscoresSay(200, -15);
    await move(teams.b);
    answer = hiscoresSay(350, -10);
    await move(teams.a);
    answer = hiscoresSay(400, -5);
    // Only the main account: the side account stays at 350.
    await refreshCurrentScore(player);
    expect(await xpByTeam()).toEqual({ a: 450, b: 300, c: 0, total: 750 });
  });

  test("at the same moment keep the total", async () => {
    answer = hiscoresSay(200, -15);
    await Promise.all([move(teams.b), move(teams.c)]);
    answer = hiscoresSay(400, -10);
    await Promise.all([move(teams.a), move(teams.a), move(null)]);
    await updatePlayerTeam(bingoId, "Racer", teams.b);
    await end();
    answer = hiscoresSay(500, 1);
    await runFinalScoreRefreshes(at(1));
    const { a, total } = await xpByTeam();
    expect(a).toBeGreaterThanOrEqual(400);
    expect(total).toBe(1000);
  });

  test("the second one waits for the first and splits after it", async () => {
    let second!: Promise<unknown>;
    await sql.begin(async (tx) => {
      await tx`UPDATE bingo_players SET team_id = ${teams.b} WHERE id = ${player.id}`;
      second = updatePlayerTeam(bingoId, "Racer", teams.c);
      const early = await Promise.race([
        second.then(() => "finished"),
        Bun.sleep(300).then(() => "waiting"),
      ]);
      expect(early).toBe("waiting");
    });
    await second;
    const { data } = await getDb()
      .from("bingo_player_team_changes")
      .select("team_id")
      .eq("player_id", player.id)
      .order("id");
    expect(data?.map((row) => row.team_id)).toEqual([teams.a, teams.b]);
    expect(await xpByTeam()).toEqual({ a: 200, b: 0, c: 0, total: 200 });
  });
});

describe("a deleted team", () => {
  test("a move while the old team is deleted never gives its points away", async () => {
    for (let i = 0; i < 20; i++) {
      const old = await helpers.insertTestTeam(bingoId, `Old ${i}`);
      await sql`UPDATE bingo_players SET team_id = ${old.id} WHERE id = ${player.id}`;
      await Promise.all([
        updatePlayerTeam(bingoId, "Racer", teams.b),
        getDb()
          .from("bingo_teams")
          .delete()
          .eq("id", old.id)
          .then(({ error }) => expect(error).toBeNull()),
      ]);
      expect(await xpByTeam()).toEqual({ a: 200, b: 0, c: 0, total: 200 });
    }
  });
});

describe("two last refreshes", () => {
  test("at the same moment fetch each account once", async () => {
    await end();
    answer = hiscoresSay(300, 1);
    await Promise.all([1, 2, 3].map(() => runFinalScoreRefreshes(at(1))));
    expect(fetched.sort()).toEqual(["Racer", "Racer Alt"]);
    expect((await finalState()).attempts).toBe(1);
    expect(await xpByTeam()).toEqual({ a: 600, b: 0, c: 0, total: 600 });
  });

  test("one after the other leave the final score alone", async () => {
    await end();
    answer = hiscoresSay(300, 1);
    await runFinalScoreRefreshes(at(1));
    answer = hiscoresSay(900, 21);
    await runFinalScoreRefreshes(at(21));
    expect((await xpByTeam()).total).toBe(600);
  });

  test("a slow attempt cannot save after a later one closed the result", async () => {
    await end();
    const held = holdHiscores(hiscoresSay(900, 5));
    const slow = runFinalScoreRefreshes(at(1));
    await held.asked;
    answer = hiscoresSay(300, 1);
    await runFinalScoreRefreshes(at(21));
    expect((await xpByTeam()).total).toBe(600);
    held.release();
    await slow;
    expect((await xpByTeam()).total).toBe(600);
  });
});
