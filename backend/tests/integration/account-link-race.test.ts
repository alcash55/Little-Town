/**
 * One account may not be a player's main and another player's side account in
 * the same bingo. These tests send the two requests at the same moment, in both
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
import {
  deleteTestBingo,
  getLocalStackConfig,
  insertTestBingo,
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
