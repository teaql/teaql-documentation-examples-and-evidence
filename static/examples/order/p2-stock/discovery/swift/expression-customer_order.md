<!-- ephemeral -->
# Swift Assist — Expression `Customer Order`

The generated E facade preserves Value, loaded Null, and NotLoaded. `eval()`
returns a native optional for the first two and throws `TeaQLNotLoadedError` for
the third. `orElse` applies only to loaded Null and never hides NotLoaded.

```swift
import Foundation
import TeaQLCore

public func extractCustomerOrderId(_ entity: CustomerOrder) throws -> Int64? {
    try E.customerOrder(entity).id().eval()
}

public func extractCustomerOrderIdOrElse(_ entity: CustomerOrder, fallback: Int64) throws -> Int64 {
    try E.customerOrder(entity).id().orElse(fallback)
}

public func extractCustomerOrderOrderNumber(_ entity: CustomerOrder) throws -> String? {
    try E.customerOrder(entity).orderNumber().eval()
}

public func extractCustomerOrderOrderNumberOrElse(_ entity: CustomerOrder, fallback: String) throws -> String {
    try E.customerOrder(entity).orderNumber().orElse(fallback)
}

public func extractCustomerOrderBuyerReference(_ entity: CustomerOrder) throws -> String? {
    try E.customerOrder(entity).buyerReference().eval()
}

public func extractCustomerOrderBuyerReferenceOrElse(_ entity: CustomerOrder, fallback: String) throws -> String {
    try E.customerOrder(entity).buyerReference().orElse(fallback)
}

public func extractCustomerOrderCurrencyCode(_ entity: CustomerOrder) throws -> String? {
    try E.customerOrder(entity).currencyCode().eval()
}

public func extractCustomerOrderCurrencyCodeOrElse(_ entity: CustomerOrder, fallback: String) throws -> String {
    try E.customerOrder(entity).currencyCode().orElse(fallback)
}

public func extractCustomerOrderTotalMinor(_ entity: CustomerOrder) throws -> Int64? {
    try E.customerOrder(entity).totalMinor().eval()
}

public func extractCustomerOrderTotalMinorOrElse(_ entity: CustomerOrder, fallback: Int64) throws -> Int64 {
    try E.customerOrder(entity).totalMinor().orElse(fallback)
}

public func extractCustomerOrderOrderNote(_ entity: CustomerOrder) throws -> String? {
    try E.customerOrder(entity).orderNote().eval()
}

public func extractCustomerOrderOrderNoteOrElse(_ entity: CustomerOrder, fallback: String) throws -> String {
    try E.customerOrder(entity).orderNote().orElse(fallback)
}

public func extractCustomerOrderCreateTime(_ entity: CustomerOrder) throws -> Date? {
    try E.customerOrder(entity).createTime().eval()
}

public func extractCustomerOrderCreateTimeOrElse(_ entity: CustomerOrder, fallback: Date) throws -> Date {
    try E.customerOrder(entity).createTime().orElse(fallback)
}

public func extractCustomerOrderUpdateTime(_ entity: CustomerOrder) throws -> Date? {
    try E.customerOrder(entity).updateTime().eval()
}

public func extractCustomerOrderUpdateTimeOrElse(_ entity: CustomerOrder, fallback: Date) throws -> Date {
    try E.customerOrder(entity).updateTime().orElse(fallback)
}

public func extractCustomerOrderVersion(_ entity: CustomerOrder) throws -> Int64? {
    try E.customerOrder(entity).version().eval()
}

public func extractCustomerOrderVersionOrElse(_ entity: CustomerOrder, fallback: Int64) throws -> Int64 {
    try E.customerOrder(entity).version().orElse(fallback)
}

public func extractCustomerOrderCommercePlatformId(_ entity: CustomerOrder) throws -> Int64? {
    try E.customerOrder(entity).commercePlatformId().eval()
}

public func traverseCustomerOrderCommercePlatform(_ entity: CustomerOrder) throws -> CommercePlatform? {
    try E.customerOrder(entity).commercePlatform().eval()
}

public func extractCustomerOrderOrderStatusId(_ entity: CustomerOrder) throws -> Int64? {
    try E.customerOrder(entity).orderStatusId().eval()
}

public func traverseCustomerOrderOrderStatus(_ entity: CustomerOrder) throws -> OrderStatus? {
    try E.customerOrder(entity).orderStatus().eval()
}

public func aggregateCustomerOrderOrderItemListSize(_ entity: CustomerOrder) throws -> Int? {
    try E.customerOrder(entity).orderItemList().size().eval()
}

public func firstCustomerOrderOrderItemListId(_ entity: CustomerOrder) throws -> Int64? {
    try E.customerOrder(entity).orderItemList().first().id().eval()
}

public func getCustomerOrderOrderItemListId(_ entity: CustomerOrder, index: Int) throws -> Int64? {
    try E.customerOrder(entity).orderItemList().get(index).id().eval()
}

public func aggregateCustomerOrderStockReservationListSize(_ entity: CustomerOrder) throws -> Int? {
    try E.customerOrder(entity).stockReservationList().size().eval()
}

public func firstCustomerOrderStockReservationListId(_ entity: CustomerOrder) throws -> Int64? {
    try E.customerOrder(entity).stockReservationList().first().id().eval()
}

public func getCustomerOrderStockReservationListId(_ entity: CustomerOrder, index: Int) throws -> Int64? {
    try E.customerOrder(entity).stockReservationList().get(index).id().eval()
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
