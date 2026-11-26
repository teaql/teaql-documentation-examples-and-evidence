<!-- ephemeral -->

# TypeScript Assist — Expression `Tenant Commerce Platform`

The generated E facade preserves Value, loaded null/undefined, and NotLoaded.
`eval()` returns a native value for the first two and throws
`TeaQLNotLoadedError` for the third. `orElse` is nullish-only and never hides
NotLoaded.

```typescript
import { E } from './E';
import { CommercePlatform } from './models/CommercePlatform';

export function extractId(entity: CommercePlatform) {
    return E.commercePlatform(entity).id().eval();
}

export function extractIdOrElse(
    entity: CommercePlatform, fallback: NonNullable<CommercePlatform['id']>,
) {
    return E.commercePlatform(entity).id().orElse(fallback);
}

export function extractName(entity: CommercePlatform) {
    return E.commercePlatform(entity).name().eval();
}

export function extractNameOrElse(
    entity: CommercePlatform, fallback: NonNullable<CommercePlatform['name']>,
) {
    return E.commercePlatform(entity).name().orElse(fallback);
}

export function extractCreateTime(entity: CommercePlatform) {
    return E.commercePlatform(entity).createTime().eval();
}

export function extractCreateTimeOrElse(
    entity: CommercePlatform, fallback: NonNullable<CommercePlatform['createTime']>,
) {
    return E.commercePlatform(entity).createTime().orElse(fallback);
}

export function extractUpdateTime(entity: CommercePlatform) {
    return E.commercePlatform(entity).updateTime().eval();
}

export function extractUpdateTimeOrElse(
    entity: CommercePlatform, fallback: NonNullable<CommercePlatform['updateTime']>,
) {
    return E.commercePlatform(entity).updateTime().orElse(fallback);
}

export function extractTenantKey(entity: CommercePlatform) {
    return E.commercePlatform(entity).tenantKey().eval();
}

export function extractTenantKeyOrElse(
    entity: CommercePlatform, fallback: NonNullable<CommercePlatform['tenantKey']>,
) {
    return E.commercePlatform(entity).tenantKey().orElse(fallback);
}

export function extractReservationSequence(entity: CommercePlatform) {
    return E.commercePlatform(entity).reservationSequence().eval();
}

export function extractReservationSequenceOrElse(
    entity: CommercePlatform, fallback: NonNullable<CommercePlatform['reservationSequence']>,
) {
    return E.commercePlatform(entity).reservationSequence().orElse(fallback);
}

export function extractVersion(entity: CommercePlatform) {
    return E.commercePlatform(entity).version().eval();
}

export function extractVersionOrElse(
    entity: CommercePlatform, fallback: NonNullable<CommercePlatform['version']>,
) {
    return E.commercePlatform(entity).version().orElse(fallback);
}

export function aggregateOrderStatusListSize(entity: CommercePlatform) {
    return E.commercePlatform(entity).orderStatusList().size().eval();
}

export function firstOrderStatusListId(entity: CommercePlatform) {
    return E.commercePlatform(entity).orderStatusList().first().id().eval();
}

export function getOrderStatusListId(entity: CommercePlatform, index: number) {
    return E.commercePlatform(entity).orderStatusList().get(index).id().eval();
}

export function aggregateCustomerOrderListSize(entity: CommercePlatform) {
    return E.commercePlatform(entity).customerOrderList().size().eval();
}

export function firstCustomerOrderListId(entity: CommercePlatform) {
    return E.commercePlatform(entity).customerOrderList().first().id().eval();
}

export function getCustomerOrderListId(entity: CommercePlatform, index: number) {
    return E.commercePlatform(entity).customerOrderList().get(index).id().eval();
}

export function aggregateInventoryListSize(entity: CommercePlatform) {
    return E.commercePlatform(entity).inventoryList().size().eval();
}

export function firstInventoryListId(entity: CommercePlatform) {
    return E.commercePlatform(entity).inventoryList().first().id().eval();
}

export function getInventoryListId(entity: CommercePlatform, index: number) {
    return E.commercePlatform(entity).inventoryList().get(index).id().eval();
}

export function aggregateStockReservationListSize(entity: CommercePlatform) {
    return E.commercePlatform(entity).stockReservationList().size().eval();
}

export function firstStockReservationListId(entity: CommercePlatform) {
    return E.commercePlatform(entity).stockReservationList().first().id().eval();
}

export function getStockReservationListId(entity: CommercePlatform, index: number) {
    return E.commercePlatform(entity).stockReservationList().get(index).id().eval();
}


```

Select every traversed field and relation. Never catch
`TeaQLNotLoadedError` merely to supply a default, and never replace generated E
accessors with optional chaining.


---

## TeaQL seven-language assist contract

Apply the verified Rust semantic ceiling while using only the exact TYPESCRIPT generated and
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
