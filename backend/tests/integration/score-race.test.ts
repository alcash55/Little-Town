import { test } from "bun:test";

import { runIsolatedUnitTests } from "../unit/runIsolatedUnitTests.js";
import { getLocalStackConfig, hasPreexistingActiveBingo } from "./helpers.js";

const stack = await getLocalStackConfig();
// The fixture needs the one active slot.
const canRun = stack.reachable && !(await hasPreexistingActiveBingo());

test.skipIf(!canRun)(
  "team moves and score refreshes at the same moment neither double nor lose points",
  () => {
    runIsolatedUnitTests(new URL("./score-race.fixture.ts", import.meta.url));
  },
  30_000
);
