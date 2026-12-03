# Field Assist: school.student_capacity

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `studentCapacity()` / `updateStudentCapacity(const std::int64_t&)`; changed `changedStudentCapacity()`; evaluation `evalStudentCapacity()`; expression `getStudentCapacity()`.
- Scalar predicates: `withStudentCapacityIs`, `withStudentCapacityIsNot`, `withStudentCapacityGreaterThan`, `withStudentCapacityGreaterThanOrEqualTo`, `withStudentCapacityLessThan`, `withStudentCapacityLessThanOrEqualTo`. Arguments: `const std::int64_t&`.
- Range/set/null predicates: `withStudentCapacityBetween(lower, upper)`, `withStudentCapacityIn(std::span<const std::int64_t>)`, `withStudentCapacityNotIn(std::span<const std::int64_t>)`, `withStudentCapacityIsNull()`, `withStudentCapacityIsNotNull()`.
- Projection/order/group: `selectStudentCapacity()`, `orderByStudentCapacityAsc()`, `orderByStudentCapacityDesc()`, `groupByStudentCapacity()`.
- Group/count: `groupByStudentCapacity()`, `groupByStudentCapacityAs(alias)`, `groupByStudentCapacityWithFunction(alias, function)`, `countStudentCapacity()` and `countStudentCapacityAs(alias)`.
- Scalar aggregate: `sumStudentCapacity()` uses alias `"sum_student_capacity"`; `sumStudentCapacityAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `avgStudentCapacity()` uses alias `"avg_student_capacity"`; `avgStudentCapacityAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `minStudentCapacity()` uses alias `"min_student_capacity"`; `minStudentCapacityAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Scalar aggregate: `maxStudentCapacity()` uses alias `"max_student_capacity"`; `maxStudentCapacityAs(alias)` sets an explicit result alias. Use executeForRows for aggregate outputs.
- Statistical aggregate: `standardDeviationStudentCapacity()` and `standardDeviationStudentCapacityAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `squareRootOfPopulationStandardDeviationStudentCapacity()` and `squareRootOfPopulationStandardDeviationStudentCapacityAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `sampleVarianceStudentCapacity()` and `sampleVarianceStudentCapacityAs(alias)`; SQLite requires the corresponding SQL function.
- Statistical aggregate: `samplePopulationVarianceStudentCapacity()` and `samplePopulationVarianceStudentCapacityAs(alias)`; SQLite requires the corresponding SQL function.

Logical wire kind: `Integer`, a JSON number in the signed 32-bit range. The native C++ carrier does not widen that wire range; strings and fractional numbers are rejected.

Null alias: `withStudentCapacityIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withStudentCapacityIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

[Model/action index](../../../ASSIST.md)
