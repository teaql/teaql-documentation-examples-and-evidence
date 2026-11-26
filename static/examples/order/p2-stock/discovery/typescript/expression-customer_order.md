<!-- ephemeral -->

# TypeScript Assist — Expression `Customer Order`

The generated E facade preserves Value, loaded null/undefined, and NotLoaded.
`eval()` returns a native value for the first two and throws
`TeaQLNotLoadedError` for the third. `orElse` is nullish-only and never hides
NotLoaded.

```typescript
import { E } from './E';
import { CustomerOrder } from './models/CustomerOrder';

export function extractId(entity: CustomerOrder) {
    return E.customerOrder(entity).id().eval();
}

export function extractIdOrElse(
    entity: CustomerOrder, fallback: NonNullable<CustomerOrder['id']>,
) {
    return E.customerOrder(entity).id().orElse(fallback);
}

export function extractOrderNumber(entity: CustomerOrder) {
    return E.customerOrder(entity).orderNumber().eval();
}

export function extractOrderNumberOrElse(
    entity: CustomerOrder, fallback: NonNullable<CustomerOrder['orderNumber']>,
) {
    return E.customerOrder(entity).orderNumber().orElse(fallback);
}

export function extractBuyerReference(entity: CustomerOrder) {
    return E.customerOrder(entity).buyerReference().eval();
}

export function extractBuyerReferenceOrElse(
    entity: CustomerOrder, fallback: NonNullable<CustomerOrder['buyerReference']>,
) {
    return E.customerOrder(entity).buyerReference().orElse(fallback);
}

export function extractCurrencyCode(entity: CustomerOrder) {
    return E.customerOrder(entity).currencyCode().eval();
}

export function extractCurrencyCodeOrElse(
    entity: CustomerOrder, fallback: NonNullable<CustomerOrder['currencyCode']>,
) {
    return E.customerOrder(entity).currencyCode().orElse(fallback);
}

export function extractTotalMinor(entity: CustomerOrder) {
    return E.customerOrder(entity).totalMinor().eval();
}

export function extractTotalMinorOrElse(
    entity: CustomerOrder, fallback: NonNullable<CustomerOrder['totalMinor']>,
) {
    return E.customerOrder(entity).totalMinor().orElse(fallback);
}

export function extractOrderNote(entity: CustomerOrder) {
    return E.customerOrder(entity).orderNote().eval();
}

export function extractOrderNoteOrElse(
    entity: CustomerOrder, fallback: NonNullable<CustomerOrder['orderNote']>,
) {
    return E.customerOrder(entity).orderNote().orElse(fallback);
}

export function extractCreateTime(entity: CustomerOrder) {
    return E.customerOrder(entity).createTime().eval();
}

export function extractCreateTimeOrElse(
    entity: CustomerOrder, fallback: NonNullable<CustomerOrder['createTime']>,
) {
    return E.customerOrder(entity).createTime().orElse(fallback);
}

export function extractUpdateTime(entity: CustomerOrder) {
    return E.customerOrder(entity).updateTime().eval();
}

export function extractUpdateTimeOrElse(
    entity: CustomerOrder, fallback: NonNullable<CustomerOrder['updateTime']>,
) {
    return E.customerOrder(entity).updateTime().orElse(fallback);
}

export function extractVersion(entity: CustomerOrder) {
    return E.customerOrder(entity).version().eval();
}

export function extractVersionOrElse(
    entity: CustomerOrder, fallback: NonNullable<CustomerOrder['version']>,
) {
    return E.customerOrder(entity).version().orElse(fallback);
}

export function extractCommercePlatformId(entity: CustomerOrder) {
    return E.customerOrder(entity).commercePlatformId().eval();
}

export function traverseCommercePlatform(entity: CustomerOrder) {
    return E.customerOrder(entity).commercePlatform().eval();
}

export function extractOrderStatusId(entity: CustomerOrder) {
    return E.customerOrder(entity).orderStatusId().eval();
}

export function traverseOrderStatus(entity: CustomerOrder) {
    return E.customerOrder(entity).orderStatus().eval();
}

export function aggregateOrderItemListSize(entity: CustomerOrder) {
    return E.customerOrder(entity).orderItemList().size().eval();
}

export function firstOrderItemListId(entity: CustomerOrder) {
    return E.customerOrder(entity).orderItemList().first().id().eval();
}

export function getOrderItemListId(entity: CustomerOrder, index: number) {
    return E.customerOrder(entity).orderItemList().get(index).id().eval();
}

export function aggregateStockReservationListSize(entity: CustomerOrder) {
    return E.customerOrder(entity).stockReservationList().size().eval();
}

export function firstStockReservationListId(entity: CustomerOrder) {
    return E.customerOrder(entity).stockReservationList().first().id().eval();
}

export function getStockReservationListId(entity: CustomerOrder, index: number) {
    return E.customerOrder(entity).stockReservationList().get(index).id().eval();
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
