<!-- ephemeral -->

# TypeScript Assist — Expression `Stock Reservation`

The generated E facade preserves Value, loaded null/undefined, and NotLoaded.
`eval()` returns a native value for the first two and throws
`TeaQLNotLoadedError` for the third. `orElse` is nullish-only and never hides
NotLoaded.

```typescript
import { E } from './E';
import { StockReservation } from './models/StockReservation';

export function extractId(entity: StockReservation) {
    return E.stockReservation(entity).id().eval();
}

export function extractIdOrElse(
    entity: StockReservation, fallback: NonNullable<StockReservation['id']>,
) {
    return E.stockReservation(entity).id().orElse(fallback);
}

export function extractRequestKey(entity: StockReservation) {
    return E.stockReservation(entity).requestKey().eval();
}

export function extractRequestKeyOrElse(
    entity: StockReservation, fallback: NonNullable<StockReservation['requestKey']>,
) {
    return E.stockReservation(entity).requestKey().orElse(fallback);
}

export function extractBuyerReference(entity: StockReservation) {
    return E.stockReservation(entity).buyerReference().eval();
}

export function extractBuyerReferenceOrElse(
    entity: StockReservation, fallback: NonNullable<StockReservation['buyerReference']>,
) {
    return E.stockReservation(entity).buyerReference().orElse(fallback);
}

export function extractQuantity(entity: StockReservation) {
    return E.stockReservation(entity).quantity().eval();
}

export function extractQuantityOrElse(
    entity: StockReservation, fallback: NonNullable<StockReservation['quantity']>,
) {
    return E.stockReservation(entity).quantity().orElse(fallback);
}

export function extractCreateTime(entity: StockReservation) {
    return E.stockReservation(entity).createTime().eval();
}

export function extractCreateTimeOrElse(
    entity: StockReservation, fallback: NonNullable<StockReservation['createTime']>,
) {
    return E.stockReservation(entity).createTime().orElse(fallback);
}

export function extractUpdateTime(entity: StockReservation) {
    return E.stockReservation(entity).updateTime().eval();
}

export function extractUpdateTimeOrElse(
    entity: StockReservation, fallback: NonNullable<StockReservation['updateTime']>,
) {
    return E.stockReservation(entity).updateTime().orElse(fallback);
}

export function extractOrderNumber(entity: StockReservation) {
    return E.stockReservation(entity).orderNumber().eval();
}

export function extractOrderNumberOrElse(
    entity: StockReservation, fallback: NonNullable<StockReservation['orderNumber']>,
) {
    return E.stockReservation(entity).orderNumber().orElse(fallback);
}

export function extractSkuCode(entity: StockReservation) {
    return E.stockReservation(entity).skuCode().eval();
}

export function extractSkuCodeOrElse(
    entity: StockReservation, fallback: NonNullable<StockReservation['skuCode']>,
) {
    return E.stockReservation(entity).skuCode().orElse(fallback);
}

export function extractVersion(entity: StockReservation) {
    return E.stockReservation(entity).version().eval();
}

export function extractVersionOrElse(
    entity: StockReservation, fallback: NonNullable<StockReservation['version']>,
) {
    return E.stockReservation(entity).version().orElse(fallback);
}

export function extractCommercePlatformId(entity: StockReservation) {
    return E.stockReservation(entity).commercePlatformId().eval();
}

export function traverseCommercePlatform(entity: StockReservation) {
    return E.stockReservation(entity).commercePlatform().eval();
}

export function extractInventoryId(entity: StockReservation) {
    return E.stockReservation(entity).inventoryId().eval();
}

export function traverseInventory(entity: StockReservation) {
    return E.stockReservation(entity).inventory().eval();
}

export function extractCustomerOrderId(entity: StockReservation) {
    return E.stockReservation(entity).customerOrderId().eval();
}

export function traverseCustomerOrder(entity: StockReservation) {
    return E.stockReservation(entity).customerOrder().eval();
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
