---
title: Rust Compatibility Evidence — July 2026
description: Archived evidence for the verified July 2026 TeaQL Rust generator, runtime, toolchain, target-layout, and SQLite combination.
verification_status: historical
verified_version: historical-generator-20260710.110004-teaql-rs-4.1.1-cargo-teaql-2.0.8
authority: historical-live-rust-generation-generated-manifests-and-clean-sqlite-golden-path
owner: rust-runtime-generator-and-release-maintainers
update_trigger: rust-generator-runtime-client-toolchain-target-layout-or-provider-change
---

# Rust Compatibility Evidence — July 2026

This archive separates the Rust combination executed in July 2026 from
combinations that were only documented or discoverable at that time. Use
[Latest Versions](/docs/reference/latest-versions/) for current coordinates and
[Cross-language Conformance Status](/docs/reference/conformance-status/) for current committed
capability evidence.

## Verified Combination

| Layer | Verified value | Evidence | Conclusion |
|---|---|---|---|
| Generator Server | `20260710.110004` | Official endpoint and live generation | Generation baseline for this archived campaign. |
| Cargo client | `2.0.8` | Installed help/source and live service calls | `services`, `evaluate`, and dynamic targets verified. |
| Targets | `rust-lib-core`, `rust-app-console` | Live generation | Both generated and passed `cargo test`. |
| Runtime/provider | TeaQL `4.1.1`, SQLite provider `4.1.1` | Generated manifests and clean tests | Executed combination. |
| SQLite driver | `rusqlite 0.32` with bundled SQLite | Generated manifest | Executed provider dependency. |
| Rust edition | 2021 | Generated manifests | Generated language edition. |
| Toolchain used | nightly Rust/Cargo `1.99.0` | Golden Path build output | Tested toolchain only; not MSRV evidence. |

The console started with SQLite, and an intent-declared query plus audited
mutation succeeded. A model change adding `email` and audit masking regenerated
the expected APIs/metadata and passed tests without TeaQL dependency drift.

## Target Layout Contract

The generated console manifest depends on `../rust-lib-core/lib`. Generate the
two outputs as siblings:

```text
generated/
  rust-lib-core/
    lib/Cargo.toml
  rust-app-console/
    Cargo.toml
```

The console also contains its own generated `lib/`, but that copy does not
replace the sibling path dependency in the observed manifest.

## Known Boundaries

- The minimum supported Rust version is undefined; a nightly build is not an
  MSRV statement.
- Generated `sample_data.rs` contains two queries with `purpose` but no
  `comment`; do not copy that template defect into handwritten code.
- The verified model seeds its domain-root candidate. Creating another root
  caused a SQLite primary-key conflict; reuse the seeded root according to
  model semantics.
- PostgreSQL, MySQL, Meilisearch, and memory paths do not have equivalent clean
  versioned evidence in this repository.

## Upgrade or Adoption Check

1. Verify `cargo teaql --version` and query `services`.
2. Evaluate before generation; read the Markdown report completely.
3. Generate both targets into clean sibling directories.
4. Record generated `Cargo.toml`/`Cargo.lock`, edition, runtime, provider, and
   database-driver versions.
5. Run tests for both targets with the selected toolchain.
6. Start the application against a disposable database.
7. Execute one intent-declared query and one audited mutation.
8. Regenerate after a one-field model change and inspect API/audit metadata.
9. Repeat provider-specific transaction, schema, time, text, and ID tests.

Related pages:

- [Compatibility Matrix](/docs/reference/compatibility-matrix)
- [Rust API Map](/docs/reference/rust-api-map)
- [Rust Data Providers](/docs/rust/database-providers)
- [Verification Evidence](/docs/reference/verification-evidence)
