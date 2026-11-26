---
slug: /java/query-api/statistics
title: Statistics
sidebar_position: 11
description: Use generated TeaQL Java count, group-by, and relation statistics APIs for business dashboards and page summaries.
---

# Statistics

Business pages often need more than rows. They need counts, grouped status numbers, child counts, and dashboard statistics.

TeaQL keeps those statistics inside the same generated request style.

## Simple Count

```java
Q.orders().count()
    .comment("Query orders").purpose("Load data")
    .executeForList(context);
```

Use `count()` when the page needs a total row count or a count projected onto a result.

## Named Conditional Counts

```java
Q.users().filterWithId(userId)
    .countOrder()
    .countOrder("shippedCount", Q.orders().comment("Query shipped orders").withOrderStatusAreShipped())
    .countOrder("pendingCount", Q.orders().comment("Query pending orders").withOrderStatusArePending())
    .comment("Query user with order counts").purpose("Display on dashboard")
    .executeForOne(context);
```

Named counts produce explicit dynamic properties in the result. They are useful for page badges, tabs, and operational summaries.

## Group by Status

```java
Q.users()
    .filterWithId(userId)
    .statsFromOrder(
        "statusWithCount",
        Q.orders().comment("Query order stats by status").count().groupByOrderStatus()
    )
    .comment("Query user order stats").purpose("Display distribution chart")
    .executeForOne(context);
```

Use grouped statistics when the UI needs a distribution, such as order count by status.

## Relation Counts on List Rows

```java
Q.ordersWithId()
    .selectOrderId()
    .selectDate()
    .countLineItems()
    .offset(0, 10)
    .comment("Query orders").purpose("Load paginated orders with child counts")
    .executeForList(context);
```

This lets each row carry a child-count summary without forcing the page to load all child rows.

## Multi-level Statistics

For dashboard-style pages, statistics may combine:

- parent entity grouping;
- child relation counts;
- grouped status counts;
- sum, min, max, and average;
- selected fields for display labels.

The rule is to keep the query close to the business question:

```text
From this platform, how many items did each SKU sell?
```

Then express that question with generated group-by and relation-stat APIs rather than scattering the logic across SQL and DTO assembly.

## When to Use Raw SQL

If a statistic is heavily tuned, database-specific, or reporting-specific, raw SQL can still be appropriate. TeaQL statistics are strongest when the query follows the domain model and will be reused by application pages or AI coding tools.
