<!-- ephemeral -->

# Go Assist — Expression `Stock Reservation`

The generated Expression facade preserves Value, loaded null, and NotLoaded.
`Eval()` returns `(value, present)` for the first two and panics with
`TeaQLNotLoadedError` for the third. `OrElse` is null-only and never hides
NotLoaded.

```go
package assist_expression

import "order-workflow-service-core-workspace/lib/stock_reservation"

func ExtractStockReservationId(entity *stock_reservation.StockReservation) (uint64, bool) {
	return stock_reservation.NewStockReservationExpression(entity).Id().Eval()
}

func ExtractStockReservationIdOrElse(entity *stock_reservation.StockReservation, fallback uint64) uint64 {
	return stock_reservation.NewStockReservationExpression(entity).Id().OrElse(fallback)
}

func ExtractStockReservationRequestKey(entity *stock_reservation.StockReservation) (string, bool) {
	return stock_reservation.NewStockReservationExpression(entity).RequestKey().Eval()
}

func ExtractStockReservationRequestKeyOrElse(entity *stock_reservation.StockReservation, fallback string) string {
	return stock_reservation.NewStockReservationExpression(entity).RequestKey().OrElse(fallback)
}

func ExtractStockReservationBuyerReference(entity *stock_reservation.StockReservation) (string, bool) {
	return stock_reservation.NewStockReservationExpression(entity).BuyerReference().Eval()
}

func ExtractStockReservationBuyerReferenceOrElse(entity *stock_reservation.StockReservation, fallback string) string {
	return stock_reservation.NewStockReservationExpression(entity).BuyerReference().OrElse(fallback)
}

func ExtractStockReservationQuantity(entity *stock_reservation.StockReservation) (int64, bool) {
	return stock_reservation.NewStockReservationExpression(entity).Quantity().Eval()
}

func ExtractStockReservationQuantityOrElse(entity *stock_reservation.StockReservation, fallback int64) int64 {
	return stock_reservation.NewStockReservationExpression(entity).Quantity().OrElse(fallback)
}

func ExtractStockReservationCreateTime(entity *stock_reservation.StockReservation) (time.Time, bool) {
	return stock_reservation.NewStockReservationExpression(entity).CreateTime().Eval()
}

func ExtractStockReservationCreateTimeOrElse(entity *stock_reservation.StockReservation, fallback time.Time) time.Time {
	return stock_reservation.NewStockReservationExpression(entity).CreateTime().OrElse(fallback)
}

func ExtractStockReservationUpdateTime(entity *stock_reservation.StockReservation) (time.Time, bool) {
	return stock_reservation.NewStockReservationExpression(entity).UpdateTime().Eval()
}

func ExtractStockReservationUpdateTimeOrElse(entity *stock_reservation.StockReservation, fallback time.Time) time.Time {
	return stock_reservation.NewStockReservationExpression(entity).UpdateTime().OrElse(fallback)
}

func ExtractStockReservationOrderNumber(entity *stock_reservation.StockReservation) (string, bool) {
	return stock_reservation.NewStockReservationExpression(entity).OrderNumber().Eval()
}

func ExtractStockReservationOrderNumberOrElse(entity *stock_reservation.StockReservation, fallback string) string {
	return stock_reservation.NewStockReservationExpression(entity).OrderNumber().OrElse(fallback)
}

func ExtractStockReservationSkuCode(entity *stock_reservation.StockReservation) (string, bool) {
	return stock_reservation.NewStockReservationExpression(entity).SkuCode().Eval()
}

func ExtractStockReservationSkuCodeOrElse(entity *stock_reservation.StockReservation, fallback string) string {
	return stock_reservation.NewStockReservationExpression(entity).SkuCode().OrElse(fallback)
}

func ExtractStockReservationVersion(entity *stock_reservation.StockReservation) (int64, bool) {
	return stock_reservation.NewStockReservationExpression(entity).Version().Eval()
}

func ExtractStockReservationVersionOrElse(entity *stock_reservation.StockReservation, fallback int64) int64 {
	return stock_reservation.NewStockReservationExpression(entity).Version().OrElse(fallback)
}

func ExtractStockReservationCommercePlatformId(entity *stock_reservation.StockReservation) (uint64, bool) {
	return stock_reservation.NewStockReservationExpression(entity).CommercePlatformId().Eval()
}

func TraverseStockReservationCommercePlatform(entity *stock_reservation.StockReservation) *stock_reservation.CommercePlatformRelationExpression {
	return stock_reservation.NewStockReservationExpression(entity).CommercePlatform()
}

func ExtractStockReservationInventoryId(entity *stock_reservation.StockReservation) (uint64, bool) {
	return stock_reservation.NewStockReservationExpression(entity).InventoryId().Eval()
}

func TraverseStockReservationInventory(entity *stock_reservation.StockReservation) *stock_reservation.InventoryRelationExpression {
	return stock_reservation.NewStockReservationExpression(entity).Inventory()
}

func ExtractStockReservationCustomerOrderId(entity *stock_reservation.StockReservation) (uint64, bool) {
	return stock_reservation.NewStockReservationExpression(entity).CustomerOrderId().Eval()
}

func TraverseStockReservationCustomerOrder(entity *stock_reservation.StockReservation) *stock_reservation.CustomerOrderRelationExpression {
	return stock_reservation.NewStockReservationExpression(entity).CustomerOrder()
}


```

Select every traversed field and relation. Never recover a
`TeaQLNotLoadedError` merely to supply a default, and never replace generated
Expression accessors with direct zero-value getters.

---

## TeaQL seven-language assist contract

Apply the verified Rust semantic ceiling while using only the exact GOLANG generated and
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
