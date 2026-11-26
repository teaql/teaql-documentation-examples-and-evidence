<!-- ephemeral -->

# Go Assist — Expression `Tenant Commerce Platform`

The generated Expression facade preserves Value, loaded null, and NotLoaded.
`Eval()` returns `(value, present)` for the first two and panics with
`TeaQLNotLoadedError` for the third. `OrElse` is null-only and never hides
NotLoaded.

```go
package assist_expression

import "order-workflow-service-core-workspace/lib/commerce_platform"

func ExtractCommercePlatformId(entity *commerce_platform.CommercePlatform) (uint64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).Id().Eval()
}

func ExtractCommercePlatformIdOrElse(entity *commerce_platform.CommercePlatform, fallback uint64) uint64 {
	return commerce_platform.NewCommercePlatformExpression(entity).Id().OrElse(fallback)
}

func ExtractCommercePlatformName(entity *commerce_platform.CommercePlatform) (string, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).Name().Eval()
}

func ExtractCommercePlatformNameOrElse(entity *commerce_platform.CommercePlatform, fallback string) string {
	return commerce_platform.NewCommercePlatformExpression(entity).Name().OrElse(fallback)
}

func ExtractCommercePlatformCreateTime(entity *commerce_platform.CommercePlatform) (time.Time, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).CreateTime().Eval()
}

func ExtractCommercePlatformCreateTimeOrElse(entity *commerce_platform.CommercePlatform, fallback time.Time) time.Time {
	return commerce_platform.NewCommercePlatformExpression(entity).CreateTime().OrElse(fallback)
}

func ExtractCommercePlatformUpdateTime(entity *commerce_platform.CommercePlatform) (time.Time, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).UpdateTime().Eval()
}

func ExtractCommercePlatformUpdateTimeOrElse(entity *commerce_platform.CommercePlatform, fallback time.Time) time.Time {
	return commerce_platform.NewCommercePlatformExpression(entity).UpdateTime().OrElse(fallback)
}

func ExtractCommercePlatformTenantKey(entity *commerce_platform.CommercePlatform) (string, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).TenantKey().Eval()
}

func ExtractCommercePlatformTenantKeyOrElse(entity *commerce_platform.CommercePlatform, fallback string) string {
	return commerce_platform.NewCommercePlatformExpression(entity).TenantKey().OrElse(fallback)
}

func ExtractCommercePlatformReservationSequence(entity *commerce_platform.CommercePlatform) (int64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).ReservationSequence().Eval()
}

func ExtractCommercePlatformReservationSequenceOrElse(entity *commerce_platform.CommercePlatform, fallback int64) int64 {
	return commerce_platform.NewCommercePlatformExpression(entity).ReservationSequence().OrElse(fallback)
}

func ExtractCommercePlatformVersion(entity *commerce_platform.CommercePlatform) (int64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).Version().Eval()
}

func ExtractCommercePlatformVersionOrElse(entity *commerce_platform.CommercePlatform, fallback int64) int64 {
	return commerce_platform.NewCommercePlatformExpression(entity).Version().OrElse(fallback)
}

func AggregateCommercePlatformOrderStatusListSize(entity *commerce_platform.CommercePlatform) (int, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).OrderStatusList().Size().Eval()
}

func FirstCommercePlatformOrderStatusListId(entity *commerce_platform.CommercePlatform) (uint64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).OrderStatusList().First().Id().Eval()
}

func GetCommercePlatformOrderStatusListId(entity *commerce_platform.CommercePlatform, index int) (uint64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).OrderStatusList().Get(index).Id().Eval()
}

func AggregateCommercePlatformCustomerOrderListSize(entity *commerce_platform.CommercePlatform) (int, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).CustomerOrderList().Size().Eval()
}

func FirstCommercePlatformCustomerOrderListId(entity *commerce_platform.CommercePlatform) (uint64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).CustomerOrderList().First().Id().Eval()
}

func GetCommercePlatformCustomerOrderListId(entity *commerce_platform.CommercePlatform, index int) (uint64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).CustomerOrderList().Get(index).Id().Eval()
}

func AggregateCommercePlatformInventoryListSize(entity *commerce_platform.CommercePlatform) (int, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).InventoryList().Size().Eval()
}

func FirstCommercePlatformInventoryListId(entity *commerce_platform.CommercePlatform) (uint64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).InventoryList().First().Id().Eval()
}

func GetCommercePlatformInventoryListId(entity *commerce_platform.CommercePlatform, index int) (uint64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).InventoryList().Get(index).Id().Eval()
}

func AggregateCommercePlatformStockReservationListSize(entity *commerce_platform.CommercePlatform) (int, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).StockReservationList().Size().Eval()
}

func FirstCommercePlatformStockReservationListId(entity *commerce_platform.CommercePlatform) (uint64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).StockReservationList().First().Id().Eval()
}

func GetCommercePlatformStockReservationListId(entity *commerce_platform.CommercePlatform, index int) (uint64, bool) {
	return commerce_platform.NewCommercePlatformExpression(entity).StockReservationList().Get(index).Id().Eval()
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
