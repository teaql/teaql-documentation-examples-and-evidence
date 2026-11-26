#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
command_name="${1:-help}"
case "$command_name" in
  build)
    command -v mvn >/dev/null || { echo 'Install Maven 3.9+ and JDK 21; check mvn -version.' >&2; exit 1; }
    # Use package-local dependencies and explicit settings, not ~/.m2 settings/cache.
    repository="${ORDER_MAVEN_REPOSITORY:-$ROOT/.m2/repository}"
    [[ "$repository" = /* ]] || { echo 'ORDER_MAVEN_REPOSITORY must be absolute.' >&2; exit 1; }
    mvn -B -ntp -s "$ROOT/maven-settings.xml" -gs "$ROOT/maven-settings.xml" \
      "-Dmaven.repo.local=$repository" -f library/pom.xml install -DskipTests
    mvn -B -ntp -s "$ROOT/maven-settings.xml" -gs "$ROOT/maven-settings.xml" \
      "-Dmaven.repo.local=$repository" -f application/pom.xml package -DskipTests
    ;;
  init|read|edit|verify|notes)
    database="${ORDER_DATABASE:-$ROOT/.local/orders.sqlite}"
    [[ "$database" = /* ]] || { echo 'ORDER_DATABASE must be an absolute file path.' >&2; exit 1; }
    jar="$ROOT/application/target/order-workflow-service-0.0.1-SNAPSHOT.jar"
    [[ -f "$jar" ]] || { echo 'Run bash order.sh build first.' >&2; exit 1; }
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
    export ORDER_FIXTURE="$ROOT/fixture.json"
    for phase in "${phases[@]}"; do
      java -jar "$jar" "--phase=$phase" "--teaql.datasource.url=jdbc:sqlite:$database"
    done
    ;;
  *)
    echo 'Usage: bash order.sh build|init|read|edit|verify|notes'
    echo 'Requires JDK 21 and Maven 3.9+. Start with build, init, read, edit, verify.'
    [[ "$command_name" = help ]]
    ;;
esac
