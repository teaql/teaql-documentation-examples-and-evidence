---
title: Reference
description: Authoritative lookup entry points for TeaQL commands, configuration, diagnostics, compatibility, and generated contracts.
---

# Reference

Reference pages answer exact lookup questions. They do not replace getting
started guides, modeling explanations, or production recipes.

## Verification Status

Every non-index Reference page declares one of these evidence states in
machine-readable front matter:

- **Verified:** checked against a named command, source, generated workspace, or
  runtime document.
- **Version-sensitive:** valid only for the version stated on the page.
- **Provisional:** useful current evidence, but not yet a complete contract.
- **Unverified:** retained only as a gap; do not automate against it.
- **Historical:** immutable evidence from a dated campaign; not present-day
  release or capability status.

A short page is preferable to a comprehensive-looking page built from guessed
defaults or method names.

## Lookup Map

| Need | Reference |
|---|---|
| Canonical TeaQL terms for developers and AI coding agents | [TeaQL Glossary](/docs/reference/glossary) |
| Seven-language reader-task coverage and remaining writing gaps | [Documentation Coverage](./seven-language-doc-coverage) |
| Order Q/E, relation, mutation, paging and result-carrier lookup | [Order API Usage](./order-api-usage) |
| Java, Rust, TypeScript, Swift, Python, .NET, and Go runtime selection | [Language Support Overview](/docs/languages/overview) |
| Current generator and seven-runtime package versions | [Latest Versions](/docs/reference/latest-versions) |
| Seven-runtime semantic, workspace, and TFP alignment | [Cross-language Conformance Status](/docs/reference/conformance-status) |
| Cargo and Maven command entry points | [Client Tools](/docs/reference/client-tools-cheat-sheet) |
| Runtime configuration | [Configuration Properties](/docs/reference/config-properties) |
| Rust environment settings | [Environment Variables](/docs/reference/environment-variables) |
| Evaluation and runtime failures | [Reading Markdown Reports](/docs/reference/reading-markdown-reports) and [Diagnostics Catalog](/docs/reference/error-codes) |
| Symptom-oriented recovery paths | [Troubleshooting Index](/docs/reference/troubleshooting-index) |
| SQL evidence, audit, telemetry, and tenant-policy release gate | [Debugging and Governance Checklist](/docs/reference/debugging-checklist) |
| Local/Redis cache, Local/Remote Lock, Nacos, Consul, health, metrics, and lifecycle | [Runtime Infrastructure](/docs/core/core-concepts/runtime-infrastructure) |
| Java, Rust, generator, and provider alignment | [Compatibility Matrix](/docs/reference/compatibility-matrix) |
| Dated stack-specific compatibility evidence | [Java Compatibility Archive](/docs/reference/java-compatibility), [Rust Compatibility Archive](/docs/reference/rust-compatibility), and [Database Provider Compatibility](/docs/reference/provider-compatibility) |
| Generated, runtime, and extension API boundaries | [Java API Map](/docs/reference/java-api-map) and [Rust API Map](/docs/reference/rust-api-map) |
| Persistence ID range, storage, and transport rules | [Portable Entity ID Range](/docs/reference/entity-id-range) |
| Version meaning, support status, upgrade process, and breaking changes | [Version Policy](/docs/reference/version-policy), [Support Lifecycle](/docs/reference/support-lifecycle), [Upgrade Guide](/docs/reference/upgrade-guide), and [Migration Notes](/docs/reference/migration-notes) |
| Release history and publication requirements | [Changelog](/docs/reference/changelog) and [Release Notes](/docs/reference/release-notes) |
| Documentation ownership and verification rules | [Documentation Maintenance](/docs/reference/documentation-maintenance) |
| Reproducible checks and dated results | [Verification Evidence Archive](/docs/reference/verification-evidence) |
| Runnable fixtures, illustrative scenarios, and historical reports | [Examples and Evidence Index](/docs/reference/examples-and-evidence) |
| KSML terms and validation rules | [KSML Vocabulary](/docs/reference/ksml-vocabulary) |
| Java and Rust agent tool boundaries | [Java Sandbox](/docs/reference/agent-tool-sandbox-java) and [Rust Sandbox](/docs/reference/agent-tool-sandbox-rust) |

## Required Metadata

Every non-index Reference page must declare:

| Field | Meaning |
|---|---|
| Verification status | `verified`, `version-sensitive`, `provisional`, `unverified`, or `historical`. |
| Authority | Command, source, generated artifact, or maintained runtime page used as evidence. |
| Verified version | Version or evidence boundary most recently checked; an explicit gap is preferable to an invented value. |
| Owner | Maintainer role accountable for review. |
| Update trigger | Product change that requires the page to be reviewed. |

Pages should also explain their scope and repeatable verification method in
reader-facing content when those details affect adoption.

## Reference Maintenance Rule

When behavior differs from a page:

1. Preserve the exact command, error, version, and generated output.
2. Determine whether the installed tool or the page is stale.
3. Update the page from authoritative evidence.
4. Do not make generated source match the documentation by hand.
