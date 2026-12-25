import { test } from "bun:test";
import { runIsolatedUnitTests } from "./runIsolatedUnitTests.js";

test("starting scores run in isolation from other mocks", () => {
  runIsolatedUnitTests(new URL("./startBaselines.fixture.ts", import.meta.url));
}, 30_000);
