---
title: Cookbook
sidebar_position: 1
description: Task-oriented recipes for generated TeaQL APIs, Java services, runtime providers, and AI-native usage.
---

# Cookbook

The cookbook collects practical tasks and points each one to the best existing TeaQL docs. It is intentionally more task-oriented than a reference manual.

## Recipe Verification Status

The status describes maintained evidence for the exact recipe, not whether the
underlying TeaQL feature or provider exists.

| Recipe | Current evidence | Remaining verification |
|---|---|---|
| [Open, Edit, and Submit a Protected Order Document](/docs/cookbook/secure-document-references/) | Java/SQLite terminal example executed: open, edit, replay, conflict, removal, current permission and transaction rollback. | Generated APIs, HTTP integration and production key/auth configuration. |
| [Upload, Save, and Read Attachments](/docs/cookbook/blob-references/) | Java source-preview terminal example executed with PostgreSQL/File storage, two fields, download, replacement and clear. | Generated-model and HTTP endpoint integration, production policy and maintenance scheduling. |
| [Audit-Ready Mutation](/docs/cookbook/audit-ready-mutation) | Seven-runtime conformance retains mandatory audit intent, audited mutation, conflict, and dual-audit-path evidence. | Exact provider transaction/rollback, sink durability, and application masking assertions. |
| [Multi-Tenant Query Boundary](/docs/cookbook/multi-tenant-query) | Seven runtime composition boundaries and current policy hook depth were source-audited on 2026-09-28. | Application isolation tests across every read, analytic, mutation, background-job, and federation path. |
| [Switch Database Provider](/docs/cookbook/switch-database-provider) | Rust SQLite `4.1.1` baseline executed; provider inventory reviewed. | An actual provider-to-provider migration and all non-SQLite combinations. |
| [Paginated Business Query](/docs/cookbook/paginated-query) | Java request shape and intent order reviewed. | Current generated-workspace execution, boundary pages, stable ordering, and tenant scope. |
| [Association Loading](/docs/cookbook/association-loading) | Java selection shape and intent order reviewed; relation names are illustrative. | SQL/query-count evidence and nested scope tests in a current generated workspace. |
| [Statistics Query](/docs/cookbook/statistics-query) | Java aggregation shape and intent order reviewed. | Provider-backed totals, grouping/null behavior, numeric types, and execution plan. |
| [Dynamic JSON Query](/docs/cookbook/dynamic-json-query) | Java parser and generated request shape reviewed. | Allowlist, tenant-isolation, resource-limit, chain-path, and provider-backed integration tests. |
| [Configure a Custom ID Generator](/docs/cookbook/custom-id-generator) | Java `1.525-RELEASE` JAR and Rust `4.1.1` source contracts reviewed; generated Rust SQLite registration observed. | Custom strategy, Java persistence, multi-node collision, retry, restart, and failover tests. |
| [Configure Read/Write Splitting](/docs/cookbook/read-write-splitting) | Java `1.525-RELEASE` registry and executor contracts reviewed. | Distinct primary/replica topology, lag, transaction, failover, and tenant-route integration tests. |
| [Sensitive Field Handling](/docs/cookbook/sensitive-field-handling) | Evaluator finding and regenerated `audit_mask_fields` metadata verified. | Runtime safe-sink, response, debug/raw-log, export, and error-path assertions. |
| [MemoryRepository Tests](/docs/cookbook/memory-provider-tests) | Runtime/provider boundary reviewed; no parity claim. | Current generated memory test plus explicit comparison with SQLite/provider tests. |
| [Debug Generated Code Safely](/docs/cookbook/debug-generated-code) | Procedure applied to the recorded Java blockers and Rust generated-workspace findings. | Repeat for each newly reproduced failure and preserve its report/evidence. |
| [Debugging, Audit, and Observability](/docs/core/core-concepts/debugging-observability) | Seven generated Debug/Runtime Customization Assist baselines and runtime source were audited on 2026-09-28; site contracts and build pass. | Re-run the checklist for the exact generated runtime/provider/application combination. |
| [Cache, Lock, and Cloud Runtime Infrastructure](/docs/core/core-concepts/runtime-infrastructure) | Local cache/lock conformance, Redis adapters, Nacos/Consul clients, and current cloud lifecycle source were audited on 2026-09-28. | Run the checklist against the exact live Redis/registry topology and retain owner-safe release/readiness evidence. |
| [Internal Team Mode](/docs/cookbook/team/internal-team-mode) | Organizational responsibility model reviewed; no team-performance study. | Validate roles, generated API boundaries, and delivery outcomes in an actual project. |
| [Distributed Delivery Mode](/docs/cookbook/team/distributed-delivery-mode) | Organizational responsibility model reviewed; no distributed-delivery study. | Validate ownership, review gates, API boundaries, and delivery outcomes in an actual project. |

The dated commands and component versions live in
[Verification Evidence](/docs/reference/verification-evidence). “Reviewed” is
not equivalent to “executed” or “supported.” The shorter task pointers below
are discovery aids; follow their linked compatibility and verification pages
before production adoption.

