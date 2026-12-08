#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${RENDER_EXTERNAL_URL:?Render must supply this instance URL}"
# With PUBLIC_FRONTEND_URL set, the frontend is a static Cloudflare Pages site
# (see deploy/diamond-dogs/pages) and this service only runs the API.
if [[ -z "${PUBLIC_FRONTEND_URL:-}" ]]; then
  export VITE_BASEURL="$RENDER_EXTERNAL_URL"
  export VITE_CLAN_ID=diamond-dogs
  (cd frontend && NODE_ENV=development bun install --frozen-lockfile && bun run build)
fi
(cd backend && bun install --production --frozen-lockfile && bun run build)
