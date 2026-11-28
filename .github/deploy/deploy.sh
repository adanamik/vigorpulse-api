#!/usr/bin/env bash
set -euo pipefail

[[ "${GITHUB_REPOSITORY:-}" == "adanamik/vigorpulse-api" ]] || { printf 'Unexpected repository.\n' >&2; exit 1; }
[[ "${GITHUB_REF:-}" == "refs/heads/main" ]] || { printf 'Only main may be deployed.\n' >&2; exit 1; }
[[ "${GITHUB_SHA:-}" =~ ^[0-9a-f]{40}$ ]] || { printf 'Invalid commit SHA.\n' >&2; exit 1; }
[[ "${GITHUB_RUN_ID:-}" =~ ^[0-9]+$ && "${GITHUB_RUN_ATTEMPT:-}" =~ ^[0-9]+$ ]] || { printf 'Invalid run identity.\n' >&2; exit 1; }
[[ -n "${VIGORPULSE_API_ENV:-}" ]] || { printf 'VIGORPULSE_API_ENV secret is required.\n' >&2; exit 1; }

if [[ "${VIGORPULSE_NODE22_READY:-}" != 1 ]]; then
  export VIGORPULSE_NODE22_READY=1
  exec /bin/bash .github/deploy/run-node22.sh /bin/bash .github/deploy/deploy.sh
fi

api_env="$VIGORPULSE_API_ENV"
unset VIGORPULSE_API_ENV GH_TOKEN

printf 'Build toolchain: Node %s, npm %s\n' "$(node --version)" "$(npm --version)"
node --test .github/deploy/deploy.test.mjs
npm ci --no-audit --no-fund
npm run build
test -f dist/src/main.js

release="$HOME/server/releases/vigorpulse-api/$GITHUB_SHA-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
mkdir -p "$release/dist" "$release/public"
cp -R dist/. "$release/dist/"
cp -R public/. "$release/public/"
mkdir -p "$release/dist/public"
cp -R public/. "$release/dist/public/"
uploads="$HOME/server/data/vigorpulse-api/uploads"
mkdir -p "$uploads"
rm -rf "$release/public/uploads" "$release/dist/public/uploads"
ln -s "$uploads" "$release/public/uploads"
ln -s "$uploads" "$release/dist/public/uploads"
cp -R node_modules "$release/node_modules"
cp package.json package-lock.json "$release/"
cp .github/deploy/activate.mjs "$release/"

VIGORPULSE_API_ENV="$api_env" node "$release/activate.mjs"
