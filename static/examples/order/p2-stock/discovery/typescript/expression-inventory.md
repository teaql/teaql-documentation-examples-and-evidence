<!-- ephemeral -->

# TypeScript Assist — Expression `Inventory`

The generated E facade preserves Value, loaded null/undefined, and NotLoaded.
`eval()` returns a native value for the first two and throws
`TeaQLNotLoadedError` for the third. `orElse` is nullish-only and never hides
NotLoaded.

```typescript
import { E } from './E';
import { Inventory } from './models/Inventory';

export function extractId(entity: Inventory) {
    return E.inventory(entity).id().eval();
}

export function extractIdOrElse(
    entity: Inventory, fallback: NonNullable<Inventory['id']>,
) {
    return E.inventory(entity).id().orElse(fallback);
}

export function extractSkuCode(entity: Inventory) {
    return E.inventory(entity).skuCode().eval();
}

export function extractSkuCodeOrElse(
    entity: Inventory, fallback: NonNullable<Inventory['skuCode']>,
) {
    return E.inventory(entity).skuCode().orElse(fallback);
}

export function extractAvailableQuantity(entity: Inventory) {
    return E.inventory(entity).availableQuantity().eval();
}

export function extractAvailableQuantityOrElse(
    entity: Inventory, fallback: NonNullable<Inventory['availableQuantity']>,
) {
    return E.inventory(entity).availableQuantity().orElse(fallback);
}

export function extractReservedQuantity(entity: Inventory) {
    return E.inventory(entity).reservedQuantity().eval();
}

export function extractReservedQuantityOrElse(
    entity: Inventory, fallback: NonNullable<Inventory['reservedQuantity']>,
) {
    return E.inventory(entity).reservedQuantity().orElse(fallback);
}

export function extractWarehouseNote(entity: Inventory) {
    return E.inventory(entity).warehouseNote().eval();
}

export function extractWarehouseNoteOrElse(
    entity: Inventory, fallback: NonNullable<Inventory['warehouseNote']>,
) {
    return E.inventory(entity).warehouseNote().orElse(fallback);
}

export function extractCreateTime(entity: Inventory) {
    return E.inventory(entity).createTime().eval();
}

export function extractCreateTimeOrElse(
    entity: Inventory, fallback: NonNullable<Inventory['createTime']>,
) {
    return E.inventory(entity).createTime().orElse(fallback);
}

export function extractUpdateTime(entity: Inventory) {
    return E.inventory(entity).updateTime().eval();
}

export function extractUpdateTimeOrElse(
    entity: Inventory, fallback: NonNullable<Inventory['updateTime']>,
) {
    return E.inventory(entity).updateTime().orElse(fallback);
}

export function extractVersion(entity: Inventory) {
    return E.inventory(entity).version().eval();
}

export function extractVersionOrElse(
    entity: Inventory, fallback: NonNullable<Inventory['version']>,
) {
    return E.inventory(entity).version().orElse(fallback);
}

export function extractCommercePlatformId(entity: Inventory) {
    return E.inventory(entity).commercePlatformId().eval();
}

export function traverseCommercePlatform(entity: Inventory) {
    return E.inventory(entity).commercePlatform().eval();
}

export function aggregateStockReservationListSize(entity: Inventory) {
    return E.inventory(entity).stockReservationList().size().eval();
}

export function firstStockReservationListId(entity: Inventory) {
    return E.inventory(entity).stockReservationList().first().id().eval();
}

export function getStockReservationListId(entity: Inventory, index: number) {
    return E.inventory(entity).stockReservationList().get(index).id().eval();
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
