# Field Assist: scalar_type_probe.type_platform

Use the exact generated names below. SDK setters are not a client-writable allow-list. Do not accept internal IDs, versions, Context-root assignments or readonly/generated server fields from untrusted input. Choose writable business fields explicitly. Load complete scalar state before modifying a persisted entity. E reads preserve NULL and NotLoaded without SQL.

- Model: `typePlatformId()` / `updateTypePlatformId(const std::uint64_t&)`; changed `changedTypePlatformId()`; evaluation `evalTypePlatformId()`; expression `getTypePlatformId()`.
- Scalar predicates: `withTypePlatformIs`, `withTypePlatformIsNot`, `withTypePlatformGreaterThan`, `withTypePlatformGreaterThanOrEqualTo`, `withTypePlatformLessThan`, `withTypePlatformLessThanOrEqualTo`. Arguments: `const std::uint64_t&`.
- Range/set/null predicates: `withTypePlatformBetween(lower, upper)`, `withTypePlatformIn(std::span<const std::uint64_t>)`, `withTypePlatformNotIn(std::span<const std::uint64_t>)`, `withTypePlatformIsNull()`, `withTypePlatformIsNotNull()`.
- Projection/order/group: `selectTypePlatformId()`, `orderByTypePlatformIdAsc()`, `orderByTypePlatformIdDesc()`, `groupByTypePlatform()`.
- Group/count: `groupByTypePlatform()`, `groupByTypePlatformAs(alias)`, `groupByTypePlatformWithFunction(alias, function)`, `countTypePlatform()` and `countTypePlatformAs(alias)`.
- Forward relation: `typePlatform()` returns const TypePlatform*, `updateTypePlatform(const TypePlatform&)`; query `selectTypePlatform()`, `selectTypePlatformWith(TypePlatformRequest<P>)`, `withTypePlatform(TypePlatformRequest<P>)`; expression `getTypePlatform()`.

Null alias: `withTypePlatformIsKnown()` selects SQL non-NULL, not E load availability.

Null alias: `withTypePlatformIsUnknown()` selects SQL NULL, not E load availability.

A candidate predicate occupying a Null/Known name retains its literal candidate meaning; use the exact candidate entries above.

Relation evaluation: `evalTypePlatform()`. Matching: `withTypePlatformMatching(child)`, `withoutTypePlatformMatching(child)`. Presence: `haveTypePlatform()`, `haveNoTypePlatform()`. Facets: `facetByTypePlatformAs(name, child)`, `facetByTypePlatformAsWithOptions(name, child, include_all_facets)`.

Grouping/details: `groupByTypePlatformWith(child)`, `groupByTypePlatformWithDetails()`, `groupByTypePlatformWithDetailsFrom(child)`. Roll-up: `rollUpToTypePlatform()`, `rollUpToTypePlatformWith(child)`.

[Model/action index](../../../ASSIST.md)
