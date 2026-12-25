import { test } from "bun:test";
import { runIsolatedUnitTests } from "./runIsolatedUnitTests.js";

test("an account cannot be both one player's main and another's side account", () => {
  runIsolatedUnitTests(
    new URL("./accountLinkConflict.fixture.ts", import.meta.url)
  );
}, 30_000);
