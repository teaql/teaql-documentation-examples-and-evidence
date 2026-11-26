#!/usr/bin/env bash
set -euo pipefail
: "${TEAQL_JAVA_SOURCE:?Set TEAQL_JAVA_SOURCE to the verified teaql-java checkout}"
example_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
owned="$(mktemp -d)"
trap 'rm -rf -- "$owned"' EXIT
mkdir "$owned/classes"
maven="${MAVEN_BIN:-mvn}"
args=(-q -f "$TEAQL_JAVA_SOURCE/pom.xml" -pl examples/round-trip-reference-runtime dependency:build-classpath "-Dmdep.outputFile=$owned/classpath.txt" -DincludeScope=runtime)
if [[ -n "${TEAQL_MAVEN_REPO:-}" ]]; then args+=("-Dmaven.repo.local=$TEAQL_MAVEN_REPO"); fi
"$maven" "${args[@]}"
classpath="$(cat "$owned/classpath.txt")"
javac --release 21 -cp "$classpath" -d "$owned/classes" "$example_dir/SqliteOrderDocumentService.java" "$example_dir/OrderEditExample.java"
java -cp "$owned/classes:$classpath" io.teaql.examples.reference.OrderEditExample
