#!/usr/bin/env bash
set -euo pipefail
: "${TEAQL_JAVA_SOURCE:?Set TEAQL_JAVA_SOURCE to the verified teaql-java checkout}"
: "${TEAQL_BLOB_TEST_PG_URL:?Set the dedicated test PostgreSQL JDBC URL}"
: "${TEAQL_BLOB_TEST_PG_USER:?Set the test database user}"
: "${TEAQL_BLOB_TEST_PG_PASSWORD:?Set the test database password}"
: "${TEAQL_VIEW_PDF:?Set an actual PDF input path}"
: "${TEAQL_VIEW_PNG:?Set an actual PNG input path}"
example_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
owned="$(mktemp -d)"
trap 'rm -rf -- "$owned"' EXIT
mkdir "$owned/classes"
maven="${MAVEN_BIN:-mvn}"
args=(-q -f "$TEAQL_JAVA_SOURCE/pom.xml" -pl examples/blob-view-preparation dependency:build-classpath "-Dmdep.outputFile=$owned/classpath.txt")
if [[ -n "${TEAQL_MAVEN_REPO:-}" ]]; then args+=("-Dmaven.repo.local=$TEAQL_MAVEN_REPO"); fi
"$maven" "${args[@]}"
classpath="$(cat "$owned/classpath.txt")"
javac --release 21 -cp "$classpath" -d "$owned/classes" "$example_dir/AttachmentExample.java"
java -cp "$owned/classes:$classpath" io.teaql.examples.attachments.AttachmentExample
