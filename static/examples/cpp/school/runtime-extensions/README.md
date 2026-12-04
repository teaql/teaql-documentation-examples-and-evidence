# Original-School runtime extension consumer

Public C++0.2.0 / d0730d1, generator20261203.115143 / f8e3f23,
Linux x86_64 Clang23/libstdc++11/C++20 Debug, SQLite3.53.2. This application
keeps the original School model and emitted SDK unchanged. It is a dedicated
fixture, not production authentication, a distributed ID service or a new
qualification of the complete Order atomic write guard.

Add extensions.cmake to the editable School console CMakeLists. Run:

    python verify.py NATIVE_BINARY NEW_OUTPUT_DIRECTORY

The target is teaql_runtime_extensions. Its PHASE DATABASE arguments are:

1. seed: one-time schema/bootstrap, delegate/reserve ID floor9000, create9001
   with a prepared Context Fix, then update capacity/address/version.
2. restart: a new process allocates9002, then rejects three failed/invalid
   resolver creates. The rejected IDs consume floor9003–9005; no rows persist.
3. read: configured-only process verifies the two original business rows.
4. policy: a complete two-entity School/SchoolType update is denied, read back
   unchanged, and the same retained pending plan is allowed on retry.
5. read-policy: configured-only read preserves the accepted plan.
6. reconfigure: observer/executor/default ID/Checker replacement is executed;
   the explicitly installed Context resolver remains for model clock fixes.
7. read-final: configured-only read verifies three rows and floor9006.
8. reconcile: explicit readiness restores model-owned Primary and advances its
   version from2 to3, preserving saved School rows.
9. read-reconciled: configured-only read verifies that final exact state.

The verifier requires all fields, tables, timestamps, versions, root/constant
values, ID floors and exact phase deltas. It runs ordinary/-O SQL checking and
32 schema-valid corruption rejections. All acceptance checks remain active under
python -O. Independent read processes leave database bytes unchanged.

The ID wrapper delegates the same Context-owned SQLite connection and forwards
bootstrap floor reservations. Range controls and native zero rejection are
separate; no process counter is a persistence authority. The resolver handles
both the model's now function and the application's preparedAddress hook; it
cannot await external work. Wrong types/failures/exceptions produce safe Check
findings. The original failed bootstrap and constant-readback attempts remain
in the dated evidence instead of being relabeled PASS.

Standalone repositoryRegistry allocates a canonical-name entity registry; it
neither installs a SQL executor nor enforces authorization. A copied executor
can observe completed metadata, including potentially raw bindings: this example
prints counts only. Callback exceptions are isolated from successful Q results.

Whole-plan policy review is separate from prepared-read RequestPolicy and an
atomic row predicate. This fixture does not qualify approval management, remote
providers/exporters, generated TFP, concurrency or distributed uniqueness. The
website runtime extension guide owns full setup and use instructions.
