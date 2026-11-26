---
title: C# and .NET Runtime Guide
description: Generated TeaQL Request APIs, UserContext execution, audited persistence, and ADO.NET providers.
sidebar_position: 4
---

# C# and .NET Runtime Guide

For AI-assisted development, use the generated Assist contracts with the
[TeaQL Agent Kit](https://github.com/teaql/teaql-agent-kit) Harness Engineering workflow.

The .NET target generates C# entities, Request builders, `Q` and expression APIs, relation metadata,
native aggregates and audited graph persistence. It uses ADO.NET providers while keeping query
semantics aligned with generated Java Requests.

## Start here

Use this sequence for a .NET service:

1. [.NET Quick Start](/docs/languages/dotnet-quick-start) — prepare the solution, generate the domain
   project, initialize context, query and save.
2. [.NET First Verification](/docs/languages/dotnet-first-verification) — prove real ADO.NET
   persistence, governance, optimistic locking, audit and SQL semantics.
3. [.NET Business Scenarios](/docs/languages/dotnet-scenarios) — implement relations, aggregates,
   stable pagination and provider-specific execution.
4. [.NET Customization](/docs/languages/dotnet-customization) — integrate dependency injection,
   policy, behavior, dynamic input validation, audit sinks and providers.
5. [.NET Debugging and Observability](./debugging) — capture safe SQL evidence and verify
   Query, Facet, Mutation, telemetry, audit, and tenant guards.

The runtime is [published on NuGet](https://www.nuget.org/packages/TeaQL.Core),
and the generator exposes .NET targets. Consult
[Latest Versions](/docs/reference/latest-versions) before choosing between a
generated dependency and a newer package release.

## Evidence boundary

Use [Cross-language Conformance Status](/docs/reference/conformance-status) for
the committed capability/evidence snapshot. The provider table below is dated
execution evidence, not a promise that every provider/runtime combination has
the same maintenance or support lifetime.

## Query and mutation boundary

Generated execution receives only `UserContext`; provider and data-service dependencies are resolved
from that context.

```csharp
var orders = await Q.CustomerOrders()
    .Comment("Find orders awaiting review")
    .Purpose("Prepare the authorized review queue")
    .ExecuteForListAsync(context);
```

There is no `(context, service)` compatibility overload. Both `Comment` and
`Purpose` must be non-empty before execution; either order is valid and they
need not be adjacent. Use model-aware Assist for the generated executable type.
Saving requires an audit reason:

```csharp
order = await order.AuditAs("Approve reviewed order").SaveAsync(context);
```

Use model-aware Assist for exact generated methods; casing and async suffixes
are part of the generated contract. Do not use generated library source as the
normal API-discovery path.

## Verified providers

| Database | Provider observed in acceptance | Feature status |
|---|---|---|
| PostgreSQL | Npgsql 10.0.3 | PASS |
| MySQL | MySqlConnector 2.6.1 | PASS |
| SQLite | Microsoft.Data.Sqlite 8.0.29 | PASS |
| SQL Server | Microsoft SQL Server provider | PASS |

SQL Server completed the same full Order Search Feature as the core three databases; it is not
classified as persistence-only. Builds should use `-p:UseSharedCompilation=false` in environments
where the Roslyn shared compiler can remain stuck.

## Learn through an Order

Follow the [Order tutorial](/docs/languages/dotnet-order-tutorial) for the retained
SQLite example: startup, complete reads, an audited quantity/total edit, bounded
pages and expected results. Use the [Order API usage guide](/docs/reference/order-api-usage)
for result shapes and the [native troubleshooting table](/docs/languages/dotnet/debugging#order-troubleshooting)
for recovery. The [coverage matrix](/docs/reference/seven-language-doc-coverage)
keeps remaining writing and clean-machine packaging gaps visible. Existing runtime
pending-release and generator-deployment qualifications remain in place.
