# Observe C++ optional infrastructure without implying a cloud adapter

This application caches the count and first name of the four active Schools
from the complete original School fixture. It uses public C++ 0.2.0 on the
qualified Linux x86_64 Clang23/C++20/libstdc++11 Debug Conan profile, unchanged
13-file generated School library and explicit trusted fixture actor/root.
It does not implement authentication, a Redis service, an HTTP transport,
service discovery, a telemetry exporter or a new storage provider.

Start with the original model 1.0.0 and its evaluated public-generated School
workspace. If the optional-field exercise changed your model/library, use an
isolated original-model consumer for this fixture. Keep generated code read-only;
use Query action Assist followed by id/platform/active/name fields. Model-aware
operations are stamped with current Kit provenance before execution.

The files in this directory are complete handwritten application inputs.
`school_fixture.cpp`, `check_database.py` and `test_checker.py` retain the exact
original School consumer/checker bytes. No old expected result was changed.
`infrastructure.cmake` builds the observation program and separate real seed.
Include it once from the editable `cpp_app_console/CMakeLists.txt`, then run:

```sh
cmake --build WORKSPACE/build --target teaql_infrastructure teaql_infrastructure_seed --parallel 2
python3 verify.py --binary WORKSPACE/build/cpp_app_console/teaql_infrastructure \
  --seed-binary WORKSPACE/build/cpp_app_console/teaql_infrastructure_seed \
  --fixtures FIXTURE_ROOT --output NEW_EVIDENCE_DIRECTORY
```

The complete website guide supplies downloads/hash checks and the public CMake/
Conan configuration. FIXTURE_ROOT contains `school/advanced/fixture.json`, as in
Quick Start. The verifier creates its own fresh SQLite database outside the
build, runs the real seed/edit/conflict/delete/recover, and then observes it in
two independent processes. Both observation processes leave DB bytes unchanged.
Normal/-O original SQL and corruption checks remain active; nine additional
all-column snapshot corruptions are retained and rejected in both modes.

The observed boundaries are deliberately distinct:

- No generic DataStore is installed by SQLite configuration. Its absent-provider
  put is acknowledged and reads miss. Install a Context-owned InMemoryDataStore
  explicitly; each UserContext registers a checked borrow of the Global-owned
  instance. It is a value cache, not the KSML `mem` persistence provider.
- InMemoryDataStore expiry uses optional **unsigned seconds**. `nullopt` retains
  without expiry, explicit zero expires after time advances, one expires after
  the observed wait, replacement resets expiry, and remove invalidates. An
  overflowing duration throws and preserves the source-defined poisoned-store
  failure. Validate signed/untrusted input before conversion.
- Trusted fixture actor/root are checked before cache lookup, including hits.
  Keys include tenant, actor, locale, shape and fixture revision. Forged actor
  or root with the exact known key is rejected before the observed backend get.
  These are explicit application checks, not automatic cache authorization.
- The actual bounded Q selects platform 1 active Schools with limit 5 and finds
  exactly four. Keep the owning String returned by E before retaining a view or
  starting a cache operation. Cache writes copy into Global storage; reads copy
  into the destination UserContext, including School text after the source closes.
- Local keyed locks use **milliseconds** for timeout/expiry; zero timeout makes
  one attempt, zero expiry remains held until explicit release. Wrong-owner
  release cannot unlock another Context, expired ownership cannot unlock its
  replacement, and closing the owner does not release a non-expiring lease.
  Release application leases before closing their Context; these locks provide
  no cross-process/distributed claim. The test's retained key ends with its Global.
- With no RemoteLockProvider, both Contexts receive true for the same remote key:
  optional acknowledgement provides **no mutual exclusion**. Inspect provider
  readiness before treating distributed coordination as required. The abstract
  SPI and this absence test are not a Redis implementation or qualification.
- HTTP service lookup returns typed ProfileNotConfigured, and default runtime
  telemetry is a no-op. No network request or exporter delivery is executed.

The first extended source bound an E temporary String to string_view. Clang's
full dangling-view warning and exact source were retained; that binary was not
executed. The corrected source keeps the owning carrier. The target enables
`-Werror=dangling-gsl`, and a syntax-only negative/positive control checks the
actual compiler arguments. This is an application lifetime fix, not a runtime
release or generated-source patch.

All phase stdout/stderr, actual query SQL, source/SDK/package identities and
independent SQL/control outcomes belong with the receipt. Ordinary SQL logs may
contain business values; this public fixture contains no private payload.
