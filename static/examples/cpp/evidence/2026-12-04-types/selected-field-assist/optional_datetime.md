# Field Assist: scalar_type_probe.optional_datetime

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `optionalDatetime()` / `updateOptionalDatetime(const std::optional<Timestamp>&)`; changed `changedOptionalDatetime()`; evaluation `evalOptionalDatetime()`; expression `getOptionalDatetime()`.
- Scalar predicates: `withOptionalDatetimeIs`, `withOptionalDatetimeIsNot`, `withOptionalDatetimeGreaterThan`, `withOptionalDatetimeGreaterThanOrEqualTo`, `withOptionalDatetimeLessThan`, `withOptionalDatetimeLessThanOrEqualTo`. Arguments: `const Timestamp&`.
- Range/set/null predicates: `withOptionalDatetimeBetween(lower, upper)`, `withOptionalDatetimeIn(std::span<const Timestamp>)`, `withOptionalDatetimeNotIn(std::span<const Timestamp>)`, `withOptionalDatetimeIsNull()`, `withOptionalDatetimeIsNotNull()`.
- Projection/order/group: `selectOptionalDatetime()`, `orderByOptionalDatetimeAsc()`, `orderByOptionalDatetimeDesc()`, `groupByOptionalDatetime()`.
- Group/count: `groupByOptionalDatetime()`, `groupByOptionalDatetimeAs(alias)`, `groupByOptionalDatetimeWithFunction(alias, function)`, `countOptionalDatetime()` and `countOptionalDatetimeAs(alias)`.
- Scalar aggregate: `sumOptionalDatetime()` uses alias `"sum_optional_datetime"`; `sumOptionalDatetimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgOptionalDatetime()` uses alias `"avg_optional_datetime"`; `avgOptionalDatetimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minOptionalDatetime()` uses alias `"min_optional_datetime"`; `minOptionalDatetimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxOptionalDatetime()` uses alias `"max_optional_datetime"`; `maxOptionalDatetimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.

Null alias: `withOptionalDatetimeIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withOptionalDatetimeIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
