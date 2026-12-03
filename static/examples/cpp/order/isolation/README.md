# Native Order isolation

This is the handwritten application for the unchanged Order isolation v1.1
business model, original fixture and 45-request catalog plus cache switching.
The model copy was evaluated and stamped by the pinned Agent Kit before public
C++ application generation. The 13 emitted domain SDK files remain unchanged.
Discover generated APIs through entity/action and then used-field Assist.

The synthetic `a/b/c/d/readonly` tokens select a server-owned test session map.
They are not authentication, a network endpoint or credentials to use in a real
application. Request JSON cannot supply tenant, buyer, actor or runtime policy.
Startup creates root/constants/schema; request assembly calls configureRuntime,
resolves exactly one trusted tenant and binds native actor and active root once.
The GlobalContext owns the shared retained-ID store across request Contexts.

`main.cpp`, `support.hpp` and `isolation.cmake` form the application. The
source-only `guard_negative.hpp` deliberately exercises internal runtime SPI
below the DTO/graph facade and is a regression, not ordinary business code.
Copy these files into application-owned `cpp_app_console/order-isolation/` and
add `include("${CMAKE_CURRENT_LIST_DIR}/order-isolation/isolation.cmake")` to that
console's CMakeLists. Never change the emitted library.

With the activated qualified Linux compiler/CMake tools and public Debug Conan
profile, generate/evaluate the model through the public service, configure the
normal generated application, and build target `teaql_order_isolation`. Keep the
exact public package graph and runtime_selection.json. Source consumption uses
a separate CMake install and build directory; it does not replace the Conan
package. The website guide supplies the complete checked command sequence.

The portable runner uses the original JavaScript result contracts and retained
independent SQLite oracle, plus the strict native all-column checker in both
ordinary and optimized Python. Install Python 3.13 rather than relying on the
older host Python behavior. Run from the support repository after hydrating its
original `scripts/order-isolation.mjs` and `static/examples/order/p2-isolation/`:

```sh
node static/examples/cpp/order/isolation/verify.mjs \
  /absolute/path/to/teaql_order_isolation /new/output-directory \
  /absolute/path/to/runtime_selection.json
```

This command creates its output and refuses to overwrite an earlier attempt.
It exits nonzero if any result, scope predicate, atomic write guard, audit,
readback, full-column snapshot or unchanged baseline check fails. Native JSON
logger and application output share stdout to retain their actual ordering.
The historical `auditReason` log parser result is retained independently; the
native gate checks actual structured `audit_reason` and trusted actor records.

Two separate configurations have been executed on Linux:

- Published C++ 0.2.0: **FAIL 44/46** with the final stronger native gate.
  Both authorized writes lack the new callback; the note write also has an
  unscoped provider-internal verification read. All original result/storage
  contracts pass. Earlier FAIL45/46 and source FAIL44/46 attempts remain sealed.
- Clean CMake-installed source `2a0565ae8c8e959e2d62dc8d86848fc4da959898`:
  **PASS 46/46**, same program, public generated SDK, original fixture and
  assertions. `RequestPolicy::mutation_guard` requires trusted tenant/buyer on
  the atomic UPDATE and persisted-result verification. This source candidate is
  not a published package, even though the project version still says 0.2.0.

Source-only extras:

```sh
python3 static/examples/cpp/order/isolation/verify_extra.py \
  /absolute/path/to/teaql_order_isolation /seeded/native.sqlite \
  static/examples/order/p2-isolation/fixture.json /new/extra-output
python3 static/examples/cpp/order/isolation/test_checker.py \
  /seeded/native.sqlite static/examples/order/p2-isolation/fixture.json \
  /new/sql-control-output
```

Thirteen extras verify actual actor-only cache-key separation, actor rebinding,
missing/ambiguous roots, six typed policy denials and three atomic zero-row
scope rejections for another buyer, tenant and foreign item. No successful audit
or persisted change is accepted for a rejection. Twenty-three retained damaged
DB copies are rejected in ordinary and `-O` Python (46 negative checks per
cohort). The independent Decimal UDF validates actual finite coefficient/scale;
it never bypasses SQLite CHECK constraints. Root/status/native Decimal columns,
all Order/item scalars, timestamps, relations, arithmetic and ID floors are
checked explicitly. The older seven-runtime files and receipts stay unchanged.

The source callback is per-leaf storage protection, separate from whole-plan
MutationPolicy admission and transaction boundaries. Preparatory reads or a
transaction may precede it. Do not claim zero I/O for the containing request,
production authentication, other providers, TFP or cross-host qualification.
