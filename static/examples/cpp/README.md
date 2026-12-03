# Published-package C++ School and Order consumers

These handwritten applications use the original School and Order business
models. Only caller provenance metadata differs from the retained fixtures.
They are a new C++ evidence cohort; they do not change any seven-runtime result.

The [basic receipt](evidence/2026-12-04-basic/receipt.json) records the executed
scope, source hashes, failures, commands and limits. The full advanced School
oracle, continuous/retained-ID pagination, transaction failure cases and Order
isolation are separate work; this receipt does not certify them.

## Run a consumer

Use Linux x86_64 and activate the exact Clang 23.1.3/GCC libstdc++ 16.2.0,
CMake 4.4.4 and Ninja 1.13.2 toolchain from the
[C++ 0.2.0 release](https://github.com/teaql/teaql-cpp/releases/tag/0.2.0).
Install `cargo-teaql 2.0.14` and Conan `2.35.0`. Runtime dependencies are fetched
as binaries with `--build=never`; the toolchain checkout is not linked as a
runtime source override.

From this repository, choose `model=school` or `model=order` and an empty
consumer directory. The following Bash commands run the School consumer:

```bash
set -e
model=school
examples_root="$PWD/static/examples"
consumer="$PWD/artifacts/cpp-$model"
mkdir -p "$consumer/models"
cp "$examples_root/cpp/$model/model.xml" "$consumer/models/main.xml"
cd "$consumer"
cargo-teaql --version
cargo teaql --input models/ --endpoint-prefix https://api.teaql.io/latest/ evaluate
# Read the full Markdown report; continue only with zero errors.
cargo teaql --input models/ --endpoint-prefix https://api.teaql.io/latest/ \
  cpp-app-console --output workspace
cd workspace
cat AGENTS.md cpp_app_console/AGENTS.md
python3 tools/context_markers.py --check
cp "$examples_root/cpp/$model/main.cpp" cpp_app_console/src/main.cpp
export CONAN_HOME="$consumer/conan-release"
conan remote add teaql https://nexus.teaql.io/repository/conan-hosted/conan
conan install . -r teaql --build=never \
  -pr:h profiles/linux-x86_64-clang23-debug \
  -pr:b profiles/linux-x86_64-clang23-debug -of build/conan
cmake -S . -B build -G Ninja -DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake \
  -DCMAKE_BUILD_TYPE=Debug -DTEAQL_RUNTIME_MODE=release
cmake --build build --parallel 2
ctest --test-dir build --output-on-failure --no-tests=error
./build/cpp_app_console/teaql_console seed "$consumer/business.sqlite"
python3 "$examples_root/cpp/check_database.py" --model "$model" \
  --database "$consumer/business.sqlite" > "$consumer/before.json"
./build/cpp_app_console/teaql_console readback "$consumer/business.sqlite"
python3 -O "$examples_root/cpp/check_database.py" --model "$model" \
  --database "$consumer/business.sqlite" --compare "$consumer/before.json"
python3 -O "$examples_root/cpp/test_checker.py" --model "$model" \
  --database "$consumer/business.sqlite"
```

For agent-driven evaluation/generation, stamp the working model with the current
Agent Kit provenance helper before each operation. Preserve its model UUID and
re-evaluate if actor metadata changes. Do not modify these retained fixture bytes
or any generated `cpp_lib_core/lib/` implementation.

`seed` requires an empty business database; use a new database path for another
run. `readback` is safe to repeat and must not change the database snapshot.
Both programs return a nonzero exit status on failed business assertions.
Conan authentication, if requested, belongs in its interactive prompt rather
than source or logs. Review the complete first error and fix handwritten code,
the model or an upstream implementation; do not patch generated headers.

The executable prints `SCHOOL_CPP_OK seed` / `SCHOOL_CPP_OK readback`, or the
corresponding `ORDER_CPP_OK` markers. Read the named assertions and independent
SQL checker result as well: a marker or a CTest discovery count alone is not
the business acceptance contract.

After all processes exit, retain sources, the database, exact dependency
revisions, command exits and compact outputs; reclaim this consumer's build
directory and downloaded generation archive. Keep a compatible toolchain and
dependency cache in a stable, explicitly owned location.
