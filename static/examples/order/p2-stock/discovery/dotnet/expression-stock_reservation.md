<!-- ephemeral -->

# .NET Assist — Expression `StockReservation`

The generated E facade preserves Value, loaded null, and NotLoaded. `Eval()`
returns a native nullable value for the first two and throws
`TeaQLNotLoadedException` for the third. `OrIfNull` is null-only and never hides
NotLoaded.

```csharp
using Generated;
using Generated.Models;

public static class StockReservationExpressionAssist
{
    public static long? ExtractStockReservationId(StockReservation entity) =>
        E.StockReservation(entity).Id().Eval();

    public static long? ExtractStockReservationIdOrIfNull(StockReservation entity, long? fallback) =>
        E.StockReservation(entity).Id().OrIfNull(fallback);

    public static string ExtractStockReservationRequestKey(StockReservation entity) =>
        E.StockReservation(entity).RequestKey().Eval();

    public static string ExtractStockReservationRequestKeyOrIfNull(StockReservation entity, string fallback) =>
        E.StockReservation(entity).RequestKey().OrIfNull(fallback);

    public static string ExtractStockReservationBuyerReference(StockReservation entity) =>
        E.StockReservation(entity).BuyerReference().Eval();

    public static string ExtractStockReservationBuyerReferenceOrIfNull(StockReservation entity, string fallback) =>
        E.StockReservation(entity).BuyerReference().OrIfNull(fallback);

    public static long? ExtractStockReservationQuantity(StockReservation entity) =>
        E.StockReservation(entity).Quantity().Eval();

    public static long? ExtractStockReservationQuantityOrIfNull(StockReservation entity, long? fallback) =>
        E.StockReservation(entity).Quantity().OrIfNull(fallback);

    public static System.DateTime? ExtractStockReservationCreateTime(StockReservation entity) =>
        E.StockReservation(entity).CreateTime().Eval();

    public static System.DateTime? ExtractStockReservationCreateTimeOrIfNull(StockReservation entity, System.DateTime? fallback) =>
        E.StockReservation(entity).CreateTime().OrIfNull(fallback);

    public static System.DateTime? ExtractStockReservationUpdateTime(StockReservation entity) =>
        E.StockReservation(entity).UpdateTime().Eval();

    public static System.DateTime? ExtractStockReservationUpdateTimeOrIfNull(StockReservation entity, System.DateTime? fallback) =>
        E.StockReservation(entity).UpdateTime().OrIfNull(fallback);

    public static string ExtractStockReservationOrderNumber(StockReservation entity) =>
        E.StockReservation(entity).OrderNumber().Eval();

    public static string ExtractStockReservationOrderNumberOrIfNull(StockReservation entity, string fallback) =>
        E.StockReservation(entity).OrderNumber().OrIfNull(fallback);

    public static string ExtractStockReservationSkuCode(StockReservation entity) =>
        E.StockReservation(entity).SkuCode().Eval();

    public static string ExtractStockReservationSkuCodeOrIfNull(StockReservation entity, string fallback) =>
        E.StockReservation(entity).SkuCode().OrIfNull(fallback);

    public static long? ExtractStockReservationVersion(StockReservation entity) =>
        E.StockReservation(entity).Version().Eval();

    public static long? ExtractStockReservationVersionOrIfNull(StockReservation entity, long? fallback) =>
        E.StockReservation(entity).Version().OrIfNull(fallback);

    public static long? ExtractStockReservationCommercePlatformId(StockReservation entity) =>
        E.StockReservation(entity).CommercePlatformId().Eval();

    public static CommercePlatform TraverseStockReservationCommercePlatform(StockReservation entity) =>
        E.StockReservation(entity).CommercePlatform().Eval();

    public static long? ExtractStockReservationInventoryId(StockReservation entity) =>
        E.StockReservation(entity).InventoryId().Eval();

    public static Inventory TraverseStockReservationInventory(StockReservation entity) =>
        E.StockReservation(entity).Inventory().Eval();

    public static long? ExtractStockReservationCustomerOrderId(StockReservation entity) =>
        E.StockReservation(entity).CustomerOrderId().Eval();

    public static CustomerOrder TraverseStockReservationCustomerOrder(StockReservation entity) =>
        E.StockReservation(entity).CustomerOrder().Eval();

}
```

Select every traversed field and relation. Never catch
`TeaQLNotLoadedException` merely to supply a default, and never replace the
generated E facade with null-conditional access.

---

## TeaQL seven-language assist contract

Apply the verified Rust semantic ceiling while using only the exact DOTNET generated and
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
