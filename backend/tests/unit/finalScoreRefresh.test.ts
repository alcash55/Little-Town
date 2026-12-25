import { test } from "bun:test";
import { runIsolatedUnitTests } from "./runIsolatedUnitTests.js";

test("the last score refresh runs in isolation from other mocks", () => {
  runIsolatedUnitTests(new URL("./finalScoreRefresh.fixture.ts", import.meta.url));
}, 30_000);
