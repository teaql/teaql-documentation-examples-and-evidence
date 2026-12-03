# Field Assist: scalar_type_probe.large_text

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `largeText()` / `updateLargeText(const std::optional<String>&)`; changed `changedLargeText()`; evaluation `evalLargeText()`; expression `getLargeText()`.
- Scalar predicates: `withLargeTextIs`, `withLargeTextIsNot`, `withLargeTextGreaterThan`, `withLargeTextGreaterThanOrEqualTo`, `withLargeTextLessThan`, `withLargeTextLessThanOrEqualTo`. Arguments: `std::string_view`.
- Range/set/null predicates: `withLargeTextBetween(lower, upper)`, `withLargeTextIn(std::span<const String>)`, `withLargeTextNotIn(std::span<const String>)`, `withLargeTextIsNull()`, `withLargeTextIsNotNull()`.
- Projection/order/group: `selectLargeText()`, `orderByLargeTextAsc()`, `orderByLargeTextDesc()`, `groupByLargeText()`.
- Group/count: `groupByLargeText()`, `groupByLargeTextAs(alias)`, `groupByLargeTextWithFunction(alias, function)`, `countLargeText()` and `countLargeTextAs(alias)`.
- Scalar aggregate: `sumLargeText()` uses alias `"sum_large_text"`; `sumLargeTextAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgLargeText()` uses alias `"avg_large_text"`; `avgLargeTextAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minLargeText()` uses alias `"min_large_text"`; `minLargeTextAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxLargeText()` uses alias `"max_large_text"`; `maxLargeTextAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.

Null alias: `withLargeTextIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withLargeTextIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
