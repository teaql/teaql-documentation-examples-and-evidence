set -euo pipefail
: "${consumer:?Set consumer to the absolute School Quick Start directory}"
examples_url=https://raw.githubusercontent.com/teaql/teaql-documentation-examples-and-evidence/adba794bab68ceead714da360ca4243ddc0a3012/static/examples/cpp
mkdir "$consumer/schema-source"
for file in schema_startup.cpp schema_startup.cmake; do
  curl -fsSL "$examples_url/school/$file" -o "$consumer/schema-source/$file"
done
for cohort in schema-startup; do
  curl -fsSL "$examples_url/evidence/2026-12-04-$cohort/receipt.json" \
    -o "$consumer/schema-source/$cohort.receipt.json"
done
python3 - "$consumer/schema-source" <<'PYCODE'
import hashlib, json, pathlib, sys
root = pathlib.Path(sys.argv[1])
qualified = {}
for receipt in root.glob('*.receipt.json'):
    qualified.update(json.loads(receipt.read_text())['sourceHashes'])
for file in root.iterdir():
    if file.suffix in {'.cpp', '.cmake'}:
        if hashlib.sha256(file.read_bytes()).hexdigest() != qualified['school/' + file.name]:
            raise ValueError('Qualified source differs: ' + file.name)
PYCODE
printf '\ninclude("%s/schema-source/schema_startup.cmake")\n' "$consumer" \
  >> "$consumer/workspace/cpp_app_console/CMakeLists.txt"
cmake -S "$consumer/workspace" -B "$consumer/workspace/build" -G Ninja \
  -DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake \
  -DCMAKE_BUILD_TYPE=Debug -DTEAQL_RUNTIME_MODE=release -DTEAQL_RUNTIME_SOURCE=
cmake --build "$consumer/workspace/build" --target teaql_school_schema_startup --parallel 2
