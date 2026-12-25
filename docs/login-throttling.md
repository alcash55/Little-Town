# Login throttling

## Policy

Login allows 10 attempts per IP and 10 attempts per existing account in a
15-minute window. Both successful and failed attempts consume the account
budget before password verification. Success does not reset it. The next
attempt after expiry starts a fresh window. Rejected attempts do not extend
the window. This bounds distributed guessing while allowing ordinary retries.
An attacker can temporarily deny login to a known account; recovery remains
available under its separate limits.

Login trims surrounding username whitespace and keeps the existing exact,
case-sensitive lookup. It does not lowercase usernames, because existing
accounts can differ by case. The resolved user UUID is the account key, so
all identifiers accepted for that account share its budget. Other callers of
the shared account lookup keep exact username matching. Login accepts a
nonempty username of at most 100 characters and a nonempty string password.

Postgres atomically increments a capped counter per existing user. There is
at most one row per user, removed on account deletion. Unknown accounts and
malformed identifiers never create rows. Unknown users, wrong passwords,
and exhausted account budgets return the same `401` body with
`success: false` and `error: "Invalid credentials"`, without an auth cookie
or an account-specific retry header. The existing IP limiter still returns
429. This preserves the generic response contract; it does not promise
constant-time account lookup or password verification.

`LOGIN_RATE_LIMIT_MAX_OVERRIDE` applies to both budgets outside production,
with the existing maximum of 300. Non-positive or non-integer values use the
default. Production always uses 10. Database limit or account lookup failure
denies login with a fixed 503 response and a
bounded diagnostic. No username, password, cookie, raw database error, or
request URL is logged by the login path. Unknown users also check limiter
storage, so its failure returns the same 503 response for every identifier.

## Rollout

Apply `backend/supabase/migrations/20261024000100_login_account_limits.sql`
before deploying the backend. Verify service-role access to the table and
RPC, and denied access for `anon` and `authenticated`. Existing backends
ignore this additive schema. During a rolling deployment, older backends
still enforce only the IP budget, so complete the backend rollout before
claiming distributed account protection. The IP limiter remains per process.

Do not run a blind production `db push`; local and remote migration versions
need reconciliation. No production change is part of this implementation.
If the migration is missing or inaccessible, login fails closed with 503.
Rollback the backend first and retain the additive schema for a later retry.
Recovery, sessions, and passwords do not change.

After rollout, verify an approved test account shares its budget across
backend instances and can log in again after 15 minutes. Do not use a real
member's account to exhaust the budget. Production acceptance and migration
remain operator work.

## Local acceptance

Run on 2026-12-24 (UTC) against the local Supabase stack
(`supabase_db_little_town_backend`, 127.0.0.1 only), with the migration
applied. No hosted project, credential, or live API was involved.

What ran: two separate backend processes on ports 8091 and 8092, serving the
real per-IP limiter, auth router, and error handler
(`backend/tests/integration/fixtures/loginServerWorker.ts`). `NODE_ENV` was
`development`, with no `LOGIN_RATE_LIMIT_MAX_OVERRIDE`, so the limit was the
production value of 10. Each attempt used a different client IP, so the
per-process IP limiter never decided an outcome. One disposable account got
10 wrong-password attempts, alternating between the two processes.

Results:

- The next correct-password login was refused with the generic `401` on both
  processes. A second disposable account logged in with `200` on both.
- Restarting both processes did not reset the budget. Correct credentials
  were still refused, and the database counter and window start were
  unchanged.
- The window opened at 23:45:37 UTC. No row was edited. The first login after
  it, 15 minutes 3 seconds in, returned `200` on one process, and `200` on
  the other 0.2 seconds later. The counter restarted at 1 in a new window.
- Both disposable accounts were deleted. The cascade left no counter rows.

`loginAccountLimitProcesses.test.ts` keeps the cross-process half as a
regression test, without the 15-minute wait. With the budget moved into
process memory it fails, while the in-process tests in
`loginAccountLimit.test.ts` still pass.

Still needs production: the same check against the deployed Render instances
with an approved disposable account, since local runs share one host and one
clock with the database. The local run also did not time a refusal right up to
the 15-minute mark. That edge is covered only by the backdated-window test.
