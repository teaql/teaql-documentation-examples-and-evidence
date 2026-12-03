# Field Assist: scalar_type_probe.required_datetime

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredDatetime()` / `updateRequiredDatetime(const Timestamp&)`; changed `changedRequiredDatetime()`; evaluation `evalRequiredDatetime()`; expression `getRequiredDatetime()`.
- Scalar predicates: `withRequiredDatetimeIs`, `withRequiredDatetimeIsNot`, `withRequiredDatetimeGreaterThan`, `withRequiredDatetimeGreaterThanOrEqualTo`, `withRequiredDatetimeLessThan`, `withRequiredDatetimeLessThanOrEqualTo`. Arguments: `const Timestamp&`.
- Range/set/null predicates: `withRequiredDatetimeBetween(lower, upper)`, `withRequiredDatetimeIn(std::span<const Timestamp>)`, `withRequiredDatetimeNotIn(std::span<const Timestamp>)`, `withRequiredDatetimeIsNull()`, `withRequiredDatetimeIsNotNull()`.
- Projection/order/group: `selectRequiredDatetime()`, `orderByRequiredDatetimeAsc()`, `orderByRequiredDatetimeDesc()`, `groupByRequiredDatetime()`.
- Group/count: `groupByRequiredDatetime()`, `groupByRequiredDatetimeAs(alias)`, `groupByRequiredDatetimeWithFunction(alias, function)`, `countRequiredDatetime()` and `countRequiredDatetimeAs(alias)`.
- Scalar aggregate: `sumRequiredDatetime()` uses alias `"sum_required_datetime"`; `sumRequiredDatetimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredDatetime()` uses alias `"avg_required_datetime"`; `avgRequiredDatetimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredDatetime()` uses alias `"min_required_datetime"`; `minRequiredDatetimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredDatetime()` uses alias `"max_required_datetime"`; `maxRequiredDatetimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.

Null alias: `withRequiredDatetimeIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredDatetimeIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
