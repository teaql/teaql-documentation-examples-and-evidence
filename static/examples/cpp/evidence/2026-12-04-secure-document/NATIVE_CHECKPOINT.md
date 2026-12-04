# C++ local Order document workflow — native checkpoint

This is dated execution evidence from 2026-12-04, not a whole-plan acceptance or
an optional secure-document module admission. No website deployment or runtime
publication occurred. Shared review remains 76/105 and other-language review
1/122 until the related reader pages are actually accepted.

The complete original Order 1.0.0 model was evaluated against the public service:
zero errors, one reviewed nullable-note warning, two UI suggestions. Public
`cpp-app-console` generation and markers passed with service version
20261203.115143 / CLI 2.0.14. Six entity/action and 17 used-field Assist requests
preceded implementation. Full diagnostics and commands remain in
`artifacts/cpp-alignment/secure-document/`. `model-review.md` records why the
terminal application retains the full model rather than deleting unused UI fields.

The consumer links the actual public Conan package, not a local source build:

- `teaql-cpp/0.2.0#3ce55b9c977b276de153c2bff21a06fa`, package
  `16047f709f7eae972ee947284295db7356e030a9`, package revision
  `70f89c0e6314d9891ff322131cf0e38a`.
- `sqlite3/3.53.2#d20c5ad5f1ceb2c0f37c575ee47d51e6`, package
  `559fc8ddd98e69475ec7de66a7140feccb592016`, package revision
  `d5ee8f31595abecc7328a6baaf6a203b`.
- Linux x86_64 / Clang 23.1.3 / Conan 2.35 / Debug-compatible package profile,
  `--build=never`; CMake selects `TEAQL_RUNTIME_MODE=release` with empty source.
  `public-package-sdk-identity.json` records the exact two-package graph and
  installed 338-file / six-archive identity. Thirteen generated SDK files are
  unchanged, independently fingerprinted before and after.

The public header authority is release source
[d0730d1](https://github.com/teaql/teaql-cpp/tree/d0730d124d4f3a0970e137df7eea25c63730c033).
Four reference/document/SQLite headers matched it byte for byte. The executable
behavior below is package evidence in its own right; it does not qualify an
unexecuted provider or infer which source commit produced a remote service.

## Observed local business behavior

The final application-owned adapter was compiled successfully and CTest passed
before execution. Its full workflow and a separately packaged portable harness
both passed; the repetition contributes no additional distinct case count.
`native-workflow-checkpoint.json` binds the final handwritten sources, runner and
receipts. The final portable run records:

| Scenario | Native commands | Observed scope |
| --- | ---: | --- |
| Business | 15 | Open, quantity edit/version 1→2, exact replay, stale rejection, read-only rejection, post-journal forced rollback, explicit child removal/version 2→3, removal replay, no-op without version advance, revoke/reject replay/restore |
| Boundaries | 37 | Wrong actor/root/environment, tag tamper, field and complete-membership checks, canonical Long strings and arithmetic overflow, expiration, retained/removed rotation keys, duplicate and escaped duplicate keys, malformed/deep JSON and invalid UTF-8 |
| Recovery/concurrency | 10 | Actual committed audit failure plus exact-command reconciliation, lost response after commit plus reconciliation, two real processes with one commit and one identical replay |

The adapter uses generated queries and typed audited saves for business data.
Its command journal is handwritten application SQL on the **same supplied native
SQLite connection and transaction**. It checks current actor/root/buyer permission
again on replay. A synthetic CLI principal is trusted host input; no real HTTP
or identity-provider authentication is demonstrated.

An independent read-only checker covers all seven tables, 46 columns, 13
physical business records, status constants, ID floors, ownership, storage
classes, timestamps, permissions, command authority, complete wire projections,
revision pairs and credential framing. Nine retained database states pass normal
and optimized Python. Forty-six column corruptions and one extra-table copy are
rejected in both modes: 18 positive and 94 negative executions, 112 total.
The real canonical Decimal UDF and collation are registered only to prepare
private corruption copies; no CHECK constraint is disabled. No original fixture,
assertion or historical receipt was weakened.

Raw tokens, 32-byte CSPRNG keys, document input/output, credential-bearing command
journals and every database/corruption copy remain under the task's mode-0700
`.alignment/private/secure-document/`; key/document files use 0600. They must
never enter the public example or evidence cohort. Public captures replace
credentials with hash/length/key ID and retain only synthetic business data.
`privacy-sdk-verification.json` records a private-secret/public-artifact scan.
A later publication scan must include the newly packaged portable receipts too.

## Retained failures and repair

- Initial callback compilation showed the public document ABI supplies const
  UserContext while generated execution requires mutable UserContext. The
  per-Context adapter now retains the original mutable execution instance and
  checks callback identity. It uses no const cast or emitted source edit.
- The first business accept timed out after 120 seconds: ordinary Q execution
  tried to obtain another lease while its transaction already held the same
  connection. The subprocess wrapper killed/reaped its child; no successful
  accept or native exit code is invented for that timeout. Transaction reads now
  use `scope.entity_data_service(...).fetch_entities<T>(...)`.
- The next compilation rejected consuming a purposed request with `intoQuery`.
  Assist's unpurposed conversion is now used before the explicit purpose-bearing
  runtime boundary. Original compiler diagnostics remain retained.
- Ordinary `Json::parse` folds duplicate object keys. A real duplicate quantity
  request was accepted and wrote data before the application boundary was fixed.
  That database and input remain private. The strict application walker now
  rejects decoded duplicate keys, depth >32 and >4096 nodes after syntax/UTF-8
  validation; full business and boundary runs were repeated successfully.
- The corruption helper first guessed a three-argument Decimal UDF; actual schema
  and public source require one. A subsequent helper used an invalid second
  ORDER BY ordinal on a one-column SELECT. Both failures are archived; the final
  112 checks run without either error or weakened assertions.
- One overly broad search for a handwritten JSON boundary also returned archived
  generated `sample_data.hpp` matches. This was a procedural scope failure,
  recorded in `discovery-scope-incident.json`; those matches were not used for API
  discovery. Subsequent searches name handwritten files, Assist, or framework
  source explicitly. No SDK file was edited or source fallback authorized.

## Remaining work and limits

The portable source is currently staged in this task's owned companion checkout
at `static/examples/cpp/order/secure-document`; it is not yet an immutable public
source lock. Its source must be published with reviewed extraction identity,
then replayed as a fresh guide reader before site tutorial acceptance. The new
website guide, shared Cookbook/status pages and semantic evidence gate remain
unfinished. Existing shared counts and old seven-language statuses remain intact.

Only quantity edits, explicit removal and a no-op were executed as business
changes here; nullable-note edits are implemented but not independently qualified
by this cohort. Complete projections are limited to ten live children; no child
creation, reorder, status/payment transition or arbitrary CRUD is provided.
The accepted result's `changed_entities` is an aggregate summary. The encrypted
token protects metadata, while the selected body and local journal remain
plaintext private application data. This is not protected-field encryption,
cloud/KMS qualification, crash/power-loss proof, cross-provider atomicity or
optional Blob/secure-document module support.

The registered 510 MiB consumer build is still needed for fresh reader work;
no build cleanup has yet been claimed. Preserve models, SDK, database fixtures,
private credentials, corruption copies and compact evidence. The native goal
remains active without a token budget; there is no external blocker.
