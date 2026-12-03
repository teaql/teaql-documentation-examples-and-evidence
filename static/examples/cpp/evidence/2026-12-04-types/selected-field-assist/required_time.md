# Field Assist: scalar_type_probe.required_time

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `requiredTime()` / `updateRequiredTime(std::string_view)`; changed `changedRequiredTime()`; evaluation `evalRequiredTime()`; expression `getRequiredTime()`.
- Scalar predicates: `withRequiredTimeIs`, `withRequiredTimeIsNot`, `withRequiredTimeGreaterThan`, `withRequiredTimeGreaterThanOrEqualTo`, `withRequiredTimeLessThan`, `withRequiredTimeLessThanOrEqualTo`. Arguments: `std::string_view`.
- Range/set/null predicates: `withRequiredTimeBetween(lower, upper)`, `withRequiredTimeIn(std::span<const String>)`, `withRequiredTimeNotIn(std::span<const String>)`, `withRequiredTimeIsNull()`, `withRequiredTimeIsNotNull()`.
- Projection/order/group: `selectRequiredTime()`, `orderByRequiredTimeAsc()`, `orderByRequiredTimeDesc()`, `groupByRequiredTime()`.
- Group/count: `groupByRequiredTime()`, `groupByRequiredTimeAs(alias)`, `groupByRequiredTimeWithFunction(alias, function)`, `countRequiredTime()` and `countRequiredTimeAs(alias)`.
- Scalar aggregate: `sumRequiredTime()` uses alias `"sum_required_time"`; `sumRequiredTimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgRequiredTime()` uses alias `"avg_required_time"`; `avgRequiredTimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minRequiredTime()` uses alias `"min_required_time"`; `minRequiredTimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxRequiredTime()` uses alias `"max_required_time"`; `maxRequiredTimeAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Text predicates: `withRequiredTimeContaining(text)`, `withRequiredTimeStartingWith(text)`, `withRequiredTimeEndingWith(text)`.

Null alias: `withRequiredTimeIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withRequiredTimeIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

Text predicate: `withRequiredTimeNotContaining(value)`.

Text predicate: `withRequiredTimeNotStartingWith(value)`.

Text predicate: `withRequiredTimeNotEndingWith(value)`.

Text predicate: `withRequiredTimeSoundingLike(value)`.

[Model/action index](../../../ASSIST.md)
