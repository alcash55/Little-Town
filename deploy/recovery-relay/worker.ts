import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Emails one password-reset link per request, through Resend. The contract with
 * the backend is in docs/account-recovery.md. A reset link works like a
 * password, so no link, address or secret may reach a log or a response.
 */
export interface RelayEnv {
  /** Shown as the sender name and in the subject. */
  CLAN_NAME?: string;
  /** Must be on a domain verified in Resend. */
  SENDER_ADDRESS?: string;
  /** Host of the clan's own frontend, with no scheme or path. */
  FRONTEND_HOST?: string;
  /** Equals the backend's RECOVERY_DELIVERY_SECRET. */
  RECOVERY_DELIVERY_SECRET?: string;
  RESEND_API_KEY?: string;
}

type Config = {
  clanName: string;
  sender: string;
  host: string;
  secret: string;
  apiKey: string;
};
type Message = { to: string; url: string; expiresInMinutes: number };

const MAX_BODY_BYTES = 4096;
// The backend stops waiting after 10 seconds. Answer before it does.
const RESEND_TIMEOUT_MS = 8_000;
const ADDRESS = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/;

const reply = (status: number, error?: string, headers?: HeadersInit) =>
  Response.json(error ? { success: false, error } : { success: true }, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });

/** Only fixed words and status numbers belong here. */
const report = (reason: string, details: Record<string, unknown> = {}) =>
  console.warn("[recovery-relay]", { reason, ...details });

function readConfig(env: RelayEnv): Config | undefined {
  const clanName = env.CLAN_NAME ?? "";
  const sender = env.SENDER_ADDRESS ?? "";
  const host = env.FRONTEND_HOST ?? "";
  const secret = env.RECOVERY_DELIVERY_SECRET ?? "";
  const apiKey = env.RESEND_API_KEY ?? "";
  const valid =
    /^[^\r\n<>"@,;:\\]{1,64}$/.test(clanName) &&
    ADDRESS.test(sender) &&
    /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) &&
    secret.length >= 32 &&
    apiKey !== "";
  return valid ? { clanName, sender, host, secret, apiKey } : undefined;
}

/** Comparing digests keeps the time independent of the secret and its length. */
function authorized(header: string | null, secret: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header ?? ""), digest(`Bearer ${secret}`));
}

/** Accepts only the exact link shape the backend issues, on this clan's host. */
function isRecoveryLink(value: string, host: string): boolean {
  const prefix = `https://${host}/recover#token=`;
  return (
    value.startsWith(prefix) &&
    /^[a-f0-9]{64}$/.test(value.slice(prefix.length))
  );
}

function parseMessage(body: unknown, host: string): Message | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { to, url, expiresInMinutes } = body as Record<string, unknown>;
  if (typeof to !== "string" || to.length > 254 || !ADDRESS.test(to))
    return undefined;
  if (typeof url !== "string" || !isRecoveryLink(url, host)) return undefined;
  if (
    typeof expiresInMinutes !== "number" ||
    !Number.isInteger(expiresInMinutes) ||
    expiresInMinutes < 1
  )
    return undefined;
  return { to, url, expiresInMinutes };
}

function composeEmail(message: Message, { clanName, sender }: Config) {
  const { to, url, expiresInMinutes } = message;
  const expiry =
    expiresInMinutes === 60 ? "1 hour" : `${expiresInMinutes} minutes`;
  const asked = `Someone asked to reset the password for your ${clanName} account.`;
  const limits = `The link works once and expires in ${expiry}. If you asked more than once, use the newest email.`;
  const ignore =
    "If you did not ask for this, ignore this email. Your password stays the same.";
  // The link is already limited to safe characters. The clan name is not.
  const html = (text: string) =>
    text.replace(/&/g, "&amp;").replace(/'/g, "&#39;");
  return {
    from: `${clanName} <${sender}>`,
    to: [to],
    subject: `Reset your ${clanName} password`,
    text: `${asked}\n\nOpen this link to choose a new password:\n${url}\n\n${limits}\n\n${ignore}\n`,
    html: `<!DOCTYPE html>
<html lang="en">
<body style="font-family: Arial, sans-serif; font-size: 16px; line-height: 1.5; color: #1a1a1a;">
<p>${html(asked)}</p>
<p><a href="${url}">Choose a new password</a></p>
<p>If the link does not open, copy this address into your browser:<br><span style="word-break: break-all;">${url}</span></p>
<p>${limits}</p>
<p>${ignore}</p>
</body>
</html>
`,
  };
}

/** Resend's error message can quote the recipient, so only its name is read. */
async function errorName(response: Response): Promise<string> {
  try {
    const { name } = (await response.json()) as { name?: unknown };
    return typeof name === "string" && /^[a-z_]{1,40}$/.test(name)
      ? name
      : "unknown";
  } catch {
    return "unknown";
  }
}

async function sendEmail(message: Message, config: Config): Promise<Response> {
  const body = JSON.stringify(composeEmail(message, config));
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        // Resend rejects requests without one, and Workers do not add it.
        "User-Agent": "recovery-relay/1.0",
        // Resend sends one email per key for 24 hours, so a repeat is harmless.
        "Idempotency-Key": createHash("sha256").update(body).digest("hex"),
      },
      body,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    report(timedOut ? "resend_timeout" : "resend_unreachable");
    return timedOut
      ? reply(504, "The email provider did not answer in time.")
      : reply(502, "The email provider could not be reached.");
  }
  if (response.ok) return reply(202);

  const { status } = response;
  report("resend_refused", { status, name: await errorName(response) });
  // 409 means the same message is still being sent.
  if (status === 409 || status === 429 || status >= 500) {
    const wait = response.headers.get("retry-after") ?? "";
    return reply(
      503,
      "The email provider is busy. Try again later.",
      /^\d{1,6}$/.test(wait) ? { "Retry-After": wait } : undefined
    );
  }
  return reply(502, "The email provider refused the message.");
}

export default {
  async fetch(request: Request, env: RelayEnv): Promise<Response> {
    if (new URL(request.url).pathname !== "/") return reply(404, "Not found");
    if (request.method !== "POST")
      return reply(405, "Use POST.", { Allow: "POST" });

    const config = readConfig(env);
    if (!config) {
      report("not_configured");
      return reply(500, "The relay is not configured.");
    }
    if (!authorized(request.headers.get("authorization"), config.secret))
      return reply(401, "Unauthorized", { "WWW-Authenticate": "Bearer" });

    const type = request.headers.get("content-type") ?? "";
    if (!/^application\/json\s*(;|$)/i.test(type))
      return reply(415, "Send JSON.");
    const raw = await request.arrayBuffer();
    if (raw.byteLength > MAX_BODY_BYTES)
      return reply(413, "The message is too large.");
    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder().decode(raw));
    } catch {
      return reply(400, "Send valid JSON.");
    }
    const message = parseMessage(body, config.host);
    if (!message) {
      report("invalid_message");
      return reply(422, "The message is not a recovery link for this clan.");
    }
    return sendEmail(message, config);
  },
};
