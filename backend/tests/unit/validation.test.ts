import { describe, test, expect } from "bun:test";
import type { Request, Response, NextFunction } from "express";

import {
  validateBody,
  bingoDetailsSchema,
  bingoUpdateSchema,
  boardTileSchema,
  boardTilesSchema,
  draftAssignmentsSchema,
  playerRegistrationSchema,
  sideAccountSchema,
  screenshotApprovalSchema,
  rsnClaimSchema,
  bingoDeleteSchema,
  bingoCloneSchema,
  rsnClaimReassignSchema,
} from "../../src/lib/validation.js";

// -------------------------------------------------------
// bingoUpdateSchema — status enum
// -------------------------------------------------------

describe("bingoUpdateSchema status enum", () => {
  test.each([["draft"], ["complete"], ["archived"]])(
    "accepts %s",
    (status: string) => {
      const result = bingoUpdateSchema.safeParse({ status });
      expect(result.success).toBe(true);
    }
  );

  test("rejects 'active' — activation must go through POST /bingo/activate", () => {
    const result = bingoUpdateSchema.safeParse({ status: "active" });
    expect(result.success).toBe(false);
  });

  test("rejects 'ended' (not a real status)", () => {
    const result = bingoUpdateSchema.safeParse({ status: "ended" });
    expect(result.success).toBe(false);
  });

  test("all fields are optional — empty object is valid", () => {
    const result = bingoUpdateSchema.safeParse({});
    expect(result.success).toBe(true);
  });
});

// -------------------------------------------------------
// Duplicate team names rejected (bingoDetailsSchema + bingoUpdateSchema)
// -------------------------------------------------------

describe("duplicate team names rejected", () => {
  test("bingoDetailsSchema rejects case-insensitive duplicate team names", () => {
    const result = bingoDetailsSchema.safeParse({
      name: "Test Bingo",
      teams: ["Team A", "team a"],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Team names must be unique");
    }
  });

  test("bingoDetailsSchema accepts unique team names", () => {
    const result = bingoDetailsSchema.safeParse({
      name: "Test Bingo",
      teams: ["Team A", "Team B"],
    });
    expect(result.success).toBe(true);
  });

  test("bingoUpdateSchema rejects case-insensitive duplicate team names", () => {
    const result = bingoUpdateSchema.safeParse({ teams: ["Alpha", "alpha"] });
    expect(result.success).toBe(false);
  });

  test("bingoUpdateSchema accepts unique team names", () => {
    const result = bingoUpdateSchema.safeParse({
      teams: ["Alpha", "Beta", "Gamma"],
    });
    expect(result.success).toBe(true);
  });

  test("bingoDetailsSchema requires a non-empty bingo name", () => {
    const result = bingoDetailsSchema.safeParse({ name: "" });
    expect(result.success).toBe(false);
  });
});

// -------------------------------------------------------
// Board tiles
// -------------------------------------------------------

describe("boardTileSchema", () => {
  test("accepts a well-formed tile", () => {
    const result = boardTileSchema.safeParse({
      type: "Kill Count",
      task: "Kill 50 Zulrah",
      points: 10,
      killCount: 50,
    });
    expect(result.success).toBe(true);
  });

  test("rejects an unknown tile type", () => {
    const result = boardTileSchema.safeParse({
      type: "Not A Type",
      task: "Do a thing",
      points: 1,
    });
    expect(result.success).toBe(false);
  });

  test("rejects an empty task", () => {
    const result = boardTileSchema.safeParse({
      type: "Drops",
      task: "",
      points: 1,
    });
    expect(result.success).toBe(false);
  });

  test("rejects a task longer than 100 characters", () => {
    const result = boardTileSchema.safeParse({
      type: "Drops",
      task: "x".repeat(101),
      points: 1,
    });
    expect(result.success).toBe(false);
  });

  test("passthrough retains unrecognized metadata fields", () => {
    const result = boardTileSchema.safeParse({
      type: "Experience",
      task: "Get 1m Slayer XP",
      points: 5,
      experience: 1_000_000,
      customBadge: "gold-star",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).customBadge).toBe(
        "gold-star"
      );
    }
  });

  test.each([undefined, null, "", -5, 1.5])(
    "rejects points of %p and says what is needed",
    (points) => {
      const result = boardTilesSchema.safeParse([
        { type: "Drops", task: "Twisted bow", points },
      ]);
      expect(result.error?.issues[0].message).toBe(
        "Every tile needs points: a whole number of 0 or more"
      );
    }
  );

  test("accepts a free space worth 0 points", () => {
    const result = boardTilesSchema.safeParse([
      { type: "Drops", task: "Free space", points: 0, dropsAmount: 1 },
    ]);
    expect(result.success).toBe(true);
  });

  // A target of 0 would complete the tile for every team at once.
  test.each([
    ["Kill Count", "killCount", "kill count"],
    ["Experience", "experience", "XP"],
    ["Drops", "dropsAmount", "drops amount"],
  ])("a %s tile needs its own amount", (type, field, name) => {
    const parse = (fields: object) =>
      boardTilesSchema.safeParse([
        { type, task: "Zulrah", points: 1, ...fields },
      ]);
    for (const amount of [undefined, null, "", 0, -5, 1.5]) {
      expect({
        amount,
        error: parse({ [field]: amount }).error?.issues[0].message,
      }).toEqual({
        amount,
        error: `Enter the ${name} for "Zulrah": a whole number of 1 or more`,
      });
    }
    expect(parse({ [field]: 1 }).success).toBe(true);
  });

  test("boardTilesSchema validates an array of tiles", () => {
    const result = boardTilesSchema.safeParse([
      { type: "Kill Count", task: "Task 1", points: 1, killCount: 5 },
      { type: "Drops", task: "Task 2", points: 2, dropsAmount: 1 },
    ]);
    expect(result.success).toBe(true);
  });
});

