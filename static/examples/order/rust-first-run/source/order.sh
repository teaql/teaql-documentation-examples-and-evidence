#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
case "${1:-help}" in
  build)
    export CARGO_HOME="${ORDER_CARGO_HOME:-$ROOT/.cargo-home}"
    export CARGO_TARGET_DIR="$ROOT/target"
    [[ "$CARGO_HOME" = /* ]] || { echo 'ORDER_CARGO_HOME must be absolute.' >&2; exit 1; }
    cargo build --locked --jobs "${ORDER_BUILD_JOBS:-4}" --manifest-path rust-app-console/Cargo.toml
    ;;
  init|read|edit|verify|notes)
    database="${ORDER_DATABASE:-$ROOT/.local/orders.sqlite}"
    [[ "$database" = /* ]] || { echo 'ORDER_DATABASE must be an absolute file path.' >&2; exit 1; }
    binary="$ROOT/target/debug/order-workflow-service-core-workspace"
    [[ -x "$binary" ]] || { echo 'Run bash order.sh build first.' >&2; exit 1; }
    if [[ "$1" = init ]]; then
      [[ ! -e "$database" ]] || { echo 'Database already exists; choose a new ORDER_DATABASE. No data was changed.' >&2; exit 1; }
      mkdir -p "$(dirname "$database")"
      phases=(bootstrap seed)
    else
      [[ -f "$database" ]] || { echo 'Database missing; run bash order.sh init first.' >&2; exit 1; }
      case "$1" in
        read) phases=(draft-graph) ;;
        edit) phases=(draft-edit) ;;
        verify) phases=(restart-readback) ;;
        notes) phases=(note-value note-null note-empty note-not-loaded invalid-quantity) ;;
      esac
    fi
    export ORDER_FIXTURE="$ROOT/fixture.json"
    export ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL="sqlite://$database"
    for phase in "${phases[@]}"; do "$binary" "$phase"; done
    ;;
  *)
    echo 'Usage: bash order.sh build|init|read|edit|verify|notes'
    [[ "${1:-help}" = help ]]
    ;;
esac
