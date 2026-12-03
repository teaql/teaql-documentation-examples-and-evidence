set -e
oracle_root="$consumer/school-oracle-source"
mkdir "$oracle_root"
mkdir -p "$oracle_root/cpp/school" "$oracle_root/school/advanced"
for file in school/oracle.cpp school/oracle.cmake school/pagination_guide.hpp \
  check_school_oracle.py check_school_cases.py test_school_oracle.py run_school_oracle.py; do
  curl -fsSL "$examples_url/$file" -o "$oracle_root/cpp/$file"
done
for file in fixture.json scenario-catalog.json expectations.json; do
  curl -fsSL "$examples_root_url/school/advanced/$file" -o "$oracle_root/school/advanced/$file"
done
curl -fsSL "$examples_url/evidence/2026-12-04-school-oracle/receipt.json" \
  -o "$oracle_root/receipt.json"
python3 - "$oracle_root" <<'CHECK_SOURCES'
import hashlib, json, pathlib, sys
root = pathlib.Path(sys.argv[1])
receipt = json.loads((root / "receipt.json").read_text())
for prefix, entries in [(root / "cpp", receipt["sourceHashes"]),
                        (root, receipt["canonicalInputs"])]:
    for name, expected in entries.items():
        if hashlib.sha256((prefix / name).read_bytes()).hexdigest() != expected:
            raise SystemExit("Source differs from the qualified input: " + name)
print("Qualified native source and original fixture/oracle hashes match")
CHECK_SOURCES
printf '\ninclude("%s/cpp/school/oracle.cmake")\n' "$oracle_root" \
  >> "$consumer/workspace/cpp_app_console/CMakeLists.txt"
cmake -S "$consumer/workspace" -B "$consumer/workspace/build" -G Ninja \
  -DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake \
  -DCMAKE_BUILD_TYPE=Debug -DTEAQL_RUNTIME_MODE=release -DTEAQL_RUNTIME_SOURCE=
cmake --build "$consumer/workspace/build" --target teaql_school_oracle --parallel 2
oracle_binary="$consumer/workspace/build/cpp_app_console/teaql_school_oracle"
