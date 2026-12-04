# Native School audit privacy fixture

This is a complete School-model derivative, not a replacement for the original
five-school oracle. Version 1.0.1 retains its root, constants, fields and relations,
adds nullable `contact_hint` and typed `audit_payload`, and declares all three
synthetic sensitive fields in `_audit_mask_fields`. The sibling 1.0.2 model adds
`_audit_value_max_len="4"`; its handwritten application differs only in the
expected safe presentation. Neither changes generated implementation.

Use the website's C++ Audit Privacy guide for model evaluation, progressive
Assist, generation and the published Conan/CMake setup. After compiling the
application entry from this directory:

```sh
python3 verify.py /absolute/path/to/workspace/build/cpp_app_console/teaql_console /absolute/new/output
```

The output must not already exist. The verifier executes eight environment/sink
cohorts, each with seed, credential edit, clear-to-NULL and three separate-process
readbacks. It checks every SQLite column with ordinary and optimized Python,
requires readback to preserve database bytes, compares JSON/human operation
coverage and retains 87 damaged database copies with 174 rejection checks.
The independent Decimal validator preserves TeaQL's actual numeric CHECK rather
than bypassing it. All credentials and addresses are synthetic test markers.

`seed` explicitly initializes schema before installing the custom safe sink.
Later processes configure the existing database and bind the trusted Platform
root without schema reconciliation. Queries are bounded and have intent; saves
carry a reason. The console's custom sink deliberately prints safe-field details
to make the acknowledgement boundary observable. Ordinary Context RuntimeLogger
output follows a separate privacy projection. Do not use this diagnostic console
as a production response handler.

Masking and truncation change presentation, not stored values or authorization.
Nested typed JSON credentials in either the old or new value remain REDACTED,
including when the new SQL value is NULL. The string-only helper does not parse
opaque JSON text. A direct absent helper input is not the typed `Null` display
of a loaded SQL NULL. The model-level length limit is separate from helper-only
boundary checks; the sibling model verifies the binding through real Save.

The retained receipts identify public C++ 0.2.0, public generator build
20261203.115143, Linux x86_64 Clang23/C++20/libstdc++11 Debug, SQLite 3.53.2 and
exact Conan recipe/package revisions. Oracle Python/SQLite versions are separate.
One reviewed evaluator warning about the generic nullable contact fixture remains.
No other runtime, provider, host, response/export path or failure sink is admitted
by these receipts. Initial failed caller code, diagnostics and committed data are
preserved independently; a retry is not evidence that a prior write rolled back.
