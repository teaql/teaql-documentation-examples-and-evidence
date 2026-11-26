---
title: Troubleshooting Index
description: Find TeaQL diagnostic guidance by visible symptom, stack, and failing stage.
verification_status: version-sensitive
verified_version: diagnostic-index-and-retained-order-review-2026-10-28
authority: diagnostics-catalog-retained-order-receipts-and-maintained-language-troubleshooting-pages
owner: generator-runtime-provider-and-reference-maintainers
update_trigger: diagnostic-message-failure-stage-toolchain-or-recovery-change
---

# Troubleshooting Index

Start with the visible symptom and preserve the first complete error. Do not
patch generated source merely because a compiler points at it.

For an Order failure, choose the language table first:
[Java](/docs/languages/java/debugging#order-troubleshooting),
[Rust](/docs/languages/rust/debugging#order-troubleshooting),
[TypeScript](/docs/languages/typescript/debugging#order-troubleshooting),
[Python](/docs/languages/python/debugging#order-troubleshooting),
[Go](/docs/languages/go/debugging#order-troubleshooting),
[C# / .NET](/docs/languages/dotnet/debugging#order-troubleshooting) or
[Swift](/docs/languages/swift/debugging#order-troubleshooting).
Each linked authority keeps its recorded version and release qualification.
This index is a navigation review, not a new runtime compatibility claim.

## By Failing Stage

| Stage or symptom | Start here |
|---|---|
| Model evaluation or generation report | [Reading Markdown Reports](/docs/reference/reading-markdown-reports), [Troubleshoot First Run](/docs/core/getting-started/troubleshoot-first-run), and [Diagnostics Catalog](/docs/reference/error-codes) |
| Order null/NotLoaded, full relation or result-carrier mismatch | [Order API Usage](/docs/reference/order-api-usage/#loaded-state) and the selected native troubleshooting table above |
| Order stale write, native COMMIT failure or resource cleanup | [Order failure diagnosis](/docs/reference/order-api-usage/#diagnosis); preserve native errors and the existing pending-release qualifications |
| Missing generated method | [Troubleshoot First Run](/docs/core/getting-started/troubleshoot-first-run) |
| Missing query purpose/comment or mutation audit | [Diagnostics Catalog](/docs/reference/error-codes) |
| Java generated-code debugging | [Debugging Generated Code](/docs/java/troubleshooting/debugging-generated-code) |
| Java SQL/logging behavior | [Debugging and Logging](/docs/java/spring-boot/debugging-logging) |
| Java slow requests | [Profiling](/docs/java/troubleshooting/profiling) |
| Java memory or connection pressure | [OOM and Connection Leaks](/docs/java/troubleshooting/oom-and-connection-leaks) |
| Rust type inference | [Type Inference Errors](/docs/rust/troubleshooting/type-inference-errors) |
| Rust logging/tracing gaps | [Observability and Tracing](/docs/rust/troubleshooting/observability-tracing) |
| Rust concurrency or deadlock | [Concurrency and Deadlocks](/docs/rust/troubleshooting/concurrency-deadlocks) |
| Version/provider migration | [Upgrade Guide](/docs/reference/upgrade-guide) and [Migration Notes](/docs/reference/migration-notes) |

## Minimum Diagnostic Record

Before escalating, collect:

- exact command and working directory;
- complete Markdown report or first error;
- model revision;
- generator/client and runtime versions;
- selected language toolchain, framework, driver and provider versions;
- relevant scoped Assist signatures and application call site;
- whether the retained example/receipt already explains the same failure;
- the smallest unsupported operation, only if a new reproduction is needed.

## Fix Order

Prefer fixes in this order:

1. Source model.
2. Generator/client configuration and version alignment.
3. Handwritten application or extension code.
4. Runtime/provider configuration.
5. Framework or environment.

Use generated manifests, scoped Assist and compiler diagnostics to identify the
right API. Do not search generated domain-library source for method discovery
or patch it as the first response to a failure. Regenerate when the model or
generation step needs correction; an editorial gap does not require regeneration.
