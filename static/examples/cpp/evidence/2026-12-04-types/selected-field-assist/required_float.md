# Field Assist: scalar_type_probe.required_float

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredFloat()` / `updateRequiredFloat(const float&)`; changed `changedRequiredFloat()`; evaluation `evalRequiredFloat()`; expression `getRequiredFloat()`.
- Scalar predicates: `withRequiredFloatIs`, `withRequiredFloatIsNot`, `withRequiredFloatGreaterThan`, `withRequiredFloatGreaterThanOrEqualTo`, `withRequiredFloatLessThan`, `withRequiredFloatLessThanOrEqualTo`. Arguments: `const float&`.
- Range/set/null predicates: `withRequiredFloatBetween(lower, upper)`, `withRequiredFloatIn(std::span<const float>)`, `withRequiredFloatNotIn(std::span<const float>)`, `withRequiredFloatIsNull()`, `withRequiredFloatIsNotNull()`.
- Projection/order/group: `selectRequiredFloat()`, `orderByRequiredFloatAsc()`, `orderByRequiredFloatDesc()`, `groupByRequiredFloat()`.
- Group/count: `groupByRequiredFloat()`, `groupByRequiredFloatAs(alias)`, `groupByRequiredFloatWithFunction(alias, function)`, `countRequiredFloat()` and `countRequiredFloatAs(alias)`.
- Scalar aggregate: `sumRequiredFloat()` uses alias `"sum_required_float"`; `sumRequiredFloatAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredFloat()` uses alias `"avg_required_float"`; `avgRequiredFloatAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredFloat()` uses alias `"min_required_float"`; `minRequiredFloatAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredFloat()` uses alias `"max_required_float"`; `maxRequiredFloatAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Statistical aggregate: `standardDeviationRequiredFloat()` and `standardDeviationRequiredFloatAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `squareRootOfPopulationStandardDeviationRequiredFloat()` and `squareRootOfPopulationStandardDeviationRequiredFloatAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `sampleVarianceRequiredFloat()` and `sampleVarianceRequiredFloatAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `samplePopulationVarianceRequiredFloat()` and `samplePopulationVarianceRequiredFloatAs(alias)`; SQLite requires the corresponding SQL function.

Null alias: `withRequiredFloatIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredFloatIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
