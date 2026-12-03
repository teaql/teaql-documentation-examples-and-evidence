# Field Assist: scalar_type_probe.required_decimal

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredDecimal()` / `updateRequiredDecimal(const Decimal&)`; changed `changedRequiredDecimal()`; evaluation `evalRequiredDecimal()`; expression `getRequiredDecimal()`.
- Scalar predicates: `withRequiredDecimalIs`, `withRequiredDecimalIsNot`, `withRequiredDecimalGreaterThan`, `withRequiredDecimalGreaterThanOrEqualTo`, `withRequiredDecimalLessThan`, `withRequiredDecimalLessThanOrEqualTo`. Arguments: `const Decimal&`.
- Range/set/null predicates: `withRequiredDecimalBetween(lower, upper)`, `withRequiredDecimalIn(std::span<const Decimal>)`, `withRequiredDecimalNotIn(std::span<const Decimal>)`, `withRequiredDecimalIsNull()`, `withRequiredDecimalIsNotNull()`.
- Projection/order/group: `selectRequiredDecimal()`, `orderByRequiredDecimalAsc()`, `orderByRequiredDecimalDesc()`, `groupByRequiredDecimal()`.
- Group/count: `groupByRequiredDecimal()`, `groupByRequiredDecimalAs(alias)`, `groupByRequiredDecimalWithFunction(alias, function)`, `countRequiredDecimal()` and `countRequiredDecimalAs(alias)`.
- Scalar aggregate: `sumRequiredDecimal()` uses alias `"sum_required_decimal"`; `sumRequiredDecimalAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredDecimal()` uses alias `"avg_required_decimal"`; `avgRequiredDecimalAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredDecimal()` uses alias `"min_required_decimal"`; `minRequiredDecimalAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredDecimal()` uses alias `"max_required_decimal"`; `maxRequiredDecimalAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Statistical aggregate: `standardDeviationRequiredDecimal()` and `standardDeviationRequiredDecimalAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `squareRootOfPopulationStandardDeviationRequiredDecimal()` and `squareRootOfPopulationStandardDeviationRequiredDecimalAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `sampleVarianceRequiredDecimal()` and `sampleVarianceRequiredDecimalAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `samplePopulationVarianceRequiredDecimal()` and `samplePopulationVarianceRequiredDecimalAs(alias)`; SQLite requires the corresponding SQL function.

Null alias: `withRequiredDecimalIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredDecimalIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
