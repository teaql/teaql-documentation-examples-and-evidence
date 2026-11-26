---
title: Swift
description: Current TeaQL Swift runtime, generated API, and verification boundary.
---

# Swift

TeaQL Swift generates typed entities, requests, expressions, audited mutations, a passive
`GeneratedRuntimeModule.module`, and ten Assist categories. The currently verified database path is
SQLite. Query terminals take one `UserContext` parameter named `context`; `executeForList(context)`
returns `SmartList<Entity>`, while `save(context)` returns the persisted typed entity.

Start with the [Quick Start](/docs/languages/swift-quick-start), prove the real SQLite path with
[First Verification](/docs/languages/swift-first-verification), continue with
[Scenarios](/docs/languages/swift-scenarios), and keep application-owned wiring in
[Customization](/docs/languages/swift-customization). For AI-assisted work, use the
[TeaQL Agent Kit](https://github.com/teaql/teaql-agent-kit) harness with the generated Assist files.
Use [Swift Debugging and Observability](./debugging) to capture safe SQL evidence
and verify staged relations, analytics, audited saves, telemetry, and tenant guards.

Runtime Module installation is passive. Call schema reconciliation explicitly; telemetry remains
optional and uses a no-op implementation unless the application installs OpenTelemetry support.

## Evidence boundary

Use [Latest Versions](/docs/reference/latest-versions) for the current tag and
generator-selected dependency. Use
[Cross-language Conformance Status](/docs/reference/conformance-status) for the
committed capability/evidence snapshot. SQLite is the verified provider path
described by this guide; neither a generated target nor a published tag alone
asserts broader provider or support coverage.

## Learn through an Order

Follow the [Order tutorial](/docs/languages/swift-order-tutorial) for the retained
SQLite example: startup, complete reads, an audited quantity/total edit, bounded
pages and expected results. Use the [Order API usage guide](/docs/reference/order-api-usage)
for result shapes and the [native troubleshooting table](/docs/languages/swift/debugging#order-troubleshooting)
for recovery. The [coverage matrix](/docs/reference/seven-language-doc-coverage)
keeps remaining writing and clean-machine packaging gaps visible. Existing runtime
pending-release and generator-deployment qualifications remain in place.
