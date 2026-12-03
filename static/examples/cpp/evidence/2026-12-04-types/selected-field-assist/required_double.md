# Field Assist: scalar_type_probe.required_double

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredDouble()` / `updateRequiredDouble(const double&)`; changed `changedRequiredDouble()`; evaluation `evalRequiredDouble()`; expression `getRequiredDouble()`.
- Scalar predicates: `withRequiredDoubleIs`, `withRequiredDoubleIsNot`, `withRequiredDoubleGreaterThan`, `withRequiredDoubleGreaterThanOrEqualTo`, `withRequiredDoubleLessThan`, `withRequiredDoubleLessThanOrEqualTo`. Arguments: `const double&`.
- Range/set/null predicates: `withRequiredDoubleBetween(lower, upper)`, `withRequiredDoubleIn(std::span<const double>)`, `withRequiredDoubleNotIn(std::span<const double>)`, `withRequiredDoubleIsNull()`, `withRequiredDoubleIsNotNull()`.
- Projection/order/group: `selectRequiredDouble()`, `orderByRequiredDoubleAsc()`, `orderByRequiredDoubleDesc()`, `groupByRequiredDouble()`.
- Group/count: `groupByRequiredDouble()`, `groupByRequiredDoubleAs(alias)`, `groupByRequiredDoubleWithFunction(alias, function)`, `countRequiredDouble()` and `countRequiredDoubleAs(alias)`.
- Scalar aggregate: `sumRequiredDouble()` uses alias `"sum_required_double"`; `sumRequiredDoubleAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredDouble()` uses alias `"avg_required_double"`; `avgRequiredDoubleAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredDouble()` uses alias `"min_required_double"`; `minRequiredDoubleAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredDouble()` uses alias `"max_required_double"`; `maxRequiredDoubleAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Statistical aggregate: `standardDeviationRequiredDouble()` and `standardDeviationRequiredDoubleAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `squareRootOfPopulationStandardDeviationRequiredDouble()` and `squareRootOfPopulationStandardDeviationRequiredDoubleAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `sampleVarianceRequiredDouble()` and `sampleVarianceRequiredDoubleAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `samplePopulationVarianceRequiredDouble()` and `samplePopulationVarianceRequiredDoubleAs(alias)`; SQLite requires the corresponding SQL function.

Null alias: `withRequiredDoubleIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredDoubleIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
