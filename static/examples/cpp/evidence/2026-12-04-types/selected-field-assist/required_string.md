# Field Assist: scalar_type_probe.required_string

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredString()` / `updateRequiredString(std::string_view)`; changed `changedRequiredString()`; evaluation `evalRequiredString()`; expression `getRequiredString()`.
- Scalar predicates: `withRequiredStringIs`, `withRequiredStringIsNot`, `withRequiredStringGreaterThan`, `withRequiredStringGreaterThanOrEqualTo`, `withRequiredStringLessThan`, `withRequiredStringLessThanOrEqualTo`. Arguments: `std::string_view`.
- Range/set/null predicates: `withRequiredStringBetween(lower, upper)`, `withRequiredStringIn(std::span<const String>)`, `withRequiredStringNotIn(std::span<const String>)`, `withRequiredStringIsNull()`, `withRequiredStringIsNotNull()`.
- Projection/order/group: `selectRequiredString()`, `orderByRequiredStringAsc()`, `orderByRequiredStringDesc()`, `groupByRequiredString()`.
- Group/count: `groupByRequiredString()`, `groupByRequiredStringAs(alias)`, `groupByRequiredStringWithFunction(alias, function)`, `countRequiredString()` and `countRequiredStringAs(alias)`.
- Scalar aggregate: `sumRequiredString()` uses alias `"sum_required_string"`; `sumRequiredStringAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredString()` uses alias `"avg_required_string"`; `avgRequiredStringAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredString()` uses alias `"min_required_string"`; `minRequiredStringAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredString()` uses alias `"max_required_string"`; `maxRequiredStringAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Text predicates: `withRequiredStringContaining(text)`, `withRequiredStringStartingWith(text)`, `withRequiredStringEndingWith(text)`.

Null alias: `withRequiredStringIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredStringIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

Text predicate: `withRequiredStringNotContaining(value)`.

Text predicate: `withRequiredStringNotStartingWith(value)`.

Text predicate: `withRequiredStringNotEndingWith(value)`.

Text predicate: `withRequiredStringSoundingLike(value)`.

[Model/action index](../../../ASSIST.md)
