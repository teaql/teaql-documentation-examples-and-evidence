---
title: Go Runtime Guide
description: Generated TeaQL domain APIs, UserContext execution, audited saves, and SQL providers for Go.
sidebar_position: 2
---

# Go Runtime Guide

For AI-assisted development, use the generated Assist contracts with the
[TeaQL Agent Kit](https://github.com/teaql/teaql-agent-kit) Harness Engineering workflow.

The Go target generates entity packages, typed Request builders, `Q` and `E` facades, relation
metadata, loaded-state expressions and graph persistence code. Generated public names use Go casing
while preserving Java Request semantics.

## Start here

Use this sequence for a new Go service:

1. [Go Quick Start](/docs/languages/go-quick-start) — model, generation layout, context assembly,
   first query and audited save.
2. [Go First Verification](/docs/languages/go-first-verification) — prove a real SQLite round trip,
   governance gates, SQL semantics and regeneration.
3. [Go Business Scenarios](/docs/languages/go-scenarios) — move into relations, aggregates,
   pagination and optimistic mutations.
4. [Go Customization](/docs/languages/go-customization) — add trusted policy, behavior, validation,
   audit sinks and providers without editing generated files.
5. [Go Debugging and Observability](./debugging) — capture safe SQL evidence and verify
   Query, Facet, Mutation, telemetry, audit, and tenant policy.

The Go runtime is published as
[`github.com/teaql/teaql-golang`](https://github.com/teaql/teaql-golang).
The [version table](/docs/reference/latest-versions) distinguishes its newest
tag from the generator-selected dependency. The Quick Start covers both paths.

## Evidence boundary

Use [Cross-language Conformance Status](/docs/reference/conformance-status) for
the committed capability/evidence snapshot. The provider table below is an
explicitly dated campaign and does not make the old tested tag the current
release or a permanent support commitment.

## Runtime shape

Queries execute with one `*runtime.UserContext`. Providers and trusted request metadata are installed
in that context; callers do not pass a second service or connection argument.

```go
orders, err := lib.Q.CustomerOrders().
    Comment("Find orders awaiting review").
    Purpose("Prepare the authorized review queue").
    ExecuteForList(context)
```

Execution requires both non-empty `Comment` and `Purpose`. They may appear in
either order and need not be adjacent; filters, selections, ordering, and
pagination may appear between them. Use model-aware Assist for the current
generated executable type.

Mutations require explicit audit intent:

```go
saved, err := order.AuditAs("Approve reviewed order").Save(context)
_ = saved
```

## Verified providers

The provider table is dated execution evidence from the earlier `v0.1.4`
acceptance campaign at commit `769358b`, not a fresh test of today's tag.

| Database | Driver observed in acceptance | Feature status |
|---|---|---|
| PostgreSQL | `github.com/lib/pq` 1.10.9 | PASS |
| MySQL | `github.com/go-sql-driver/mysql` 1.7.1 | PASS |
| SQLite | `github.com/mattn/go-sqlite3` 1.14.16 | PASS |

The Feature tests include root/parent/child filters, inclusive ranges, stable pagination, native
COUNT/SUM/GROUP BY, relation hydration, exact per-parent Top-N, optimistic locking and both runtime
audit paths.

## Generation review checklist

After changing a model, evaluate, regenerate, and request focused model-aware
Assist for changed APIs. Never construct a plural method name yourself. Keep
the generated library unchanged and run `go test ./...` against the selected
provider.

## Learn through an Order

Follow the [Order tutorial](/docs/languages/go-order-tutorial) for the retained
SQLite example: startup, complete reads, an audited quantity/total edit, bounded
pages and expected results. Use the [Order API usage guide](/docs/reference/order-api-usage)
for result shapes and the [native troubleshooting table](/docs/languages/go/debugging#order-troubleshooting)
for recovery. The [coverage matrix](/docs/reference/seven-language-doc-coverage)
keeps remaining writing and clean-machine packaging gaps visible. Existing runtime
pending-release and generator-deployment qualifications remain in place.
