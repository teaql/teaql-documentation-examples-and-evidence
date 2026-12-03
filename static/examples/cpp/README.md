# Published-package C++ School and Order consumers

These handwritten applications use the original School and Order business
models. Only caller provenance metadata differs from the retained fixtures.
They are a new C++ evidence cohort; they do not change any seven-runtime result.

The [basic receipt](evidence/2026-12-04-basic/receipt.json) records the executed
scope, source hashes, failures, commands and limits. The full advanced School
oracle, continuous/retained-ID pagination, transaction failure cases and Order
isolation have separate evidence scopes; this basic receipt does not certify them.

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

## Additional native School scenarios

These programs add task-specific observations. They do not replace the original
full School advanced oracle or qualify Order isolation. Complete the basic
School run first and retain its workspace/database. Use the exact same **Debug**
CMake configuration as the emitted Debug Conan profile. CMake's runtime mode
`release` selects published packages; it does not mean CMAKE_BUILD_TYPE=Release.
A Release consumer combined with Debug-only Conan dependency targets can omit
SQLite from its link command.

From the existing generated School workspace, with `examples_root` still an
absolute path, add one include to the editable application CMake file:

```bash
printf '\ninclude("%s/cpp/school/advanced.cmake")\n' "$examples_root" \
  >> cpp_app_console/CMakeLists.txt
cmake -S . -B build -G Ninja -DCMAKE_TOOLCHAIN_FILE=conan/conan_toolchain.cmake \
  -DCMAKE_BUILD_TYPE=Debug -DTEAQL_RUNTIME_MODE=release
cmake --build build --target teaql_school_advanced teaql_school_paging \
  teaql_school_configuration teaql_school_transactions teaql_school_privacy teaql_school_i18n --parallel 2
./build/cpp_app_console/teaql_school_advanced "$consumer/business.sqlite" \
  "$PWD/cpp_lib_core/lib/teaql-i18n.json"
./build/cpp_app_console/teaql_school_paging "$consumer/business.sqlite"
TEAQL_DOMAIN=env-name TEAQL_LOG_FORMAT=json \
  ./build/cpp_app_console/teaql_school_configuration logging
./build/cpp_app_console/teaql_school_configuration environment
./build/cpp_app_console/teaql_school_i18n
```

Do not add the include twice. The CMake file references handwritten files beside
it and links the generated public target. It never edits domain implementation.
The first program verifies statistics, Facet, stream/cancellation, Context copy,
JSON bounds, i18n and resource close. Paging compiles exact C++ fences from the
task-qualified Assist repair at generator source `5aa4c64400ca8e4decd71e7a88c449f121b74707`;
the public service has not been deployed with that repair. It checks cursor and
retained-ID execution, fallback, capacity, filter separation and expiry.

The transaction program deliberately changes an isolated database copy. Create
that copy using SQLite backup, not a filesystem copy of an active database:

```bash
python3 - "$consumer/business.sqlite" "$consumer/transactions.sqlite" <<'PY'
import pathlib, sqlite3, sys
source, destination = map(pathlib.Path, sys.argv[1:])
if destination.exists():
    raise ValueError('Choose a fresh transaction database; preserve prior runs')
with sqlite3.connect(source.resolve().as_uri() + '?mode=ro', uri=True) as src:
    with sqlite3.connect(destination) as dst:
        src.backup(dst)
PY
./build/cpp_app_console/teaql_school_transactions "$consumer/transactions.sqlite"
```

Run the privacy program against two clean databases and two generated SDKs:
original School (`control`), and the evaluated `school/privacy/model.xml`
(`masked`). The latter has its own model UUID and an explicit address mask;
retain both original and derivative model files. Generate the derivative into
a separate workspace using the same basic evaluation/console commands above,
read its AGENTS/Assist, copy `school/privacy/privacy.cpp` as that application's
`cpp_app_console/src/main.cpp`, and install/build the same published Debug
profile. Use JSON logging and fresh database paths:

