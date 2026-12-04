# School: retain application edits while regenerating a new optional field

Use the evaluated original School model and public C++ 0.2.0 Linux x86_64
Clang23/C++20/libstdc++11 Debug Conan packages. Generate `cpp-app-console` once;
later generate only `cpp-lib-core` into the workspace's `cpp_lib_core/`.
The public Agent Kit resolver does not select C++; use the explicit CMake path.
Follow the website's complete C++ Model Regeneration guide for downloads,
source identities, baseline creation, model edit and exact generation commands.

1. Build and run the original School application with `seed`. It makes five
   schools and its audited edit/delete/recover leaves Riverside at version 4.
   Run the original SQL checker, then capture all columns **before** changing
   the model: `python3 check_database.py capture DATABASE BASELINE_JSON`.
   The capture validates the complete fixture and refuses an existing output.
2. Preserve `cpp_app_console/` hashes, model UUID, and the original database.
   Add `inspection_note="string()?"` to `school` and change root model version
   1.0.0 to 1.0.1. Save the complete model; stamp current agent provenance
   before each CLI operation. Evaluate and repair any Markdown diagnostics.
3. Run public `cpp-lib-core --output WORKSPACE/cpp_lib_core`; restore and
   check markers with `python3 tools/context_markers.py --restore` / `--check`.
   Compare application hashes before adding new handwritten code. Request
   School Write/Query/Expression Assist, then only used field Assist, including
   `school.inspection_note`. Never inspect emitted implementation for APIs.
4. Include this directory's `regeneration.cmake` once in the editable app's
   CMakeLists. Configure the original Debug public-package build and build all
   targets; run CTest. The extra target links the regenerated domain library.
5. Run `python3 verify.py --binary WORKSPACE/build/cpp_app_console/teaql_inspection_note
   --database DATABASE --baseline BASELINE_JSON --output NEW_EVIDENCE_DIRECTORY`
   as a single shell command. Optionally set `TEAQL_LOG_ENDPOINT=stderr` and
   `TEAQL_LOG_FORMAT=json` to capture ordinary SQL logs. They may contain
   business values; the retained fixture has no private payload.

The verifier executes independent prepare/save/read processes. Only prepare
ensures schema; the other phases configure the provider and bind the already
provisioned fixture's trusted root 1 and actor. Replace these fixture identities
with authoritative application authentication. This is not a new isolation
qualification. Prepare adds the actual nullable `VARCHAR(100)` column with
no default; the five existing rows hold SQL NULL. Save loads complete current
state, changes one explicit field, and saves with a business audit reason.
Riverside becomes version 5. Read consumes the saved note in a new process and
must leave database bytes unchanged. Minimal projection remains NotLoaded.

The independent Python SQLite oracle checks every table and column against
the validated pre-generation snapshot, normal and `-O`, allowing only the
new nullable column, one note, its optimistic version and update clock. Nine
damaged copies are each rejected in both modes (18 controls). No assertions
are disabled under optimized Python. Do not replace the old School oracle
with this fixture-specific post-migration check or overwrite its old receipts.

Qualification is one additive nullable field on the retained file-backed
SQLite model. It does not qualify renames, drops, required-column backfills,
type changes, concurrent schema operations, rollback migrations, another
provider/host, or a package upgrade. The model's version 1.0.1 does not change
the TeaQL runtime/package 0.2.0 or ABI profile.
