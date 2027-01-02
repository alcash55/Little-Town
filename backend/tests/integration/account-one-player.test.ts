/**
 * One account belongs to at most one player in a bingo. Databases already hold
 * links that break this, so the migration has to apply over them, leave them
 * alone, and let an admin list and resolve them.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { SQL, type TransactionSQL } from "bun";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  addSideAccount,
  registerBingoPlayer,
  removeSideAccount,
  updatePlayerTeam,
  updateSideAccountRsn,
  type BingoPlayer,
} from "../../src/db/players.js";
import { getDb } from "../../src/db/client.js";
import { reassignRsnClaim, upsertRsnClaim } from "../../src/db/rsnClaims.js";
import {
  deleteTestBingo,
  deleteTestUser,
  getLocalStackConfig,
  insertTestBingo,
  insertTestTeam,
  insertTestUser,
  resolveDbUrl,
  uniqueSuffix,
  type BingoRow,
} from "./helpers.js";

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[account-one-player.test.ts] skipping: ${stack.reason}`);
}
const dbUrl = stack.reachable ? await resolveDbUrl() : null;

const root = join(import.meta.dir, "../..");
const migration = () =>
  readFileSync(
    join(root, "supabase/migrations/20261225000400_one_player_per_account.sql"),
    "utf8"
  );
/** The queries admins are told to run, taken from the README itself. */
const readmeQueries = () => {
  const section = readFileSync(join(root, "README.md"), "utf8")
    .split("### Side account links")[1]
    .split("\n### ")[0];
  return [...section.matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1]);
};

const bingoIds: string[] = [];
const userIds: string[] = [];
let bingo: BingoRow;
let alice: BingoPlayer;
let bob: BingoPlayer;

beforeAll(async () => {
  if (!stack.reachable) return;
  bingo = await insertTestBingo(`OnePlayer ${uniqueSuffix()}`);
  bingoIds.push(bingo.id);
  alice = await registerBingoPlayer(bingo.id, "Alice");
  bob = await registerBingoPlayer(bingo.id, "Bob");
});

afterAll(async () => {
  if (!stack.reachable) return;
  await Promise.all(bingoIds.map((id) => deleteTestBingo(id)));
  await Promise.all(userIds.map((id) => deleteTestUser(id)));
});

describe.skipIf(!stack.reachable)("one player per account", () => {
  test("a side account is refused to a second player in any spelling", async () => {
    await addSideAccount(alice.id, "Iron Alt");
    for (const rsn of ["Iron Alt", "IRON ALT", "iron_alt", "Iron-Alt"]) {
      await expect(addSideAccount(bob.id, rsn)).rejects.toMatchObject({
        statusCode: 409,
        message: expect.stringContaining("already linked as a side account of Alice"),
      });
    }
  });

  test("the player who holds it can link it again and respell it", async () => {
    const first = await addSideAccount(alice.id, "Own Alt");
    expect((await addSideAccount(alice.id, "Own Alt")).id).toBe(first.id);
    expect((await updateSideAccountRsn(first.id, "own_alt")).rsn).toBe("own_alt");
  });

  test("once unlinked, another player can link it", async () => {
    const link = await addSideAccount(alice.id, "Passed On");
    await removeSideAccount(alice.id, link.id);
    expect((await addSideAccount(bob.id, "passed_on")).player_id).toBe(bob.id);
  });

  test("an admin can move a side account to another player", async () => {
    const link = await addSideAccount(alice.id, "Moved Alt");
    const { error } = await getDb()
      .from("bingo_player_side_accounts")
      .update({ player_id: bob.id })
      .eq("id", link.id);
    expect(error).toBeNull();
  });

  test("a rename onto another player's side account is refused", async () => {
    await addSideAccount(alice.id, "Rename Goal");
    const link = await addSideAccount(bob.id, "Rename From");
    await expect(updateSideAccountRsn(link.id, "rename-goal")).rejects.toThrow(
      "SIDE_ACCOUNT_IS_LINKED"
    );
  });

  test("a main is refused a second time in another spelling", async () => {
    await registerBingoPlayer(bingo.id, "Iron Main");
    for (const rsn of ["iron_main", "Iron-Main"]) {
      await expect(registerBingoPlayer(bingo.id, rsn)).rejects.toMatchObject({
        statusCode: 409,
      });
    }
  });

  test("the same account can play in another bingo under someone else", async () => {
    await addSideAccount(alice.id, "Next Bingo");
    const next = await insertTestBingo(`OnePlayer next ${uniqueSuffix()}`);
    bingoIds.push(next.id);
    const carol = await registerBingoPlayer(next.id, "Carol");
    await addSideAccount(carol.id, "Next Bingo");
    expect((await registerBingoPlayer(next.id, "Alice")).bingo_id).toBe(next.id);
  });

  test("an admin can hand a claimed name to another user", async () => {
    const [from, to] = await Promise.all([
      insertTestUser("user", "ClaimFrom"),
      insertTestUser("user", "ClaimTo"),
    ]);
    userIds.push(from.id, to.id);
    const name = `claim ${uniqueSuffix()}`.toLowerCase();
    await upsertRsnClaim(from.id, name, name);
    // Claiming your own name again, in either spelling, is allowed.
    await upsertRsnClaim(from.id, name, name);
    expect((await reassignRsnClaim(name, to.id)).userId).toBe(to.id);
    await expect(
      upsertRsnClaim(from.id, name, name.replace(/ /g, "-"))
    ).rejects.toMatchObject({ statusCode: 409, code: "RSN_TAKEN" });
  });
});

