---
slug: /rust/positioning/dataops-analytics
title: "Topic 5: Data Ops & Analytics"
sidebar_position: 7
description: Discover how TeaQL breaks the boundary between OLTP and data, paving the way for real-time analytics through schema governance, facet aggregation, and CDC interfaces.
---

# Data Ops & Analytics: Unlocking the Hidden Value of Runtime Data

A massive divide traditionally exists between software engineering and data engineering. Application code is usually only responsible for throwing data into the database, while subsequent tasks like data quality validation, schema drift detection, and real-time dashboard analytics are delegated to heavy offline ETL data pipelines or specialized CDC (Change Data Capture) tools like Debezium.

As a next-generation data runtime, TeaQL shifts many traditionally offline data analysis tasks into the application layer, **enforcing quality control and preliminary dimension reduction right at the source of data generation and flow**.

*(Note: Some advanced governance features are already implemented in the Java version and are being progressively ported to the Rust version's roadmap.)*

## 1. Schema Metadata and Startup Behavior

In fast-iterating microservice architectures, discrepancies between the entity structure in code and the actual database table structure often occur, causing catastrophic failures.

Generated runtimes contain entity metadata and a provider schema executor. This
can support startup schema checks or changes, but behavior is provider- and
version-specific. The current generated Rust runtime parses `_verify`,
`_dryrun`, and `_execute` yet calls `ensure_schema()` for all three branches.
Do not describe `_dryrun` as non-mutating, or schema handling as self-healing,
until the generated implementation is fixed and tested on a disposable database.

Generated projects may also include initial sample/graph data. Seeding semantics,
idempotency, root uniqueness, transaction behavior, and production suitability
must be inspected in the generated workspace. In the maintained SQLite probe,
the generated root was already seeded and a second root conflicted on its ID.

Keep explicit migration review, backups, rollback, and DBA approval where the
deployment requires them. See
[Environment Variables](/docs/reference/environment-variables) and
[Database Provider Compatibility](/docs/reference/provider-compatibility).

## 2. Facet: Dimension Reduction for Dashboards

When developing backend dashboards, it is common to display the active user list while simultaneously displaying aggregate data like "user count distribution by membership level" or "daily active trends over the past seven days".

To achieve this traditionally, developers must issue multiple queries: one `SELECT *` to fetch details, and several `SELECT COUNT(*) ... GROUP BY` queries to gather statistics.

Generated request APIs may expose SmartList/facet operations. Exact facet,
entity, aggregate, result-access, and terminal methods depend on the generated
model. The following is model-shape pseudocode:

```text
// A single query retrieves both the detail list and aggregate facets
let active_users = Q::users()
    .with_status_eq("ACTIVE")
    // Facet: Count distribution by user level
    .facet_by_level_as(
        "level_distribution", 
        Q::user_level().count_users()
    )
    .comment("Query active users and membership-level facets")
    .purpose("Render the active-user dashboard")
    .execute_for_smart_list(&context).await?;

// The detail list itself
println!("Returned {} user records", active_users.items().len());

// The accompanying aggregated side-profile (Facet)
let distribution = active_users.facets().get("level_distribution");
// [ {"VIP": 120}, {"Normal": 800} ]
```

This pattern can reduce application-side statistics plumbing and database
round trips. Measure the generated query and provider execution plan for the
actual workload.

## 3. Toward Zero-ETL: Runtime CDC Event Streaming

With the popularity of real-time analytics, synchronizing business changes to analytical databases like ClickHouse or Doris in sub-seconds is now a standard requirement.

TeaQL entity mutations can emit structured runtime events containing changed
fields and business intent. These events can support application integration,
but they are not automatically equivalent to a complete database CDC stream:
out-of-band writes, sink failures, ordering, delivery guarantees, replay, and
backfill must be designed explicitly.

Future event-sink integrations may reduce infrastructure for some application
event-streaming cases. The following interface is conceptual and is not a
released API contract:

```text
// Concept Demo: Stream precise events directly to Kafka without deploying external listeners
#[async_trait]
impl EntityEventSink for RealtimeDataWarehouseSink {
    async fn on_updated(&self, context: &UserContext, event: EntityUpdatedEvent) {
        if event.entity_name == "Order" {
            // Push precise order status changes directly to the stream processing engine
            kafka_producer.send(event.to_json_bytes()).await;
        }
    }
}
```

Compared to reading low-level database binlogs, this application-level interception captures changes with rich **domain intent**, providing a cleaner, more direct data source for upstream analytics.

## Summary

TeaQL's metadata, generated aggregation APIs, and runtime events are useful
building blocks for Data Ops. Schema safety, provider performance, and reliable
event delivery require separate execution evidence; future integrations remain
roadmap direction rather than current zero-ETL guarantees.
