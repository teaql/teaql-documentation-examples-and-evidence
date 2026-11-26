---
title: Rust Runtime Guide
description: The standard TeaQL Rust journey from generation through verification, scenarios, and runtime customization.
---

# Rust Runtime Guide

Rust is a Tier 1 TeaQL runtime for native services, explicit provider
composition, and small deployable artifacts. It implements the same generated
Q, E, Mutation, context, audit, Checker/Fix, Runtime Module, and explicit Ensure
Schema contract as the other six runtimes.

## Start here

1. [Rust Quick Start](/docs/languages/rust-quick-start) — evaluate a model and generate the current Rust workspace.
2. [Rust First Verification](/docs/languages/rust-first-verification) — verify build, SQLite execution, intent, audit, and regeneration.
3. [Rust Business Scenarios](/docs/languages/rust-scenarios) — move from expressions and transactions to provider-backed application flows.
4. [Rust Customization](/docs/languages/rust-customization) — compose context, providers, policy, telemetry, and deployment boundaries.
5. [Rust Debugging and Observability](./debugging) — inspect safe SQL evidence, traces, mutation audit, telemetry, and tenant policy.

The detailed [Rust Runtime Overview](/docs/rust/overview) explains crate and
provider architecture. Use [Latest Versions](/docs/reference/latest-versions)
for coordinates and
[Cross-language Conformance Status](/docs/reference/conformance-status) for
shared capability evidence.

## Evidence boundary

Rust has dated native and provider evidence, but release discovery, generated
dependency selection, capability evidence, and support lifecycle are different
claims. Use the [Verification Evidence archive](/docs/reference/verification-evidence)
for older campaigns and re-run the First Verification against the generated
workspace and provider combination you intend to ship.

## Learn through an Order

Follow the [Order tutorial](/docs/languages/rust-order-tutorial#prepare) to download
the first-flow source package, build with Rust 1.97.1 and locked public TeaQL
5.0.7 crates, initialize SQLite and complete the first read/edit/readback.
Later page/advanced recipes keep their workspace and pending-release requirements. Use the [Order API usage guide](/docs/reference/order-api-usage)
for result shapes and the [native troubleshooting table](/docs/languages/rust/debugging#order-troubleshooting)
for recovery. The [coverage matrix](/docs/reference/seven-language-doc-coverage)
keeps remaining writing and clean-machine packaging gaps visible. Existing runtime
pending-release and generator-deployment qualifications remain in place.

## Understand partial entity loading

Read [Rust ORM partial loading: SQL NULL vs NotLoaded](/blog/rust-option-is-not-enough-for-partial-entities)
for the query-completeness problem, then use the native tutorial and debugging
path above. For query authoring, compare [generated APIs with handwritten SQL](/blog/generated-query-apis-vs-handwritten-sql).