describe.skipIf(!stack.reachable)("a database that already has duplicates", () => {
  const rowsOf = async (tx: TransactionSQL, id: string) => ({
    mains: await tx`SELECT * FROM bingo_players WHERE bingo_id = ${id} ORDER BY id`,
    sides: await tx`
      SELECT s.* FROM bingo_player_side_accounts s
      JOIN bingo_players p ON p.id = s.player_id
      WHERE p.bingo_id = ${id} ORDER BY s.id`,
  });

  test("the migration applies twice, keeps every row, and the README lists them", async () => {
    const old = await insertTestBingo(`OnePlayer old ${uniqueSuffix()}`);
    bingoIds.push(old.id);
    const team = await insertTestTeam(old.id, "Red");
    const one = await registerBingoPlayer(old.id, "Player One");
    const two = await registerBingoPlayer(old.id, "Player Two");
    const users = await Promise.all([
      insertTestUser("user", "DupClaimA"),
      insertTestUser("user", "DupClaimB"),
    ]);
    userIds.push(...users.map((u) => u.id));
    const claimed = `dup ${uniqueSuffix()}`.toLowerCase();

    const sql = new SQL(dbUrl!, { max: 1 });
    try {
      await sql.begin(async (tx) => {
        // Skips triggers for this transaction, as if the rows predate them.
        await tx`SET LOCAL session_replication_role = replica`;
        await tx`INSERT INTO bingo_player_side_accounts (player_id, rsn)
                 VALUES (${one.id}, 'Shared Alt'), (${two.id}, 'shared_alt'),
                        (${one.id}, 'Player-Two')`;
        await tx`INSERT INTO bingo_players (bingo_id, rsn) VALUES (${old.id}, 'player_one')`;
        await tx`INSERT INTO rsn_claims (user_id, rsn, rsn_normalized)
                 VALUES (${users[0].id}, ${claimed}, ${claimed}),
                        (${users[1].id}, ${claimed.replace(" ", "-")}, ${claimed.replace(" ", "-")})`;
      });

      await sql.begin(async (tx) => {
        const before = await rowsOf(tx, old.id);
        await tx.unsafe(migration());
        await tx.unsafe(migration());
        expect(await rowsOf(tx, old.id)).toEqual(before);
      });

      const [players, claims] = readmeQueries();
      const listed: Array<{ bingo: string; account: string; players: number }> =
        await sql.unsafe(players);
      expect(
        listed
          .filter((row) => row.bingo === old.name)
          .map((row) => `${row.account}: ${row.players}`)
          .sort()
      ).toEqual(["player one: 2", "player two: 2", "shared alt: 2"]);
      const claimRows: Array<{ account: string; users: number }> =
        await sql.unsafe(claims);
      // uniqueSuffix has a hyphen, which the query folds into a space.
      const folded = claimed.replaceAll("-", " ");
      expect(claimRows.find((row) => row.account === folded)?.users).toBe(2);
    } finally {
      await sql.close();
    }

    // Old duplicates keep working: repeats, team moves and notes.
    expect((await addSideAccount(two.id, "shared_alt")).player_id).toBe(two.id);
    expect((await registerBingoPlayer(old.id, "player_one")).rsn).toBe("player_one");
    expect((await updatePlayerTeam(old.id, "player_one", team.id)).team_id).toBe(
      team.id
    );
    // Claiming your own name again is still allowed.
    await upsertRsnClaim(users[0].id, claimed, claimed);

    // An admin resolves one by removing the wrong link. It cannot come back.
    const link = await addSideAccount(two.id, "shared_alt");
    await removeSideAccount(two.id, link.id);
    await expect(addSideAccount(two.id, "shared_alt")).rejects.toMatchObject({
      statusCode: 409,
    });
  });
});
