# Field Assist: scalar_type_probe.optional_json

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `optionalJson()` / `updateOptionalJson(const std::optional<Json>&)`; changed `changedOptionalJson()`; evaluation `evalOptionalJson()`; expression `getOptionalJson()`.
- Scalar predicates: `withOptionalJsonIs`, `withOptionalJsonIsNot`, `withOptionalJsonGreaterThan`, `withOptionalJsonGreaterThanOrEqualTo`, `withOptionalJsonLessThan`, `withOptionalJsonLessThanOrEqualTo`. Arguments: `const Json&`.
- Range/set/null predicates: `withOptionalJsonBetween(lower, upper)`, `withOptionalJsonIn(std::span<const Json>)`, `withOptionalJsonNotIn(std::span<const Json>)`, `withOptionalJsonIsNull()`, `withOptionalJsonIsNotNull()`.
- Projection/order/group: `selectOptionalJson()`, `orderByOptionalJsonAsc()`, `orderByOptionalJsonDesc()`, `groupByOptionalJson()`.
- Group/count: `groupByOptionalJson()`, `groupByOptionalJsonAs(alias)`, `groupByOptionalJsonWithFunction(alias, function)`, `countOptionalJson()` and `countOptionalJsonAs(alias)`.
- Scalar aggregate: `sumOptionalJson()` uses alias `"sum_optional_json"`; `sumOptionalJsonAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgOptionalJson()` uses alias `"avg_optional_json"`; `avgOptionalJsonAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minOptionalJson()` uses alias `"min_optional_json"`; `minOptionalJsonAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxOptionalJson()` uses alias `"max_optional_json"`; `maxOptionalJsonAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.

Null alias: `withOptionalJsonIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withOptionalJsonIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
