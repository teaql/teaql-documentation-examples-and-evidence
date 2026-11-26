<!-- ephemeral -->

# Java Assist — Expression `Tenant Commerce Platform`

Generated expressions preserve three states: a loaded value, a loaded database
Null, and NotLoaded. `eval()` returns the first two as the native Java value or
`null`; it throws `TeaQLNotLoadedException` for NotLoaded. `orIfNull` applies only
to loaded Null and deliberately propagates NotLoaded.

The following is complete model-derived source.

```java
package com.example.orderworkflowservice;

import com.example.orderworkflowservice.commerceplatform.CommercePlatform;

public final class CommercePlatformExpressionService {
    private CommercePlatformExpressionService() {}

    public static java.lang.Long extractId(CommercePlatform entity) {
        return E.commercePlatform(entity).getId().eval();
    }

    public static java.lang.Long extractIdOrIfNull(CommercePlatform entity, java.lang.Long fallback) {
        return E.commercePlatform(entity).getId().orIfNull(fallback);
    }

    public static java.lang.String extractName(CommercePlatform entity) {
        return E.commercePlatform(entity).getName().eval();
    }

    public static java.lang.String extractNameOrIfNull(CommercePlatform entity, java.lang.String fallback) {
        return E.commercePlatform(entity).getName().orIfNull(fallback);
    }

    public static java.time.LocalDateTime extractCreateTime(CommercePlatform entity) {
        return E.commercePlatform(entity).getCreateTime().eval();
    }

    public static java.time.LocalDateTime extractCreateTimeOrIfNull(CommercePlatform entity, java.time.LocalDateTime fallback) {
        return E.commercePlatform(entity).getCreateTime().orIfNull(fallback);
    }

    public static java.time.LocalDateTime extractUpdateTime(CommercePlatform entity) {
        return E.commercePlatform(entity).getUpdateTime().eval();
    }

    public static java.time.LocalDateTime extractUpdateTimeOrIfNull(CommercePlatform entity, java.time.LocalDateTime fallback) {
        return E.commercePlatform(entity).getUpdateTime().orIfNull(fallback);
    }

    public static java.lang.String extractTenantKey(CommercePlatform entity) {
        return E.commercePlatform(entity).getTenantKey().eval();
    }

    public static java.lang.String extractTenantKeyOrIfNull(CommercePlatform entity, java.lang.String fallback) {
        return E.commercePlatform(entity).getTenantKey().orIfNull(fallback);
    }

    public static java.lang.Integer extractReservationSequence(CommercePlatform entity) {
        return E.commercePlatform(entity).getReservationSequence().eval();
    }

    public static java.lang.Integer extractReservationSequenceOrIfNull(CommercePlatform entity, java.lang.Integer fallback) {
        return E.commercePlatform(entity).getReservationSequence().orIfNull(fallback);
    }

    public static java.lang.Long extractVersion(CommercePlatform entity) {
        return E.commercePlatform(entity).getVersion().eval();
    }

    public static java.lang.Long extractVersionOrIfNull(CommercePlatform entity, java.lang.Long fallback) {
        return E.commercePlatform(entity).getVersion().orIfNull(fallback);
    }

    public static Integer aggregateOrderStatusListSize(CommercePlatform entity) {
        return E.commercePlatform(entity).getOrderStatusList().size().eval();
    }

    public static Long firstOrderStatusListId(CommercePlatform entity) {
        return E.commercePlatform(entity).getOrderStatusList().first().getId().eval();
    }

    public static Long getOrderStatusListId(CommercePlatform entity, int index) {
        return E.commercePlatform(entity).getOrderStatusList().get(index).getId().eval();
    }

    public static Integer aggregateCustomerOrderListSize(CommercePlatform entity) {
        return E.commercePlatform(entity).getCustomerOrderList().size().eval();
    }

    public static Long firstCustomerOrderListId(CommercePlatform entity) {
        return E.commercePlatform(entity).getCustomerOrderList().first().getId().eval();
    }

    public static Long getCustomerOrderListId(CommercePlatform entity, int index) {
        return E.commercePlatform(entity).getCustomerOrderList().get(index).getId().eval();
    }

    public static Integer aggregateInventoryListSize(CommercePlatform entity) {
        return E.commercePlatform(entity).getInventoryList().size().eval();
    }

    public static Long firstInventoryListId(CommercePlatform entity) {
        return E.commercePlatform(entity).getInventoryList().first().getId().eval();
    }

    public static Long getInventoryListId(CommercePlatform entity, int index) {
        return E.commercePlatform(entity).getInventoryList().get(index).getId().eval();
    }

    public static Integer aggregateStockReservationListSize(CommercePlatform entity) {
        return E.commercePlatform(entity).getStockReservationList().size().eval();
    }

    public static Long firstStockReservationListId(CommercePlatform entity) {
        return E.commercePlatform(entity).getStockReservationList().first().getId().eval();
    }

    public static Long getStockReservationListId(CommercePlatform entity, int index) {
        return E.commercePlatform(entity).getStockReservationList().get(index).getId().eval();
    }

}
```

Select every field and relation before traversal. Never catch
`TeaQLNotLoadedException` merely to provide a default, and never replace the E
facade with optional chaining or direct getters.


---

## TeaQL seven-language assist contract

Apply the verified Rust semantic ceiling while using only the exact JAVA generated and
runtime APIs. Discover APIs through the generated application AGENTS.md and progressive
model-aware Assist. Do not inspect generated domain-library source.

- Do not create plurals by appending `s` or `es`; use the centralized generated plural.
- Human and non-human entities use different generated predicate vocabularies. Preserve
  forms such as “who are active” and “whose email is”; never infer them from English.
- Configure filters, projection, paging, and other query options before `purpose(...)`.
  Comment may appear anywhere in the chain. Purpose enters the executable stage; execution
  requires both values, but comment does not have to immediately precede purpose.
- Every execute/list/stream and every save accepts exactly one context argument:
  `UserContext`. Name that argument `context`, never `runtime`; data services and global
  policy are injected when the context is built. Reserve `runtime` for process-level
  runtime ownership, provider/pool setup, and module assembly.
- Tenant, merchant, identity, permissions, request policy, purpose policy, hard limit,
  and continuous-page cursor policy come only from trusted context, never dynamic JSON or TFP.
- If the required operation is absent after current entity/action and required field
  Assist, stop that path and report MISSING_ASSIST. Do not guess an API or search the
  generated library as a fallback.
- Create each application-owned source file once. After its first compile attempt,
  repair only the smallest block identified by the exact compiler or test diagnostic.
  Preserve unrelated code; do not rewrite the complete file as an error-recovery loop.
- Before a repair that would replace more than 25% of an existing application file,
  stop and report LARGE_REWRITE_REQUEST with the file, exact diagnostic, reason, and
  estimated scope. Initial creation and model-driven regeneration are not repairs.

Capability: `expression`.

- Distinguish a loaded null from a field or relation that was not projected. A
  NotLoaded/coding error must remain visible; do not turn it into an ordinary null.
- Select every traversed relation first and use the generated E/expression API for
  scalar, object, and list traversal. Do not translate Java accessor names by guess.
