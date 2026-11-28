#!/usr/bin/env bash
set -euo pipefail

if [[ -n "${DEPLOY_NODE_BIN:-}" ]]; then
  candidates=("$DEPLOY_NODE_BIN")
else
  candidates=(
    "$HOME/.nvm/versions/node"/v22*/bin/node
    "$HOME/.local/share/fnm/node-versions"/v22*/installation/bin/node
    "$HOME/.local/share/mise/installs/node"/22*/bin/node
    "$HOME/.asdf/installs/nodejs"/22*/bin/node
    "$HOME/.volta/tools/image/node"/22*/bin/node
    /usr/local/opt/node@22/bin/node
    /opt/homebrew/opt/node@22/bin/node
    /usr/local/bin/node
    /opt/homebrew/bin/node
  )
  command -v node >/dev/null 2>&1 && candidates+=("$(command -v node)")
fi

for candidate in "${candidates[@]}"; do
  if [[ -x "$candidate" ]] && [[ "$("$candidate" -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)" == 22 ]]; then
    export PATH="$(dirname "$candidate"):$PATH"
    exec "$@"
  fi
done

printf 'Deployment requires Node.js 22. Set DEPLOY_NODE_BIN to its absolute path.\n' >&2
exit 1
