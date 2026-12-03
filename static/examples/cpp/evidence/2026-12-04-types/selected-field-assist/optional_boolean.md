# Field Assist: scalar_type_probe.optional_boolean

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `optionalBoolean()` / `updateOptionalBoolean(const std::optional<bool>&)`; changed `changedOptionalBoolean()`; evaluation `evalOptionalBoolean()`; expression `getOptionalBoolean()`.
- Scalar predicates: `withOptionalBooleanIs`, `withOptionalBooleanIsNot`, `withOptionalBooleanGreaterThan`, `withOptionalBooleanGreaterThanOrEqualTo`, `withOptionalBooleanLessThan`, `withOptionalBooleanLessThanOrEqualTo`. Arguments: `const bool&`.
- Range/set/null predicates: `withOptionalBooleanBetween(lower, upper)`, `withOptionalBooleanIn(std::span<const bool>)`, `withOptionalBooleanNotIn(std::span<const bool>)`, `withOptionalBooleanIsNull()`, `withOptionalBooleanIsNotNull()`.
- Projection/order/group: `selectOptionalBoolean()`, `orderByOptionalBooleanAsc()`, `orderByOptionalBooleanDesc()`, `groupByOptionalBoolean()`.
- Group/count: `groupByOptionalBoolean()`, `groupByOptionalBooleanAs(alias)`, `groupByOptionalBooleanWithFunction(alias, function)`, `countOptionalBoolean()` and `countOptionalBooleanAs(alias)`.
- Scalar aggregate: `sumOptionalBoolean()` uses alias `"sum_optional_boolean"`; `sumOptionalBooleanAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgOptionalBoolean()` uses alias `"avg_optional_boolean"`; `avgOptionalBooleanAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minOptionalBoolean()` uses alias `"min_optional_boolean"`; `minOptionalBooleanAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxOptionalBoolean()` uses alias `"max_optional_boolean"`; `maxOptionalBooleanAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Boolean predicates: `whichAreOptionalBoolean()`, `whichAreNotOptionalBoolean()`.

Null alias: `withOptionalBooleanIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withOptionalBooleanIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
