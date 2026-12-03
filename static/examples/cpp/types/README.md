# Native scalar storage and runtime-type hints

This is a separate purpose-built scalar/inheritance model, derived from the
public producer's scalar fixture. It does not modify the original School/Order
models or renew the seven-runtime scalar campaign. The complete model retains
Time, optional fields, JSON and a direct subtype. Evaluation: 0 errors, one
explicitly accepted inheritance-connectivity warning, no suggestions.

Generate `cpp-app-console` once from `complete-scalar/model.xml`, using the
recorded public generator, then read the generated application rules and
progressive entity/action/field Assist. Keep the generated domain library
unchanged. Include `types.cmake` from the application CMake after installing the
published Conan binaries with the Linux x86_64/Clang23/C++20/libstdc++11/Debug
profile. CMake Debug matches that ABI; `TEAQL_RUNTIME_MODE=release` selects an
installed runtime independently.

The application takes `PHASE FIXTURE DATABASE_PATH`. Use a new file database:

```sh
teaql_scalar_types scalars-seed fixture.json scalar.sqlite
python3 check_database.py scalar.sqlite fixture.json
teaql_scalar_types scalars-readback fixture.json scalar.sqlite
python3 -O check_database.py scalar.sqlite fixture.json
python3 test_checker.py scalar.sqlite fixture.json new-corruption-controls
```

These scalar-only phases pass with the published C++ 0.2.0 binaries. They retain
all 50 wire acceptance/rejection cases, 25 compile-time native carrier checks,
exact full JSON roundtrip, explicit writable-field audited create, new-process
readback and bounded SQLite identity parameter controls. Logical Integer has an
i64 native carrier with i32 semantic bounds. Time uses String but has a distinct
wire validator. In this evaluated model LargeText and both JSON fields are
nullable; a field's English name is not a nullable contract.

The strict checker covers all physical scalar columns, exact Decimal text and
value/scale, signed Long extremes, Float/Double, Unicode/newline text, Date,
nanosecond Time, epoch-millisecond DateTime, nested JSON, NULL, bootstrap,
versions and identity floors. Eight deliberately corrupted retained copies are
rejected with ordinary and optimized Python. The original database is read-only
for checking. The corruption helper registers a real independent Decimal CHECK
validator, not an unconditional bypass.

## Full gate remains separate

`seed` and `readback` are the full gate: they also require a native parent view
to admit its declared child, retain selected scalar data/runtime identity in
JSON presentation, and reject an unknown identity. They return nonzero on the
published package. The public failure remains recorded; scalar-only commands
must never be counted as full acceptance.

Two defects were exposed. Public Assist changes `_type_` to `Type`; producer
source `5f705b134d1879ddd4341ec9d445fd23fc6c05ae` repairs its spelling and identity
constant guidance (327 tests). Independently, public runtime hydration wraps
`_type_` in an opaque JSON Value; source correction
`a4e98490ce663bd5a47818fc5c35d67002e34e81` preserves it as native text. The same
final full consumer passes seed/readback with that separately installed source
candidate, using the unchanged public SDK and fixture. It is not a published
Conan package, even though its CMake version label remains 0.2.0.

The scalar phases also distinguish wire and SQL ranges. Full-width U64 ID
strings decode, but actual bounded SQLite queries reject INT64_MAX+1 and
UINT64_MAX. The generated Q adapter reports outer DataService Runtime with a
nested Graph category and preserves the provider bind cause; the read failure's
legacy display prefix says `graph write error`, not that a write occurred.
INT64_MAX binds successfully with an empty result. No custom-ID mutation or
other-provider support is inferred.

The dedicated receipt under `../evidence/2026-12-04-types/` binds each source,
model, fixture, public/source selection, actual binary identity, exact outputs,
independent SQL and failed assumptions. A build or a subset marker is not the
full gate. Source-qualified repair does not deploy the public generator or
publish a runtime package.
