/**
 * One account belongs to at most one player in a bingo, as a main or as a side
 * account. These tests send the two requests at the same moment, in both
 * orders, against the real triggers and locks.
 */
import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { SQL } from "bun";

import { getDb } from "../../src/db/client.js";
import {
  addSideAccount,
  registerBingoPlayer,
  updatePlayerRsn,
  updateSideAccountRsn,
  type BingoPlayer,
} from "../../src/db/players.js";
import { upsertRsnClaim } from "../../src/db/rsnClaims.js";
import {
  deleteTestBingo,
  deleteTestUser,
  getLocalStackConfig,
  insertTestBingo,
  insertTestUser,
  resolveDbUrl,
  uniqueSuffix,
  type BingoRow,
} from "./helpers.js";

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[account-link-race.test.ts] skipping: ${stack.reason}`);
}
const dbUrl = stack.reachable ? await resolveDbUrl() : null;

const ROUNDS = 40;
const createdBingoIds: string[] = [];
const createdUserIds: string[] = [];
let bingo: BingoRow;
let owner: BingoPlayer;

beforeEach(async () => {
  if (!stack.reachable) return;
  bingo = await insertTestBingo(`LinkRace ${uniqueSuffix()}`);
  createdBingoIds.push(bingo.id);
  owner = await registerBingoPlayer(bingo.id, "Link Owner");
});

afterAll(async () => {
  if (!stack.reachable) return;
  await Promise.all(
    createdBingoIds.map((id) => deleteTestBingo(id).catch(() => undefined))
  );
  await Promise.all(createdUserIds.map((id) => deleteTestUser(id)));
});

/** How many players hold `rsn` as a main, and how many as a side account. */
async function holdersOf(rsn: string) {
  const [mains, sides] = await Promise.all([
    getDb()
      .from("bingo_players")
      .select("id")
      .eq("bingo_id", bingo.id)
      .eq("rsn", rsn),
    getDb()
      .from("bingo_player_side_accounts")
      .select("id, bingo_players!inner(bingo_id)")
      .eq("bingo_players.bingo_id", bingo.id)
      .eq("rsn", rsn),
  ]);
  expect(mains.error ?? sides.error).toBeNull();
  return { mains: mains.data?.length, sides: sides.data?.length };
}

/** Exactly one request succeeds, and the loser gets the 409, not a deadlock. */
async function expectOneWinner(
  rsn: string,
  asSide: Promise<unknown>,
  asMain: Promise<unknown>
): Promise<"side" | "main"> {
  const [side, main] = await Promise.allSettled([asSide, asMain]);
  const outcome = `${rsn}: side ${side.status}, main ${main.status}`;
  const sideWon = side.status === "fulfilled";
  expect(outcome).toBe(
    sideWon
      ? `${rsn}: side fulfilled, main rejected`
      : `${rsn}: side rejected, main fulfilled`
  );
  const loser = sideWon ? main : side;
  if (loser.status === "rejected")
    expect(loser.reason).toMatchObject({ statusCode: 409 });
  expect(await holdersOf(rsn)).toEqual(
    sideWon ? { mains: 0, sides: 1 } : { mains: 1, sides: 0 }
  );
  return sideWon ? "side" : "main";
}

/** Exactly one of two spellings was accepted, and the other got the 409. */
async function expectOneFulfilled(
  spellings: string[],
  results: PromiseSettledResult<unknown>[]
): Promise<void> {
  const label = spellings.join(" / ");
  const refused = results.filter((r) => r.status === "rejected");
  expect(`${label}: ${refused.length} refused`).toBe(`${label}: 1 refused`);
  expect(refused[0]).toMatchObject({ reason: { statusCode: 409 } });
  const holders = await Promise.all(spellings.map(holdersOf));
  const stored = holders.map((h) => (h.mains ?? 0) + (h.sides ?? 0));
  expect(stored.sort()).toEqual([0, 1]);
}

describe.skipIf(!stack.reachable)("the same account in two requests", () => {
  test("a side account link and a registration never both win", async () => {
    for (let i = 0; i < ROUNDS; i++) {
      const rsn = `Race ${i}`;
      const link = () => addSideAccount(owner.id, rsn);
      const register = () => registerBingoPlayer(bingo.id, rsn);
      // Alternate which request leaves first.
      if (i % 2) {
        const main = register();
        await expectOneWinner(rsn, link(), main);
      } else {
        await expectOneWinner(rsn, link(), register());
      }
    }
  }, 60_000);

  test("two renames onto one name never both win", async () => {
    for (let i = 0; i < ROUNDS / 2; i++) {
      const rsn = `Renamed ${i}`;
      const main = await registerBingoPlayer(bingo.id, `Old Main ${i}`);
      const side = await addSideAccount(owner.id, `Old Side ${i}`);
      const [asSide, asMain] = await Promise.allSettled([
        updateSideAccountRsn(side.id, rsn),
        updatePlayerRsn(main.id, main.rsn, rsn),
      ]);
      expect([asSide.status, asMain.status].sort()).toEqual([
        "fulfilled",
        "rejected",
      ]);
      const holders = await holdersOf(rsn);
      expect((holders.mains ?? 0) + (holders.sides ?? 0)).toBe(1);
    }
  }, 60_000);

  test("two mains that link each other are both refused", async () => {
    const other = await registerBingoPlayer(bingo.id, "Link Other");
    const results = await Promise.allSettled([
      addSideAccount(owner.id, other.rsn),
      addSideAccount(other.id, owner.rsn),
    ]);
    for (const result of results) {
      expect(result).toMatchObject({
        status: "rejected",
        reason: { statusCode: 409 },
      });
    }
  });

  test("two players linking one side account never both win", async () => {
    const other = await registerBingoPlayer(bingo.id, "Link Other");
    for (let i = 0; i < ROUNDS; i++) {
      const spellings = [`Shared Alt ${i}`, `shared_alt-${i}`];
      if (i % 2) spellings.reverse();
      const results = await Promise.allSettled([
        addSideAccount(owner.id, spellings[0]),
        addSideAccount(other.id, spellings[1]),
      ]);
      await expectOneFulfilled(spellings, results);
    }
  }, 60_000);

  test("two spellings of one main never both register", async () => {
    for (let i = 0; i < ROUNDS; i++) {
      const spellings = [`Shared Main ${i}`, `shared-main_${i}`];
      if (i % 2) spellings.reverse();
      const results = await Promise.allSettled(
        spellings.map((rsn) => registerBingoPlayer(bingo.id, rsn))
      );
      await expectOneFulfilled(spellings, results);
    }
  }, 60_000);

  test("the same registration sent twice at once still returns one player", async () => {
    for (let i = 0; i < ROUNDS / 2; i++) {
      const [a, b] = await Promise.all([
        registerBingoPlayer(bingo.id, `Twice ${i}`),
        registerBingoPlayer(bingo.id, `twice ${i}`),
      ]);
      expect(a.id).toBe(b.id);
    }
  }, 60_000);

  test("two users claiming spellings of one account never both win", async () => {
    const users = await Promise.all([
      insertTestUser("user", "ClaimRaceA"),
      insertTestUser("user", "ClaimRaceB"),
    ]);
    createdUserIds.push(...users.map((u) => u.id));
    for (let i = 0; i < ROUNDS; i++) {
      const name = `claim ${uniqueSuffix()}`.toLowerCase();
      const spellings = [name, name.replace(/ /g, "-")];
      const results = await Promise.allSettled(
        users.map((user, n) => upsertRsnClaim(user.id, spellings[n], spellings[n]))
      );
      const refused = results.filter((r) => r.status === "rejected");
      expect(`${name}: ${refused.length} refused`).toBe(`${name}: 1 refused`);
      expect(refused[0]).toMatchObject({
        reason: { statusCode: 409, code: "RSN_TAKEN" },
      });
    }
  }, 60_000);

  test("a second player linking the same side account waits, then is refused", async () => {
    const other = await registerBingoPlayer(bingo.id, "Link Other");
    const sql = new SQL(dbUrl!, { max: 1 });
    try {
      let second!: Promise<unknown>;
      await sql.begin(async (tx) => {
        await tx`INSERT INTO bingo_player_side_accounts (player_id, rsn) VALUES (${owner.id}, 'Held Alt')`;
        second = addSideAccount(other.id, "held_alt");
        const early = await Promise.race([
          second.then(
            () => "finished",
            () => "finished"
          ),
          Bun.sleep(500).then(() => "waiting"),
        ]);
        expect(early).toBe("waiting");
      });
      await expect(second).rejects.toMatchObject({ statusCode: 409 });
    } finally {
      await sql.close();
    }
  });

  // The rounds above cannot choose the order. Here the first request holds its
  // transaction open, so the second one is certain to overlap it.
  for (const first of ["side", "main"] as const) {
    test(`the second request waits and is refused when the ${first} link is first`, async () => {
      const rsn = "Held Open";
      const sql = new SQL(dbUrl!, { max: 1 });
      try {
        let second!: Promise<unknown>;
        await sql.begin(async (tx) => {
          if (first === "side") {
            await tx`INSERT INTO bingo_player_side_accounts (player_id, rsn) VALUES (${owner.id}, ${rsn})`;
          } else {
            await tx`INSERT INTO bingo_players (bingo_id, rsn) VALUES (${bingo.id}, ${rsn})`;
          }
          second =
            first === "side"
              ? registerBingoPlayer(bingo.id, rsn)
              : addSideAccount(owner.id, rsn);
          const early = await Promise.race([
            second.then(
              () => "finished",
              () => "finished"
            ),
            Bun.sleep(500).then(() => "waiting"),
          ]);
          expect(early).toBe("waiting");
        });
        await expect(second).rejects.toMatchObject({ statusCode: 409 });
        expect(await holdersOf(rsn)).toEqual(
          first === "side" ? { mains: 0, sides: 1 } : { mains: 1, sides: 0 }
        );
      } finally {
        await sql.close();
      }
    });
  }
});
