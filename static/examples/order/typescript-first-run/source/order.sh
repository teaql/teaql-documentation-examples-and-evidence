#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
command_name="${1:-help}"
if [[ "$command_name" != help ]]; then
  expected="v$(cat .nvmrc)"
  [[ "$(node --version)" = "$expected" ]] || { echo "Use Node $expected from .nvmrc before building or running this example." >&2; exit 1; }
fi
case "$command_name" in
  build)
    cache="${ORDER_NPM_CACHE:-$ROOT/.npm-cache}"
    [[ "$cache" = /* ]] || { echo 'ORDER_NPM_CACHE must be absolute.' >&2; exit 1; }
    npm_options=(--userconfig "$ROOT/npmrc-user" --globalconfig "$ROOT/npmrc-global" --cache "$cache" --registry https://registry.npmjs.org)
    npm "${npm_options[@]}" ci --no-audit --no-fund --foreground-scripts
    npm "${npm_options[@]}" run build
    echo 'ORDER_BUILD_OK'
    ;;
  init|read|edit|verify|notes)
    database="${ORDER_DATABASE:-$ROOT/.local/orders.sqlite}"
    [[ "$database" = /* ]] || { echo 'ORDER_DATABASE must be an absolute file path.' >&2; exit 1; }
    [[ -f "$ROOT/node_modules/ts-node/register/index.js" ]] || { echo 'Run bash order.sh build first.' >&2; exit 1; }
    if [[ "$command_name" = init ]]; then
      [[ ! -e "$database" ]] || { echo 'Database already exists; choose a new ORDER_DATABASE. No data was changed.' >&2; exit 1; }
      mkdir -p "$(dirname "$database")"
      phases=(bootstrap seed)
    else
      [[ -f "$database" ]] || { echo 'Database missing; run bash order.sh init first.' >&2; exit 1; }
      case "$command_name" in
        read) phases=(draft-graph) ;;
        edit) phases=(draft-edit) ;;
        verify) phases=(restart-readback) ;;
        notes) phases=(note-value note-null note-empty note-not-loaded invalid-quantity) ;;
      esac
    fi
    export ORDER_DATABASE="$database"
    export ORDER_FIXTURE="$ROOT/fixture.json"
    for phase in "${phases[@]}"; do node -r ts-node/register src/main.ts "$phase"; done
    ;;
  *)
    echo 'Usage: bash order.sh build|init|read|edit|verify|notes'
    [[ "$command_name" = help ]]
    ;;
esac
