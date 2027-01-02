# The Diamond Dogs instance

Live site: https://diamond-dogs-bingo.onrender.com

This is a separate deployment of the same app. It has its own Supabase
project, accounts, events, storage and session secret. It does not enable
multiple clans inside one backend. Little Town keeps its existing hosting
and database.

The frontend and API share one Render web-service origin. Render assigns
its temporary `onrender.com` URL; do not assume the service name guarantees
an exact hostname. `RENDER_EXTERNAL_URL` configures both the built API URL
and the runtime frontend origin. Matching requests use host-only
`SameSite=Lax; Secure; HttpOnly` cookies.

## Frontend on Cloudflare Pages

A free Render service sleeps after 15 idle minutes. When Render serves the
SPA, the page itself waits on the wake-up. This optional setup serves the
frontend as static files from Cloudflare Pages, so Render runs only the API.
The Pages project does not exist yet. Until it does, Render serves both.

The Pages project in [`pages/`](./pages) builds the Diamond Dogs profile and
carries one Pages Function, `functions/api/[[path]].ts`. It forwards `/api/*`
to Render, so the browser stays on the Pages origin. That keeps the session
cookie first-party and removes CORS, with no custom domain to buy. A Pages
site and an `onrender.com` API are different sites, so calling the API
directly from the browser would repeat the third-party cookie failure that
[#122](../../docs/auth-api-cutover.md) fixed for Little Town.

Pages project settings:

| Setting                        | Value                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------- |
| Production branch              | `main`                                                                          |
| Preview branch deployments     | None                                                                            |
| Root directory                 | `deploy/diamond-dogs/pages`                                                     |
| Build command                  | `bash build.sh`                                                                 |
| Build output directory         | `dist`                                                                          |
| `BUN_VERSION`                  | `1.3.14`, the version CI and Render use                                         |
| `VITE_BASEURL`                 | the Pages site's own origin, for example `https://diamond-dogs-bingo.pages.dev` |
| `API_ORIGIN`                   | the Render origin, for example `https://diamond-dogs-bingo.onrender.com`        |
| `PROXY_SHARED_SECRET` (secret) | the same 32+ character value as on Render                                       |

Set the variables for Production only. A preview has its own origin, so its
page cannot call the API through the production origin built into it.

Render needs two matching variables: `PUBLIC_FRONTEND_URL`, the Pages origin,
and `PROXY_SHARED_SECRET`. `PUBLIC_FRONTEND_URL` switches Render to API-only
mode. It points invite and recovery links at Pages, allows the Pages origin
through CORS and skips the frontend build. Leave it unset and Render keeps
serving the SPA as before, so merging this change alters nothing until you set
it. In API-only mode the `onrender.com` address stops serving the page.

Requests the Function forwards carry `PROXY_SHARED_SECRET`, and the API
issues and clears the session cookie as `SameSite=Lax; Secure; HttpOnly` for
them. The secret is the only signal. The API never reads Host, Origin or
`X-Forwarded-*` for this, since a client controls all three. A request that
reaches Render directly, or without a valid secret, keeps `SameSite=None`. The
API's origin allowlist also still rejects writes from other sites.

`PROXY_SHARED_SECRET` lets the API rate-limit by the visitor's address. Without
it the whole clan shares the proxy's address and its 10 logins per 15 minutes,
and the cookie stays `SameSite=None`.
The Function sends the visitor address from `CF-Connecting-IP` and the secret;
the API ignores that address unless the secret matches.

The first request after a long idle still waits for Render to wake, because
the API sleeps. The page and its loader show at once, then the data arrives.
Pages serves `index.html` for unknown paths, including missing assets, so the
"missing assets stay 404" check below applies only to the Render-served build.

## Keep-warm health check

`.github/workflows/diamond-dogs-keep-warm.yml` is scheduled every five minutes
and checks `/api/health` for HTTP success and `status: OK`. It runs
independently of release CI, needs no credentials, and supports manual runs.

GitHub does not honor that schedule. Between Oct 29 and Nov 3 it ran 26 times,
a median of six hours apart, so Render still slept between runs. It cannot keep
the API warm alone. Use an external monitor that requests the health URL every
five minutes, or a paid Render plan. GitHub also disables scheduled workflows
after 60 days without repository activity. Render's 750 monthly free instance
hours are shared across the workspace, so an always-on free service uses hours
the other free services also need. This workflow enables no paid plan.

## Prepared database

The independent Supabase project is `qslzzyhdjmvsbumoopcw`, named
Diamond Dogs Bingo, in `us-east-1`. The initial schema was applied from the
30 reviewed migrations through `20261024000100_login_account_limits.sql`.
No local seed, fixture accounts, events, or Little Town data were copied.
The initial schema is recorded as `diamond_dogs_initial_schema`; reconcile
that baseline before future migration pushes. Never run a blind `db push`.

The requested first administrator is `lucky buck2`. Bootstrap credentials
and the first-password setup link belong in a private operator record,
never in this repository or a PR. A setup link is single-use and expires
in one hour. Issue it only when the app is reachable. The username contains
an internal space and is accepted by login; new member invite usernames
still follow the existing stricter registration rules.

## Render configuration

Create a new Blueprint from this repository using
`deploy/diamond-dogs/render.yaml`, rather than the root Blueprint for the
Little Town API. The separate service uses the free instance plan. Its cold
start and resource limits still apply. Do not select an upgrade or change
the existing Little Town service as part of this setup.

Supply only the new project's `SUPABASE_SERVICE_ROLE_KEY`. The Blueprint
generates an independent JWT secret. Do not copy Little Town environment
groups, Discord tokens, recovery relay secrets or database keys. No service
role key or password belongs in a `VITE_` variable.

The build script installs frontend build dependencies, builds the
Diamond Dogs profile, and compiles the backend after a production-only
frozen install with Bun 1.3.14. The start script derives the first-party
origin from Render, serves the built SPA and refuses the known Little Town
database. `INSTANCE_SUPABASE_PROJECT_REF` and `SUPABASE_URL` must match.

The profile replaces the app title, navigation, welcome, onboarding,
invite copy and new-event placeholder. It uses a neutral bingo favicon,
hides Little Town gang icons and its Discord invite, and omits Little Town analytics. The current
theme and shared OSRS guide content remain until clan-specific content is
supplied. Strapi is not installed or required for this independent instance.

## Separate Discord and recovery setup

No Discord bot token or screenshot channel is configured. Screenshot
intake therefore remains disabled. Set up a bot and channel for Diamond
Dogs separately, then configure that bot's token and channel ID only on
this service. `DISCORD_ENABLED=false` alone does not disable production
intake if token/channel are later supplied; absence of those credentials
is what keeps this initial deployment disconnected.

Email delivery also remains disabled until this clan has a sending domain and
its own relay. The admin fallback and first-password link work without email.
See [password reset email setup](../../docs/recovery-email-setup.md).

## Acceptance

- The temporary URL loads The Diamond Dogs title, home and navigation on
  desktop and mobile, without Little Town logos or its analytics beacon.
- Direct navigation to `/BingoBoard`, `/recover` and admin routes serves
  the SPA. Missing assets and API routes remain 404s, not app HTML.
- The first admin sets a password using the private setup link, logs in,
  and can load admin details. The cookie is host-only, Lax, Secure and
  HttpOnly. Requests stay on the same origin.
- The new database has only the intended admin and no events until the
  clan creates one. Little Town accounts cannot authenticate here, and
  each service is configured with a different database and JWT secret.
- A new draft, invite and member login work, and Discord intake stays
  disabled until its own channel is configured. Do not use Little Town
  member accounts or its Discord channel to test the new instance.

Hosting, Discord credentials and first-password acceptance must be
verified live before calling the new instance ready for clan use.
