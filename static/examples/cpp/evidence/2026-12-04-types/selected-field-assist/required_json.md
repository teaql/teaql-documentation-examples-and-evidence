# Field Assist: scalar_type_probe.required_json

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredJson()` / `updateRequiredJson(const std::optional<Json>&)`; changed `changedRequiredJson()`; evaluation `evalRequiredJson()`; expression `getRequiredJson()`.
- Scalar predicates: `withRequiredJsonIs`, `withRequiredJsonIsNot`, `withRequiredJsonGreaterThan`, `withRequiredJsonGreaterThanOrEqualTo`, `withRequiredJsonLessThan`, `withRequiredJsonLessThanOrEqualTo`. Arguments: `const Json&`.
- Range/set/null predicates: `withRequiredJsonBetween(lower, upper)`, `withRequiredJsonIn(std::span<const Json>)`, `withRequiredJsonNotIn(std::span<const Json>)`, `withRequiredJsonIsNull()`, `withRequiredJsonIsNotNull()`.
- Projection/order/group: `selectRequiredJson()`, `orderByRequiredJsonAsc()`, `orderByRequiredJsonDesc()`, `groupByRequiredJson()`.
- Group/count: `groupByRequiredJson()`, `groupByRequiredJsonAs(alias)`, `groupByRequiredJsonWithFunction(alias, function)`, `countRequiredJson()` and `countRequiredJsonAs(alias)`.
- Scalar aggregate: `sumRequiredJson()` uses alias `"sum_required_json"`; `sumRequiredJsonAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredJson()` uses alias `"avg_required_json"`; `avgRequiredJsonAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredJson()` uses alias `"min_required_json"`; `minRequiredJsonAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredJson()` uses alias `"max_required_json"`; `maxRequiredJsonAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.

Null alias: `withRequiredJsonIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredJsonIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
