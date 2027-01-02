# Little Town Backend

A Bun.js/Express backend API for the Little Town application with JWT authentication, role-based access control, OSRS hiscore integration, and a [Supabase/Postgres database](https://supabase.com/dashboard/org/epmondjdvtqxugkfrhgc).

## Features

- JWT-based authentication with role-based access control (`user`, `moderator`, `admin`)
- Security middleware: Helmet, CORS, rate limiting
- OSRS hiscore data fetching and processing via the official OSRS API
- RuneScape Wiki scraping for skills and activities lists (Puppeteer)
- Bingo game management through protected admin routes
- Supabase/Postgres database for both local development and hosted deployment
- Google Cloud Functions compatible entry point
- TypeScript with strict type checking

## Prerequisites

- Node.js 22+ (required by cookie 2)
- Bun.js
- Docker Desktop for local database development, set up once as described in
  [Docker Desktop and WSL](#docker-desktop-and-wsl)

## Quick Start (WSL)

```bash
cd /Little-Town/backend
bun install
```

`bun run dev` is the default and creates `.env` for you from `.env.example` the first
time it runs (see [Environment layout](#environment-layout) below) — no manual copy
needed.

First-time setup — starts Supabase, resets the DB, applies migrations, builds, and runs the API:

```bash
bun run dev:reset
```

After the first setup, use:

```bash
bun run dev
```

The API will be available at `http://localhost:8081`.

## Environment layout

**TEAM-BRIEF.md Sprint 16, Track A.** Three incidents (Sprint 14 real Discord ingestion
from a local backend, Sprint 15 a local `bun run dev` writing to prod, a 2026-07-28
debugging session reading live prod data locally) traced back to the same cause:
`backend/.env` used to point at the hosted **production** Supabase project by default, so
any casually started local backend talked to prod. That's fixed:

| File                      | Purpose                                                                                                                                          | Committed?      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| `.env`                    | Local dev config — local Supabase URL, no real Discord token. Loaded by default.                                                                 | No (gitignored) |
| `.env.example`            | Template for `.env`, safe placeholders.                                                                                                          | Yes             |
| `.env.production`         | **Real** production credentials (hosted Supabase service-role key, real Discord bot token, JWT secret). Loaded **only** by `bun run dev:remote`. | No (gitignored) |
| `.env.production.example` | Template for `.env.production`, placeholders only.                                                                                               | Yes             |

### Scripts

| Script               | What it does                                                                                                                                                                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run dev`        | **Default.** Runs `dev-local.sh`: starts local Supabase, exports its URL/key into the process env (dotenv doesn't override already-set vars), builds, and runs the API against the **local** stack.                                                      |
| `bun run dev:reset`  | Same as `dev`, but also wipes and re-applies local DB migrations first (`dev-local.sh --reset`).                                                                                                                                                         |
| `bun run dev:remote` | **Deliberate escape hatch.** Runs `dev-remote.sh`: requires typing `yes-hit-prod` to confirm, loads `.env.production`, sets `ALLOW_REMOTE_DB=true`, then runs the API against the **real hosted production** Supabase project. Only use this on purpose. |
| `bun run dev:raw`    | Bare `nodemon` — reads `.env` directly with no local-stack export step. Used internally by `dev-local.sh`/`dev-remote.sh`; only run it yourself if you know your process env is already correct.                                                         |

### The startup guard

`src/config/envGuard.ts` (`assertEnvironmentSafety()`, called first thing in
`src/index.ts`) is the backstop: it throws with an actionable message if `NODE_ENV !==
"production"` **and** `SUPABASE_URL` isn't a local address, unless `ALLOW_REMOTE_DB=true`
is explicitly set (in which case it logs a loud warning banner instead and continues).
It never throws when `NODE_ENV === "production"` (Render must boot normally).
`dev-remote.sh` sets `ALLOW_REMOTE_DB=true` for you; nothing else should.

## Local Supabase

| URL                 | Default                                                   |
| ------------------- | --------------------------------------------------------- |
| API                 | `http://127.0.0.1:54321`                                  |
| Studio (DB browser) | `http://127.0.0.1:54323`                                  |
| Database            | `postgresql://postgres:postgres@127.0.0.1:54322/postgres` |

Open Studio in your **Windows browser** (not inside WSL). If Chrome shows an error page, open a new tab and paste the URL manually.

```bash
bun run db:start      # Start local Supabase containers
bun run db:stop       # Stop local Supabase containers
bun run db:status     # Show local URLs and API keys
bun run db:reset      # Wipe DB and re-apply all migrations (re-seeds test users)
bun run db:push       # Push migrations to linked hosted Supabase project
```

`db:stop` keeps the database volume, so the next `db:start` comes back with the
same data. Only `db:reset` wipes it.

## Docker Desktop and WSL

The local Supabase stack is a set of Docker containers. On this project's
Windows + WSL2 setup, Docker runs inside Docker Desktop on Windows, and WSL
borrows it. `bun run dev` handles the common failures below on its own. This
section is for running and testing the stack by hand, and for when the script
gives up.

### One-time setup

Do all three. The first two are what keep this from breaking again after a
reboot ([#87](https://github.com/alcash55/Little-Town/issues/87)).

1. Docker Desktop → **Settings → General** → turn on "Start Docker Desktop when
   you sign in to your computer". Apply.
2. Windows **Settings → Apps → Startup** → make sure **Docker Desktop** is on.
   Task Manager's Startup tab can disable it separately from step 1, and either
   one being off stops it launching.
3. Docker Desktop → **Settings → Resources → WSL integration** → turn on your
   distro (e.g. `Ubuntu`). Apply, then run `wsl --shutdown` in PowerShell and
   reopen the WSL terminal.

### Start everything by hand

Run these from a WSL terminal in `backend/`, in order. Each step has a check,
so you know which layer failed.

```bash
# 1. Docker Desktop is running on Windows
tasklist.exe | grep -i "Docker Desktop.exe"
# Nothing printed? Start it, then wait 60 to 90 seconds:
cmd.exe /c start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"

# 2. WSL can reach the Docker engine
docker info --format '{{.ServerVersion}} {{.OperatingSystem}}'
# Expect a version followed by "Docker Desktop"

# 3. The Supabase containers are up
bun run db:start
docker ps --format '{{.Names}}\t{{.Status}}' | grep little_town

# 4. The API port actually answers (this is the step people skip)
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:54321/rest/v1/
# Expect 200. Anything else, see "Supabase looks up but nothing connects" below.

# 5. Run the tests and read the skip count
bun test
# Expect close to 0 skip. Hundreds of skips means the integration suite didn't
# run. See "Hundreds of integration tests skip" below.
```

To run the API by hand once the stack is up, use `bun run dev`. It reuses the
running containers rather than starting new ones.

### Poking at the database

`psql` is not installed in WSL, so run it inside the database container:

```bash
docker exec -it supabase_db_little_town_backend psql -U postgres
docker exec supabase_db_little_town_backend psql -U postgres -c 'select count(*) from bingo_players'
```

Studio at `http://127.0.0.1:54323` does the same thing in a browser.

For container logs, `docker logs --tail 50 supabase_<service>_little_town_backend`,
where `<service>` is `db`, `rest`, `kong`, `auth`, and so on. Kong is the
gateway on port 54321, so its log shows every API request that got through.

### Troubleshooting

**"The command 'docker' could not be found in this WSL 2 distro."**
Docker Desktop is not running. Do step 1 above. The message suggests turning
on WSL integration, but it prints that no matter what the cause is. Inside WSL,
`/usr/bin/docker` links into `/mnt/wsl/docker-desktop/cli-tools/`, which only
exists while the app runs. When the link is dangling, `docker` falls through to
a Windows-side script at
`/mnt/c/Program Files/Docker/Docker/resources/bin/docker` that always prints
this text. Only suspect the integration toggle if `tasklist.exe` shows Docker
Desktop running and `ls /mnt/wsl/docker-desktop/cli-tools/usr/bin/docker` finds
nothing.

**Supabase looks up but nothing connects.**
`docker ps` shows every container healthy and `db:status` prints URLs, but
`curl` against port 54321 fails with exit code 56 (connection reset) or 7.
This happens after Docker Desktop cold-starts and restarts the containers on
its own, leaving the port mapping stale. Integration tests don't fail in this
state. They skip, so `bun test` still exits 0. Restart the stack, which keeps
your data:

```bash
bun run db:stop && bun run db:start
```

`bun run dev` does this check and restart for you.

**Hundreds of integration tests skip.**
`bun test` exits 0, but the summary shows hundreds of skips. The integration
suite checks once per run whether Supabase is reachable, and skips everything
if that check fails. Two known causes make it fail, and they need different
fixes, so check which one you have before acting:

1. The stack really is unreachable. Run step 4 above. If `curl` doesn't print
   `200`, fix that first, using the entry above.
2. The stack is fine, but a unit test's mocked `fetch` leaked into the
   reachability check. It depends on the order bun runs test files in, so it
   comes and goes between identical runs. Tracked in
   [#101](https://github.com/alcash55/Little-Town/issues/101). To confirm, run
   the suites separately and compare:

   ```bash
   bun test tests/integration   # skips gone here means cause 2
   ```

Don't assume cause 1 because Docker was down recently. That guess has been
wrong before.

**`db:start` says a port is already allocated.**
Another Supabase project or an old container holds 54321 to 54324. Find it with
`docker ps --format '{{.Names}}\t{{.Ports}}' | grep 5432`, and stop that
project with `bun x supabase stop --project-id <id>`.

**Docker Desktop takes focus when it starts.**
Its window opens on launch, including when `bun run dev` starts it for you.
Turning on "Start Docker Desktop when you sign in" gets that out of the way at
login.

## Hosted Supabase

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
bun run db:push
```

Set these in your hosted environment:
SUPABASE_URL=<hosted project URL>
SUPABASE_SERVICE_ROLE_KEY=<hosted service role key>

## API Endpoints

### Authentication

Login allows 10 attempts per IP and per account per 15 minutes. Account
budgets are shared across backend instances and keep the generic invalid
credentials response. Apply the login-limit migration before backend rollout.
See [login throttling](../docs/login-throttling.md) for policy and acceptance.

| Method | Path               | Auth     | Description                                          |
| ------ | ------------------ | -------- | ---------------------------------------------------- |
| POST   | `/api/auth/login`  | None     | Login with username + password, sets httpOnly cookie |
| GET    | `/api/auth/me`     | Required | Returns the current authenticated user               |
| POST   | `/api/auth/logout` | Required | Clears the host-only httpOnly session cookie         |

### Hiscores

| Method | Path                            | Auth     | Description                                     |
| ------ | ------------------------------- | -------- | ----------------------------------------------- |
| GET    | `/api/hiscores/:player`         | None     | Fetch live OSRS hiscores for a player           |
| PUT    | `/api/hiscores/:player`         | Required | Refresh hiscore data for a player               |
| GET    | `/api/hiscores/skills/list`     | None     | List of all OSRS skills (scraped from wiki)     |
| GET    | `/api/hiscores/activities/list` | None     | List of all OSRS activities (scraped from wiki) |

### Bingo

| Method | Path                            | Auth             | Description                                                                  |
| ------ | ------------------------------- | ---------------- | ---------------------------------------------------------------------------- |
| GET    | `/api/bingo/board`              | Optional         | Active bingo board and tiles. See below.                                     |
| GET    | `/api/bingo/my-team-data`       | Required         | Progress for the caller's own team: players, tiles, and per-tile completion. |
| GET    | `/api/bingo/team-xp-history`    | Required         | Bucketed team XP history for the `BingoScores` chart.                        |
| GET    | `/api/bingo/:bingoId/conflicts` | admin, moderator | Main/side accounts of the same player gaining XP in overlapping windows.     |

`GET /board` is the one bingo read route that does not require login, via
`optionalAuth` rather than the router-level `protect` every other route
below it uses. A request with no token, an invalid token, or an expired
token is always treated as anonymous, never a 401. Anonymous callers get
the same board layout, tasks, and points as any authenticated non-member;
what differs is `myTeam`, which is `null` for them and every tile's
`completedByMyTeam`/`pendingByMyTeam`, which are `false`. The per-team
lookup query never runs for an anonymous caller, so there is no path where
an anonymous request resolves to someone else's team. Response shape:

```
{ active: false }
{ active: false, ended: { name, endDate } }   // most recent bingo has ended
{ active: true,
  bingo: { id, name, boardSize },
  myTeam: { id, name } | null,
  tiles: [{ id, task, type, points, targetValue, completedByMyTeam, pendingByMyTeam }] }
```

`active` means `bingo.status === 'active'` specifically, not `draft`. See
`src/routes/bingo.ts` for the full contract history; it is a frozen public
response shape and additive-only.

### Admin

All admin routes require a valid JWT with role `admin` or `moderator`.

| Method | Path                                       | Role             | Description                                                                                   |
| ------ | ------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------- |
| POST   | `/api/admin/bingo`                         | admin, moderator | Create a new bingo                                                                            |
| GET    | `/api/admin/bingo`                         | admin            | List all bingos                                                                               |
| PUT    | `/api/admin/bingo/:id`                     | admin, moderator | Update a bingo by ID                                                                          |
| POST   | `/api/admin/bingo/details`                 | admin            | Save bingo details from the setup form                                                        |
| GET    | `/api/admin/bingo/details`                 | admin            | Get the current active or draft bingo                                                         |
| POST   | `/api/admin/bingo/board`                   | admin            | Save the tile board for the active bingo                                                      |
| PUT    | `/api/admin/bingo/board`                   | admin            | Replace the tile board for the active bingo                                                   |
| GET    | `/api/admin/bingo/board`                   | admin            | Get the current tile board                                                                    |
| GET    | `/api/admin/bingo/screenshots/pending`     | admin, moderator | Pending Discord screenshot submissions, each with a short-lived signed image URL              |
| POST   | `/api/admin/bingo/screenshots/:id/approve` | admin, moderator | Approve a submission; body `{ tileId, teamId }` (admin assigns which tile/team it counts for) |
| POST   | `/api/admin/bingo/screenshots/:id/deny`    | admin, moderator | Deny a submission                                                                             |

### Starting scores

A bingo starts only when every main and side account has a starting score that
was fetched during that attempt. Otherwise it stays a draft, and
`bingos.start_waiting_for` lists the accounts that did not load.

- The cron tries a due bingo again every 5 minutes, and never forces a start.
- `POST /api/admin/bingo/activate` answers 422 with the account names. An API
  caller can still pass `{ "force": true }`. The app never does.
- A bingo whose end date has also passed is not started. It needs new dates.
- Once a bingo runs, every cron tick takes a starting score for accounts without
  one, such as someone who joined while the hiscores were down. Only play after
  that score counts.

Admins see the reason as `bingo.startWait` and `bingo.missingBaselines` on
`GET /api/admin/bingo/details` and `/bingo/latest`. Apply migration
`20261225000100_bingo_start_wait.sql` before the backend rollout.

### Side account links

An account belongs to at most one player in a bingo, as a main or as a side
account, because its gains would count for both. Capitalization, spaces,
underscores and hyphens do not make a different name. Database triggers refuse
the second link, registration or rename, and refuse a second user claiming
another spelling of a claimed name. The API answers 409, names the player who
holds the account and says an admin has to remove it. The rule is per bingo,
because every bingo registers its players again.

Apply migrations `20261225000200_account_link_conflict.sql` and
`20261225000400_one_player_per_account.sql`, in that order, before the backend
rollout.

Links made before the migrations stay as they are. List every account that more
than one player holds, with the players who hold it:

```sql
WITH held AS (
  SELECT bingo_id, id AS player_id, rsn::text AS player, rsn::text AS account, 'main' AS kind
  FROM bingo_players
  UNION ALL
  SELECT p.bingo_id, p.id, p.rsn::text, s.rsn, 'side account'
  FROM bingo_player_side_accounts s
  JOIN bingo_players p ON p.id = s.player_id
)
SELECT b.name AS bingo,
       lower(btrim(regexp_replace(h.account, '[-_\s\u00A0]+', ' ', 'g'))) AS account,
       count(DISTINCT h.player_id)::int AS players,
       string_agg(h.player || ' (' || h.kind || ')', ', ' ORDER BY h.player) AS held_by
FROM held h
JOIN bingos b ON b.id = h.bingo_id
GROUP BY b.id, b.name, 2
HAVING count(DISTINCT h.player_id) > 1
ORDER BY 1, 2;
```

List names that more than one user claimed:

```sql
SELECT lower(btrim(regexp_replace(c.rsn_normalized, '[-_\s\u00A0]+', ' ', 'g'))) AS account,
       count(*)::int AS users,
       string_agg(u.username, ', ' ORDER BY c.claimed_at) AS claimed_by
FROM rsn_claims c
JOIN users u ON u.id = c.user_id
GROUP BY 1
HAVING count(*) > 1
ORDER BY 1;
```

An admin resolves one in the Team Drafter, once the players agree who owns the
account:

- Held as a side account: open the side accounts of the wrong player and remove
  it there.
- Two players with spellings of one main: remove the wrong player from the
  bingo. This deletes that player's scores, so export or note them first.
- Claimed by two users: release the wrong claim on the RSN claims tab.

Team Drafter only edits the current bingo. Duplicates in finished bingos change
no future score and can stay.

### Team changes during a bingo

When a player leaves a team after the start, a database trigger saves the scores
of their main and side accounts in `bingo_player_team_changes`. Gains up to that
point stay with the old team, and later gains go to the new one. This covers one
assignment, a whole draft, "Reset Teams", a new captain, and a deleted team.

- Tiles, team points, the XP chart, and Team Data all use the same split.
- An approved drop keeps the team it was approved for. Reviewers can still pick a
  player who left, for a drop from before the move.
- XP and kills gained without a team count for the next team the player joins.
- The API loads fresh hiscores right before a move, for at most 20 seconds. An
  account that does not load is split at its last saved score.
- Points earned for a team that is deleted belong to nobody.
- Moves made before the migration were not recorded, so they cannot be split.

Apply migration `20261225000300_team_change_scores.sql` before the backend
rollout.

### Last score refresh

When a bingo ends, by its end date, "End early", or a status edit, a database
trigger records a refresh request on the bingo row in the same write.
`src/services/finalScoreRefresh.ts` then loads every main and side account once
more, using only hiscores fetched after the end.

- Accounts that fail are tried again on the next ticks, three attempts in total.
- After one hour, or the third attempt, the scores are final. Accounts that never
  loaded keep their last saved score and are listed in `final_refresh_missing`.
- A server that was asleep for more than an hour past the end skips the refresh,
  because hiscores would then include play from after the event.
- The attempt count is on the bingo row, so a restart continues where it stopped.

`GET /api/admin/bingo/latest` returns this as `bingo.finalRefresh`. Apply migration
`20261225000000_final_score_refresh.sql` before running the updated backend.

### Hiscore history retention

The existing 20-minute stats cron and server boot lifecycle check delete
`bingo_player_hiscore_history` for completed bingos more than five days after
`end_date`. Main and side account history share this policy. Current/start
snapshots, scores, players, and submissions remain unchanged.

The cutoff uses the current `end_date` on every run, so an extension delays
cleanup. A completed bingo without `end_date` uses `updated_at` from its
completion transition. Later edits also move that fallback timestamp.

`GET /api/admin/bingo/latest` includes `historyDeletionAt`, an ISO timestamp
while the latest bingo is complete and inside its retention window, otherwise
`null`. Bingo Overview polls it and warns admins of the exact UTC deletion
date. Apply migration `20261019000000_hiscore_history_retention.sql` before
running the updated backend.

### Discord screenshot ingest

When `DISCORD_BOT_TOKEN` and `DISCORD_SCREENSHOT_CHANNEL_ID` are both set, a discord.js gateway
client (`src/services/discordScreenshots.ts`) watches the configured channel for image
attachments. On startup it backfills the channel's last 100 messages; after that it listens live.
Each image attachment is downloaded, uploaded to the private `screenshots` Supabase storage
bucket, and inserted as a `pending` row in `bingo_submissions` (deduped on `discord_message_id`,
so re-scans are safe). Approving/denying a submission via the admin API reacts 👍/👎 on the
original Discord message, best-effort (never blocks the review).

#### Setting up the bot for a bingo

Do this before each bingo that takes screenshot submissions. It is not needed between bingos.

1. **Create or reuse the bot.** In the [Discord Developer Portal](https://discord.com/developers/applications), open the application, go to **Bot**, and copy the token. Under **Privileged Gateway Intents**, turn on **Message Content Intent**. Without it the bot sees messages but not their attachments, so nothing is ingested.
2. **Invite it to the server.** Open this URL with the application's ID in place of `APP_ID`, pick the server, and authorize:

   ```
   https://discord.com/oauth2/authorize?client_id=APP_ID&scope=bot&permissions=68672
   ```

   `68672` grants exactly what the code uses: View Channel, Send Messages (the bingo-ended notice), Add Reactions (the approve and deny reactions), and Read Message History (the 100-message backfill on startup).

3. **Pick the channel and set its permissions.** The bot has no role check. It ingests every image posted in the channel by anyone who isn't a bot. The channel's permissions are the only control over who can submit. Give Send Messages and Attach Files to the bingo participants' role only. If the channel is private, add the bot, or the role Discord created for it, to the channel with the four permissions above.
4. **Copy the channel ID.** In Discord, turn on **Settings > Advanced > Developer Mode**, then right-click the channel and choose **Copy Channel ID**.
5. **Set the production env vars on Render** and redeploy: `DISCORD_BOT_TOKEN` and `DISCORD_SCREENSHOT_CHANNEL_ID`. On startup the Render log should show `[discordScreenshots] Logged in as <bot name>` and then `Backfill complete (N messages scanned)`. If it says ingest is disabled, one of the two variables is missing.
6. **Test it.** Post one image in the channel. It should appear as a pending submission under the admin screenshot review. Approving it adds a 👍 reaction to the Discord message.

Between bingos, unset `DISCORD_SCREENSHOT_CHANNEL_ID` or leave the channel read-only, so stray images don't pile up as pending submissions.

## Authentication

Include the JWT in all protected requests:

Local dev seed users (created by `db:reset`):

| Username | Password   | Role  |
| -------- | ---------- | ----- |
| `admin`  | `password` | admin |
| `user`   | `password` | user  |

## Environment Variables

| Variable                        | Description                                                                                                                                                                                                                                                                               | Required in Production |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `NODE_ENV`                      | Environment mode (`development` / `production`)                                                                                                                                                                                                                                           | Yes                    |
| `PORT`                          | Server port (default: `8081`)                                                                                                                                                                                                                                                             | No                     |
| `FRONTEND_URL`                  | Frontend origin for CORS (default: `http://localhost:3000`)                                                                                                                                                                                                                               | Yes                    |
| `JWT_SECRET`                    | JWT signing secret — server refuses to start without this in production                                                                                                                                                                                                                   | Yes                    |
| `ALLOW_DEV_AUTH`                | Set to `true` to enable local-dev auth bypasses (no-token admin, `dev:` passwords, fallback JWT secret). Ignored in production — never set it there.                                                                                                                                      | No                     |
| `JWT_EXPIRES_IN`                | JWT expiration duration (default: `24h`)                                                                                                                                                                                                                                                  | No                     |
| `SUPABASE_URL`                  | Supabase project API URL                                                                                                                                                                                                                                                                  | Yes                    |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server-only Supabase service role key — never expose to the frontend                                                                                                                                                                                                                      | Yes                    |
| `ALLOW_REMOTE_DB`               | Set to `true` to opt into a remote (non-`production`) `SUPABASE_URL` outside production — set for you by `bun run dev:remote`. See [the startup guard](#the-startup-guard). Never set this by hand for routine local dev.                                                                 | No                     |
| `DISCORD_ENABLED`               | Set to `true` (or run with `NODE_ENV=production`) to allow the Discord screenshot bot to log in at all. Positive opt-in, checked before token/channel presence — required since Sprint 9 caused duplicate real-bot logins on every local start otherwise.                                 | No                     |
| `DISCORD_BOT_TOKEN`             | Discord bot token for the screenshot ingest service. Optional — if unset (along with `DISCORD_SCREENSHOT_CHANNEL_ID`), or if `DISCORD_ENABLED` isn't `true`, the service logs one warning on startup and does not run; the admin screenshot review API still works. Never log this value. | No                     |
| `DISCORD_SCREENSHOT_CHANNEL_ID` | Discord channel ID the bot watches for screenshot attachments                                                                                                                                                                                                                             | No                     |
| `LOGIN_RATE_LIMIT_MAX_OVERRIDE` | Raises the login attempt ceiling (default 10 per 15 min per IP and account) for a scripted end-to-end suite. Positive whole numbers only. Ignored in production; clamped at 300 outside it. See `middleware/loginLimiter.ts`.                                                                                                      | No                     |
| `PROXY_SHARED_SECRET`           | Optional, 32+ characters. A trusted edge proxy sends it as `X-Proxy-Secret` with the visitor address in `X-Proxy-Client-IP`; on a match that address becomes `req.ip` for rate limiting. Unset means both headers are ignored.                                                                                                     | No                     |

## Optional single-origin clan instances

Set `FRONTEND_DIST_DIR` to a built frontend directory to serve the SPA from
this API process. Leave it unset for the existing API-only deployment.
`FRONTEND_URL` must then be one HTTPS origin. That exact Host receives a
host-only `SameSite=Lax; Secure; HttpOnly` session cookie. API misses remain
JSON 404s; client routes serve the frontend, and missing assets stay 404s.

The separate Diamond Dogs deployment is defined in
[`deploy/diamond-dogs`](../deploy/diamond-dogs/README.md). Each deployment
requires a different Supabase project and JWT secret. This is instance-level
isolation, not tenant support inside a shared database.

## Scripts

| Script               | Description                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------- |
| `bun run dev`        | **Default.** Local-safe: starts Supabase, exports local env, builds, and runs the API (`dev-local.sh`).   |
| `bun run dev:reset`  | Same as `dev`, but also resets the local DB and re-applies migrations first.                              |
| `bun run dev:remote` | Deliberate opt-in to run against **real production** data (`dev-remote.sh`). Requires typed confirmation. |
| `bun run dev:raw`    | Bare `nodemon` — no local-stack export step. Used internally by the two scripts above.                    |
| `bun run build`      | Compile TypeScript to `dist/`                                                                             |
| `bun run start`      | Run the compiled server                                                                                   |
| `bun run db:start`   | Start local Supabase Docker containers                                                                    |
| `bun run db:stop`    | Stop local Supabase Docker containers                                                                     |
| `bun run db:status`  | Show local Supabase URLs and API keys                                                                     |
| `bun run db:reset`   | Wipe local DB and re-apply all migrations                                                                 |
| `bun run db:push`    | Push migrations to linked hosted Supabase project                                                         |
| `bun run test`       | Run Node.js built-in test runner                                                                          |

## Running tests

`bun test` runs both `tests/unit/**` (no DB required) and `tests/integration/**`
(needs a reachable Supabase target). Integration suites never read plain
`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` — those are the hosted prod
project's credentials once bun auto-loads `backend/.env`, and integration
tests must never be able to silently hit production. Instead
`tests/integration/helpers.ts` resolves a target in this order:

1. `TEST_SUPABASE_URL` + `TEST_SUPABASE_SERVICE_ROLE_KEY`, if **both** are
   set — an explicit override (e.g. CI without the Supabase CLI, or a
   disposable test project).
2. Otherwise, the local stack via `bun x supabase status` (the default —
   just run `bun run db:start` first, no env vars needed).
3. If neither resolves (or the resolved URL doesn't respond), every
   integration suite skips cleanly — `bun test` still exits 0.

A guardrail throws (fails the run, does not skip) if the resolved URL is a
`*.supabase.co` host without `TEST_SUPABASE_URL` explicitly set, as a
backstop in case the plain-env fallthrough is ever reintroduced.

```bash
bun run db:start   # start the local stack (once); then:
bun test            # unit + integration against the local stack

bun run db:stop     # integration suites skip cleanly, unit tests still run

TEST_SUPABASE_URL=http://127.0.0.1:54321 \
TEST_SUPABASE_SERVICE_ROLE_KEY=<local service_role key from db:status> \
bun test             # explicit override, e.g. in CI
```

### Unit module mocks

Bun's `mock.module` registrations affect the entire test process, and
`mock.restore()` does not restore replaced modules. Suites that use module
mocks run as child Bun processes through `tests/unit/runIsolatedUnitTests.ts`.
The `.test.ts` entry points remain part of plain `bun test`; their
`.fixture.ts` files execute only when explicitly passed to the child runner.
Child failures, timeouts, and skipped tests fail the parent test. Child test
output is printed so individual cases and counts remain visible.

Audit for #108:

| Isolated suite       | Replaced modules                                  |
| -------------------- | ------------------------------------------------- |
| `dependencyHealth`   | `db/client`, `db/staticData`, `services/hiscores` |
| `getLatestBingo`     | `db/client`                                       |
| `discordScreenshots` | `db/client`, `db/bingoSubmissions`, `db/bingos`   |
| `hiscoresRateLimit`  | `services/hiscores`                               |
| `hiscoreVocab`       | `services/hiscores`                               |
| `staticDataCron`     | `services/hiscores`, `db/staticData`              |

`tests/integration/dbClientLeak.test.ts` checks that integration tests receive
an actual `SupabaseClient`. A leaked query-builder stub produces an explicit
module-leak error before obscure missing-method failures. Like other database
integration tests, this check requires a reachable local stack.

### CI (issue #41)

`.github/workflows/ci.yml`'s `backend` job starts the local Supabase stack
itself (`bun x supabase start` — a fresh CI runner has Docker already, and a
first start on an empty volume applies every migration plus `seed.sql`, same
as `db:reset`) and points `TEST_SUPABASE_URL`/`TEST_SUPABASE_SERVICE_ROLE_KEY`
at it before running `bun test`. Chosen over a dedicated hosted Supabase
project used only for CI because it needs no secrets, no external dependency,
and no rotation discipline — the cost is a slower CI run (the stack has to
boot), which was worth it here.

Two extra guardrails beyond just setting the env vars, both landed because a
"looks green" CI run is exactly what issue #41 was about:

- A reachability check (`curl` against the local REST endpoint) runs before
  the test step and fails the job outright if the stack isn't actually up,
  rather than letting `tests/integration/helpers.ts`'s own reachability
  check quietly skip every integration test the way it's designed to for a
  developer's local machine.
- A step after the test run parses `bun test`'s own `<N> skip` summary line
  and fails the job if it's above a small buffer (10, for tests that skip
  for a real, current reason — see the workflow file's comment). This is the
  actual regression guard: it's what would have caught 287/526 skipping
  silently in the first place.

## Auth API domain cutover

Production can opt in to `AUTH_SAME_SITE_HOST=api.littletown.gay` after
Render verifies that custom domain. Only requests to that Host receive
`SameSite=Lax; Secure; HttpOnly`. The Render hostname keeps `SameSite=None`
for existing frontend bundles and sessions. Leave the flag unset before setup.
Invalid nonempty values fail startup.

Follow [the cutover runbook](../docs/auth-api-cutover.md) for DNS, frontend
`VITE_BASEURL`, session transition, rollback, and required device checks.
No infrastructure changes happen automatically when this code merges.

`protect` logs a bounded `[auth]` reason for missing cookies, invalid or
expired tokens, absent users, and failed user lookups. Lookup errors return
503 with `AUTH_LOOKUP_FAILED`, preserving the frontend's current session so
users can retry. Logs omit tokens, credentials, raw driver errors, and URLs.

## Account recovery

Email remains optional. Members with email use `/recover`; real admins can
issue a single-use link for email-less accounts from User invites.
Apply `20261023000000_account_recovery.sql` before backend rollout.
Email delivery requires both `RECOVERY_DELIVERY_URL` and
`RECOVERY_DELIVERY_SECRET`; leave them unset to disable sending.
See [email setup](../docs/recovery-email-setup.md) and
[configuration, API limits, and acceptance](../docs/account-recovery.md).
