#!/usr/bin/env bash
# Cloudflare Pages build. Set the Pages project's root directory to
# deploy/diamond-dogs/pages and its output directory to dist, so Pages finds
# functions/ beside this script.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../../.."
: "${VITE_BASEURL:?Set VITE_BASEURL to the own https origin of this Pages site}"
export VITE_CLAN_ID=diamond-dogs
# Pages sets NODE_ENV=production, which would skip the build-only dependencies.
(cd frontend && NODE_ENV=development bun install --frozen-lockfile && bun run build)
rm -rf "$here/dist"
cp -R frontend/dist "$here/dist"
cp "$here/_headers" "$here/dist/_headers"
