model input: /Users/Philip/githome/teaql-io-site/artifacts/order/2026-10-27/model.xml
using https://api.teaql.io/latest/java-assist-expression/order_item
<!-- ephemeral -->

# Java Assist — Expression `Order Item`

Generated expressions preserve three states: a loaded value, a loaded database
Null, and NotLoaded. `eval()` returns the first two as the native Java value or
`null`; it throws `TeaQLNotLoadedException` for NotLoaded. `orIfNull` applies only
to loaded Null and deliberately propagates NotLoaded.

The following is complete model-derived source.

```java
package com.example.orderworkflowservice;

import com.example.orderworkflowservice.orderitem.OrderItem;

public final class OrderItemExpressionService {
    private OrderItemExpressionService() {}

    public static java.lang.Long extractId(OrderItem entity) {
        return E.orderItem(entity).getId().eval();
    }

    public static java.lang.Long extractIdOrIfNull(OrderItem entity, java.lang.Long fallback) {
        return E.orderItem(entity).getId().orIfNull(fallback);
    }

    public static com.example.orderworkflowservice.customerorder.CustomerOrder traverseCustomerOrder(OrderItem entity) {
        return E.orderItem(entity).getCustomerOrder().eval();
    }

    public static java.lang.String extractSkuCode(OrderItem entity) {
        return E.orderItem(entity).getSkuCode().eval();
    }

    public static java.lang.String extractSkuCodeOrIfNull(OrderItem entity, java.lang.String fallback) {
        return E.orderItem(entity).getSkuCode().orIfNull(fallback);
    }

    public static java.lang.String extractProductName(OrderItem entity) {
        return E.orderItem(entity).getProductName().eval();
    }

    public static java.lang.String extractProductNameOrIfNull(OrderItem entity, java.lang.String fallback) {
        return E.orderItem(entity).getProductName().orIfNull(fallback);
    }

    public static java.lang.Integer extractQuantity(OrderItem entity) {
        return E.orderItem(entity).getQuantity().eval();
    }

    public static java.lang.Integer extractQuantityOrIfNull(OrderItem entity, java.lang.Integer fallback) {
        return E.orderItem(entity).getQuantity().orIfNull(fallback);
    }

    public static java.lang.Integer extractUnitPriceMinor(OrderItem entity) {
        return E.orderItem(entity).getUnitPriceMinor().eval();
    }

    public static java.lang.Integer extractUnitPriceMinorOrIfNull(OrderItem entity, java.lang.Integer fallback) {
        return E.orderItem(entity).getUnitPriceMinor().orIfNull(fallback);
    }

    public static java.lang.Integer extractLineTotalMinor(OrderItem entity) {
        return E.orderItem(entity).getLineTotalMinor().eval();
    }

    public static java.lang.Integer extractLineTotalMinorOrIfNull(OrderItem entity, java.lang.Integer fallback) {
        return E.orderItem(entity).getLineTotalMinor().orIfNull(fallback);
    }

    public static java.time.LocalDateTime extractCreateTime(OrderItem entity) {
        return E.orderItem(entity).getCreateTime().eval();
    }

    public static java.time.LocalDateTime extractCreateTimeOrIfNull(OrderItem entity, java.time.LocalDateTime fallback) {
        return E.orderItem(entity).getCreateTime().orIfNull(fallback);
    }

    public static java.time.LocalDateTime extractUpdateTime(OrderItem entity) {
        return E.orderItem(entity).getUpdateTime().eval();
    }

    public static java.time.LocalDateTime extractUpdateTimeOrIfNull(OrderItem entity, java.time.LocalDateTime fallback) {
        return E.orderItem(entity).getUpdateTime().orIfNull(fallback);
    }

    public static java.lang.Long extractVersion(OrderItem entity) {
        return E.orderItem(entity).getVersion().eval();
    }

    public static java.lang.Long extractVersionOrIfNull(OrderItem entity, java.lang.Long fallback) {
        return E.orderItem(entity).getVersion().orIfNull(fallback);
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
