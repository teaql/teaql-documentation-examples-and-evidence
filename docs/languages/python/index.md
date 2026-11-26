---
title: Python Runtime Guide
description: Async generated TeaQL queries, context-only execution, audited saves, and SQL providers for Python.
sidebar_position: 3
---

# Python Runtime Guide

For AI-assisted development, use the generated Assist contracts with the
[TeaQL Agent Kit](https://github.com/teaql/teaql-agent-kit) Harness Engineering workflow.

The Python target generates models, typed Request classes, `Q` and `E` facades, relation loading,
aggregations and async persistence. Generated snake_case names come from centralized naming metadata;
templates never form plurals by appending `s`.

## Start here

Use this sequence for a Python service:

1. [Python Quick Start](/docs/languages/python-quick-start) — create the model, prepare an isolated
   package, initialize context, query and save.
2. [Python First Verification](/docs/languages/python-first-verification) — prove context-only async
   execution, real SQLite persistence, loaded state and governance failures.
3. [Python Business Scenarios](/docs/languages/python-scenarios) — use relations, native statistics,
   expressions and optimistic mutations.
4. [Python Customization](/docs/languages/python-customization) — install async providers, policy,
   validators and the two audit paths outside generated code.
5. [Python Debugging and Observability](./debugging) — capture safe SQL evidence and verify
   Query, Facet, Mutation, telemetry, audit, and tenant guards.

The runtime is [published on PyPI](https://pypi.org/project/teaql/), and the
generator exposes Python targets. Consult [Latest Versions](/docs/reference/latest-versions)
before choosing between a generated dependency and a newer package release.

## Evidence boundary

Use [Cross-language Conformance Status](/docs/reference/conformance-status) for
the committed capability/evidence snapshot. The provider table below records a
dated acceptance campaign; it does not turn package publication, source
presence, or one passing provider run into an open-ended support commitment.

## Context-only async execution

Every execution method has exactly one caller-supplied argument:

```python
orders = await (
    Q.customer_orders()
    .comment("Find orders awaiting review")
    .purpose("Prepare the authorized review queue")
    .execute_for_list(context)
)
```

The data service is injected while `UserContext` is initialized and resolved through its required
resources. Passing an old second `service` argument is invalid and raises Python's normal
`TypeError`. Missing context initialization fails closed.

Mutations follow the same context boundary:

```python
order = await order.audit_as("Approve reviewed order").save(context)
```

## Verified providers

| Database | Async driver observed in acceptance | Feature status |
|---|---|---|
| PostgreSQL | `asyncpg` 0.31.0 | PASS |
| MySQL | `aiomysql` 0.3.2 | PASS |
| SQLite | `aiosqlite` 0.22.1 | PASS |

The generated Feature passed dynamic filters, native aggregates, relation loading, exact Top-N,
tenant-scoped versioned saves, stale-version rejection and dual audit events on all three providers.

## Loaded values and expressions

The generated `E` facade distinguishes a field loaded with null from a field that was not selected.
This distinction is important for partial projections, fallbacks and list traversal. Regenerate and
run both compile and provider tests after changing projections or relations.

## Learn through an Order

Follow the [Order tutorial](/docs/languages/python-order-tutorial) for the retained
SQLite example: startup, complete reads, an audited quantity/total edit, bounded
pages and expected results. Use the [Order API usage guide](/docs/reference/order-api-usage)
for result shapes and the [native troubleshooting table](/docs/languages/python/debugging#order-troubleshooting)
for recovery. The [coverage matrix](/docs/reference/seven-language-doc-coverage)
keeps remaining writing and clean-machine packaging gaps visible. Existing runtime
pending-release and generator-deployment qualifications remain in place.
