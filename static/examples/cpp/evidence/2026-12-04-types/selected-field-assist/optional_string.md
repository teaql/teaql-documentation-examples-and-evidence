# Field Assist: scalar_type_probe.optional_string

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `optionalString()` / `updateOptionalString(const std::optional<String>&)`; changed `changedOptionalString()`; evaluation `evalOptionalString()`; expression `getOptionalString()`.
- Scalar predicates: `withOptionalStringIs`, `withOptionalStringIsNot`, `withOptionalStringGreaterThan`, `withOptionalStringGreaterThanOrEqualTo`, `withOptionalStringLessThan`, `withOptionalStringLessThanOrEqualTo`. Arguments: `std::string_view`.
- Range/set/null predicates: `withOptionalStringBetween(lower, upper)`, `withOptionalStringIn(std::span<const String>)`, `withOptionalStringNotIn(std::span<const String>)`, `withOptionalStringIsNull()`, `withOptionalStringIsNotNull()`.
- Projection/order/group: `selectOptionalString()`, `orderByOptionalStringAsc()`, `orderByOptionalStringDesc()`, `groupByOptionalString()`.
- Group/count: `groupByOptionalString()`, `groupByOptionalStringAs(alias)`, `groupByOptionalStringWithFunction(alias, function)`, `countOptionalString()` and `countOptionalStringAs(alias)`.
- Scalar aggregate: `sumOptionalString()` uses alias `"sum_optional_string"`; `sumOptionalStringAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgOptionalString()` uses alias `"avg_optional_string"`; `avgOptionalStringAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minOptionalString()` uses alias `"min_optional_string"`; `minOptionalStringAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxOptionalString()` uses alias `"max_optional_string"`; `maxOptionalStringAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Text predicates: `withOptionalStringContaining(text)`, `withOptionalStringStartingWith(text)`, `withOptionalStringEndingWith(text)`.

Null alias: `withOptionalStringIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withOptionalStringIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

Text predicate: `withOptionalStringNotContaining(value)`.

Text predicate: `withOptionalStringNotStartingWith(value)`.

Text predicate: `withOptionalStringNotEndingWith(value)`.

Text predicate: `withOptionalStringSoundingLike(value)`.

[Model/action index](../../../ASSIST.md)
