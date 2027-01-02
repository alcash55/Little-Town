import { expect, mock, test } from "bun:test";

import { AppError } from "../../src/middleware/errorHandler.js";

/** What the database triggers raise, as supabase-js hands it over. */
let refusal: { code: string; message: string; details: string };

mock.module("../../src/db/client.js", () => ({
  getDb: () => ({
    from: () => ({ upsert: async () => ({ error: refusal }) }),
  }),
}));

const { addSideAccount, registerBingoPlayer } = await import(
  "../../src/db/players.js"
);

const rejection = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (e: unknown) => e
  );

test("linking another player's main account is refused with the reason", async () => {
  refusal = {
    code: "P0001",
    message: "SIDE_ACCOUNT_IS_A_MAIN",
    details: "Iron Bob",
  };
  const error = await rejection(addSideAccount("player-1", "iron_bob"));
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject({
    statusCode: 409,
    message:
      '"Iron Bob" is another player\'s main account in this bingo, so it cannot be linked as a side account',
  });
});

test("registering a main that is linked to someone else names that player", async () => {
  refusal = {
    code: "P0001",
    message: "MAIN_IS_A_SIDE_ACCOUNT",
    details: "Alice",
  };
  const error = await rejection(registerBingoPlayer("bingo-1", "Iron Bob"));
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject({
    statusCode: 409,
    message:
      '"Iron Bob" is already linked as a side account of Alice in this bingo. An admin has to remove that link before it can join as its own player',
  });
});

test("linking a side account another player holds says who and to ask an admin", async () => {
  refusal = {
    code: "P0001",
    message: "SIDE_ACCOUNT_IS_LINKED",
    details: "Alice",
  };
  const error = await rejection(addSideAccount("player-1", "Iron Bob"));
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject({
    statusCode: 409,
    message:
      '"Iron Bob" is already linked as a side account of Alice in this bingo. An admin has to remove that link before another player can use it',
  });
});

test("registering another spelling of a registered main names that main", async () => {
  refusal = {
    code: "P0001",
    message: "MAIN_IS_REGISTERED",
    details: "Iron Bob",
  };
  const error = await rejection(registerBingoPlayer("bingo-1", "iron_bob"));
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject({
    statusCode: 409,
    message:
      '"iron_bob" is already linked to the player Iron Bob in this bingo. An admin has to remove that player before it can join again',
  });
});

test("any other database failure stays a server error", async () => {
  refusal = { code: "08006", message: "connection failure", details: "" };
  const error = await rejection(addSideAccount("player-1", "Alt"));
  expect(error).not.toBeInstanceOf(AppError);
});
