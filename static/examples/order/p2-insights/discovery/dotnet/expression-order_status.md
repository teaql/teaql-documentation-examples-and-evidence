<!-- ephemeral -->

# .NET Assist — Expression `OrderStatus`

The generated E facade preserves Value, loaded null, and NotLoaded. `Eval()`
returns a native nullable value for the first two and throws
`TeaQLNotLoadedException` for the third. `OrIfNull` is null-only and never hides
NotLoaded.

```csharp
using Generated;
using Generated.Models;

public static class OrderStatusExpressionAssist
{
    public static long? ExtractOrderStatusId(OrderStatus entity) =>
        E.OrderStatus(entity).Id().Eval();

    public static long? ExtractOrderStatusIdOrIfNull(OrderStatus entity, long? fallback) =>
        E.OrderStatus(entity).Id().OrIfNull(fallback);

    public static string ExtractOrderStatusName(OrderStatus entity) =>
        E.OrderStatus(entity).Name().Eval();

    public static string ExtractOrderStatusNameOrIfNull(OrderStatus entity, string fallback) =>
        E.OrderStatus(entity).Name().OrIfNull(fallback);

    public static string ExtractOrderStatusCode(OrderStatus entity) =>
        E.OrderStatus(entity).Code().Eval();

    public static string ExtractOrderStatusCodeOrIfNull(OrderStatus entity, string fallback) =>
        E.OrderStatus(entity).Code().OrIfNull(fallback);

    public static decimal? ExtractOrderStatusDisplayOrder(OrderStatus entity) =>
        E.OrderStatus(entity).DisplayOrder().Eval();

    public static decimal? ExtractOrderStatusDisplayOrderOrIfNull(OrderStatus entity, decimal? fallback) =>
        E.OrderStatus(entity).DisplayOrder().OrIfNull(fallback);

    public static long? ExtractOrderStatusVersion(OrderStatus entity) =>
        E.OrderStatus(entity).Version().Eval();

    public static long? ExtractOrderStatusVersionOrIfNull(OrderStatus entity, long? fallback) =>
        E.OrderStatus(entity).Version().OrIfNull(fallback);

    public static long? ExtractOrderStatusCommercePlatformId(OrderStatus entity) =>
        E.OrderStatus(entity).CommercePlatformId().Eval();

    public static CommercePlatform TraverseOrderStatusCommercePlatform(OrderStatus entity) =>
        E.OrderStatus(entity).CommercePlatform().Eval();

    public static int? AggregateOrderStatusCustomerOrderListSize(OrderStatus entity) =>
        E.OrderStatus(entity).CustomerOrderList().Size().Eval();

    public static long? FirstOrderStatusCustomerOrderListId(OrderStatus entity) =>
        E.OrderStatus(entity).CustomerOrderList().First().Id().Eval();

    public static long? GetOrderStatusCustomerOrderListId(OrderStatus entity, int index) =>
        E.OrderStatus(entity).CustomerOrderList().Get(index).Id().Eval();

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
