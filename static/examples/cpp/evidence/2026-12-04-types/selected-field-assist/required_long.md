# Field Assist: scalar_type_probe.required_long

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredLong()` / `updateRequiredLong(const std::int64_t&)`; changed `changedRequiredLong()`; evaluation `evalRequiredLong()`; expression `getRequiredLong()`.
- Scalar predicates: `withRequiredLongIs`, `withRequiredLongIsNot`, `withRequiredLongGreaterThan`, `withRequiredLongGreaterThanOrEqualTo`, `withRequiredLongLessThan`, `withRequiredLongLessThanOrEqualTo`. Arguments: `const std::int64_t&`.
- Range/set/null predicates: `withRequiredLongBetween(lower, upper)`, `withRequiredLongIn(std::span<const std::int64_t>)`, `withRequiredLongNotIn(std::span<const std::int64_t>)`, `withRequiredLongIsNull()`, `withRequiredLongIsNotNull()`.
- Projection/order/group: `selectRequiredLong()`, `orderByRequiredLongAsc()`, `orderByRequiredLongDesc()`, `groupByRequiredLong()`.
- Group/count: `groupByRequiredLong()`, `groupByRequiredLongAs(alias)`, `groupByRequiredLongWithFunction(alias, function)`, `countRequiredLong()` and `countRequiredLongAs(alias)`.
- Scalar aggregate: `sumRequiredLong()` uses alias `"sum_required_long"`; `sumRequiredLongAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredLong()` uses alias `"avg_required_long"`; `avgRequiredLongAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredLong()` uses alias `"min_required_long"`; `minRequiredLongAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredLong()` uses alias `"max_required_long"`; `maxRequiredLongAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Statistical aggregate: `standardDeviationRequiredLong()` and `standardDeviationRequiredLongAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `squareRootOfPopulationStandardDeviationRequiredLong()` and `squareRootOfPopulationStandardDeviationRequiredLongAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `sampleVarianceRequiredLong()` and `sampleVarianceRequiredLongAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `samplePopulationVarianceRequiredLong()` and `samplePopulationVarianceRequiredLongAs(alias)`; SQLite requires the corresponding SQL function.

Null alias: `withRequiredLongIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredLongIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