```bash
TEAQL_LOG_FORMAT=json TEAQL_LOG_ENDPOINT="$consumer/privacy-control.log" \
  ./build/cpp_app_console/teaql_school_privacy control "$consumer/privacy-control.sqlite"
# In the separately generated masked workspace:
TEAQL_LOG_FORMAT=json TEAQL_LOG_ENDPOINT="$consumer/privacy-masked.log" \
  ./build/cpp_app_console/teaql_console masked "$consumer/privacy-masked.sqlite"
python3 "$examples_root/cpp/check_privacy.py" "$consumer"
python3 -O "$examples_root/cpp/check_privacy.py" "$consumer"
```

Both programs require no preexisting business rows. The independent checker
requires unchanged stored test values, address masking metadata, absence of the
synthetic marker from all masked JSON output, and its presence in both ordinary
control audit and rendered SQL. Parameterized Debug Assist evidence and rendered
ordinary logger output are different projections; do not conflate them.

## Complete original School oracle and release observation correction

The [full oracle receipt](evidence/2026-12-04-school-oracle/receipt.json) runs all
34 original catalog cases against unchanged fixture/expectation inputs. The
public 0.2.0 package matches **33/34** and the runner returns **FAIL**: cold
nonzero-offset cursor warmup overwrites CACHE_MISS with FIRST_PAGE. Rows, exact
count and the next seek are correct. This is retained release behavior, also
present in its locked Rust 8.2.0 reference; neither expected values nor the old
seven-runtime receipts were changed.

The separate C++ source correction is
`433047598d54c4131b20eec122a3daff5e4ae94c`. A native direct regression is RED on
public binaries and GREEN on that source. An isolated CMake-installed candidate
then passes **34/34**, with 20 child commands and 16 independent database checks.
The same version label does not make it a published package. Both executions,
full diagnostics, failed attempts, source hashes, exact binary/archive identities
and cleanup remain separately identified. No runtime package was published.

From an existing School workspace, add `school/oracle.cmake` once to the editable
application CMake file and build `teaql_school_oracle`. Keep its adjacent
`oracle.cpp` and `pagination_guide.hpp`. The complete portable runner is:

```bash
python3 "$examples_root/cpp/run_school_oracle.py" \
  --binary "$PWD/build/cpp_app_console/teaql_school_oracle" \
  --output "$consumer/school-oracle" \
  --fixtures "$examples_root/school/advanced"
```

The output directory must be new. With the public package, expect the exact
33/34 failure above; a nonzero result is not promoted to PASS. To test corrected
source, use a separately identified source-built installation and retain that
provenance. `TEAQL_RUNTIME_MODE=release` selects an installed CMake package; only
the stronger public-binary runner's recipe/package/path checks establish Conan
publication. Do not place a source candidate inside a public package cache.

The read-only C++ physical projection checks Decimal `display_order` as exact
text and exact Decimal value. The older shared checker expects Python integers;
its original failure is retained. All other fixture/value/version checks remain,
and the new projection adds strict per-entity ID-floor checks. Corruption controls
run under ordinary and optimized Python, including a decimal change too small
for a float comparison. The case comparator still checks the original full JSON
shape, finite numeric values, exact plans, missing cases and duplicates.

## Retain native values and close pending work

The [lifetime receipt](evidence/2026-12-04-lifetimes/receipt.json) uses public 0.2.0
and the five-row basic School database. Include `school/lifetimes.cmake` once;
its complete `lifetimes.cpp` verifies a destination model/nested relation survives
source close and roundtrips JSON, then closes genuinely pending application
AsyncOperation work before destroying a registered native resource. Cancellation
and destruction happen once. This is not a cancelled SQLite statement, network
callback or cross-thread ownership test. Read-only before/after snapshots match.

The [fresh Order reader receipt](evidence/2026-12-04-reader-order/receipt.json)
repeats model evaluation/generation, public binary resolution in its own cache,
build, real graph change, separate-process readback and ordinary/optimized SQL
corruption controls. Its build is reclaimed after all children exit. It does not
qualify Order tenant/actor isolation, export/analytics, stock or lifecycle faults.