## Task Recipes

- [Open, Edit, and Submit a Protected Order Document](/docs/cookbook/secure-document-references/)
- [Upload, Save, and Read Attachments with Blob](/docs/cookbook/blob-references/)
- [Audit-Ready Mutation](/docs/cookbook/audit-ready-mutation)
- [Multi-Tenant Query Boundary](/docs/cookbook/multi-tenant-query)
- [Switch Database Provider](/docs/cookbook/switch-database-provider)
- [Paginated Business Query](/docs/cookbook/paginated-query)
- [Association Loading Without N+1 Queries](/docs/cookbook/association-loading)
- [Statistics Query](/docs/cookbook/statistics-query)
- [Dynamic JSON Query](/docs/cookbook/dynamic-json-query)
- [Configure a Custom ID Generator](/docs/cookbook/custom-id-generator)
- [Configure Read/Write Splitting](/docs/cookbook/read-write-splitting)
- [Sensitive Field Handling](/docs/cookbook/sensitive-field-handling)
- [Test with MemoryRepository](/docs/cookbook/memory-provider-tests)
- [Debug Generated Code Safely](/docs/cookbook/debug-generated-code)
- [Debug Query, Mutation, Audit, Telemetry, and Tenant Policy](/docs/core/core-concepts/debugging-observability)
- [Use Cache, Lock, Nacos, Consul, Health, and Graceful Shutdown](/docs/core/core-concepts/runtime-infrastructure)

## Build an Order List Page

Use nested selection, filtering, pagination, and count/statistics in one generated query expression.

Start with:

- [TeaQL query quick guide](/docs/java/query-api/teaql-quick-guide-query)
- [Code-level comparison](/docs/java/spring-boot/code-level-comparison)

## Count Orders by Status

Use generated count and group-by methods:

```java
Q.orders().count()
    .groupByOrderStatus()
    .comment("Query orders").purpose("Load data")
    .executeForList(ctx);
```

Read:

- [TeaQL query quick guide](/docs/java/query-api/teaql-quick-guide-query)

## Load Top 3 Items for Each Order

Use nested list selection with limit:

```java
Q.ordersWithId()
    .selectLineItemList(
        Q.lineItemsWithId()
            .selectImageURL()
            .limit(3)
    );
```

Read:

- [TeaQL query quick guide](/docs/java/query-api/teaql-quick-guide-query)

## Query Objects That Have Children

Use generated list-existence methods when available, such as `hasOrders()`.

Read:

- [TeaQL query quick guide](/docs/java/query-api/teaql-quick-guide-query)

## Query Objects That Have No Children

Use generated negative list-existence methods when available, or wrap the reusable business constraint in a query util method.

Read:

- [TeaQL query quick guide](/docs/java/query-api/teaql-quick-guide-query)

## Generate Dashboard Statistics

Use `count`, `sum`, `avg`, `min`, `max`, and `groupBy` methods generated from the domain model.

Read:

- [TeaQL query quick guide](/docs/java/query-api/teaql-quick-guide-query)

## Add Transaction Support

Keep transaction boundaries in the service/runtime layer rather than scattering them through controllers.

Read:

- [Spring Boot practice](/docs/java/spring-boot/practice-with-spring-boot-cloud)
- [UserContext runtime boundary](/docs/java/runtime/user-context)

## Add Cache Support

Put cache behavior behind runtime/context customization.

Read:

- [Cache customization](/docs/java/runtime/cache-customization)

## Use TeaQL with PostgreSQL

For Java data-service concepts, start with:

- [KSML data service config](/docs/core/modeling/data-service-supported)

For Rust providers, use:

- [Rust database providers](/docs/rust/database-providers)

## Use TeaQL with MySQL

For Java multi-database notes, start with:

- [Switching among databases](/docs/java/spring-boot/switching-among-databases)
- [KSML data service config](/docs/core/modeling/data-service-supported)

For Rust providers, use:

- [Rust database providers](/docs/rust/database-providers)

## Use TeaQL with SQLite

The maintained Rust Golden Path executes `teaql-provider-sqlite` `4.1.1` with
`rusqlite 0.32`. Qualify concurrency, transaction, database-version, and
deployment requirements separately. Older SQLx/rusqlite provider names in
historical content are not current crate names.

Read:

- [Rust database providers](/docs/rust/database-providers)
- [Database provider compatibility](/docs/reference/provider-compatibility)

## Use MemoryRepository for Tests

Evaluate MemoryRepository for fast no-database tests, while retaining a
provider-backed test layer. The current Golden Path does not establish parity
between memory and SQL execution.

Read:

- [Rust database providers](/docs/rust/database-providers)

## Use TeaQL as Agent Memory

Use generated business APIs to keep agent memory structured, queryable, and provider-backed.

Read:

- [Using TeaQL with AI coding tools](/docs/agent/using-teaql-with-ai-coding-tools)
- [Rust database providers](/docs/rust/database-providers)
