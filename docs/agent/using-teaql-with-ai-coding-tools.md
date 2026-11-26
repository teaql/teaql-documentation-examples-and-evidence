---
title: Using TeaQL with AI Coding Tools
sidebar_position: 1
description: Use generated TeaQL APIs as a stable boundary for AI-assisted software development.
---

# Using TeaQL with AI Coding Tools

AI coding tools are effective when they can compose stable APIs. They become risky when they must infer SQL, relationship loading, field names, permission rules, and transaction behavior from scattered implementation code.

Start with [How TeaQL Saves Agent Context](/docs/agent/context-engineering/) for
Skill lifetimes, progressive Assist, generated-code exclusion and host support.

TeaQL gives AI tools a generated business API layer:

- Generated names come from the domain model.
- Query shape is explicit in Q expressions.
- Runtime policy is centralized in context/provider code.
- Storage details stay behind repositories and providers.

## Why AI Agents Should Not Write SQL Directly

Direct SQL requires the AI to understand:

- Physical table and column names
- Joins and relationship cardinality
- Null behavior and edge cases
- Tenant and permission filters
- Pagination and sorting rules
- Transaction boundaries
- Database-specific dialect differences

TeaQL exposes business intent instead:

The following is a function-body excerpt from the retained
[Java Order application](/examples/order/p2-insights/native/java/OrderCheck.java).
Consult current entity/action and field-level Assist for your own model;
do not inspect generated domain-library source for business API discovery:

```java
var rows = Q.customerOrders().withOrderNumberIs("ORD-2026-1001").selectOrderStatus()
    .selectOrderItemListWith(Q.orderItems().orderBySkuCodeAscending().orderByIdAscending().limit(101))
    .limit(2).comment("Load full draft order and complete bounded items")
    .purpose("Validate and edit one draft order").executeForList(context);
```

The [complete tutorial](/docs/languages/java-order-tutorial/) explains the bounds,
cardinality checks and retained runtime qualifications. This order-number filter
is business narrowing, not tenant enforcement. Coding agents must preserve the
context-installed runtime policy boundary and must not make security depend on
remembering a filter at every query call site.

This is easier for AI to reuse, review, and modify.

## Prompting Pattern

Give the AI a small set of generated API examples and ask it to compose from those examples instead of inventing persistence code.

```text
Use TeaQL Q APIs for all reads.
Do not write SQL directly.
Use UserContext for runtime execution.
Keep query fragments reusable in util methods.
Use generated select/filter/count/group methods when available.
```

## Recommended Workflow

1. Model the domain.
2. Generate the API package.
3. Give AI tools the generated application `AGENTS.md`, focused model-aware Assist, and verified examples; do not use generated library source for API discovery.
4. Ask AI to implement application logic using generated APIs.
5. Keep runtime policy in UserContext or provider modules.
6. Review application code and its verified API usage for business intent.

## Reuse Existing Docs

These existing docs are the best reference set for AI-assisted TeaQL coding:

- [TeaQL query quick guide](/docs/java/query-api/teaql-quick-guide-query)
- [Create, update, delete](/docs/java/mutation-api/create-update-delete)
- [UserContext runtime boundary](/docs/java/runtime/user-context)
- [Code-level comparison](/docs/java/spring-boot/code-level-comparison)

## Good AI Tasks

Good fits:

- Build an order list page query.
- Count orders by status.
- Load top child rows for each parent.
- Add service methods around reusable query fragments.
- Convert handwritten query code into generated API calls.
- Create tests with MemoryRepository.

Riskier tasks:

- Inventing model fields that do not exist.
- Bypassing tenant or permission filters.
- Writing raw SQL instead of generated APIs.
- Mixing provider-specific details into business services.
