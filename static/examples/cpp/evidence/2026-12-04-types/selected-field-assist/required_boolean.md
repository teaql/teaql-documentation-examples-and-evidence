# Field Assist: scalar_type_probe.required_boolean

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredBoolean()` / `updateRequiredBoolean(const bool&)`; changed `changedRequiredBoolean()`; evaluation `evalRequiredBoolean()`; expression `getRequiredBoolean()`.
- Scalar predicates: `withRequiredBooleanIs`, `withRequiredBooleanIsNot`, `withRequiredBooleanGreaterThan`, `withRequiredBooleanGreaterThanOrEqualTo`, `withRequiredBooleanLessThan`, `withRequiredBooleanLessThanOrEqualTo`. Arguments: `const bool&`.
- Range/set/null predicates: `withRequiredBooleanBetween(lower, upper)`, `withRequiredBooleanIn(std::span<const bool>)`, `withRequiredBooleanNotIn(std::span<const bool>)`, `withRequiredBooleanIsNull()`, `withRequiredBooleanIsNotNull()`.
- Projection/order/group: `selectRequiredBoolean()`, `orderByRequiredBooleanAsc()`, `orderByRequiredBooleanDesc()`, `groupByRequiredBoolean()`.
- Group/count: `groupByRequiredBoolean()`, `groupByRequiredBooleanAs(alias)`, `groupByRequiredBooleanWithFunction(alias, function)`, `countRequiredBoolean()` and `countRequiredBooleanAs(alias)`.
- Scalar aggregate: `sumRequiredBoolean()` uses alias `"sum_required_boolean"`; `sumRequiredBooleanAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredBoolean()` uses alias `"avg_required_boolean"`; `avgRequiredBooleanAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredBoolean()` uses alias `"min_required_boolean"`; `minRequiredBooleanAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredBoolean()` uses alias `"max_required_boolean"`; `maxRequiredBooleanAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Boolean predicates: `whichAreRequiredBoolean()`, `whichAreNotRequiredBoolean()`.

Null alias: `withRequiredBooleanIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredBooleanIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
