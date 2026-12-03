# Field Assist: scalar_type_probe.required_integer

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredInteger()` / `updateRequiredInteger(const std::int64_t&)`; changed `changedRequiredInteger()`; evaluation `evalRequiredInteger()`; expression `getRequiredInteger()`.
- Scalar predicates: `withRequiredIntegerIs`, `withRequiredIntegerIsNot`, `withRequiredIntegerGreaterThan`, `withRequiredIntegerGreaterThanOrEqualTo`, `withRequiredIntegerLessThan`, `withRequiredIntegerLessThanOrEqualTo`. Arguments: `const std::int64_t&`.
- Range/set/null predicates: `withRequiredIntegerBetween(lower, upper)`, `withRequiredIntegerIn(std::span<const std::int64_t>)`, `withRequiredIntegerNotIn(std::span<const std::int64_t>)`, `withRequiredIntegerIsNull()`, `withRequiredIntegerIsNotNull()`.
- Projection/order/group: `selectRequiredInteger()`, `orderByRequiredIntegerAsc()`, `orderByRequiredIntegerDesc()`, `groupByRequiredInteger()`.
- Group/count: `groupByRequiredInteger()`, `groupByRequiredIntegerAs(alias)`, `groupByRequiredIntegerWithFunction(alias, function)`, `countRequiredInteger()` and `countRequiredIntegerAs(alias)`.
- Scalar aggregate: `sumRequiredInteger()` uses alias `"sum_required_integer"`; `sumRequiredIntegerAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredInteger()` uses alias `"avg_required_integer"`; `avgRequiredIntegerAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredInteger()` uses alias `"min_required_integer"`; `minRequiredIntegerAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredInteger()` uses alias `"max_required_integer"`; `maxRequiredIntegerAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Statistical aggregate: `standardDeviationRequiredInteger()` and `standardDeviationRequiredIntegerAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `squareRootOfPopulationStandardDeviationRequiredInteger()` and `squareRootOfPopulationStandardDeviationRequiredIntegerAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `sampleVarianceRequiredInteger()` and `sampleVarianceRequiredIntegerAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `samplePopulationVarianceRequiredInteger()` and `samplePopulationVarianceRequiredIntegerAs(alias)`; SQLite requires the corresponding SQL function.

Null alias: `withRequiredIntegerIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredIntegerIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
