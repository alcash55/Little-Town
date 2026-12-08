import { proxyToApi, type ProxyEnv } from "../../apiProxy";

// Pages Functions bundle this file separately from the SPA. The logic lives in
// apiProxy.ts so backend tests can run it without a Cloudflare runtime.
export const onRequest = ({
  request,
  env,
}: {
  request: Request;
  env: ProxyEnv;
}) => proxyToApi(request, env);
