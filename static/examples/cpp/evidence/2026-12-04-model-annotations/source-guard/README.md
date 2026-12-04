# C++ unsupported encryption annotation guard

This task-branch correction is not deployed to the public generator and does not implement encrypted fields. Public build `20261203.115143` accepts the complete School models containing `_hard_encrypt="address"` or `_soft_encrypt="address"` and emits the same 13 SDK files as the ordinary-field baseline. That is not an encryption qualification. The website companion cohort retains those complete input models and outputs separately.

The C++ emitter now rejects nonblank legacy encryption annotations before configuration binding or file emission. Entity metadata is checked through the parsed model. Root underscore metadata is not retained there, so the source-aware production handoff is checked against the original uploaded XML too. The extra parse disables DOCTYPE, external entities and external schema/DTD access; malformed input produces a generic error without payload diagnostics. Existing UI hints and concrete audit-presentation metadata remain accepted.

The first regression run failed three of four tests on the unchanged producer. The first guard fixed entity rejection but still failed the root case. Matching the production source-bundle handoff repaired that case. Five final tests also cover both root annotation names and denial of an external-entity input without stderr payload. All 333 C++ producer regressions passed, with no skips. The initial offline build preparation failed because the task-owned Maven cache lacked a plugin; it did not execute tests. Exact commands, statuses and source hashes are in `receipt.json`.

Run from the repository root with Maven 3.9.11 and a Java >=17 toolchain:

```bash
mvn -B -pl generator -am -Dtest=Cpp* -Dsurefire.failIfNoSpecifiedTests=false test
```

The captured run used Java 25.0.2, source release 17, and a task-owned Maven artifact cache. No generated domain implementation was read for API discovery or edited. No runtime package or service was published.
