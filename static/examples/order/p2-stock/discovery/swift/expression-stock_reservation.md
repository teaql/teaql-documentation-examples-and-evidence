<!-- ephemeral -->
# Swift Assist — Expression `Stock Reservation`

The generated E facade preserves Value, loaded Null, and NotLoaded. `eval()`
returns a native optional for the first two and throws `TeaQLNotLoadedError` for
the third. `orElse` applies only to loaded Null and never hides NotLoaded.

```swift
import Foundation
import TeaQLCore

public func extractStockReservationId(_ entity: StockReservation) throws -> Int64? {
    try E.stockReservation(entity).id().eval()
}

public func extractStockReservationIdOrElse(_ entity: StockReservation, fallback: Int64) throws -> Int64 {
    try E.stockReservation(entity).id().orElse(fallback)
}

public func extractStockReservationRequestKey(_ entity: StockReservation) throws -> String? {
    try E.stockReservation(entity).requestKey().eval()
}

public func extractStockReservationRequestKeyOrElse(_ entity: StockReservation, fallback: String) throws -> String {
    try E.stockReservation(entity).requestKey().orElse(fallback)
}

public func extractStockReservationBuyerReference(_ entity: StockReservation) throws -> String? {
    try E.stockReservation(entity).buyerReference().eval()
}

public func extractStockReservationBuyerReferenceOrElse(_ entity: StockReservation, fallback: String) throws -> String {
    try E.stockReservation(entity).buyerReference().orElse(fallback)
}

public func extractStockReservationQuantity(_ entity: StockReservation) throws -> Int64? {
    try E.stockReservation(entity).quantity().eval()
}

public func extractStockReservationQuantityOrElse(_ entity: StockReservation, fallback: Int64) throws -> Int64 {
    try E.stockReservation(entity).quantity().orElse(fallback)
}

public func extractStockReservationCreateTime(_ entity: StockReservation) throws -> Date? {
    try E.stockReservation(entity).createTime().eval()
}

public func extractStockReservationCreateTimeOrElse(_ entity: StockReservation, fallback: Date) throws -> Date {
    try E.stockReservation(entity).createTime().orElse(fallback)
}

public func extractStockReservationUpdateTime(_ entity: StockReservation) throws -> Date? {
    try E.stockReservation(entity).updateTime().eval()
}

public func extractStockReservationUpdateTimeOrElse(_ entity: StockReservation, fallback: Date) throws -> Date {
    try E.stockReservation(entity).updateTime().orElse(fallback)
}

public func extractStockReservationOrderNumber(_ entity: StockReservation) throws -> String? {
    try E.stockReservation(entity).orderNumber().eval()
}

public func extractStockReservationOrderNumberOrElse(_ entity: StockReservation, fallback: String) throws -> String {
    try E.stockReservation(entity).orderNumber().orElse(fallback)
}

public func extractStockReservationSkuCode(_ entity: StockReservation) throws -> String? {
    try E.stockReservation(entity).skuCode().eval()
}

public func extractStockReservationSkuCodeOrElse(_ entity: StockReservation, fallback: String) throws -> String {
    try E.stockReservation(entity).skuCode().orElse(fallback)
}

public func extractStockReservationVersion(_ entity: StockReservation) throws -> Int64? {
    try E.stockReservation(entity).version().eval()
}

public func extractStockReservationVersionOrElse(_ entity: StockReservation, fallback: Int64) throws -> Int64 {
    try E.stockReservation(entity).version().orElse(fallback)
}

public func extractStockReservationCommercePlatformId(_ entity: StockReservation) throws -> Int64? {
    try E.stockReservation(entity).commercePlatformId().eval()
}

public func traverseStockReservationCommercePlatform(_ entity: StockReservation) throws -> CommercePlatform? {
    try E.stockReservation(entity).commercePlatform().eval()
}

public func extractStockReservationInventoryId(_ entity: StockReservation) throws -> Int64? {
    try E.stockReservation(entity).inventoryId().eval()
}

public func traverseStockReservationInventory(_ entity: StockReservation) throws -> Inventory? {
    try E.stockReservation(entity).inventory().eval()
}

public func extractStockReservationCustomerOrderId(_ entity: StockReservation) throws -> Int64? {
    try E.stockReservation(entity).customerOrderId().eval()
}

public func traverseStockReservationCustomerOrder(_ entity: StockReservation) throws -> CustomerOrder? {
    try E.stockReservation(entity).customerOrder().eval()
}


```

Select every traversed field and relation. Never catch `TeaQLNotLoadedError`
merely to supply a default, and never replace generated E accessors with
optional chaining.

---

## TeaQL seven-language assist contract

Apply the verified Rust semantic ceiling while using only the exact SWIFT generated and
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
