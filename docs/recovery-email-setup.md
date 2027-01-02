# Password reset email setup

The backend does not send email itself. It posts each reset link to a small
Cloudflare Worker, `deploy/recovery-relay`, and the Worker sends the email
through [Resend](https://resend.com). Each clan has its own Worker, secret and
Resend key. A Worker only accepts reset links for its own clan's site.

The request format and security rules are in
[account recovery](account-recovery.md).

## Settings

In `deploy/recovery-relay/wrangler.jsonc`, one block per clan:

| Variable | Meaning |
| --- | --- |
| `CLAN_NAME` | Sender name, and the name used in the subject and text |
| `SENDER_ADDRESS` | From address. Its domain must be verified in Resend |
| `FRONTEND_HOST` | Host in the clan's reset links, with no `https://` or path |

Change these in the file. A deploy overwrites edits made in the dashboard.

Secrets on each Worker, never in the repository:

| Secret | Value |
| --- | --- |
| `RECOVERY_DELIVERY_SECRET` | Random, 32 characters or more. `openssl rand -hex 32` makes one |
| `RESEND_API_KEY` | A Resend key with "Sending access", limited to the clan's domain |

On the clan's backend service in Render:

| Variable | Value |
| --- | --- |
| `RECOVERY_DELIVERY_URL` | The Worker's address, ending in `workers.dev/` |
| `RECOVERY_DELIVERY_SECRET` | The same secret as the Worker |

Set both or neither. With only one, the backend does not start.

## Set up Little Town

1. In Resend, add the domain `littletown.gay` and create its DNS records in
   Cloudflare. Leave click and open tracking off. Wait for "Verified".
2. Create the Resend API key.
3. Put both secrets in a private JSON file outside the repository, then deploy:

   ```bash
   cd deploy/recovery-relay
   npx wrangler@4.171.1 login
   npx wrangler@4.171.1 deploy --env little-town --secrets-file /private/path/secrets.json
   ```

   Delete the file afterwards. The output shows the Worker's address.
4. Add the two variables in Render and deploy the backend.
5. Request a reset at `/recover` for an account that has an email. Check that
   the email arrives, the link works once and the new password logs in.

To stop sending, remove both variables from Render.

## Set up The Diamond Dogs

The Diamond Dogs need a domain of their own. Never send their email from
`littletown.gay` or a subdomain of it. Until they have one, `SENDER_ADDRESS` is
empty and that Worker answers 500 to everything. Once there is a domain:

1. Set `SENDER_ADDRESS` in the `diamond-dogs` block.
2. Set `FRONTEND_HOST` to the host in the clan's reset links. That is the host
   of `PUBLIC_FRONTEND_URL` on Render if it is set, otherwise the Render
   address.
3. Commit both, then follow the steps above with `--env diamond-dogs`, a new
   secret, a new Resend key and the Diamond Dogs Render service.

## When email does not arrive

The backend logs only `[recovery] request_failed`. The reason is in the
Worker's logs in Cloudflare, without the address or link.

| Status | Log reason | Meaning |
| --- | --- | --- |
| 202 | none | Resend accepted the email |
| 401 | none | The secrets on Render and the Worker differ |
| 422 | `invalid_message` | The link is not for `FRONTEND_HOST`, or the message is malformed |
| 500 | `not_configured` | A setting is missing or invalid |
| 502 | `resend_refused`, `resend_unreachable` | Bad key, unverified domain, or no connection |
| 503 | `resend_refused` | Resend is busy, down or over its limit |
| 504 | `resend_timeout` | Resend took longer than 8 seconds |

The backend treats every status except 2xx as a failure and does not retry.
The member has to ask again, up to three times in 15 minutes.

## Tests

`backend/tests/unit/recoveryRelay.test.ts` covers the Worker.
`backend/tests/integration/recoveryRelay.test.ts` runs a reset from the backend
through the Worker to a stand-in for Resend, and needs local Supabase. Neither
sends email.
