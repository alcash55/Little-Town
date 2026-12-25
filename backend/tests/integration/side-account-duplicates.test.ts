/**
 * A side account's hiscore deltas are summed into its player's total. If the
 * "side account" is really the player's own main (or a respelling of another
 * side account), the same gains count twice and the team's KC/XP tiles
 * complete early. bingo_players.rsn is citext for this reason; the side
 * account table compares plain text, so the check has to be explicit.
 */
import { afterAll, describe, expect, test } from "bun:test";

import {
  addSideAccount,
  findDuplicateSideAccountReason,
  registerBingoPlayer,
} from "../../src/db/players.js";
import {
  getLocalStackConfig,
  insertTestBingo,
  deleteTestBingo,
  uniqueSuffix,
  type BingoRow,
} from "./helpers.js";

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[side-account-duplicates.test.ts] skipping: ${stack.reason}`);
}
const createdBingoIds: string[] = [];

describe.skipIf(!stack.reachable)("duplicate side accounts", () => {
  let bingo: BingoRow;
  let playerId: string;
  let mainRsn: string;
  let sideRsn: string;

  test("fixtures: bingo, player, one side account", async () => {
    bingo = await insertTestBingo(`test-side-dup-${uniqueSuffix()}`);
    createdBingoIds.push(bingo.id);
    mainRsn = `Main ${uniqueSuffix()}`;
    playerId = (await registerBingoPlayer(bingo.id, mainRsn)).id;
    sideRsn = `Alt ${uniqueSuffix()}`;
    await addSideAccount(playerId, sideRsn);
  });

  test("the player's own main account, in any casing, is a duplicate", async () => {
    expect(
      await findDuplicateSideAccountReason(playerId, mainRsn.toUpperCase())
    ).toMatch(/main account/i);
  });

  test("underscores and extra spaces do not hide the main account", async () => {
    const respelled = ` ${mainRsn.replace(/ /g, "_")} `;
    expect(
      await findDuplicateSideAccountReason(playerId, respelled)
    ).toMatch(/main account/i);
  });

  test("a case variant of an existing side account is a duplicate", async () => {
    expect(
      await findDuplicateSideAccountReason(playerId, sideRsn.toLowerCase())
    ).toMatch(/already tracked/i);
  });

  test("re-adding the exact same side account stays an idempotent no-op", async () => {
    expect(await findDuplicateSideAccountReason(playerId, sideRsn)).toBeNull();
  });

  test("hyphens do not hide the main account or another side account", async () => {
    expect(
      await findDuplicateSideAccountReason(playerId, mainRsn.replace(/ /g, "-"))
    ).toMatch(/main account/i);
    expect(
      await findDuplicateSideAccountReason(playerId, sideRsn.replace(/ /g, "-"))
    ).toMatch(/already tracked/i);
  });

  test("an exact repeat stays a no-op when another spelling is already stored", async () => {
    // Rows like this predate the check, so insert it without asking first.
    await addSideAccount(playerId, sideRsn.toLowerCase().replace(/ /g, "_"));
    expect(await findDuplicateSideAccountReason(playerId, sideRsn)).toBeNull();
  });

  test("another player's main account cannot be linked, in any spelling", async () => {
    const otherMain = `Other ${uniqueSuffix()}`;
    await registerBingoPlayer(bingo.id, otherMain);
    await expect(
      addSideAccount(playerId, otherMain.toLowerCase().replace(/ /g, "_"))
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  test("linking and registering the same name at once lets only one through", async () => {
    const name = `Race ${uniqueSuffix()}`;
    const results = await Promise.allSettled([
      addSideAccount(playerId, name),
      registerBingoPlayer(bingo.id, name),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  test("a new name is accepted", async () => {
    expect(
      await findDuplicateSideAccountReason(playerId, `Fresh ${uniqueSuffix()}`)
    ).toBeNull();
  });
});

afterAll(async () => {
  if (!stack.reachable) return;
  await Promise.all(
    createdBingoIds.map((id) => deleteTestBingo(id).catch(() => undefined))
  );
});
