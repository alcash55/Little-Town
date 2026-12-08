export interface ProxyEnv {
  /** Origin of the Render API, such as https://diamond-dogs-bingo.onrender.com. */
  API_ORIGIN?: string;
  /** Must equal the API's PROXY_SHARED_SECRET so it trusts the visitor address. */
  PROXY_SHARED_SECRET?: string;
}

type Fetcher = (request: Request) => Promise<Response>;

const json = (status: number, error: string) =>
  Response.json({ success: false, error }, { status });

/** The API origin must be a bare https origin, never a path or another scheme. */
function parseApiOrigin(value: string | undefined): URL | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    const bare = url.pathname === "/" && !url.search && !url.hash;
    return url.protocol === "https:" && bare && !url.username ? url : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Forwards an /api request to the Render API. The browser only ever talks to
 * the Pages origin, so cookies stay first-party and CORS never applies.
 */
export async function proxyToApi(
  request: Request,
  env: ProxyEnv,
  fetcher: Fetcher = fetch
): Promise<Response> {
  const apiOrigin = parseApiOrigin(env.API_ORIGIN);
  if (!apiOrigin) return json(500, "The API proxy is not configured.");

  const url = new URL(request.url);
  if (url.pathname !== "/api" && !url.pathname.startsWith("/api/")) {
    return json(404, "Not found");
  }

  const upstream = new Request(
    new URL(url.pathname + url.search, apiOrigin),
    request
  );
  // Never relay a visitor's own proxy or forwarding headers.
  for (const name of [
    "x-proxy-secret",
    "x-proxy-client-ip",
    "x-forwarded-for",
    "x-forwarded-host",
    "x-real-ip",
  ]) {
    upstream.headers.delete(name);
  }
  const visitorIp = request.headers.get("cf-connecting-ip");
  if (visitorIp && env.PROXY_SHARED_SECRET) {
    upstream.headers.set("x-proxy-secret", env.PROXY_SHARED_SECRET);
    upstream.headers.set("x-proxy-client-ip", visitorIp);
  }

  try {
    // Redirects go back to the browser so a Location header is never followed
    // server-side to a host this proxy was not meant to reach.
    return await fetcher(new Request(upstream, { redirect: "manual" }));
  } catch {
    return json(
      502,
      "The API is not reachable right now. Try again in a moment."
    );
  }
}
