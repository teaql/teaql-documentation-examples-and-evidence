# Field Assist: scalar_type_probe.required_date

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredDate()` / `updateRequiredDate(const Date&)`; changed `changedRequiredDate()`; evaluation `evalRequiredDate()`; expression `getRequiredDate()`.
- Scalar predicates: `withRequiredDateIs`, `withRequiredDateIsNot`, `withRequiredDateGreaterThan`, `withRequiredDateGreaterThanOrEqualTo`, `withRequiredDateLessThan`, `withRequiredDateLessThanOrEqualTo`. Arguments: `const Date&`.
- Range/set/null predicates: `withRequiredDateBetween(lower, upper)`, `withRequiredDateIn(std::span<const Date>)`, `withRequiredDateNotIn(std::span<const Date>)`, `withRequiredDateIsNull()`, `withRequiredDateIsNotNull()`.
- Projection/order/group: `selectRequiredDate()`, `orderByRequiredDateAsc()`, `orderByRequiredDateDesc()`, `groupByRequiredDate()`.
- Group/count: `groupByRequiredDate()`, `groupByRequiredDateAs(alias)`, `groupByRequiredDateWithFunction(alias, function)`, `countRequiredDate()` and `countRequiredDateAs(alias)`.
- Scalar aggregate: `sumRequiredDate()` uses alias `"sum_required_date"`; `sumRequiredDateAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredDate()` uses alias `"avg_required_date"`; `avgRequiredDateAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredDate()` uses alias `"min_required_date"`; `minRequiredDateAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredDate()` uses alias `"max_required_date"`; `maxRequiredDateAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.

Null alias: `withRequiredDateIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredDateIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

Date predicates: `withRequiredDateBefore(value)`, `withRequiredDateAfter(value)` and `withRequiredDateBetween(from, to)`.

[Model/action index](../../../ASSIST.md)
