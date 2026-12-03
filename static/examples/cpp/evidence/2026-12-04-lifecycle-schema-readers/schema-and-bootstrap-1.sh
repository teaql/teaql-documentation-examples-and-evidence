set -euo pipefail
probe_dir="$consumer/schema-probes"
mkdir "$probe_dir"
for mode in missing non-unicode empty memory uri-hint explicit phases nul blocked-parent; do
  "$consumer/workspace/build/cpp_app_console/teaql_school_schema_startup" \
    "$mode" "$probe_dir/$mode.sqlite"
done