// -------------------------------------------------------
// Draft assignments
// -------------------------------------------------------

describe("draftAssignmentsSchema", () => {
  test("accepts assignments with a null teamId (unassigned)", () => {
    const result = draftAssignmentsSchema.safeParse([
      { rsn: "Zezima", teamId: null },
    ]);
    expect(result.success).toBe(true);
  });

  test("accepts assignments with a string teamId", () => {
    const result = draftAssignmentsSchema.safeParse([
      { rsn: "Zezima", teamId: "11111111-1111-1111-1111-111111111111" },
    ]);
    expect(result.success).toBe(true);
  });

  test("rejects an entry missing the teamId key entirely", () => {
    const result = draftAssignmentsSchema.safeParse([{ rsn: "Zezima" }]);
    expect(result.success).toBe(false);
  });

  test("rejects an empty rsn", () => {
    const result = draftAssignmentsSchema.safeParse([
      { rsn: "", teamId: null },
    ]);
    expect(result.success).toBe(false);
  });
});

// -------------------------------------------------------
// Player registration / side accounts
// -------------------------------------------------------

describe("playerRegistrationSchema", () => {
  test("requires a non-empty rsn", () => {
    const result = playerRegistrationSchema.safeParse({ rsn: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("RSN is required");
    }
  });

  test("teamId is optional", () => {
    const result = playerRegistrationSchema.safeParse({ rsn: "Zezima" });
    expect(result.success).toBe(true);
  });

  test("accepts rsn plus a UUID teamId", () => {
    const result = playerRegistrationSchema.safeParse({
      rsn: "Zezima",
      teamId: "6f1c3a52-84de-4c0e-9a57-0d5a1a1b2c3d",
    });
    expect(result.success).toBe(true);
  });

  test("rejects a teamId that is not a UUID", () => {
    const result = playerRegistrationSchema.safeParse({
      rsn: "Zezima",
      teamId: "team-1",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("teamId must be a valid UUID");
    }
  });
});

describe("sideAccountSchema", () => {
  test("requires a non-empty rsn", () => {
    const result = sideAccountSchema.safeParse({ rsn: "" });
    expect(result.success).toBe(false);
  });

  test("notes is optional", () => {
    const result = sideAccountSchema.safeParse({ rsn: "AltAccount" });
    expect(result.success).toBe(true);
  });
});

describe("screenshotApprovalSchema (contract 2)", () => {
  test("requires a non-empty tileId", () => {
    const result = screenshotApprovalSchema.safeParse({
      tileId: "",
      teamId: "team-1",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Tile ID is required");
    }
  });

  test("requires a non-empty teamId", () => {
    const result = screenshotApprovalSchema.safeParse({
      tileId: "tile-1",
      teamId: "",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Team ID is required");
    }
  });

  test("playerId is optional", () => {
    const result = screenshotApprovalSchema.safeParse({
      tileId: "tile-1",
      teamId: "team-1",
    });
    expect(result.success).toBe(true);
  });

  test("accepts tileId, teamId and playerId together", () => {
    const result = screenshotApprovalSchema.safeParse({
      tileId: "tile-1",
      teamId: "team-1",
      playerId: "player-1",
    });
    expect(result.success).toBe(true);
  });

  test("rejects an empty-string playerId", () => {
    const result = screenshotApprovalSchema.safeParse({
      tileId: "tile-1",
      teamId: "team-1",
      playerId: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("rsnClaimSchema (POST /onboarding/rsn)", () => {
  test("requires a non-empty rsn", () => {
    const result = rsnClaimSchema.safeParse({ rsn: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("RSN is required");
    }
  });

  test("accepts a normal rsn", () => {
    const result = rsnClaimSchema.safeParse({ rsn: "Zezima" });
    expect(result.success).toBe(true);
  });

  test("rejects an rsn over 40 characters", () => {
    const result = rsnClaimSchema.safeParse({ rsn: "x".repeat(41) });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("RSN is too long");
    }
  });

  test("missing rsn key entirely is rejected", () => {
    const result = rsnClaimSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});

// -------------------------------------------------------
// Sprint 17 Track A2/A3/A4 schemas
// -------------------------------------------------------

describe("bingoDeleteSchema (DELETE /admin/bingo/:bingoId)", () => {
  test("empty body is valid — force defaults to absent (guard only applies to active bingos)", () => {
    const result = bingoDeleteSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.force).toBeUndefined();
  });

  test("accepts force: true", () => {
    const result = bingoDeleteSchema.safeParse({ force: true });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.force).toBe(true);
  });

  test("accepts force: false", () => {
    const result = bingoDeleteSchema.safeParse({ force: false });
    expect(result.success).toBe(true);
  });

  test("rejects a non-boolean force value", () => {
    const result = bingoDeleteSchema.safeParse({ force: "true" });
    expect(result.success).toBe(false);
  });
});

describe("bingoCloneSchema (POST /admin/bingo/clone)", () => {
  const valid = {
    sourceBingoId: "11111111-1111-1111-1111-111111111111",
    name: "Round 2",
    startDate: "2099-08-01T00:00:00.000Z",
    endDate: "2099-08-15T00:00:00.000Z",
  };

  test("accepts a well-formed clone request", () => {
    const result = bingoCloneSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  test("rejects a missing sourceBingoId", () => {
    const { sourceBingoId: _drop, ...rest } = valid;
    const result = bingoCloneSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  test("rejects an empty name", () => {
    const result = bingoCloneSchema.safeParse({ ...valid, name: "" });
    expect(result.success).toBe(false);
  });

  test("rejects a missing startDate", () => {
    const { startDate: _drop, ...rest } = valid;
    const result = bingoCloneSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  test("rejects a missing endDate", () => {
    const { endDate: _drop, ...rest } = valid;
    const result = bingoCloneSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  test("rejects an end before the start, naming the rule", () => {
    const result = bingoCloneSchema.safeParse({
      ...valid,
      startDate: "2099-08-15T18:00:00.000Z",
      endDate: "2099-08-15T09:00:00.000Z",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "endDate must be after startDate"
      );
    }
  });

  test("rejects an end equal to the start", () => {
    const result = bingoCloneSchema.safeParse({
      ...valid,
      endDate: valid.startDate,
    });
    expect(result.success).toBe(false);
  });

  test("rejects a date that is not a date", () => {
    const result = bingoCloneSchema.safeParse({ ...valid, startDate: "soon" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "startDate must be a valid date"
      );
    }
  });
});

describe("bingo create and update date order", () => {
  const range = {
    start: "2099-08-15T18:00:00.000Z",
    end: "2099-08-15T09:00:00.000Z",
  };

  test("bingoDetailsSchema rejects an end before the start", () => {
    const result = bingoDetailsSchema.safeParse({ name: "Round 2", ...range });
    expect(result.success).toBe(false);
  });

  test("bingoDetailsSchema accepts a later end, or only one date", () => {
    expect(
      bingoDetailsSchema.safeParse({
        name: "Round 2",
        start: range.end,
        end: range.start,
      }).success
    ).toBe(true);
    expect(
      bingoDetailsSchema.safeParse({ name: "Round 2", start: range.start })
        .success
    ).toBe(true);
  });

  test("bingoUpdateSchema rejects an end before the start", () => {
    const result = bingoUpdateSchema.safeParse({
      startDate: range.start,
      endDate: range.end,
    });
    expect(result.success).toBe(false);
  });

  test("bingoUpdateSchema accepts one date alone", () => {
    expect(bingoUpdateSchema.safeParse({ endDate: range.end }).success).toBe(
      true
    );
  });
});

describe("rsnClaimReassignSchema (PATCH /admin/rsn-claims/:rsnNormalized)", () => {
  test("accepts a userId", () => {
    const result = rsnClaimReassignSchema.safeParse({
      userId: "11111111-1111-1111-1111-111111111111",
    });
    expect(result.success).toBe(true);
  });

  test("rejects a missing userId", () => {
    const result = rsnClaimReassignSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  test("rejects an empty-string userId", () => {
    const result = rsnClaimReassignSchema.safeParse({ userId: "" });
    expect(result.success).toBe(false);
  });
});

// -------------------------------------------------------
// validateBody middleware
// -------------------------------------------------------

describe("validateBody middleware", () => {
  function mockRes() {
    const state: { statusCode?: number; body?: unknown } = {};
    const res = {
      status(code: number) {
        state.statusCode = code;
        return res;
      },
      json(body: unknown) {
        state.body = body;
        return res;
      },
    } as unknown as Response;
    return { res, state };
  }

  test("calls next() and replaces req.body with parsed data on success", () => {
    const middleware = validateBody(playerRegistrationSchema);
    const req = { body: { rsn: "Zezima" } } as unknown as Request;
    const { res } = mockRes();
    let nextCalled = false;
    const next = (() => {
      nextCalled = true;
    }) as NextFunction;

    middleware(req, res, next);

    expect(nextCalled).toBe(true);
    expect(req.body).toEqual({ rsn: "Zezima" });
  });

  test("responds 400 with the first issue message and does not call next() on failure", () => {
    const middleware = validateBody(playerRegistrationSchema);
    const req = { body: { rsn: "" } } as unknown as Request;
    const { res, state } = mockRes();
    let nextCalled = false;
    const next = (() => {
      nextCalled = true;
    }) as NextFunction;

    middleware(req, res, next);

    expect(nextCalled).toBe(false);
    expect(state.statusCode).toBe(400);
    expect(state.body).toEqual({ success: false, error: "RSN is required" });
  });
});

describe("a new bingo cannot start in the past", () => {
  const hour = 60 * 60 * 1000;
  const at = (offset: number) => new Date(Date.now() + offset).toISOString();
  const clone = {
    sourceBingoId: "11111111-1111-1111-1111-111111111111",
    name: "Round 2",
  };

  test("bingoCloneSchema rejects a start an hour ago", () => {
    const result = bingoCloneSchema.safeParse({
      ...clone,
      startDate: at(-hour),
      endDate: at(hour),
    });
    expect(result.error?.issues[0]?.message).toBe(
      "startDate is in the past. Check the date and time."
    );
  });

  test("bingoDetailsSchema rejects a start an hour ago", () => {
    const result = bingoDetailsSchema.safeParse({
      name: "Round 2",
      start: at(-hour),
      end: at(hour),
    });
    expect(result.error?.issues[0]?.message).toBe(
      "start is in the past. Check the date and time."
    );
  });

  test("both accept a start an hour from now", () => {
    const [start, end] = [at(hour), at(2 * hour)];
    expect(
      bingoCloneSchema.safeParse({ ...clone, startDate: start, endDate: end })
        .success
    ).toBe(true);
    expect(
      bingoDetailsSchema.safeParse({ name: "Round 2", start, end }).success
    ).toBe(true);
  });

  test("bingoUpdateSchema still accepts it, so a running bingo can be edited", () => {
    expect(
      bingoUpdateSchema.safeParse({ startDate: at(-hour), endDate: at(hour) })
        .success
    ).toBe(true);
  });
});
