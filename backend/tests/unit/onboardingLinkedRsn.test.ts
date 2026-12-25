import { test } from "bun:test";
import { runIsolatedUnitTests } from "./runIsolatedUnitTests.js";

test("the onboarding route reports the caller's linked RSN", () => {
  runIsolatedUnitTests(
    new URL("./onboardingLinkedRsn.fixture.ts", import.meta.url)
  );
}, 30_000);
