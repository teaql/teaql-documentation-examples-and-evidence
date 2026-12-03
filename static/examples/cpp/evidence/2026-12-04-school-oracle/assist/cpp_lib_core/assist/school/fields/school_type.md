# Field Assist: school.school_type

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `schoolTypeId()`; constant ID assignment is internal; changed `changedSchoolTypeId()`; evaluation `evalSchoolTypeId()`; expression `getSchoolTypeId()`.
- Candidate filters: `withSchoolTypeIsPrimary()` and `withSchoolTypeIsNotPrimary()`; exact value `1001`.
- Candidate model update: `updateSchoolTypeToPrimary()`; model and E check: `schoolTypeIsPrimary()`. E preserves NotLoaded and never performs SQL.
- Candidate filters: `withSchoolTypeIsSecondary()` and `withSchoolTypeIsNotSecondary()`; exact value `1002`.
- Candidate model update: `updateSchoolTypeToSecondary()`; model and E check: `schoolTypeIsSecondary()`. E preserves NotLoaded and never performs SQL.
- Scalar predicates: `withSchoolTypeIs`, `withSchoolTypeIsNot`, `withSchoolTypeGreaterThan`, `withSchoolTypeGreaterThanOrEqualTo`, `withSchoolTypeLessThan`, `withSchoolTypeLessThanOrEqualTo`. Arguments: `const std::uint64_t&`.
- Range/set/null predicates: `withSchoolTypeBetween(lower, upper)`, `withSchoolTypeIn(std::span<const std::uint64_t>)`, `withSchoolTypeNotIn(std::span<const std::uint64_t>)`, `withSchoolTypeIsNull()`, `withSchoolTypeIsNotNull()`.
- Projection/order/group: `selectSchoolTypeId()`, `orderBySchoolTypeIdAsc()`, `orderBySchoolTypeIdDesc()`, `groupBySchoolType()`.
- Group/count: `groupBySchoolType()`, `groupBySchoolTypeAs(alias)`, `groupBySchoolTypeWithFunction(alias, function)`, `countSchoolType()` and `countSchoolTypeAs(alias)`.
- Forward relation: `schoolType()` returns const SchoolType*; constant assignment uses candidate update methods; query `selectSchoolType()`, `selectSchoolTypeWith(SchoolTypeRequest<P>)`, `withSchoolType(SchoolTypeRequest<P>)`; expression `getSchoolType()`.

Null alias: `withSchoolTypeIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withSchoolTypeIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

Relation evaluation: `evalSchoolType()`. Matching: `withSchoolTypeMatching(child)`, `withoutSchoolTypeMatching(child)`. Presence: `haveSchoolType()`, `haveNoSchoolType()`. Facets: `facetBySchoolTypeAs(name, child)`, `facetBySchoolTypeAsWithOptions(name, child, include_all_facets)`.

Grouping/details: `groupBySchoolTypeWith(child)`, `groupBySchoolTypeWithDetails()`, `groupBySchoolTypeWithDetailsFrom(child)`. Roll-up: `rollUpToSchoolType()`, `rollUpToSchoolTypeWith(child)`.

[Model/action index](../../../ASSIST.md)
