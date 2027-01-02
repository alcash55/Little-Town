/**
 * Child-process login server for loginAccountLimit.test.ts's cross-process
 * proof.
 *
 * Mounts the same per-IP limiter, auth router, and error handler that
 * index.ts mounts for POST /api/auth/login, and nothing else. index.ts is
 * not started because its boot path runs crons that call live hiscores APIs.
 * Run as its own OS process so the account budget can only be shared through
 * the database, never through module state in the test runner.
 *
 * Prints one JSON line with the listening port, then serves until killed.
 * PORT picks a fixed port for manual runs; unset means an ephemeral one.
 */
import express from "express";
import { errorHandler } from "../../../src/middleware/errorHandler.js";
import { loginLimiter } from "../../../src/middleware/loginLimiter.js";
import authRoutes from "../../../src/routes/auth.js";

const app = express();
app.set("trust proxy", 1);
app.use(express.json());
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth", authRoutes);
app.use(errorHandler);

const server = app.listen(Number(process.env.PORT ?? 0), "127.0.0.1", () => {
  const address = server.address();
  if (address === null || typeof address === "string")
    throw new Error("Login worker has no TCP address");
  console.log(JSON.stringify({ port: address.port }));
});
